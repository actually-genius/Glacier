/**
 * Wire protocol types and MessagePack/JSON codecs for Glacier's WebSocket RPC
 * (`open-socket`, `openDrawings`, `beginTool` / `nextToolArray` / `endTool`,
 * layer ownership, undo/redo, and multi-canvas sequence operations).
 */

import { encode as msgpackEncode, decode as msgpackDecode } from '@msgpack/msgpack';

/** Tool identifiers for Glacier's ToolId table. */
export const ToolId = Object.freeze({
  None: 'None',
  Brush: 'Brush',
  Pencil: 'Pencil',
  Eraser: 'Eraser',
  Move: 'Move',
  Rect: 'Rect',
  Ellipse: 'Ellipse',
  Eyedropper: 'Eyedropper',
  Layer: 'Layer',
  LayerUpdate: 'LayerUpdate',
  Selection: 'Selection',
  SelectionHelper: 'SelectionHelper',
  CircleSelection: 'CircleSelection',
  LassoSelection: 'LassoSelection',
  LassoBrush: 'LassoBrush',
  DeleteSelection: 'DeleteSelection',
  Hand: 'Hand',
  RotateView: 'RotateView',
  Zoom: 'Zoom',
  Ref: 'Ref',
  Transform: 'Transform',
  Paintbucket: 'Paintbucket',
  Paste: 'Paste',
  Text: 'Text',
  Shape: 'Shape',
  Comment: 'Comment',
  Ai: 'Ai',
  Crop: 'Crop',
  PerspectiveGrid: 'PerspectiveGrid',
  AddBoard: 'AddBoard',
  Blend: 'Blend',
  Liquify: 'Liquify',
  AddSection: 'AddSection',
  AddSticky: 'AddSticky',
  CslFilter: 'CslFilter',
  AddPlaceholder: 'AddPlaceholder',
  MagicWand: 'MagicWand',
});

export const ToolIdNumeric = Object.freeze({
  None: 0,
  Brush: 1,
  Pencil: 2,
  Eraser: 3,
  Move: 4,
  Rect: 5,
  Ellipse: 6,
  Eyedropper: 7,
  Layer: 8,
  LayerUpdate: 9,
  Selection: 10,
  SelectionHelper: 11,
  CircleSelection: 12,
  LassoSelection: 13,
  LassoBrush: 14,
  DeleteSelection: 15,
  Hand: 16,
  RotateView: 17,
  Zoom: 18,
  Ref: 19,
  Transform: 20,
  Paintbucket: 21,
  Paste: 22,
  Text: 23,
  Shape: 24,
  Comment: 25,
  Ai: 26,
  Crop: 31,
  PerspectiveGrid: 33,
  AddBoard: 34,
  Blend: 35,
  Liquify: 36,
  AddSection: 37,
  AddSticky: 38,
  CslFilter: 39,
  AddPlaceholder: 40,
  MagicWand: 41,
});

/** All 27 layer blend modes supported by Glacier. */
export const BlendMode = Object.freeze({
  Normal: 'normal',
  Dissolve: 'dissolve',
  Darken: 'darken',
  Multiply: 'multiply',
  ColorBurn: 'color_burn',
  LinearBurn: 'linear_burn',
  DarkerColor: 'darker_color',
  Lighten: 'lighten',
  Screen: 'screen',
  ColorDodge: 'color_dodge',
  LinearDodge: 'linear_dodge',
  LighterColor: 'lighter_color',
  Overlay: 'overlay',
  SoftLight: 'soft_light',
  HardLight: 'hard_light',
  VividLight: 'vivid_light',
  LinearLight: 'linear_light',
  PinLight: 'pin_light',
  HardMix: 'hard_mix',
  Difference: 'difference',
  Exclusion: 'exclusion',
  Subtract: 'subtract',
  Divide: 'divide',
  Hue: 'hue',
  Saturation: 'saturation',
  Color: 'color',
  Luminosity: 'luminosity',
});

export const ALL_BLEND_MODES = Object.freeze(Object.values(BlendMode));

export function blendModeDisplayName(mode) {
  return String(mode || BlendMode.Normal).replace(/_/g, ' ');
}

/** Dual-brush blend modes. */
export const DualBrushBlendMode = Object.freeze({
  Multiply: 'multiply',
  ColorBurn: 'color_burn',
  LinearBurn: 'linear_burn',
});

