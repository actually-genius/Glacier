/**
 * Authoritative room & board state management for glacier-server.
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { Board } from '../core/canvas.js';
import { HistoryStack } from '../core/history.js';
import { AuthStore } from './auth.js';

export class RoomState {
  constructor(id, title, width, height, boardOptions = {}) {
    this.board = new Board(id, title, width, height, boardOptions);
    this.history = new HistoryStack(64);
    this.activeStrokes = new Map();
    this.users = new Map();
    this.chatHistory = [];
    /** Map<userId, fn(msg)> */
    this.subscribers = new Map();
    this.coverPng = null;
    this.coverUpdatedAt = 0;
  }

  subscribe(userId, handler) {
    this.subscribers.set(userId, handler);
  }

  unsubscribe(userId) {
    this.subscribers.delete(userId);
  }

  sendTargeted(toUserId, msg) {
    const sub = this.subscribers.get(toUserId);
    if (sub) sub(msg);
  }

  broadcast(exceptUserId, msg) {
    for (const [uid, sub] of this.subscribers.entries()) {
      if (exceptUserId && uid === exceptUserId) continue;
      sub(msg);
    }
  }

  getCoverPng(coverRefreshMinutes = 5) {
    const ttlMs = Math.max(0.01, Number(coverRefreshMinutes) || 5) * 60 * 1000;
    const now = Date.now();
    if (!this.coverPng || now - this.coverUpdatedAt >= ttlMs) {
      this.coverPng = this.board.exportPng();
      this.coverUpdatedAt = now;
    }
    return this.coverPng;
  }

  layerPngs() {
    const out = [];
    for (const l of this.board.layers) {
      try {
        const b64 = l.encodePngBase64(this.board.width, this.board.height);
        out.push([l.meta.id, `data:image/png;base64,${b64}`]);
      } catch {
        // ignore invalid layer dimensions
      }
    }
    return out;
  }

  singleLayerPngs(layerId) {
    const l = this.board.layer(layerId);
    if (!l) return [];
    try {
      const b64 = l.encodePngBase64(this.board.width, this.board.height);
      return [[l.meta.id, `data:image/png;base64,${b64}`]];
    } catch {
      return [];
    }
  }
}

export class AppState {
  constructor(
    publicHost = '127.0.0.1:8080',
    { authStoragePath = null, boardsStorageDir = null } = {}
  ) {
    this.rooms = new Map();
    this.publicHost = publicHost;
    this.auth = new AuthStore({ storagePath: authStoragePath });
    this.settingsStoragePath = authStoragePath
      ? path.join(path.dirname(authStoragePath), 'settings.json')
      : null;
    this.boardsStorageDir =
      boardsStorageDir ??
      (authStoragePath ? path.join(path.dirname(authStoragePath), 'boards') : null);
    this._saveTimers = new Map();
    this._dirtyRooms = new Set();
    this.coverRefreshMinutes = 5;
    this.autoDeleteDays = null;
    this._loadSettings();
    this._loadRooms();
    this.pruneExpiredBoards();
  }

  _boardFilePath(id) {
    if (!this.boardsStorageDir) return null;
    return path.join(this.boardsStorageDir, `${encodeURIComponent(String(id))}.glacier`);
  }

  _loadSettings() {
    if (!this.settingsStoragePath) return;
    try {
      if (!fs.existsSync(this.settingsStoragePath)) return;
      const data = JSON.parse(fs.readFileSync(this.settingsStoragePath, 'utf8'));
      const val = Number(data.coverRefreshMinutes);
      if (Number.isFinite(val) && val > 0) {
        this.coverRefreshMinutes = val;
      }
      if (data.autoDeleteDays === null || data.autoDeleteDays === undefined) {
        this.autoDeleteDays = null;
      } else {
        const days = Number(data.autoDeleteDays);
        if (Number.isFinite(days) && days > 0) {
          this.autoDeleteDays = days;
        }
      }
    } catch {
      // ignore invalid settings file
    }
  }

