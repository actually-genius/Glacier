/**
 * User accounts, scrypt password hashing, admin roles, and session management for Glacier.
 * Anonymous drawing remains supported alongside authenticated accounts.
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export const SESSION_COOKIE_NAME = 'glacier_session';
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;

export const UserRole = Object.freeze({
  User: 'user',
  Moderator: 'moderator',
  Owner: 'owner',
});

export function isAdminRole(role) {
  return role === UserRole.Moderator || role === UserRole.Owner;
}

export function normalizeAndValidateUsername(username) {
  const cleanName = String(username ?? '').trim();
  if (!/^[a-zA-Z0-9_]{3,32}$/.test(cleanName)) {
    const err = new Error('Username must be 3-32 characters (English letters, numbers, and _ only)');
    err.status = 400;
    throw err;
  }
  return cleanName.toLowerCase();
}

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password, stored) {
  if (!stored || typeof stored !== 'string' || !stored.includes(':')) {
    return false;
  }
  const [salt, hashHex] = stored.split(':');
  if (!salt || !hashHex) return false;
  const derived = crypto.scryptSync(String(password), salt, 64);
  const expected = Buffer.from(hashHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

export function parseCookies(headerValue) {
  const cookies = {};
  if (!headerValue || typeof headerValue !== 'string') return cookies;
  const parts = headerValue.split(';');
  for (const part of parts) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) {
      try {
        cookies[key] = decodeURIComponent(val);
      } catch {
        cookies[key] = val;
      }
    }
  }
  return cookies;
}

export function formatSessionCookie(token, maxAgeSec = Math.floor(SESSION_TTL_MS / 1000)) {
  return `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${maxAgeSec}`;
}

export function clearSessionCookie() {
  return `${SESSION_COOKIE_NAME}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0`;
}

export function sanitizeUser(user) {
  if (!user) return null;
  return {
    id: user.id,
    username: user.username,
    displayName: user.displayName,
    role: user.role || UserRole.User,
    mustChangeCredentials: Boolean(user.mustChangeCredentials),
    createdAt: user.createdAt,
  };
}

export class AuthStore {
  constructor({ storagePath = null } = {}) {
    this.storagePath = storagePath;
    /** Map<userId, userRecord> */
    this.usersById = new Map();
    /** Map<lowercaseUsername, userId> */
    this.userIdByName = new Map();
    /** Map<token, { token, userId, createdAt, expiresAt }> */
    this.sessions = new Map();

    if (this.storagePath) {
      this._loadFromDisk();
    }
    this._ensureDefaultAdmin();
  }

  _ensureDefaultAdmin() {
    for (const u of this.usersById.values()) {
      if (u.role === UserRole.Owner) return;
    }
    if (this.userIdByName.has('admin')) {
      const existing = this.usersById.get(this.userIdByName.get('admin'));
      if (existing) {
        existing.role = UserRole.Owner;
        this._saveToDisk();
        return;
      }
    }
    const adminId = 'acc_admin_default';
    const adminUser = {
      id: adminId,
      username: 'admin',
      displayName: 'Admin',
      passwordHash: hashPassword('admin'),
      role: UserRole.Owner,
      mustChangeCredentials: true,
      createdAt: Date.now(),
    };
    this.usersById.set(adminId, adminUser);
    this.userIdByName.set('admin', adminId);
    this._saveToDisk();
  }

  _loadFromDisk() {
    try {
      if (!fs.existsSync(this.storagePath)) return;
      const raw = fs.readFileSync(this.storagePath, 'utf8');
      const data = JSON.parse(raw);
      if (Array.isArray(data.users)) {
        for (const u of data.users) {
          this.usersById.set(u.id, { role: UserRole.User, mustChangeCredentials: false, ...u });
          this.userIdByName.set(u.username.toLowerCase(), u.id);
        }
      }
      if (Array.isArray(data.sessions)) {
        const now = Date.now();
        for (const s of data.sessions) {
          if (s.expiresAt > now && this.usersById.has(s.userId)) {
            this.sessions.set(s.token, s);
          }
        }
      }
    } catch {
      // Start fresh if storage cannot be parsed
    }
  }

  _saveToDisk() {
    if (!this.storagePath) return;
    try {
      fs.mkdirSync(path.dirname(this.storagePath), { recursive: true });
      const payload = {
        users: Array.from(this.usersById.values()),
        sessions: Array.from(this.sessions.values()),
      };
      fs.writeFileSync(this.storagePath, JSON.stringify(payload, null, 2), 'utf8');
    } catch {
      // Ignore write failures in read-only environments
    }
  }

  register({ username, password, displayName = null }) {
    const normalizedName = normalizeAndValidateUsername(username);
    const pass = String(password ?? '');
    if (pass.length < 6) {
      const err = new Error('Password must be at least 6 characters');
      err.status = 400;
      throw err;
    }
    if (this.userIdByName.has(normalizedName)) {
      const err = new Error('Username is already taken');
      err.status = 409;
      throw err;
    }

    const id = `acc_${crypto.randomBytes(6).toString('hex')}`;
    const resolvedDisplay =
      typeof displayName === 'string' && displayName.trim().length > 0
        ? displayName.trim()
        : normalizedName;
    const user = {
      id,
      username: normalizedName,
      displayName: resolvedDisplay,
      passwordHash: hashPassword(pass),
      role: UserRole.User,
      mustChangeCredentials: false,
      createdAt: Date.now(),
    };
    this.usersById.set(id, user);
    this.userIdByName.set(normalizedName, id);

    const session = this.createSession(id);
    this._saveToDisk();
    return { user: sanitizeUser(user), token: session.token };
  }

  login({ username, password }) {
    const cleanName = String(username ?? '').trim().toLowerCase();
    const pass = String(password ?? '');
    const userId = this.userIdByName.get(cleanName);
    const user = userId ? this.usersById.get(userId) : null;
    if (!user || !verifyPassword(pass, user.passwordHash)) {
      const err = new Error('Invalid username or password');
      err.status = 401;
      throw err;
    }

    const session = this.createSession(user.id);
    this._saveToDisk();
    return { user: sanitizeUser(user), token: session.token };
  }

  changeCredentials(userId, { username, password, displayName = null }) {
    const user = this.usersById.get(userId);
    if (!user) {
      const err = new Error('User not found');
      err.status = 404;
      throw err;
    }
    const normalizedName = normalizeAndValidateUsername(username);
    const pass = String(password ?? '');
    if (pass.length < 6) {
      const err = new Error('Password must be at least 6 characters');
      err.status = 400;
      throw err;
    }
    if (user.mustChangeCredentials) {
      if (normalizedName === 'admin') {
        const err = new Error('You must change the default username away from "admin"');
        err.status = 400;
        throw err;
      }
      if (pass === 'admin') {
        const err = new Error('You must change the default password away from "admin"');
        err.status = 400;
        throw err;
      }
    }
    const takenBy = this.userIdByName.get(normalizedName);
    if (takenBy && takenBy !== user.id) {
      const err = new Error('Username is already taken');
      err.status = 409;
      throw err;
    }

    this.userIdByName.delete(user.username.toLowerCase());
    user.username = normalizedName;
    user.displayName =
      typeof displayName === 'string' && displayName.trim().length > 0
        ? displayName.trim()
        : normalizedName;
    user.passwordHash = hashPassword(pass);
    user.mustChangeCredentials = false;
    this.userIdByName.set(normalizedName, user.id);
    this._saveToDisk();
    return sanitizeUser(user);
  }

  setAdminRole({ username, password = null, displayName = null, role }) {
    if (![UserRole.User, UserRole.Moderator, UserRole.Owner].includes(role)) {
      const err = new Error('Role must be user, moderator, or owner');
      err.status = 400;
      throw err;
    }
    const normalizedName = normalizeAndValidateUsername(username);
    const existingId = this.userIdByName.get(normalizedName);
    if (existingId) {
      const target = this.usersById.get(existingId);
      if (target.role === UserRole.Owner && role !== UserRole.Owner) {
        const ownerCount = Array.from(this.usersById.values()).filter(
          (u) => u.role === UserRole.Owner
        ).length;
        if (ownerCount <= 1) {
          const err = new Error('Cannot remove the last owner admin');
          err.status = 400;
          throw err;
        }
      }
      target.role = role;
      this._saveToDisk();
      return sanitizeUser(target);
    }

    const pass = String(password ?? '');
    if (pass.length < 6) {
      const err = new Error('New admin account requires a password of at least 6 characters');
      err.status = 400;
      throw err;
    }
    const id = `acc_${crypto.randomBytes(6).toString('hex')}`;
    const user = {
      id,
      username: normalizedName,
      displayName:
        typeof displayName === 'string' && displayName.trim().length > 0
          ? displayName.trim()
          : normalizedName,
      passwordHash: hashPassword(pass),
      role,
      mustChangeCredentials: false,
      createdAt: Date.now(),
    };
    this.usersById.set(id, user);
    this.userIdByName.set(normalizedName, id);
    this._saveToDisk();
    return sanitizeUser(user);
  }

  listUsers() {
    return Array.from(this.usersById.values()).map((u) => sanitizeUser(u));
  }

  createSession(userId) {
    const token = crypto.randomBytes(32).toString('hex');
    const now = Date.now();
    const session = {
      token,
      userId,
      createdAt: now,
      expiresAt: now + SESSION_TTL_MS,
    };
    this.sessions.set(token, session);
    return session;
  }

  logout(token) {
    if (!token) return;
    if (this.sessions.delete(token)) {
      this._saveToDisk();
    }
  }

  findByUsername(username) {
    const clean = String(username ?? '').trim().toLowerCase();
    const id = this.userIdByName.get(clean);
    return id ? sanitizeUser(this.usersById.get(id)) : null;
  }

  getTokenFromRequest(req) {
    if (!req || !req.headers) return null;
    const cookies = parseCookies(req.headers.cookie);
    if (cookies[SESSION_COOKIE_NAME]) {
      return cookies[SESSION_COOKIE_NAME];
    }
    const authHeader = req.headers.authorization;
    if (typeof authHeader === 'string' && authHeader.toLowerCase().startsWith('bearer ')) {
      return authHeader.slice(7).trim();
    }
    return null;
  }

  getUserFromToken(token) {
    if (!token) return null;
    const sess = this.sessions.get(token);
    if (!sess) return null;
    if (sess.expiresAt <= Date.now()) {
      this.sessions.delete(token);
      return null;
    }
    return sanitizeUser(this.usersById.get(sess.userId) || null);
  }

  getUserFromRequest(req) {
    return this.getUserFromToken(this.getTokenFromRequest(req));
  }
}
