import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ALL_BLEND_MODES,
  createDefaultBrushSettings,
  createStrokePoint,
  FilterType,
  ToolId,
} from '../src/protocol/index.js';
import {
  ActiveStroke,
  applyFilter,
  blendPixel,
  Board,
  decompressPixels,
  defaultBrushPresets,
  drawEllipse,
  drawLine,
  drawRect,
  floodFill,
  HistoryStack,
  hsvToRgb,
  linearToSrgb,
  rgbToHsv,
  sampleRgba,
  srgbToLinear,
  translateLayer,
} from '../src/core/index.js';

test('blend modes cover all 27 variants and color helpers roundtrip', () => {
  assert.equal(ALL_BLEND_MODES.length, 27);
  for (const mode of ALL_BLEND_MODES) {
    const out = blendPixel([200, 120, 80, 255], [40, 180, 220, 180], mode, 0.75, 42);
    assert.ok(out[3] > 0, `expected non-zero alpha for mode ${mode}`);
  }

  const lin = srgbToLinear(0.5);
  const srgb = linearToSrgb(lin);
  assert.ok(Math.abs(srgb - 0.5) < 1e-5);

  const [h, s, v] = rgbToHsv([22, 121, 234]);
  const rgb = hsvToRgb(h, s, v);
  assert.deepEqual(rgb, [22, 121, 234]);
});

test('stroke compositing, LZ4 undo/redo, and PNG/JPEG export roundtrip', () => {
  const board = new Board('test', 'Test Board', 128, 128);
  const history = new HistoryStack(32);

  const before = new Uint8Array(board.layers[0].pixels);
  const stroke = ActiveStroke.begin(
    's1',
    ToolId.Brush,
    'layer-1',
    [22, 121, 234, 255],
    [255, 255, 255, 255],
    createDefaultBrushSettings(),
    createStrokePoint(20, 20, 1.0, 0, 0, 0),
    board.layers[0],
    board.width,
    board.height
  );

  stroke.advance(
    [
      createStrokePoint(60, 40, 0.8, 0, 0, 16),
      createStrokePoint(96, 80, 0.6, 0, 0, 32),
    ],
    board.layers[0],
    board.width,
    board.height
  );

  const after = new Uint8Array(board.layers[0].pixels);
  assert.notDeepEqual(before, after);
  history.pushLayerDiff('layer-1', before, after);

  // Composite & export PNG/JPEG
  const png = board.exportPng();
  assert.deepEqual(Array.from(png.subarray(0, 4)), [137, 80, 78, 71]);

  const jpg = board.exportJpeg(90);
  assert.equal(jpg[0], 0xff);
  assert.equal(jpg[1], 0xd8);

  // Undo via LZ4 snapshot
  const entry = history.popUndo();
  assert.ok(entry);
  assert.equal(entry.kind, 'layer_pixels');
  board.layer(entry.layerId).pixels = decompressPixels(entry.before);
  assert.deepEqual(board.layers[0].pixels, before);

  // Redo via LZ4 snapshot
  const redoEntry = history.popRedo();
  assert.ok(redoEntry);
  board.layer(redoEntry.layerId).pixels = decompressPixels(redoEntry.after);
  assert.deepEqual(board.layers[0].pixels, after);
});

test('flood fill, shape tools, translate, and invert filter work', () => {
  const board = new Board('f', 'Filter', 64, 64);
  drawRect(board.layers[0], 64, 64, 8, 8, 40, 40, [255, 0, 0, 255], 2, false);
  assert.equal(floodFill(board.layers[0], 64, 64, 24, 24, [0, 128, 255, 255], 10), true);
  assert.deepEqual(sampleRgba(board.layers[0].pixels, 64, 64, 24, 24), [0, 128, 255, 255]);

  applyFilter(board.layers[0].pixels, 64, 64, { type: FilterType.Invert });
  assert.deepEqual(sampleRgba(board.layers[0].pixels, 64, 64, 24, 24), [255, 127, 0, 255]);

  drawEllipse(board.layers[0], 64, 64, 10, 10, 30, 30, [0, 255, 0, 255], 2, true);
  assert.deepEqual(sampleRgba(board.layers[0].pixels, 64, 64, 20, 20), [0, 255, 0, 255]);

  drawLine(board.layers[0], 64, 64, 0, 0, 63, 63, [10, 20, 30, 255], 3);
  translateLayer(board.layers[0], 64, 64, 2, 0);
  assert.deepEqual(sampleRgba(board.layers[0].pixels, 64, 64, 0, 0), [0, 0, 0, 0]);
});

