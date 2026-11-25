import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeftRight } from 'lucide-react';

const WHEEL_GEO = { size: 148, cx: 74, cy: 74, rInner: 52, rOuter: 69, sq: 64 };
const QUICK_COLORS = [
  '#0f172a',
  '#ffffff',
  '#ef4444',
  '#f59e0b',
  '#22c55e',
  '#38bdf8',
  '#8b5cf6',
  '#ec4899',
];

export type RgbaColor = [number, number, number, number];

function hsvToRgb(h: number, s: number, v: number): RgbaColor {
  const c = v * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = v - c;
  let r = 0,
    g = 0,
    b = 0;
  if (h < 60) {
    r = c;
    g = x;
  } else if (h < 120) {
    r = x;
    g = c;
  } else if (h < 180) {
    g = c;
    b = x;
  } else if (h < 240) {
    g = x;
    b = c;
  } else if (h < 300) {
    r = x;
    b = c;
  } else {
    r = c;
    b = x;
  }
  return [
    Math.round((r + m) * 255),
    Math.round((g + m) * 255),
    Math.round((b + m) * 255),
    255,
  ];
}

function rgbToHsv(r: number, g: number, b: number, fallbackHue: number) {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b),
    min = Math.min(r, g, b),
    d = max - min;
  let h = fallbackHue;
  if (d > 1e-5) {
    if (max === r) h = 60 * (((g - b) / d) % 6);
    else if (max === g) h = 60 * ((b - r) / d + 2);
    else h = 60 * ((r - g) / d + 4);
    if (h < 0) h += 360;
  }
  const s = max === 0 ? 0 : d / max;
  return { h, s, v: max };
}

function rgbToHex(col: RgbaColor): string {
  return (
    '#' +
    col
      .slice(0, 3)
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
  );
}

interface ColorWheelProps {
  primaryColor: RgbaColor;
  secondaryColor: RgbaColor;
  onChangePrimary: (color: RgbaColor) => void;
  onSwapColors: () => void;
}

