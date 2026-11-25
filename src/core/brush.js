/**
 * Brush engine, stroke stabilizer, pressure/tilt dynamics, procedural tips, and Glacier preset library.
 */

import {
  createDefaultBrushSettings,
  TipShape,
  ToolId,
} from '../protocol/index.js';
import { clamp, hsvToRgb, rgbToHsv } from './blend.js';

/**
 * Presets across Glacier's 8 brush categories:
 * General, Sketch and Chalk, Block and Line, Markers, Textured, Rake, Foliage, Other.
 */
export function defaultBrushPresets() {
  const presets = [];
  const mk = (preset_id, name, category, overrides) => {
    presets.push(createDefaultBrushSettings({ preset_id, name, category, ...overrides }));
  };

  // General
  mk('ink', 'ink', 'General', { size: 20.0, hardness: 1.0, spacing: 0.15, stabilize: 0.34 });
  mk('soft_ink', 'soft ink', 'General', { size: 24.0, hardness: 0.65, spacing: 0.15, stabilize: 0.35 });
  mk('soft', 'soft', 'General', { size: 45.0, hardness: 0.25, flow: 0.65, spacing: 0.12 });
  mk('softer', 'softer', 'General', { size: 80.0, hardness: 0.05, flow: 0.4, spacing: 0.1 });

  // Sketch and Chalk
  mk('sketchy_round', 'Sketchy Round', 'Sketch and Chalk', {
    size: 10.0,
    hardness: 0.85,
    opacity: 0.7,
    opacity_pressure: true,
    tip_shape: TipShape.Textured,
    pattern_enabled: true,
    pattern_depth: 0.45,
  });
  mk('pencil', 'pencil', 'Sketch and Chalk', {
    size: 6.0,
    hardness: 0.75,
    flow: 0.75,
    opacity: 0.85,
    opacity_pressure: true,
    pattern_enabled: true,
    pattern_scale: 1.4,
    pattern_depth: 0.6,
  });
  mk('soft_pencil', 'soft pencil', 'Sketch and Chalk', {
    size: 14.0,
    hardness: 0.45,
    flow: 0.55,
    pattern_enabled: true,
    pattern_depth: 0.7,
  });
  mk('chalky_1', 'Chalky 1', 'Sketch and Chalk', {
    size: 32.0,
    hardness: 0.8,
    roundness: 0.68,
    spacing: 0.18,
    tip_shape: TipShape.Textured,
    pattern_enabled: true,
    pattern_depth: 0.85,
    angle_jitter: 1.2,
  });
  mk('soft_charcoal', 'soft charcoal', 'Sketch and Chalk', {
    size: 38.0,
    hardness: 0.35,
    roundness: 0.75,
    flow: 0.6,
    tip_shape: TipShape.Textured,
    angle_jitter: 1.5,
    pattern_enabled: true,
    pattern_depth: 0.9,
  });

  // Block and Line
  mk('square', 'Square', 'Block and Line', {
    size: 24.0,
    tip_shape: TipShape.Square,
    hardness: 1.0,
    spacing: 0.1,
  });
  mk('sharp_horizontal', 'Sharp Horizontal', 'Block and Line', {
    size: 36.0,
    tip_shape: TipShape.Square,
    roundness: 0.2,
    angle: 0.0,
    spacing: 0.12,
  });
  mk('sharp_vertical', 'Sharp Vertical', 'Block and Line', {
    size: 36.0,
    tip_shape: TipShape.Square,
    roundness: 0.2,
    angle: Math.PI / 2,
    spacing: 0.12,
  });
  mk('flat_scatter', 'Flat Scatter', 'Block and Line', {
    size: 28.0,
    tip_shape: TipShape.Square,
    roundness: 0.35,
    spacing: 0.55,
    normal_spread: 0.45,
    angle_jitter: 1.5,
  });

  // Markers
  mk('textured_marker', 'Textured Marker', 'Markers', {
    size: 30.0,
    tip_shape: TipShape.Square,
    roundness: 0.45,
    angle: 0.5,
    opacity: 0.75,
    flow: 0.8,
    pattern_enabled: true,
    pattern_depth: 0.3,
  });
  mk('basic_flat_marker', 'Basic Flat Marker', 'Markers', {
    size: 28.0,
    tip_shape: TipShape.Square,
    roundness: 0.4,
    angle: 0.6,
    opacity: 0.85,
  });
  mk('hard_elipse', 'Hard Elipse', 'Markers', {
    size: 26.0,
    roundness: 0.5,
    angle: -0.4,
    hardness: 1.0,
  });

  // Textured
  mk('rough', 'rough', 'Textured', {
    size: 28.0,
    tip_shape: TipShape.Textured,
    roundness: 0.72,
    hardness: 0.8,
    size_jitter: 0.25,
    angle_jitter: 3.14,
    spacing: 0.22,
  });
  mk('splotchy', 'splotchy', 'Textured', {
    size: 40.0,
    tip_shape: TipShape.Textured,
    flow: 0.55,
    spacing: 0.35,
    normal_spread: 0.3,
    size_jitter: 0.4,
    angle_jitter: 3.14,
  });
  mk('watery_ink', 'Watery Ink', 'Textured', {
    size: 34.0,
    hardness: 0.5,
    flow: 0.5,
    paint: 0.45,
    pattern_enabled: true,
    pattern_depth: 0.4,
  });
  mk('splatter', 'splatter', 'Textured', {
    size: 22.0,
    tip_shape: TipShape.Textured,
    spacing: 0.8,
    normal_spread: 0.85,
    tangent_spread: 0.5,
    size_jitter: 0.6,
    angle_jitter: 3.14,
  });

  // Rake
  mk('rake_2', 'RAKE 2', 'Rake', {
    size: 38.0,
    tip_shape: TipShape.Rake,
    angle_to_direction: true,
    spacing: 0.14,
  });
  mk('rake_3', 'RAKE 3', 'Rake', {
    size: 52.0,
    tip_shape: TipShape.Rake,
    angle_to_direction: true,
    spacing: 0.12,
    paint: 0.35,
  });

  // Foliage
  mk('grassy_spread', 'Grassy Spread', 'Foliage', {
    size: 36.0,
    tip_shape: TipShape.Foliage,
    spacing: 0.55,
    normal_spread: 0.6,
    size_jitter: 0.35,
    angle_jitter: 0.8,
    hue_jitter: 0.06,
    brightness_jitter: 0.15,
  });
  mk('leafy_1', 'Leafy 1', 'Foliage', {
    size: 42.0,
    tip_shape: TipShape.Foliage,
    spacing: 0.6,
    normal_spread: 0.5,
    angle_jitter: 3.14,
    hue_jitter: 0.05,
    saturation_jitter: 0.15,
  });

  // Other
  mk('pixel_pencil', 'Pixel Pencil', 'Other', {
    size: 4.0,
    pixelation: true,
    hardness: 1.0,
    spacing: 0.1,
    stabilize: 0.0,
  });
  mk('hair_fur', 'Hair - Fur', 'Other', {
    size: 24.0,
    tip_shape: TipShape.Rake,
    angle_to_direction: true,
    size_pressure: true,
    spacing: 0.12,
  });

  return presets;
}