  _saveSettings() {
    if (!this.settingsStoragePath) return;
    try {
      fs.mkdirSync(path.dirname(this.settingsStoragePath), { recursive: true });
      fs.writeFileSync(
        this.settingsStoragePath,
        JSON.stringify(
          {
            coverRefreshMinutes: this.coverRefreshMinutes,
            autoDeleteDays: this.autoDeleteDays,
          },
          null,
          2
        ),
        'utf8'
      );
    } catch {
      // ignore write errors
    }
  }

  _loadRooms() {
    if (!this.boardsStorageDir) return;
    try {
      if (!fs.existsSync(this.boardsStorageDir)) return;
      const files = fs.readdirSync(this.boardsStorageDir);
      for (const file of files) {
        if (!file.endsWith('.glacier')) continue;
        const full = path.join(this.boardsStorageDir, file);
        try {
          const data = JSON.parse(fs.readFileSync(full, 'utf8'));
          const board = Board.fromGlacierData(data, { keepLayerOwners: true });
          const room = new RoomState(board.id, board.title, board.width, board.height);
          room.board = board;
          this.rooms.set(board.id, room);
        } catch {
          // ignore corrupted board files
        }
      }
    } catch {
      // ignore read errors
    }
  }

  saveRoom(id) {
    const timer = this._saveTimers.get(id);
    if (timer) {
      clearTimeout(timer);
      this._saveTimers.delete(id);
    }
    this._dirtyRooms.delete(id);
    const filePath = this._boardFilePath(id);
    const room = this.rooms.get(id);
    if (!filePath || !room) return;
    try {
      fs.mkdirSync(path.dirname(filePath), { recursive: true });
      const tmp = `${filePath}.tmp`;
      fs.writeFileSync(tmp, JSON.stringify(room.board.toGlacierData({ includeAccess: true })), 'utf8');
      fs.renameSync(tmp, filePath);
    } catch {
      // ignore write errors
    }
  }

  scheduleSaveRoom(id) {
    const room = this.rooms.get(id);
    if (!room) return;
    room.board.updatedAt = Date.now();
    if (!this.boardsStorageDir) return;
    this._dirtyRooms.add(id);
    if (this._saveTimers.has(id)) return;
    const timer = setTimeout(() => {
      this._saveTimers.delete(id);
      this.saveRoom(id);
    }, 120);
    if (typeof timer.unref === 'function') timer.unref();
    this._saveTimers.set(id, timer);
  }

  flushAllRooms() {
    for (const timer of this._saveTimers.values()) {
      clearTimeout(timer);
    }
    this._saveTimers.clear();
    for (const id of Array.from(this._dirtyRooms)) {
      this.saveRoom(id);
    }
    this._dirtyRooms.clear();
  }

  setCoverRefreshMinutes(minutes) {
    const val = Number(minutes);
    if (!Number.isFinite(val) || val <= 0 || val > 1440) {
      const err = new Error('Cover refresh interval must be between 0.05 and 1440 minutes');
      err.status = 400;
      throw err;
    }
    this.coverRefreshMinutes = val;
    this._saveSettings();
    return this.coverRefreshMinutes;
  }

  setAutoDeleteDays(days) {
    if (days === null || days === false || days === '' || days === 0) {
      this.autoDeleteDays = null;
      this._saveSettings();
      return { autoDeleteDays: null, deletedCount: 0 };
    }
    const val = Number(days);
    if (!Number.isFinite(val) || val <= 0 || val > 36500) {
      const err = new Error('Auto-delete age must be greater than 0 and at most 36500 days');
      err.status = 400;
      throw err;
    }
    this.autoDeleteDays = val;
    this._saveSettings();
    const deletedCount = this.pruneExpiredBoards();
    return { autoDeleteDays: this.autoDeleteDays, deletedCount };
  }

  pruneExpiredBoards(now = Date.now()) {
    if (this.autoDeleteDays == null || this.autoDeleteDays <= 0) return 0;
    const maxAgeMs = this.autoDeleteDays * 86400 * 1000;
    let deletedCount = 0;
    for (const [id, room] of Array.from(this.rooms.entries())) {
      if (now - (room.board.createdAt || now) >= maxAgeMs) {
        if (this.deleteRoom(id)) deletedCount += 1;
      }
    }
    return deletedCount;
  }