export const ColorWheel: React.FC<ColorWheelProps> = ({
  primaryColor,
  secondaryColor,
  onChangePrimary,
  onSwapColors,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const dragModeRef = useRef<'hue' | 'sv' | null>(null);
  const hsvRef = useRef(rgbToHsv(primaryColor[0], primaryColor[1], primaryColor[2], 265));
  const [hsv, setHsv] = useState(hsvRef.current);
  const [hexDraft, setHexDraft] = useState(rgbToHex(primaryColor));

  const drawWheel = (state: { h: number; s: number; v: number }) => {
    const cw = canvasRef.current;
    if (!cw) return;
    const wctx = cw.getContext('2d');
    if (!wctx) return;
    const dpr = 2;
    const { size, cx, cy, rInner, rOuter, sq } = WHEEL_GEO;

    wctx.save();
    wctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    wctx.clearRect(0, 0, size, size);

    const rMid = (rInner + rOuter) * 0.5;
    const ringWidth = rOuter - rInner;
    for (let a = 0; a < 360; a++) {
      const a0 = ((a - 0.6) * Math.PI) / 180;
      const a1 = ((a + 1.2) * Math.PI) / 180;
      wctx.beginPath();
      wctx.arc(cx, cy, rMid, a0, a1);
      wctx.strokeStyle = `hsl(${a},100%,50%)`;
      wctx.lineWidth = ringWidth;
      wctx.stroke();
    }

    const sx = cx - sq * 0.5;
    const sy = cy - sq * 0.5;
    const hueRgb = hsvToRgb(state.h, 1, 1);

    wctx.save();
    wctx.beginPath();
    wctx.rect(sx, sy, sq, sq);
    wctx.clip();

    const g1 = wctx.createLinearGradient(sx, sy, sx + sq, sy);
    g1.addColorStop(0, '#ffffff');
    g1.addColorStop(1, `rgb(${hueRgb[0]},${hueRgb[1]},${hueRgb[2]})`);
    wctx.fillStyle = g1;
    wctx.fillRect(sx, sy, sq, sq);

    const g2 = wctx.createLinearGradient(sx, sy, sx, sy + sq);
    g2.addColorStop(0, 'rgba(0,0,0,0)');
    g2.addColorStop(1, '#000000');
    wctx.fillStyle = g2;
    wctx.fillRect(sx, sy, sq, sq);
    wctx.restore();

    wctx.strokeStyle = 'rgba(255,255,255,0.22)';
    wctx.lineWidth = 1;
    wctx.strokeRect(sx - 0.5, sy - 0.5, sq + 1, sq + 1);

    const hRad = (state.h * Math.PI) / 180;
    const hx = cx + Math.cos(hRad) * rMid;
    const hy = cy + Math.sin(hRad) * rMid;
    wctx.beginPath();
    wctx.arc(hx, hy, 5.5, 0, Math.PI * 2);
    wctx.fillStyle = `rgb(${hueRgb[0]},${hueRgb[1]},${hueRgb[2]})`;
    wctx.fill();
    wctx.lineWidth = 2;
    wctx.strokeStyle = '#ffffff';
    wctx.stroke();

    const px = sx + state.s * sq;
    const py = sy + (1 - state.v) * sq;
    wctx.beginPath();
    wctx.arc(px, py, 5.2, 0, Math.PI * 2);
    wctx.strokeStyle = '#000000';
    wctx.lineWidth = 2.6;
    wctx.stroke();
    wctx.beginPath();
    wctx.arc(px, py, 5.2, 0, Math.PI * 2);
    wctx.strokeStyle = '#ffffff';
    wctx.lineWidth = 1.6;
    wctx.stroke();

    wctx.restore();
  };

  useEffect(() => {
    const nextHex = rgbToHex(primaryColor);
    setHexDraft(nextHex);
    const currentFromHsv = hsvToRgb(hsvRef.current.h, hsvRef.current.s, hsvRef.current.v);
    if (
      currentFromHsv[0] !== primaryColor[0] ||
      currentFromHsv[1] !== primaryColor[1] ||
      currentFromHsv[2] !== primaryColor[2]
    ) {
      const nextHsv = rgbToHsv(
        primaryColor[0],
        primaryColor[1],
        primaryColor[2],
        hsvRef.current.h
      );
      hsvRef.current = nextHsv;
      setHsv(nextHsv);
      drawWheel(nextHsv);
    } else {
      drawWheel(hsvRef.current);
    }
  }, [primaryColor]);

  const commitHsv = (next: { h: number; s: number; v: number }) => {
    hsvRef.current = next;
    setHsv(next);
    drawWheel(next);
    const rgb = hsvToRgb(next.h, next.s, next.v);
    setHexDraft(rgbToHex(rgb));
    onChangePrimary(rgb);
  };

  const getLocalPos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const cw = canvasRef.current!;
    const r = cw.getBoundingClientRect();
    return {
      x: (e.clientX - r.left) * (WHEEL_GEO.size / r.width),
      y: (e.clientY - r.top) * (WHEEL_GEO.size / r.height),
    };
  };

  const applyPointer = (pos: { x: number; y: number }) => {
    const { cx, cy, sq } = WHEEL_GEO;
    const sx = cx - sq * 0.5;
    const sy = cy - sq * 0.5;
    const cur = hsvRef.current;
    if (dragModeRef.current === 'hue') {
      let deg = (Math.atan2(pos.y - cy, pos.x - cx) * 180) / Math.PI;
      if (deg < 0) deg += 360;
      commitHsv({ ...cur, h: deg });
    } else if (dragModeRef.current === 'sv') {
      const s = Math.max(0, Math.min(1, (pos.x - sx) / sq));
      const v = Math.max(0, Math.min(1, 1 - (pos.y - sy) / sq));
      commitHsv({ ...cur, s, v });
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const cw = canvasRef.current;
    if (!cw) return;
    cw.setPointerCapture(e.pointerId);
    const pos = getLocalPos(e);
    const dist = Math.hypot(pos.x - WHEEL_GEO.cx, pos.y - WHEEL_GEO.cy);
    dragModeRef.current = dist >= WHEEL_GEO.rInner - 4 ? 'hue' : 'sv';
    applyPointer(pos);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragModeRef.current) return;
    applyPointer(getLocalPos(e));
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragModeRef.current) return;
    dragModeRef.current = null;
    const cw = canvasRef.current;
    if (cw && cw.hasPointerCapture(e.pointerId)) {
      cw.releasePointerCapture(e.pointerId);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLCanvasElement>) => {
    const cur = hsvRef.current;
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      commitHsv({ ...cur, s: Math.max(0, cur.s - 0.04) });
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      commitHsv({ ...cur, s: Math.min(1, cur.s + 0.04) });
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      commitHsv({ ...cur, v: Math.min(1, cur.v + 0.04) });
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      commitHsv({ ...cur, v: Math.max(0, cur.v - 0.04) });
    } else if (e.key === 'PageUp') {
      e.preventDefault();
      commitHsv({ ...cur, h: (cur.h + 15) % 360 });
    } else if (e.key === 'PageDown') {
      e.preventDefault();
      commitHsv({ ...cur, h: (cur.h + 345) % 360 });
    }
  };

  const applyHex = (val: string) => {
    setHexDraft(val);
    const m = val.replace('#', '').match(/^([0-9a-f]{6})$/i);
    if (!m) return;
    const n = parseInt(m[1], 16);
    onChangePrimary([(n >> 16) & 255, (n >> 8) & 255, n & 255, 255]);
  };

  return (
    <div className="flex items-start gap-3">
      <div className="relative h-[148px] w-[148px] shrink-0">
        <canvas
          id="color-wheel"
          ref={canvasRef}
          width={296}
          height={296}
          tabIndex={0}
          role="application"
          aria-label="HSV Color Wheel — drag outer ring for hue, drag center square for saturation and brightness"
          className="block h-[148px] w-[148px] cursor-crosshair touch-none rounded-full"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onKeyDown={handleKeyDown}
        />
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <div className="relative h-[34px] w-[38px]">
            <button
              type="button"
              id="swatch-primary"
              onClick={onSwapColors}
              title="Primary color"
              aria-label="Primary color swatch"
              className="absolute left-0 top-0 z-10 h-6 w-6 rounded-md border-2 border-white shadow"
              style={{ background: rgbToHex(primaryColor) }}
            />
            <button
              type="button"
              id="swatch-secondary"
              onClick={onSwapColors}
              title="Secondary color"
              aria-label="Secondary color swatch"
              className="absolute bottom-0 right-0 z-0 h-6 w-6 rounded-md border-2 border-slate-300 shadow"
              style={{ background: rgbToHex(secondaryColor) }}
            />
          </div>
          <button
            type="button"
            onClick={onSwapColors}
            title="Swap primary & secondary colors (X)"
            aria-label="Swap colors"
            className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--panel)] text-[var(--muted)] transition-colors hover:bg-[var(--card-hover)] hover:text-[var(--text)]"
          >
            <ArrowLeftRight size={13} />
          </button>
        </div>

        <input
          id="hex-input"
          value={hexDraft}
          onChange={(e) => applyHex(e.target.value)}
          aria-label="Hex color"
          className="w-full rounded-md border border-[var(--border-strong)] bg-[var(--bg)] px-2 py-1 font-mono text-[11px] text-[var(--text)]"
        />

        <div
          id="hsv-readout"
          className="font-mono text-[10px] tabular-nums text-[var(--muted)]"
        >
          H {Math.round(hsv.h)}° S {Math.round(hsv.s * 100)}% V {Math.round(hsv.v * 100)}%
        </div>

        <div className="grid grid-cols-4 gap-1" aria-label="Quick color palette">
          {QUICK_COLORS.map((hex) => (
            <button
              key={hex}
              type="button"
              onClick={() => applyHex(hex)}
              title={`Set color ${hex}`}
              aria-label={`Select color ${hex}`}
              className="h-[18px] rounded border border-white/20 transition-transform hover:scale-110"
              style={{ background: hex }}
            />
          ))}
        </div>
      </div>
    </div>
  );
};
