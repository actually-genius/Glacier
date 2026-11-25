import type { BrushSettings } from '../client/types';

export interface BrushDirtyRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface BrushLayerTarget {
  pixels: Uint8Array | Uint8ClampedArray;
  meta: {
    opacity_locked?: boolean;
  };
}

export class ActiveStroke {
  static begin(
    strokeId: string,
    tool: string,
    layerId: string,
    color: [number, number, number, number],
    secondaryColor: [number, number, number, number],
    brush: BrushSettings,
    point: {
      x: number;
      y: number;
      pressure: number;
      tilt_x: number;
      tilt_y: number;
      dt_ms: number;
    },
    layer: BrushLayerTarget,
    width: number,
    height: number
  ): ActiveStroke;

  advance(
    points: Array<{
      x: number;
      y: number;
      pressure: number;
      tilt_x: number;
      tilt_y: number;
      dt_ms: number;
    }>,
    layer: BrushLayerTarget,
    width: number,
    height: number
  ): void;

  consumeDirty(): BrushDirtyRect | null;
}

export function defaultBrushPresets(): BrushSettings[];
