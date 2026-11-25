/**
 * Collaborative canvas, layers, clipping groups, alpha lock, and PNG/JPEG export for Glacier.
 */

import { PNG } from 'pngjs';
import jpeg from 'jpeg-js';
import { BlendMode } from '../protocol/index.js';
import { blendPixel, clamp } from './blend.js';

export class Layer {
  constructor(id, name, width, height) {
    const byteLen = width * height * 4;
    this.meta = {
      id,
      name,
      opacity: 1.0,
      blend_mode: BlendMode.Normal,
      visible: true,
      locked: false,
      opacity_locked: false,
      clipping_group: false,
      owner_id: null,
      owner_name: null,
      owner_account_id: null,
      owner_username: null,
    };
    this.pixels = new Uint8Array(byteLen);
  }

  clone() {
    const copy = new Layer(this.meta.id, this.meta.name, 0, 0);
    copy.meta = { ...this.meta };
    copy.pixels = new Uint8Array(this.pixels);
    return copy;
  }

  clear() {
    this.pixels.fill(0);
  }

  encodePng(width, height) {
    if (this.pixels.length !== width * height * 4) {
      throw new Error('invalid layer buffer dimensions');
    }
    const png = new PNG({ width, height });
    png.data = Buffer.from(this.pixels);
    return PNG.sync.write(png);
  }

  encodePngBase64(width, height) {
    return this.encodePng(width, height).toString('base64');
  }
}

export class Board {
  constructor(id, title, width, height, options = {}) {
    const w = clamp(Math.floor(width), 16, 4096);
    const h = clamp(Math.floor(height), 16, 4096);
    const layer1 = new Layer('layer-1', 'Layer #1', w, h);
    layer1.meta.visible = true;
    const now = Date.now();
    this.id = String(id);
    this.title = String(title);
    this.width = w;
    this.height = h;
    this.background = Array.isArray(options.background) && options.background.length === 4
      ? options.background.map((v) => clamp(Math.round(Number(v) || 0), 0, 255))
      : [255, 255, 255, 255];
    this.revision = Number(options.revision) || 1;
    this.layers = [layer1];
    this._nextLayerSeq = Number(options.nextLayerSeq) || 2;
    this.isPrivate = Boolean(options.isPrivate);
    this.pinned = Boolean(options.pinned);
    this.locked = Boolean(options.locked);
    this.createdAt = Number(options.createdAt) || now;
    this.updatedAt = Number(options.updatedAt) || this.createdAt;
    this.ownerAccountId = options.ownerAccountId || null;
    this.ownerUsername = options.ownerUsername || null;
    this.allowedAccountIds = new Set(options.allowedAccountIds || []);
    this.allowedUsernames = new Set(options.allowedUsernames || []);
  }

  canAccess(accountUser) {
    if (!this.isPrivate) return true;
    if (!accountUser || !accountUser.id) return false;
    if (this.ownerAccountId === accountUser.id) return true;
    return this.allowedAccountIds.has(accountUser.id);
  }

  isOwner(accountUser) {
    return Boolean(accountUser && this.ownerAccountId && this.ownerAccountId === accountUser.id);
  }

  canManageLock(accountUser) {
    if (!accountUser) return false;
    if (this.isOwner(accountUser)) return true;
    return !accountUser.mustChangeCredentials && (accountUser.role === 'moderator' || accountUser.role === 'owner');
  }

  meta() {
    return {
      id: this.id,
      title: this.title,
      width: this.width,
      height: this.height,
      background: [...this.background],
      revision: this.revision,
      layers: this.layers.map((l) => ({ ...l.meta })),
      is_private: this.isPrivate,
      pinned: this.pinned,
      locked: this.locked,
      created_at: this.createdAt,
      owner_account_id: this.ownerAccountId,
      owner_username: this.ownerUsername,
      allowed_usernames: Array.from(this.allowedUsernames),
    };
  }

