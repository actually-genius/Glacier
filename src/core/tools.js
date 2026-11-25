/**
 * Canvas tools: Paintbucket flood fill, Rectangle, Ellipse, Line, Eyedropper, and layer transforms.
 */

import { clamp } from './blend.js';

function blendOverPixel(layer, width, x, y, src) {
  const off = (y * width + x) * 4;
  const sa = src[3] / 255.0;
  if (sa <= 0.0) return;

  const ba = layer.pixels[off + 3] / 255.0;
  if (layer.meta.opacity_locked) {
    if (ba <= 0.0) return;
    for (let c = 0; c < 3; c++) {
      const v = layer.pixels[off + c] * (1.0 - sa) + src[c] * sa;
      layer.pixels[off + c] = clamp(Math.round(v), 0, 255);
    }
    return;
  }

  const outA = sa + ba * (1.0 - sa);
  if (outA <= 1e-6) return;

  for (let c = 0; c < 3; c++) {
    const v = (src[c] * sa + layer.pixels[off + c] * ba * (1.0 - sa)) / outA;
    layer.pixels[off + c] = clamp(Math.round(v), 0, 255);
  }
  layer.pixels[off + 3] = clamp(Math.round(outA * 255.0), 0, 255);
}

/** Scanline / BFS flood fill matching Glacier's Paintbucket tool with tolerance [0..255]. */
export function floodFill(layer, width, height, startX, startY, fillRgba, tolerance = 24) {
  const sx = Math.trunc(startX);
  const sy = Math.trunc(startY);
  if (sx < 0 || sy < 0 || sx >= width || sy >= height) {
    return false;
  }
  const w = width;
  const h = height;
  const soff = (sy * w + sx) * 4;
  const t0 = layer.pixels[soff];
  const t1 = layer.pixels[soff + 1];
  const t2 = layer.pixels[soff + 2];
  const t3 = layer.pixels[soff + 3];

  if (
    t0 === fillRgba[0] &&
    t1 === fillRgba[1] &&
    t2 === fillRgba[2] &&
    t3 === fillRgba[3]
  ) {
    return false;
  }

  const tol = tolerance | 0;
  const matches = (ni) => {
    const off = ni * 4;
    return (
      Math.abs(layer.pixels[off] - t0) <= tol &&
      Math.abs(layer.pixels[off + 1] - t1) <= tol &&
      Math.abs(layer.pixels[off + 2] - t2) <= tol &&
      Math.abs(layer.pixels[off + 3] - t3) <= tol
    );
  };

  const visited = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let head = 0;
  let tail = 0;

  const startIdx = sy * w + sx;
  visited[startIdx] = 1;
  queue[tail++] = startIdx;

  while (head < tail) {
    const idx = queue[head++];
    const x = idx % w;
    const y = (idx / w) | 0;
    const off = idx * 4;

    if (layer.meta.opacity_locked && layer.pixels[off + 3] === 0) {
      continue;
    }
    if (layer.meta.opacity_locked) {
      layer.pixels[off] = fillRgba[0];
      layer.pixels[off + 1] = fillRgba[1];
      layer.pixels[off + 2] = fillRgba[2];
    } else {
      layer.pixels[off] = fillRgba[0];
      layer.pixels[off + 1] = fillRgba[1];
      layer.pixels[off + 2] = fillRgba[2];
      layer.pixels[off + 3] = fillRgba[3];
    }

    if (x > 0) {
      const ni = idx - 1;
      if (!visited[ni] && matches(ni)) {
        visited[ni] = 1;
        queue[tail++] = ni;
      }
    }
    if (x + 1 < w) {
      const ni = idx + 1;
      if (!visited[ni] && matches(ni)) {
        visited[ni] = 1;
        queue[tail++] = ni;
      }
    }
    if (y > 0) {
      const ni = idx - w;
      if (!visited[ni] && matches(ni)) {
        visited[ni] = 1;
        queue[tail++] = ni;
      }
    }
    if (y + 1 < h) {
      const ni = idx + w;
      if (!visited[ni] && matches(ni)) {
        visited[ni] = 1;
        queue[tail++] = ni;
      }
    }
  }

  return true;
}

/** Draw a filled or stroked axis-aligned rectangle onto `layer`. */
export function drawRect(layer, width, height, x0, y0, x1, y1, color, strokeWidth, filled) {
  const minX = Math.max(Math.floor(Math.min(x0, x1)), 0);
  const maxX = Math.min(Math.ceil(Math.max(x0, x1)), width - 1);
  const minY = Math.max(Math.floor(Math.min(y0, y1)), 0);
  const maxY = Math.min(Math.ceil(Math.max(y0, y1)), height - 1);
  const sw = Math.max(Math.trunc(strokeWidth), 1);

  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const onBorder = x - minX < sw || maxX - x < sw || y - minY < sw || maxY - y < sw;
      if (filled || onBorder) {
        blendOverPixel(layer, width, x, y, color);
      }
    }
  }
}