/** Deterministic fast PRNG (xorshift32) for reproducible brush scatter & jitter across peers. */
class FastRng {
  constructor(seed) {
    this.state = (seed >>> 0) === 0 ? 0x9e3779b9 : (seed >>> 0);
  }

  nextU32() {
    let x = this.state >>> 0;
    x ^= (x << 13) >>> 0;
    x ^= x >>> 17;
    x ^= (x << 5) >>> 0;
    this.state = x >>> 0;
    return this.state;
  }

  signed() {
    return (this.nextU32() / 0xffffffff) * 2.0 - 1.0;
  }

  unit() {
    return this.nextU32() / 0xffffffff;
  }
}

function pseudoNoise(x, y, seed) {
  let h =
    (Math.imul(x | 0, 374761393) ^
      Math.imul(y | 0, 668265263) ^
      Math.imul(seed >>> 0, 1274126177)) >>>
    0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
  return ((h ^ (h >>> 16)) & 0xffff) / 65535.0;
}

function valueNoise2d(x, y, seed) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const sx = fx * fx * (3.0 - 2.0 * fx);
  const sy = fy * fy * (3.0 - 2.0 * fy);
  const n00 = pseudoNoise(ix, iy, seed);
  const n10 = pseudoNoise(ix + 1, iy, seed);
  const n01 = pseudoNoise(ix, iy + 1, seed);
  const n11 = pseudoNoise(ix + 1, iy + 1, seed);
  const nx0 = n00 + (n10 - n00) * sx;
  const nx1 = n01 + (n11 - n01) * sx;
  return nx0 + (nx1 - nx0) * sy;
}

