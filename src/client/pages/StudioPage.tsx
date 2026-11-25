import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import {
  ArrowDown,
  ArrowDownToLine,
  ArrowUp,
  Ban,
  Blend,
  Brush,
  ChevronDown,
  Circle,
  CircleDashed,
  Contrast,
  Copy,
  CornerDownRight,
  Download,
  Eraser,
  Eye,
  EyeOff,
  FileArchive,
  Hand,
  Image as ImageIcon,
  ImagePlus,
  Keyboard,
  Lasso,
  Layers,
  Lock,
  LogOut,
  Maximize2,
  MessageSquare,
  Move,
  PaintBucket,
  PanelRight,
  Pencil,
  Pipette,
  Plus,
  Redo2,
  Search,
  Send,
  Settings,
  Share2,
  Shield,
  Slash,
  SlidersHorizontal,
  Snowflake,
  Sparkles,
  Square,
  SquareDashed,
  Trash2,
  Undo2,
  Unlock,
  User,
  Users,
  WandSparkles,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { ActiveStroke, BrushLayerTarget } from '../../core/brush.js';
import { ColorWheel, RgbaColor } from '../components/ColorWheel';
import { computeLevelFromXp } from '../lib/leveling';
import { DeviceThemeId, getThemeToastStyle } from '../lib/themes';
import { AccountUser, BoardMeta, BrushSettings, ChatEntry, LayerMeta, RemoteUser } from '../types';

function hasLayerOwner(layer: LayerMeta | null | undefined): boolean {
  return Boolean(layer && (layer.owner_id || layer.owner_account_id || layer.owner_username));
}

function isLayerOwnerOrBoardOwner(
  layer: LayerMeta | null | undefined,
  board: BoardMeta | null | undefined,
  myUserId: string | null,
  accountUser: AccountUser | null
): boolean {
  if (!layer) return false;
  if (layer.owner_id && myUserId && layer.owner_id === myUserId) return true;
  if (accountUser) {
    if (layer.owner_account_id && layer.owner_account_id === accountUser.id) return true;
    if (layer.owner_id && layer.owner_id === accountUser.id) return true;
    if (board?.owner_account_id && board.owner_account_id === accountUser.id) return true;
    const uname = accountUser.username.toLowerCase();
    if (layer.owner_username && layer.owner_username.toLowerCase() === uname) return true;
    if (layer.owner_name && layer.owner_name.toLowerCase() === uname) return true;
  }
  return false;
}

function canEditBoardLayer(
  layer: LayerMeta | null | undefined,
  board: BoardMeta | null | undefined,
  myUserId: string | null,
  accountUser: AccountUser | null
): boolean {
  if (!layer) return false;
  if (!hasLayerOwner(layer)) return true;
  return isLayerOwnerOrBoardOwner(layer, board, myUserId, accountUser);
}

interface StudioPageProps {
  boardId: string;
  accountUser: AccountUser | null;
  deviceTheme: DeviceThemeId;
  onOpenAuth: () => void;
  onLogout: () => void;
  onOpenSettings: () => void;
  onNavigate: (path: string) => void;
}

interface StrokePoint {
  x: number;
  y: number;
  pressure: number;
  tilt_x: number;
  tilt_y: number;
  dt_ms: number;
}

const TOOLS = [
  { id: 'Move', Icon: Move, label: 'Move Layer (V)', sepAfter: false },
  { id: 'Selection', Icon: SquareDashed, label: 'Rect Select (M)', sepAfter: false },
  { id: 'CircleSelection', Icon: CircleDashed, label: 'Circle Select', sepAfter: false },
  { id: 'LassoSelection', Icon: Lasso, label: 'Lasso Select (L)', sepAfter: true },
  { id: 'Brush', Icon: Brush, label: 'Brush (B)', sepAfter: false },
  { id: 'Pencil', Icon: Pencil, label: 'Pixel Pencil (P)', sepAfter: false },
  { id: 'Eraser', Icon: Eraser, label: 'Eraser (E)', sepAfter: false },
  { id: 'Blend', Icon: Blend, label: 'Blend / Smudge (S)', sepAfter: false },
  { id: 'Paintbucket', Icon: PaintBucket, label: 'Paint Bucket (G)', sepAfter: false },
  { id: 'Eyedropper', Icon: Pipette, label: 'Eyedropper (I)', sepAfter: true },
  { id: 'Rect', Icon: Square, label: 'Rectangle (R)', sepAfter: false },
  { id: 'Ellipse', Icon: Circle, label: 'Ellipse (O)', sepAfter: false },
  { id: 'Shape', Icon: Slash, label: 'Line (U)', sepAfter: true },
  { id: 'Hand', Icon: Hand, label: 'Hand Pan (H / Space / Middle Click)', sepAfter: false },
  { id: 'Zoom', Icon: Search, label: 'Zoom (Z)', sepAfter: false },
] as const;

const BLEND_MODES = [
  'normal',
  'dissolve',
  'darken',
  'multiply',
  'color_burn',
  'linear_burn',
  'darker_color',
  'lighten',
  'screen',
  'color_dodge',
  'linear_dodge',
  'lighter_color',
  'overlay',
  'soft_light',
  'hard_light',
  'vivid_light',
  'linear_light',
  'pin_light',
  'hard_mix',
  'difference',
  'exclusion',
  'subtract',
  'divide',
  'hue',
  'saturation',
  'color',
  'luminosity',
];

interface FilterParamDef {
  k: string;
  label: string;
  min?: number;
  max?: number;
  step?: number;
  val: number | boolean;
  type?: 'bool';
}

const FILTER_DEFS: Record<string, FilterParamDef[]> = {
  gaussian_blur: [{ k: 'radius', label: 'Radius', min: 1, max: 30, val: 6 }],
  motion_blur: [
    { k: 'distance', label: 'Distance', min: 2, max: 40, val: 12 },
    { k: 'angle_deg', label: 'Angle', min: -180, max: 180, val: -45 },
  ],
  hue_saturation: [
    { k: 'hue', label: 'Hue', min: -180, max: 180, val: 30 },
    { k: 'saturation', label: 'Saturation', min: -100, max: 100, val: 20 },
    { k: 'lightness', label: 'Lightness', min: -100, max: 100, val: 0 },
  ],
  brightness_contrast: [
    { k: 'brightness', label: 'Brightness', min: -150, max: 150, val: 20 },
    { k: 'contrast', label: 'Contrast', min: -100, max: 100, val: 25 },
  ],
  curves: [
    { k: 'gamma', label: 'Gamma', min: 0.2, max: 3, step: 0.05, val: 1 },
    { k: 'lift', label: 'Lift', min: -0.5, max: 0.5, step: 0.05, val: 0 },
    { k: 'gain', label: 'Gain', min: 0.2, max: 2, step: 0.05, val: 1 },
  ],
  sharpen: [{ k: 'amount', label: 'Amount', min: 0, max: 4, step: 0.1, val: 1.2 }],
  pixelate: [{ k: 'block_size', label: 'Block Size', min: 2, max: 64, val: 8 }],
  posterize: [{ k: 'levels', label: 'Levels', min: 2, max: 32, val: 6 }],
  noise: [
    { k: 'amount', label: 'Amount', min: 0, max: 1, step: 0.05, val: 0.2 },
    { k: 'monochrome', label: 'Monochrome', type: 'bool', val: true },
  ],
  glow: [
    { k: 'threshold', label: 'Threshold', min: 0, max: 1, step: 0.05, val: 0.6 },
    { k: 'radius', label: 'Radius', min: 1, max: 24, val: 8 },
    { k: 'intensity', label: 'Intensity', min: 0, max: 4, step: 0.1, val: 1.2 },
  ],
  chromatic_aberration: [{ k: 'offset', label: 'Offset', min: 1, max: 25, val: 6 }],
  glitch: [
    { k: 'amount', label: 'Amount', min: 0.2, max: 4, step: 0.1, val: 1.5 },
    { k: 'seed', label: 'Seed', min: 1, max: 99, val: 7 },
    { k: 'band_height', label: 'Band Height', min: 4, max: 120, val: 18 },
    { k: 'split', label: 'Split', min: 0, max: 15, val: 4 },
  ],
  painterly: [{ k: 'radius', label: 'Radius', min: 2, max: 8, val: 4 }],
  fisheye: [
    { k: 'strength', label: 'Strength', min: -1, max: 1, step: 0.05, val: 0.5 },
    { k: 'zoom', label: 'Zoom', min: 0.5, max: 2, step: 0.05, val: 1 },
  ],
  dither: [{ k: 'levels', label: 'Levels', min: 2, max: 16, val: 4 }],
  invert: [],
  gradient_map: [],
  outline: [{ k: 'radius', label: 'Radius', min: 1, max: 16, val: 2 }],
  halftone: [
    { k: 'dot_size', label: 'Dot Size', min: 2, max: 30, val: 6 },
    { k: 'angle_deg', label: 'Angle', min: 0, max: 90, val: 45 },
    { k: 'monochrome', label: 'Monochrome', type: 'bool', val: true },
  ],
  extract_lineart: [{ k: 'cleanup', label: 'Cleanup', min: 0, max: 0.8, step: 0.05, val: 0.15 }],
};

function createDefaultEraserSettings(): BrushSettings {
  return {
    preset_id: 'eraser',
    name: 'Eraser',
    category: 'Eraser',
    size: 28,
    min_size: 0,
    size_pressure: true,
    size_tilt: false,
    size_jitter: 0,
    flow: 1,
    flow_pressure: false,
    opacity: 1,
    opacity_pressure: false,
    spacing: 0.15,
    hardness: 1,
    stabilize: 0.25,
    roundness: 1,
    angle: 0,
    angle_jitter: 0,
    angle_to_direction: false,
    normal_spread: 0,
    tangent_spread: 0,
    hue_jitter: 0,
    saturation_jitter: 0,
    brightness_jitter: 0,
    fg_bg_jitter: 0,
    paint: 0,
    stretch: 0,
    pixelation: false,
    tip_shape: 'circle',
  };
}

function mapBlendMode(m: string): GlobalCompositeOperation {
  const map: Record<string, GlobalCompositeOperation> = {
    normal: 'source-over',
    multiply: 'multiply',
    screen: 'screen',
    overlay: 'overlay',
    darken: 'darken',
    lighten: 'lighten',
    color_dodge: 'color-dodge',
    color_burn: 'color-burn',
    hard_light: 'hard-light',
    soft_light: 'soft-light',
    difference: 'difference',
    exclusion: 'exclusion',
    hue: 'hue',
    saturation: 'saturation',
    color: 'color',
    luminosity: 'luminosity',
  };
  return map[m] || 'source-over';
}

interface CanvasStrokeSession {
  stroke: ActiveStroke;
  lctx: CanvasRenderingContext2D;
  imgData: ImageData;
  layerTarget: BrushLayerTarget;
  width: number;
  height: number;
}

function createCanvasStrokeSession(
  strokeId: string,
  tool: string,
  layerId: string,
  color: RgbaColor,
  secondaryColor: RgbaColor,
  brush: BrushSettings,
  point: StrokePoint,
  lctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  opacityLocked: boolean
): CanvasStrokeSession {
  const imgData = lctx.getImageData(0, 0, width, height);
  const layerTarget: BrushLayerTarget = {
    pixels: imgData.data,
    meta: { opacity_locked: opacityLocked },
  };
  const stroke = ActiveStroke.begin(
    strokeId,
    tool,
    layerId,
    color,
    secondaryColor,
    brush,
    point,
    layerTarget,
    width,
    height
  );
  const dirty = stroke.consumeDirty();
  if (dirty) {
    lctx.putImageData(imgData, 0, 0, dirty.x, dirty.y, dirty.width, dirty.height);
  }
  return { stroke, lctx, imgData, layerTarget, width, height };
}

function advanceCanvasStrokeSession(session: CanvasStrokeSession, points: StrokePoint[]) {
  if (!points.length) return;
  session.stroke.advance(points, session.layerTarget, session.width, session.height);
  const dirty = session.stroke.consumeDirty();
  if (dirty) {
    session.lctx.putImageData(session.imgData, 0, 0, dirty.x, dirty.y, dirty.width, dirty.height);
  }
}

export const StudioPage: React.FC<StudioPageProps> = ({
  boardId,
  accountUser,
  deviceTheme,
  onOpenAuth,
  onLogout,
  onOpenSettings,
  onNavigate,
}) => {
  const [board, setBoard] = useState<BoardMeta | null>(null);
  const [titleDraft, setTitleDraft] = useState('New board');
  const [activeLayerId, setActiveLayerId] = useState<string | null>(null);
  const [activeTool, setActiveTool] = useState<string>('Brush');
  const [primaryColor, setPrimaryColor] = useState<RgbaColor>([139, 92, 246, 255]);
  const [secondaryColor, setSecondaryColor] = useState<RgbaColor>([255, 255, 255, 255]);

  // Separated Brush & Eraser settings
  const [presets, setPresets] = useState<BrushSettings[]>([]);
  const [slots, setSlots] = useState<BrushSettings[]>([]);
  const [activeSlot, setActiveSlot] = useState(0);
  const [brushSettings, setBrushSettings] = useState<BrushSettings | null>(null);
  const [eraserSettings, setEraserSettings] = useState<BrushSettings>(createDefaultEraserSettings);

  const [inspectorTab, setInspectorTab] = useState<'brush' | 'presets'>('brush');
  const [presetSearch, setPresetSearch] = useState('');
  const [layerSearch, setLayerSearch] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [grayscaleOn, setGrayscaleOn] = useState(false);
  const [zoomPct, setZoomPct] = useState(65);

  const [users, setUsers] = useState<RemoteUser[]>([]);
  const [myUserId, setMyUserId] = useState<string | null>(null);
  const [linesDrawn, setLinesDrawn] = useState(0);
  const [level, setLevel] = useState(1);

  const [chatOpen, setChatOpen] = useState(false);
  const [chatUnread, setChatUnread] = useState(false);
  const [chatMsgs, setChatMsgs] = useState<ChatEntry[]>([]);
  const [chatInput, setChatInput] = useState('');

  const [exportOpen, setExportOpen] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [filterType, setFilterType] = useState('gaussian_blur');
  const [filterValues, setFilterValues] = useState<Record<string, number | boolean>>({ radius: 6 });
  const [accessOpen, setAccessOpen] = useState(false);
  const [inviteUsername, setInviteUsername] = useState('');
  const [accessErr, setAccessErr] = useState('');
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [spaceDown, setSpaceDown] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);

  // Refs for canvas & real-time WS engine
  const stageRef = useRef<HTMLDivElement | null>(null);
  const checkerRef = useRef<HTMLDivElement | null>(null);
  const displayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const brushCursorRef = useRef<HTMLDivElement | null>(null);
  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const accountMenuRef = useRef<HTMLDivElement | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const boardRef = useRef<BoardMeta | null>(null);
  const layerCanvasesRef = useRef<Map<string, HTMLCanvasElement>>(new Map());
  const viewRef = useRef({ x: 40, y: 30, scale: 0.65 });
  const activeToolRef = useRef(activeTool);
  const activeLayerIdRef = useRef(activeLayerId);
  const primaryColorRef = useRef(primaryColor);
  const secondaryColorRef = useRef(secondaryColor);
  const brushRef = useRef<BrushSettings | null>(brushSettings);
  const eraserRef = useRef<BrushSettings>(eraserSettings);
  const spaceDownRef = useRef(false);
  const grayscaleRef = useRef(false);
  const myUserIdRef = useRef<string | null>(null);
  const accountUserRef = useRef<AccountUser | null>(accountUser);
  const progressRef = useRef({ xp: 0, level: 1, lines: 0 });
  const deviceThemeRef = useRef(deviceTheme);

  const isDrawingRef = useRef(false);
  const isPanningRef = useRef(false);
  const panStartRef = useRef({ x: 0, y: 0, vx: 0, vy: 0 });
  const moveStateRef = useRef<{
    layerId: string;
    startPt: StrokePoint;
    dx: number;
    dy: number;
    snapshot: HTMLCanvasElement;
  } | null>(null);
  const shapeStartRef = useRef<StrokePoint | null>(null);
  const activeStrokeIdRef = useRef<string | null>(null);
  const pendingPointsRef = useRef<StrokePoint[]>([]);
  const flushTimerRef = useRef<number | null>(null);
  const localStrokeRef = useRef<CanvasStrokeSession | null>(null);
  const remoteStrokesRef = useRef<
    Map<
      string,
      CanvasStrokeSession & {
        layer_id: string;
        base: ImageData;
      }
    >
  >(new Map());

  activeToolRef.current = activeTool;
  activeLayerIdRef.current = activeLayerId;
  primaryColorRef.current = primaryColor;
  secondaryColorRef.current = secondaryColor;
  brushRef.current = brushSettings;
  eraserRef.current = eraserSettings;
  grayscaleRef.current = grayscaleOn;
  accountUserRef.current = accountUser;
  deviceThemeRef.current = deviceTheme;

  const currentToolSettings = useMemo(() => {
    return activeTool === 'Eraser' ? eraserSettings : brushSettings;
  }, [activeTool, eraserSettings, brushSettings]);

  const getActiveToolSettings = (): BrushSettings | null => {
    return activeToolRef.current === 'Eraser' ? eraserRef.current : brushRef.current;
  };

  const sendOp = useCallback((obj: Record<string, unknown>) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === 1) {
      ws.send(JSON.stringify(obj));
    }
  }, []);

  const recordDrawnLine = useCallback(
    (toolUsed: string) => {
      if (toolUsed === 'Eraser') return;
      const prevLevel = progressRef.current.level;
      const nextLines = progressRef.current.lines + 1;
      const nextXp = progressRef.current.xp + 25;
      const nextLevel = computeLevelFromXp(nextXp);
      progressRef.current = { xp: nextXp, level: nextLevel, lines: nextLines };
      setLinesDrawn(nextLines);
      setLevel(nextLevel);
      if (nextLevel > prevLevel) {
        toast(
          (t) => (
            <span className="inline-flex items-center gap-2.5">
              <span>congrats! you level upped to level {nextLevel}</span>
              <button
                type="button"
                onClick={() => toast.dismiss(t.id)}
                aria-label="Close level up notification"
                className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-current/25 text-current opacity-75 transition-opacity hover:opacity-100"
              >
                <X size={12} />
              </button>
            </span>
          ),
          {
            position: 'bottom-right',
            style: getThemeToastStyle(deviceThemeRef.current),
          }
        );
      }
    },
    []
  );

  const renderComposite = useCallback(() => {
    const b = boardRef.current;
    const dc = displayCanvasRef.current;
    if (!b || !dc) return;
    const ctx = dc.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, b.width, b.height);
    const [br, bg, bb, ba] = b.background;
    ctx.fillStyle = `rgba(${br},${bg},${bb},${ba / 255})`;
    ctx.fillRect(0, 0, b.width, b.height);

    for (const l of b.layers) {
      if (!l.visible || l.opacity <= 0) continue;
      const lc = layerCanvasesRef.current.get(l.id);
      if (!lc) continue;
      ctx.save();
      ctx.globalAlpha = l.opacity;
      ctx.globalCompositeOperation = mapBlendMode(l.blend_mode);
      ctx.drawImage(lc, 0, 0);
      ctx.restore();
    }
    dc.style.filter = grayscaleRef.current ? 'grayscale(100%)' : 'none';
  }, []);

  const applyViewTransform = useCallback(() => {
    const v = viewRef.current;
    const t = `translate(${v.x}px, ${v.y}px) scale(${v.scale})`;
    if (checkerRef.current) checkerRef.current.style.transform = t;
    if (displayCanvasRef.current) displayCanvasRef.current.style.transform = t;
    if (previewCanvasRef.current) previewCanvasRef.current.style.transform = t;
    setZoomPct(Math.round(v.scale * 100));
  }, []);

  const fitView = useCallback(() => {
    const b = boardRef.current;
    const stage = stageRef.current;
    if (!b || !stage) return;
    const r = stage.getBoundingClientRect();
    const s = Math.min((r.width - 48) / b.width, (r.height - 48) / b.height, 1.0);
    viewRef.current.scale = Math.max(0.15, s);
    viewRef.current.x = (r.width - b.width * viewRef.current.scale) * 0.5;
    viewRef.current.y = (r.height - b.height * viewRef.current.scale) * 0.5;
    applyViewTransform();
  }, [applyViewTransform]);

  const setZoom = useCallback(
    (s: number) => {
      const b = boardRef.current;
      const stage = stageRef.current;
      const nextScale = Math.max(0.1, Math.min(8, s));
      if (!b || !stage) {
        viewRef.current.scale = nextScale;
        applyViewTransform();
        return;
      }
      const r = stage.getBoundingClientRect();
      const mx = r.width * 0.5;
      const my = r.height * 0.5;
      viewRef.current.x = mx - (mx - viewRef.current.x) * (nextScale / viewRef.current.scale);
      viewRef.current.y = my - (my - viewRef.current.y) * (nextScale / viewRef.current.scale);
      viewRef.current.scale = nextScale;
      applyViewTransform();
    },
    [applyViewTransform]
  );

  const ensureLayerCanvases = useCallback((b: BoardMeta) => {
    const ids = new Set(b.layers.map((l) => l.id));
    for (const k of layerCanvasesRef.current.keys()) {
      if (!ids.has(k)) layerCanvasesRef.current.delete(k);
    }
    for (const l of b.layers) {
      if (!layerCanvasesRef.current.has(l.id)) {
        const c = document.createElement('canvas');
        c.width = b.width;
        c.height = b.height;
        layerCanvasesRef.current.set(l.id, c);
      }
    }
  }, []);

  const loadLayerImages = useCallback(
    async (b: BoardMeta, pngs: [string, string][]) => {
      ensureLayerCanvases(b);
      await Promise.all(
        pngs.map(
          ([id, dataUrl]) =>
            new Promise<void>((resolve) => {
              const img = new Image();
              img.onload = () => {
                const c = layerCanvasesRef.current.get(id);
                if (c) {
                  c.width = b.width;
                  c.height = b.height;
                  const lctx = c.getContext('2d');
                  if (lctx) {
                    lctx.clearRect(0, 0, b.width, b.height);
                    lctx.drawImage(img, 0, 0);
                  }
                }
                resolve();
              };
              img.onerror = () => resolve();
              img.src = dataUrl;
            })
        )
      );
    },
    [ensureLayerCanvases]
  );

  const syncBoardDimensions = useCallback((b: BoardMeta) => {
    if (displayCanvasRef.current) {
      displayCanvasRef.current.width = b.width;
      displayCanvasRef.current.height = b.height;
    }
    if (previewCanvasRef.current) {
      previewCanvasRef.current.width = b.width;
      previewCanvasRef.current.height = b.height;
    }
    if (checkerRef.current) {
      checkerRef.current.style.width = `${b.width}px`;
      checkerRef.current.style.height = `${b.height}px`;
    }
  }, []);

  useEffect(() => {
    renderComposite();
  }, [grayscaleOn, renderComposite]);

  useEffect(() => {
    let cancelled = false;
    async function boot() {
      const pr = await (await fetch('/api/presets')).json();
      if (cancelled) return;
      const loadedPresets: BrushSettings[] = pr.presets || [];
      setPresets(loadedPresets);
      const initialSlots = loadedPresets.slice(0, 6).map((p) => ({ ...p }));
      setSlots(initialSlots);
      if (initialSlots[0]) {
        setBrushSettings({ ...initialSlots[0] });
        brushRef.current = { ...initialSlots[0] };
      }

      const sockRes = await (
        await fetch('/api/open-socket', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ids: [boardId], version: '2.17.0' }),
        })
      ).json();
      if (cancelled) return;

      const route = sockRes.data[0];
      const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${proto}//${location.host}${route.path}`);
      wsRef.current = ws;

      ws.onopen = () => {
        ws.send(JSON.stringify({ op: 'openDrawings', drawing_id: boardId, user_name: null }));
      };

      ws.onmessage = async (ev) => {
        const msg = JSON.parse(ev.data);
        switch (msg.op) {
          case 'init': {
            myUserIdRef.current = msg.user.user_id;
            setMyUserId(msg.user.user_id);
            const initLvl = msg.user.level || 1;
            const initLines = msg.user.lines_drawn || 0;
            const initXp = msg.user.xp || 0;
            progressRef.current = { xp: initXp, level: initLvl, lines: initLines };
            setLevel(initLvl);
            setLinesDrawn(initLines);
            break;
          }
          case 'drawingLoaded': {
            const loadedBoard: BoardMeta = msg.board;
            boardRef.current = loadedBoard;
            setBoard(loadedBoard);
            setTitleDraft(loadedBoard.title);
            syncBoardDimensions(loadedBoard);
            setUsers(msg.users || []);
            await loadLayerImages(loadedBoard, msg.layer_pngs || []);
            if (!activeLayerIdRef.current && loadedBoard.layers.length) {
              const lastId = loadedBoard.layers[loadedBoard.layers.length - 1].id;
              activeLayerIdRef.current = lastId;
              setActiveLayerId(lastId);
            }
            fitView();
            renderComposite();
            setChatMsgs(msg.chat_history || []);
            break;
          }
          case 'addUser':
            setUsers((prev) => [...prev.filter((u) => u.user_id !== msg.user.user_id), msg.user]);
            break;
          case 'removeUser':
            setUsers((prev) => prev.filter((u) => u.user_id !== msg.user_id));
            break;
          case 'cursor':
            setUsers((prev) =>
              prev.map((u) =>
                u.user_id === msg.user_id
                  ? { ...u, cursor_x: msg.x, cursor_y: msg.y, active_tool: msg.tool }
                  : u
              )
            );
            break;
          case 'beginTool': {
            const b = boardRef.current;
            const c = layerCanvasesRef.current.get(msg.layer_id);
            const lctx = c?.getContext('2d');
            if (!b || !c || !lctx) break;
            const snap = lctx.getImageData(0, 0, b.width, b.height);
            const base = new ImageData(new Uint8ClampedArray(snap.data), b.width, b.height);
            const targetLayer = b.layers.find((l) => l.id === msg.layer_id);
            const session = createCanvasStrokeSession(
              msg.stroke_id,
              msg.tool,
              msg.layer_id,
              msg.color,
              msg.secondary_color || [255, 255, 255, 255],
              msg.brush,
              msg.point,
              lctx,
              b.width,
              b.height,
              Boolean(targetLayer?.opacity_locked)
            );
            remoteStrokesRef.current.set(msg.stroke_id, {
              ...session,
              layer_id: msg.layer_id,
              base,
            });
            renderComposite();
            break;
          }
          case 'nextToolArray': {
            const rs = remoteStrokesRef.current.get(msg.stroke_id);
            if (!rs) break;
            advanceCanvasStrokeSession(rs, msg.points || []);
            renderComposite();
            break;
          }
          case 'endTool':
            remoteStrokesRef.current.delete(msg.stroke_id);
            if (boardRef.current) {
              boardRef.current = { ...boardRef.current, revision: msg.revision };
              setBoard(boardRef.current);
            }
            break;
          case 'cancelTool': {
            const rs = remoteStrokesRef.current.get(msg.stroke_id);
            const c = rs && layerCanvasesRef.current.get(rs.layer_id);
            const b = boardRef.current;
            if (rs && c && b) {
              const lctx = c.getContext('2d');
              if (lctx) {
                lctx.putImageData(rs.base, 0, 0);
              }
              renderComposite();
            }
            remoteStrokesRef.current.delete(msg.stroke_id);
            break;
          }
          case 'boardSync': {
            const nextBoard: BoardMeta = msg.board;
            const prevBoard = boardRef.current;
            boardRef.current = nextBoard;
            setBoard(nextBoard);
            setTitleDraft(nextBoard.title);
            if (
              !prevBoard ||
              prevBoard.width !== nextBoard.width ||
              prevBoard.height !== nextBoard.height
            ) {
              syncBoardDimensions(nextBoard);
            }
            ensureLayerCanvases(nextBoard);
            await loadLayerImages(nextBoard, msg.layer_pngs || []);
            if (msg.focus_layer_id && msg.focus_user_id === myUserIdRef.current) {
              activeLayerIdRef.current = msg.focus_layer_id;
              setActiveLayerId(msg.focus_layer_id);
            } else if (
              !nextBoard.layers.some((l) => l.id === activeLayerIdRef.current) &&
              nextBoard.layers.length
            ) {
              const lastId = nextBoard.layers[nextBoard.layers.length - 1].id;
              activeLayerIdRef.current = lastId;
              setActiveLayerId(lastId);
            }
            renderComposite();
            break;
          }
          case 'chat':
            setChatMsgs((prev) => [...prev, msg.entry]);
            setChatOpen((open) => {
              if (!open) setChatUnread(true);
              return open;
            });
            break;
          case 'toast':
          case 'error':
            toast(msg.message, { style: getThemeToastStyle(deviceThemeRef.current) });
            if (msg.code === 'DELETED') {
              onNavigate('/');
            }
            break;
        }
      };

      ws.onclose = () => {
        if (!cancelled) {
          toast('Disconnected — reload to reconnect', {
            style: getThemeToastStyle(deviceThemeRef.current),
          });
        }
      };
    }
    boot();

    return () => {
      cancelled = true;
      if (flushTimerRef.current) clearInterval(flushTimerRef.current);
      wsRef.current?.close();
    };
  }, [
    accountUser?.id,
    boardId,
    ensureLayerCanvases,
    fitView,
    loadLayerImages,
    onNavigate,
    renderComposite,
    syncBoardDimensions,
  ]);

  const updateCurrentToolSetting = useCallback(
    (key: keyof BrushSettings, value: number) => {
      if (activeToolRef.current === 'Eraser') {
        setEraserSettings((prev) => {
          const next = { ...prev, [key]: value };
          eraserRef.current = next;
          return next;
        });
      } else {
        setBrushSettings((prev) => {
          if (!prev) return prev;
          const next = { ...prev, [key]: value };
          brushRef.current = next;
          setSlots((sPrev) => sPrev.map((s, idx) => (idx === activeSlot ? { ...next } : s)));
          return next;
        });
      }
    },
    [activeSlot]
  );

  const importPictureBlob = useCallback(
    async (blob: Blob, label = 'Imported Image') => {
      const b = boardRef.current;
      if (!b) return;
      if (b.locked) {
        toast('Board is locked — drawing and editing are disabled', {
          style: getThemeToastStyle(deviceThemeRef.current),
        });
        return;
      }

      try {
        const imgUrl = URL.createObjectURL(blob);
        const img = await new Promise<HTMLImageElement>((resolve, reject) => {
          const el = new Image();
          el.onload = () => resolve(el);
          el.onerror = () => reject(new Error('Failed to load image'));
          el.src = imgUrl;
        }).finally(() => URL.revokeObjectURL(imgUrl));

        const srcW = img.naturalWidth || img.width || 1;
        const srcH = img.naturalHeight || img.height || 1;
        const scale = Math.min(1, b.width / srcW, b.height / srcH);
        const tw = Math.max(1, Math.round(srcW * scale));
        const th = Math.max(1, Math.round(srcH * scale));
        const x = Math.round((b.width - tw) * 0.5);
        const y = Math.round((b.height - th) * 0.5);

        const offCanvas = document.createElement('canvas');
        offCanvas.width = tw;
        offCanvas.height = th;
        const octx = offCanvas.getContext('2d');
        if (!octx) return;
        octx.drawImage(img, 0, 0, tw, th);
        const pngBase64 = offCanvas.toDataURL('image/png').replace(/^data:image\/png;base64,/, '');

        // Reuse active layer only if it is writable and empty; otherwise create a dedicated image layer
        // so Move tool and Layer Opacity operate cleanly on the imported picture.
        let createLayer = true;
        const curId = activeLayerIdRef.current;
        const curMeta = b.layers.find((l) => l.id === curId);
        const curCanvas = curId ? layerCanvasesRef.current.get(curId) : null;
        if (
          curMeta &&
          !curMeta.locked &&
          canEditBoardLayer(curMeta, b, myUserIdRef.current, accountUserRef.current) &&
          curCanvas
        ) {
          const ctx = curCanvas.getContext('2d');
          const d = ctx?.getImageData(0, 0, curCanvas.width, curCanvas.height).data;
          if (d) {
            let empty = true;
            for (let i = 3; i < d.length; i += 4) {
              if (d[i] !== 0) {
                empty = false;
                break;
              }
            }
            if (empty) createLayer = false;
          }
        }

        sendOp({
          op: 'importImage',
          drawing_id: boardId,
          layer_id: curId,
          x,
          y,
          width: tw,
          height: th,
          png_base64: pngBase64,
          create_layer: createLayer,
          layer_name: label,
        });
        toast(`Imported ${label} onto layer`, {
          style: getThemeToastStyle(deviceThemeRef.current),
        });
      } catch {
        toast('Could not import image', { style: getThemeToastStyle(deviceThemeRef.current) });
      }
    },
    [boardId, sendOp]
  );

  // Global clipboard image paste (Ctrl+V)
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }
      const items = e.clipboardData?.items;
      if (!items) return;
      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        if (item.type && item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) {
            e.preventDefault();
            void importPictureBlob(file, 'Pasted Image');
            return;
          }
        }
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [importPictureBlob]);

  useEffect(() => {
    if (!accountMenuOpen) return;
    const onDown = (e: MouseEvent) => {
      if (accountMenuRef.current && !accountMenuRef.current.contains(e.target as Node)) {
        setAccountMenuOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setAccountMenuOpen(false);
    };
    window.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('mousedown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [accountMenuOpen]);

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setFiltersOpen(false);
        setAccessOpen(false);
        setShortcutsOpen(false);
        setExportOpen(false);
      }
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'SELECT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        if (!spaceDownRef.current) {
          spaceDownRef.current = true;
          setSpaceDown(true);
          if (brushCursorRef.current) brushCursorRef.current.style.display = 'none';
        }
        return;
      }
      if (e.key === 'Tab') {
        e.preventDefault();
        setSidebarOpen((v) => !v);
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        sendOp({ op: e.shiftKey ? 'redo' : 'undo', drawing_id: boardId });
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        sendOp({ op: 'redo', drawing_id: boardId });
      } else if (e.key === '[') {
        const cur = getActiveToolSettings();
        if (cur) {
          updateCurrentToolSetting(
            'size',
            Math.max(1, Math.round(cur.size - (cur.size > 20 ? 5 : 2)))
          );
        }
      } else if (e.key === ']') {
        const cur = getActiveToolSettings();
        if (cur) {
          updateCurrentToolSetting(
            'size',
            Math.min(200, Math.round(cur.size + (cur.size >= 20 ? 5 : 2)))
          );
        }
      } else if (e.key === '?') setShortcutsOpen(true);
      else if (e.key.toLowerCase() === 'v') setActiveTool('Move');
      else if (e.key.toLowerCase() === 'm') setActiveTool('Selection');
      else if (e.key.toLowerCase() === 'l') setActiveTool('LassoSelection');
      else if (e.key.toLowerCase() === 'b') setActiveTool('Brush');
      else if (e.key.toLowerCase() === 'p') setActiveTool('Pencil');
      else if (e.key.toLowerCase() === 'e') setActiveTool('Eraser');
      else if (e.key.toLowerCase() === 's') setActiveTool('Blend');
      else if (e.key.toLowerCase() === 'i') setActiveTool('Eyedropper');
      else if (e.key.toLowerCase() === 'g') setActiveTool('Paintbucket');
      else if (e.key.toLowerCase() === 'r') setActiveTool('Rect');
      else if (e.key.toLowerCase() === 'o') setActiveTool('Ellipse');
      else if (e.key.toLowerCase() === 'u') setActiveTool('Shape');
      else if (e.key.toLowerCase() === 'h') setActiveTool('Hand');
      else if (e.key.toLowerCase() === 'z') setActiveTool('Zoom');
      else if (e.key.toLowerCase() === 'x') {
        const p = primaryColorRef.current;
        const s = secondaryColorRef.current;
        setPrimaryColor(s);
        setSecondaryColor(p);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        spaceDownRef.current = false;
        setSpaceDown(false);
      }
    };

    const onBlur = () => {
      if (spaceDownRef.current) {
        spaceDownRef.current = false;
        setSpaceDown(false);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [boardId, sendOp, updateCurrentToolSetting]);

  // Pointer & Wheel Handlers on Stage
  const toBoardPoint = (e: React.PointerEvent<HTMLDivElement>): StrokePoint => {
    const r = stageRef.current!.getBoundingClientRect();
    const v = viewRef.current;
    return {
      x: (e.clientX - r.left - v.x) / v.scale,
      y: (e.clientY - r.top - v.y) / v.scale,
      pressure: e.pressure && e.pressure > 0 ? e.pressure : 1.0,
      tilt_x: e.tiltX || 0,
      tilt_y: e.tiltY || 0,
      dt_ms: 0,
    };
  };

  const updateBrushCursor = (e: React.PointerEvent<HTMLDivElement>) => {
    const bc = brushCursorRef.current;
    const stage = stageRef.current;
    const settings = getActiveToolSettings();
    const showTools = ['Brush', 'Pencil', 'Eraser', 'Blend'];
    if (
      !bc ||
      !stage ||
      !boardRef.current ||
      !settings ||
      spaceDownRef.current ||
      !showTools.includes(activeToolRef.current)
    ) {
      if (bc) bc.style.display = 'none';
      return;
    }
    const r = stage.getBoundingClientRect();
    const size = Math.max(4, settings.size * viewRef.current.scale);
    const roundness = Math.max(0.08, Math.min(1, settings.roundness ?? 1));
    const isSquare =
      activeToolRef.current === 'Pencil' ||
      Boolean(settings.pixelation) ||
      settings.tip_shape === 'square';
    const angleDeg = ((settings.angle || 0) * 180) / Math.PI;
    bc.style.display = 'block';
    bc.style.width = `${size}px`;
    bc.style.height = `${Math.max(3, size * roundness)}px`;
    bc.style.borderRadius = isSquare ? '2px' : '9999px';
    bc.style.transform = `translate(-50%, -50%) rotate(${angleDeg}deg)`;
    bc.style.left = `${e.clientX - r.left}px`;
    bc.style.top = `${e.clientY - r.top}px`;
  };

  const flushPoints = () => {
    if (!activeStrokeIdRef.current || !pendingPointsRef.current.length) return;
    sendOp({
      op: 'nextToolArray',
      drawing_id: boardId,
      stroke_id: activeStrokeIdRef.current,
      points: pendingPointsRef.current,
    });
    pendingPointsRef.current = [];
  };

  const drawShapePreview = (endPt: StrokePoint, filled: boolean) => {
    const b = boardRef.current;
    const pc = previewCanvasRef.current;
    const start = shapeStartRef.current;
    const settings = getActiveToolSettings();
    if (!start || !b || !pc || !settings) return;
    const pctx = pc.getContext('2d');
    if (!pctx) return;

    pctx.clearRect(0, 0, b.width, b.height);
    pctx.save();
    const [r, g, bl] = primaryColorRef.current;
    pctx.strokeStyle = `rgba(${r},${g},${bl},0.9)`;
    pctx.fillStyle = `rgba(${r},${g},${bl},0.45)`;
    pctx.lineWidth = Math.max(1, settings.size);
    pctx.lineCap = 'round';
    pctx.lineJoin = 'round';

    const x = Math.min(start.x, endPt.x);
    const y = Math.min(start.y, endPt.y);
    const w = Math.abs(endPt.x - start.x);
    const h = Math.abs(endPt.y - start.y);

    if (activeToolRef.current === 'Rect') {
      if (filled) pctx.fillRect(x, y, w, h);
      else pctx.strokeRect(x, y, w, h);
    } else if (activeToolRef.current === 'Ellipse') {
      pctx.beginPath();
      pctx.ellipse(x + w * 0.5, y + h * 0.5, Math.max(0.5, w * 0.5), Math.max(0.5, h * 0.5), 0, 0, Math.PI * 2);
      if (filled) pctx.fill();
      else pctx.stroke();
    } else if (activeToolRef.current === 'Shape') {
      pctx.beginPath();
      pctx.moveTo(start.x, start.y);
      pctx.lineTo(endPt.x, endPt.y);
      pctx.stroke();
    }
    pctx.restore();
  };

  const handleStagePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const b = boardRef.current;
    const stage = stageRef.current;
    if (!b || !stage) return;
    stage.setPointerCapture(e.pointerId);

    // Middle click OR holding Space OR Hand tool => pan viewport!
    if (e.button === 1 || spaceDownRef.current || activeToolRef.current === 'Hand') {
      isPanningRef.current = true;
      panStartRef.current = {
        x: e.clientX,
        y: e.clientY,
        vx: viewRef.current.x,
        vy: viewRef.current.y,
      };
      return;
    }

    const pt = toBoardPoint(e);

    if (activeToolRef.current === 'Zoom') {
      setZoom(e.altKey ? viewRef.current.scale / 1.3 : viewRef.current.scale * 1.3);
      return;
    }

    if (activeToolRef.current === 'Eyedropper' || e.altKey) {
      const dc = displayCanvasRef.current;
      const ctx = dc?.getContext('2d');
      if (!ctx) return;
      const px = Math.max(0, Math.min(b.width - 1, Math.floor(pt.x)));
      const py = Math.max(0, Math.min(b.height - 1, Math.floor(pt.y)));
      const d = ctx.getImageData(px, py, 1, 1).data;
      setPrimaryColor([d[0], d[1], d[2], 255]);
      return;
    }

    const layerId = activeLayerIdRef.current;
    if (!layerId) return;

    if (b.locked) {
      toast('Board is locked — drawing and editing are disabled', {
        style: getThemeToastStyle(deviceThemeRef.current),
      });
      return;
    }

    const layer = b.layers.find((l) => l.id === layerId);
    if (layer && layer.locked) {
      toast('Layer is locked', { style: getThemeToastStyle(deviceThemeRef.current) });
      return;
    }
    if (
      layer &&
      hasLayerOwner(layer) &&
      !canEditBoardLayer(layer, b, myUserIdRef.current, accountUserRef.current)
    ) {
      toast('Owned by ' + (layer.owner_name || layer.owner_username || 'another artist'), {
        style: getThemeToastStyle(deviceThemeRef.current),
      });
      return;
    }

    if (activeToolRef.current === 'Move') {
      const lc = layerCanvasesRef.current.get(layerId);
      if (!lc) return;
      const snap = document.createElement('canvas');
      snap.width = b.width;
      snap.height = b.height;
      snap.getContext('2d')?.drawImage(lc, 0, 0);
      moveStateRef.current = { layerId, startPt: pt, dx: 0, dy: 0, snapshot: snap };
      return;
    }

    if (activeToolRef.current === 'Paintbucket') {
      sendOp({
        op: 'paintBucket',
        drawing_id: boardId,
        layer_id: layerId,
        x: Math.round(pt.x),
        y: Math.round(pt.y),
        color: primaryColorRef.current,
        tolerance: 24,
      });
      return;
    }

    if (
      activeToolRef.current === 'Rect' ||
      activeToolRef.current === 'Ellipse' ||
      activeToolRef.current === 'Shape'
    ) {
      shapeStartRef.current = pt;
      return;
    }

    const settings = getActiveToolSettings();
    if (!settings) return;

    const strokeId = 'st_' + Math.random().toString(36).slice(2, 10);
    isDrawingRef.current = true;
    activeStrokeIdRef.current = strokeId;
    pendingPointsRef.current = [];
    const lc = layerCanvasesRef.current.get(layerId);
    const lctx = lc?.getContext('2d');
    if (lctx) {
      localStrokeRef.current = createCanvasStrokeSession(
        strokeId,
        activeToolRef.current,
        layerId,
        primaryColorRef.current,
        secondaryColorRef.current,
        settings,
        pt,
        lctx,
        b.width,
        b.height,
        Boolean(layer?.opacity_locked)
      );
    }
    renderComposite();

    sendOp({
      op: 'beginTool',
      drawing_id: boardId,
      stroke_id: strokeId,
      tool: activeToolRef.current,
      layer_id: layerId,
      color: primaryColorRef.current,
      secondary_color: secondaryColorRef.current,
      brush: settings,
      point: pt,
    });
    flushTimerRef.current = window.setInterval(flushPoints, 32);
  };

  const handleStagePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    updateBrushCursor(e);
    const b = boardRef.current;
    if (!b) return;

    if (isPanningRef.current) {
      viewRef.current.x = panStartRef.current.vx + (e.clientX - panStartRef.current.x);
      viewRef.current.y = panStartRef.current.vy + (e.clientY - panStartRef.current.y);
      applyViewTransform();
      return;
    }

    const pt = toBoardPoint(e);
    sendOp({ op: 'cursor', drawing_id: boardId, x: pt.x, y: pt.y, tool: activeToolRef.current });

    if (moveStateRef.current) {
      const ms = moveStateRef.current;
      const dx = Math.round(pt.x - ms.startPt.x);
      const dy = Math.round(pt.y - ms.startPt.y);
      if (dx !== ms.dx || dy !== ms.dy) {
        ms.dx = dx;
        ms.dy = dy;
        const lc = layerCanvasesRef.current.get(ms.layerId);
        const lctx = lc?.getContext('2d');
        if (lctx) {
          lctx.clearRect(0, 0, b.width, b.height);
          lctx.drawImage(ms.snapshot, dx, dy);
          renderComposite();
        }
      }
      return;
    }

    if (shapeStartRef.current) {
      drawShapePreview(pt, e.shiftKey);
      return;
    }

    if (!isDrawingRef.current || !localStrokeRef.current || !activeLayerIdRef.current) return;
    advanceCanvasStrokeSession(localStrokeRef.current, [pt]);
    pendingPointsRef.current.push(pt);
    renderComposite();
  };

  const handleStagePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isPanningRef.current) {
      isPanningRef.current = false;
      return;
    }
    if (moveStateRef.current) {
      const ms = moveStateRef.current;
      if (ms.dx !== 0 || ms.dy !== 0) {
        sendOp({
          op: 'moveLayer',
          drawing_id: boardId,
          layer_id: ms.layerId,
          dx: ms.dx,
          dy: ms.dy,
        });
      }
      moveStateRef.current = null;
      return;
    }
    const b = boardRef.current;
    if (shapeStartRef.current && b && activeLayerIdRef.current) {
      const end = toBoardPoint(e);
      const pc = previewCanvasRef.current;
      pc?.getContext('2d')?.clearRect(0, 0, b.width, b.height);
      const settings = getActiveToolSettings();
      const shapeTool = activeToolRef.current;
      sendOp({
        op: 'shapeTool',
        drawing_id: boardId,
        tool: shapeTool,
        layer_id: activeLayerIdRef.current,
        color: primaryColorRef.current,
        x0: shapeStartRef.current.x,
        y0: shapeStartRef.current.y,
        x1: end.x,
        y1: end.y,
        stroke_width: settings?.size || 10,
        filled: e.shiftKey,
      });
      shapeStartRef.current = null;
      recordDrawnLine(shapeTool);
      return;
    }
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    localStrokeRef.current = null;
    if (flushTimerRef.current) {
      clearInterval(flushTimerRef.current);
      flushTimerRef.current = null;
    }
    flushPoints();
    sendOp({ op: 'endTool', drawing_id: boardId, stroke_id: activeStrokeIdRef.current });
    activeStrokeIdRef.current = null;
    recordDrawnLine(activeToolRef.current);
  };

  const handleStageWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    const stage = stageRef.current;
    if (!stage) return;
    const r = stage.getBoundingClientRect();
    const mx = e.clientX - r.left;
    const my = e.clientY - r.top;
    const factor = e.deltaY < 0 ? 1.12 : 0.89;
    const nextScale = Math.max(0.1, Math.min(8, viewRef.current.scale * factor));
    viewRef.current.x = mx - (mx - viewRef.current.x) * (nextScale / viewRef.current.scale);
    viewRef.current.y = my - (my - viewRef.current.y) * (nextScale / viewRef.current.scale);
    viewRef.current.scale = nextScale;
    applyViewTransform();
  };

  // Layer actions
  const activeLayer = board?.layers.find((l) => l.id === activeLayerId) || null;
  const isBoardOwner = Boolean(accountUser && board?.owner_account_id === accountUser.id);
  const canManageLock = Boolean(
    accountUser &&
      (isBoardOwner ||
        (!accountUser.mustChangeCredentials &&
          (accountUser.role === 'moderator' || accountUser.role === 'owner')))
  );

  const toggleBoardLock = async () => {
    if (!board) return;
    const res = await fetch(`/api/boards/${encodeURIComponent(boardId)}/lock`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ locked: !board.locked }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast(data.error || 'Could not update board lock', {
        style: getThemeToastStyle(deviceThemeRef.current),
      });
      return;
    }
    boardRef.current = data.board;
    setBoard(data.board);
    toast(data.board.locked ? 'Board locked (read-only)' : 'Board unlocked', {
      style: getThemeToastStyle(deviceThemeRef.current),
    });
  };

  const groupedPresets = useMemo(() => {
    const q = presetSearch.trim().toLowerCase();
    const cats: Record<string, BrushSettings[]> = {};
    presets
      .filter((p) => !q || p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q))
      .forEach((p) => {
        (cats[p.category] ||= []).push(p);
      });
    return cats;
  }, [presets, presetSearch]);

  const filteredLayers = useMemo(() => {
    if (!board) return [];
    const q = layerSearch.toLowerCase();
    return [...board.layers].reverse().filter((l) => !q || l.name.toLowerCase().includes(q));
  }, [board, layerSearch]);

  const openFilterModal = () => {
    const defs = FILTER_DEFS[filterType] || [];
    const nextVals: Record<string, number | boolean> = {};
    defs.forEach((d) => (nextVals[d.k] = d.val));
    setFilterValues(nextVals);
    setFiltersOpen(true);
  };

  const selectFilterType = (t: string) => {
    setFilterType(t);
    const nextVals: Record<string, number | boolean> = {};
    (FILTER_DEFS[t] || []).forEach((d) => (nextVals[d.k] = d.val));
    setFilterValues(nextVals);
  };

  const applySelectedFilter = () => {
    if (!activeLayerId) return;
    const filter: Record<string, unknown> = { type: filterType, ...filterValues };
    if (filterType === 'gradient_map') {
      filter.dark_rgba = [0, 0, 0, 255];
      filter.light_rgba = [255, 255, 255, 255];
    } else if (filterType === 'outline') {
      filter.color = [0, 0, 0, 255];
    }
    sendOp({ op: 'applyFilter', drawing_id: boardId, layer_id: activeLayerId, filter });
    setFiltersOpen(false);
  };

  const stageCursorClass =
    spaceDown || activeTool === 'Hand'
      ? 'cursor-grab active:cursor-grabbing'
      : activeTool === 'Move'
        ? 'cursor-move'
        : activeTool === 'Eyedropper'
          ? 'cursor-copy'
          : 'cursor-crosshair';

  const activeToolMeta = TOOLS.find((t) => t.id === activeTool) || TOOLS[4];
  const ActiveToolIcon = activeToolMeta.Icon;

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-[var(--bg)] text-xs text-[var(--text)] select-none">
      {/* Top Studio Bar */}
      <header className="flex h-[46px] shrink-0 items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--chrome)] px-2.5">
        <div className="flex shrink-0 items-center gap-1">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/');
            }}
            title="Glacier Home"
            aria-label="Back to Glacier Home"
            className="grid h-[30px] w-[30px] shrink-0 place-items-center rounded-lg text-white"
            style={{ background: 'linear-gradient(135deg, var(--ice), var(--accent))' }}
          >
            <Snowflake size={17} />
          </a>
          <div className="mx-1 h-5 w-px shrink-0 bg-[var(--border)]" />
          <button
            type="button"
            onClick={() => sendOp({ op: 'undo', drawing_id: boardId })}
            title="Undo (Ctrl+Z)"
            aria-label="Undo"
            className="inline-flex h-[30px] w-7 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--panel)] text-[var(--text)] transition-colors hover:bg-[var(--card-hover)]"
          >
            <Undo2 size={15} />
          </button>
          <button
            type="button"
            onClick={() => sendOp({ op: 'redo', drawing_id: boardId })}
            title="Redo (Ctrl+Shift+Z)"
            aria-label="Redo"
            className="inline-flex h-[30px] w-7 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--panel)] text-[var(--text)] transition-colors hover:bg-[var(--card-hover)]"
          >
            <Redo2 size={15} />
          </button>
          <div className="mx-1 h-5 w-px shrink-0 bg-[var(--border)]" />
          <button
            type="button"
            onClick={openFilterModal}
            title="Layer Filters"
            aria-label="Filters"
            className="inline-flex h-[30px] items-center gap-1.5 whitespace-nowrap rounded-md border border-[var(--border)] bg-[var(--panel)] px-2 text-xs font-medium text-[var(--text)] transition-colors hover:bg-[var(--card-hover)]"
          >
            <WandSparkles size={14} /> <span className="hidden lg:inline">Filters</span>
          </button>
          <input
            ref={imageInputRef}
            type="file"
            accept="image/*"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = '';
              if (file) {
                void importPictureBlob(file, file.name);
              }
            }}
            className="hidden"
            aria-label="Import picture onto layer"
          />
          <button
            type="button"
            onClick={() => imageInputRef.current?.click()}
            title="Import image onto layer (or Ctrl+V)"
            aria-label="Import Image"
            className="inline-flex h-[30px] items-center gap-1.5 whitespace-nowrap rounded-md border border-[var(--border)] bg-[var(--panel)] px-2 text-xs font-medium text-[var(--text)] transition-colors hover:bg-[var(--card-hover)]"
          >
            <ImagePlus size={14} /> <span className="hidden lg:inline">Import Image</span>
          </button>
          <div className="relative">
            <button
              type="button"
              id="btn-export-menu"
              title="Export board"
              onClick={() => setExportOpen((v) => !v)}
              className="inline-flex h-[30px] items-center gap-1 whitespace-nowrap rounded-md border border-[var(--border)] bg-[var(--panel)] px-2 text-xs font-medium text-[var(--text)] transition-colors hover:bg-[var(--card-hover)]"
            >
              <Download size={14} /> <span className="hidden xl:inline">Export</span> <ChevronDown size={12} />
            </button>
            {exportOpen && (
              <div className="absolute left-0 top-full z-50 mt-1.5 flex min-w-[170px] flex-col gap-1 rounded-xl border border-[var(--border-strong)] bg-[var(--panel)] p-1.5 shadow-2xl">
                <button
                  type="button"
                  onClick={() => {
                    setExportOpen(false);
                    window.open(`/api/boards/${encodeURIComponent(boardId)}/export.png`, '_blank');
                  }}
                  className="inline-flex h-7 w-full items-center justify-start gap-2 rounded-md px-2.5 text-xs font-medium text-[var(--text)] transition-colors hover:bg-[var(--card-hover)]"
                >
                  <ImageIcon size={14} /> Export as PNG
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setExportOpen(false);
                    window.open(`/api/boards/${encodeURIComponent(boardId)}/export.jpg`, '_blank');
                  }}
                  className="inline-flex h-7 w-full items-center justify-start gap-2 rounded-md px-2.5 text-xs font-medium text-[var(--text)] transition-colors hover:bg-[var(--card-hover)]"
                >
                  <ImageIcon size={14} /> Export as JPG
                </button>
                <a
                  href={`/api/boards/${encodeURIComponent(boardId)}/export.glacier`}
                  download
                  onClick={() => setExportOpen(false)}
                  className="inline-flex h-7 w-full items-center justify-start gap-2 rounded-md px-2.5 text-xs font-medium text-[var(--text)] no-underline transition-colors hover:bg-[var(--card-hover)]"
                >
                  <FileArchive size={14} /> Export as .glacier
                </a>
              </div>
            )}
          </div>
        </div>

        {/* Center Title */}
        <div className="flex min-w-[110px] flex-1 max-w-[230px] items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--panel)] px-2 py-0.5">
          {board?.is_private && <Lock size={13} className="shrink-0 text-[var(--amber)]" />}
          {board?.locked && (
            <span className="inline-flex shrink-0 items-center gap-1 rounded bg-red-500/20 px-1.5 py-0.5 text-[10px] font-bold text-[var(--danger)]">
              <Lock size={10} /> Locked
            </span>
          )}
          <input
            id="board-title"
            value={titleDraft}
            readOnly={Boolean(board?.locked)}
            onChange={(e) => setTitleDraft(e.target.value)}
            onBlur={() => sendOp({ op: 'updateTitle', drawing_id: boardId, title: titleDraft })}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                sendOp({ op: 'updateTitle', drawing_id: boardId, title: titleDraft });
                (e.target as HTMLInputElement).blur();
              }
            }}
            aria-label="Board title"
            className="min-w-[70px] w-full truncate rounded border border-transparent bg-transparent px-1.5 py-0.5 text-center text-xs font-semibold text-[var(--text)] select-text focus:border-[var(--border-strong)] focus:bg-[var(--bg)] focus:outline-none"
          />
          <span className="hidden shrink-0 whitespace-nowrap border-l border-[var(--border)] pl-2 font-mono text-[10px] text-[var(--muted)] xl:inline">
            {board ? `${board.width} × ${board.height}` : '—'}
          </span>
        </div>

        {/* Right Controls */}
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => setZoom(viewRef.current.scale / 1.2)}
            title="Zoom out"
            aria-label="Zoom out"
            className="inline-flex h-[30px] w-7 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--panel)] text-[var(--text)] transition-colors hover:bg-[var(--card-hover)]"
          >
            <ZoomOut size={15} />
          </button>
          <button
            type="button"
            id="zoom-readout"
            onClick={() => setZoom(1)}
            title="Reset to 100%"
            className="inline-flex h-7 min-w-[48px] items-center justify-center whitespace-nowrap rounded-md border border-[var(--border)] bg-[var(--panel)] px-2 font-mono text-[11px] tabular-nums text-[var(--text)] transition-colors hover:bg-[var(--card-hover)]"
          >
            {zoomPct}%
          </button>
          <button
            type="button"
            onClick={() => setZoom(viewRef.current.scale * 1.2)}
            title="Zoom in"
            aria-label="Zoom in"
            className="inline-flex h-[30px] w-7 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--panel)] text-[var(--text)] transition-colors hover:bg-[var(--card-hover)]"
          >
            <ZoomIn size={15} />
          </button>
          <button
            type="button"
            onClick={fitView}
            title="Fit canvas to screen"
            aria-label="Fit view"
            className="inline-flex h-[30px] w-7 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--panel)] text-[var(--text)] transition-colors hover:bg-[var(--card-hover)]"
          >
            <Maximize2 size={14} />
          </button>
          <button
            type="button"
            aria-pressed={grayscaleOn}
            onClick={() => setGrayscaleOn((v) => !v)}
            title="Grayscale value check"
            aria-label="Grayscale preview"
            className={`inline-flex h-[30px] w-7 items-center justify-center rounded-md border transition-colors ${
              grayscaleOn
                ? 'border-[var(--ice)] bg-[var(--accent-soft)] text-[var(--ice)]'
                : 'border-[var(--border)] bg-[var(--panel)] text-[var(--text)] hover:bg-[var(--card-hover)]'
            }`}
          >
            <Contrast size={15} />
          </button>
          <div className="mx-1 h-5 w-px shrink-0 bg-[var(--border)]" />
          <span
            id="user-count"
            title="Live collaborators"
            className="inline-flex h-7 items-center gap-1 whitespace-nowrap rounded-full border border-[var(--border)] bg-[var(--panel)] px-2.5 text-[11px] font-medium"
          >
            <Users size={13} /> {users.length || 1}
          </span>
          {!accountUser ? (
            <>
              <button
                type="button"
                onClick={onOpenAuth}
                className="inline-flex h-[30px] items-center whitespace-nowrap rounded-md border border-[var(--border)] bg-[var(--panel)] px-2.5 text-xs font-medium text-[var(--text)] transition-colors hover:bg-[var(--card-hover)]"
              >
                Sign in
              </button>
              <button
                type="button"
                onClick={onOpenSettings}
                title="Settings & Device Theme"
                aria-label="Settings"
                className="inline-flex h-[30px] w-7 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--panel)] text-[var(--text)] transition-colors hover:bg-[var(--card-hover)]"
              >
                <Settings size={15} />
              </button>
            </>
          ) : (
            <div ref={accountMenuRef} className="relative">
              <button
                type="button"
                aria-haspopup="menu"
                aria-expanded={accountMenuOpen}
                onClick={() => setAccountMenuOpen((v) => !v)}
                className="inline-flex h-[30px] items-center gap-1.5 whitespace-nowrap rounded-md border border-[var(--border)] bg-[var(--panel)] px-2.5 text-xs font-medium text-[var(--text)] transition-colors hover:bg-[var(--card-hover)]"
              >
                <User size={13} />
                <span className="max-w-[110px] truncate">
                  {accountUser.displayName || accountUser.username}
                </span>
                <ChevronDown size={12} />
              </button>
              {accountMenuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 top-full z-50 mt-1.5 flex min-w-[180px] flex-col gap-1 rounded-xl border border-[var(--border-strong)] bg-[var(--panel)] p-1.5 shadow-2xl"
                >
                  <div className="border-b border-[var(--border)] px-2.5 py-1.5 font-mono text-[11px] text-[var(--muted)]">
                    @{accountUser.username}
                  </div>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setAccountMenuOpen(false);
                      onOpenSettings();
                    }}
                    className="inline-flex h-8 w-full items-center gap-2 rounded-lg px-2.5 text-left text-xs font-medium text-[var(--text)] transition-colors hover:bg-[var(--card-hover)]"
                  >
                    <Settings size={14} /> Settings
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setAccountMenuOpen(false);
                      onLogout();
                    }}
                    className="inline-flex h-8 w-full items-center gap-2 rounded-lg px-2.5 text-left text-xs font-medium text-[var(--danger)] transition-colors hover:bg-[var(--card-hover)]"
                  >
                    <LogOut size={14} /> Sign out
                  </button>
                </div>
              )}
            </div>
          )}
          {canManageLock && (
            <button
              type="button"
              onClick={toggleBoardLock}
              title={board?.locked ? 'Unlock board so artists can draw again' : 'Lock board (read-only)'}
              aria-label={board?.locked ? 'Unlock board' : 'Lock board'}
              className={`inline-flex h-[30px] items-center gap-1 whitespace-nowrap rounded-md border px-2 text-xs font-medium transition-colors ${
                board?.locked
                  ? 'border-[var(--danger)] bg-red-500/15 text-[var(--danger)]'
                  : 'border-[var(--border)] bg-[var(--panel)] text-[var(--text)] hover:bg-[var(--card-hover)]'
              }`}
            >
              {board?.locked ? <Unlock size={13} /> : <Lock size={13} />}
              <span className="hidden lg:inline">{board?.locked ? 'Unlock' : 'Lock'}</span>
            </button>
          )}
          {isBoardOwner && (
            <button
              type="button"
              onClick={() => {
                setAccessErr('');
                setAccessOpen(true);
              }}
              title="Board Privacy & Access"
              aria-label="Access"
              className="inline-flex h-[30px] items-center gap-1 whitespace-nowrap rounded-md border border-[var(--border)] bg-[var(--panel)] px-2 text-xs font-medium text-[var(--text)] transition-colors hover:bg-[var(--card-hover)]"
            >
              <Lock size={13} /> <span className="hidden xl:inline">Access</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setShortcutsOpen(true)}
            title="Keyboard shortcuts (?)"
            aria-label="Keyboard shortcuts"
            className="inline-flex h-[30px] w-7 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--panel)] text-[var(--text)] transition-colors hover:bg-[var(--card-hover)]"
          >
            <Keyboard size={15} />
          </button>
          <button
            type="button"
            aria-pressed={sidebarOpen}
            onClick={() => setSidebarOpen((v) => !v)}
            title="Toggle inspector (Tab)"
            aria-label="Toggle inspector"
            className={`inline-flex h-[30px] w-7 items-center justify-center rounded-md border transition-colors ${
              sidebarOpen
                ? 'border-[var(--ice)] bg-[var(--accent-soft)] text-[var(--ice)]'
                : 'border-[var(--border)] bg-[var(--panel)] text-[var(--text)] hover:bg-[var(--card-hover)]'
            }`}
          >
            <PanelRight size={15} />
          </button>
          <button
            type="button"
            onClick={() => {
              navigator.clipboard?.writeText(location.href);
              toast('Board link copied', { style: getThemeToastStyle(deviceTheme) });
            }}
            className="inline-flex h-[30px] items-center gap-1.5 whitespace-nowrap rounded-md bg-[var(--accent)] px-2.5 text-xs font-semibold text-white transition-colors hover:bg-[var(--accent-hover)]"
          >
            <Share2 size={14} /> Share
          </button>
        </div>
      </header>

      {/* Main Workspace */}
      <div className="relative flex h-[calc(100vh-46px)] w-screen">
        {/* Left Tool Rail */}
        <aside
          id="tool-rail"
          aria-label="Drawing tools"
          className="flex w-[50px] shrink-0 flex-col items-center gap-1 overflow-y-auto border-r border-[var(--border)] bg-[var(--chrome)] py-2"
        >
          {TOOLS.map((t) => {
            const Icon = t.Icon;
            const active = activeTool === t.id;
            return (
              <React.Fragment key={t.id}>
                <button
                  type="button"
                  data-tool={t.id}
                  title={t.label}
                  aria-label={t.label}
                  aria-pressed={active}
                  onClick={() => setActiveTool(t.id)}
                  className={`relative grid h-[34px] w-[36px] shrink-0 place-items-center rounded-lg border transition-colors ${
                    active
                      ? 'border-[var(--ice)]/60 bg-[var(--accent-soft)] text-[var(--text)]'
                      : 'border-transparent text-[var(--muted)] hover:bg-[var(--card)] hover:text-[var(--text)]'
                  }`}
                >
                  {active && (
                    <span className="absolute -left-1.5 bottom-1.5 top-1.5 w-[3px] rounded-r bg-[var(--ice)]" />
                  )}
                  <Icon size={16} />
                </button>
                {t.sepAfter && <div className="my-1 h-px w-6 bg-[var(--border)]" />}
              </React.Fragment>
            );
          })}
        </aside>

        {/* Viewport */}
        <main className="studio-dots relative flex flex-1 flex-col overflow-hidden">
          <div
            id="canvas-stage"
            ref={stageRef}
            onPointerDown={handleStagePointerDown}
            onPointerMove={handleStagePointerMove}
            onPointerUp={handleStagePointerUp}
            onPointerCancel={handleStagePointerUp}
            onPointerLeave={() => {
              if (brushCursorRef.current) brushCursorRef.current.style.display = 'none';
            }}
            onWheel={handleStageWheel}
            className={`relative flex-1 overflow-hidden touch-none ${stageCursorClass}`}
          >
            <div
              id="canvas-checker"
              ref={checkerRef}
              className="canvas-board-checker pointer-events-none absolute left-0 top-0 origin-top-left shadow-2xl"
            />
            <canvas
              id="display-canvas"
              ref={displayCanvasRef}
              className="absolute left-0 top-0 origin-top-left"
            />
            <canvas
              id="preview-canvas"
              ref={previewCanvasRef}
              className="pointer-events-none absolute left-0 top-0 origin-top-left"
            />
            <div
              id="brush-cursor"
              ref={brushCursorRef}
              className="pointer-events-none absolute z-10 hidden border border-white/90 shadow-[0_0_0_1px_rgba(0,0,0,0.65)]"
            />
            <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
              {users
                .filter((u) => !myUserId || u.user_id !== myUserId)
                .map((u) => {
                  const sx = viewRef.current.x + u.cursor_x * viewRef.current.scale;
                  const sy = viewRef.current.y + u.cursor_y * viewRef.current.scale;
                  return (
                    <div
                      key={u.user_id}
                      className="pointer-events-none absolute flex items-center gap-1.5"
                      style={{ left: sx, top: sy, transform: 'translate(-2px, -2px)' }}
                    >
                      <div
                        className="h-2.5 w-2.5 rounded-full border-2 border-white shadow"
                        style={{ background: u.color }}
                      />
                      <div
                        className="whitespace-nowrap rounded-full px-2 py-0.5 text-[10px] font-semibold text-white shadow"
                        style={{ background: u.color }}
                      >
                        {u.name}
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>

          {/* Chat Drawer */}
          {chatOpen && (
            <div className="absolute bottom-14 left-3 z-20 flex max-h-[260px] w-[280px] flex-col overflow-hidden rounded-xl border border-[var(--border-strong)] bg-[var(--panel)]/95 shadow-2xl backdrop-blur">
              <div className="flex items-center justify-between border-b border-[var(--border)] px-3 py-2 font-semibold">
                <span>Studio Chat</span>
                <button
                  type="button"
                  onClick={() => setChatOpen(false)}
                  aria-label="Close chat"
                  className="rounded p-1 text-[var(--muted)] hover:bg-[var(--card)] hover:text-[var(--text)]"
                >
                  <X size={13} />
                </button>
              </div>
              <div className="flex max-h-[175px] flex-1 flex-col gap-1.5 overflow-y-auto p-2.5 select-text">
                {chatMsgs.map((entry, idx) => (
                  <div key={idx} className="break-words text-xs leading-snug">
                    <strong style={{ color: entry.color }}>{entry.user_name}: </strong>
                    <span>{entry.text}</span>
                  </div>
                ))}
              </div>
              <div className="flex border-t border-[var(--border)] bg-[var(--bg)]">
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && chatInput.trim()) {
                      sendOp({ op: 'chat', drawing_id: boardId, text: chatInput });
                      setChatInput('');
                    }
                  }}
                  placeholder="Message collaborators..."
                  className="flex-1 bg-transparent px-2.5 py-2 text-xs text-[var(--text)] outline-none select-text"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!chatInput.trim()) return;
                    sendOp({ op: 'chat', drawing_id: boardId, text: chatInput });
                    setChatInput('');
                  }}
                  aria-label="Send message"
                  className="px-2.5 text-[var(--muted)] hover:text-[var(--text)]"
                >
                  <Send size={14} />
                </button>
              </div>
            </div>
          )}

          {/* Bottom-Right / Bottom-Left HUD (level-up toasts appear bottom-left!) */}
          <div className="absolute bottom-3 left-3 z-15 flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setChatOpen((v) => !v);
                setChatUnread(false);
              }}
              className="inline-flex h-[30px] items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--panel)]/90 px-3 text-[11px] font-medium text-[var(--text)] backdrop-blur transition-colors hover:bg-[var(--card-hover)]"
            >
              <MessageSquare size={13} />
              <span>Chat</span>
              {chatUnread && <span className="h-1.5 w-1.5 rounded-full bg-[var(--ice)]" />}
            </button>
            <span
              id="tool-readout"
              className="inline-flex h-[30px] items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--panel)]/90 px-3 text-[11px] font-medium text-[var(--text)] backdrop-blur"
            >
              <ActiveToolIcon size={13} />
              <span>{activeToolMeta.label}</span>
            </span>
            <span
              id="xp-readout"
              className="inline-flex h-[30px] items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--panel)]/90 px-3 font-mono text-[11px] font-medium tabular-nums text-[var(--text)] backdrop-blur"
            >
              Lvl {level} · {linesDrawn} {linesDrawn === 1 ? 'line' : 'lines'}
            </span>
          </div>
        </main>

        {/* Right Inspector */}
        {sidebarOpen && (
          <aside
            id="studio-sidebar"
            aria-label="Color, brush, and layer inspector"
            className="flex w-[296px] shrink-0 flex-col overflow-hidden border-l border-[var(--border)] bg-[var(--chrome)]"
          >
            {/* Color Wheel */}
            <div className="border-b border-[var(--border)] p-3">
              <ColorWheel
                primaryColor={primaryColor}
                secondaryColor={secondaryColor}
                onChangePrimary={setPrimaryColor}
                onSwapColors={() => {
                  setPrimaryColor(secondaryColor);
                  setSecondaryColor(primaryColor);
                }}
              />
            </div>

            {/* Brush / Presets Tabs */}
            <div className="grid grid-cols-2 gap-1.5 border-b border-[var(--border)] bg-[var(--panel)] px-3 py-1.5">
              <button
                type="button"
                onClick={() => setInspectorTab('brush')}
                className={`inline-flex h-7 w-full items-center justify-center gap-1.5 rounded-md border px-2 text-xs font-semibold transition-colors ${
                  inspectorTab === 'brush'
                    ? 'border-[var(--ice)] bg-[var(--accent-soft)] text-[var(--ice)]'
                    : 'border-[var(--border)] bg-[var(--card)] text-[var(--muted)] hover:text-[var(--text)]'
                }`}
              >
                <SlidersHorizontal size={13} />
                {activeTool === 'Eraser' ? 'Eraser' : 'Brush'}
              </button>
              <button
                type="button"
                onClick={() => setInspectorTab('presets')}
                className={`inline-flex h-7 w-full items-center justify-center gap-1.5 rounded-md border px-2 text-xs font-semibold transition-colors ${
                  inspectorTab === 'presets'
                    ? 'border-[var(--ice)] bg-[var(--accent-soft)] text-[var(--ice)]'
                    : 'border-[var(--border)] bg-[var(--card)] text-[var(--muted)] hover:text-[var(--text)]'
                }`}
              >
                <Sparkles size={13} /> Presets
              </button>
            </div>

            {inspectorTab === 'brush' && currentToolSettings && (
              <div className="border-b border-[var(--border)] px-3 py-2.5">
                {activeTool === 'Eraser' ? (
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-[11px] font-medium text-[var(--muted)]">
                      Eraser Engine (Independent)
                    </span>
                    <span className="rounded bg-[var(--accent-soft)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--ice)]">
                      Eraser
                    </span>
                  </div>
                ) : (
                  <>
                    <div className="mb-2 flex items-center justify-between">
                      <span className="text-[11px] text-[var(--muted)]">Slots</span>
                      <span className="text-[11px] font-semibold text-[var(--ice)]">
                        {currentToolSettings.name}
                      </span>
                    </div>
                    <div className="mb-2.5 grid grid-cols-6 gap-1">
                      {slots.map((s, i) => (
                        <button
                          key={i}
                          type="button"
                          title={s.name}
                          onClick={() => {
                            setActiveSlot(i);
                            setBrushSettings({ ...s });
                          }}
                          className={`inline-flex h-[26px] w-full items-center justify-center rounded-md border text-[11px] font-semibold transition-colors ${
                            i === activeSlot
                              ? 'border-[var(--ice)] bg-[var(--accent)] text-white'
                              : 'border-[var(--border)] bg-[var(--panel)] text-[var(--muted)] hover:bg-[var(--card-hover)] hover:text-[var(--text)]'
                          }`}
                        >
                          {i + 1}
                        </button>
                      ))}
                    </div>
                  </>
                )}

                <div className="space-y-1.5">
                  {[
                    {
                      id: 'sl-size',
                      label: 'Size',
                      min: 1,
                      max: 200,
                      val: Math.round(currentToolSettings.size),
                      onChange: (v: number) => updateCurrentToolSetting('size', v),
                    },
                    {
                      id: 'sl-minsize',
                      label: 'Min size',
                      min: 0,
                      max: 100,
                      val: Math.round(currentToolSettings.min_size * 100),
                      onChange: (v: number) => updateCurrentToolSetting('min_size', v / 100),
                    },
                    {
                      id: 'sl-flow',
                      label: 'Flow',
                      min: 1,
                      max: 100,
                      val: Math.round(currentToolSettings.flow * 100),
                      onChange: (v: number) => updateCurrentToolSetting('flow', v / 100),
                    },
                    {
                      id: 'sl-opacity',
                      label: 'Opacity',
                      min: 1,
                      max: 100,
                      val: Math.round(currentToolSettings.opacity * 100),
                      onChange: (v: number) => updateCurrentToolSetting('opacity', v / 100),
                    },
                    {
                      id: 'sl-stab',
                      label: 'Stabilizer',
                      min: 0,
                      max: 95,
                      val: Math.round(currentToolSettings.stabilize * 100),
                      onChange: (v: number) => updateCurrentToolSetting('stabilize', v / 100),
                    },
                    {
                      id: 'sl-hard',
                      label: 'Hardness',
                      min: 0,
                      max: 100,
                      val: Math.round(currentToolSettings.hardness * 100),
                      onChange: (v: number) => updateCurrentToolSetting('hardness', v / 100),
                    },
                  ].map((sl) => (
                    <div key={sl.id} className="flex items-center justify-between gap-2">
                      <label htmlFor={sl.id} className="w-[62px] text-[11px] text-[var(--muted)]">
                        {sl.label}
                      </label>
                      <input
                        id={sl.id}
                        type="range"
                        min={sl.min}
                        max={sl.max}
                        value={sl.val}
                        onChange={(e) => sl.onChange(Number(e.target.value))}
                        className="h-1 flex-1 accent-[var(--ice)]"
                      />
                      <span className="w-[30px] text-right font-mono text-[11px] tabular-nums text-[var(--text)]">
                        {sl.val}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {inspectorTab === 'presets' && (
              <div className="max-h-[224px] overflow-y-auto border-b border-[var(--border)] px-3 py-2">
                <input
                  type="text"
                  value={presetSearch}
                  onChange={(e) => setPresetSearch(e.target.value)}
                  placeholder="Filter 26 brush presets..."
                  aria-label="Filter brush presets"
                  className="mb-2 w-full rounded-md border border-[var(--border-strong)] bg-[var(--bg)] px-2 py-1 text-[11px] text-[var(--text)] select-text"
                />
                {Object.entries(groupedPresets).map(([cat, list]) => (
                  <div key={cat}>
                    <div className="mb-1 mt-2 text-[10px] font-bold uppercase tracking-wider text-[var(--dim)]">
                      {cat}
                    </div>
                    <div className="grid grid-cols-2 gap-1">
                      {list.map((p) => {
                        const active = brushSettings?.preset_id === p.preset_id;
                        return (
                          <button
                            key={p.preset_id}
                            type="button"
                            onClick={() => {
                              setBrushSettings({ ...p });
                              setSlots((prev) =>
                                prev.map((s, idx) => (idx === activeSlot ? { ...p } : s))
                              );
                              if (activeTool === 'Eraser') setActiveTool('Brush');
                            }}
                            className={`h-7 w-full truncate rounded-md border px-2 text-left text-[11px] transition-colors ${
                              active
                                ? 'border-[var(--ice)] bg-[var(--accent-soft)] font-semibold text-[var(--ice)]'
                                : 'border-[var(--border)] bg-[var(--panel)] font-normal text-[var(--text)] hover:bg-[var(--card-hover)]'
                            }`}
                          >
                            {p.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Layers Panel */}
            <div className="flex min-h-[180px] flex-1 flex-col overflow-hidden">
              <div className="flex flex-col gap-2 border-b border-[var(--border)] px-3 py-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--text)]">
                    <Layers size={14} /> Layers
                  </span>
                  <input
                    type="text"
                    value={layerSearch}
                    onChange={(e) => setLayerSearch(e.target.value)}
                    placeholder="Search layers..."
                    aria-label="Search layers"
                    className="w-[138px] rounded-md border border-[var(--border-strong)] bg-[var(--bg)] px-2 py-1 text-[11px] text-[var(--text)] select-text"
                  />
                </div>

                <div className="grid grid-cols-7 gap-1">
                  {[
                    { act: 'add', Icon: Plus, label: 'Add layer' },
                    { act: 'duplicate', Icon: Copy, label: 'Duplicate layer' },
                    { act: 'merge', Icon: ArrowDownToLine, label: 'Merge down' },
                    { act: 'move_up', Icon: ArrowUp, label: 'Move layer up' },
                    { act: 'move_down', Icon: ArrowDown, label: 'Move layer down' },
                    { act: 'clear', Icon: Ban, label: 'Clear layer' },
                    { act: 'remove', Icon: Trash2, label: 'Delete layer', danger: true },
                  ].map((btn) => {
                    const Icon = btn.Icon;
                    return (
                      <button
                        key={btn.act}
                        type="button"
                        title={btn.label}
                        aria-label={btn.label}
                        onClick={() =>
                          sendOp({
                            op: 'layerAction',
                            drawing_id: boardId,
                            action: btn.act,
                            layer_id: activeLayerId,
                          })
                        }
                        className={`inline-flex h-[26px] w-full items-center justify-center rounded-md border border-[var(--border)] bg-[var(--panel)] transition-colors hover:bg-[var(--card-hover)] ${
                          btn.danger
                            ? 'text-[var(--danger)]'
                            : 'text-[var(--muted)] hover:text-[var(--text)]'
                        }`}
                      >
                        <Icon size={13} />
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-1.5">
                  <select
                    value={activeLayer?.blend_mode || 'normal'}
                    aria-label="Layer blend mode"
                    onChange={(e) =>
                      activeLayerId &&
                      sendOp({
                        op: 'updateLayerMeta',
                        drawing_id: boardId,
                        layer_id: activeLayerId,
                        blend_mode: e.target.value,
                      })
                    }
                    className="flex-1 rounded-md border border-[var(--border-strong)] bg-[var(--bg)] px-2 py-1 text-[11px] text-[var(--text)]"
                  >
                    {BLEND_MODES.map((m) => (
                      <option key={m} value={m}>
                        {m.replace(/_/g, ' ')}
                      </option>
                    ))}
                  </select>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={Math.round((activeLayer?.opacity ?? 1) * 100)}
                    aria-label="Layer opacity"
                    onChange={(e) =>
                      activeLayerId &&
                      sendOp({
                        op: 'updateLayerMeta',
                        drawing_id: boardId,
                        layer_id: activeLayerId,
                        opacity: Number(e.target.value) / 100,
                      })
                    }
                    className="w-[70px] accent-[var(--ice)]"
                  />
                  <span className="w-[30px] text-right font-mono text-[10px] tabular-nums text-[var(--muted)]">
                    {Math.round((activeLayer?.opacity ?? 1) * 100)}%
                  </span>
                </div>

                <div className="flex items-center gap-1">
                  {[
                    { key: 'locked' as const, label: 'Lock', Icon: Lock },
                    { key: 'opacity_locked' as const, label: 'Alpha', Icon: Shield },
                    { key: 'clipping_group' as const, label: 'Clip', Icon: CornerDownRight },
                  ].map((flag) => {
                    const Icon = flag.Icon;
                    const on = Boolean(activeLayer?.[flag.key]);
                    return (
                      <button
                        key={flag.key}
                        type="button"
                        aria-pressed={on}
                        onClick={() =>
                          activeLayer &&
                          sendOp({
                            op: 'updateLayerMeta',
                            drawing_id: boardId,
                            layer_id: activeLayer.id,
                            [flag.key]: !on,
                          })
                        }
                        className={`inline-flex h-[26px] items-center gap-1 rounded-md border px-2 text-[11px] font-medium transition-colors ${
                          on
                            ? 'border-[var(--ice)] bg-[var(--accent-soft)] text-[var(--ice)]'
                            : 'border-[var(--border)] bg-[var(--panel)] text-[var(--muted)] hover:text-[var(--text)]'
                        }`}
                      >
                        <Icon size={12} /> {flag.label}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => {
                      if (!activeLayer) return;
                      if (
                        hasLayerOwner(activeLayer) &&
                        isLayerOwnerOrBoardOwner(activeLayer, board, myUserId, accountUser)
                      ) {
                        sendOp({ op: 'disownLayer', drawing_id: boardId, layer_id: activeLayer.id });
                      } else {
                        sendOp({ op: 'ownLayer', drawing_id: boardId, layer_id: activeLayer.id });
                      }
                    }}
                    className="ml-auto inline-flex h-[26px] items-center rounded-md border border-[var(--border)] bg-[var(--panel)] px-2 text-[11px] font-medium text-[var(--muted)] transition-colors hover:bg-[var(--card-hover)] hover:text-[var(--text)]"
                  >
                    {hasLayerOwner(activeLayer) &&
                    isLayerOwnerOrBoardOwner(activeLayer, board, myUserId, accountUser)
                      ? 'Disown'
                      : 'Own'}
                  </button>
                </div>
              </div>

              <div className="flex flex-1 flex-col gap-1.5 overflow-y-auto p-2">
                {filteredLayers.map((l) => (
                  <div
                    key={l.id}
                    onClick={() => setActiveLayerId(l.id)}
                    className={`flex cursor-pointer items-center justify-between gap-2 rounded-lg border px-2.5 py-2 transition-colors ${
                      l.id === activeLayerId
                        ? 'border-[var(--ice)] bg-[var(--accent-soft)]'
                        : 'border-[var(--border)] bg-[var(--panel)] hover:bg-[var(--card)]'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1 truncate text-xs font-semibold text-[var(--text)]">
                        {l.clipping_group && <CornerDownRight size={12} />}
                        <span className="truncate">{l.name}</span>
                        {l.locked && <Lock size={11} />}
                        {l.opacity_locked && <Shield size={11} />}
                      </div>
                      <div className="mt-0.5 text-[10px] tabular-nums text-[var(--muted)]">
                        {l.blend_mode.replace(/_/g, ' ')} · {Math.round(l.opacity * 100)}%
                        {l.owner_name ? ` · ${l.owner_name}` : ''}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        sendOp({
                          op: 'updateLayerMeta',
                          drawing_id: boardId,
                          layer_id: l.id,
                          visible: !l.visible,
                        });
                      }}
                      title={l.visible ? 'Hide layer' : 'Show layer'}
                      aria-label={l.visible ? 'Hide layer' : 'Show layer'}
                      className="inline-flex h-[26px] w-[26px] items-center justify-center rounded-md border border-[var(--border)] bg-[var(--card)] text-[var(--muted)] transition-colors hover:text-[var(--text)]"
                    >
                      {l.visible ? <Eye size={13} /> : <EyeOff size={13} />}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </aside>
        )}
      </div>

      {/* Filters Modal */}
      {filtersOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-[440px] rounded-2xl border border-[var(--border-strong)] bg-[var(--panel)] p-5 shadow-2xl">
            <div className="mb-3.5 flex items-center justify-between">
              <h3 className="text-base font-bold text-[var(--text)]">Layer Filters</h3>
              <button
                type="button"
                onClick={() => setFiltersOpen(false)}
                className="rounded-md border border-[var(--border)] bg-[var(--card)] p-1 text-[var(--muted)] hover:text-[var(--text)]"
              >
                <X size={14} />
              </button>
            </div>
            <div className="flex flex-col gap-3">
              <select
                value={filterType}
                onChange={(e) => selectFilterType(e.target.value)}
                className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg)] px-2.5 py-2 text-xs text-[var(--text)]"
              >
                {Object.keys(FILTER_DEFS).map((k) => (
                  <option key={k} value={k}>
                    {k.replace(/_/g, ' ')}
                  </option>
                ))}
              </select>
              <div className="space-y-2">
                {(FILTER_DEFS[filterType] || []).length === 0 ? (
                  <div className="text-xs text-[var(--muted)]">No parameters for this filter.</div>
                ) : (
                  (FILTER_DEFS[filterType] || []).map((d) =>
                    d.type === 'bool' ? (
                      <label key={d.k} className="flex cursor-pointer items-center gap-2 text-xs">
                        <input
                          type="checkbox"
                          checked={Boolean(filterValues[d.k])}
                          onChange={(e) =>
                            setFilterValues((prev) => ({ ...prev, [d.k]: e.target.checked }))
                          }
                        />
                        {d.label}
                      </label>
                    ) : (
                      <div key={d.k} className="flex items-center gap-2">
                        <label className="w-20 text-xs text-[var(--muted)]">{d.label}</label>
                        <input
                          type="range"
                          min={d.min}
                          max={d.max}
                          step={d.step || 1}
                          value={Number(filterValues[d.k] ?? d.val)}
                          onChange={(e) =>
                            setFilterValues((prev) => ({ ...prev, [d.k]: Number(e.target.value) }))
                          }
                          className="flex-1 accent-[var(--ice)]"
                        />
                        <span className="w-10 text-right font-mono text-xs tabular-nums">
                          {String(filterValues[d.k] ?? d.val)}
                        </span>
                      </div>
                    )
                  )
                )}
              </div>
              <div className="mt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setFiltersOpen(false)}
                  className="inline-flex h-8 items-center rounded-lg border border-[var(--border)] bg-[var(--card)] px-3 text-xs font-medium text-[var(--text)] transition-colors hover:bg-[var(--card-hover)]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={applySelectedFilter}
                  className="inline-flex h-8 items-center rounded-lg bg-[var(--accent)] px-3.5 text-xs font-semibold text-white transition-colors hover:bg-[var(--accent-hover)]"
                >
                  Apply to Active Layer
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Board Privacy & Access Modal */}
      {accessOpen && board && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-[420px] rounded-2xl border border-[var(--border-strong)] bg-[var(--panel)] p-5 shadow-2xl">
            <div className="mb-3.5 flex items-center justify-between">
              <h3 className="text-base font-bold text-[var(--text)]">Board Privacy &amp; Access</h3>
              <button
                type="button"
                onClick={() => setAccessOpen(false)}
                className="rounded-md border border-[var(--border)] bg-[var(--card)] p-1 text-[var(--muted)]"
              >
                <X size={14} />
              </button>
            </div>
            <div className="space-y-3">
              <label className="flex cursor-pointer items-center gap-2 text-xs">
                <input
                  type="checkbox"
                  checked={board.is_private}
                  onChange={async (e) => {
                    const res = await fetch(`/api/boards/${encodeURIComponent(boardId)}/privacy`, {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ isPrivate: e.target.checked }),
                    });
                    const data = await res.json();
                    if (res.ok) {
                      boardRef.current = data.board;
                      setBoard(data.board);
                    }
                  }}
                />
                <span>Private board (restrict to owner &amp; invited accounts)</span>
              </label>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={inviteUsername}
                  onChange={(e) => setInviteUsername(e.target.value)}
                  placeholder="Invite username..."
                  className="flex-1 rounded-lg border border-[var(--border-strong)] bg-[var(--bg)] px-2.5 py-1.5 text-xs text-[var(--text)] select-text"
                />
                <button
                  type="button"
                  onClick={async () => {
                    if (!inviteUsername.trim()) return;
                    const res = await fetch(`/api/boards/${encodeURIComponent(boardId)}/members`, {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ username: inviteUsername.trim() }),
                    });
                    const data = await res.json();
                    if (!res.ok) {
                      setAccessErr(data.error || 'Invite failed');
                      return;
                    }
                    setAccessErr('');
                    setInviteUsername('');
                    boardRef.current = data.board;
                    setBoard(data.board);
                  }}
                  className="inline-flex h-8 items-center rounded-lg bg-[var(--accent)] px-3 text-xs font-semibold text-white transition-colors hover:bg-[var(--accent-hover)]"
                >
                  Invite
                </button>
              </div>
              {accessErr && <div className="text-xs text-[var(--danger)]">{accessErr}</div>}
              <div>
                <div className="mb-1.5 text-[11px] text-[var(--muted)]">Invited collaborators</div>
                <div className="space-y-1">
                  {(board.allowed_usernames || []).length === 0 ? (
                    <div className="text-[11px] text-[var(--dim)]">
                      Only you can access this board when private.
                    </div>
                  ) : (
                    board.allowed_usernames.map((u) => (
                      <div
                        key={u}
                        className="flex items-center justify-between rounded-md bg-[var(--card)] px-2.5 py-1.5 text-xs"
                      >
                        <span>@{u}</span>
                        <button
                          type="button"
                          onClick={async () => {
                            const res = await fetch(
                              `/api/boards/${encodeURIComponent(boardId)}/members/${encodeURIComponent(u)}`,
                              { method: 'DELETE' }
                            );
                            const data = await res.json();
                            if (res.ok) {
                              boardRef.current = data.board;
                              setBoard(data.board);
                            }
                          }}
                          className="rounded border border-[var(--border)] px-2 py-0.5 text-[11px] text-[var(--muted)] hover:text-[var(--text)]"
                        >
                          Remove
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Shortcuts Modal */}
      {shortcutsOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-[400px] rounded-2xl border border-[var(--border-strong)] bg-[var(--panel)] p-5 shadow-2xl">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-base font-bold text-[var(--text)]">Keyboard Shortcuts</h3>
              <button
                type="button"
                onClick={() => setShortcutsOpen(false)}
                aria-label="Close shortcuts"
                className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--card)] text-[var(--muted)] transition-colors hover:text-[var(--text)]"
              >
                <X size={14} />
              </button>
            </div>
            <div className="divide-y divide-[var(--border)] text-xs">
              {[
                ['Brush / Pencil / Eraser', 'B · P · E'],
                ['Move Layer Tool', 'V'],
                ['Pan Canvas (Space or Middle Click)', 'Space + Drag / H'],
                ['Eyedropper / Hold Alt', 'I / Alt'],
                ['Paint Bucket / Zoom', 'G / Z'],
                ['Decrease / Increase Tool Size', '[ / ]'],
                ['Swap Primary & Secondary Color', 'X'],
                ['Filled Shape', 'Shift + Drag'],
                ['Undo / Redo', 'Ctrl+Z / Ctrl+Shift+Z'],
                ['Paste Picture onto Layer', 'Ctrl+V'],
                ['Toggle Inspector', 'Tab'],
              ].map(([label, keys]) => (
                <div key={label} className="flex items-center justify-between py-2">
                  <span className="text-[var(--muted)]">{label}</span>
                  <kbd className="rounded border border-[var(--border-strong)] bg-[var(--bg)] px-2 py-0.5 font-mono text-[10px] text-[var(--text)]">
                    {keys}
                  </kbd>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
