/**
 * Color space helpers and all 27 layer blend modes for Glacier.
 */

import { BlendMode } from '../protocol/index.js';

export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

/** Convert sRGB channel [0, 1] to linear light. */
export function srgbToLinear(c) {
  const x = clamp(c, 0, 1);
  if (x <= 0.04045) {
    return x / 12.92;
  }
  return Math.pow((x + 0.055) / 1.055, 2.4);
}

/** Convert linear light [0, 1] to sRGB. */
export function linearToSrgb(c) {
  const x = clamp(c, 0, 1);
  if (x <= 0.0031308) {
    return x * 12.92;
  }
  return 1.055 * Math.pow(x, 1.0 / 2.4) - 0.055;
}

function lum(r, g, b) {
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

function clipColor(c0, c1, c2) {
  const l = lum(c0, c1, c2);
  const n = Math.min(c0, c1, c2);
  const x = Math.max(c0, c1, c2);
  let r = c0;
  let g = c1;
  let b = c2;
  if (n < 0.0) {
    const d = Math.max(l - n, 1e-5);
    r = l + ((r - l) * l) / d;
    g = l + ((g - l) * l) / d;
    b = l + ((b - l) * l) / d;
  }
  if (x > 1.0) {
    const d = Math.max(x - l, 1e-5);
    r = l + ((r - l) * (1.0 - l)) / d;
    g = l + ((g - l) * (1.0 - l)) / d;
    b = l + ((b - l) * (1.0 - l)) / d;
  }
  return [r, g, b];
}

function setLum(rgb, l) {
  const d = l - lum(rgb[0], rgb[1], rgb[2]);
  return clipColor(rgb[0] + d, rgb[1] + d, rgb[2] + d);
}

function sat(rgb) {
  return Math.max(rgb[0], rgb[1], rgb[2]) - Math.min(rgb[0], rgb[1], rgb[2]);
}

function setSat(c, s) {
  const idx = [0, 1, 2].sort((a, b) => c[a] - c[b]);
  const iMin = idx[0];
  const iMid = idx[1];
  const iMax = idx[2];
  const out = [0, 0, 0];
  if (c[iMax] > c[iMin]) {
    out[iMid] = ((c[iMid] - c[iMin]) * s) / (c[iMax] - c[iMin]);
    out[iMax] = s;
  }
  out[iMin] = 0.0;
  return out;
}

function channelBlend(mode, b, s) {
  switch (mode) {
    case BlendMode.Normal:
    case BlendMode.Dissolve:
      return s;
    case BlendMode.Darken:
      return Math.min(b, s);
    case BlendMode.Multiply:
      return b * s;
    case BlendMode.ColorBurn:
      if (b >= 1.0) return 1.0;
      if (s <= 0.0) return 0.0;
      return Math.max(1.0 - Math.min((1.0 - b) / s, 1.0), 0.0);
    case BlendMode.LinearBurn:
      return clamp(b + s - 1.0, 0.0, 1.0);
    case BlendMode.Lighten:
      return Math.max(b, s);
    case BlendMode.Screen:
      return 1.0 - (1.0 - b) * (1.0 - s);
    case BlendMode.ColorDodge:
      if (b <= 0.0) return 0.0;
      if (s >= 1.0) return 1.0;
      return Math.min(b / (1.0 - s), 1.0);
    case BlendMode.LinearDodge:
      return Math.min(b + s, 1.0);
    case BlendMode.Overlay:
      return b <= 0.5 ? 2.0 * b * s : 1.0 - 2.0 * (1.0 - b) * (1.0 - s);
    case BlendMode.SoftLight:
      if (s <= 0.5) {
        return b - (1.0 - 2.0 * s) * b * (1.0 - b);
      } else {
        const d = b <= 0.25 ? ((16.0 * b - 12.0) * b + 4.0) * b : Math.sqrt(b);
        return b + (2.0 * s - 1.0) * (d - b);
      }
    case BlendMode.HardLight:
      return s <= 0.5 ? 2.0 * b * s : 1.0 - 2.0 * (1.0 - b) * (1.0 - s);
    case BlendMode.VividLight:
      if (s <= 0.5) {
        const s2 = 2.0 * s;
        return s2 <= 0.0 ? 0.0 : clamp(1.0 - (1.0 - b) / s2, 0.0, 1.0);
      } else {
        const s2 = 2.0 * (s - 0.5);
        return s2 >= 1.0 ? 1.0 : clamp(b / (1.0 - s2), 0.0, 1.0);
      }
    case BlendMode.LinearLight:
      return clamp(b + 2.0 * s - 1.0, 0.0, 1.0);
    case BlendMode.PinLight:
      return s <= 0.5 ? Math.min(b, 2.0 * s) : Math.max(b, 2.0 * (s - 0.5));
    case BlendMode.HardMix:
      return b + s >= 1.0 ? 1.0 : 0.0;
    case BlendMode.Difference:
      return Math.abs(b - s);
    case BlendMode.Exclusion:
      return b + s - 2.0 * b * s;
    case BlendMode.Subtract:
      return Math.max(b - s, 0.0);
    case BlendMode.Divide:
      return s <= 1e-5 ? 1.0 : Math.min(b / s, 1.0);
    default:
      return s;
  }
}

/**
 * Blend `src` over `dst` using the specified `mode` and `layerOpacity` [0, 1].
 * Both `dst` and `src` are straight-alpha RGBA [u8, u8, u8, u8].
 */
export function blendPixel(dst, src, mode, layerOpacity, pixelSeed = 0) {
  const sa = (src[3] / 255.0) * clamp(layerOpacity, 0.0, 1.0);
  if (sa <= 0.0) {
    return [dst[0], dst[1], dst[2], dst[3]];
  }

  if (mode === BlendMode.Dissolve) {
    const h = (((Math.imul(pixelSeed >>> 0, 747796405) + 2891336453) >>> 0) >>> 16) / 65535.0;
    if (h > sa) {
      return [dst[0], dst[1], dst[2], dst[3]];
    }
    return [src[0], src[1], src[2], 255];
  }

  const da = dst[3] / 255.0;
  const br = [dst[0] / 255.0, dst[1] / 255.0, dst[2] / 255.0];
  const sr = [src[0] / 255.0, src[1] / 255.0, src[2] / 255.0];

  let blended;
  switch (mode) {
    case BlendMode.DarkerColor:
      blended = lum(br[0], br[1], br[2]) < lum(sr[0], sr[1], sr[2]) ? br : sr;
      break;
    case BlendMode.LighterColor:
      blended = lum(br[0], br[1], br[2]) > lum(sr[0], sr[1], sr[2]) ? br : sr;
      break;
    case BlendMode.Hue:
      blended = setLum(setSat(sr, sat(br)), lum(br[0], br[1], br[2]));
      break;
    case BlendMode.Saturation:
      blended = setLum(setSat(br, sat(sr)), lum(br[0], br[1], br[2]));
      break;
    case BlendMode.Color:
      blended = setLum(sr, lum(br[0], br[1], br[2]));
      break;
    case BlendMode.Luminosity:
      blended = setLum(br, lum(sr[0], sr[1], sr[2]));
      break;
    default:
      blended = [
        channelBlend(mode, br[0], sr[0]),
        channelBlend(mode, br[1], sr[1]),
        channelBlend(mode, br[2], sr[2]),
      ];
      break;
  }

  const outA = sa + da * (1.0 - sa);
  if (outA <= 1e-6) {
    return [0, 0, 0, 0];
  }

  const out = [0, 0, 0, 0];
  for (let c = 0; c < 3; c++) {
    const premul = (1.0 - sa) * da * br[c] + (1.0 - da) * sa * sr[c] + da * sa * blended[c];
    out[c] = Math.round(clamp(premul / outA, 0.0, 1.0) * 255.0);
  }
  out[3] = Math.round(clamp(outA, 0.0, 1.0) * 255.0);
  return out;
}

/** Convert HSV (h in 0..360, s in 0..1, v in 0..1) to sRGB [u8, u8, u8]. */
export function hsvToRgb(h, s, v) {
  const hue = ((h % 360.0) + 360.0) % 360.0;
  const satVal = clamp(s, 0.0, 1.0);
  const val = clamp(v, 0.0, 1.0);
  const c = val * satVal;
  const x = c * (1.0 - Math.abs(((hue / 60.0) % 2.0) - 1.0));
  const m = val - c;
  let r = 0;
  let g = 0;
  let b = 0;
  if (hue < 60.0) {
    [r, g, b] = [c, x, 0.0];
  } else if (hue < 120.0) {
    [r, g, b] = [x, c, 0.0];
  } else if (hue < 180.0) {
    [r, g, b] = [0.0, c, x];
  } else if (hue < 240.0) {
    [r, g, b] = [0.0, x, c];
  } else if (hue < 300.0) {
    [r, g, b] = [x, 0.0, c];
  } else {
    [r, g, b] = [c, 0.0, x];
  }
  return [
    clamp(Math.round((r + m) * 255.0), 0, 255),
    clamp(Math.round((g + m) * 255.0), 0, 255),
    clamp(Math.round((b + m) * 255.0), 0, 255),
  ];
}

/** Convert sRGB [u8, u8, u8] to HSV [h in 0..360, s in 0..1, v in 0..1]. */
export function rgbToHsv(rgb) {
  const r = rgb[0] / 255.0;
  const g = rgb[1] / 255.0;
  const b = rgb[2] / 255.0;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  let h = 0.0;
  if (d >= 1e-6) {
    if (Math.abs(max - r) < 1e-6) {
      h = 60.0 * ((((g - b) / d) % 6 + 6) % 6);
    } else if (Math.abs(max - g) < 1e-6) {
      h = 60.0 * ((b - r) / d + 2.0);
    } else {
      h = 60.0 * ((r - g) / d + 4.0);
    }
  }
  const s = max < 1e-6 ? 0.0 : d / max;
  return [h, s, max];
}
