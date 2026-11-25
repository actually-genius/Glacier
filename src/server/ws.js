/**
 * WebSocket RPC handler for Glacier (`openDrawings`, `beginTool` / `nextToolArray` / `endTool`,
 * layer ownership (`ownLayer` / `disownLayer`), undo/redo, filters, and real-time cursor/chat sync).
 */

import crypto from 'node:crypto';
import { PNG } from 'pngjs';
import { ActiveStroke } from '../core/brush.js';
import { Layer } from '../core/canvas.js';
import { applyFilter } from '../core/filter.js';
import { decompressPixels } from '../core/history.js';
import { drawEllipse, drawLine, drawRect, floodFill, translateLayer } from '../core/tools.js';
import {
  decodeClientMsgpack,
  encodeMsgpack,
  LayerOp,
  ToolId,
} from '../protocol/index.js';
import { clamp } from '../core/blend.js';
import { nowMs, pickUserColor } from './state.js';

export function xpForNextLevel(level) {
  const l = Math.max(1, Math.floor(level));
  return 100 + (l - 1) * 60 + Math.pow(l - 1, 2) * 20;
}

export function computeLevelFromXp(xp) {
  let remaining = Math.max(0, Number(xp) || 0);
  let level = 1;
  while (remaining >= xpForNextLevel(level)) {
    remaining -= xpForNextLevel(level);
    level += 1;
  }
  return level;
}

function awardDrawProgress(room, userId, tool) {
  if (tool === ToolId.Eraser) return;
  const u = room.users.get(userId);
  if (!u) return;
  u.lines_drawn = (u.lines_drawn || 0) + 1;
  u.xp = (u.xp || 0) + 25;
  u.level = computeLevelFromXp(u.xp);
}

function sendServerMsg(socket, msg, preferBinary) {
  if (socket.readyState !== 1) return;
  if (preferBinary) {
    socket.send(encodeMsgpack(msg), { binary: true });
  } else {
    socket.send(JSON.stringify(msg));
  }
}

function hasLayerOwner(layer) {
  return Boolean(
    layer?.meta?.owner_id || layer?.meta?.owner_account_id || layer?.meta?.owner_username
  );
}

function isLayerOwnerOrBoardOwner(room, layer, userId) {
  if (!layer) return false;
  if (layer.meta.owner_id && layer.meta.owner_id === userId) return true;
  const presence = room.users.get(userId);
  if (!presence) return false;
  if (presence.account_id) {
    if (
      layer.meta.owner_account_id === presence.account_id ||
      layer.meta.owner_id === presence.account_id ||
      (room.board.ownerAccountId && room.board.ownerAccountId === presence.account_id)
    ) {
      return true;
    }
  }
  if (presence.username) {
    const uname = presence.username.toLowerCase();
    if (
      (layer.meta.owner_username && layer.meta.owner_username.toLowerCase() === uname) ||
      (layer.meta.owner_name && layer.meta.owner_name.toLowerCase() === uname)
    ) {
      return true;
    }
  }
  return false;
}

function canEditLayer(room, layerId, userId) {
  const layer = room.board.layer(layerId);
  if (!layer) return 'Layer not found';
  if (layer.meta.locked) return 'Layer is locked';
  if (hasLayerOwner(layer) && !isLayerOwnerOrBoardOwner(room, layer, userId)) {
    return 'Layer is owned by another artist';
  }
  return null;
}

function leaveRoom(room, userId) {
  room.unsubscribe(userId);
  room.users.delete(userId);
  let released = false;
  for (const l of room.board.layers) {
    if (l.meta.owner_id === userId && !l.meta.owner_account_id) {
      l.meta.owner_id = null;
      l.meta.owner_name = null;
      l.meta.owner_username = null;
      released = true;
    }
  }
  room.broadcast(userId, { op: 'removeUser', user_id: userId });
  if (released) {
    room.broadcast(null, {
      op: 'boardSync',
      board: room.board.meta(),
      layer_pngs: [],
    });
  }
}