test('all 20 filters, clipping masks, layer operations, and brush presets work', () => {
  const board = new Board('clip', 'Clipping', 32, 32);
  drawRect(board.layers[0], 32, 32, 4, 4, 16, 16, [255, 0, 0, 255], 1, true);
  const l2 = board.addLayer('Clipped');
  l2.meta.clipping_group = true;
  drawRect(l2, 32, 32, 0, 0, 31, 31, [0, 0, 255, 255], 1, true);

  const comp = board.compositeRgba();
  assert.deepEqual(sampleRgba(comp, 32, 32, 2, 2), [255, 255, 255, 255]);
  assert.deepEqual(sampleRgba(comp, 32, 32, 10, 10), [0, 0, 255, 255]);

  const allFilters = [
    { type: FilterType.GaussianBlur, radius: 2.0 },
    { type: FilterType.MotionBlur, distance: 4.0, angle_deg: 45.0 },
    { type: FilterType.HueSaturation, hue: 30.0, saturation: 10.0, lightness: -5.0 },
    { type: FilterType.BrightnessContrast, brightness: 10.0, contrast: 10.0 },
    { type: FilterType.Curves, gamma: 1.1, lift: 0.0, gain: 1.0 },
    { type: FilterType.Sharpen, amount: 0.5 },
    { type: FilterType.Pixelate, block_size: 4 },
    { type: FilterType.Posterize, levels: 4 },
    { type: FilterType.Noise, amount: 0.2, monochrome: true },
    { type: FilterType.Glow, threshold: 0.5, radius: 3.0, intensity: 1.0 },
    { type: FilterType.ChromaticAberration, offset: 2.0 },
    { type: FilterType.Glitch, amount: 1.0, seed: 3, band_height: 4, split: 2.0 },
    { type: FilterType.Painterly, radius: 2 },
    { type: FilterType.Fisheye, strength: 0.3, zoom: 1.0 },
    { type: FilterType.Dither, levels: 4 },
    { type: FilterType.Invert },
    { type: FilterType.GradientMap, dark_rgba: [0, 0, 0, 255], light_rgba: [255, 255, 255, 255] },
    { type: FilterType.Outline, radius: 2, color: [0, 0, 0, 255] },
    { type: FilterType.Halftone, dot_size: 4.0, angle_deg: 45.0, monochrome: true },
    { type: FilterType.ExtractLineart, cleanup: 0.1 },
  ];
  assert.equal(allFilters.length, 20);

  for (const f of allFilters) {
    const buf = new Uint8Array(comp);
    applyFilter(buf, 32, 32, f);
    assert.equal(buf.length, 32 * 32 * 4);
  }

  const presets = defaultBrushPresets();
  assert.ok(presets.length >= 26);
  const categories = new Set(presets.map((p) => p.category));
  assert.equal(categories.size, 8);

  // Layer operations
  const dup = board.duplicateLayer(l2.meta.id);
  assert.ok(dup);
  assert.equal(board.layers.length, 3);
  assert.equal(board.moveLayer(dup.meta.id, -1), true);
  const merged = board.mergeDown(board.layers[1].meta.id);
  assert.ok(merged);
  assert.equal(board.layers.length, 2);
  board.resize(48, 48);
  assert.equal(board.width, 48);
  assert.equal(board.height, 48);
});

test('all 26 brush presets render distinct tip shapes, orientations, and wet paint mixing', () => {
  const presets = defaultBrushPresets();
  assert.equal(presets.length, 26);

  const renderPresetMask = (presetId) => {
    const preset = presets.find((p) => p.preset_id === presetId);
    assert.ok(preset, `expected preset ${presetId}`);
    const b = new Board('p', presetId, 96, 96);
    const s = ActiveStroke.begin(
      `st_${presetId}`,
      ToolId.Brush,
      'layer-1',
      [20, 40, 220, 255],
      [255, 255, 255, 255],
      preset,
      createStrokePoint(24, 48, 1.0, 0, 0, 0),
      b.layers[0],
      96,
      96
    );
    s.advance(
      [createStrokePoint(72, 48, 1.0, 0, 0, 20)],
      b.layers[0],
      96,
      96
    );
    const dirty = s.consumeDirty();
    assert.ok(dirty && dirty.width > 0 && dirty.height > 0);
    return b.layers[0].pixels;
  };

  // Sharp Horizontal vs Sharp Vertical must be meaningfully different shapes
  const horiz = renderPresetMask('sharp_horizontal');
  const vert = renderPresetMask('sharp_vertical');
  assert.notDeepEqual(horiz, vert);

  // Rake vs Plain ink vs Splatter vs Leafy must all produce distinct pixel masks
  const ink = renderPresetMask('ink');
  const rake = renderPresetMask('rake_2');
  const splatter = renderPresetMask('splatter');
  const leafy = renderPresetMask('leafy_1');
  const grassy = renderPresetMask('grassy_spread');
  assert.notDeepEqual(rake, ink);
  assert.notDeepEqual(splatter, ink);
  assert.notDeepEqual(leafy, ink);
  assert.notDeepEqual(grassy, leafy);

  // Watery Ink wet paint mixing blends existing layer pigment into stroke
  const wateryBoard = new Board('w', 'watery', 64, 64);
  drawRect(wateryBoard.layers[0], 64, 64, 0, 0, 64, 64, [240, 40, 40, 255], 1, true);
  const watery = presets.find((p) => p.preset_id === 'watery_ink');
  const ws = ActiveStroke.begin(
    'st_watery',
    ToolId.Brush,
    'layer-1',
    [20, 40, 240, 255],
    [255, 255, 255, 255],
    watery,
    createStrokePoint(16, 32, 1.0, 0, 0, 0),
    wateryBoard.layers[0],
    64,
    64
  );
  ws.advance([createStrokePoint(48, 32, 1.0, 0, 0, 16)], wateryBoard.layers[0], 64, 64);
  const centerPx = sampleRgba(wateryBoard.layers[0].pixels, 64, 64, 48, 32);
  assert.ok(centerPx[0] > 40 && centerPx[2] > 40, 'expected Watery Ink to mix wet red + blue');
});