/**
 * Stateful brush stroke rasterizer supporting Glacier's `beginTool` / `nextToolArray` / `endTool`
 * streaming, exponential stabilizer, spacing accumulation, opacity staging buffer, and smudge/eraser.
 */
export class ActiveStroke {
  constructor({
    strokeId,
    tool,
    layerId,
    color,
    secondaryColor,
    brush,
    basePixels,
    strokeLayer,
    point,
    rng,
  }) {
    this.strokeId = strokeId;
    this.tool = tool;
    this.layerId = layerId;
    this.color = [...color];
    this.secondaryColor = [...secondaryColor];
    this.brush = { ...createDefaultBrushSettings(), ...brush };
    this.basePixels = basePixels;
    this.strokeLayer = strokeLayer;
    this.pickupRgba = [color[0], color[1], color[2], color[3]];
    this.hasPickup = false;
    this.lastRaw = { ...point };
    this.lastStab = { ...point };
    this.residualDist = 0.0;
    this.rng = rng;
    this.dabIndex = 0;
    this.dirty = null;
  }

  consumeDirty() {
    const d = this.dirty;
    this.dirty = null;
    if (!d) return null;
    return {
      x: d.minX,
      y: d.minY,
      width: d.maxX - d.minX + 1,
      height: d.maxY - d.minY + 1,
    };
  }

  _expandDirty(minX, minY, maxX, maxY) {
    if (minX > maxX || minY > maxY) return;
    if (!this.dirty) {
      this.dirty = { minX, minY, maxX, maxY };
    } else {
      if (minX < this.dirty.minX) this.dirty.minX = minX;
      if (minY < this.dirty.minY) this.dirty.minY = minY;
      if (maxX > this.dirty.maxX) this.dirty.maxX = maxX;
      if (maxY > this.dirty.maxY) this.dirty.maxY = maxY;
    }
  }

  static begin(strokeId, tool, layerId, color, secondaryColor, brush, point, layer, width, height) {
    let seed = 0x811c9dc5;
    for (let i = 0; i < strokeId.length; i++) {
      seed = (Math.imul(seed, 16777619) ^ strokeId.charCodeAt(i)) >>> 0;
    }
    const basePixels = new Uint8Array(layer.pixels);
    const strokeLayer = new Uint8Array(basePixels.length);
    const stroke = new ActiveStroke({
      strokeId,
      tool,
      layerId,
      color,
      secondaryColor,
      brush,
      basePixels,
      strokeLayer,
      point,
      rng: new FastRng(seed),
    });
    stroke.stampDab(point, 0.0, layer, width, height);
    return stroke;
  }