  toGlacierData({ includeAccess = false } = {}) {
    const data = {
      format: 'glacier-board-v1',
      version: 1,
      id: this.id,
      title: this.title,
      width: this.width,
      height: this.height,
      background: [...this.background],
      revision: this.revision,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
      locked: this.locked,
      pinned: this.pinned,
      isPrivate: this.isPrivate,
      ownerAccountId: this.ownerAccountId,
      ownerUsername: this.ownerUsername,
      nextLayerSeq: this._nextLayerSeq,
      layers: this.layers.map((l) => ({
        ...l.meta,
        png_base64: l.encodePngBase64(this.width, this.height),
      })),
    };
    if (includeAccess) {
      data.allowedAccountIds = Array.from(this.allowedAccountIds);
      data.allowedUsernames = Array.from(this.allowedUsernames);
    }
    return data;
  }

  static fromGlacierData(data, options = {}) {
    if (!data || typeof data !== 'object') {
      throw new Error('Invalid .glacier board file');
    }
    if (data.format && data.format !== 'glacier-board-v1') {
      throw new Error('Unsupported Glacier board format');
    }
    const width = Number(data.width);
    const height = Number(data.height);
    if (!Number.isFinite(width) || !Number.isFinite(height) || width < 16 || height < 16 || width > 4096 || height > 4096) {
      throw new Error('Invalid board dimensions in .glacier file');
    }
    const rawLayers = Array.isArray(data.layers) ? data.layers : [];
    if (rawLayers.length === 0) {
      throw new Error('No layers found in .glacier file');
    }

    const id = options.id ?? String(data.id || 'board');
    const title = options.title ?? String(data.title || 'Imported Board');
    const keepLayerOwners = options.keepLayerOwners !== false;

    const board = new Board(id, title, width, height, {
      background: data.background,
      revision: options.revision ?? data.revision ?? 1,
      createdAt: options.createdAt ?? data.createdAt ?? Date.now(),
      updatedAt: options.updatedAt ?? data.updatedAt ?? Date.now(),
      locked: options.locked ?? Boolean(data.locked),
      pinned: options.pinned ?? Boolean(data.pinned),
      isPrivate: options.isPrivate ?? Boolean(data.isPrivate),
      ownerAccountId: options.ownerAccountId !== undefined ? options.ownerAccountId : data.ownerAccountId || null,
      ownerUsername: options.ownerUsername !== undefined ? options.ownerUsername : data.ownerUsername || null,
      allowedAccountIds: options.allowedAccountIds ?? data.allowedAccountIds ?? [],
      allowedUsernames: options.allowedUsernames ?? data.allowedUsernames ?? [],
      nextLayerSeq: Number(data.nextLayerSeq) || rawLayers.length + 1,
    });

    const decodedLayers = [];
    let maxSeq = 1;
    for (let i = 0; i < rawLayers.length; i++) {
      const rl = rawLayers[i];
      if (!rl || typeof rl !== 'object') continue;
      const lid = String(rl.id || `layer-${i + 1}`);
      const m = /^layer-(\d+)$/.exec(lid);
      if (m) maxSeq = Math.max(maxSeq, Number(m[1]) + 1);
      const layer = new Layer(lid, String(rl.name || `Layer #${i + 1}`), board.width, board.height);
      layer.meta = {
        id: lid,
        name: String(rl.name || `Layer #${i + 1}`),
        opacity: clamp(Number(rl.opacity ?? 1), 0, 1),
        blend_mode: typeof rl.blend_mode === 'string' ? rl.blend_mode : BlendMode.Normal,
        visible: rl.visible !== undefined ? Boolean(rl.visible) : true,
        locked: Boolean(rl.locked),
        opacity_locked: Boolean(rl.opacity_locked),
        clipping_group: Boolean(rl.clipping_group),
        owner_id: keepLayerOwners ? (rl.owner_id ?? null) : null,
        owner_name: keepLayerOwners ? (rl.owner_name ?? null) : null,
        owner_account_id: keepLayerOwners ? (rl.owner_account_id ?? null) : null,
        owner_username: keepLayerOwners ? (rl.owner_username ?? null) : null,
      };
      if (typeof rl.png_base64 === 'string' && rl.png_base64.length > 0) {
        const cleanB64 = rl.png_base64.replace(/^data:image\/png;base64,/, '');
        const decoded = PNG.sync.read(Buffer.from(cleanB64, 'base64'));
        if (decoded.width === board.width && decoded.height === board.height) {
          layer.pixels = new Uint8Array(decoded.data);
        } else {
          const copyW = Math.min(decoded.width, board.width);
          const copyH = Math.min(decoded.height, board.height);
          for (let y = 0; y < copyH; y++) {
            const s = y * decoded.width * 4;
            const d = y * board.width * 4;
            layer.pixels.set(decoded.data.subarray(s, s + copyW * 4), d);
          }
        }
      }
      decodedLayers.push(layer);
    }

    if (decodedLayers.length === 0) {
      throw new Error('Failed to decode layers from .glacier file');
    }
    board.layers = decodedLayers;
    board._nextLayerSeq = Math.max(board._nextLayerSeq, maxSeq);
    return board;
  }