/** Draw a filled or stroked ellipse onto `layer`. */
export function drawEllipse(layer, width, height, x0, y0, x1, y1, color, strokeWidth, filled) {
  const cx = (x0 + x1) * 0.5;
  const cy = (y0 + y1) * 0.5;
  const rx = Math.max(Math.abs(x1 - x0) * 0.5, 1.0);
  const ry = Math.max(Math.abs(y1 - y0) * 0.5, 1.0);
  const sw = Math.max(strokeWidth, 1.0);
  const irx = Math.max(rx - sw, 0.0);
  const iry = Math.max(ry - sw, 0.0);

  const minX = Math.max(Math.floor(cx - rx - 1.0), 0);
  const maxX = Math.min(Math.ceil(cx + rx + 1.0), width - 1);
  const minY = Math.max(Math.floor(cy - ry - 1.0), 0);
  const maxY = Math.min(Math.ceil(cy + ry + 1.0), height - 1);

  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const dx = x + 0.5 - cx;
      const dy = y + 0.5 - cy;
      const outer = (dx * dx) / (rx * rx) + (dy * dy) / (ry * ry);
      if (outer > 1.0) continue;
      if (filled || irx <= 0.0 || iry <= 0.0) {
        blendOverPixel(layer, width, x, y, color);
      } else {
        const inner = (dx * dx) / (irx * irx) + (dy * dy) / (iry * iry);
        if (inner >= 1.0) {
          blendOverPixel(layer, width, x, y, color);
        }
      }
    }
  }
}

/** Draw an anti-aliased line segment onto `layer`. */
export function drawLine(layer, width, height, x0, y0, x1, y1, color, strokeWidth) {
  const rad = Math.max(strokeWidth * 0.5, 0.5);
  const minX = Math.max(Math.floor(Math.min(x0, x1) - rad - 1.0), 0);
  const maxX = Math.min(Math.ceil(Math.max(x0, x1) + rad + 1.0), width - 1);
  const minY = Math.max(Math.floor(Math.min(y0, y1) - rad - 1.0), 0);
  const maxY = Math.min(Math.ceil(Math.max(y0, y1) + rad + 1.0), height - 1);
  const vx = x1 - x0;
  const vy = y1 - y0;
  const len2 = Math.max(vx * vx + vy * vy, 1e-6);

  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const px = x + 0.5;
      const py = y + 0.5;
      const t = clamp(((px - x0) * vx + (py - y0) * vy) / len2, 0.0, 1.0);
      const projX = x0 + t * vx;
      const projY = y0 + t * vy;
      const dist = Math.hypot(px - projX, py - projY);
      if (dist <= rad + 0.5) {
        const cov = clamp(rad + 0.5 - dist, 0.0, 1.0);
        const c = [color[0], color[1], color[2], Math.round(color[3] * cov)];
        blendOverPixel(layer, width, x, y, c);
      }
    }
  }
}

/** Sample RGBA pixel at (x, y) (Eyedropper). */
export function sampleRgba(rgba, width, height, x, y) {
  const ix = Math.trunc(x);
  const iy = Math.trunc(y);
  if (ix < 0 || iy < 0 || ix >= width || iy >= height) {
    return null;
  }
  const off = (iy * width + ix) * 4;
  return [rgba[off], rgba[off + 1], rgba[off + 2], rgba[off + 3]];
}

/** Translate layer pixels by (dx, dy) (Move tool). */
export function translateLayer(layer, width, height, dx, dy) {
  const w = width | 0;
  const h = height | 0;
  const src = new Uint8Array(layer.pixels);
  layer.pixels.fill(0);
  for (let y = 0; y < h; y++) {
    const ny = y + dy;
    if (ny < 0 || ny >= h) continue;
    for (let x = 0; x < w; x++) {
      const nx = x + dx;
      if (nx < 0 || nx >= w) continue;
      const soff = (y * w + x) * 4;
      const doff = (ny * w + nx) * 4;
      layer.pixels[doff] = src[soff];
      layer.pixels[doff + 1] = src[soff + 1];
      layer.pixels[doff + 2] = src[soff + 2];
      layer.pixels[doff + 3] = src[soff + 3];
    }
  }
}