  advance(points, layer, width, height) {
    const stab = clamp(this.brush.stabilize ?? 0, 0.0, 0.96);
    const alphaSmooth = 1.0 - stab * 0.88;

    for (const pt of points) {
      const sx = this.lastStab.x + (pt.x - this.lastStab.x) * alphaSmooth;
      const sy = this.lastStab.y + (pt.y - this.lastStab.y) * alphaSmooth;
      const pVal = pt.pressure ?? 1.0;
      const sp = this.lastStab.pressure + (pVal - this.lastStab.pressure) * alphaSmooth;
      const stx = this.lastStab.tilt_x + ((pt.tilt_x ?? 0) - this.lastStab.tilt_x) * alphaSmooth;
      const sty = this.lastStab.tilt_y + ((pt.tilt_y ?? 0) - this.lastStab.tilt_y) * alphaSmooth;

      const dx = sx - this.lastStab.x;
      const dy = sy - this.lastStab.y;
      const segLen = Math.hypot(dx, dy);
      const dirAngle = Math.atan2(dy, dx);

      if (segLen > 1e-4) {
        const effSize = this.effectiveSize(sp);
        const step = Math.max(effSize * Math.max(this.brush.spacing ?? 0.2, 0.05), 1.0);
        let d = step - this.residualDist;
        while (d <= segLen) {
          const t = d / segLen;
          const interp = {
            x: this.lastStab.x + dx * t,
            y: this.lastStab.y + dy * t,
            pressure: this.lastStab.pressure + (sp - this.lastStab.pressure) * t,
            tilt_x: stx,
            tilt_y: sty,
            dt_ms: pt.dt_ms ?? 0,
          };
          this.stampDab(interp, dirAngle, layer, width, height);
          d += step;
        }
        this.residualDist = Math.max(segLen - (d - step), 0.0);
      }

      this.lastRaw = { ...pt };
      this.lastStab = {
        x: sx,
        y: sy,
        pressure: sp,
        tilt_x: stx,
        tilt_y: sty,
        dt_ms: pt.dt_ms ?? 0,
      };
    }
  }

  effectiveSize(pressure) {
    const p = clamp(pressure ?? 1.0, 0.0, 1.0);
    if (this.brush.size_pressure) {
      const minS = clamp(this.brush.min_size ?? 0.0, 0.0, 1.0) * this.brush.size;
      return minS + (this.brush.size - minS) * p;
    }
    return this.brush.size;
  }