function applyHistoryEntry(board, entry, isUndo) {
  if (entry.kind === 'layer_pixels') {
    const compressed = isUndo ? entry.before : entry.after;
    try {
      const raw = decompressPixels(compressed);
      const layer = board.layer(entry.layerId);
      if (!layer) return [];
      layer.pixels = raw;
      const b64 = layer.encodePngBase64(board.width, board.height);
      board.revision += 1;
      return [[entry.layerId, `data:image/png;base64,${b64}`]];
    } catch {
      return [];
    }
  }

  if (entry.kind === 'full_board') {
    const w = isUndo ? entry.beforeWidth : entry.afterWidth;
    const h = isUndo ? entry.beforeHeight : entry.afterHeight;
    const layersData = isUndo ? entry.beforeLayers : entry.afterLayers;
    board.width = w;
    board.height = h;
    board.layers = layersData.map(([meta, comp]) => {
      const layer = new Layer(meta.id, meta.name, 0, 0);
      layer.meta = { ...meta };
      try {
        layer.pixels = decompressPixels(comp);
      } catch {
        layer.pixels = new Uint8Array(w * h * 4);
      }
      return layer;
    });
    board.revision += 1;
    const out = [];
    for (const l of board.layers) {
      try {
        const b64 = l.encodePngBase64(board.width, board.height);
        out.push([l.meta.id, `data:image/png;base64,${b64}`]);
      } catch {
        // skip
      }
    }
    return out;
  }

  return [];
}

const LOCK_BLOCKED_OPS = new Set([
  'beginTool',
  'nextToolArray',
  'endTool',
  'shapeTool',
  'paintBucket',
  'applyFilter',
  'moveLayer',
  'importImage',
  'layerAction',
  'updateLayerMeta',
  'ownLayer',
  'disownLayer',
  'reorderLayers',
  'resizeDrawing',
  'updateTitle',
  'undo',
  'redo',
]);

