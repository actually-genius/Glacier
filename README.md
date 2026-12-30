# ❄️ Glacier

Glacier is a real-time collaborative drawing and painting web studio built with Node.js, React, and WebSockets for artists and teams sketching on shared canvases.

## 🖼️ Previews

| Studio Canvas & Brushes | Shared Canvases Home |
| :---: | :---: |
| ![Studio Canvas](docs/02-studio-canvas-drawing.png) | ![Boards List](docs/05-home-boards-list.png) |
| **Layer Filters** | **Device Settings & Themes** |
| ![Layer Filters](docs/03-layer-filters.png) | ![Device Themes](docs/04-theme-settings.png) |

<details>
<summary>Landing gallery view</summary>

![Home Gallery](docs/01-home-gallery.png)

</details>

## ✨ Features

- 🎨 **Collaborative Studio:** Multi-user drawing over HTTP and WebSockets (JSON or MessagePack) with live cursors, room chat, flood fill, shape tools, `Move` tool, draggable HSV color wheel, and 5 device-level themes.
- 🖌️ **Brush Engine, Layers & Filters:** 26 procedural brush presets across 8 categories (separate Brush and Eraser settings), 27 layer blend modes, 20 image filters, clipping masks, alpha lock, `Ctrl+V` / image import onto layers, and LZ4 undo/redo history.
- 💾 **Board Persistence & `.glacier` Archives:** Automatically persists boards across server restarts and exports canvases to `.png`, `.jpg`, or portable `.glacier` files with an option on import to keep or strip layer owners.
- 🔒 **Accounts, Privacy & Locking:** Allows anonymous drawing alongside `scrypt`-backed accounts (lowercase `[a-z0-9_]` usernames, free-form display names), private invite-only boards, and creator/admin board locking.
- 🛡️ **Admin & Moderation Controls:** Includes first-run `admin:admin` owner onboarding with forced credential change, moderator vs. owner roles, board pinning, configurable home cover refresh intervals, and optional age-based board cleanup.

## 📋 Prerequisites

- **Node.js** `>= 20.0.0` (declared in `package.json`)
- **npm** (bundled with Node.js)

## 📦 Installation

```bash
# 1. Enter the project directory
cd glacier

# 2. Install dependencies
npm install

# 3. Build the React + Vite client bundle into dist/
npm run build
```

## 🚀 Usage

Start the Glacier HTTP + WebSocket server (serves both the home gallery and studio UI):

```bash
npm start -- --host 127.0.0.1 --port 8080
```

or if you're on a server and you want to share it to other devices:

```bash
npm start -- --host 0.0.0.0 --port [your desired port]
```

Then open `http://127.0.0.1:8080` (or `http://[server_ip]:[port]`) in your browser. On first owner sign-in, use `admin` / `admin` to immediately set a permanent owner username and password.


For development, type-checking, or running tests:

```bash
# Watch mode for the Node.js server
npm run dev

# Start Vite dev server for frontend iteration
npm run dev:client

# Run TypeScript type check
npm run typecheck

# Run the full Node.js test suite
npm test
```

Embed Glacier programmatically from Node.js:

```js
import { createGlacierServer } from './src/server/app.js';

const app = createGlacierServer({
  host: '127.0.0.1',
  port: 8080,
  authStoragePath: './data/auth.json',
});

await app.start();
```

## ⚙️ Configuration

| Variable | Default | Required | Description |
| --- | --- | --- | --- |
| `--host` | `127.0.0.1` | No | Network interface address bound by `src/server/main.js`. |
| `--port` | `8080` | No | TCP port for HTTP endpoints and WebSocket (`/ws`) traffic. |
| `--auth-file` | `./data/auth.json` | No | Path for account/session JSON storage; `settings.json` and `boards/*.glacier` persist in its parent directory. |
| `coverRefreshMinutes` | `5` | No | Home thumbnail cache duration in minutes (`0.05`–`1440`), set in Owner Admin settings and saved to `settings.json`. |
| `autoDeleteDays` | `null` (disabled) | No | Days before old boards are pruned (`0.01`–`36500`), set in Owner Admin settings and saved to `settings.json`. |

## 📄 License

⚖️ Licensed under the **[MIT License](LICENSE)**.