  stampDab(pt, dirAngle, layer, width, height) {
    this.dabIndex += 1;
    const isEraser = this.tool === ToolId.Eraser;
    const isPixel = this.tool === ToolId.Pencil || Boolean(this.brush.pixelation);
    const isBlend = this.tool === ToolId.Blend || (this.brush.paint ?? 0) > 0.0;

    let size = this.effectiveSize(pt.pressure);
    if ((this.brush.size_jitter ?? 0) > 0.0) {
      size *= Math.max(1.0 - this.brush.size_jitter * this.rng.unit(), 0.1);
    }
    const radius = Math.max(size * 0.5, 0.5);

    const flow = clamp(
      this.brush.flow_pressure
        ? this.brush.flow * clamp(pt.pressure, 0.05, 1.0)
        : this.brush.flow,
      0.01,
      1.0
    );

    const strokeOpacity = clamp(
      this.brush.opacity_pressure
        ? this.brush.opacity * clamp(pt.pressure, 0.05, 1.0)
        : this.brush.opacity,
      0.0,
      1.0
    );

    let cx = pt.x;
    let cy = pt.y;
    if ((this.brush.normal_spread ?? 0) > 0.0 || (this.brush.tangent_spread ?? 0) > 0.0) {
      const nx = -Math.sin(dirAngle);
      const ny = Math.cos(dirAngle);
      const tx = Math.cos(dirAngle);
      const ty = Math.sin(dirAngle);
      const nOff = this.rng.signed() * (this.brush.normal_spread ?? 0) * size;
      const tOff = this.rng.signed() * (this.brush.tangent_spread ?? 0) * size;
      cx += nx * nOff + tx * tOff;
      cy += ny * nOff + ty * tOff;
    }

    let dabRgb = [this.color[0], this.color[1], this.color[2]];
    if ((this.brush.fg_bg_jitter ?? 0) > 0.0) {
      const mix = this.rng.unit() * this.brush.fg_bg_jitter;
      for (let c = 0; c < 3; c++) {
        dabRgb[c] = clamp(
          Math.round(dabRgb[c] * (1.0 - mix) + this.secondaryColor[c] * mix),
          0,
          255
        );
      }
    }
    if (
      (this.brush.hue_jitter ?? 0) > 0.0 ||
      (this.brush.saturation_jitter ?? 0) > 0.0 ||
      (this.brush.brightness_jitter ?? 0) > 0.0
    ) {
      let [h, s, v] = rgbToHsv(dabRgb);
      h += this.rng.signed() * (this.brush.hue_jitter ?? 0) * 180.0;
      s = clamp(s + this.rng.signed() * (this.brush.saturation_jitter ?? 0), 0.0, 1.0);
      v = clamp(v + this.rng.signed() * (this.brush.brightness_jitter ?? 0), 0.0, 1.0);
      dabRgb = hsvToRgb(h, s, v);
    }

    let paintOpacityScale = 1.0;
    if (isBlend) {
      const sx = clamp(Math.round(cx), 0, width - 1);
      const sy = clamp(Math.round(cy), 0, height - 1);
      const off = (sy * width + sx) * 4;
      const sampled = [
        layer.pixels[off],
        layer.pixels[off + 1],
        layer.pixels[off + 2],
        layer.pixels[off + 3],
      ];
      if (!this.hasPickup) {
        this.pickupRgba = sampled;
        this.hasPickup = true;
      } else {
        const mixRate =
          this.tool === ToolId.Blend
            ? 0.35
            : clamp(1.0 - (this.brush.paint ?? 0), 0.1, 0.9);
        for (let c = 0; c < 4; c++) {
          this.pickupRgba[c] = this.pickupRgba[c] * (1.0 - mixRate) + sampled[c] * mixRate;
        }
      }
      if (this.tool === ToolId.Blend) {
        dabRgb = [
          clamp(Math.round(this.pickupRgba[0]), 0, 255),
          clamp(Math.round(this.pickupRgba[1]), 0, 255),
          clamp(Math.round(this.pickupRgba[2]), 0, 255),
        ];
        paintOpacityScale = clamp(this.pickupRgba[3] / 255.0, 0.0, 1.0);
      } else if ((this.brush.paint ?? 0) > 0.0 && this.pickupRgba[3] > 10) {
        // Pull wet pigment from the canvas proportionally to (1 - paint_load)
        const wetMix = clamp((1.0 - (this.brush.paint ?? 0)) * (this.pickupRgba[3] / 255.0), 0.0, 0.78);
        for (let c = 0; c < 3; c++) {
          dabRgb[c] = clamp(
            Math.round(dabRgb[c] * (1.0 - wetMix) + this.pickupRgba[c] * wetMix),
            0,
            255
          );
        }
      }
    }

    if (paintOpacityScale <= 1e-3) return;

    const angle =
      (this.brush.angle ?? 0) +
      (this.brush.angle_to_direction ? dirAngle : 0.0) +
      this.rng.signed() * (this.brush.angle_jitter ?? 0);
    const cosA = Math.cos(angle);
    const sinA = Math.sin(angle);
    const roundness = clamp(this.brush.roundness ?? 1.0, 0.05, 1.0);
    const hardness = clamp(this.brush.hardness ?? 1.0, 0.0, 1.0);

    const minX = Math.max(Math.floor(cx - radius - 2.0), 0);
    const maxX = Math.min(Math.ceil(cx + radius + 2.0), width - 1);
    const minY = Math.max(Math.floor(cy - radius - 2.0), 0);
    const maxY = Math.min(Math.ceil(cy + radius + 2.0), height - 1);
    this._expandDirty(minX, minY, maxX, maxY);

    const alphaLocked = Boolean(layer.meta.opacity_locked);

    for (let py = minY; py <= maxY; py++) {
      for (let px = minX; px <= maxX; px++) {
        const dx = isPixel ? px + 0.5 - (Math.floor(cx) + 0.5) : px + 0.5 - cx;
        const dy = isPixel ? py + 0.5 - (Math.floor(cy) + 0.5) : py + 0.5 - cy;

        const lx = (dx * cosA + dy * sinA) / radius;
        const ly = (-dx * sinA + dy * cosA) / (radius * roundness);

        let mask = 0.0;
        if (isPixel) {
          mask = Math.abs(lx) <= 1.0 && Math.abs(ly) <= 1.0 ? 1.0 : 0.0;
        } else {
          switch (this.brush.tip_shape) {
            case TipShape.Square: {
              const d = Math.max(Math.abs(lx), Math.abs(ly));
              if (d > 1.0) {
                mask = 0.0;
              } else if (hardness >= 0.99) {
                mask = 1.0;
              } else {
                const edge = 1.0 - hardness;
                mask = clamp((1.0 - d) / Math.max(edge, 0.02), 0.0, 1.0);
              }
              break;
            }
            case TipShape.Rake: {
              const d = Math.hypot(lx, ly);
              if (d > 1.0) {
                mask = 0.0;
              } else {
                const pid = this.brush.preset_id;
                if (pid === 'hair_fur') {
                  const strands = Math.pow(Math.cos(ly * Math.PI * 7.5) * 0.5 + 0.5, 2.4);
                  const wisp = valueNoise2d(lx * 2.5, ly * 10.0, this.dabIndex + 31);
                  const falloff = Math.pow(1.0 - d, 0.55);
                  mask = clamp(strands * (0.45 + 0.75 * wisp) * falloff, 0.0, 1.0);
                } else {
                  const freq = pid === 'rake_3' ? Math.PI * 4.5 : Math.PI * 2.5;
                  const tines = Math.pow(Math.cos(ly * freq) * 0.5 + 0.5, 2.1);
                  const falloff = Math.pow(1.0 - d, 0.42);
                  mask = clamp(tines * falloff, 0.0, 1.0);
                }
              }
              break;
            }
            case TipShape.Foliage: {
              const pid = this.brush.preset_id;
              if (pid === 'grassy_spread') {
                // Fanned 3-blade grass cluster
                let bladeMask = 0.0;
                for (let b = -1; b <= 1; b++) {
                  const bx = lx - b * 0.34 - (0.5 - ly) * b * 0.14;
                  const by = ly;
                  if (by >= -0.95 && by <= 0.95) {
                    const taper = clamp((by + 0.95) / 1.9, 0.0, 1.0);
                    const halfW = 0.18 * taper + 0.03;
                    const dist = Math.abs(bx) / halfW;
                    if (dist < 1.0) {
                      bladeMask = Math.max(bladeMask, clamp((1.0 - dist) * 2.2, 0.0, 1.0));
                    }
                  }
                }
                mask = bladeMask;
              } else {
                // Pointed botanical leaf silhouette
                if (Math.abs(lx) > 1.0) {
                  mask = 0.0;
                } else {
                  const halfSpan = Math.max(Math.cos(lx * Math.PI * 0.48) * 0.72, 0.01);
                  const nd = Math.abs(ly) / halfSpan;
                  if (nd > 1.0) {
                    mask = 0.0;
                  } else {
                    const edge = clamp((1.0 - nd) * Math.max(radius * 0.65, 1.2), 0.0, 1.0);
                    const vein = 0.85 + 0.15 * Math.cos(lx * 6.0);
                    mask = clamp(edge * vein, 0.0, 1.0);
                  }
                }
              }
              break;
            }
            case TipShape.Textured: {
              const d = Math.hypot(lx, ly);
              if (d > 1.0) {
                mask = 0.0;
              } else {
                const pid = this.brush.preset_id;
                const cell = valueNoise2d(lx * 3.4 + 4.0, ly * 3.4 + 4.0, this.dabIndex + 7);
                const fine = pseudoNoise(px, py, this.dabIndex);
                if (pid === 'splatter') {
                  const drop = cell * 0.65 + fine * 0.35;
                  const threshold = 0.46 + d * 0.28;
                  mask = drop > threshold ? clamp((drop - threshold) * 4.5, 0.0, 1.0) : 0.0;
                } else if (pid === 'splotchy') {
                  const wob = d + (cell - 0.5) * 0.55;
                  if (wob > 0.92) {
                    mask = 0.0;
                  } else {
                    const soft = clamp((0.92 - wob) / Math.max(1.0 - hardness, 0.18), 0.0, 1.0);
                    const pool = 0.65 + 0.35 * cell;
                    mask = clamp(soft * pool, 0.0, 1.0);
                  }
                } else {
                  const coarse = valueNoise2d(lx * 4.8 + 10.0, ly * 4.8 + 10.0, this.dabIndex + 13);
                  const tooth = clamp(coarse * 0.62 + fine * 0.38 - 0.18, 0.0, 1.0) * 1.18;
                  const soft =
                    hardness >= 0.98
                      ? 1.0
                      : clamp((1.0 - d) / Math.max(1.0 - hardness, 0.06), 0.0, 1.0);
                  mask = clamp(soft * tooth, 0.0, 1.0);
                }
              }
              break;
            }
            default: {
              const d = Math.hypot(lx, ly);
              if (d > 1.0) {
                mask = 0.0;
              } else if (hardness >= 0.99) {
                mask = clamp((1.0 - d) * Math.max(radius, 1.0), 0.0, 1.0);
              } else {
                const inner = hardness * 0.92;
                if (d <= inner) {
                  mask = 1.0;
                } else {
                  const t = clamp((1.0 - d) / Math.max(1.0 - inner, 1e-3), 0.0, 1.0);
                  mask = t * t * (3.0 - 2.0 * t);
                }
              }
              break;
            }
          }
        }

        if (this.brush.pattern_enabled && mask > 0.0) {
          const scale = Math.max(this.brush.pattern_scale ?? 1.0, 0.2);
          const pat = pseudoNoise((px / scale) | 0, (py / scale) | 0, 17);
          const depth = clamp(this.brush.pattern_depth ?? 1.0, 0.0, 1.0);
          mask *= 1.0 - depth * (1.0 - pat) * 0.7;
        }

        const dabA = clamp(mask * flow * paintOpacityScale, 0.0, 1.0);
        if (dabA <= 1e-4) continue;

        const off = (py * width + px) * 4;
        if (isEraser) {
          if (alphaLocked) continue;
          const prevErase = this.strokeLayer[off + 3] / 255.0;
          const newErase = clamp(prevErase + dabA * (1.0 - prevErase), 0.0, 1.0);
          this.strokeLayer[off + 3] = Math.round(newErase * 255.0);
          const baseA = this.basePixels[off + 3];
          layer.pixels[off] = this.basePixels[off];
          layer.pixels[off + 1] = this.basePixels[off + 1];
          layer.pixels[off + 2] = this.basePixels[off + 2];
          layer.pixels[off + 3] = clamp(
            Math.round(baseA * (1.0 - newErase * strokeOpacity)),
            0,
            255
          );
        } else {
          const prevSa = this.strokeLayer[off + 3] / 255.0;
          const outSa = dabA + prevSa * (1.0 - dabA);
          if (outSa > 1e-5) {
            for (let c = 0; c < 3; c++) {
              const prevC = this.strokeLayer[off + c] / 255.0;
              const dabC = dabRgb[c] / 255.0;
              const mixed = (dabC * dabA + prevC * prevSa * (1.0 - dabA)) / outSa;
              this.strokeLayer[off + c] = Math.round(clamp(mixed, 0.0, 1.0) * 255.0);
            }
            this.strokeLayer[off + 3] = Math.round(clamp(outSa, 0.0, 1.0) * 255.0);
          }

          const sa = (this.strokeLayer[off + 3] / 255.0) * strokeOpacity;
          const ba = this.basePixels[off + 3] / 255.0;
          if (alphaLocked) {
            if (ba <= 1e-5) continue;
            for (let c = 0; c < 3; c++) {
              const bc = this.basePixels[off + c];
              const sc = this.strokeLayer[off + c];
              layer.pixels[off + c] = clamp(Math.round(bc * (1.0 - sa) + sc * sa), 0, 255);
            }
            layer.pixels[off + 3] = this.basePixels[off + 3];
          } else {
            const outA = sa + ba * (1.0 - sa);
            if (outA > 1e-5) {
              for (let c = 0; c < 3; c++) {
                const bc = this.basePixels[off + c];
                const sc = this.strokeLayer[off + c];
                const val = (sc * sa + bc * ba * (1.0 - sa)) / outA;
                layer.pixels[off + c] = clamp(Math.round(val), 0, 255);
              }
              layer.pixels[off + 3] = clamp(Math.round(outA * 255.0), 0, 255);
            }
          }
        }
      }
    }
  }
}