function handleRoomCommand(userId, room, cmd, state = null) {
  if (room.board.locked && LOCK_BLOCKED_OPS.has(cmd.op)) {
    if (cmd.stroke_id) room.activeStrokes.delete(cmd.stroke_id);
    if (cmd.op !== 'nextToolArray') {
      room.sendTargeted(userId, {
        op: 'toast',
        message: 'Board is locked — drawing and editing are disabled',
      });
    }
    return;
  }

  switch (cmd.op) {
    case 'cursor': {
      const u = room.users.get(userId);
      if (u) {
        u.cursor_x = cmd.x;
        u.cursor_y = cmd.y;
        u.active_tool = cmd.tool;
      }
      room.broadcast(userId, {
        op: 'cursor',
        user_id: userId,
        x: cmd.x,
        y: cmd.y,
        tool: cmd.tool,
      });
      break;
    }

    case 'beginTool': {
      const err = canEditLayer(room, cmd.layer_id, userId);
      if (err) {
        room.sendTargeted(userId, { op: 'toast', message: err });
        return;
      }
      const w = room.board.width;
      const h = room.board.height;
      const layer = room.board.layer(cmd.layer_id);
      if (!layer) return;
      const stroke = ActiveStroke.begin(
        cmd.stroke_id,
        cmd.tool,
        cmd.layer_id,
        cmd.color,
        cmd.secondary_color,
        cmd.brush,
        cmd.point,
        layer,
        w,
        h
      );
      room.activeStrokes.set(cmd.stroke_id, stroke);
      room.broadcast(userId, {
        op: 'beginTool',
        user_id: userId,
        stroke_id: cmd.stroke_id,
        tool: cmd.tool,
        layer_id: cmd.layer_id,
        color: cmd.color,
        secondary_color: cmd.secondary_color,
        brush: cmd.brush,
        point: cmd.point,
      });
      break;
    }

    case 'nextToolArray': {
      const stroke = room.activeStrokes.get(cmd.stroke_id);
      if (!stroke) return;
      const layer = room.board.layer(stroke.layerId);
      if (layer) {
        stroke.advance(cmd.points || [], layer, room.board.width, room.board.height);
      }
      room.broadcast(userId, {
        op: 'nextToolArray',
        user_id: userId,
        stroke_id: cmd.stroke_id,
        points: cmd.points || [],
      });
      break;
    }

    case 'endTool': {
      const stroke = room.activeStrokes.get(cmd.stroke_id);
      if (!stroke) return;
      room.activeStrokes.delete(cmd.stroke_id);
      const layer = room.board.layer(stroke.layerId);
      const after = layer ? layer.pixels : new Uint8Array(0);
      room.history.pushLayerDiff(stroke.layerId, stroke.basePixels, after);
      room.board.revision += 1;
      awardDrawProgress(room, userId, stroke.tool);
      state?.scheduleSaveRoom(room.board.id);
      room.broadcast(userId, {
        op: 'endTool',
        user_id: userId,
        stroke_id: cmd.stroke_id,
        revision: room.board.revision,
      });
      break;
    }

    case 'cancelTool': {
      const stroke = room.activeStrokes.get(cmd.stroke_id);
      if (!stroke) return;
      room.activeStrokes.delete(cmd.stroke_id);
      const layer = room.board.layer(stroke.layerId);
      if (layer) {
        layer.pixels = stroke.basePixels;
      }
      room.broadcast(userId, {
        op: 'cancelTool',
        user_id: userId,
        stroke_id: cmd.stroke_id,
      });
      break;
    }

    case 'shapeTool': {
      const err = canEditLayer(room, cmd.layer_id, userId);
      if (err) {
        room.sendTargeted(userId, { op: 'toast', message: err });
        return;
      }
      const w = room.board.width;
      const h = room.board.height;
      const layer = room.board.layer(cmd.layer_id);
      if (!layer) return;
      const before = new Uint8Array(layer.pixels);
      if (cmd.tool === ToolId.Rect) {
        drawRect(layer, w, h, cmd.x0, cmd.y0, cmd.x1, cmd.y1, cmd.color, cmd.stroke_width, Boolean(cmd.filled));
      } else if (cmd.tool === ToolId.Ellipse) {
        drawEllipse(layer, w, h, cmd.x0, cmd.y0, cmd.x1, cmd.y1, cmd.color, cmd.stroke_width, Boolean(cmd.filled));
      } else {
        drawLine(layer, w, h, cmd.x0, cmd.y0, cmd.x1, cmd.y1, cmd.color, cmd.stroke_width);
      }
      const after = new Uint8Array(layer.pixels);
      room.history.pushLayerDiff(cmd.layer_id, before, after);
      room.board.revision += 1;
      awardDrawProgress(room, userId, cmd.tool);
      state?.scheduleSaveRoom(room.board.id);
      room.broadcast(null, {
        op: 'boardSync',
        board: room.board.meta(),
        layer_pngs: room.singleLayerPngs(cmd.layer_id),
      });
      break;
    }

    case 'paintBucket': {
      const err = canEditLayer(room, cmd.layer_id, userId);
      if (err) {
        room.sendTargeted(userId, { op: 'toast', message: err });
        return;
      }
      const w = room.board.width;
      const h = room.board.height;
      const layer = room.board.layer(cmd.layer_id);
      if (!layer) return;
      const before = new Uint8Array(layer.pixels);
      if (floodFill(layer, w, h, cmd.x, cmd.y, cmd.color, cmd.tolerance ?? 24)) {
        const after = new Uint8Array(layer.pixels);
        room.history.pushLayerDiff(cmd.layer_id, before, after);
        room.board.revision += 1;
        state?.scheduleSaveRoom(room.board.id);
        room.broadcast(null, {
          op: 'boardSync',
          board: room.board.meta(),
          layer_pngs: room.singleLayerPngs(cmd.layer_id),
        });
      }
      break;
    }

    case 'applyFilter': {
      const err = canEditLayer(room, cmd.layer_id, userId);
      if (err) {
        room.sendTargeted(userId, { op: 'toast', message: err });
        return;
      }
      const w = room.board.width;
      const h = room.board.height;
      const layer = room.board.layer(cmd.layer_id);
      if (!layer) return;
      const before = new Uint8Array(layer.pixels);
      applyFilter(layer.pixels, w, h, cmd.filter);
      const after = new Uint8Array(layer.pixels);
      room.history.pushLayerDiff(cmd.layer_id, before, after);
      room.board.revision += 1;
      state?.scheduleSaveRoom(room.board.id);
      room.broadcast(null, {
        op: 'boardSync',
        board: room.board.meta(),
        layer_pngs: room.singleLayerPngs(cmd.layer_id),
      });
      break;
    }

    case 'moveLayer': {
      const err = canEditLayer(room, cmd.layer_id, userId);
      if (err) {
        room.sendTargeted(userId, { op: 'toast', message: err });
        return;
      }
      const dx = Math.trunc(Number(cmd.dx) || 0);
      const dy = Math.trunc(Number(cmd.dy) || 0);
      if (dx === 0 && dy === 0) return;
      const w = room.board.width;
      const h = room.board.height;
      const layer = room.board.layer(cmd.layer_id);
      if (!layer) return;
      const before = new Uint8Array(layer.pixels);
      translateLayer(layer, w, h, dx, dy);
      const after = new Uint8Array(layer.pixels);
      room.history.pushLayerDiff(cmd.layer_id, before, after);
      room.board.revision += 1;
      state?.scheduleSaveRoom(room.board.id);
      room.broadcast(null, {
        op: 'boardSync',
        board: room.board.meta(),
        layer_pngs: room.singleLayerPngs(cmd.layer_id),
      });
      break;
    }

    case 'importImage': {
      const b64 = String(cmd.png_base64 || '').replace(/^data:image\/png;base64,/, '');
      if (!b64) return;
      let decoded;
      try {
        decoded = PNG.sync.read(Buffer.from(b64, 'base64'));
      } catch {
        room.sendTargeted(userId, { op: 'toast', message: 'Could not decode pasted image' });
        return;
      }

      const w = room.board.width;
      const h = room.board.height;
      const createLayer = Boolean(cmd.create_layer);
      let targetLayer = null;
      let beforeLayers = null;
      let beforeLayerPixels = null;

      if (createLayer) {
        beforeLayers = room.board.layers.map((l) => [{ ...l.meta }, new Uint8Array(l.pixels)]);
        const u = room.users.get(userId);
        const uname = u?.username || u?.name || null;
        const label = String(cmd.layer_name || 'Imported Image').slice(0, 60);
        targetLayer = room.board.addLayer(
          label,
          userId,
          uname,
          u?.account_id || null,
          u?.username || null
        );
      } else {
        const err = canEditLayer(room, cmd.layer_id, userId);
        if (err) {
          room.sendTargeted(userId, { op: 'toast', message: err });
          return;
        }
        targetLayer = room.board.layer(cmd.layer_id);
        if (!targetLayer) return;
        beforeLayerPixels = new Uint8Array(targetLayer.pixels);
      }

      const ox = Math.round(Number(cmd.x) || 0);
      const oy = Math.round(Number(cmd.y) || 0);
      const alphaLocked = Boolean(targetLayer.meta.opacity_locked);

      for (let sy = 0; sy < decoded.height; sy++) {
        const dy = oy + sy;
        if (dy < 0 || dy >= h) continue;
        for (let sx = 0; sx < decoded.width; sx++) {
          const dx = ox + sx;
          if (dx < 0 || dx >= w) continue;
          const sOff = (sy * decoded.width + sx) * 4;
          const dOff = (dy * w + dx) * 4;
          const sa = decoded.data[sOff + 3] / 255.0;
          if (sa <= 0) continue;
          const ba = targetLayer.pixels[dOff + 3] / 255.0;
          if (alphaLocked && ba <= 0) continue;

          if (alphaLocked) {
            for (let c = 0; c < 3; c++) {
              targetLayer.pixels[dOff + c] = clamp(
                Math.round(targetLayer.pixels[dOff + c] * (1 - sa) + decoded.data[sOff + c] * sa),
                0,
                255
              );
            }
          } else {
            const outA = sa + ba * (1 - sa);
            if (outA > 1e-5) {
              for (let c = 0; c < 3; c++) {
                targetLayer.pixels[dOff + c] = clamp(
                  Math.round(
                    (decoded.data[sOff + c] * sa + targetLayer.pixels[dOff + c] * ba * (1 - sa)) /
                      outA
                  ),
                  0,
                  255
                );
              }
              targetLayer.pixels[dOff + 3] = clamp(Math.round(outA * 255), 0, 255);
            }
          }
        }
      }

      if (createLayer && beforeLayers) {
        const afterLayers = room.board.layers.map((l) => [{ ...l.meta }, new Uint8Array(l.pixels)]);
        room.history.pushBoardDiff(w, h, beforeLayers, w, h, afterLayers);
      } else if (beforeLayerPixels) {
        room.history.pushLayerDiff(targetLayer.meta.id, beforeLayerPixels, new Uint8Array(targetLayer.pixels));
        room.board.revision += 1;
      }

      state?.scheduleSaveRoom(room.board.id);
      room.broadcast(null, {
        op: 'boardSync',
        board: room.board.meta(),
        layer_pngs: room.singleLayerPngs(targetLayer.meta.id),
        focus_layer_id: targetLayer.meta.id,
        focus_user_id: userId,
      });
      break;
    }

    case 'layerAction': {
      const beforeW = room.board.width;
      const beforeH = room.board.height;
      const beforeLayers = room.board.layers.map((l) => [{ ...l.meta }, new Uint8Array(l.pixels)]);
      let changed = false;
      let affectedLayer = null;

      switch (cmd.action) {
        case LayerOp.Add: {
          const u = room.users.get(userId);
          const uname = u?.username || u?.name || null;
          const l = room.board.addLayer(
            cmd.name ?? null,
            userId,
            uname,
            u?.account_id || null,
            u?.username || null
          );
          affectedLayer = l.meta.id;
          changed = true;
          break;
        }
        case LayerOp.Duplicate: {
          if (cmd.layer_id) {
            const l = room.board.duplicateLayer(cmd.layer_id);
            if (l) {
              affectedLayer = l.meta.id;
              changed = true;
            }
          }
          break;
        }
        case LayerOp.Remove: {
          if (cmd.layer_id) {
            changed = room.board.removeLayer(cmd.layer_id);
          }
          break;
        }
        case LayerOp.Clear: {
          if (cmd.layer_id && canEditLayer(room, cmd.layer_id, userId) === null) {
            const l = room.board.layer(cmd.layer_id);
            if (l) {
              l.clear();
              room.board.revision += 1;
              affectedLayer = cmd.layer_id;
              changed = true;
            }
          }
          break;
        }
        case LayerOp.Merge:
        case LayerOp.Transfer: {
          if (cmd.layer_id) {
            const targetId = room.board.mergeDown(cmd.layer_id);
            if (targetId) {
              affectedLayer = targetId;
              changed = true;
            }
          }
          break;
        }
        case LayerOp.MoveUp: {
          if (cmd.layer_id) changed = room.board.moveLayer(cmd.layer_id, 1);
          break;
        }
        case LayerOp.MoveDown: {
          if (cmd.layer_id) changed = room.board.moveLayer(cmd.layer_id, -1);
          break;
        }
        case LayerOp.MoveToTop: {
          if (cmd.layer_id) changed = room.board.moveLayerTo(cmd.layer_id, true);
          break;
        }
        case LayerOp.MoveToBottom: {
          if (cmd.layer_id) changed = room.board.moveLayerTo(cmd.layer_id, false);
          break;
        }
        case LayerOp.Trim:
          break;
      }

      if (changed) {
        const afterW = room.board.width;
        const afterH = room.board.height;
        const afterLayers = room.board.layers.map((l) => [{ ...l.meta }, new Uint8Array(l.pixels)]);
        room.history.pushBoardDiff(beforeW, beforeH, beforeLayers, afterW, afterH, afterLayers);
        const pngs = affectedLayer ? room.singleLayerPngs(affectedLayer) : [];
        state?.scheduleSaveRoom(room.board.id);
        room.broadcast(null, {
          op: 'boardSync',
          board: room.board.meta(),
          layer_pngs: pngs,
        });
      }
      break;
    }

    case 'updateLayerMeta': {
      const l = room.board.layer(cmd.layer_id);
      if (!l) return;
      if (cmd.name !== undefined && cmd.name !== null) l.meta.name = cmd.name;
      if (cmd.opacity !== undefined && cmd.opacity !== null) l.meta.opacity = clamp(cmd.opacity, 0.0, 1.0);
      if (cmd.blend_mode !== undefined && cmd.blend_mode !== null) l.meta.blend_mode = cmd.blend_mode;
      if (cmd.visible !== undefined && cmd.visible !== null) l.meta.visible = Boolean(cmd.visible);
      if (cmd.locked !== undefined && cmd.locked !== null) l.meta.locked = Boolean(cmd.locked);
      if (cmd.opacity_locked !== undefined && cmd.opacity_locked !== null) {
        l.meta.opacity_locked = Boolean(cmd.opacity_locked);
      }
      if (cmd.clipping_group !== undefined && cmd.clipping_group !== null) {
        l.meta.clipping_group = Boolean(cmd.clipping_group);
      }
      room.board.revision += 1;
      state?.scheduleSaveRoom(room.board.id);
      room.broadcast(null, {
        op: 'boardSync',
        board: room.board.meta(),
        layer_pngs: [],
      });
      break;
    }

    case 'ownLayer': {
      const u = room.users.get(userId);
      const uname = u?.username || u?.name || null;
      const l = room.board.layer(cmd.layer_id);
      if (l && (!hasLayerOwner(l) || isLayerOwnerOrBoardOwner(room, l, userId))) {
        l.meta.owner_id = userId;
        l.meta.owner_name = uname;
        l.meta.owner_account_id = u?.account_id || null;
        l.meta.owner_username = u?.username || null;
        room.board.revision += 1;
        state?.scheduleSaveRoom(room.board.id);
        room.broadcast(null, {
          op: 'boardSync',
          board: room.board.meta(),
          layer_pngs: [],
        });
      }
      break;
    }

    case 'disownLayer': {
      const l = room.board.layer(cmd.layer_id);
      if (l && hasLayerOwner(l) && isLayerOwnerOrBoardOwner(room, l, userId)) {
        l.meta.owner_id = null;
        l.meta.owner_name = null;
        l.meta.owner_account_id = null;
        l.meta.owner_username = null;
        room.board.revision += 1;
        state?.scheduleSaveRoom(room.board.id);
        room.broadcast(null, {
          op: 'boardSync',
          board: room.board.meta(),
          layer_pngs: [],
        });
      }
      break;
    }

    case 'reorderLayers': {
      room.board.reorderLayers(cmd.order || []);
      state?.scheduleSaveRoom(room.board.id);
      room.broadcast(null, {
        op: 'boardSync',
        board: room.board.meta(),
        layer_pngs: [],
      });
      break;
    }

    case 'resizeDrawing': {
      room.board.resize(cmd.width, cmd.height);
      state?.scheduleSaveRoom(room.board.id);
      room.broadcast(null, {
        op: 'boardSync',
        board: room.board.meta(),
        layer_pngs: room.layerPngs(),
      });
      break;
    }

    case 'updateTitle': {
      room.board.title = String(cmd.title ?? '');
      room.board.revision += 1;
      state?.scheduleSaveRoom(room.board.id);
      room.broadcast(null, {
        op: 'boardSync',
        board: room.board.meta(),
        layer_pngs: [],
      });
      break;
    }

    case 'undo': {
      const entry = room.history.popUndo();
      if (entry) {
        const pngs = applyHistoryEntry(room.board, entry, true);
        state?.scheduleSaveRoom(room.board.id);
        room.broadcast(null, {
          op: 'boardSync',
          board: room.board.meta(),
          layer_pngs: pngs,
        });
      }
      break;
    }

    case 'redo': {
      const entry = room.history.popRedo();
      if (entry) {
        const pngs = applyHistoryEntry(room.board, entry, false);
        state?.scheduleSaveRoom(room.board.id);
        room.broadcast(null, {
          op: 'boardSync',
          board: room.board.meta(),
          layer_pngs: pngs,
        });
      }
      break;
    }

    case 'chat': {
      const trimmed = String(cmd.text ?? '').trim();
      if (!trimmed) return;
      const u = room.users.get(userId);
      const entry = {
        user_id: userId,
        user_name: u?.name || 'Artist',
        color: u?.color || '#1679ea',
        text: trimmed,
        timestamp_ms: nowMs(),
      };
      room.chatHistory.push(entry);
      if (room.chatHistory.length > 100) {
        room.chatHistory.shift();
      }
      room.broadcast(null, { op: 'chat', entry });
      break;
    }

    default:
      break;
  }
}

