/**
 * All 20 pixel filters for Glacier's Filter DSL.
 */

import { FilterType } from '../protocol/index.js';
import { clamp, hsvToRgb, rgbToHsv } from './blend.js';

function remEuclid(a, b) {
  return ((a % b) + b) % b;
}

function hashSigned(i, seed) {
  let x = (Math.imul(i >>> 0, 747796405) ^ Math.imul(seed >>> 0, 2891336453)) >>> 0;
  x = Math.imul((x >>> ((x >>> 28) + 4)) ^ x, 277803737) >>> 0;
  x = ((x >>> 22) ^ x) >>> 0;
  return (x / 0xffffffff) * 2.0 - 1.0;
}

function gaussianBlur(pixels, w, h, radius) {
  const r = clamp(Math.ceil(radius), 1, 24);
  const sigma = Math.max(radius * 0.5, 0.5);
  const kernel = new Float32Array(r * 2 + 1);
  let ksum = 0.0;
  for (let i = -r; i <= r; i++) {
    const v = Math.exp(-(i * i) / (2.0 * sigma * sigma));
    kernel[i + r] = v;
    ksum += v;
  }
  for (let i = 0; i < kernel.length; i++) {
    kernel[i] /= ksum;
  }

  const tmp = new Float32Array(pixels.length);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let a0 = 0;
      let a1 = 0;
      let a2 = 0;
      let a3 = 0;
      for (let ki = 0; ki < kernel.length; ki++) {
        const k = kernel[ki];
        const sx = clamp(x + ki - r, 0, w - 1);
        const off = (y * w + sx) * 4;
        a0 += pixels[off] * k;
        a1 += pixels[off + 1] * k;
        a2 += pixels[off + 2] * k;
        a3 += pixels[off + 3] * k;
      }
      const doff = (y * w + x) * 4;
      tmp[doff] = a0;
      tmp[doff + 1] = a1;
      tmp[doff + 2] = a2;
      tmp[doff + 3] = a3;
    }
  }

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let a0 = 0;
      let a1 = 0;
      let a2 = 0;
      let a3 = 0;
      for (let ki = 0; ki < kernel.length; ki++) {
        const k = kernel[ki];
        const sy = clamp(y + ki - r, 0, h - 1);
        const off = (sy * w + x) * 4;
        a0 += tmp[off] * k;
        a1 += tmp[off + 1] * k;
        a2 += tmp[off + 2] * k;
        a3 += tmp[off + 3] * k;
      }
      const doff = (y * w + x) * 4;
      pixels[doff] = clamp(Math.round(a0), 0, 255);
      pixels[doff + 1] = clamp(Math.round(a1), 0, 255);
      pixels[doff + 2] = clamp(Math.round(a2), 0, 255);
      pixels[doff + 3] = clamp(Math.round(a3), 0, 255);
    }
  }
}

