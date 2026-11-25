/**
 * Glacier Node.js HTTP + WebSocket collaborative drawing server.
 */

import http from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';
import { defaultBrushPresets } from '../core/brush.js';
import { clearSessionCookie, formatSessionCookie, isAdminRole, UserRole } from './auth.js';
import { AppState } from './state.js';
import { HOME_HTML, renderPrivateGateHtml, STUDIO_HTML } from './web.js';
import { evictUnauthorizedUsers, handleSocket } from './ws.js';

const DIST_DIR = fileURLToPath(new URL('../../dist', import.meta.url));

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.json': 'application/json; charset=utf-8',
  '.woff2': 'font/woff2',
};

function readDistHtml() {
  const indexPath = path.join(DIST_DIR, 'index.html');
  if (fs.existsSync(indexPath)) {
    return fs.readFileSync(indexPath, 'utf8');
  }
  return null;
}

function tryServeStaticAsset(res, pathname) {
  if (!pathname.startsWith('/assets/')) return false;
  const rel = pathname.slice('/assets/'.length);
  if (!rel || rel.includes('..') || rel.includes('\0')) return false;
  const fullPath = path.join(DIST_DIR, 'assets', rel);
  if (!fullPath.startsWith(path.join(DIST_DIR, 'assets'))) return false;
  if (!fs.existsSync(fullPath) || !fs.statSync(fullPath).isFile()) return false;
  const ext = path.extname(fullPath).toLowerCase();
  const data = fs.readFileSync(fullPath);
  res.writeHead(200, {
    'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
    'Content-Length': data.length,
    'Cache-Control': 'public, max-age=31536000, immutable',
  });
  res.end(data);
  return true;
}

function setCors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
}

function sendJson(res, status, data, extraHeaders = {}) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    ...extraHeaders,
  });
  res.end(body);
}

function sendHtml(res, status, html) {
  res.writeHead(status, {
    'Content-Type': 'text/html; charset=utf-8',
    'Content-Length': Buffer.byteLength(html),
  });
  res.end(html);
}

