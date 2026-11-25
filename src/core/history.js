/**
 * LZ4-compressed layer snapshot undo/redo history for Glacier.
 */

import lz4 from 'lz4js';

export function compressPixels(pixels) {
  return Buffer.from(lz4.compress(pixels));
}

export function decompressPixels(compressed) {
  return new Uint8Array(lz4.decompress(compressed));
}

export class LayerSnapshot {
  constructor(layerId, compressedPixels) {
    this.layerId = layerId;
    this.compressedPixels = compressedPixels;
  }

  static capture(layerId, pixels) {
    return new LayerSnapshot(layerId, compressPixels(pixels));
  }

  restore() {
    return decompressPixels(this.compressedPixels);
  }
}

export class HistoryStack {
  constructor(maxEntries = 64) {
    this.undoStack = [];
    this.redoStack = [];
    this.maxEntries = Math.max(8, maxEntries);
  }

  pushLayerDiff(layerId, beforeRaw, afterRaw) {
    this.redoStack = [];
    this.undoStack.push({
      kind: 'layer_pixels',
      layerId,
      before: compressPixels(beforeRaw),
      after: compressPixels(afterRaw),
    });
    if (this.undoStack.length > this.maxEntries) {
      this.undoStack.shift();
    }
  }

  pushBoardDiff(beforeWidth, beforeHeight, beforeLayers, afterWidth, afterHeight, afterLayers) {
    this.redoStack = [];
    this.undoStack.push({
      kind: 'full_board',
      beforeWidth,
      beforeHeight,
      beforeLayers: beforeLayers.map(([meta, px]) => [{ ...meta }, compressPixels(px)]),
      afterWidth,
      afterHeight,
      afterLayers: afterLayers.map(([meta, px]) => [{ ...meta }, compressPixels(px)]),
    });
    if (this.undoStack.length > this.maxEntries) {
      this.undoStack.shift();
    }
  }

  popUndo() {
    if (this.undoStack.length === 0) return null;
    const entry = this.undoStack.pop();
    this.redoStack.push(entry);
    return entry;
  }

  popRedo() {
    if (this.redoStack.length === 0) return null;
    const entry = this.redoStack.pop();
    this.undoStack.push(entry);
    return entry;
  }

  canUndo() {
    return this.undoStack.length > 0;
  }

  canRedo() {
    return this.redoStack.length > 0;
  }
}