  seedDemoJams() {
    const jams = [
      ['jam-sketch', 'Sketch Jam: Character Design', 1280, 720],
      ['jam-landscape', 'Environment & Lighting Study', 1920, 1080],
      ['jam-pixel', 'Pixel Art & Isometric Dungeon', 800, 600],
      ['jam-comic', 'Comic Panel Collab - Week 2', 1080, 1920],
    ];
    for (const [id, title, w, h] of jams) {
      if (!this.rooms.has(id)) {
        this.rooms.set(id, new RoomState(id, title, w, h));
      }
    }
  }

  getOrCreateRoom(id, width = null, height = null, title = null, boardOptions = {}) {
    if (this.rooms.has(id)) {
      return this.rooms.get(id);
    }
    const room = new RoomState(
      id,
      title || 'New board',
      width ?? 1280,
      height ?? 720,
      boardOptions
    );
    this.rooms.set(id, room);
    this.saveRoom(id);
    return room;
  }

  importBoard(boardData, { keepLayerOwners = false, title, isPrivate = false, ownerAccountId = null, ownerUsername = null } = {}) {
    const id = crypto.randomBytes(5).toString('hex');
    const now = Date.now();
    const board = Board.fromGlacierData(boardData, {
      id,
      title: typeof title === 'string' && title.trim() ? title.trim() : String(boardData?.title || 'Imported Board'),
      keepLayerOwners,
      isPrivate: Boolean(isPrivate),
      ownerAccountId,
      ownerUsername,
      allowedAccountIds: [],
      allowedUsernames: [],
      locked: false,
      pinned: false,
      revision: 1,
      createdAt: now,
      updatedAt: now,
    });
    const room = new RoomState(board.id, board.title, board.width, board.height);
    room.board = board;
    this.rooms.set(board.id, room);
    this.saveRoom(board.id);
    return room;
  }

  deleteRoom(id) {
    const timer = this._saveTimers.get(id);
    if (timer) {
      clearTimeout(timer);
      this._saveTimers.delete(id);
    }
    this._dirtyRooms.delete(id);
    const room = this.rooms.get(id);
    if (!room) return false;
    room.broadcast(null, {
      op: 'error',
      code: 'DELETED',
      message: 'This art jam was deleted by an admin.',
    });
    room.subscribers.clear();
    room.users.clear();
    this.rooms.delete(id);
    const filePath = this._boardFilePath(id);
    if (filePath) {
      try {
        if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
      } catch {
        // ignore unlink errors
      }
    }
    return true;
  }

  listBoards(accountUser = null) {
    this.pruneExpiredBoards();
    const out = [];
    for (const [id, room] of this.rooms.entries()) {
      if (!room.board.canAccess(accountUser)) {
        continue;
      }
      out.push({
        id,
        title: room.board.title,
        width: room.board.width,
        height: room.board.height,
        liveUsers: room.users.size,
        layers: room.board.layers.length,
        revision: room.board.revision,
        isPrivate: room.board.isPrivate,
        pinned: room.board.pinned,
        locked: room.board.locked,
        createdAt: room.board.createdAt,
        ownerAccountId: room.board.ownerAccountId,
        ownerUsername: room.board.ownerUsername,
        coverUpdatedAt: room.coverUpdatedAt,
      });
    }
    out.sort((a, b) => Number(b.pinned) - Number(a.pinned));
    return out;
  }
}

export function nowMs() {
  return Date.now();
}

export function pickUserColor(seed) {
  const PALETTE = [
    '#8b5cf6',
    '#38bdf8',
    '#22c55e',
    '#f59e0b',
    '#a855f7',
    '#06b6d4',
    '#ef4444',
    '#ec4899',
  ];
  let acc = 0;
  for (let i = 0; i < seed.length; i++) {
    acc = (acc + seed.charCodeAt(i)) | 0;
  }
  return PALETTE[Math.abs(acc) % PALETTE.length];
}
