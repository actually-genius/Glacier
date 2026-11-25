import React, { useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import {
  Brush,
  ChevronDown,
  Download,
  Eye,
  FileUp,
  Layers,
  Lock,
  LogIn,
  LogOut,
  Palette,
  Pin,
  Plus,
  Settings,
  Shield,
  Snowflake,
  Sparkles,
  Trash2,
  Unlock,
  User,
  Users,
  WandSparkles,
  X,
} from 'lucide-react';
import {
  GlassButton,
  GlassContent,
  GlassScene,
  GlassSurface,
} from '@glass-sdk/liquid-glass';
import { ImportGlacierModal, ParsedGlacierImport } from '../components/Modals';
import { DEVICE_THEMES, DeviceThemeId, getThemeToastStyle } from '../lib/themes';
import { AccountUser, BoardSummary } from '../types';

interface HomePageProps {
  user: AccountUser | null;
  deviceTheme: DeviceThemeId;
  onOpenAuth: (mode: 'login' | 'register') => void;
  onLogout: () => void;
  onOpenSettings: () => void;
  onOpenAdmin: () => void;
  boards: BoardSummary[];
  coverRefreshMinutes: number;
  onRefreshBoards: () => void;
  onNavigate: (path: string) => void;
}

const PRESET_SIZES = [
  { title: 'Landscape Board', label: 'Landscape', w: 1920, h: 1080, boxW: 32, boxH: 18 },
  { title: 'Vertical Board', label: 'Vertical', w: 1080, h: 1920, boxW: 16, boxH: 28 },
  { title: 'Small Sketch', label: 'Small Sketch', w: 800, h: 600, boxW: 26, boxH: 20 },
  { title: 'HD Studio', label: 'HD Canvas', w: 1280, h: 720, boxW: 28, boxH: 16 },
  { title: 'High-Res Landscape', label: '4K Landscape', w: 3840, h: 2160, boxW: 34, boxH: 19 },
  { title: 'Square Canvas', label: 'Square', w: 2048, h: 2048, boxW: 22, boxH: 22 },
];

export const HomePage: React.FC<HomePageProps> = ({
  user,
  deviceTheme,
  onOpenAuth,
  onLogout,
  onOpenSettings,
  onOpenAdmin,
  boards,
  coverRefreshMinutes,
  onRefreshBoards,
  onNavigate,
}) => {
  const [pickerOpen, setPickerOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [customW, setCustomW] = useState(1280);
  const [customH, setCustomH] = useState(720);
  const [isPrivate, setIsPrivate] = useState(false);
  const [isPinned, setIsPinned] = useState(false);
  const [coverTick, setCoverTick] = useState(() => Date.now());
  const [importData, setImportData] = useState<ParsedGlacierImport | null>(null);
  const [importFileName, setImportFileName] = useState('');
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const importInputRef = useRef<HTMLInputElement | null>(null);
  const accountMenuRef = useRef<HTMLDivElement | null>(null);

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

  const themeMeta = DEVICE_THEMES.find((t) => t.id === deviceTheme) || DEVICE_THEMES[0];
  const glassAppearance = themeMeta.isLight ? 'light' : 'dark';
  const accentTint = themeMeta.swatches.accent;

  const isAdmin =
    Boolean(user) &&
    !user?.mustChangeCredentials &&
    (user?.role === 'moderator' || user?.role === 'owner');

  useEffect(() => {
    const ms = Math.max(3000, (coverRefreshMinutes || 5) * 60 * 1000);
    const timer = window.setInterval(() => {
      setCoverTick(Date.now());
      onRefreshBoards();
    }, ms);
    return () => window.clearInterval(timer);
  }, [coverRefreshMinutes, onRefreshBoards]);

  const createBoard = async (w: number, h: number, fallbackTitle: string) => {
    const title = newTitle.trim() || fallbackTitle;
    const res = await fetch('/api/boards', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        width: w,
        height: h,
        title,
        isPrivate: Boolean(user && isPrivate),
        pinned: Boolean(isAdmin && isPinned),
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      alert(data.error || 'Could not create board');
      return;
    }
    setPickerOpen(false);
    onNavigate('/d/' + encodeURIComponent(data.board.id));
  };

  const togglePin = async (e: React.MouseEvent, b: BoardSummary) => {
    e.preventDefault();
    e.stopPropagation();
    const res = await fetch(`/api/boards/${encodeURIComponent(b.id)}/pin`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pinned: !b.pinned }),
    });
    if (res.ok) onRefreshBoards();
  };

  const deleteBoard = async (e: React.MouseEvent, b: BoardSummary) => {
    e.preventDefault();
    e.stopPropagation();
    const res = await fetch(`/api/boards/${encodeURIComponent(b.id)}`, {
      method: 'DELETE',
    });
    if (res.ok) onRefreshBoards();
  };

  const toggleLock = async (e: React.MouseEvent, b: BoardSummary) => {
    e.preventDefault();
    e.stopPropagation();
    const res = await fetch(`/api/boards/${encodeURIComponent(b.id)}/lock`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ locked: !b.locked }),
    });
    if (res.ok) {
      onRefreshBoards();
      toast(b.locked ? 'Board unlocked' : 'Board locked (read-only)', {
        style: getThemeToastStyle(deviceTheme),
      });
    }
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as ParsedGlacierImport;
      if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.layers)) {
        throw new Error('Not a valid .glacier board file');
      }
      setImportData(parsed);
      setImportFileName(file.name);
    } catch (err) {
      toast((err as Error)?.message || 'Invalid .glacier file', {
        style: getThemeToastStyle(deviceTheme),
      });
    }
  };

  return (
    <GlassScene
      maxSurfaces={64}
      material="regular"
      appearance={glassAppearance}
      className="relative min-h-screen overflow-x-hidden text-[var(--text)]"
    >
      {/* Background layer sampled by @glass-sdk/liquid-glass refraction */}
      <GlassContent
        layout="overlay"
        aria-hidden="true"
        className="studio-dots pointer-events-none overflow-hidden"
      >
        <div
          className="absolute left-[10%] top-[64px] h-72 w-72 rounded-full opacity-45 blur-3xl"
          style={{ background: 'var(--accent)' }}
        />
        <div
          className="absolute right-[12%] top-[160px] h-80 w-80 rounded-full opacity-35 blur-3xl"
          style={{ background: 'var(--ice)' }}
        />
      </GlassContent>

      {/* Header */}
      <header className="sticky top-0 z-30 flex h-[62px] items-center justify-between gap-4 border-b border-[var(--border)] bg-[var(--chrome)]/85 px-5 backdrop-blur-md md:px-7">
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('/');
          }}
          className="flex items-center gap-2.5 text-lg font-bold tracking-tight text-[var(--text)] no-underline"
        >
          <div
            className="grid h-8 w-8 place-items-center rounded-[9px] text-white shadow-md"
            style={{ background: 'linear-gradient(135deg, var(--ice), var(--accent))' }}
          >
            <Snowflake size={18} />
          </div>
          <span>Glacier</span>
        </a>

        <nav className="flex items-center gap-2 text-[13px]" aria-label="Primary">
          {isAdmin && (
            <GlassButton
              type="button"
              material="regular"
              appearance={glassAppearance}
              tint={accentTint}
              refraction={18}
              size="sm"
              onClick={onOpenAdmin}
              className="!h-8 !px-3 text-xs font-semibold"
            >
              <Shield size={14} />
              <span>Admin</span>
            </GlassButton>
          )}

          {!user ? (
            <>
              <GlassButton
                type="button"
                material="regular"
                appearance={glassAppearance}
                refraction={18}
                size="sm"
                onClick={onOpenSettings}
                title="Settings & Device Theme"
                aria-label="Open Settings"
                className="!h-8 !px-3 text-xs font-semibold"
              >
                <Settings size={14} />
                <span className="hidden sm:inline">Settings</span>
              </GlassButton>
              <GlassButton
                type="button"
                material="regular"
                appearance={glassAppearance}
                refraction={18}
                size="sm"
                onClick={() => onOpenAuth('login')}
                className="!h-8 !px-3 text-xs font-semibold"
              >
                <LogIn size={14} /> Sign in
              </GlassButton>
              <GlassButton
                type="button"
                material="regular"
                appearance={glassAppearance}
                refraction={18}
                size="sm"
                onClick={() => onOpenAuth('register')}
                className="hidden !h-8 !px-3 text-xs font-semibold sm:inline-flex"
              >
                Sign up
              </GlassButton>
            </>
          ) : (
            <div ref={accountMenuRef} className="relative">
              <GlassButton
                type="button"
                material="regular"
                appearance={glassAppearance}
                refraction={18}
                size="sm"
                aria-haspopup="menu"
                aria-expanded={accountMenuOpen}
                onClick={() => setAccountMenuOpen((v) => !v)}
                className="!h-8 !px-3 text-xs font-semibold"
              >
                <User size={14} />
                <span className="max-w-[140px] truncate">{user.displayName || user.username}</span>
                <ChevronDown size={12} />
              </GlassButton>

              {accountMenuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 top-full z-50 mt-2 flex min-w-[190px] flex-col gap-1 rounded-xl border border-[var(--border-strong)] bg-[var(--panel)] p-1.5 shadow-2xl"
                >
                  <div className="border-b border-[var(--border)] px-2.5 py-1.5 font-mono text-[11px] text-[var(--muted)]">
                    @{user.username}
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

          <GlassButton
            type="button"
            material="clear"
            appearance={glassAppearance}
            tint={accentTint}
            refraction={22}
            size="sm"
            onClick={() => setPickerOpen(true)}
            className="!h-8 !px-3.5 text-xs font-semibold"
          >
            <Plus size={15} /> New canvas
          </GlassButton>
        </nav>
      </header>

      <main className="relative z-10 mx-auto max-w-[1200px] px-5 pb-14 pt-8 md:px-6">
        {/* Frosted Liquid Glass Hero Panel */}
        <section className="relative mb-10">
          <GlassSurface
            material="regular"
            appearance={glassAppearance}
            radius={24}
            refraction={36}
            className="grid grid-cols-1 items-center gap-9 p-7 md:grid-cols-[1.08fr_0.92fr] md:p-10"
          >
            <div>
              <div className="mb-4 inline-flex items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--accent-soft)] px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--ice)]">
                <Sparkles size={13} /> Real-Time Collaborative Canvas
              </div>
              <h1 className="mb-3.5 text-3xl font-bold leading-[1.08] tracking-tight text-[var(--text)] md:text-[44px]">
                Draw together, live on one shared canvas.
              </h1>
              <p className="mb-6 max-w-[500px] text-[15px] leading-relaxed text-[var(--muted)]">
                Sketch, ink, and paint with friends in real time. Powered by 27 layer blend modes, 26 brush presets, separated brush &amp; eraser engines, and lossless undo history.
              </p>
              <div className="mb-6 flex flex-wrap items-center gap-3">
                <GlassButton
                  type="button"
                  material="clear"
                  appearance={glassAppearance}
                  tint={accentTint}
                  refraction={24}
                  size="lg"
                  onClick={() => setPickerOpen(true)}
                  className="!h-10 !px-5 text-sm font-semibold"
                >
                  <Brush size={16} /> Start drawing
                </GlassButton>

                <GlassSurface
                  render={<a href="#jams" />}
                  interactive
                  material="regular"
                  appearance={glassAppearance}
                  radius="capsule"
                  refraction={22}
                  className="inline-flex h-10 items-center justify-center gap-2 px-5 text-sm font-semibold text-[var(--text)] no-underline"
                >
                  <Users size={16} /> Browse Art Jams
                </GlassSurface>
              </div>
              <div className="flex flex-wrap gap-4 border-t border-[var(--border)]/70 pt-4 text-xs text-[var(--muted)]">
                <span className="inline-flex items-center gap-1.5">
                  <Layers size={14} className="text-[var(--ice)]" /> 27 Blend Modes
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <WandSparkles size={14} className="text-[var(--ice)]" /> 20 Filters
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Palette size={14} className="text-[var(--ice)]" /> 5 Device Themes
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Download size={14} className="text-[var(--ice)]" /> PNG &amp; JPG Export
                </span>
              </div>
            </div>

            {/* Studio Preview Mock */}
            <div
              className="overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--bg)] shadow-2xl"
              aria-hidden="true"
            >
              <div className="flex h-8 items-center justify-between border-b border-[var(--border)] bg-[var(--chrome)] px-3 text-[11px] text-[var(--muted)]">
                <div className="flex gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-[var(--border-strong)]" />
                  <span className="h-2 w-2 rounded-full bg-[var(--border-strong)]" />
                  <span className="h-2 w-2 rounded-full bg-[var(--border-strong)]" />
                </div>
                <span>Glacier Studio</span>
                <span>Real-Time</span>
              </div>
              <div className="grid h-[228px] grid-cols-[36px_1fr_112px]">
                <div className="flex flex-col items-center gap-2 border-r border-[var(--border)] bg-[var(--chrome)] py-2.5 text-[var(--dim)]">
                  <div className="grid h-6 w-6 place-items-center rounded-md border border-[var(--ice)]/40 bg-[var(--accent-soft)] text-[var(--ice)]">
                    <Brush size={13} />
                  </div>
                  <Layers size={13} />
                  <Palette size={13} />
                </div>
                <div className="studio-dots relative grid place-items-center p-4">
                  <div className="relative h-full w-full overflow-hidden rounded-md bg-white shadow-lg">
                    <svg
                      viewBox="0 0 240 150"
                      className="h-full w-full"
                      preserveAspectRatio="xMidYMid slice"
                    >
                      <rect width="240" height="150" fill="#f8fafc" />
                      <path
                        d="M18 118 Q 72 34, 126 90 T 224 44"
                        fill="none"
                        stroke="#8b5cf6"
                        strokeWidth="6"
                        strokeLinecap="round"
                        opacity="0.9"
                      />
                      <path
                        d="M28 130 Q 95 62, 148 112 T 218 82"
                        fill="none"
                        stroke="#38bdf8"
                        strokeWidth="4"
                        strokeLinecap="round"
                        opacity="0.75"
                      />
                      <circle cx="176" cy="46" r="16" fill="#f59e0b" opacity="0.3" />
                      <circle cx="176" cy="46" r="8" fill="#f59e0b" opacity="0.8" />
                    </svg>
                    <div className="absolute bottom-5 right-5 inline-flex items-center gap-1 rounded-full bg-[var(--accent)] px-2 py-0.5 text-[10px] font-semibold text-white shadow">
                      <Brush size={10} /> Artist
                    </div>
                  </div>
                </div>
                <div className="flex flex-col gap-2 border-l border-[var(--border)] bg-[var(--chrome)] p-2.5">
                  <div
                    className="mx-auto grid h-14 w-14 place-items-center rounded-full"
                    style={{
                      background: 'conic-gradient(red, yellow, lime, aqua, blue, magenta, red)',
                    }}
                  >
                    <div
                      className="h-8 w-8 rounded border-2 border-[var(--chrome)]"
                      style={{
                        background: 'linear-gradient(135deg, #fff, #8b5cf6 55%, #090d16)',
                      }}
                    />
                  </div>
                  <div className="flex items-center justify-between rounded border border-[var(--accent)] bg-[var(--accent-soft)] px-1.5 py-1 text-[10px] text-[var(--text)]">
                    <span>Lineart</span>
                    <Eye size={10} />
                  </div>
                  <div className="flex items-center justify-between rounded border border-[var(--border)] bg-[var(--card)] px-1.5 py-1 text-[10px] text-[var(--muted)]">
                    <span>Sketch</span>
                    <Lock size={10} />
                  </div>
                </div>
              </div>
            </div>
          </GlassSurface>
        </section>

        {/* Real Art Jams Gallery */}
        <section id="jams">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <h2 className="text-xl font-bold text-[var(--text)]">Shared Canvases &amp; Art Jams</h2>
              <span
                id="board-count"
                className="rounded-full border border-[var(--border)] bg-[var(--card)] px-2.5 py-0.5 font-mono text-xs text-[var(--muted)]"
              >
                {boards.length}
              </span>
              <span className="hidden text-xs text-[var(--dim)] sm:inline">
                Covers refresh every {coverRefreshMinutes} min
              </span>
            </div>
            <div className="flex items-center gap-2">
              <input
                ref={importInputRef}
                type="file"
                accept=".glacier,.json"
                onChange={handleImportFile}
                className="hidden"
                aria-label="Import .glacier file"
              />
              <GlassButton
                type="button"
                material="regular"
                appearance={glassAppearance}
                refraction={18}
                size="sm"
                onClick={() => importInputRef.current?.click()}
                className="!h-8 !px-3.5 text-xs font-semibold"
              >
                <FileUp size={14} /> Import .glacier
              </GlassButton>
              <GlassButton
                type="button"
                material="regular"
                appearance={glassAppearance}
                refraction={18}
                size="sm"
                onClick={() => setPickerOpen(true)}
                className="!h-8 !px-3.5 text-xs font-semibold"
              >
                <Plus size={14} /> New board
              </GlassButton>
            </div>
          </div>

          {boards.length === 0 ? (
            <GlassSurface
              material="regular"
              appearance={glassAppearance}
              radius={20}
              refraction={24}
              className="flex flex-col items-center justify-center border border-dashed border-[var(--border-strong)] px-6 py-14 text-center"
            >
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--ice)]">
                <Brush size={22} />
              </div>
              <h3 className="mb-1 text-base font-bold text-[var(--text)]">
                No active art jams right now
              </h3>
              <p className="mb-5 max-w-md text-xs text-[var(--muted)]">
                Only real user-created and admin-created canvases appear here. Start a fresh canvas or import a .glacier file.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2.5">
                <GlassButton
                  type="button"
                  material="clear"
                  appearance={glassAppearance}
                  tint={accentTint}
                  refraction={20}
                  size="sm"
                  onClick={() => setPickerOpen(true)}
                  className="!h-9 !px-4 text-xs font-semibold"
                >
                  <Plus size={14} /> Create first canvas
                </GlassButton>
                <GlassButton
                  type="button"
                  material="regular"
                  appearance={glassAppearance}
                  refraction={18}
                  size="sm"
                  onClick={() => importInputRef.current?.click()}
                  className="!h-9 !px-4 text-xs font-semibold"
                >
                  <FileUp size={14} /> Import .glacier
                </GlassButton>
              </div>
            </GlassSurface>
          ) : (
            <div
              id="boards-grid"
              className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
            >
              {boards.map((b) => (
                <a
                  key={b.id}
                  href={`/d/${encodeURIComponent(b.id)}`}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate(`/d/${encodeURIComponent(b.id)}`);
                  }}
                  className="group flex flex-col overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--panel)] no-underline transition-all hover:-translate-y-0.5 hover:border-[var(--accent)] hover:shadow-xl"
                >
                  <div className="checker-bg relative flex h-[158px] items-center justify-center overflow-hidden border-b border-[var(--border)] p-2.5">
                    <span className="absolute left-2.5 top-2.5 z-10 inline-flex items-center gap-1.5 rounded-full border border-[var(--ice)]/40 bg-black/75 px-2.5 py-0.5 text-[11px] font-semibold text-white backdrop-blur">
                      <span className="h-1.5 w-1.5 rounded-full bg-[var(--emerald)]" />
                      {b.liveUsers} live
                    </span>

                    <div className="absolute right-2.5 top-2.5 z-10 flex items-center gap-1">
                      {b.pinned && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-[var(--ice)]/60 bg-[var(--accent)]/90 px-2 py-0.5 text-[10px] font-bold text-white">
                          <Pin size={10} /> Pinned
                        </span>
                      )}
                      {b.locked && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-red-400/50 bg-red-600/80 px-2 py-0.5 text-[10px] font-semibold text-white backdrop-blur">
                          <Lock size={10} /> Locked
                        </span>
                      )}
                      {b.isPrivate && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/50 bg-amber-500/20 px-2 py-0.5 text-[10px] font-semibold text-amber-300 backdrop-blur">
                          <Lock size={10} /> Private
                        </span>
                      )}
                    </div>

                    <img
                      src={`/api/boards/${encodeURIComponent(b.id)}/cover.png?t=${coverTick}`}
                      alt={b.title}
                      className="h-full w-full rounded object-contain drop-shadow"
                    />
                  </div>

                  <div className="flex flex-1 flex-col gap-2 p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="truncate text-sm font-semibold text-[var(--text)]">
                        {b.title}
                      </div>
                      {(isAdmin || (user && b.ownerAccountId === user.id)) && (
                        <div className="flex shrink-0 items-center gap-1">
                          {isAdmin && (
                            <GlassButton
                              type="button"
                              material="regular"
                              appearance={glassAppearance}
                              tint={b.pinned ? accentTint : undefined}
                              refraction={10}
                              size="icon-sm"
                              onClick={(e) => togglePin(e, b)}
                              title={b.pinned ? 'Unpin art jam' : 'Pin art jam'}
                              aria-label={b.pinned ? 'Unpin art jam' : 'Pin art jam'}
                              className="!h-6 !w-6"
                            >
                              <Pin size={12} />
                            </GlassButton>
                          )}
                          <GlassButton
                            type="button"
                            material="regular"
                            appearance={glassAppearance}
                            tint={b.locked ? '#ef4444' : undefined}
                            refraction={10}
                            size="icon-sm"
                            onClick={(e) => toggleLock(e, b)}
                            title={b.locked ? 'Unlock board' : 'Lock board'}
                            aria-label={b.locked ? 'Unlock board' : 'Lock board'}
                            className="!h-6 !w-6"
                          >
                            {b.locked ? <Unlock size={12} /> : <Lock size={12} />}
                          </GlassButton>
                          {isAdmin && (
                            <GlassButton
                              type="button"
                              material="regular"
                              appearance={glassAppearance}
                              refraction={10}
                              size="icon-sm"
                              onClick={(e) => deleteBoard(e, b)}
                              title="Delete art jam"
                              aria-label="Delete art jam"
                              className="!h-6 !w-6 !text-[var(--danger)]"
                            >
                              <Trash2 size={12} />
                            </GlassButton>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-2 text-xs text-[var(--muted)]">
                      <span className="truncate">
                        {b.layers} layer{b.layers === 1 ? '' : 's'} · rev {b.revision}
                        {b.ownerUsername ? ` · @${b.ownerUsername}` : ''}
                      </span>
                      <span className="shrink-0 rounded border border-[var(--border)] bg-[var(--card)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--text)]">
                        {b.width}×{b.height}
                      </span>
                    </div>
                  </div>
                </a>
              ))}
            </div>
          )}
        </section>
      </main>

      {/* New Canvas Modal */}
      {pickerOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="picker-title"
        >
          <div className="w-full max-w-[560px] rounded-2xl border border-[var(--border-strong)] bg-[var(--panel)] p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 id="picker-title" className="text-lg font-bold text-[var(--text)]">
                Create a new canvas
              </h3>
              <GlassButton
                type="button"
                material="regular"
                appearance={glassAppearance}
                refraction={12}
                size="icon"
                onClick={() => setPickerOpen(false)}
                aria-label="Close dialog"
                className="!h-8 !w-8"
              >
                <X size={16} />
              </GlassButton>
            </div>

            <div className="mb-4">
              <label htmlFor="new-board-title" className="mb-1 block text-xs font-medium text-[var(--muted)]">
                Canvas title
              </label>
              <input
                id="new-board-title"
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Untitled Sketch"
                className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--text)]"
              />
            </div>

            <div className="mb-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {PRESET_SIZES.map((p) => (
                <GlassButton
                  key={p.label}
                  type="button"
                  material="regular"
                  appearance={glassAppearance}
                  radius={12}
                  refraction={16}
                  onClick={() => createBoard(p.w, p.h, p.title)}
                  className="!flex !h-auto !w-full !items-center !justify-between !gap-3 !px-3.5 !py-3 !text-left"
                >
                  <div>
                    <div className="text-[13px] font-semibold text-[var(--text)]">{p.label}</div>
                    <div className="font-mono text-[11px] text-[var(--muted)]">
                      {p.w} × {p.h}
                    </div>
                  </div>
                  <div
                    className="shrink-0 rounded border border-[var(--dim)] bg-[var(--accent-soft)]"
                    style={{ width: p.boxW, height: p.boxH }}
                  />
                </GlassButton>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--card)] p-3">
              <span className="text-xs font-semibold text-[var(--muted)]">Custom size</span>
              <input
                type="number"
                value={customW}
                min={64}
                max={4096}
                onChange={(e) => setCustomW(Number(e.target.value))}
                aria-label="Custom width"
                className="w-22 rounded-md border border-[var(--border-strong)] bg-[var(--bg)] px-2 py-1.5 font-mono text-xs text-[var(--text)]"
              />
              <span className="text-xs text-[var(--dim)]">×</span>
              <input
                type="number"
                value={customH}
                min={64}
                max={4096}
                onChange={(e) => setCustomH(Number(e.target.value))}
                aria-label="Custom height"
                className="w-22 rounded-md border border-[var(--border-strong)] bg-[var(--bg)] px-2 py-1.5 font-mono text-xs text-[var(--text)]"
              />
              <GlassButton
                type="button"
                material="clear"
                appearance={glassAppearance}
                tint={accentTint}
                refraction={16}
                size="sm"
                onClick={() => createBoard(customW, customH, 'Custom Board')}
                className="ml-auto !h-8 !px-3.5 text-xs font-semibold"
              >
                Create canvas
              </GlassButton>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-3.5 text-xs">
              <label className="inline-flex cursor-pointer items-center gap-2 text-[var(--text)]">
                <input
                  type="checkbox"
                  checked={isPrivate}
                  disabled={!user}
                  onChange={(e) => setIsPrivate(e.target.checked)}
                />
                <Lock size={13} />
                <span>Private board (only you &amp; invited accounts)</span>
              </label>

              {isAdmin && (
                <label className="inline-flex cursor-pointer items-center gap-2 text-[var(--ice)]">
                  <input
                    type="checkbox"
                    checked={isPinned}
                    onChange={(e) => setIsPinned(e.target.checked)}
                  />
                  <Pin size={13} />
                  <span>Pin to top</span>
                </label>
              )}

              {!user && (
                <button
                  type="button"
                  onClick={() => {
                    setPickerOpen(false);
                    onOpenAuth('login');
                  }}
                  className="text-xs font-semibold text-[var(--ice)] hover:underline"
                >
                  Sign in for private boards
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      <ImportGlacierModal
        open={Boolean(importData)}
        boardData={importData}
        fileName={importFileName}
        user={user}
        onClose={() => {
          setImportData(null);
          setImportFileName('');
        }}
        onImported={(newBoardId) => {
          setImportData(null);
          setImportFileName('');
          onRefreshBoards();
          onNavigate(`/d/${encodeURIComponent(newBoardId)}`);
        }}
      />
    </GlassScene>
  );
};