export function applyFilter(pixels, width, height, filter) {
  const w = width | 0;
  const h = height | 0;
  if (w <= 0 || h <= 0 || pixels.length < w * h * 4 || !filter) {
    return;
  }

  switch (filter.type) {
    case FilterType.Invert: {
      for (let i = 0; i < w * h * 4; i += 4) {
        pixels[i] = 255 - pixels[i];
        pixels[i + 1] = 255 - pixels[i + 1];
        pixels[i + 2] = 255 - pixels[i + 2];
      }
      break;
    }
    case FilterType.HueSaturation: {
      const hue = filter.hue ?? 0;
      const satScale = 1.0 + (filter.saturation ?? 0) / 100.0;
      const lightOff = (filter.lightness ?? 0) / 100.0;
      for (let i = 0; i < w * h * 4; i += 4) {
        let [hh, s, v] = rgbToHsv([pixels[i], pixels[i + 1], pixels[i + 2]]);
        hh += hue;
        s = clamp(s * satScale, 0.0, 1.0);
        v = clamp(v + lightOff, 0.0, 1.0);
        const out = hsvToRgb(hh, s, v);
        pixels[i] = out[0];
        pixels[i + 1] = out[1];
        pixels[i + 2] = out[2];
      }
      break;
    }
    case FilterType.BrightnessContrast: {
      const b = (filter.brightness ?? 0) / 255.0;
      const c = clamp(filter.contrast ?? 0, -100.0, 100.0);
      const factor = (259.0 * (c + 255.0)) / Math.max(255.0 * (259.0 - c), 1.0);
      for (let i = 0; i < w * h * 4; i += 4) {
        for (let ch = 0; ch < 3; ch++) {
          let v = pixels[i + ch] / 255.0 + b;
          v = factor * (v - 0.5) + 0.5;
          pixels[i + ch] = Math.round(clamp(v, 0.0, 1.0) * 255.0);
        }
      }
      break;
    }
    case FilterType.Curves: {
      const invG = 1.0 / clamp(filter.gamma ?? 1.0, 0.1, 5.0);
      const lift = filter.lift ?? 0.0;
      const gain = filter.gain ?? 1.0;
      for (let i = 0; i < w * h * 4; i += 4) {
        for (let ch = 0; ch < 3; ch++) {
          const v = Math.pow(clamp((pixels[i + ch] / 255.0) * gain + lift, 0.0, 1.0), invG);
          pixels[i + ch] = Math.round(v * 255.0);
        }
      }
      break;
    }
    case FilterType.Posterize: {
      const lv = clamp(filter.levels ?? 6, 2, 32);
      for (let i = 0; i < w * h * 4; i += 4) {
        for (let ch = 0; ch < 3; ch++) {
          const v = pixels[i + ch] / 255.0;
          const q = Math.round(v * (lv - 1.0)) / (lv - 1.0);
          pixels[i + ch] = Math.round(clamp(q, 0.0, 1.0) * 255.0);
        }
      }
      break;
    }
    case FilterType.Pixelate: {
      const bs = clamp(Math.floor(filter.block_size ?? 8), 2, 128);
      const src = new Uint8Array(pixels);
      for (let by = 0; by < h; by += bs) {
        for (let bx = 0; bx < w; bx += bs) {
          const sx = Math.min(bx + Math.floor(bs / 2), w - 1);
          const sy = Math.min(by + Math.floor(bs / 2), h - 1);
          const soff = (sy * w + sx) * 4;
          const r = src[soff];
          const g = src[soff + 1];
          const b = src[soff + 2];
          const a = src[soff + 3];
          const maxY = Math.min(by + bs, h);
          const maxX = Math.min(bx + bs, w);
          for (let y = by; y < maxY; y++) {
            for (let x = bx; x < maxX; x++) {
              const off = (y * w + x) * 4;
              pixels[off] = r;
              pixels[off + 1] = g;
              pixels[off + 2] = b;
              pixels[off + 3] = a;
            }
          }
        }
      }
      break;
    }
    case FilterType.GaussianBlur: {
      gaussianBlur(pixels, w, h, filter.radius ?? 4.0);
      break;
    }
    case FilterType.MotionBlur: {
      const steps = clamp(Math.round(filter.distance ?? 8), 1, 48);
      const rad = ((filter.angle_deg ?? 0) * Math.PI) / 180.0;
      const dx = Math.cos(rad);
      const dy = Math.sin(rad);
      const src = new Uint8Array(pixels);
      const half = Math.trunc(steps / 2);
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          let a0 = 0;
          let a1 = 0;
          let a2 = 0;
          let a3 = 0;
          let cnt = 0;
          for (let s = -half; s <= half; s++) {
            const sx = Math.round(x + s * dx);
            const sy = Math.round(y + s * dy);
            if (sx >= 0 && sy >= 0 && sx < w && sy < h) {
              const off = (sy * w + sx) * 4;
              a0 += src[off];
              a1 += src[off + 1];
              a2 += src[off + 2];
              a3 += src[off + 3];
              cnt += 1;
            }
          }
          const doff = (y * w + x) * 4;
          const denom = Math.max(cnt, 1);
          pixels[doff] = clamp(Math.round(a0 / denom), 0, 255);
          pixels[doff + 1] = clamp(Math.round(a1 / denom), 0, 255);
          pixels[doff + 2] = clamp(Math.round(a2 / denom), 0, 255);
          pixels[doff + 3] = clamp(Math.round(a3 / denom), 0, 255);
        }
      }
      break;
    }
    case FilterType.Sharpen: {
      const blurred = new Uint8Array(pixels);
      gaussianBlur(blurred, w, h, 1.5);
      const amt = clamp(filter.amount ?? 1.0, 0.0, 4.0);
      for (let i = 0; i < w * h * 4; i += 4) {
        for (let c = 0; c < 3; c++) {
          const orig = pixels[i + c];
          const blur = blurred[i + c];
          pixels[i + c] = clamp(Math.round(orig + amt * (orig - blur)), 0, 255);
        }
      }
      break;
    }
    case FilterType.Noise: {
      const amt = clamp(filter.amount ?? 0.2, 0.0, 1.0) * 128.0;
      const mono = Boolean(filter.monochrome);
      const total = w * h;
      for (let i = 0; i < total; i++) {
        const off = i * 4;
        if (mono) {
          const n0 = hashSigned(i, 11) * amt;
          for (let c = 0; c < 3; c++) {
            pixels[off + c] = clamp(Math.round(pixels[off + c] + n0), 0, 255);
          }
        } else {
          for (let c = 0; c < 3; c++) {
            const nc = hashSigned(i, (c + 1) * 31) * amt;
            pixels[off + c] = clamp(Math.round(pixels[off + c] + nc), 0, 255);
          }
        }
      }
      break;
    }
    case FilterType.Glow: {
      const bright = new Uint8Array(w * h * 4);
      const thr = clamp(filter.threshold ?? 0.6, 0.0, 1.0) * 255.0;
      const intensity = filter.intensity ?? 1.0;
      for (let i = 0; i < w * h * 4; i += 4) {
        const l = 0.299 * pixels[i] + 0.587 * pixels[i + 1] + 0.114 * pixels[i + 2];
        if (l >= thr) {
          bright[i] = pixels[i];
          bright[i + 1] = pixels[i + 1];
          bright[i + 2] = pixels[i + 2];
          bright[i + 3] = pixels[i + 3];
        }
      }
      gaussianBlur(bright, w, h, clamp(filter.radius ?? 6.0, 1.0, 32.0));
      for (let i = 0; i < w * h * 4; i += 4) {
        for (let c = 0; c < 3; c++) {
          pixels[i + c] = clamp(Math.round(pixels[i + c] + bright[i + c] * intensity), 0, 255);
        }
      }
      break;
    }
    case FilterType.ChromaticAberration: {
      const shift = Math.round(filter.offset ?? 4.0);
      const src = new Uint8Array(pixels);
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const rx = clamp(x - shift, 0, w - 1);
          const bx = clamp(x + shift, 0, w - 1);
          const doff = (y * w + x) * 4;
          pixels[doff] = src[(y * w + rx) * 4];
          pixels[doff + 2] = src[(y * w + bx) * 4 + 2];
        }
      }
      break;
    }
    case FilterType.Glitch: {
      const bh = clamp(Math.floor(filter.band_height ?? 16), 2, 400);
      const src = new Uint8Array(pixels);
      const sp = Math.round(filter.split ?? 4.0);
      const amount = filter.amount ?? 1.0;
      const seed = (filter.seed ?? 1) >>> 0;
      for (let y = 0; y < h; y++) {
        const band = (y / bh) | 0;
        const slip = Math.round(hashSigned(band, seed + 5) * amount * 24.0);
        for (let x = 0; x < w; x++) {
          const sx = remEuclid(x + slip, w);
          const rx = remEuclid(sx - sp, w);
          const bx = remEuclid(sx + sp, w);
          const doff = (y * w + x) * 4;
          pixels[doff] = src[(y * w + rx) * 4];
          pixels[doff + 1] = src[(y * w + sx) * 4 + 1];
          pixels[doff + 2] = src[(y * w + bx) * 4 + 2];
          pixels[doff + 3] = src[(y * w + sx) * 4 + 3];
        }
      }
      break;
    }
    case FilterType.Painterly: {
      const r = clamp(Math.floor(filter.radius ?? 3), 1, 8);
      const src = new Uint8Array(pixels);
      const offsets = [
        [-r, -r],
        [0, -r],
        [-r, 0],
        [0, 0],
      ];
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          let bestCol = [0, 0, 0, 0];
          let bestVar = Infinity;
          for (const [ox, oy] of offsets) {
            let s0 = 0;
            let s1 = 0;
            let s2 = 0;
            let q0 = 0;
            let q1 = 0;
            let q2 = 0;
            let cnt = 0;
            for (let dy = 0; dy <= r; dy++) {
              for (let dx = 0; dx <= r; dx++) {
                const sx = clamp(x + ox + dx, 0, w - 1);
                const sy = clamp(y + oy + dy, 0, h - 1);
                const off = (sy * w + sx) * 4;
                const v0 = src[off];
                const v1 = src[off + 1];
                const v2 = src[off + 2];
                s0 += v0;
                s1 += v1;
                s2 += v2;
                q0 += v0 * v0;
                q1 += v1 * v1;
                q2 += v2 * v2;
                cnt += 1;
              }
            }
            const m0 = s0 / cnt;
            const m1 = s1 / cnt;
            const m2 = s2 / cnt;
            const variance = q0 / cnt - m0 * m0 + (q1 / cnt - m1 * m1) + (q2 / cnt - m2 * m2);
            if (variance < bestVar) {
              bestVar = variance;
              bestCol = [
                clamp(Math.round(m0), 0, 255),
                clamp(Math.round(m1), 0, 255),
                clamp(Math.round(m2), 0, 255),
                src[(y * w + x) * 4 + 3],
              ];
            }
          }
          const doff = (y * w + x) * 4;
          pixels[doff] = bestCol[0];
          pixels[doff + 1] = bestCol[1];
          pixels[doff + 2] = bestCol[2];
          pixels[doff + 3] = bestCol[3];
        }
      }
      break;
    }
    case FilterType.Fisheye: {
      const src = new Uint8Array(pixels);
      const cx = w * 0.5;
      const cy = h * 0.5;
      const z = clamp(filter.zoom ?? 1.0, 0.25, 3.0);
      const strength = filter.strength ?? 0.4;
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const nx = (x - cx) / cx / z;
          const ny = (y - cy) / cy / z;
          const r = Math.hypot(nx, ny);
          const factor = r > 1e-5 ? 1.0 + strength * r * r : 1.0;
          const sx = Math.round(cx + nx * factor * cx);
          const sy = Math.round(cy + ny * factor * cy);
          const doff = (y * w + x) * 4;
          if (sx >= 0 && sy >= 0 && sx < w && sy < h) {
            const soff = (sy * w + sx) * 4;
            pixels[doff] = src[soff];
            pixels[doff + 1] = src[soff + 1];
            pixels[doff + 2] = src[soff + 2];
            pixels[doff + 3] = src[soff + 3];
          } else {
            pixels[doff] = 0;
            pixels[doff + 1] = 0;
            pixels[doff + 2] = 0;
            pixels[doff + 3] = 0;
          }
        }
      }
      break;
    }
    case FilterType.Dither: {
      const BAYER4 = [
        [0.0 / 16.0, 8.0 / 16.0, 2.0 / 16.0, 10.0 / 16.0],
        [12.0 / 16.0, 4.0 / 16.0, 14.0 / 16.0, 6.0 / 16.0],
        [3.0 / 16.0, 11.0 / 16.0, 1.0 / 16.0, 9.0 / 16.0],
        [15.0 / 16.0, 7.0 / 16.0, 13.0 / 16.0, 5.0 / 16.0],
      ];
      const lv = clamp(filter.levels ?? 4, 2, 16) - 1;
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const threshold = BAYER4[y & 3][x & 3] - 0.5;
          const off = (y * w + x) * 4;
          for (let c = 0; c < 3; c++) {
            const v = pixels[off + c] / 255.0 + threshold / lv;
            const q = Math.round(v * lv) / lv;
            pixels[off + c] = Math.round(clamp(q, 0.0, 1.0) * 255.0);
          }
        }
      }
      break;
    }
    case FilterType.GradientMap: {
      const dark = filter.dark_rgba ?? [0, 0, 0, 255];
      const light = filter.light_rgba ?? [255, 255, 255, 255];
      for (let i = 0; i < w * h * 4; i += 4) {
        const l = (0.299 * pixels[i] + 0.587 * pixels[i + 1] + 0.114 * pixels[i + 2]) / 255.0;
        for (let c = 0; c < 3; c++) {
          const v = dark[c] * (1.0 - l) + light[c] * l;
          pixels[i + c] = clamp(Math.round(v), 0, 255);
        }
      }
      break;
    }
    case FilterType.Outline: {
      const r = clamp(Math.floor(filter.radius ?? 2), 1, 16);
      const color = filter.color ?? [0, 0, 0, 255];
      const src = new Uint8Array(pixels);
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const off = (y * w + x) * 4;
          if (src[off + 3] > 128) continue;
          let maxNeighborA = 0;
          for (let dy = -r; dy <= r; dy++) {
            for (let dx = -r; dx <= r; dx++) {
              if (dx * dx + dy * dy > r * r) continue;
              const sx = x + dx;
              const sy = y + dy;
              if (sx >= 0 && sy >= 0 && sx < w && sy < h) {
                const a = src[(sy * w + sx) * 4 + 3];
                if (a > maxNeighborA) maxNeighborA = a;
              }
            }
          }
          if (maxNeighborA > 10) {
            pixels[off] = color[0];
            pixels[off + 1] = color[1];
            pixels[off + 2] = color[2];
            pixels[off + 3] = maxNeighborA;
          }
        }
      }
      break;
    }
    case FilterType.Halftone: {
      const ds = clamp(filter.dot_size ?? 6.0, 2.0, 40.0);
      const rad = ((filter.angle_deg ?? 45.0) * Math.PI) / 180.0;
      const ca = Math.cos(rad);
      const sa = Math.sin(rad);
      const mono = Boolean(filter.monochrome);
      const src = new Uint8Array(pixels);
      const fract = (v) => v - Math.trunc(v);
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const rx = x * ca + y * sa;
          const ry = -x * sa + y * ca;
          const gx = Math.abs(fract(rx / ds) - 0.5) * 2.0;
          const gy = Math.abs(fract(ry / ds) - 0.5) * 2.0;
          const dist = Math.hypot(gx, gy);
          const off = (y * w + x) * 4;
          if (mono) {
            const l = (0.299 * src[off] + 0.587 * src[off + 1] + 0.114 * src[off + 2]) / 255.0;
            const ink = dist > (1.0 - l) * 1.4 ? 255 : 0;
            pixels[off] = ink;
            pixels[off + 1] = ink;
            pixels[off + 2] = ink;
          } else {
            for (let c = 0; c < 3; c++) {
              const v = src[off + c] / 255.0;
              pixels[off + c] = dist > (1.0 - v) * 1.4 ? 255 : 0;
            }
          }
        }
      }
      break;
    }
    case FilterType.ExtractLineart: {
      const thr = clamp(filter.cleanup ?? 0.15, 0.0, 0.95);
      for (let i = 0; i < w * h * 4; i += 4) {
        const l = (0.299 * pixels[i] + 0.587 * pixels[i + 1] + 0.114 * pixels[i + 2]) / 255.0;
        const ink = clamp((1.0 - l - thr) / Math.max(1.0 - thr, 0.05), 0.0, 1.0);
        pixels[i] = 0;
        pixels[i + 1] = 0;
        pixels[i + 2] = 0;
        pixels[i + 3] = Math.round(ink * (pixels[i + 3] / 255.0) * 255.0);
      }
      break;
    }
    default:
      break;
  }
}