  layerIndex(layerId) {
    return this.layers.findIndex((l) => l.meta.id === layerId);
  }

  layer(layerId) {
    return this.layers.find((l) => l.meta.id === layerId) || null;
  }

  addLayer(name = null, ownerId = null, ownerName = null, ownerAccountId = null, ownerUsername = null) {
    const seq = this._nextLayerSeq++;
    const id = `layer-${seq}`;
    const label = name || `Layer #${seq}`;
    const layer = new Layer(id, label, this.width, this.height);
    layer.meta.owner_id = ownerId;
    layer.meta.owner_name = ownerName;
    layer.meta.owner_account_id = ownerAccountId;
    layer.meta.owner_username = ownerUsername;
    this.layers.push(layer);
    this.revision += 1;
    return layer;
  }

  duplicateLayer(layerId) {
    const idx = this.layerIndex(layerId);
    if (idx === -1) return null;
    const seq = this._nextLayerSeq++;
    const cloned = this.layers[idx].clone();
    cloned.meta.id = `layer-${seq}`;
    cloned.meta.name = `${cloned.meta.name} copy`;
    this.layers.splice(idx + 1, 0, cloned);
    this.revision += 1;
    return cloned;
  }

  removeLayer(layerId) {
    if (this.layers.length <= 1) return false;
    const idx = this.layerIndex(layerId);
    if (idx === -1) return false;
    this.layers.splice(idx, 1);
    this.revision += 1;
    return true;
  }

  moveLayer(layerId, delta) {
    const idx = this.layerIndex(layerId);
    if (idx === -1) return false;
    const newIdx = clamp(idx + delta, 0, this.layers.length - 1);
    if (newIdx === idx) return false;
    const [item] = this.layers.splice(idx, 1);
    this.layers.splice(newIdx, 0, item);
    this.revision += 1;
    return true;
  }

  moveLayerTo(layerId, toTop) {
    const idx = this.layerIndex(layerId);
    if (idx === -1) return false;
    const target = toTop ? this.layers.length - 1 : 0;
    if (idx === target) return false;
    const [item] = this.layers.splice(idx, 1);
    this.layers.splice(target, 0, item);
    this.revision += 1;
    return true;
  }

  mergeDown(layerId) {
    const idx = this.layerIndex(layerId);
    if (idx <= 0) return null;
    const [top] = this.layers.splice(idx, 1);
    const bottom = this.layers[idx - 1];
    if (top.meta.visible) {
      const totalPx = this.width * this.height;
      for (let p = 0; p < totalPx; p++) {
        const off = p * 4;
        const dst = [
          bottom.pixels[off],
          bottom.pixels[off + 1],
          bottom.pixels[off + 2],
          bottom.pixels[off + 3],
        ];
        const src = [
          top.pixels[off],
          top.pixels[off + 1],
          top.pixels[off + 2],
          top.pixels[off + 3],
        ];
        const out = blendPixel(dst, src, top.meta.blend_mode, top.meta.opacity, p);
        bottom.pixels[off] = out[0];
        bottom.pixels[off + 1] = out[1];
        bottom.pixels[off + 2] = out[2];
        bottom.pixels[off + 3] = out[3];
      }
    }
    this.revision += 1;
    return bottom.meta.id;
  }