/** Brush pattern/texture blend modes. */
export const PatternBlendMode = Object.freeze({
  Multiply: 'multiply',
  ColorBurn: 'color_burn',
  ColorDodge: 'color_dodge',
  HardMix: 'hard_mix',
  LinearHeight: 'linear_height',
  Height: 'height',
  Overlay: 'overlay',
  Subtract: 'subtract',
  Darken: 'darken',
});

/** Brush tip shape variants. */
export const TipShape = Object.freeze({
  Circle: 'circle',
  SoftBrush2: 'soft_brush2',
  Square: 'square',
  Textured: 'textured',
  Rake: 'rake',
  Foliage: 'foliage',
  ImageBrush: 'image_brush',
});

/** Layer operations. */
export const LayerOp = Object.freeze({
  Clear: 'clear',
  Transfer: 'transfer',
  Add: 'add',
  Remove: 'remove',
  Duplicate: 'duplicate',
  Merge: 'merge',
  Trim: 'trim',
  MoveUp: 'move_up',
  MoveDown: 'move_down',
  MoveToTop: 'move_to_top',
  MoveToBottom: 'move_to_bottom',
});

/** All 20 Filter DSL identifiers. */
export const FilterType = Object.freeze({
  GaussianBlur: 'gaussian_blur',
  MotionBlur: 'motion_blur',
  HueSaturation: 'hue_saturation',
  BrightnessContrast: 'brightness_contrast',
  Curves: 'curves',
  Sharpen: 'sharpen',
  Pixelate: 'pixelate',
  Posterize: 'posterize',
  Noise: 'noise',
  Glow: 'glow',
  ChromaticAberration: 'chromatic_aberration',
  Glitch: 'glitch',
  Painterly: 'painterly',
  Fisheye: 'fisheye',
  Dither: 'dither',
  Invert: 'invert',
  GradientMap: 'gradient_map',
  Outline: 'outline',
  Halftone: 'halftone',
  ExtractLineart: 'extract_lineart',
});

/** Full default brush settings matching Glacier's brush state model. */
export function createDefaultBrushSettings(overrides = {}) {
  return {
    preset_id: 'ink',
    name: 'ink',
    category: 'General',
    size: 20.0,
    min_size: 0.0,
    size_pressure: true,
    size_tilt: false,
    size_jitter: 0.0,
    flow: 1.0,
    flow_pressure: false,
    opacity: 1.0,
    opacity_pressure: false,
    spacing: 0.2,
    hardness: 1.0,
    stabilize: 0.34,
    roundness: 1.0,
    angle: 0.0,
    angle_jitter: 0.0,
    angle_to_direction: false,
    normal_spread: 0.0,
    tangent_spread: 0.0,
    hue_jitter: 0.0,
    saturation_jitter: 0.0,
    brightness_jitter: 0.0,
    fg_bg_jitter: 0.0,
    paint: 0.0,
    stretch: 0.0,
    pixelation: false,
    tip_shape: TipShape.Circle,
    dual_brush_enabled: false,
    dual_brush_blend: DualBrushBlendMode.Multiply,
    dual_size: 1.0,
    dual_spacing: 0.2,
    pattern_enabled: false,
    pattern_blend: PatternBlendMode.Multiply,
    pattern_scale: 1.0,
    pattern_depth: 1.0,
    ...overrides,
  };
}

/**
 * Create a normalized StrokePoint.
 */
export function createStrokePoint(x, y, pressure = 1.0, tilt_x = 0.0, tilt_y = 0.0, dt_ms = 0) {
  return { x, y, pressure, tilt_x, tilt_y, dt_ms };
}

/**
 * Encode any server or client RPC message to MessagePack bytes.
 */
export function encodeMsgpack(msg) {
  return Buffer.from(msgpackEncode(msg));
}

/**
 * Decode MessagePack bytes into an RPC payload object.
 */
export function decodeClientMsgpack(bytes) {
  const obj = msgpackDecode(bytes);
  if (!obj || typeof obj !== 'object' || typeof obj.op !== 'string') {
    throw new Error('Invalid MessagePack RPC payload');
  }
  return obj;
}

export function decodeServerMsgpack(bytes) {
  const obj = msgpackDecode(bytes);
  if (!obj || typeof obj !== 'object' || typeof obj.op !== 'string') {
    throw new Error('Invalid MessagePack ServerMessage payload');
  }
  return obj;
}