async function readJsonBody(req) {
  const chunks = [];
  for await (const chunk of req) {
    chunks.push(chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) return {};
  return JSON.parse(raw);
}

function requireActiveAdmin(res, accountUser, ownerOnly = false) {
  if (!accountUser) {
    sendJson(res, 401, { error: 'Sign in required' });
    return false;
  }
  if (accountUser.mustChangeCredentials) {
    sendJson(res, 403, { error: 'Please change the default admin username and password first' });
    return false;
  }
  if (ownerOnly && accountUser.role !== UserRole.Owner) {
    sendJson(res, 403, { error: 'Owner admin access required' });
    return false;
  }
  if (!ownerOnly && !isAdminRole(accountUser.role)) {
    sendJson(res, 403, { error: 'Admin access required' });
    return false;
  }
  return true;
}

export function createGlacierServer({
  host = '127.0.0.1',
  port = 8080,
  seedJams = false,
  authStoragePath = null,
  boardsStorageDir = null,
} = {}) {
  const state = new AppState(`${host}:${port}`, { authStoragePath, boardsStorageDir });
  if (seedJams) {
    state.seedDemoJams();
  }
  const pruneTimer = setInterval(() => {
    state.pruneExpiredBoards();
  }, 60_000);
  if (typeof pruneTimer.unref === 'function') pruneTimer.unref();

  const wss = new WebSocketServer({ noServer: true });
  wss.on('connection', (socket, req) => {
    handleSocket(socket, state, req);
  });

  const server = http.createServer(async (req, res) => {
    setCors(res);
    if (req.method === 'OPTIONS') {
      res.writeHead(204);
      res.end();
      return;
    }

    const url = new URL(req.url || '/', `http://${req.headers.host || state.publicHost}`);
    const pathname = url.pathname;
    const accountUser = state.auth.getUserFromRequest(req);

    try {
      // --- Static built React assets ---
      if (req.method === 'GET' && tryServeStaticAsset(res, pathname)) {
        return;
      }

      // --- Auth endpoints ---
      if (req.method === 'GET' && pathname === '/api/auth/me') {
        sendJson(res, 200, { user: accountUser });
        return;
      }

      if (req.method === 'POST' && pathname === '/api/auth/register') {
        const body = await readJsonBody(req);
        try {
          const { user, token } = state.auth.register(body);
          sendJson(
            res,
            201,
            { user, token },
            { 'Set-Cookie': formatSessionCookie(token) }
          );
        } catch (err) {
          sendJson(res, err.status || 400, { error: err.message });
        }
        return;
      }

      if (req.method === 'POST' && pathname === '/api/auth/login') {
        const body = await readJsonBody(req);
        try {
          const { user, token } = state.auth.login(body);
          sendJson(
            res,
            200,
            { user, token },
            { 'Set-Cookie': formatSessionCookie(token) }
          );
        } catch (err) {
          sendJson(res, err.status || 401, { error: err.message });
        }
        return;
      }

      if (req.method === 'POST' && pathname === '/api/auth/change-credentials') {
        if (!accountUser) {
          sendJson(res, 401, { error: 'Sign in required' });
          return;
        }
        const body = await readJsonBody(req);
        try {
          const user = state.auth.changeCredentials(accountUser.id, body);
          sendJson(res, 200, { user });
        } catch (err) {
          sendJson(res, err.status || 400, { error: err.message });
        }
        return;
      }

      if (req.method === 'POST' && pathname === '/api/auth/logout') {
        const token = state.auth.getTokenFromRequest(req);
        state.auth.logout(token);
        sendJson(res, 200, { ok: true }, { 'Set-Cookie': clearSessionCookie() });
        return;
      }

      // --- Settings & Admin endpoints ---
      if (req.method === 'GET' && pathname === '/api/settings') {
        sendJson(res, 200, {
          coverRefreshMinutes: state.coverRefreshMinutes,
          autoDeleteDays: state.autoDeleteDays,
        });
        return;
      }

      if (req.method === 'POST' && pathname === '/api/admin/settings') {
        if (!requireActiveAdmin(res, accountUser, true)) return;
        const body = await readJsonBody(req);
        try {
          let deletedCount = 0;
          if (body.coverRefreshMinutes !== undefined) {
            state.setCoverRefreshMinutes(body.coverRefreshMinutes);
          }
          if (body.autoDeleteDays !== undefined) {
            const resDelete = state.setAutoDeleteDays(body.autoDeleteDays);
            deletedCount = resDelete.deletedCount;
          }
          sendJson(res, 200, {
            coverRefreshMinutes: state.coverRefreshMinutes,
            autoDeleteDays: state.autoDeleteDays,
            deletedCount,
          });
        } catch (err) {
          sendJson(res, err.status || 400, { error: err.message });
        }
        return;
      }

      if (req.method === 'GET' && pathname === '/api/admin/users') {
        if (!requireActiveAdmin(res, accountUser, true)) return;
        sendJson(res, 200, { users: state.auth.listUsers() });
        return;
      }

      if (req.method === 'POST' && pathname === '/api/admin/admins') {
        if (!requireActiveAdmin(res, accountUser, true)) return;
        const body = await readJsonBody(req);
        try {
          const user = state.auth.setAdminRole(body);
          sendJson(res, 200, { user });
        } catch (err) {
          sendJson(res, err.status || 400, { error: err.message });
        }
        return;
      }

      // --- Pages ---
      if (req.method === 'GET' && pathname === '/') {
        const distHtml = readDistHtml();
        sendHtml(res, 200, distHtml || HOME_HTML);
        return;
      }

      if (req.method === 'GET' && pathname.startsWith('/d/')) {
        const id = decodeURIComponent(pathname.slice('/d/'.length));
        if (!id) {
          sendJson(res, 404, { error: 'Not found' });
          return;
        }
        const existing = state.rooms.get(id);
        if (existing && !existing.board.canAccess(accountUser)) {
          const status = accountUser ? 403 : 401;
          sendHtml(
            res,
            status,
            renderPrivateGateHtml({
              isSignedIn: Boolean(accountUser),
              username: accountUser?.username || '',
            })
          );
          return;
        }
        if (!existing) {
          const wParam = url.searchParams.get('w');
          const hParam = url.searchParams.get('h');
          const titleParam = url.searchParams.get('title');
          const w = wParam ? Number(wParam) : null;
          const h = hParam ? Number(hParam) : null;
          state.getOrCreateRoom(
            id,
            Number.isFinite(w) ? w : null,
            Number.isFinite(h) ? h : null,
            titleParam
          );
        }
        const distHtml = readDistHtml();
        sendHtml(res, 200, distHtml || STUDIO_HTML);
        return;
      }

      // --- Socket discovery ---
      if (req.method === 'POST' && pathname === '/api/open-socket') {
        const body = await readJsonBody(req);
        const ids = Array.isArray(body.ids) && body.ids.length > 0 ? body.ids : ['default'];
        sendJson(res, 200, {
          data: [
            {
              socketId: `sock_${crypto.randomBytes(4).toString('hex')}`,
              path: '/ws',
              host: state.publicHost,
              drawings: ids,
            },
          ],
        });
        return;
      }

      // --- Boards API ---
      if (req.method === 'GET' && pathname === '/api/boards') {
        sendJson(res, 200, {
          boards: state.listBoards(accountUser),
          coverRefreshMinutes: state.coverRefreshMinutes,
          autoDeleteDays: state.autoDeleteDays,
        });
        return;
      }

      if (req.method === 'POST' && pathname === '/api/boards/import') {
        const body = await readJsonBody(req);
        const wantPrivate = Boolean(body.isPrivate);
        if (wantPrivate && !accountUser) {
          sendJson(res, 401, { error: 'Sign in required to import as a private board' });
          return;
        }
        try {
          const room = state.importBoard(body.boardData, {
            keepLayerOwners: Boolean(body.keepLayerOwners),
            title: body.title,
            isPrivate: wantPrivate,
            ownerAccountId: accountUser ? accountUser.id : null,
            ownerUsername: accountUser ? accountUser.username : null,
          });
          sendJson(res, 201, { board: room.board.meta() });
        } catch (err) {
          sendJson(res, 400, { error: err?.message || 'Failed to import board' });
        }
        return;
      }

      if (req.method === 'POST' && pathname === '/api/boards') {
        const body = await readJsonBody(req);
        const wantPrivate = Boolean(body.isPrivate);
        const wantPinned = Boolean(body.pinned);
        if (wantPrivate && !accountUser) {
          sendJson(res, 401, { error: 'Sign in required to create a private board' });
          return;
        }
        if (wantPinned && !requireActiveAdmin(res, accountUser, false)) {
          return;
        }
        const id = body.id || crypto.randomBytes(5).toString('hex');
        if (state.rooms.has(id)) {
          const existing = state.rooms.get(id);
          if (!existing.board.canAccess(accountUser)) {
            sendJson(res, accountUser ? 403 : 401, { error: 'Private board access denied' });
            return;
          }
          sendJson(res, 200, { board: existing.board.meta() });
          return;
        }
        const room = state.getOrCreateRoom(
          id,
          body.width ?? null,
          body.height ?? null,
          body.title ?? null,
          {
            isPrivate: wantPrivate,
            pinned: wantPinned,
            ownerAccountId: accountUser ? accountUser.id : null,
            ownerUsername: accountUser ? accountUser.username : null,
          }
        );
        sendJson(res, 200, { board: room.board.meta() });
        return;
      }

      if (pathname.startsWith('/api/boards/')) {
        const rest = pathname.slice('/api/boards/'.length);

        if (req.method === 'POST' && rest.endsWith('/pin')) {
          if (!requireActiveAdmin(res, accountUser, false)) return;
          const id = decodeURIComponent(rest.slice(0, -'/pin'.length));
          const room = state.rooms.get(id);
          if (!room) {
            sendJson(res, 404, { error: 'Board not found' });
            return;
          }
          const body = await readJsonBody(req);
          room.board.pinned = Boolean(body.pinned);
          room.board.revision += 1;
          state.saveRoom(id);
          room.broadcast(null, {
            op: 'boardSync',
            board: room.board.meta(),
            layer_pngs: [],
          });
          sendJson(res, 200, { board: room.board.meta() });
          return;
        }

        if (req.method === 'POST' && rest.endsWith('/lock')) {
          const id = decodeURIComponent(rest.slice(0, -'/lock'.length));
          const room = state.rooms.get(id);
          if (!room) {
            sendJson(res, 404, { error: 'Board not found' });
            return;
          }
          if (!accountUser) {
            sendJson(res, 401, { error: 'Sign in required' });
            return;
          }
          if (!room.board.canManageLock(accountUser)) {
            sendJson(res, 403, { error: 'Only admins or the board creator can lock or unlock this board' });
            return;
          }
          const body = await readJsonBody(req);
          room.board.locked = Boolean(body.locked);
          room.board.revision += 1;
          state.saveRoom(id);
          room.broadcast(null, {
            op: 'boardSync',
            board: room.board.meta(),
            layer_pngs: [],
          });
          sendJson(res, 200, { board: room.board.meta() });
          return;
        }

        if (req.method === 'DELETE' && !rest.includes('/')) {
          if (!requireActiveAdmin(res, accountUser, false)) return;
          const id = decodeURIComponent(rest);
          if (!state.deleteRoom(id)) {
            sendJson(res, 404, { error: 'Board not found' });
            return;
          }
          sendJson(res, 200, { ok: true });
          return;
        }

        if (req.method === 'POST' && rest.endsWith('/privacy')) {
          const id = decodeURIComponent(rest.slice(0, -'/privacy'.length));
          const room = state.rooms.get(id);
          if (!room) {
            sendJson(res, 404, { error: 'Board not found' });
            return;
          }
          if (!accountUser) {
            sendJson(res, 401, { error: 'Sign in required' });
            return;
          }
          if (!room.board.isOwner(accountUser) && accountUser.role !== UserRole.Owner) {
            sendJson(res, 403, { error: 'Only the board owner can change privacy settings' });
            return;
          }
          const body = await readJsonBody(req);
          room.board.isPrivate = Boolean(body.isPrivate);
          room.board.revision += 1;
          state.saveRoom(id);
          if (room.board.isPrivate) {
            evictUnauthorizedUsers(room);
          }
          room.broadcast(null, {
            op: 'boardSync',
            board: room.board.meta(),
            layer_pngs: [],
          });
          sendJson(res, 200, { board: room.board.meta() });
          return;
        }

        if (req.method === 'POST' && rest.endsWith('/members')) {
          const id = decodeURIComponent(rest.slice(0, -'/members'.length));
          const room = state.rooms.get(id);
          if (!room) {
            sendJson(res, 404, { error: 'Board not found' });
            return;
          }
          if (!accountUser) {
            sendJson(res, 401, { error: 'Sign in required' });
            return;
          }
          if (!room.board.isOwner(accountUser) && accountUser.role !== UserRole.Owner) {
            sendJson(res, 403, { error: 'Only the board owner can manage access' });
            return;
          }
          const body = await readJsonBody(req);
          const target = state.auth.findByUsername(body.username);
          if (!target) {
            sendJson(res, 404, { error: 'User not found' });
            return;
          }
          if (target.id !== room.board.ownerAccountId) {
            room.board.allowedAccountIds.add(target.id);
            room.board.allowedUsernames.add(target.username);
            room.board.revision += 1;
            state.saveRoom(id);
            room.broadcast(null, {
              op: 'boardSync',
              board: room.board.meta(),
              layer_pngs: [],
            });
          }
          sendJson(res, 200, { board: room.board.meta() });
          return;
        }

        if (req.method === 'DELETE' && rest.includes('/members/')) {
          const idx = rest.indexOf('/members/');
          const id = decodeURIComponent(rest.slice(0, idx));
          const targetUsername = decodeURIComponent(rest.slice(idx + '/members/'.length));
          const room = state.rooms.get(id);
          if (!room) {
            sendJson(res, 404, { error: 'Board not found' });
            return;
          }
          if (!accountUser) {
            sendJson(res, 401, { error: 'Sign in required' });
            return;
          }
          if (!room.board.isOwner(accountUser) && accountUser.role !== UserRole.Owner) {
            sendJson(res, 403, { error: 'Only the board owner can manage access' });
            return;
          }
          const target = state.auth.findByUsername(targetUsername);
          if (target) {
            room.board.allowedAccountIds.delete(target.id);
            room.board.allowedUsernames.delete(target.username);
          } else {
            for (const u of Array.from(room.board.allowedUsernames)) {
              if (u.toLowerCase() === targetUsername.toLowerCase()) {
                room.board.allowedUsernames.delete(u);
              }
            }
          }
          room.board.revision += 1;
          state.saveRoom(id);
          evictUnauthorizedUsers(room);
          room.broadcast(null, {
            op: 'boardSync',
            board: room.board.meta(),
            layer_pngs: [],
          });
          sendJson(res, 200, { board: room.board.meta() });
          return;
        }

        if (req.method === 'GET' && rest.endsWith('/cover.png')) {
          const id = decodeURIComponent(rest.slice(0, -'/cover.png'.length));
          const room = state.rooms.get(id);
          if (!room) {
            res.writeHead(404);
            res.end();
            return;
          }
          if (!room.board.canAccess(accountUser)) {
            sendJson(res, accountUser ? 403 : 401, { error: 'Private board access denied' });
            return;
          }
          const bytes = room.getCoverPng(state.coverRefreshMinutes);
          res.writeHead(200, {
            'Content-Type': 'image/png',
            'Cache-Control': 'no-cache',
            'Content-Length': bytes.length,
          });
          res.end(bytes);
          return;
        }

        if (req.method === 'GET' && rest.endsWith('/export.png')) {
          const id = decodeURIComponent(rest.slice(0, -'/export.png'.length));
          const room = state.rooms.get(id);
          if (!room) {
            res.writeHead(404);
            res.end();
            return;
          }
          if (!room.board.canAccess(accountUser)) {
            sendJson(res, accountUser ? 403 : 401, { error: 'Private board access denied' });
            return;
          }
          const bytes = room.board.exportPng();
          res.writeHead(200, {
            'Content-Type': 'image/png',
            'Content-Disposition': 'attachment; filename="glacier-board.png"',
            'Content-Length': bytes.length,
          });
          res.end(bytes);
          return;
        }

        if (req.method === 'GET' && rest.endsWith('/export.glacier')) {
          const id = decodeURIComponent(rest.slice(0, -'/export.glacier'.length));
          const room = state.rooms.get(id);
          if (!room) {
            res.writeHead(404);
            res.end();
            return;
          }
          if (!room.board.canAccess(accountUser)) {
            sendJson(res, accountUser ? 403 : 401, { error: 'Private board access denied' });
            return;
          }
          const json = JSON.stringify(room.board.toGlacierData({ includeAccess: false }), null, 2);
          const safeSlug = String(room.board.title || 'glacier-board')
            .toLowerCase()
            .replace(/[^a-z0-9_-]+/g, '-')
            .replace(/^-+|-+$/g, '') || 'glacier-board';
          res.writeHead(200, {
            'Content-Type': 'application/json; charset=utf-8',
            'Content-Disposition': `attachment; filename="${safeSlug}.glacier"`,
            'Content-Length': Buffer.byteLength(json),
          });
          res.end(json);
          return;
        }

        if (req.method === 'GET' && rest.endsWith('/export.jpg')) {
          const id = decodeURIComponent(rest.slice(0, -'/export.jpg'.length));
          const room = state.rooms.get(id);
          if (!room) {
            res.writeHead(404);
            res.end();
            return;
          }
          if (!room.board.canAccess(accountUser)) {
            sendJson(res, accountUser ? 403 : 401, { error: 'Private board access denied' });
            return;
          }
          const bytes = room.board.exportJpeg(92);
          res.writeHead(200, {
            'Content-Type': 'image/jpeg',
            'Content-Disposition': 'attachment; filename="glacier-board.jpg"',
            'Content-Length': bytes.length,
          });
          res.end(bytes);
          return;
        }

        if (req.method === 'GET' && !rest.includes('/')) {
          const id = decodeURIComponent(rest);
          const room = state.rooms.get(id);
          if (!room) {
            res.writeHead(404);
            res.end();
            return;
          }
          if (!room.board.canAccess(accountUser)) {
            sendJson(res, accountUser ? 403 : 401, { error: 'Private board access denied' });
            return;
          }
          sendJson(res, 200, {
            board: room.board.meta(),
            users: Array.from(room.users.values()),
          });
          return;
        }
      }

      if (req.method === 'GET' && pathname === '/api/presets') {
        sendJson(res, 200, { presets: defaultBrushPresets() });
        return;
      }

      sendJson(res, 404, { error: 'Not found' });
    } catch (err) {
      sendJson(res, 500, { error: err?.message || 'Internal server error' });
    }
  });

  server.on('upgrade', (req, socket, head) => {
    const url = new URL(req.url || '/', `http://${req.headers.host || state.publicHost}`);
    if (url.pathname === '/ws') {
      wss.handleUpgrade(req, socket, head, (ws) => {
        wss.emit('connection', ws, req);
      });
    } else {
      socket.destroy();
    }
  });

  return {
    server,
    wss,
    state,
    start() {
      return new Promise((resolve) => {
        server.listen(port, host, () => {
          const addr = server.address();
          if (addr && typeof addr === 'object') {
            state.publicHost = `${host}:${addr.port}`;
          }
          resolve(addr);
        });
      });
    },
    stop() {
      clearInterval(pruneTimer);
      state.flushAllRooms();
      return new Promise((resolve) => {
        for (const client of wss.clients) {
          client.terminate();
        }
        wss.close(() => {
          server.close(() => resolve());
        });
      });
    },
  };
}