  reorderLayers(order) {
    const reordered = [];
    const remaining = [...this.layers];
    for (const id of order) {
      const pos = remaining.findIndex((l) => l.meta.id === id);
      if (pos !== -1) {
        reordered.push(remaining.splice(pos, 1)[0]);
      }
    }
    reordered.push(...remaining);
    this.layers = reordered;
    this.revision += 1;
  }

  resize(newW, newH) {
    const w = clamp(Math.floor(newW), 16, 4096);
    const h = clamp(Math.floor(newH), 16, 4096);
    if (w === this.width && h === this.height) return;
    const copyW = Math.min(this.width, w);
    const copyH = Math.min(this.height, h);
    const oldW = this.width;
    for (const layer of this.layers) {
      const next = new Uint8Array(w * h * 4);
      for (let y = 0; y < copyH; y++) {
        const srcStart = y * oldW * 4;
        const dstStart = y * w * 4;
        next.set(layer.pixels.subarray(srcStart, srcStart + copyW * 4), dstStart);
      }
      layer.pixels = next;
    }
    this.width = w;
    this.height = h;
    this.revision += 1;
  }

  /**
   * Composite all visible layers over the board background into a flat RGBA8 buffer.
   * Supports Glacier's `clipping_group` (clipping mask onto the nearest non-clipped base layer below).
   */
  compositeRgba() {
    return this.compositeRect(0, 0, this.width, this.height, true);
  }

  compositeRect(rx, ry, rw, rh, includeBackground = true) {
    const clampedW = Math.min(rw, Math.max(0, this.width - rx));
    const clampedH = Math.min(rh, Math.max(0, this.height - ry));
    const out = new Uint8Array(clampedW * clampedH * 4);

    if (includeBackground && this.background[3] > 0) {
      const [br, bg, bb, ba] = this.background;
      for (let i = 0; i < out.length; i += 4) {
        out[i] = br;
        out[i + 1] = bg;
        out[i + 2] = bb;
        out[i + 3] = ba;
      }
    }

    let baseAlphaIdx = null;
    for (let li = 0; li < this.layers.length; li++) {
      const layer = this.layers[li];
      if (!layer.meta.clipping_group) {
        baseAlphaIdx = li;
      }
      if (!layer.meta.visible || layer.meta.opacity <= 0.0) {
        continue;
      }
      const clipBase =
        layer.meta.clipping_group && baseAlphaIdx !== null ? this.layers[baseAlphaIdx] : null;

      for (let dy = 0; dy < clampedH; dy++) {
        const y = ry + dy;
        const rowOff = (y * this.width + rx) * 4;
        const outRow = dy * clampedW * 4;
        for (let dx = 0; dx < clampedW; dx++) {
          const sOff = rowOff + dx * 4;
          const dOff = outRow + dx * 4;
          let sa = layer.pixels[sOff + 3];
          if (sa === 0) continue;

          if (clipBase) {
            const ba = clipBase.pixels[sOff + 3] / 255.0;
            sa = Math.round(sa * ba);
            if (sa === 0) continue;
          }

          const src = [layer.pixels[sOff], layer.pixels[sOff + 1], layer.pixels[sOff + 2], sa];
          const dst = [out[dOff], out[dOff + 1], out[dOff + 2], out[dOff + 3]];
          const seed =
            (Math.imul(y, 73856093) ^
              Math.imul(rx + dx, 19349663) ^
              Math.imul(li, 83492791)) >>>
            0;
          const blended = blendPixel(dst, src, layer.meta.blend_mode, layer.meta.opacity, seed);
          out[dOff] = blended[0];
          out[dOff + 1] = blended[1];
          out[dOff + 2] = blended[2];
          out[dOff + 3] = blended[3];
        }
      }
    }

    return out;
  }

  exportPng() {
    const rgba = this.compositeRgba();
    const png = new PNG({ width: this.width, height: this.height });
    png.data = Buffer.from(rgba);
    return PNG.sync.write(png);
  }

  exportJpeg(quality = 92) {
    const rgba = this.compositeRgba();
    const encoded = jpeg.encode(
      {
        data: Buffer.from(rgba),
        width: this.width,
        height: this.height,
      },
      quality
    );
    return Buffer.from(encoded.data);
  }
}