export function evictUnauthorizedUsers(room) {
  for (const [uid, presence] of Array.from(room.users.entries())) {
    const accountMock = presence.account_id ? { id: presence.account_id } : null;
    if (!room.board.canAccess(accountMock)) {
      room.sendTargeted(uid, {
        op: 'error',
        code: 'FORBIDDEN',
        message: 'Access to this private board was revoked.',
      });
      leaveRoom(room, uid);
    }
  }
}

export function handleSocket(socket, state, req = null) {
  const accountUser = req ? state.auth.getUserFromRequest(req) : null;
  const userId = `u_${crypto.randomBytes(5).toString('hex')}`;
  const userColor = pickUserColor(userId);
  let joinedRoom = null;
  let preferBinary = false;

  socket.on('message', (data, isBinary) => {
    let cmd = null;
    try {
      if (isBinary) {
        preferBinary = true;
        cmd = decodeClientMsgpack(new Uint8Array(data));
      } else {
        preferBinary = false;
        cmd = JSON.parse(data.toString('utf8'));
      }
    } catch {
      cmd = null;
    }

    if (!cmd || typeof cmd !== 'object' || typeof cmd.op !== 'string') {
      sendServerMsg(socket, { op: 'error', message: 'Invalid RPC payload' }, preferBinary);
      return;
    }

    if (cmd.op === 'openDrawings') {
      if (joinedRoom) {
        leaveRoom(joinedRoom, userId);
        joinedRoom = null;
      }
      const room = state.getOrCreateRoom(cmd.drawing_id);
      if (!room.board.canAccess(accountUser)) {
        sendServerMsg(
          socket,
          {
            op: 'error',
            code: 'FORBIDDEN',
            message: accountUser
              ? 'This board is private. You do not have access.'
              : 'This board is private. Sign in to continue.',
          },
          preferBinary
        );
        return;
      }

      const displayName =
        cmd.user_name && cmd.user_name.trim().length > 0
          ? cmd.user_name
          : accountUser
            ? accountUser.displayName || accountUser.username
            : `Artist-${userId.slice(2, 6)}`;
      const lastLayer = room.board.layers[room.board.layers.length - 1];
      const presence = {
        user_id: userId,
        account_id: accountUser ? accountUser.id : null,
        username: accountUser ? accountUser.username : null,
        name: displayName,
        color: userColor,
        level: 1,
        xp: 0,
        lines_drawn: 0,
        cursor_x: 0.0,
        cursor_y: 0.0,
        active_tool: ToolId.Brush,
        active_layer_id: lastLayer ? lastLayer.meta.id : null,
      };
      room.users.set(userId, presence);
      room.subscribe(userId, (msg) => {
        sendServerMsg(socket, msg, preferBinary);
      });

      sendServerMsg(socket, { op: 'init', user: presence }, preferBinary);
      sendServerMsg(
        socket,
        {
          op: 'drawingLoaded',
          board: room.board.meta(),
          layer_pngs: room.layerPngs(),
          users: Array.from(room.users.values()),
          chat_history: [...room.chatHistory],
        },
        preferBinary
      );
      room.broadcast(userId, { op: 'addUser', user: presence });
      joinedRoom = room;
      return;
    }

    if (!joinedRoom) {
      sendServerMsg(socket, { op: 'error', message: 'Open a drawing first' }, preferBinary);
      return;
    }

    handleRoomCommand(userId, joinedRoom, cmd, state);
  });

  socket.on('close', () => {
    if (joinedRoom) {
      leaveRoom(joinedRoom, userId);
      joinedRoom = null;
    }
  });
}
