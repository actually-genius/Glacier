/**
 * Embedded Glacier Home, Collaborative Drawing Studio, and Private Gate frontends.
 * Built with clean studio visual hierarchy and 21st.dev community (Lucide) SVG icons.
 */

import { ICON_PATHS, svgIcon } from './icons.js';

const CLIENT_ICONS_JSON = JSON.stringify(ICON_PATHS);

const SHARED_FONT_HEAD = `<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link href="https://fonts.googleapis.com/css2?family=Archivo:wght@500;600;700&family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet" />`;

export const HOME_HTML = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>Glacier — Collaborative Drawing Studio</title>
${SHARED_FONT_HEAD}
<style>
  :root {
    --bg: #0c0d10;
    --surface: #13151a;
    --card: #191c23;
    --card-hover: #20242d;
    --border: #262a34;
    --border-strong: #343a48;
    --text: #f3f4f6;
    --muted: #9ca3af;
    --dim: #6b7280;
    --accent: #2563eb;
    --accent-hover: #3b82f6;
    --ice: #38bdf8;
    --emerald: #22c55e;
    --amber: #f59e0b;
    --danger: #ef4444;
    --radius-sm: 8px;
    --radius-md: 12px;
    --radius-lg: 16px;
  }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html { scroll-behavior: smooth; }
  body {
    background: var(--bg);
    color: var(--text);
    font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    min-height: 100vh;
    -webkit-font-smoothing: antialiased;
    background-image: radial-gradient(rgba(255,255,255,0.035) 1px, transparent 1px);
    background-size: 24px 24px;
  }
  a, button, input, select { font-family: inherit; }
  button, a.btn, .card, .preset-btn, .tab-btn { cursor: pointer; }
  button:focus-visible, a:focus-visible, input:focus-visible {
    outline: 2px solid var(--ice);
    outline-offset: 2px;
  }
  .icon { display: block; flex-shrink: 0; }

  /* Header */
  header {
    height: 60px;
    padding: 0 28px;
    border-bottom: 1px solid var(--border);
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    background: rgba(19, 21, 26, 0.88);
    backdrop-filter: blur(12px);
    position: sticky;
    top: 0;
    z-index: 30;
  }
  .brand {
    display: flex; align-items: center; gap: 10px;
    font-family: Archivo, Inter, sans-serif;
    font-weight: 700; font-size: 18px; letter-spacing: -0.02em;
    text-decoration: none; color: var(--text);
  }
  .brand-mark {
    width: 32px; height: 32px; border-radius: 9px;
    background: linear-gradient(135deg, #38bdf8, #2563eb);
    display: grid; place-items: center; color: #fff;
    box-shadow: 0 2px 10px rgba(37, 99, 235, 0.35);
  }
  .nav-links { display: flex; gap: 10px; align-items: center; font-size: 13px; }
  .nav-link {
    color: var(--muted); text-decoration: none; padding: 6px 10px; border-radius: var(--radius-sm);
    transition: color .15s ease, background .15s ease;
  }
  .nav-link:hover { color: var(--text); background: var(--card); }
  .auth-pill {
    display: inline-flex; align-items: center; gap: 6px;
    background: var(--card); border: 1px solid var(--border); border-radius: 999px;
    padding: 5px 11px; font-size: 12px; color: var(--muted); font-weight: 500;
  }

  .btn {
    border: 1px solid var(--border-strong);
    background: var(--card);
    color: var(--text);
    padding: 8px 14px;
    border-radius: var(--radius-sm);
    font-size: 13px;
    font-weight: 600;
    text-decoration: none;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 7px;
    transition: background .15s ease, border-color .15s ease, transform .12s ease;
  }
  .btn:hover { background: var(--card-hover); border-color: #464e60; }
  .btn:active { transform: translateY(1px); }
  .btn-primary {
    background: var(--accent); border-color: var(--accent); color: #fff;
    box-shadow: 0 1px 12px rgba(37, 99, 235, 0.3);
  }
  .btn-primary:hover { background: var(--accent-hover); border-color: var(--accent-hover); }
  .btn-icon {
    width: 32px; height: 32px; padding: 0; border-radius: var(--radius-sm);
    border: 1px solid var(--border); background: var(--card); color: var(--muted);
    display: grid; place-items: center;
  }
  .btn-icon:hover { color: var(--text); background: var(--card-hover); }

  /* Hero */
  .container { max-width: 1200px; margin: 0 auto; padding: 0 24px; }
  .hero {
    margin: 36px auto 40px;
    padding: 40px;
    border-radius: var(--radius-lg);
    background:
      radial-gradient(600px circle at 85% 15%, rgba(56, 189, 248, 0.14), transparent 60%),
      radial-gradient(500px circle at 10% 85%, rgba(37, 99, 235, 0.14), transparent 60%),
      var(--surface);
    border: 1px solid var(--border);
    display: grid;
    grid-template-columns: 1.05fr 0.95fr;
    align-items: center;
    gap: 36px;
  }
  .eyebrow {
    display: inline-flex; align-items: center; gap: 6px;
    font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.08em;
    color: var(--ice); background: rgba(56, 189, 248, 0.1);
    border: 1px solid rgba(56, 189, 248, 0.25);
    padding: 4px 10px; border-radius: 999px; margin-bottom: 16px;
  }
  .hero h1 {
    font-family: Archivo, Inter, sans-serif;
    font-size: clamp(32px, 4vw, 46px);
    line-height: 1.08;
    letter-spacing: -0.03em;
    margin-bottom: 14px;
  }
  .hero p {
    color: var(--muted);
    line-height: 1.6;
    margin-bottom: 24px;
    font-size: 15px;
    max-width: 500px;
  }
  .hero-actions { display: flex; gap: 10px; flex-wrap: wrap; margin-bottom: 22px; }
  .hero-specs {
    display: flex; gap: 18px; flex-wrap: wrap;
    font-size: 12px; color: var(--muted);
    padding-top: 16px; border-top: 1px solid var(--border);
  }
  .hero-spec { display: inline-flex; align-items: center; gap: 6px; }
  .hero-spec svg { color: var(--ice); }

  /* Miniature Studio Preview Card */
  .studio-preview {
    background: #0f1014;
    border: 1px solid var(--border-strong);
    border-radius: 14px;
    overflow: hidden;
    box-shadow: 0 24px 60px rgba(0, 0, 0, 0.55);
  }
  .sp-bar {
    height: 32px; background: #16181f; border-bottom: 1px solid var(--border);
    display: flex; align-items: center; justify-content: space-between; padding: 0 12px;
    font-size: 11px; color: var(--muted);
  }
  .sp-dots { display: flex; gap: 6px; }
  .sp-dots span { width: 8px; height: 8px; border-radius: 50%; background: #2c313d; }
  .sp-body {
    display: grid; grid-template-columns: 36px 1fr 112px; height: 228px;
  }
  .sp-rail {
    background: #14161c; border-right: 1px solid var(--border);
    display: flex; flex-direction: column; align-items: center; padding: 10px 0; gap: 8px;
    color: var(--dim);
  }
  .sp-rail .sp-tool-active {
    width: 24px; height: 24px; border-radius: 6px;
    background: rgba(37, 99, 235, 0.2); color: var(--ice);
    display: grid; place-items: center; border: 1px solid rgba(56, 189, 248, 0.35);
  }
  .sp-stage {
    position: relative; display: grid; place-items: center; padding: 18px;
    background-image: radial-gradient(rgba(255,255,255,0.05) 1px, transparent 1px);
    background-size: 14px 14px;
  }
  .sp-artboard {
    width: 100%; height: 100%; background: #fafafa; border-radius: 6px;
    position: relative; overflow: hidden;
    box-shadow: 0 10px 28px rgba(0,0,0,0.45);
  }
  .sp-cursor {
    position: absolute; right: 24px; bottom: 26px;
    display: inline-flex; align-items: center; gap: 4px;
    background: #2563eb; color: #fff; font-size: 10px; font-weight: 600;
    padding: 2px 7px; border-radius: 999px; box-shadow: 0 2px 8px rgba(37,99,235,0.5);
  }
  .sp-inspector {
    background: #14161c; border-left: 1px solid var(--border);
    padding: 10px; display: flex; flex-direction: column; gap: 8px;
  }
  .sp-wheel-mock {
    width: 56px; height: 56px; border-radius: 50%; margin: 2px auto;
    background: conic-gradient(red, yellow, lime, aqua, blue, magenta, red);
    display: grid; place-items: center;
  }
  .sp-wheel-inner {
    width: 34px; height: 34px; border-radius: 4px;
    background: linear-gradient(135deg, #fff, #2563eb 55%, #090d16);
    border: 2px solid #14161c;
  }
  .sp-layer-chip {
    background: #1d2029; border: 1px solid var(--border); border-radius: 6px;
    padding: 5px 7px; font-size: 10px; color: var(--muted);
    display: flex; justify-content: space-between; align-items: center;
  }
  .sp-layer-chip.active { border-color: var(--accent); color: var(--text); background: rgba(37, 99, 235, 0.14); }

  /* Gallery */
  .section { margin: 0 auto 56px; }
  .section-head {
    display: flex; justify-content: space-between; align-items: center;
    margin-bottom: 18px; gap: 12px; flex-wrap: wrap;
  }
  .section-head h2 {
    font-family: Archivo, Inter, sans-serif;
    font-size: 20px; letter-spacing: -0.01em;
    display: flex; align-items: center; gap: 10px;
  }
  .count-badge {
    font-family: "JetBrains Mono", monospace;
    font-size: 11px; color: var(--muted);
    background: var(--card); border: 1px solid var(--border);
    padding: 2px 8px; border-radius: 999px;
  }
  .grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(268px, 1fr));
    gap: 16px;
  }
  .card {
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: var(--radius-md);
    overflow: hidden;
    text-decoration: none;
    color: var(--text);
    display: flex; flex-direction: column;
    transition: transform .15s ease, border-color .15s ease, box-shadow .15s ease;
  }
  .card:hover {
    transform: translateY(-2px);
    border-color: var(--accent);
    box-shadow: 0 12px 32px rgba(0, 0, 0, 0.45);
  }
  .thumb {
    height: 158px;
    background-color: #181a20;
    background-image:
      linear-gradient(45deg, #1f222a 25%, transparent 25%),
      linear-gradient(-45deg, #1f222a 25%, transparent 25%),
      linear-gradient(45deg, transparent 75%, #1f222a 75%),
      linear-gradient(-45deg, transparent 75%, #1f222a 75%);
    background-size: 16px 16px;
    background-position: 0 0, 0 8px, 8px -8px, -8px 0;
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
    position: relative;
    padding: 10px;
    border-bottom: 1px solid var(--border);
  }
  .thumb img {
    width: 100%; height: 100%; object-fit: contain;
    border-radius: 4px;
    filter: drop-shadow(0 4px 12px rgba(0,0,0,0.45));
  }
  .live-pill {
    position: absolute; top: 10px; left: 10px; z-index: 2;
    background: rgba(12, 13, 16, 0.85); backdrop-filter: blur(6px);
    border: 1px solid rgba(56, 189, 248, 0.35); color: #e0f2fe;
    font-size: 11px; font-weight: 600; padding: 3px 9px; border-radius: 999px;
    display: inline-flex; align-items: center; gap: 6px;
    font-variant-numeric: tabular-nums;
  }
  .live-dot {
    width: 6px; height: 6px; border-radius: 50%; background: var(--emerald);
    box-shadow: 0 0 8px var(--emerald);
  }
  .priv-pill {
    position: absolute; top: 10px; right: 10px; z-index: 2;
    background: rgba(245, 158, 11, 0.16); backdrop-filter: blur(6px);
    border: 1px solid rgba(245, 158, 11, 0.45); color: #fcd34d;
    font-size: 11px; font-weight: 600; padding: 3px 8px; border-radius: 999px;
    display: inline-flex; align-items: center; gap: 4px;
  }
  .card-body { padding: 13px 15px; display: flex; flex-direction: column; gap: 6px; }
  .card-title { font-weight: 600; font-size: 14px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .card-meta {
    font-size: 12px; color: var(--muted);
    display: flex; align-items: center; justify-content: space-between; gap: 8px;
  }
  .dim-tag {
    font-family: "JetBrains Mono", monospace; font-size: 11px;
    background: var(--card); border: 1px solid var(--border);
    padding: 2px 6px; border-radius: 5px; color: var(--text);
  }

  /* Modals */
  .modal-backdrop {
    position: fixed; inset: 0; background: rgba(0,0,0,0.72); backdrop-filter: blur(4px);
    display: none; align-items: center; justify-content: center; z-index: 60; padding: 16px;
  }
  .modal-backdrop.open { display: flex; }
  .modal {
    background: var(--surface); border: 1px solid var(--border-strong); border-radius: var(--radius-lg);
    padding: 24px; width: min(560px, 100%);
    box-shadow: 0 24px 64px rgba(0,0,0,0.65);
  }
  .modal-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; }
  .modal-head h3 { font-family: Archivo, Inter, sans-serif; font-size: 18px; }
  .preset-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; margin-bottom: 16px; }
  .preset-btn {
    background: var(--card); border: 1px solid var(--border); border-radius: 10px;
    padding: 12px 14px; color: var(--text); text-align: left;
    display: flex; align-items: center; justify-content: space-between; gap: 12px;
    transition: border-color .15s ease, background .15s ease;
  }
  .preset-btn:hover { border-color: var(--accent); background: var(--card-hover); }
  .preset-btn strong { display: block; font-size: 13px; margin-bottom: 2px; }
  .preset-btn span { font-family: "JetBrains Mono", monospace; font-size: 11px; color: var(--muted); }
  .aspect-box {
    border: 1.5px solid var(--dim); border-radius: 3px; flex-shrink: 0;
    background: rgba(56, 189, 248, 0.08);
  }
  .preset-btn:hover .aspect-box { border-color: var(--ice); }
  .custom-row {
    display: flex; gap: 8px; align-items: center; flex-wrap: wrap;
    padding: 12px; background: var(--card); border: 1px solid var(--border); border-radius: 10px;
  }
  .custom-row input {
    width: 88px; padding: 7px 9px; border-radius: 6px; border: 1px solid var(--border-strong);
    background: var(--bg); color: var(--text); font-family: "JetBrains Mono", monospace; font-size: 12px;
  }
  .tabs { display: flex; gap: 6px; margin-bottom: 14px; background: var(--bg); padding: 4px; border-radius: 9px; border: 1px solid var(--border); }
  .tab-btn {
    flex: 1; background: transparent; border: 0; color: var(--muted);
    padding: 7px; border-radius: 6px; font-weight: 600; font-size: 13px;
    transition: background .15s ease, color .15s ease;
  }
  .tab-btn.active { color: var(--text); background: var(--card-hover); }
  .field { display: flex; flex-direction: column; gap: 5px; margin-bottom: 12px; }
  .field label { font-size: 12px; color: var(--muted); font-weight: 500; }
  .field input {
    padding: 9px 11px; border-radius: 8px; border: 1px solid var(--border-strong);
    background: var(--bg); color: var(--text); font-size: 14px;
  }
  .err-msg { color: #f87171; font-size: 12px; min-height: 16px; margin-bottom: 10px; }

  @media (max-width: 900px) {
    .hero { grid-template-columns: 1fr; padding: 28px 22px; }
    header { padding: 0 16px; }
    .nav-link { display: none; }
  }
  @media (max-width: 560px) {
    .preset-grid { grid-template-columns: 1fr; }
  }
  @media (prefers-reduced-motion: reduce) {
    *, *::before, *::after { transition: none !important; animation: none !important; }
  }
</style>
</head>
<body>
<header>
  <a class="brand" href="/">
    <div class="brand-mark">${svgIcon('snowflake', { size: 18, strokeWidth: 2 })}</div>
    <span>Glacier</span>
  </a>
  <nav class="nav-links" aria-label="Primary">
    <a class="nav-link" href="#jams">Art Jams</a>
    <a class="nav-link" href="/api/presets" target="_blank" rel="noopener">Brush API</a>
    <span id="auth-status" class="auth-pill">${svgIcon('user', { size: 13 })} <span>Anonymous</span></span>
    <button id="btn-signin" class="btn" onclick="openAuth('login')">${svgIcon('log-in', { size: 14 })} Sign in</button>
    <button id="btn-register" class="btn" onclick="openAuth('register')">Sign up</button>
    <button id="btn-signout" class="btn" style="display:none;" onclick="logout()">${svgIcon('log-out', { size: 14 })} Sign out</button>
    <button class="btn btn-primary" onclick="openPicker()">${svgIcon('plus', { size: 15 })} New canvas</button>
  </nav>
</header>

<main class="container">
  <section class="hero">
    <div>
      <div class="eyebrow">${svgIcon('sparkles', { size: 13 })} Real-Time Collaborative Canvas</div>
      <h1>Draw together, live on one shared canvas.</h1>
      <p>Sketch, ink, and paint with friends in real time. Powered by 27 layer blend modes, 26 brush presets, 20 pixel filters, and lossless undo history.</p>
      <div class="hero-actions">
        <button class="btn btn-primary" onclick="openPicker()">${svgIcon('brush', { size: 16 })} Start drawing</button>
        <a class="btn" href="/d/jam-sketch?w=1280&h=720">${svgIcon('users', { size: 16 })} Join Sketch Jam</a>
      </div>
      <div class="hero-specs">
        <span class="hero-spec">${svgIcon('layers', { size: 14 })} 27 Blend Modes</span>
        <span class="hero-spec">${svgIcon('wand-sparkles', { size: 14 })} 20 Filters</span>
        <span class="hero-spec">${svgIcon('palette', { size: 14 })} 26 Brush Presets</span>
        <span class="hero-spec">${svgIcon('download', { size: 14 })} PNG &amp; JPG Export</span>
      </div>
    </div>

    <div class="studio-preview" aria-hidden="true">
      <div class="sp-bar">
        <div class="sp-dots"><span></span><span></span><span></span></div>
        <span>Character Sketch Jam</span>
        <span>1280 × 720</span>
      </div>
      <div class="sp-body">
        <div class="sp-rail">
          <div class="sp-tool-active">${svgIcon('brush', { size: 13 })}</div>
          ${svgIcon('pencil', { size: 13 })}
          ${svgIcon('eraser', { size: 13 })}
          ${svgIcon('paint-bucket', { size: 13 })}
          ${svgIcon('pipette', { size: 13 })}
          ${svgIcon('square', { size: 13 })}
        </div>
        <div class="sp-stage">
          <div class="sp-artboard">
            <svg viewBox="0 0 240 150" width="100%" height="100%" preserveAspectRatio="xMidYMid slice">
              <defs>
                <linearGradient id="sky" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stop-color="#e0f2fe" />
                  <stop offset="100%" stop-color="#f8fafc" />
                </linearGradient>
              </defs>
              <rect width="240" height="150" fill="url(#sky)" />
              <path d="M18 118 Q 72 34, 126 90 T 224 44" fill="none" stroke="#2563eb" stroke-width="6" stroke-linecap="round" opacity="0.85" />
              <path d="M28 130 Q 95 62, 148 112 T 218 82" fill="none" stroke="#38bdf8" stroke-width="4" stroke-linecap="round" opacity="0.7" />
              <circle cx="176" cy="46" r="18" fill="#f59e0b" opacity="0.25" />
              <circle cx="176" cy="46" r="10" fill="#f59e0b" opacity="0.7" />
            </svg>
            <div class="sp-cursor">${svgIcon('brush', { size: 10 })} ArcticFox</div>
          </div>
        </div>
        <div class="sp-inspector">
          <div class="sp-wheel-mock"><div class="sp-wheel-inner"></div></div>
          <div class="sp-layer-chip active"><span>Ink Lineart</span>${svgIcon('eye', { size: 11 })}</div>
          <div class="sp-layer-chip"><span>Flat Colors</span>${svgIcon('eye', { size: 11 })}</div>
          <div class="sp-layer-chip"><span>Sketch</span>${svgIcon('lock', { size: 11 })}</div>
        </div>
      </div>
    </div>
  </section>

  <section class="section" id="jams">
    <div class="section-head">
      <h2>Shared Canvases &amp; Art Jams <span class="count-badge" id="board-count">0</span></h2>
      <button class="btn" onclick="openPicker()">${svgIcon('plus', { size: 15 })} New board</button>
    </div>
    <div class="grid" id="boards-grid"></div>
  </section>
</main>

<div class="modal-backdrop" id="picker-modal" role="dialog" aria-modal="true" aria-labelledby="picker-title">
  <div class="modal">
    <div class="modal-head">
      <h3 id="picker-title">Create a new canvas</h3>
      <button class="btn-icon" onclick="closePicker()" aria-label="Close dialog">${svgIcon('x', { size: 16 })}</button>
    </div>
    <div class="field">
      <label for="new-board-title">Canvas title</label>
      <input id="new-board-title" type="text" placeholder="Untitled Sketch" value="" />
    </div>
    <div class="preset-grid">
      <button class="preset-btn" onclick="createBoard(1920,1080,'Landscape Board')">
        <div><strong>Landscape</strong><span>1920 × 1080</span></div>
        <div class="aspect-box" style="width:32px;height:18px;"></div>
      </button>
      <button class="preset-btn" onclick="createBoard(1080,1920,'Vertical Board')">
        <div><strong>Vertical</strong><span>1080 × 1920</span></div>
        <div class="aspect-box" style="width:16px;height:28px;"></div>
      </button>
      <button class="preset-btn" onclick="createBoard(800,600,'Small Sketch')">
        <div><strong>Small Sketch</strong><span>800 × 600</span></div>
        <div class="aspect-box" style="width:26px;height:20px;"></div>
      </button>
      <button class="preset-btn" onclick="createBoard(1280,720,'HD Studio')">
        <div><strong>HD Canvas</strong><span>1280 × 720</span></div>
        <div class="aspect-box" style="width:28px;height:16px;"></div>
      </button>
      <button class="preset-btn" onclick="createBoard(3840,2160,'High-Res Landscape')">
        <div><strong>4K Landscape</strong><span>3840 × 2160</span></div>
        <div class="aspect-box" style="width:34px;height:19px;"></div>
      </button>
      <button class="preset-btn" onclick="createBoard(2048,2048,'Square Canvas')">
        <div><strong>Square</strong><span>2048 × 2048</span></div>
        <div class="aspect-box" style="width:22px;height:22px;"></div>
      </button>
    </div>
    <div class="custom-row">
      <span style="font-size:12px;color:var(--muted);font-weight:600;">Custom size</span>
      <input type="number" id="cw" value="1280" min="64" max="4096" aria-label="Custom width" />
      <span style="color:var(--dim);">×</span>
      <input type="number" id="ch" value="720" min="64" max="4096" aria-label="Custom height" />
      <button class="btn btn-primary" style="margin-left:auto;" onclick="createBoard(+cw.value,+ch.value,'Custom Board')">Create canvas</button>
    </div>
    <div style="margin-top:14px;padding-top:14px;border-top:1px solid var(--border);display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
      <label style="display:inline-flex;align-items:center;gap:8px;font-size:13px;cursor:pointer;">
        <input type="checkbox" id="chk-private-board" />
        ${svgIcon('lock', { size: 14 })}
        <span>Private board (only you &amp; invited accounts)</span>
      </label>
      <span id="private-hint" style="font-size:12px;color:var(--muted);"></span>
    </div>
  </div>
</div>

<div class="modal-backdrop" id="auth-modal" role="dialog" aria-modal="true" aria-labelledby="auth-title">
  <div class="modal" style="width:min(410px,100%);">
    <div class="modal-head">
      <h3 id="auth-title">Sign in to Glacier</h3>
      <button class="btn-icon" onclick="closeAuth()" aria-label="Close dialog">${svgIcon('x', { size: 16 })}</button>
    </div>
    <div class="tabs">
      <button id="tab-login" class="tab-btn active" onclick="setAuthMode('login')">Sign in</button>
      <button id="tab-register" class="tab-btn" onclick="setAuthMode('register')">Create account</button>
    </div>
    <div class="field">
      <label for="auth-username">Username</label>
      <input id="auth-username" type="text" placeholder="e.g. arctic_fox" autocomplete="username" />
    </div>
    <div class="field" id="displayname-row" style="display:none;">
      <label for="auth-displayname">Display name (optional)</label>
      <input id="auth-displayname" type="text" placeholder="Arctic Fox" />
    </div>
    <div class="field">
      <label for="auth-password">Password</label>
      <input id="auth-password" type="password" placeholder="At least 6 characters" autocomplete="current-password" onkeydown="if(event.key==='Enter')submitAuth()" />
    </div>
    <div id="auth-err" class="err-msg" role="alert"></div>
    <button id="auth-submit" class="btn btn-primary" style="width:100%;" onclick="submitAuth()">Sign in</button>
  </div>
</div>

<script>
const ICONS = ${CLIENT_ICONS_JSON};
function iconSvg(name, size = 14) {
  return '<svg class="icon" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">' + (ICONS[name] || '') + '</svg>';
}

let currentUser = null;
let authMode = 'login';

function openPicker() {
  updatePrivateToggleState();
  document.getElementById('picker-modal').classList.add('open');
}
function closePicker() { document.getElementById('picker-modal').classList.remove('open'); }

function updatePrivateToggleState() {
  const chk = document.getElementById('chk-private-board');
  const hint = document.getElementById('private-hint');
  if (currentUser) {
    chk.disabled = false;
    hint.textContent = 'Signed in as @' + currentUser.username;
  } else {
    chk.checked = false;
    chk.disabled = true;
    hint.innerHTML = '<a href="#" style="color:var(--ice);text-decoration:none;font-weight:600;" onclick="event.preventDefault();closePicker();openAuth(\\'login\\')">Sign in</a> for private boards';
  }
}

function openAuth(mode = 'login') {
  setAuthMode(mode);
  document.getElementById('auth-err').textContent = '';
  document.getElementById('auth-modal').classList.add('open');
}
function closeAuth() { document.getElementById('auth-modal').classList.remove('open'); }
function setAuthMode(mode) {
  authMode = mode;
  document.getElementById('tab-login').classList.toggle('active', mode === 'login');
  document.getElementById('tab-register').classList.toggle('active', mode === 'register');
  document.getElementById('displayname-row').style.display = mode === 'register' ? 'flex' : 'none';
  document.getElementById('auth-title').textContent = mode === 'register' ? 'Create Glacier Account' : 'Sign in to Glacier';
  document.getElementById('auth-submit').textContent = mode === 'register' ? 'Create account' : 'Sign in';
  document.getElementById('auth-err').textContent = '';
}

async function submitAuth() {
  const username = document.getElementById('auth-username').value.trim();
  const password = document.getElementById('auth-password').value;
  const displayName = document.getElementById('auth-displayname').value.trim();
  const url = authMode === 'register' ? '/api/auth/register' : '/api/auth/login';
  const res = await fetch(url, {
    method: 'POST',
    headers: {'Content-Type':'application/json'},
    body: JSON.stringify({ username, password, displayName: displayName || undefined })
  });
  const data = await res.json();
  if (!res.ok) {
    document.getElementById('auth-err').textContent = data.error || 'Authentication failed';
    return;
  }
  currentUser = data.user;
  closeAuth();
  renderAuthHeader();
  loadBoards();
}

async function logout() {
  await fetch('/api/auth/logout', { method: 'POST' });
  currentUser = null;
  renderAuthHeader();
  loadBoards();
}

function renderAuthHeader() {
  const st = document.getElementById('auth-status');
  const bIn = document.getElementById('btn-signin');
  const bReg = document.getElementById('btn-register');
  const bOut = document.getElementById('btn-signout');
  if (currentUser) {
    st.innerHTML = iconSvg('user', 13) + '<span>@' + escapeHtml(currentUser.username) + '</span>';
    bIn.style.display = 'none';
    bReg.style.display = 'none';
    bOut.style.display = 'inline-flex';
  } else {
    st.innerHTML = iconSvg('user', 13) + '<span>Anonymous</span>';
    bIn.style.display = 'inline-flex';
    bReg.style.display = 'inline-flex';
    bOut.style.display = 'none';
  }
  updatePrivateToggleState();
}

async function loadMe() {
  const res = await fetch('/api/auth/me');
  const data = await res.json();
  currentUser = data.user || null;
  renderAuthHeader();
}

async function createBoard(w, h, fallbackTitle) {
  const customTitle = document.getElementById('new-board-title').value.trim();
  const title = customTitle || fallbackTitle;
  const isPrivate = document.getElementById('chk-private-board').checked;
  const res = await fetch('/api/boards', {
    method: 'POST',
    headers: {'Content-Type':'application/json'},
    body: JSON.stringify({ width: w, height: h, title, isPrivate })
  });
  const data = await res.json();
  if (!res.ok) {
    alert(data.error || 'Could not create board');
    return;
  }
  location.href = '/d/' + encodeURIComponent(data.board.id);
}

async function loadBoards() {
  const res = await fetch('/api/boards');
  const data = await res.json();
  document.getElementById('board-count').textContent = String(data.boards.length);
  const grid = document.getElementById('boards-grid');
  grid.innerHTML = data.boards.map(b => \`
    <a class="card" href="/d/\${encodeURIComponent(b.id)}">
      <div class="thumb">
        <span class="live-pill"><span class="live-dot"></span> \${b.liveUsers} live</span>
        \${b.isPrivate ? '<span class="priv-pill">' + iconSvg('lock', 11) + ' Private</span>' : ''}
        <img src="/api/boards/\${encodeURIComponent(b.id)}/export.png?t=\${Date.now()}" alt="\${escapeHtml(b.title)}" />
      </div>
      <div class="card-body">
        <div class="card-title">\${escapeHtml(b.title)}</div>
        <div class="card-meta">
          <span>\${b.layers} layer\${b.layers === 1 ? '' : 's'} · rev \${b.revision}\${b.ownerUsername ? ' · @' + escapeHtml(b.ownerUsername) : ''}</span>
          <span class="dim-tag">\${b.width}×\${b.height}</span>
        </div>
      </div>
    </a>
  \`).join('');
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { closePicker(); closeAuth(); }
});

loadMe().then(loadBoards);
</script>
</body>
</html>
`;

export const STUDIO_HTML = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no" />
<title>Studio | Glacier</title>
${SHARED_FONT_HEAD}
<style>
  :root {
    --top-bar-height: 46px;
    --right-menu-width: 296px;
    --left-rail-width: 50px;
    --bg: #0c0d10;
    --chrome: #14161b;
    --panel: #191c23;
    --card: #20242d;
    --card-hover: #282d38;
    --border: #262a34;
    --border-strong: #353b4a;
    --text: #f3f4f6;
    --muted: #9ca3af;
    --dim: #6b7280;
    --accent: #2563eb;
    --accent-hover: #3b82f6;
    --ice: #38bdf8;
    --amber: #f59e0b;
    --danger: #ef4444;
  }
  * { box-sizing: border-box; margin: 0; padding: 0; user-select: none; }
  html, body {
    width: 100%; height: 100%; overflow: hidden;
    background: var(--bg); color: var(--text);
    font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    font-size: 12px;
    -webkit-font-smoothing: antialiased;
  }
  button, select, input { font-family: inherit; }
  button { cursor: pointer; }
  button:focus-visible, input:focus-visible, select:focus-visible {
    outline: 2px solid var(--ice);
    outline-offset: 1px;
  }
  .icon { display: block; flex-shrink: 0; }

  /* Top Studio Bar */
  .topbar {
    height: var(--top-bar-height);
    background: var(--chrome);
    border-bottom: 1px solid var(--border);
    display: flex; align-items: center; justify-content: space-between;
    padding: 0 10px; gap: 8px;
  }
  .top-group { display: flex; align-items: center; gap: 4px; flex-shrink: 0; }
  .top-sep { width: 1px; height: 20px; background: var(--border); margin: 0 3px; flex-shrink: 0; }
  .logo-btn {
    width: 30px; height: 30px; border-radius: 8px; flex-shrink: 0;
    background: linear-gradient(135deg, #38bdf8, #2563eb); color: #fff;
    display: grid; place-items: center; text-decoration: none;
    transition: transform .12s ease;
  }
  .logo-btn:hover { transform: scale(1.04); }
  .tbtn {
    background: transparent; border: 1px solid transparent; color: var(--muted);
    height: 30px; padding: 0 8px; border-radius: 7px; font-size: 12px; font-weight: 500;
    display: inline-flex; align-items: center; gap: 5px; white-space: nowrap; flex-shrink: 0;
    transition: background .15s ease, color .15s ease, border-color .15s ease;
  }
  .tbtn:hover { background: var(--card); border-color: var(--border); color: var(--text); }
  .tbtn.icon-only { width: 28px; padding: 0; justify-content: center; }
  .tbtn[aria-pressed="true"] {
    background: rgba(37, 99, 235, 0.2); border-color: rgba(56, 189, 248, 0.45); color: #e0f2fe;
  }
  .tbtn.primary {
    background: var(--accent); border-color: var(--accent); color: #fff; font-weight: 600; padding: 0 10px;
  }
  .tbtn.primary:hover { background: var(--accent-hover); border-color: var(--accent-hover); }

  .export-wrap { position: relative; flex-shrink: 0; }
  .export-menu {
    position: absolute; top: calc(100% + 6px); left: 0; min-width: 152px;
    background: var(--panel); border: 1px solid var(--border-strong); border-radius: 10px;
    padding: 5px; display: none; flex-direction: column; gap: 2px; z-index: 80;
    box-shadow: 0 14px 36px rgba(0,0,0,0.55);
  }
  .export-menu.open { display: flex; }
  .export-item {
    background: transparent; border: 0; color: var(--text); text-align: left;
    padding: 7px 10px; border-radius: 6px; font-size: 12px; font-weight: 500;
    display: flex; align-items: center; gap: 8px; white-space: nowrap;
  }
  .export-item:hover { background: var(--card-hover); }

  .title-cluster {
    display: flex; align-items: center; gap: 6px; min-width: 0; flex: 0 1 220px;
    background: var(--panel); border: 1px solid var(--border); border-radius: 8px;
    padding: 2px 8px 2px 4px;
  }
  .board-title {
    background: transparent; border: 1px solid transparent; color: var(--text);
    padding: 3px 6px; border-radius: 5px; text-align: center;
    min-width: 72px; width: 100%; font-weight: 600; font-size: 12px; user-select: text;
    overflow: hidden; text-overflow: ellipsis;
  }
  .board-title:hover, .board-title:focus { background: var(--bg); border-color: var(--border-strong); outline: none; }
  .dim-badge {
    font-family: "JetBrains Mono", monospace; font-size: 10px; color: var(--muted);
    padding-left: 6px; border-left: 1px solid var(--border); white-space: nowrap; flex-shrink: 0;
  }
  .zoom-pill {
    font-family: "JetBrains Mono", monospace; font-size: 11px; color: var(--text);
    background: var(--panel); border: 1px solid var(--border); border-radius: 6px;
    height: 28px; padding: 0 7px; min-width: 48px; text-align: center;
    font-variant-numeric: tabular-nums; white-space: nowrap; flex-shrink: 0;
  }
  .zoom-pill:hover { background: var(--card); border-color: var(--border-strong); }

  .pill {
    background: var(--panel); border: 1px solid var(--border); border-radius: 999px;
    height: 28px; padding: 0 9px; font-size: 11px; color: var(--text);
    display: inline-flex; align-items: center; gap: 5px; font-weight: 500;
    white-space: nowrap; flex-shrink: 0;
  }
  button.pill:hover { background: var(--card); border-color: var(--border-strong); }

  /* Workspace */
  .workspace {
    display: flex; height: calc(100vh - var(--top-bar-height)); width: 100vw; position: relative;
  }

  /* Left Tool Rail */
  .tool-rail {
    width: var(--left-rail-width); background: var(--chrome); border-right: 1px solid var(--border);
    display: flex; flex-direction: column; align-items: center;
    padding: 8px 0; gap: 3px; overflow-y: auto; flex-shrink: 0;
  }
  .tool-sep { width: 24px; height: 1px; background: var(--border); margin: 4px 0; }
  .tool-btn {
    width: 36px; height: 34px; border-radius: 8px; border: 1px solid transparent;
    background: transparent; color: var(--muted);
    display: grid; place-items: center; position: relative;
    transition: background .15s ease, color .15s ease, border-color .15s ease;
  }
  .tool-btn:hover { background: var(--card); color: var(--text); }
  .tool-btn.active {
    background: rgba(37, 99, 235, 0.22);
    border-color: rgba(56, 189, 248, 0.5);
    color: #fff;
  }
  .tool-btn.active::before {
    content: ""; position: absolute; left: -6px; top: 7px; bottom: 7px;
    width: 3px; border-radius: 0 3px 3px 0; background: var(--ice);
  }

  /* Viewport */
  .viewport-wrap {
    flex: 1; position: relative; overflow: hidden;
    background-color: #0b0c0f;
    background-image: radial-gradient(rgba(255,255,255,0.045) 1px, transparent 1px);
    background-size: 20px 20px;
    display: flex; flex-direction: column;
  }
  .canvas-stage {
    flex: 1; position: relative; overflow: hidden; cursor: crosshair; touch-action: none;
  }
  .canvas-stage.panning { cursor: grab; }
  .canvas-stage.panning:active { cursor: grabbing; }
  .canvas-stage.moving { cursor: move; }
  .canvas-stage.eyedrop { cursor: copy; }

  #canvas-checker {
    position: absolute; top: 0; left: 0; transform-origin: 0 0; pointer-events: none;
    background-color: #ffffff;
    background-image:
      linear-gradient(45deg, #e5e7eb 25%, transparent 25%),
      linear-gradient(-45deg, #e5e7eb 25%, transparent 25%),
      linear-gradient(45deg, transparent 75%, #e5e7eb 75%),
      linear-gradient(-45deg, transparent 75%, #e5e7eb 75%);
    background-size: 16px 16px;
    background-position: 0 0, 0 8px, 8px -8px, -8px 0;
    box-shadow: 0 22px 64px rgba(0,0,0,0.72), 0 0 0 1px rgba(255,255,255,0.08);
  }
  #display-canvas, #preview-canvas {
    position: absolute; top: 0; left: 0; transform-origin: 0 0;
  }
  #preview-canvas { pointer-events: none; }

  .brush-cursor {
    position: absolute; pointer-events: none; border-radius: 50%;
    border: 1.5px solid rgba(255,255,255,0.85);
    box-shadow: 0 0 0 1px rgba(0,0,0,0.65);
    transform: translate(-50%, -50%);
    display: none; z-index: 8;
  }

  .cursor-layer { position: absolute; inset: 0; pointer-events: none; overflow: hidden; z-index: 9; }
  .remote-cursor {
    position: absolute; transform: translate(-2px, -2px);
    display: flex; align-items: center; gap: 5px; pointer-events: none;
  }
  .remote-cursor-dot { width: 10px; height: 10px; border-radius: 50%; border: 2px solid #fff; box-shadow: 0 1px 4px rgba(0,0,0,0.5); }
  .remote-cursor-name {
    padding: 2px 7px; border-radius: 999px; font-size: 10px; font-weight: 600; color: #fff; white-space: nowrap;
    box-shadow: 0 2px 6px rgba(0,0,0,0.35);
  }

  /* Bottom HUD */
  .hud-bottom {
    position: absolute; left: 12px; bottom: 12px;
    display: flex; align-items: center; gap: 6px; z-index: 15;
  }
  .hud-pill {
    background: rgba(20, 22, 27, 0.9); backdrop-filter: blur(10px);
    border: 1px solid var(--border-strong); border-radius: 999px;
    height: 30px; padding: 0 11px; font-size: 11px; color: var(--text);
    display: inline-flex; align-items: center; gap: 6px; font-weight: 500;
    font-variant-numeric: tabular-nums;
  }
  button.hud-pill:hover { background: var(--card); border-color: #4b5563; }
  .unread-dot { width: 7px; height: 7px; border-radius: 50%; background: var(--ice); display: none; }
  .unread-dot.show { display: inline-block; }

  .chat-drawer {
    position: absolute; left: 12px; bottom: 50px; width: 280px; max-height: 260px;
    background: rgba(20, 22, 27, 0.96); backdrop-filter: blur(12px);
    border: 1px solid var(--border-strong); border-radius: 12px;
    display: none; flex-direction: column; z-index: 20; overflow: hidden;
    box-shadow: 0 16px 40px rgba(0,0,0,0.55);
  }
  .chat-drawer.open { display: flex; }
  .chat-head {
    padding: 8px 12px; border-bottom: 1px solid var(--border);
    display: flex; align-items: center; justify-content: space-between; font-weight: 600; font-size: 12px;
  }
  .chat-msgs { flex: 1; overflow-y: auto; padding: 10px; display: flex; flex-direction: column; gap: 6px; max-height: 175px; user-select: text; }
  .chat-line { font-size: 12px; line-height: 1.4; word-break: break-word; }
  .chat-input-row { display: flex; border-top: 1px solid var(--border); background: var(--bg); }
  .chat-input-row input { flex: 1; background: transparent; border: 0; color: var(--text); padding: 8px 10px; outline: none; font-size: 12px; user-select: text; }

  /* Right Inspector */
  .sidebar {
    width: var(--right-menu-width); background: var(--chrome); border-left: 1px solid var(--border);
    display: flex; flex-direction: column; overflow: hidden; flex-shrink: 0;
    transition: width .18s ease, opacity .18s ease;
  }
  .sidebar.collapsed { width: 0; border-left: 0; opacity: 0; pointer-events: none; }

  .panel-section { padding: 12px; border-bottom: 1px solid var(--border); }
  .color-layout { display: flex; gap: 12px; align-items: flex-start; }
  .wheel-wrap { position: relative; width: 148px; height: 148px; flex-shrink: 0; }
  #color-wheel {
    width: 148px; height: 148px; display: block;
    cursor: crosshair; touch-action: none; border-radius: 50%;
  }
  .color-meta { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 8px; }
  .swatch-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
  .swatch-box { position: relative; width: 38px; height: 34px; }
  .swatch {
    width: 24px; height: 24px; border-radius: 6px;
    border: 2px solid #fff; box-shadow: 0 2px 6px rgba(0,0,0,0.45);
    position: absolute; cursor: pointer;
  }
  .swatch.primary { top: 0; left: 0; z-index: 2; }
  .swatch.secondary { bottom: 0; right: 0; z-index: 1; border-color: #d1d5db; }
  .hex-input {
    width: 100%; background: var(--bg); border: 1px solid var(--border-strong); border-radius: 6px;
    color: var(--text); padding: 5px 8px; font-family: "JetBrains Mono", monospace; font-size: 11px;
    user-select: text;
  }
  .quick-swatches {
    display: grid; grid-template-columns: repeat(4, 1fr); gap: 5px;
  }
  .qswatch {
    height: 18px; border-radius: 4px; border: 1px solid rgba(255,255,255,0.16);
    padding: 0; transition: transform .1s ease;
  }
  .qswatch:hover { transform: scale(1.1); border-color: #fff; }
  .hsv-readout {
    font-family: "JetBrains Mono", monospace; font-size: 10px; color: var(--muted);
    font-variant-numeric: tabular-nums;
  }

  /* Brush / Presets Tabs */
  .insp-tabs {
    display: grid; grid-template-columns: 1fr 1fr; gap: 4px;
    padding: 6px 12px; border-bottom: 1px solid var(--border); background: var(--panel);
  }
  .insp-tab {
    height: 28px; border-radius: 6px; border: 1px solid transparent; background: transparent;
    color: var(--muted); font-size: 12px; font-weight: 600;
    display: inline-flex; align-items: center; justify-content: center; gap: 6px;
  }
  .insp-tab:hover { color: var(--text); }
  .insp-tab.active { background: var(--card); border-color: var(--border-strong); color: var(--text); }

  .brush-pane { padding: 10px 12px; border-bottom: 1px solid var(--border); }
  .brush-pane.hidden, .presets-pane.hidden { display: none; }
  .presets-pane {
    padding: 8px 12px; border-bottom: 1px solid var(--border);
    max-height: 224px; overflow-y: auto;
  }

  .slots { display: grid; grid-template-columns: repeat(6, 1fr); gap: 5px; margin-bottom: 10px; }
  .slot-btn {
    height: 26px; border-radius: 6px; border: 1px solid var(--border); background: var(--panel);
    color: var(--muted); font-weight: 600; font-size: 11px;
    transition: border-color .15s ease, color .15s ease, background .15s ease;
  }
  .slot-btn:hover { color: var(--text); border-color: var(--border-strong); }
  .slot-btn.active { border-color: var(--ice); background: rgba(37, 99, 235, 0.22); color: #fff; }

  .slider-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin: 5px 0; }
  .slider-row label { width: 62px; color: var(--muted); font-size: 11px; font-weight: 500; }
  .slider-row input[type=range] {
    flex: 1; accent-color: var(--ice); height: 4px; cursor: pointer;
  }
  .slider-row span {
    width: 30px; text-align: right; font-family: "JetBrains Mono", monospace;
    font-size: 11px; color: var(--text); font-variant-numeric: tabular-nums;
  }

  .preset-search {
    width: 100%; margin-bottom: 8px; padding: 6px 8px; border-radius: 6px;
    border: 1px solid var(--border-strong); background: var(--bg); color: var(--text); font-size: 11px;
    user-select: text;
  }
  .preset-cat {
    font-size: 10px; text-transform: uppercase; letter-spacing: 0.06em;
    color: var(--dim); margin: 8px 0 4px; font-weight: 700;
  }
  .preset-list { display: grid; grid-template-columns: repeat(2, 1fr); gap: 4px; }
  .preset-item {
    background: var(--panel); border: 1px solid var(--border); border-radius: 6px;
    padding: 6px 8px; color: var(--muted); text-align: left; font-size: 11px;
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  }
  .preset-item:hover { color: var(--text); border-color: var(--border-strong); }
  .preset-item.active { border-color: var(--ice); background: rgba(37, 99, 235, 0.2); color: #fff; font-weight: 600; }

  /* Layers Panel */
  .layers-panel { flex: 1; display: flex; flex-direction: column; overflow: hidden; min-height: 180px; }
  .layers-head { padding: 10px 12px 8px; display: flex; flex-direction: column; gap: 8px; border-bottom: 1px solid var(--border); }
  .layers-title-row { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
  .layers-title { display: inline-flex; align-items: center; gap: 6px; font-weight: 600; font-size: 12px; }
  .layers-actions { display: grid; grid-template-columns: repeat(7, 1fr); gap: 4px; }
  .lbtn {
    background: var(--panel); border: 1px solid var(--border); color: var(--muted);
    border-radius: 6px; height: 26px; padding: 0 7px; font-size: 11px; font-weight: 500;
    display: inline-flex; align-items: center; justify-content: center; gap: 4px;
    transition: background .15s ease, color .15s ease, border-color .15s ease;
  }
  .lbtn:hover { background: var(--card-hover); border-color: var(--border-strong); color: var(--text); }
  .lbtn.danger:hover { border-color: var(--danger); color: #fca5a5; }
  .lbtn[aria-pressed="true"] {
    background: rgba(37, 99, 235, 0.22); border-color: rgba(56, 189, 248, 0.5); color: #e0f2fe;
  }
  .layer-flags { display: flex; gap: 5px; align-items: center; }

  .layers-list { flex: 1; overflow-y: auto; padding: 8px; display: flex; flex-direction: column; gap: 5px; }
  .layer-row {
    background: var(--panel); border: 1px solid var(--border); border-radius: 8px;
    padding: 7px 9px; display: flex; align-items: center; justify-content: space-between; gap: 8px; cursor: pointer;
    transition: background .12s ease, border-color .12s ease;
  }
  .layer-row:hover { background: var(--card); border-color: var(--border-strong); }
  .layer-row.active { border-color: var(--ice); background: rgba(37, 99, 235, 0.14); }
  .layer-info { min-width: 0; flex: 1; }
  .layer-name {
    font-weight: 600; font-size: 12px; display: flex; align-items: center; gap: 5px;
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  }
  .layer-sub { font-size: 10px; color: var(--muted); margin-top: 2px; font-variant-numeric: tabular-nums; }

  /* Modals & Toast */
  .modal-bg {
    position: fixed; inset: 0; background: rgba(0,0,0,0.7); backdrop-filter: blur(4px);
    display: none; align-items: center; justify-content: center; z-index: 100; padding: 16px;
  }
  .modal-bg.open { display: flex; }
  .modal {
    background: var(--panel); border: 1px solid var(--border-strong); border-radius: 14px;
    padding: 20px; width: min(440px, 100%); box-shadow: 0 24px 64px rgba(0,0,0,0.65);
  }
  .modal h3 { font-family: Archivo, Inter, sans-serif; font-size: 16px; }
  .toast {
    position: fixed; bottom: 56px; left: 50%; transform: translateX(-50%);
    background: #181c24; border: 1px solid var(--ice); color: #fff;
    padding: 8px 14px; border-radius: 9px; font-size: 12px; font-weight: 500;
    display: none; z-index: 200; box-shadow: 0 10px 28px rgba(0,0,0,0.5);
  }
  select, input[type=text], input[type=password] {
    background: var(--bg); color: var(--text); border: 1px solid var(--border-strong);
    border-radius: 6px; padding: 5px 8px; font-size: 11px; user-select: text;
  }
  .kbd {
    font-family: "JetBrains Mono", monospace; font-size: 10px;
    background: var(--bg); border: 1px solid var(--border-strong);
    border-radius: 4px; padding: 2px 6px; color: var(--text);
  }
  .shortcut-row {
    display: flex; justify-content: space-between; align-items: center;
    padding: 6px 0; border-bottom: 1px solid var(--border); font-size: 12px;
  }
  .shortcut-row:last-child { border-bottom: 0; }

  @media (max-width: 1180px) {
    .dim-badge { display: none; }
    #studio-account-pill { display: none; }
  }
  @media (max-width: 820px) {
    :root { --right-menu-width: 256px; }
    #xp-readout { display: none; }
  }
  @media (prefers-reduced-motion: reduce) {
    *, *::before, *::after { transition: none !important; animation: none !important; }
  }
</style>
</head>
<body>
<header class="topbar">
  <div class="top-group">
    <a class="logo-btn" href="/" title="Glacier Home" aria-label="Back to Glacier Home">${svgIcon('snowflake', { size: 17, strokeWidth: 2 })}</a>
    <div class="top-sep"></div>
    <button class="tbtn icon-only" onclick="sendOp({op:'undo',drawing_id:boardId})" title="Undo (Ctrl+Z)" aria-label="Undo">${svgIcon('undo-2', { size: 15 })}</button>
    <button class="tbtn icon-only" onclick="sendOp({op:'redo',drawing_id:boardId})" title="Redo (Ctrl+Shift+Z)" aria-label="Redo">${svgIcon('redo-2', { size: 15 })}</button>
    <div class="top-sep"></div>
    <button class="tbtn" onclick="openFilters()">${svgIcon('wand-sparkles', { size: 14 })} Filters</button>
    <div class="export-wrap" id="export-wrap">
      <button class="tbtn" id="btn-export-menu" aria-expanded="false" aria-haspopup="menu" onclick="toggleExportMenu(event)">${svgIcon('download', { size: 14 })} Export ${svgIcon('chevron-down', { size: 12 })}</button>
      <div class="export-menu" id="export-menu" role="menu">
        <button class="export-item" role="menuitem" onclick="closeExportMenu();exportPng()">${svgIcon('image', { size: 14 })} Export as PNG</button>
        <button class="export-item" role="menuitem" onclick="closeExportMenu();exportJpg()">${svgIcon('image', { size: 14 })} Export as JPG</button>
      </div>
    </div>
  </div>

  <div class="title-cluster">
    <span id="priv-badge" style="display:none;color:var(--amber);padding-left:4px;flex-shrink:0;" title="Private board">${svgIcon('lock', { size: 13 })}</span>
    <input id="board-title" class="board-title" value="New board" aria-label="Board title" onchange="sendOp({op:'updateTitle',drawing_id:boardId,title:this.value})" />
    <span id="board-dims" class="dim-badge">—</span>
  </div>

  <div class="top-group">
    <button class="tbtn icon-only" onclick="setZoom(view.scale/1.2)" title="Zoom out" aria-label="Zoom out">${svgIcon('zoom-out', { size: 15 })}</button>
    <button class="zoom-pill" id="zoom-readout" onclick="setZoom(1)" title="Reset to 100%">100%</button>
    <button class="tbtn icon-only" onclick="setZoom(view.scale*1.2)" title="Zoom in" aria-label="Zoom in">${svgIcon('zoom-in', { size: 15 })}</button>
    <button class="tbtn icon-only" onclick="fitView()" title="Fit canvas to screen" aria-label="Fit view">${svgIcon('maximize-2', { size: 14 })}</button>
    <button class="tbtn icon-only" id="btn-grayscale" aria-pressed="false" onclick="toggleGrayscale()" title="Toggle grayscale value check" aria-label="Grayscale preview">${svgIcon('contrast', { size: 15 })}</button>
    <div class="top-sep"></div>
    <span class="pill" id="user-count" title="Live collaborators">${svgIcon('users', { size: 13 })} <span>1</span></span>
    <span class="pill" id="studio-account-pill">${svgIcon('user', { size: 13 })} <span>Anonymous</span></span>
    <button class="tbtn" id="studio-auth-btn" onclick="openStudioAuth()">Sign in</button>
    <button class="tbtn" id="studio-access-btn" style="display:none;" onclick="openAccessModal()">${svgIcon('lock', { size: 13 })} Access</button>
    <button class="tbtn icon-only" onclick="openShortcuts()" title="Keyboard shortcuts (?)" aria-label="Keyboard shortcuts">${svgIcon('keyboard', { size: 15 })}</button>
    <button class="tbtn icon-only" id="btn-toggle-sidebar" aria-pressed="true" onclick="toggleSidebar()" title="Toggle inspector (Tab)" aria-label="Toggle inspector">${svgIcon('panel-right', { size: 15 })}</button>
    <button class="tbtn primary" onclick="copyShareLink()">${svgIcon('share-2', { size: 14 })} Share</button>
  </div>
</header>

<div class="workspace">
  <aside class="tool-rail" id="tool-rail" aria-label="Drawing tools"></aside>

  <main class="viewport-wrap">
    <div class="canvas-stage" id="canvas-stage">
      <div id="canvas-checker"></div>
      <canvas id="display-canvas"></canvas>
      <canvas id="preview-canvas"></canvas>
      <div class="brush-cursor" id="brush-cursor"></div>
      <div class="cursor-layer" id="cursor-layer"></div>
    </div>

    <div class="chat-drawer" id="chat-drawer">
      <div class="chat-head">
        <span>Studio Chat</span>
        <button class="lbtn" onclick="toggleChat()" aria-label="Close chat">${svgIcon('x', { size: 13 })}</button>
      </div>
      <div class="chat-msgs" id="chat-msgs"></div>
      <div class="chat-input-row">
        <input id="chat-input" type="text" placeholder="Message collaborators..." onkeydown="if(event.key==='Enter')sendChat()" />
        <button class="tbtn" onclick="sendChat()" aria-label="Send message">${svgIcon('send', { size: 14 })}</button>
      </div>
    </div>

    <div class="hud-bottom">
      <button class="hud-pill" onclick="toggleChat()" aria-label="Toggle studio chat">
        ${svgIcon('message-square', { size: 13 })}
        <span>Chat</span>
        <span class="unread-dot" id="chat-unread"></span>
      </button>
      <span class="hud-pill" id="tool-readout">${svgIcon('brush', { size: 13 })} <span>Brush (B)</span></span>
      <span class="hud-pill" id="xp-readout">Lvl 1 · 0/150 XP</span>
    </div>
  </main>

  <aside class="sidebar" id="studio-sidebar" aria-label="Color, brush, and layer inspector">
    <div class="panel-section">
      <div class="color-layout">
        <div class="wheel-wrap">
          <canvas id="color-wheel" width="296" height="296" tabindex="0" role="application" aria-label="HSV Color Wheel — drag ring for hue, drag center square for saturation and brightness"></canvas>
        </div>
        <div class="color-meta">
          <div class="swatch-row">
            <div class="swatch-box">
              <div id="swatch-primary" class="swatch primary" style="background:#1679ea" onclick="swapColors()" title="Primary color"></div>
              <div id="swatch-secondary" class="swatch secondary" style="background:#ffffff" onclick="swapColors()" title="Secondary color"></div>
            </div>
            <button class="lbtn" onclick="swapColors()" title="Swap primary & secondary colors (X)" aria-label="Swap colors">${svgIcon('arrow-left-right', { size: 13 })}</button>
          </div>
          <input id="hex-input" class="hex-input" value="#1679ea" aria-label="Hex color" onchange="setHexColor(this.value)" />
          <div class="hsv-readout" id="hsv-readout">H 212° S 85% V 92%</div>
          <div class="quick-swatches" id="quick-swatches" aria-label="Quick color palette"></div>
        </div>
      </div>
    </div>

    <div class="insp-tabs" role="tablist">
      <button class="insp-tab active" id="tab-btn-brush" role="tab" aria-selected="true" onclick="setInspectorTab('brush')">${svgIcon('sliders-horizontal', { size: 13 })} Brush</button>
      <button class="insp-tab" id="tab-btn-presets" role="tab" aria-selected="false" onclick="setInspectorTab('presets')">${svgIcon('sparkles', { size: 13 })} Presets</button>
    </div>

    <div class="brush-pane" id="brush-pane">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
        <span style="font-size:11px;color:var(--muted);">Slots</span>
        <span id="active-preset-name" style="font-size:11px;font-weight:600;color:var(--ice);">ink</span>
      </div>
      <div class="slots" id="brush-slots"></div>
      <div class="slider-row"><label for="sl-size">Size</label><input type="range" id="sl-size" min="1" max="200" value="20" oninput="updateBrush('size',+this.value)"><span id="val-size">20</span></div>
      <div class="slider-row"><label for="sl-minsize">Min size</label><input type="range" id="sl-minsize" min="0" max="100" value="0" oninput="updateBrush('min_size',this.value/100)"><span id="val-minsize">0</span></div>
      <div class="slider-row"><label for="sl-flow">Flow</label><input type="range" id="sl-flow" min="1" max="100" value="100" oninput="updateBrush('flow',this.value/100)"><span id="val-flow">100</span></div>
      <div class="slider-row"><label for="sl-opacity">Opacity</label><input type="range" id="sl-opacity" min="1" max="100" value="100" oninput="updateBrush('opacity',this.value/100)"><span id="val-opacity">100</span></div>
      <div class="slider-row"><label for="sl-stab">Stabilizer</label><input type="range" id="sl-stab" min="0" max="95" value="34" oninput="updateBrush('stabilize',this.value/100)"><span id="val-stab">34</span></div>
      <div class="slider-row"><label for="sl-hard">Hardness</label><input type="range" id="sl-hard" min="0" max="100" value="100" oninput="updateBrush('hardness',this.value/100)"><span id="val-hard">100</span></div>
    </div>

    <div class="presets-pane hidden" id="presets-pane">
      <input type="text" id="preset-search" class="preset-search" placeholder="Filter 26 brush presets..." oninput="renderPresets()" aria-label="Filter brush presets" />
      <div id="presets-box"></div>
    </div>

    <div class="layers-panel">
      <div class="layers-head">
        <div class="layers-title-row">
          <span class="layers-title">${svgIcon('layers', { size: 14 })} Layers</span>
          <input type="text" id="layer-search" placeholder="Search layers..." style="width:138px;" oninput="renderLayers()" aria-label="Search layers" />
        </div>
        <div class="layers-actions">
          <button class="lbtn" onclick="layerOp('add')" title="Add layer" aria-label="Add layer">${svgIcon('plus', { size: 13 })}</button>
          <button class="lbtn" onclick="layerOp('duplicate')" title="Duplicate layer" aria-label="Duplicate layer">${svgIcon('copy', { size: 13 })}</button>
          <button class="lbtn" onclick="layerOp('merge')" title="Merge down" aria-label="Merge down">${svgIcon('arrow-down-to-line', { size: 13 })}</button>
          <button class="lbtn" onclick="layerOp('move_up')" title="Move layer up" aria-label="Move layer up">${svgIcon('arrow-up', { size: 13 })}</button>
          <button class="lbtn" onclick="layerOp('move_down')" title="Move layer down" aria-label="Move layer down">${svgIcon('arrow-down', { size: 13 })}</button>
          <button class="lbtn" onclick="layerOp('clear')" title="Clear layer" aria-label="Clear layer">${svgIcon('ban', { size: 13 })}</button>
          <button class="lbtn danger" onclick="layerOp('remove')" title="Delete layer" aria-label="Delete layer">${svgIcon('trash-2', { size: 13 })}</button>
        </div>
        <div style="display:flex;gap:6px;align-items:center;">
          <select id="blend-select" style="flex:1;" aria-label="Layer blend mode" onchange="updateActiveLayer({blend_mode:this.value})"></select>
          <input type="range" id="layer-opacity" min="0" max="100" value="100" style="width:74px;accent-color:var(--ice);" aria-label="Layer opacity" oninput="updateLayerOpacityUI(this.value)" />
          <span id="layer-op-val" style="width:30px;text-align:right;font-family:'JetBrains Mono',monospace;font-size:10px;color:var(--muted);">100%</span>
        </div>
        <div class="layer-flags">
          <button class="lbtn" id="btn-lock" aria-pressed="false" onclick="toggleLayerFlag('locked')" title="Lock layer">${svgIcon('lock', { size: 12 })} Lock</button>
          <button class="lbtn" id="btn-alock" aria-pressed="false" onclick="toggleLayerFlag('opacity_locked')" title="Alpha lock">${svgIcon('shield', { size: 12 })} Alpha</button>
          <button class="lbtn" id="btn-clip" aria-pressed="false" onclick="toggleLayerFlag('clipping_group')" title="Clipping mask">${svgIcon('corner-down-right', { size: 12 })} Clip</button>
          <button class="lbtn" id="btn-own" style="margin-left:auto;" onclick="toggleOwnLayer()">Own</button>
        </div>
      </div>
      <div class="layers-list" id="layers-list"></div>
    </div>
  </aside>
</div>

<div class="modal-bg" id="filters-modal" role="dialog" aria-modal="true" aria-labelledby="filters-title">
  <div class="modal">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
      <h3 id="filters-title">Layer Filters</h3>
      <button class="lbtn" onclick="closeFilters()" aria-label="Close filters">${svgIcon('x', { size: 14 })}</button>
    </div>
    <div style="display:flex;flex-direction:column;gap:12px;">
      <select id="filter-type" onchange="renderFilterParams()" aria-label="Filter type"></select>
      <div id="filter-params" style="display:flex;flex-direction:column;gap:8px;"></div>
      <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:6px;">
        <button class="lbtn" onclick="closeFilters()">Cancel</button>
        <button class="tbtn primary" onclick="applySelectedFilter()">Apply to Active Layer</button>
      </div>
    </div>
  </div>
</div>

<div class="modal-bg" id="access-modal" role="dialog" aria-modal="true" aria-labelledby="access-title">
  <div class="modal">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
      <h3 id="access-title">Board Privacy &amp; Access</h3>
      <button class="lbtn" onclick="closeAccessModal()" aria-label="Close access dialog">${svgIcon('x', { size: 14 })}</button>
    </div>
    <div style="display:flex;flex-direction:column;gap:12px;">
      <label style="display:flex;align-items:center;gap:8px;cursor:pointer;">
        <input type="checkbox" id="chk-board-private" onchange="setBoardPrivacy(this.checked)" />
        <span>Private board (restrict to owner &amp; invited accounts)</span>
      </label>
      <div style="display:flex;gap:6px;">
        <input id="invite-username" type="text" placeholder="Invite username..." style="flex:1;padding:7px 9px;" />
        <button class="tbtn primary" onclick="inviteMember()">Invite</button>
      </div>
      <div id="access-err" style="color:#f87171;font-size:11px;"></div>
      <div>
        <div style="font-size:11px;color:var(--muted);margin-bottom:6px;">Invited collaborators</div>
        <div id="members-list" style="display:flex;flex-direction:column;gap:4px;"></div>
      </div>
    </div>
  </div>
</div>

<div class="modal-bg" id="studio-auth-modal" role="dialog" aria-modal="true" aria-labelledby="s-auth-title">
  <div class="modal" style="width:min(360px,100%);">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
      <h3 id="s-auth-title">Sign in</h3>
      <button class="lbtn" onclick="closeStudioAuth()" aria-label="Close sign in dialog">${svgIcon('x', { size: 14 })}</button>
    </div>
    <div style="display:flex;gap:6px;margin-bottom:10px;">
      <button class="lbtn" style="flex:1;" onclick="setStudioAuthMode('login')">Sign in</button>
      <button class="lbtn" style="flex:1;" onclick="setStudioAuthMode('register')">Create account</button>
    </div>
    <div style="display:flex;flex-direction:column;gap:8px;">
      <input id="s-auth-user" type="text" placeholder="Username" style="padding:7px 9px;" />
      <input id="s-auth-pass" type="password" placeholder="Password" style="padding:7px 9px;" onkeydown="if(event.key==='Enter')submitStudioAuth()" />
      <div id="s-auth-err" style="color:#f87171;font-size:11px;"></div>
      <button class="tbtn primary" style="justify-content:center;" onclick="submitStudioAuth()">Continue</button>
    </div>
  </div>
</div>

<div class="modal-bg" id="shortcuts-modal" role="dialog" aria-modal="true" aria-labelledby="shortcuts-title">
  <div class="modal" style="width:min(400px,100%);">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
      <h3 id="shortcuts-title">Keyboard Shortcuts</h3>
      <button class="lbtn" onclick="closeShortcuts()" aria-label="Close shortcuts">${svgIcon('x', { size: 14 })}</button>
    </div>
    <div>
      <div class="shortcut-row"><span>Brush / Pencil / Eraser</span><span><kbd class="kbd">B</kbd> <kbd class="kbd">P</kbd> <kbd class="kbd">E</kbd></span></div>
      <div class="shortcut-row"><span>Eyedropper / Hold Alt</span><span><kbd class="kbd">I</kbd> / <kbd class="kbd">Alt</kbd></span></div>
      <div class="shortcut-row"><span>Paint Bucket / Hand / Zoom</span><span><kbd class="kbd">G</kbd> <kbd class="kbd">H</kbd> <kbd class="kbd">Z</kbd></span></div>
      <div class="shortcut-row"><span>Temporary Move Layer</span><span><kbd class="kbd">Space + Drag</kbd></span></div>
      <div class="shortcut-row"><span>Pan Canvas</span><span><kbd class="kbd">H</kbd> / <kbd class="kbd">Middle Drag</kbd></span></div>
      <div class="shortcut-row"><span>Decrease / Increase Brush Size</span><span><kbd class="kbd">[</kbd> / <kbd class="kbd">]</kbd></span></div>
      <div class="shortcut-row"><span>Swap Primary &amp; Secondary Color</span><span><kbd class="kbd">X</kbd></span></div>
      <div class="shortcut-row"><span>Filled Shape</span><span><kbd class="kbd">Shift + Drag</kbd></span></div>
      <div class="shortcut-row"><span>Undo / Redo</span><span><kbd class="kbd">Ctrl+Z</kbd> / <kbd class="kbd">Ctrl+Shift+Z</kbd></span></div>
      <div class="shortcut-row"><span>Toggle Inspector</span><span><kbd class="kbd">Tab</kbd></span></div>
    </div>
  </div>
</div>

<div class="toast" id="toast" role="status" aria-live="polite"></div>

<script>
const ICONS = ${CLIENT_ICONS_JSON};
function iconSvg(name, size = 15) {
  return '<svg class="icon" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">' + (ICONS[name] || '') + '</svg>';
}

const boardId = decodeURIComponent(location.pathname.split('/').pop() || 'default');
const TOOLS = [
  { id: 'Move', icon: 'move', label: 'Move (V / Space)', sepAfter: false },
  { id: 'Selection', icon: 'square-dashed', label: 'Rect Select (M)', sepAfter: false },
  { id: 'CircleSelection', icon: 'circle-dashed', label: 'Circle Select', sepAfter: false },
  { id: 'LassoSelection', icon: 'lasso', label: 'Lasso Select (L)', sepAfter: true },
  { id: 'Brush', icon: 'brush', label: 'Brush (B)', sepAfter: false },
  { id: 'Pencil', icon: 'pencil', label: 'Pixel Pencil (P)', sepAfter: false },
  { id: 'Eraser', icon: 'eraser', label: 'Eraser (E)', sepAfter: false },
  { id: 'Blend', icon: 'blend', label: 'Blend / Smudge (S)', sepAfter: false },
  { id: 'Paintbucket', icon: 'paint-bucket', label: 'Paint Bucket (G)', sepAfter: false },
  { id: 'Eyedropper', icon: 'pipette', label: 'Eyedropper (I)', sepAfter: true },
  { id: 'Rect', icon: 'square', label: 'Rectangle (R)', sepAfter: false },
  { id: 'Ellipse', icon: 'circle', label: 'Ellipse (O)', sepAfter: false },
  { id: 'Shape', icon: 'slash', label: 'Line (U)', sepAfter: true },
  { id: 'Hand', icon: 'hand', label: 'Hand Pan (H)', sepAfter: false },
  { id: 'Zoom', icon: 'search', label: 'Zoom (Z)', sepAfter: false },
];
const QUICK_COLORS = ['#0f172a', '#ffffff', '#ef4444', '#f59e0b', '#22c55e', '#38bdf8', '#2563eb', '#a855f7'];
const BLEND_MODES = [
  'normal','dissolve','darken','multiply','color_burn','linear_burn','darker_color',
  'lighten','screen','color_dodge','linear_dodge','lighter_color','overlay','soft_light',
  'hard_light','vivid_light','linear_light','pin_light','hard_mix','difference','exclusion',
  'subtract','divide','hue','saturation','color','luminosity'
];
const FILTER_DEFS = {
  gaussian_blur: [{k:'radius',label:'Radius',min:1,max:30,val:6}],
  motion_blur: [{k:'distance',label:'Distance',min:2,max:40,val:12},{k:'angle_deg',label:'Angle',min:-180,max:180,val:-45}],
  hue_saturation: [{k:'hue',label:'Hue',min:-180,max:180,val:30},{k:'saturation',label:'Saturation',min:-100,max:100,val:20},{k:'lightness',label:'Lightness',min:-100,max:100,val:0}],
  brightness_contrast: [{k:'brightness',label:'Brightness',min:-150,max:150,val:20},{k:'contrast',label:'Contrast',min:-100,max:100,val:25}],
  curves: [{k:'gamma',label:'Gamma',min:0.2,max:3,step:0.05,val:1},{k:'lift',label:'Lift',min:-0.5,max:0.5,step:0.05,val:0},{k:'gain',label:'Gain',min:0.2,max:2,step:0.05,val:1}],
  sharpen: [{k:'amount',label:'Amount',min:0,max:4,step:0.1,val:1.2}],
  pixelate: [{k:'block_size',label:'Block Size',min:2,max:64,val:8}],
  posterize: [{k:'levels',label:'Levels',min:2,max:32,val:6}],
  noise: [{k:'amount',label:'Amount',min:0,max:1,step:0.05,val:0.2},{k:'monochrome',label:'Monochrome',type:'bool',val:true}],
  glow: [{k:'threshold',label:'Threshold',min:0,max:1,step:0.05,val:0.6},{k:'radius',label:'Radius',min:1,max:24,val:8},{k:'intensity',label:'Intensity',min:0,max:4,step:0.1,val:1.2}],
  chromatic_aberration: [{k:'offset',label:'Offset',min:1,max:25,val:6}],
  glitch: [{k:'amount',label:'Amount',min:0.2,max:4,step:0.1,val:1.5},{k:'seed',label:'Seed',min:1,max:99,val:7},{k:'band_height',label:'Band Height',min:4,max:120,val:18},{k:'split',label:'Split',min:0,max:15,val:4}],
  painterly: [{k:'radius',label:'Radius',min:2,max:8,val:4}],
  fisheye: [{k:'strength',label:'Strength',min:-1,max:1,step:0.05,val:0.5},{k:'zoom',label:'Zoom',min:0.5,max:2,step:0.05,val:1}],
  dither: [{k:'levels',label:'Levels',min:2,max:16,val:4}],
  invert: [],
  gradient_map: [],
  outline: [{k:'radius',label:'Radius',min:1,max:16,val:2}],
  halftone: [{k:'dot_size',label:'Dot Size',min:2,max:30,val:6},{k:'angle_deg',label:'Angle',min:0,max:90,val:45},{k:'monochrome',label:'Monochrome',type:'bool',val:true}],
  extract_lineart: [{k:'cleanup',label:'Cleanup',min:0,max:0.8,step:0.05,val:0.15}],
};

let ws = null;
let myUser = null;
let board = null;
let layerCanvases = new Map();
let activeLayerId = null;
let activeTool = 'Brush';
let primaryColor = [22, 121, 234, 255];
let secondaryColor = [255, 255, 255, 255];
let wheelHsv = { h: 212, s: 0.906, v: 0.918 };
let presets = [];
let slots = [];
let activeSlot = 0;
let brush = null;
let users = new Map();
let view = { x: 40, y: 30, scale: 0.65 };
let isDrawing = false;
let isPanning = false;
let spaceDown = false;
let grayscaleOn = false;
let panStart = { x: 0, y: 0, vx: 0, vy: 0 };
let moveState = null;
let shapeStart = null;
let activeStrokeId = null;
let pendingPoints = [];
let flushTimer = null;
let remoteStrokes = new Map();
let lastStab = null;

const stage = document.getElementById('canvas-stage');
const checkerBg = document.getElementById('canvas-checker');
const displayCanvas = document.getElementById('display-canvas');
const previewCanvas = document.getElementById('preview-canvas');
const brushCursor = document.getElementById('brush-cursor');
const ctx = displayCanvas.getContext('2d');
const pctx = previewCanvas.getContext('2d');

function initUI() {
  const rail = document.getElementById('tool-rail');
  rail.innerHTML = TOOLS.map(t =>
    \`<button class="tool-btn \${t.id===activeTool?'active':''}" data-tool="\${t.id}" title="\${t.label}" aria-label="\${t.label}" aria-pressed="\${t.id===activeTool}" onclick="selectTool('\${t.id}')">\${iconSvg(t.icon, 16)}</button>\` +
    (t.sepAfter ? '<div class="tool-sep" aria-hidden="true"></div>' : '')
  ).join('');

  document.getElementById('quick-swatches').innerHTML = QUICK_COLORS.map(c =>
    \`<button class="qswatch" style="background:\${c};" title="Set color \${c}" aria-label="Select color \${c}" onclick="setHexColor('\${c}')"></button>\`
  ).join('');

  const bsel = document.getElementById('blend-select');
  bsel.innerHTML = BLEND_MODES.map(m => \`<option value="\${m}">\${m.replace(/_/g,' ')}</option>\`).join('');

  const fsel = document.getElementById('filter-type');
  fsel.innerHTML = Object.keys(FILTER_DEFS).map(k => \`<option value="\${k}">\${k.replace(/_/g,' ')}</option>\`).join('');
  renderFilterParams();
  initColorWheel();
  syncWheelFromRgb(primaryColor);
  updateColorUI(false);
}

function updateStageCursor() {
  stage.classList.toggle('moving', activeTool === 'Move' || spaceDown);
  stage.classList.toggle('panning', !spaceDown && activeTool === 'Hand');
  stage.classList.toggle('eyedrop', !spaceDown && activeTool === 'Eyedropper');
}

function selectTool(id) {
  activeTool = id;
  document.querySelectorAll('.tool-btn').forEach(b => {
    const on = b.dataset.tool === id;
    b.classList.toggle('active', on);
    b.setAttribute('aria-pressed', String(on));
  });
  updateStageCursor();
  const t = TOOLS.find(x => x.id === id);
  document.getElementById('tool-readout').innerHTML = iconSvg(t ? t.icon : 'brush', 13) + '<span>' + escapeHtml(t ? t.label : id) + '</span>';
}

function setInspectorTab(tab) {
  const isBrush = tab === 'brush';
  document.getElementById('tab-btn-brush').classList.toggle('active', isBrush);
  document.getElementById('tab-btn-brush').setAttribute('aria-selected', String(isBrush));
  document.getElementById('tab-btn-presets').classList.toggle('active', !isBrush);
  document.getElementById('tab-btn-presets').setAttribute('aria-selected', String(!isBrush));
  document.getElementById('brush-pane').classList.toggle('hidden', !isBrush);
  document.getElementById('presets-pane').classList.toggle('hidden', isBrush);
}

function toggleSidebar() {
  const sb = document.getElementById('studio-sidebar');
  const collapsed = sb.classList.toggle('collapsed');
  document.getElementById('btn-toggle-sidebar').setAttribute('aria-pressed', String(!collapsed));
}

function toggleGrayscale() {
  grayscaleOn = !grayscaleOn;
  document.getElementById('btn-grayscale').setAttribute('aria-pressed', String(grayscaleOn));
  renderComposite();
}

function showToast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.style.display = 'block';
  clearTimeout(el._t);
  el._t = setTimeout(() => el.style.display = 'none', 2600);
}

let accountUser = null;
let studioAuthMode = 'login';

async function refreshAccountStatus() {
  const res = await fetch('/api/auth/me');
  const data = await res.json();
  accountUser = data.user || null;
  const pill = document.getElementById('studio-account-pill');
  const btn = document.getElementById('studio-auth-btn');
  if (accountUser) {
    pill.innerHTML = iconSvg('user', 13) + '<span>@' + escapeHtml(accountUser.username) + '</span>';
    btn.textContent = 'Sign out';
    btn.onclick = studioSignOut;
  } else {
    pill.innerHTML = iconSvg('user', 13) + '<span>Anonymous</span>';
    btn.textContent = 'Sign in';
    btn.onclick = openStudioAuth;
  }
  updateBoardAccessUI();
}

function updateBoardAccessUI() {
  if (!board) return;
  document.getElementById('priv-badge').style.display = board.is_private ? 'inline-flex' : 'none';
  document.getElementById('board-dims').textContent = board.width + ' × ' + board.height;
  const isOwner = accountUser && board.owner_account_id === accountUser.id;
  document.getElementById('studio-access-btn').style.display = isOwner ? 'inline-flex' : 'none';
  if (isOwner) {
    document.getElementById('chk-board-private').checked = Boolean(board.is_private);
    const list = document.getElementById('members-list');
    const members = board.allowed_usernames || [];
    list.innerHTML = members.length
      ? members.map(u => \`<div style="display:flex;justify-content:space-between;align-items:center;background:var(--card);padding:5px 9px;border-radius:6px;"><span>@\${escapeHtml(u)}</span><button class="lbtn" onclick="removeMember('\${escapeHtml(u)}')">Remove</button></div>\`).join('')
      : '<div style="color:var(--muted);font-size:11px;">Only you can access this board when private.</div>';
  }
}

function openAccessModal() { updateBoardAccessUI(); document.getElementById('access-err').textContent = ''; document.getElementById('access-modal').classList.add('open'); }
function closeAccessModal() { document.getElementById('access-modal').classList.remove('open'); }
async function setBoardPrivacy(isPrivate) {
  const res = await fetch('/api/boards/' + encodeURIComponent(boardId) + '/privacy', {
    method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify({ isPrivate })
  });
  const data = await res.json();
  if (!res.ok) { showToast(data.error || 'Failed to update privacy'); return; }
  board = data.board;
  updateBoardAccessUI();
  showToast(isPrivate ? 'Board is now private' : 'Board is now public');
}
async function inviteMember() {
  const inp = document.getElementById('invite-username');
  const username = inp.value.trim();
  if (!username) return;
  const res = await fetch('/api/boards/' + encodeURIComponent(boardId) + '/members', {
    method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify({ username })
  });
  const data = await res.json();
  if (!res.ok) { document.getElementById('access-err').textContent = data.error || 'Invite failed'; return; }
  document.getElementById('access-err').textContent = '';
  inp.value = '';
  board = data.board;
  updateBoardAccessUI();
}
async function removeMember(username) {
  const res = await fetch('/api/boards/' + encodeURIComponent(boardId) + '/members/' + encodeURIComponent(username), { method: 'DELETE' });
  const data = await res.json();
  if (res.ok) { board = data.board; updateBoardAccessUI(); }
}

function openStudioAuth() { document.getElementById('s-auth-err').textContent = ''; document.getElementById('studio-auth-modal').classList.add('open'); }
function closeStudioAuth() { document.getElementById('studio-auth-modal').classList.remove('open'); }
function setStudioAuthMode(mode) {
  studioAuthMode = mode;
  document.getElementById('s-auth-title').textContent = mode === 'register' ? 'Create account' : 'Sign in';
}
async function submitStudioAuth() {
  const username = document.getElementById('s-auth-user').value.trim();
  const password = document.getElementById('s-auth-pass').value;
  const res = await fetch('/api/auth/' + studioAuthMode, {
    method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify({ username, password })
  });
  const data = await res.json();
  if (!res.ok) { document.getElementById('s-auth-err').textContent = data.error || 'Failed'; return; }
  closeStudioAuth();
  location.reload();
}
async function studioSignOut() {
  await fetch('/api/auth/logout', { method: 'POST' });
  location.reload();
}

function openShortcuts() { document.getElementById('shortcuts-modal').classList.add('open'); }
function closeShortcuts() { document.getElementById('shortcuts-modal').classList.remove('open'); }

async function boot() {
  initUI();
  await refreshAccountStatus();
  const pr = await (await fetch('/api/presets')).json();
  presets = pr.presets;
  slots = presets.slice(0, 6).map(p => ({ ...p }));
  brush = { ...slots[0] };
  renderSlots();
  renderPresets();
  syncBrushSliders();

  const sockRes = await (await fetch('/api/open-socket', {
    method: 'POST',
    headers: {'Content-Type':'application/json'},
    body: JSON.stringify({ ids: [boardId], version: '2.17.0' })
  })).json();
  const route = sockRes.data[0];
  const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
  ws = new WebSocket(\`\${proto}//\${location.host}\${route.path}\`);
  ws.onopen = () => {
    sendOp({ op: 'openDrawings', drawing_id: boardId, user_name: null });
  };
  ws.onmessage = (ev) => handleServerMsg(JSON.parse(ev.data));
  ws.onclose = () => showToast('Disconnected — reload to reconnect');
}

function sendOp(obj) {
  if (ws && ws.readyState === 1) ws.send(JSON.stringify(obj));
}

function syncBoardDimensions() {
  displayCanvas.width = board.width;
  displayCanvas.height = board.height;
  previewCanvas.width = board.width;
  previewCanvas.height = board.height;
  checkerBg.style.width = board.width + 'px';
  checkerBg.style.height = board.height + 'px';
}

async function handleServerMsg(msg) {
  switch (msg.op) {
    case 'init':
      myUser = msg.user;
      updateXpReadout();
      break;
    case 'drawingLoaded':
      board = msg.board;
      document.getElementById('board-title').value = board.title;
      syncBoardDimensions();
      users.clear();
      msg.users.forEach(u => users.set(u.user_id, u));
      updateUserCount();
      updateBoardAccessUI();
      await loadLayerImages(msg.layer_pngs);
      if (!activeLayerId && board.layers.length) activeLayerId = board.layers[board.layers.length - 1].id;
      renderLayers();
      fitView();
      renderComposite();
      msg.chat_history.forEach(appendChat);
      break;
    case 'addUser':
      users.set(msg.user.user_id, msg.user);
      updateUserCount();
      break;
    case 'removeUser':
      users.delete(msg.user_id);
      updateUserCount();
      renderCursors();
      break;
    case 'cursor':
      if (users.has(msg.user_id)) {
        const u = users.get(msg.user_id);
        u.cursor_x = msg.x; u.cursor_y = msg.y; u.active_tool = msg.tool;
        renderCursors();
      }
      break;
    case 'beginTool': {
      const c = layerCanvases.get(msg.layer_id);
      if (!c) break;
      const base = document.createElement('canvas');
      base.width = board.width; base.height = board.height;
      base.getContext('2d').drawImage(c, 0, 0);
      remoteStrokes.set(msg.stroke_id, {
        tool: msg.tool, layer_id: msg.layer_id, color: msg.color, brush: msg.brush,
        last: msg.point, base
      });
      dabOnCanvas(c.getContext('2d'), msg.tool, msg.color, msg.brush, msg.point, msg.point);
      renderComposite();
      break;
    }
    case 'nextToolArray': {
      const rs = remoteStrokes.get(msg.stroke_id);
      const c = rs && layerCanvases.get(rs.layer_id);
      if (!rs || !c) break;
      const lctx = c.getContext('2d');
      for (const pt of msg.points) {
        dabOnCanvas(lctx, rs.tool, rs.color, rs.brush, rs.last, pt);
        rs.last = pt;
      }
      renderComposite();
      break;
    }
    case 'endTool':
      remoteStrokes.delete(msg.stroke_id);
      if (board) board.revision = msg.revision;
      break;
    case 'cancelTool': {
      const rs = remoteStrokes.get(msg.stroke_id);
      const c = rs && layerCanvases.get(rs.layer_id);
      if (rs && c) {
        const lctx = c.getContext('2d');
        lctx.clearRect(0, 0, board.width, board.height);
        lctx.drawImage(rs.base, 0, 0);
        renderComposite();
      }
      remoteStrokes.delete(msg.stroke_id);
      break;
    }
    case 'boardSync':
      board = msg.board;
      document.getElementById('board-title').value = board.title;
      if (displayCanvas.width !== board.width || displayCanvas.height !== board.height) {
        syncBoardDimensions();
      }
      ensureLayerCanvases();
      await loadLayerImages(msg.layer_pngs);
      if (!board.layers.some(l => l.id === activeLayerId) && board.layers.length) {
        activeLayerId = board.layers[board.layers.length - 1].id;
      }
      renderLayers();
      renderComposite();
      updateBoardAccessUI();
      break;
    case 'chat':
      appendChat(msg.entry);
      if (!document.getElementById('chat-drawer').classList.contains('open')) {
        document.getElementById('chat-unread').classList.add('show');
      }
      break;
    case 'toast':
    case 'error':
      showToast(msg.message);
      break;
  }
}

function ensureLayerCanvases() {
  const ids = new Set(board.layers.map(l => l.id));
  for (const k of layerCanvases.keys()) if (!ids.has(k)) layerCanvases.delete(k);
  for (const l of board.layers) {
    if (!layerCanvases.has(l.id)) {
      const c = document.createElement('canvas');
      c.width = board.width; c.height = board.height;
      layerCanvases.set(l.id, c);
    }
  }
}

async function loadLayerImages(pngs) {
  ensureLayerCanvases();
  await Promise.all(pngs.map(([id, dataUrl]) => new Promise(resolve => {
    const img = new Image();
    img.onload = () => {
      const c = layerCanvases.get(id);
      if (c) {
        c.width = board.width; c.height = board.height;
        const lctx = c.getContext('2d');
        lctx.clearRect(0, 0, board.width, board.height);
        lctx.drawImage(img, 0, 0);
      }
      resolve();
    };
    img.onerror = resolve;
    img.src = dataUrl;
  })));
}

function mapBlendMode(m) {
  const map = {
    normal:'source-over', multiply:'multiply', screen:'screen', overlay:'overlay',
    darken:'darken', lighten:'lighten', color_dodge:'color-dodge', color_burn:'color-burn',
    hard_light:'hard-light', soft_light:'soft-light', difference:'difference',
    exclusion:'exclusion', hue:'hue', saturation:'saturation', color:'color', luminosity:'luminosity'
  };
  return map[m] || 'source-over';
}

function renderComposite() {
  if (!board) return;
  ctx.clearRect(0, 0, board.width, board.height);
  const [br, bg, bb, ba] = board.background;
  ctx.fillStyle = \`rgba(\${br},\${bg},\${bb},\${ba/255})\`;
  ctx.fillRect(0, 0, board.width, board.height);

  for (const l of board.layers) {
    if (!l.visible || l.opacity <= 0) continue;
    const lc = layerCanvases.get(l.id);
    if (!lc) continue;
    ctx.save();
    ctx.globalAlpha = l.opacity;
    ctx.globalCompositeOperation = mapBlendMode(l.blend_mode);
    ctx.drawImage(lc, 0, 0);
    ctx.restore();
  }
  displayCanvas.style.filter = grayscaleOn ? 'grayscale(100%)' : 'none';
}

function applyViewTransform() {
  const t = \`translate(\${view.x}px, \${view.y}px) scale(\${view.scale})\`;
  checkerBg.style.transform = t;
  displayCanvas.style.transform = t;
  previewCanvas.style.transform = t;
  document.getElementById('zoom-readout').textContent = Math.round(view.scale * 100) + '%';
  renderCursors();
}

function setZoom(s) {
  if (!board) {
    view.scale = Math.max(0.1, Math.min(8, s));
    applyViewTransform();
    return;
  }
  const r = stage.getBoundingClientRect();
  const mx = r.width * 0.5, my = r.height * 0.5;
  const nextScale = Math.max(0.1, Math.min(8, s));
  view.x = mx - (mx - view.x) * (nextScale / view.scale);
  view.y = my - (my - view.y) * (nextScale / view.scale);
  view.scale = nextScale;
  applyViewTransform();
}

function fitView() {
  if (!board) return;
  const r = stage.getBoundingClientRect();
  const s = Math.min((r.width - 48) / board.width, (r.height - 48) / board.height, 1.0);
  view.scale = Math.max(0.15, s);
  view.x = (r.width - board.width * view.scale) * 0.5;
  view.y = (r.height - board.height * view.scale) * 0.5;
  applyViewTransform();
}

function toBoardPoint(e) {
  const r = stage.getBoundingClientRect();
  const x = (e.clientX - r.left - view.x) / view.scale;
  const y = (e.clientY - r.top - view.y) / view.scale;
  const p = e.pressure && e.pressure > 0 ? e.pressure : 1.0;
  return { x, y, pressure: p, tilt_x: e.tiltX || 0, tilt_y: e.tiltY || 0, dt_ms: 0 };
}

function updateBrushCursor(e) {
  const showTools = ['Brush', 'Pencil', 'Eraser', 'Blend'];
  if (!board || !brush || spaceDown || !showTools.includes(activeTool)) {
    brushCursor.style.display = 'none';
    return;
  }
  const r = stage.getBoundingClientRect();
  const size = Math.max(4, brush.size * view.scale);
  brushCursor.style.display = 'block';
  brushCursor.style.width = size + 'px';
  brushCursor.style.height = size + 'px';
  brushCursor.style.left = (e.clientX - r.left) + 'px';
  brushCursor.style.top = (e.clientY - r.top) + 'px';
}

function drawShapePreview(endPt, filled) {
  if (!shapeStart || !board) return;
  pctx.clearRect(0, 0, board.width, board.height);
  pctx.save();
  const [r, g, b] = primaryColor;
  pctx.strokeStyle = \`rgba(\${r},\${g},\${b},0.9)\`;
  pctx.fillStyle = \`rgba(\${r},\${g},\${b},0.45)\`;
  pctx.lineWidth = Math.max(1, brush.size);
  pctx.lineCap = 'round';
  pctx.lineJoin = 'round';
  const x = Math.min(shapeStart.x, endPt.x), y = Math.min(shapeStart.y, endPt.y);
  const w = Math.abs(endPt.x - shapeStart.x), h = Math.abs(endPt.y - shapeStart.y);
  if (activeTool === 'Rect') {
    if (filled) pctx.fillRect(x, y, w, h);
    else pctx.strokeRect(x, y, w, h);
  } else if (activeTool === 'Ellipse') {
    pctx.beginPath();
    pctx.ellipse(x + w * 0.5, y + h * 0.5, Math.max(0.5, w * 0.5), Math.max(0.5, h * 0.5), 0, 0, Math.PI * 2);
    if (filled) pctx.fill();
    else pctx.stroke();
  } else if (activeTool === 'Shape') {
    pctx.beginPath();
    pctx.moveTo(shapeStart.x, shapeStart.y);
    pctx.lineTo(endPt.x, endPt.y);
    pctx.stroke();
  }
  pctx.restore();
}

stage.addEventListener('pointerleave', () => { brushCursor.style.display = 'none'; });

stage.addEventListener('pointerdown', (e) => {
  if (!board) return;
  stage.setPointerCapture(e.pointerId);
  if (e.button === 1 || (!spaceDown && activeTool === 'Hand')) {
    isPanning = true;
    panStart = { x: e.clientX, y: e.clientY, vx: view.x, vy: view.y };
    return;
  }
  const pt = toBoardPoint(e);
  if (spaceDown || activeTool === 'Move') {
    if (!activeLayerId) return;
    const layer = board.layers.find(l => l.id === activeLayerId);
    if (layer && layer.locked) { showToast('Layer is locked'); return; }
    if (layer && layer.owner_id && myUser && layer.owner_id !== myUser.user_id) {
      showToast('Owned by ' + (layer.owner_name || 'another artist'));
      return;
    }
    const lc = layerCanvases.get(activeLayerId);
    if (!lc) return;
    const snap = document.createElement('canvas');
    snap.width = board.width;
    snap.height = board.height;
    snap.getContext('2d').drawImage(lc, 0, 0);
    moveState = { layerId: activeLayerId, startPt: pt, dx: 0, dy: 0, snapshot: snap };
    return;
  }
  if (activeTool === 'Zoom') {
    setZoom(e.altKey ? view.scale / 1.3 : view.scale * 1.3);
    return;
  }
  if (activeTool === 'Eyedropper' || e.altKey) {
    const px = Math.max(0, Math.min(board.width - 1, Math.floor(pt.x)));
    const py = Math.max(0, Math.min(board.height - 1, Math.floor(pt.y)));
    const d = ctx.getImageData(px, py, 1, 1).data;
    primaryColor = [d[0], d[1], d[2], 255];
    syncWheelFromRgb(primaryColor);
    updateColorUI(true);
    return;
  }
  if (!activeLayerId) return;
  if (activeTool === 'Paintbucket') {
    sendOp({ op: 'paintBucket', drawing_id: boardId, layer_id: activeLayerId, x: Math.round(pt.x), y: Math.round(pt.y), color: primaryColor, tolerance: 24 });
    return;
  }
  if (activeTool === 'Rect' || activeTool === 'Ellipse' || activeTool === 'Shape') {
    shapeStart = pt;
    return;
  }

  const layer = board.layers.find(l => l.id === activeLayerId);
  if (layer && layer.locked) { showToast('Layer is locked'); return; }
  if (layer && layer.owner_id && myUser && layer.owner_id !== myUser.user_id) {
    showToast('Owned by ' + (layer.owner_name || 'another artist'));
    return;
  }

  isDrawing = true;
  activeStrokeId = 'st_' + Math.random().toString(36).slice(2, 10);
  lastStab = pt;
  pendingPoints = [];
  const lc = layerCanvases.get(activeLayerId);
  if (lc) dabOnCanvas(lc.getContext('2d'), activeTool, primaryColor, brush, pt, pt);
  renderComposite();

  sendOp({
    op: 'beginTool', drawing_id: boardId, stroke_id: activeStrokeId, tool: activeTool,
    layer_id: activeLayerId, color: primaryColor, secondary_color: secondaryColor,
    brush, point: pt
  });
  flushTimer = setInterval(flushPoints, 32);
});

stage.addEventListener('pointermove', (e) => {
  updateBrushCursor(e);
  if (!board) return;
  if (isPanning) {
    view.x = panStart.vx + (e.clientX - panStart.x);
    view.y = panStart.vy + (e.clientY - panStart.y);
    applyViewTransform();
    return;
  }
  const pt = toBoardPoint(e);
  sendOp({ op: 'cursor', drawing_id: boardId, x: pt.x, y: pt.y, tool: activeTool });
  if (moveState) {
    const dx = Math.round(pt.x - moveState.startPt.x);
    const dy = Math.round(pt.y - moveState.startPt.y);
    if (dx !== moveState.dx || dy !== moveState.dy) {
      moveState.dx = dx;
      moveState.dy = dy;
      const lc = layerCanvases.get(moveState.layerId);
      if (lc) {
        const lctx = lc.getContext('2d');
        lctx.clearRect(0, 0, board.width, board.height);
        lctx.drawImage(moveState.snapshot, dx, dy);
        renderComposite();
      }
    }
    return;
  }
  if (shapeStart) {
    drawShapePreview(pt, e.shiftKey);
    return;
  }
  if (!isDrawing) return;

  const alphaSmooth = 1.0 - (brush.stabilize || 0) * 0.85;
  const sx = lastStab.x + (pt.x - lastStab.x) * alphaSmooth;
  const sy = lastStab.y + (pt.y - lastStab.y) * alphaSmooth;
  const sp = { ...pt, x: sx, y: sy };
  const lc = layerCanvases.get(activeLayerId);
  if (lc) dabOnCanvas(lc.getContext('2d'), activeTool, primaryColor, brush, lastStab, sp);
  lastStab = sp;
  pendingPoints.push(pt);
  renderComposite();
});

const finishStagePointer = (e) => {
  if (isPanning) { isPanning = false; return; }
  if (moveState) {
    if (moveState.dx !== 0 || moveState.dy !== 0) {
      sendOp({
        op: 'moveLayer',
        drawing_id: boardId,
        layer_id: moveState.layerId,
        dx: moveState.dx,
        dy: moveState.dy,
      });
    }
    moveState = null;
    return;
  }
  if (shapeStart) {
    const end = toBoardPoint(e);
    pctx.clearRect(0, 0, board.width, board.height);
    sendOp({
      op: 'shapeTool', drawing_id: boardId, tool: activeTool, layer_id: activeLayerId,
      color: primaryColor, x0: shapeStart.x, y0: shapeStart.y, x1: end.x, y1: end.y,
      stroke_width: brush.size, filled: e.shiftKey
    });
    shapeStart = null;
    return;
  }
  if (!isDrawing) return;
  isDrawing = false;
  clearInterval(flushTimer);
  flushPoints();
  sendOp({ op: 'endTool', drawing_id: boardId, stroke_id: activeStrokeId });
  activeStrokeId = null;
  if (myUser) {
    myUser.xp += 10;
    myUser.level = 1 + Math.floor(myUser.xp / 150);
    updateXpReadout();
  }
};
stage.addEventListener('pointerup', finishStagePointer);
stage.addEventListener('pointercancel', finishStagePointer);

stage.addEventListener('wheel', (e) => {
  e.preventDefault();
  const r = stage.getBoundingClientRect();
  const mx = e.clientX - r.left, my = e.clientY - r.top;
  const factor = e.deltaY < 0 ? 1.12 : 0.89;
  const nextScale = Math.max(0.1, Math.min(8, view.scale * factor));
  view.x = mx - (mx - view.x) * (nextScale / view.scale);
  view.y = my - (my - view.y) * (nextScale / view.scale);
  view.scale = nextScale;
  applyViewTransform();
}, { passive: false });

function flushPoints() {
  if (!activeStrokeId || !pendingPoints.length) return;
  sendOp({ op: 'nextToolArray', drawing_id: boardId, stroke_id: activeStrokeId, points: pendingPoints });
  pendingPoints = [];
}

function dabOnCanvas(lctx, tool, col, br, p0, p1) {
  const dx = p1.x - p0.x, dy = p1.y - p0.y;
  const dist = Math.hypot(dx, dy);
  const size = Math.max(1, br.size * (br.size_pressure ? (br.min_size + (1 - br.min_size) * p1.pressure) : 1));
  const step = Math.max(1, size * Math.max(0.08, br.spacing));
  const steps = Math.max(1, Math.ceil(dist / step));
  lctx.save();
  if (tool === 'Eraser') lctx.globalCompositeOperation = 'destination-out';
  lctx.fillStyle = \`rgba(\${col[0]},\${col[1]},\${col[2]},\${(br.flow * br.opacity).toFixed(3)})\`;
  for (let i = 0; i <= steps; i++) {
    const t = steps === 0 ? 1 : i / steps;
    const cx = p0.x + dx * t, cy = p0.y + dy * t;
    const rad = size * 0.5;
    if (tool === 'Pencil' || br.pixelation) {
      lctx.fillRect(Math.floor(cx - rad), Math.floor(cy - rad), Math.max(1, Math.round(size)), Math.max(1, Math.round(size)));
    } else {
      lctx.beginPath();
      lctx.arc(cx, cy, rad, 0, Math.PI * 2);
      lctx.fill();
    }
  }
  lctx.restore();
}

function renderCursors() {
  const el = document.getElementById('cursor-layer');
  if (!board) return;
  el.innerHTML = Array.from(users.values())
    .filter(u => !myUser || u.user_id !== myUser.user_id)
    .map(u => {
      const sx = view.x + u.cursor_x * view.scale;
      const sy = view.y + u.cursor_y * view.scale;
      return \`<div class="remote-cursor" style="left:\${sx}px;top:\${sy}px;">
        <div class="remote-cursor-dot" style="background:\${u.color}"></div>
        <div class="remote-cursor-name" style="background:\${u.color}">\${escapeHtml(u.name)}</div>
      </div>\`;
    }).join('');
}

function updateUserCount() {
  document.getElementById('user-count').innerHTML = iconSvg('users', 13) + '<span>' + users.size + '</span>';
}
function updateXpReadout() {
  if (myUser) document.getElementById('xp-readout').textContent = \`Lvl \${myUser.level} · \${myUser.xp % 150}/150 XP\`;
}

function renderSlots() {
  document.getElementById('brush-slots').innerHTML = slots.map((s, i) =>
    \`<button class="slot-btn \${i===activeSlot?'active':''}" onclick="selectSlot(\${i})" title="\${escapeHtml(s.name)}">\${i+1}</button>\`
  ).join('');
}
function selectSlot(i) { activeSlot = i; brush = { ...slots[i] }; renderSlots(); syncBrushSliders(); renderPresets(); }
function renderPresets() {
  const q = (document.getElementById('preset-search')?.value || '').trim().toLowerCase();
  const cats = {};
  presets.filter(p => !q || p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q))
    .forEach(p => (cats[p.category] ||= []).push(p));
  document.getElementById('presets-box').innerHTML = Object.entries(cats).map(([cat, list]) =>
    \`<div class="preset-cat">\${escapeHtml(cat)}</div><div class="preset-list">\` +
    list.map(p => \`<button class="preset-item \${brush && brush.preset_id===p.preset_id?'active':''}" onclick="pickPreset('\${p.preset_id}')">\${escapeHtml(p.name)}</button>\`).join('') +
    \`</div>\`
  ).join('') || '<div style="color:var(--muted);font-size:11px;padding:8px 0;">No presets match filter.</div>';
}
function pickPreset(id) {
  const p = presets.find(x => x.preset_id === id);
  if (!p) return;
  brush = { ...p };
  slots[activeSlot] = { ...p };
  renderPresets();
  syncBrushSliders();
}
function updateBrush(k, v) {
  if (!brush) return;
  brush[k] = v;
  slots[activeSlot][k] = v;
  syncBrushSliders();
}
function syncBrushSliders() {
  if (!brush) return;
  document.getElementById('active-preset-name').textContent = brush.name || 'Custom';
  document.getElementById('sl-size').value = Math.round(brush.size);
  document.getElementById('val-size').textContent = Math.round(brush.size);
  document.getElementById('sl-minsize').value = Math.round(brush.min_size * 100);
  document.getElementById('val-minsize').textContent = Math.round(brush.min_size * 100);
  document.getElementById('sl-flow').value = Math.round(brush.flow * 100);
  document.getElementById('val-flow').textContent = Math.round(brush.flow * 100);
  document.getElementById('sl-opacity').value = Math.round(brush.opacity * 100);
  document.getElementById('val-opacity').textContent = Math.round(brush.opacity * 100);
  document.getElementById('sl-stab').value = Math.round(brush.stabilize * 100);
  document.getElementById('val-stab').textContent = Math.round(brush.stabilize * 100);
  document.getElementById('sl-hard').value = Math.round(brush.hardness * 100);
  document.getElementById('val-hard').textContent = Math.round(brush.hardness * 100);
}

function renderLayers() {
  if (!board) return;
  const q = document.getElementById('layer-search').value.toLowerCase();
  const list = document.getElementById('layers-list');
  const rev = [...board.layers].reverse().filter(l => !q || l.name.toLowerCase().includes(q));
  list.innerHTML = rev.map(l => \`
    <div class="layer-row \${l.id===activeLayerId?'active':''}" onclick="selectLayer('\${l.id}')">
      <div class="layer-info">
        <div class="layer-name">
          \${l.clipping_group ? iconSvg('corner-down-right', 12) : ''}
          <span>\${escapeHtml(l.name)}</span>
          \${l.locked ? iconSvg('lock', 11) : ''}
          \${l.opacity_locked ? iconSvg('shield', 11) : ''}
        </div>
        <div class="layer-sub">\${l.blend_mode.replace(/_/g,' ')} · \${Math.round(l.opacity*100)}%\${l.owner_name ? ' · ' + escapeHtml(l.owner_name) : ''}</div>
      </div>
      <button class="lbtn" onclick="event.stopPropagation();toggleVis('\${l.id}',\${!l.visible})" title="\${l.visible?'Hide layer':'Show layer'}" aria-label="\${l.visible?'Hide layer':'Show layer'}">\${iconSvg(l.visible ? 'eye' : 'eye-off', 13)}</button>
    </div>
  \`).join('');

  const cur = board.layers.find(l => l.id === activeLayerId);
  if (cur) {
    document.getElementById('blend-select').value = cur.blend_mode;
    const opPct = Math.round(cur.opacity * 100);
    document.getElementById('layer-opacity').value = opPct;
    document.getElementById('layer-op-val').textContent = opPct + '%';
    document.getElementById('btn-lock').setAttribute('aria-pressed', String(Boolean(cur.locked)));
    document.getElementById('btn-alock').setAttribute('aria-pressed', String(Boolean(cur.opacity_locked)));
    document.getElementById('btn-clip').setAttribute('aria-pressed', String(Boolean(cur.clipping_group)));
    document.getElementById('btn-own').textContent = (cur.owner_id && myUser && cur.owner_id === myUser.user_id) ? 'Disown' : 'Own';
  }
}
function updateLayerOpacityUI(val) {
  document.getElementById('layer-op-val').textContent = val + '%';
  updateActiveLayer({ opacity: val / 100 });
}
function toggleLayerFlag(flag) {
  const cur = board && board.layers.find(l => l.id === activeLayerId);
  if (!cur) return;
  updateActiveLayer({ [flag]: !cur[flag] });
}
function selectLayer(id) { activeLayerId = id; renderLayers(); }
function toggleVis(id, visible) { sendOp({ op:'updateLayerMeta', drawing_id:boardId, layer_id:id, visible }); }
function updateActiveLayer(patch) { if (activeLayerId) sendOp({ op:'updateLayerMeta', drawing_id:boardId, layer_id:activeLayerId, ...patch }); }
function layerOp(action) { sendOp({ op:'layerAction', drawing_id:boardId, action, layer_id: activeLayerId }); }
function toggleOwnLayer() {
  const cur = board && board.layers.find(l => l.id === activeLayerId);
  if (!cur) return;
  if (cur.owner_id && myUser && cur.owner_id === myUser.user_id) {
    sendOp({ op:'disownLayer', drawing_id:boardId, layer_id:activeLayerId });
  } else {
    sendOp({ op:'ownLayer', drawing_id:boardId, layer_id:activeLayerId });
  }
}

/* === Draggable HSV Color Wheel + SV Square === */
function hsvToRgb(h, s, v) {
  const c = v * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = v - c;
  let r = 0, g = 0, b = 0;
  if (h < 60) { r = c; g = x; }
  else if (h < 120) { r = x; g = c; }
  else if (h < 180) { g = c; b = x; }
  else if (h < 240) { g = x; b = c; }
  else if (h < 300) { r = x; b = c; }
  else { r = c; b = x; }
  return [Math.round((r + m) * 255), Math.round((g + m) * 255), Math.round((b + m) * 255), 255];
}

function rgbToHsv(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
  let h = wheelHsv.h;
  if (d > 1e-5) {
    if (max === r) h = 60 * (((g - b) / d) % 6);
    else if (max === g) h = 60 * ((b - r) / d + 2);
    else h = 60 * ((r - g) / d + 4);
    if (h < 0) h += 360;
  }
  const s = max === 0 ? 0 : d / max;
  return { h, s, v: max };
}

function syncWheelFromRgb(rgb) {
  wheelHsv = rgbToHsv(rgb[0], rgb[1], rgb[2]);
  drawColorWheel();
}

const WHEEL_GEO = { size: 148, cx: 74, cy: 74, rInner: 52, rOuter: 69, sq: 64 };
let wheelDragMode = null;

function initColorWheel() {
  const cw = document.getElementById('color-wheel');

  function getLocalPos(e) {
    const r = cw.getBoundingClientRect();
    return {
      x: (e.clientX - r.left) * (WHEEL_GEO.size / r.width),
      y: (e.clientY - r.top) * (WHEEL_GEO.size / r.height),
    };
  }

  function applyWheelDrag(pos) {
    const { cx, cy, sq } = WHEEL_GEO;
    const sx = cx - sq * 0.5, sy = cy - sq * 0.5;
    if (wheelDragMode === 'hue') {
      let deg = (Math.atan2(pos.y - cy, pos.x - cx) * 180) / Math.PI;
      if (deg < 0) deg += 360;
      wheelHsv.h = deg;
    } else if (wheelDragMode === 'sv') {
      wheelHsv.s = Math.max(0, Math.min(1, (pos.x - sx) / sq));
      wheelHsv.v = Math.max(0, Math.min(1, 1 - (pos.y - sy) / sq));
    }
    primaryColor = hsvToRgb(wheelHsv.h, wheelHsv.s, wheelHsv.v);
    updateColorUI(false);
    drawColorWheel();
  }

  cw.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    cw.setPointerCapture(e.pointerId);
    const pos = getLocalPos(e);
    const dist = Math.hypot(pos.x - WHEEL_GEO.cx, pos.y - WHEEL_GEO.cy);
    if (dist >= WHEEL_GEO.rInner - 4) {
      wheelDragMode = 'hue';
    } else {
      wheelDragMode = 'sv';
    }
    applyWheelDrag(pos);
  });

  cw.addEventListener('pointermove', (e) => {
    if (!wheelDragMode) return;
    applyWheelDrag(getLocalPos(e));
  });

  const endDrag = (e) => {
    if (!wheelDragMode) return;
    wheelDragMode = null;
    if (cw.hasPointerCapture && cw.hasPointerCapture(e.pointerId)) {
      cw.releasePointerCapture(e.pointerId);
    }
  };
  cw.addEventListener('pointerup', endDrag);
  cw.addEventListener('pointercancel', endDrag);

  cw.addEventListener('keydown', (e) => {
    let handled = true;
    if (e.key === 'ArrowLeft') wheelHsv.s = Math.max(0, wheelHsv.s - 0.04);
    else if (e.key === 'ArrowRight') wheelHsv.s = Math.min(1, wheelHsv.s + 0.04);
    else if (e.key === 'ArrowUp') wheelHsv.v = Math.min(1, wheelHsv.v + 0.04);
    else if (e.key === 'ArrowDown') wheelHsv.v = Math.max(0, wheelHsv.v - 0.04);
    else if (e.key === 'PageUp') wheelHsv.h = (wheelHsv.h + 15) % 360;
    else if (e.key === 'PageDown') wheelHsv.h = (wheelHsv.h + 345) % 360;
    else handled = false;
    if (handled) {
      e.preventDefault();
      primaryColor = hsvToRgb(wheelHsv.h, wheelHsv.s, wheelHsv.v);
      updateColorUI(false);
      drawColorWheel();
    }
  });
}

function drawColorWheel() {
  const cw = document.getElementById('color-wheel');
  const wctx = cw.getContext('2d');
  const dpr = 2;
  const { size, cx, cy, rInner, rOuter, sq } = WHEEL_GEO;
  wctx.save();
  wctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  wctx.clearRect(0, 0, size, size);

  // Outer Hue Ring
  const rMid = (rInner + rOuter) * 0.5;
  const ringWidth = rOuter - rInner;
  for (let a = 0; a < 360; a++) {
    const a0 = ((a - 0.6) * Math.PI) / 180;
    const a1 = ((a + 1.2) * Math.PI) / 180;
    wctx.beginPath();
    wctx.arc(cx, cy, rMid, a0, a1);
    wctx.strokeStyle = \`hsl(\${a},100%,50%)\`;
    wctx.lineWidth = ringWidth;
    wctx.stroke();
  }

  // SV Square
  const sx = cx - sq * 0.5, sy = cy - sq * 0.5;
  const hueRgb = hsvToRgb(wheelHsv.h, 1, 1);
  wctx.save();
  wctx.beginPath();
  wctx.rect(sx, sy, sq, sq);
  wctx.clip();

  const g1 = wctx.createLinearGradient(sx, sy, sx + sq, sy);
  g1.addColorStop(0, '#ffffff');
  g1.addColorStop(1, \`rgb(\${hueRgb[0]},\${hueRgb[1]},\${hueRgb[2]})\`);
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

  // Hue Ring Handle
  const hRad = (wheelHsv.h * Math.PI) / 180;
  const hx = cx + Math.cos(hRad) * rMid;
  const hy = cy + Math.sin(hRad) * rMid;
  wctx.beginPath();
  wctx.arc(hx, hy, 5.5, 0, Math.PI * 2);
  wctx.fillStyle = \`rgb(\${hueRgb[0]},\${hueRgb[1]},\${hueRgb[2]})\`;
  wctx.fill();
  wctx.lineWidth = 2;
  wctx.strokeStyle = '#ffffff';
  wctx.stroke();

  // SV Square Handle
  const px = sx + wheelHsv.s * sq;
  const py = sy + (1 - wheelHsv.v) * sq;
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
}

function updateColorUI(resyncWheel = true) {
  const hex = '#' + primaryColor.slice(0,3).map(v => v.toString(16).padStart(2,'0')).join('');
  document.getElementById('swatch-primary').style.background = hex;
  document.getElementById('hex-input').value = hex;
  const shex = '#' + secondaryColor.slice(0,3).map(v => v.toString(16).padStart(2,'0')).join('');
  document.getElementById('swatch-secondary').style.background = shex;
  document.getElementById('hsv-readout').textContent = \`H \${Math.round(wheelHsv.h)}° S \${Math.round(wheelHsv.s*100)}% V \${Math.round(wheelHsv.v*100)}%\`;
  if (resyncWheel) syncWheelFromRgb(primaryColor);
}

function setHexColor(hex) {
  const m = hex.replace('#','').match(/^([0-9a-f]{6})$/i);
  if (!m) return;
  const n = parseInt(m[1], 16);
  primaryColor = [(n>>16)&255, (n>>8)&255, n&255, 255];
  syncWheelFromRgb(primaryColor);
  updateColorUI(false);
}
function swapColors() {
  const t = primaryColor; primaryColor = secondaryColor; secondaryColor = t;
  syncWheelFromRgb(primaryColor);
  updateColorUI(false);
}

function openFilters() { document.getElementById('filters-modal').classList.add('open'); }
function closeFilters() { document.getElementById('filters-modal').classList.remove('open'); }
function renderFilterParams() {
  const t = document.getElementById('filter-type').value;
  const defs = FILTER_DEFS[t] || [];
  document.getElementById('filter-params').innerHTML = defs.map(d =>
    d.type === 'bool'
      ? \`<label style="display:flex;align-items:center;gap:8px;cursor:pointer;"><input type="checkbox" id="fp-\${d.k}" \${d.val?'checked':''} /> \${d.label}</label>\`
      : \`<div class="slider-row"><label>\${d.label}</label><input type="range" id="fp-\${d.k}" min="\${d.min}" max="\${d.max}" step="\${d.step||1}" value="\${d.val}" oninput="this.nextElementSibling.textContent=this.value" /><span>\${d.val}</span></div>\`
  ).join('') || '<div style="color:var(--muted)">No parameters for this filter.</div>';
}
function applySelectedFilter() {
  if (!activeLayerId) return;
  const t = document.getElementById('filter-type').value;
  const filter = { type: t };
  for (const d of (FILTER_DEFS[t] || [])) {
    const el = document.getElementById('fp-' + d.k);
    filter[d.k] = d.type === 'bool' ? el.checked : Number(el.value);
  }
  if (t === 'gradient_map') {
    filter.dark_rgba = [0, 0, 0, 255];
    filter.light_rgba = [255, 255, 255, 255];
  } else if (t === 'outline') {
    filter.color = [0, 0, 0, 255];
  }
  sendOp({ op: 'applyFilter', drawing_id: boardId, layer_id: activeLayerId, filter });
  closeFilters();
}

function toggleChat() {
  const drawer = document.getElementById('chat-drawer');
  const open = drawer.classList.toggle('open');
  if (open) document.getElementById('chat-unread').classList.remove('show');
}
function sendChat() {
  const inp = document.getElementById('chat-input');
  if (!inp.value.trim()) return;
  sendOp({ op: 'chat', drawing_id: boardId, text: inp.value });
  inp.value = '';
}
function appendChat(entry) {
  const el = document.getElementById('chat-msgs');
  el.innerHTML += \`<div class="chat-line"><strong style="color:\${entry.color}">\${escapeHtml(entry.user_name)}:</strong> \${escapeHtml(entry.text)}</div>\`;
  el.scrollTop = el.scrollHeight;
}

function exportPng() { window.open('/api/boards/' + encodeURIComponent(boardId) + '/export.png', '_blank'); }
function exportJpg() { window.open('/api/boards/' + encodeURIComponent(boardId) + '/export.jpg', '_blank'); }
function toggleExportMenu(e) {
  e.stopPropagation();
  const menu = document.getElementById('export-menu');
  const open = menu.classList.toggle('open');
  document.getElementById('btn-export-menu').setAttribute('aria-expanded', String(open));
}
function closeExportMenu() {
  document.getElementById('export-menu').classList.remove('open');
  document.getElementById('btn-export-menu').setAttribute('aria-expanded', 'false');
}
document.addEventListener('click', (e) => {
  const wrap = document.getElementById('export-wrap');
  if (wrap && !wrap.contains(e.target)) closeExportMenu();
});
function copyShareLink() {
  navigator.clipboard?.writeText(location.href);
  showToast('Board link copied: ' + location.href);
}
function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    closeFilters(); closeAccessModal(); closeStudioAuth(); closeShortcuts();
  }
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT' || e.target.tagName === 'TEXTAREA' || e.target.isContentEditable) return;
  if (e.code === 'Space') {
    e.preventDefault();
    if (!spaceDown) { spaceDown = true; updateStageCursor(); brushCursor.style.display = 'none'; }
    return;
  }
  if (e.key === 'Tab') { e.preventDefault(); toggleSidebar(); return; }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
    e.preventDefault();
    sendOp({ op: e.shiftKey ? 'redo' : 'undo', drawing_id: boardId });
  } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
    e.preventDefault();
    sendOp({ op: 'redo', drawing_id: boardId });
  } else if (e.key === '[' && brush) {
    updateBrush('size', Math.max(1, Math.round(brush.size - (brush.size > 20 ? 5 : 2))));
  } else if (e.key === ']' && brush) {
    updateBrush('size', Math.min(200, Math.round(brush.size + (brush.size >= 20 ? 5 : 2))));
  } else if (e.key === '?') openShortcuts();
  else if (e.key.toLowerCase() === 'v') selectTool('Move');
  else if (e.key.toLowerCase() === 'm') selectTool('Selection');
  else if (e.key.toLowerCase() === 'l') selectTool('LassoSelection');
  else if (e.key.toLowerCase() === 'b') selectTool('Brush');
  else if (e.key.toLowerCase() === 'p') selectTool('Pencil');
  else if (e.key.toLowerCase() === 'e') selectTool('Eraser');
  else if (e.key.toLowerCase() === 's') selectTool('Blend');
  else if (e.key.toLowerCase() === 'i') selectTool('Eyedropper');
  else if (e.key.toLowerCase() === 'g') selectTool('Paintbucket');
  else if (e.key.toLowerCase() === 'r') selectTool('Rect');
  else if (e.key.toLowerCase() === 'o') selectTool('Ellipse');
  else if (e.key.toLowerCase() === 'u') selectTool('Shape');
  else if (e.key.toLowerCase() === 'h') selectTool('Hand');
  else if (e.key.toLowerCase() === 'z') selectTool('Zoom');
  else if (e.key.toLowerCase() === 'x') swapColors();
});

window.addEventListener('keyup', (e) => {
  if (e.code === 'Space') {
    spaceDown = false;
    updateStageCursor();
  }
});
window.addEventListener('blur', () => {
  if (spaceDown) {
    spaceDown = false;
    updateStageCursor();
  }
});

boot();
</script>
</body>
</html>
`;

export function renderPrivateGateHtml({ isSignedIn, username }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>Private Board | Glacier</title>
${SHARED_FONT_HEAD}
<style>
  body {
    background: #0c0d10; color: #f3f4f6;
    font-family: Inter, system-ui, sans-serif;
    display: grid; place-items: center; min-height: 100vh; margin: 0; padding: 16px;
    background-image: radial-gradient(rgba(255,255,255,0.035) 1px, transparent 1px);
    background-size: 24px 24px;
  }
  .card {
    background: #13151a; border: 1px solid #262a34; border-radius: 16px;
    padding: 28px; width: min(410px, 100%);
    box-shadow: 0 24px 60px rgba(0,0,0,0.55);
  }
  .badge {
    width: 40px; height: 40px; border-radius: 10px;
    background: rgba(245, 158, 11, 0.14); border: 1px solid rgba(245, 158, 11, 0.35);
    color: #fbbf24; display: grid; place-items: center; margin-bottom: 14px;
  }
  h2 { font-family: Archivo, Inter, sans-serif; margin: 0 0 8px; font-size: 20px; }
  p { color: #9ca3af; font-size: 14px; line-height: 1.55; margin: 0 0 18px; }
  input {
    width: 100%; box-sizing: border-box; padding: 9px 11px; border-radius: 8px;
    border: 1px solid #353b4a; background: #0c0d10; color: #f3f4f6; margin-bottom: 10px;
    font-size: 14px;
  }
  .btn {
    width: 100%; padding: 10px 14px; border-radius: 8px; border: 0;
    background: #2563eb; color: #fff; font-weight: 600; cursor: pointer; font-size: 14px;
    text-decoration: none; display: inline-flex; align-items: center; justify-content: center; gap: 7px;
    box-sizing: border-box;
  }
  .btn:hover { background: #3b82f6; }
  .btn-secondary { background: #191c23; border: 1px solid #353b4a; margin-top: 8px; }
  .btn-secondary:hover { background: #20242d; }
  .err { color: #f87171; font-size: 12px; min-height: 16px; margin-bottom: 8px; }
</style>
</head>
<body>
<div class="card">
  <div class="badge">${svgIcon('lock', { size: 20 })}</div>
  <h2>Private Glacier Board</h2>
  ${
    isSignedIn
      ? `<p>Signed in as <strong>@${String(username)}</strong>, but you do not have access to this private board. Ask the board owner to invite your username.</p>
         <a class="btn" href="/">Back to Glacier Home</a>`
      : `<p>This board is private. Sign in with an authorized account to open it, or return home to draw anonymously on public boards.</p>
         <input id="u" type="text" placeholder="Username" autocomplete="username" />
         <input id="p" type="password" placeholder="Password" autocomplete="current-password" onkeydown="if(event.key==='Enter')login()" />
         <div id="err" class="err" role="alert"></div>
         <button class="btn" onclick="login()">Sign in &amp; Open Board</button>
         <a class="btn btn-secondary" href="/">Back to Glacier Home</a>
         <script>
         async function login() {
           const res = await fetch('/api/auth/login', {
             method:'POST', headers:{'Content-Type':'application/json'},
             body: JSON.stringify({ username: document.getElementById('u').value.trim(), password: document.getElementById('p').value })
           });
           const data = await res.json();
           if (!res.ok) { document.getElementById('err').textContent = data.error || 'Sign in failed'; return; }
           location.reload();
         }
         </script>`
  }
</div>
</body>
</html>`;
}
