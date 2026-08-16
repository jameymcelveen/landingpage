# Landing Page

Personal home screen that opens when you launch a browser. Lit web-component widgets on a local Node server, with a menu-bar tray and an MCP server for desktop actions.

Not Electron. The UI is a normal page; a small Node process owns the tray, the HTTP API, and `/etc/hosts` / login-item helpers.

## Quickstart

```bash
npm install
npm start
```

Open [http://127.0.0.1:8787](http://127.0.0.1:8787). Tray menu: Open Landing Page, Settings, Quit.

```bash
npm run dev          # server only, no tray
npm test
npm run mcp          # stdio MCP server
```

Config lives in `~/.landingpage/config.json` (created on first save).

## Widgets

| Widget | What it does |
|---|---|
| **Links** | Icon grid. Each tile opens a URL or a desktop app through the local API. |
| **Weather** | Open-Meteo. Uses IP geolocation until you set lat/lon in config. |
| **AI Usage** | Claude (Claude Code OAuth) and Cursor (local app token). More providers later. |

Drag a widget card to reorder. Layout is saved to config.

## Settings

Gear on the page, or **Settings** from the tray.

- Display name, hostname, links JSON
- Copy URL + per-browser “set as homepage” instructions (browsers will not let a page do this itself)
- Write `127.0.0.1 landingpage.local` into `/etc/hosts` (macOS admin prompt)
- Start the server at login (LaunchAgent)

`http://landingpage.localhost:8787` works without sudo. `landingpage.local` needs the hosts entry; macOS Bonjour also claims `.local`, so the first lookup can be slow.

## Desktop API

Bound to `127.0.0.1` only. Host header must be loopback / `landingpage.local` / `landingpage.localhost`.

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/health` | Liveness |
| GET/PUT | `/api/config` | Widget config |
| GET | `/api/weather` | Forecast |
| GET | `/api/ai-usage` | Claude + Cursor |
| POST | `/api/desktop/open` | `{ url?, app?, path? }` |
| GET/PUT | `/api/hosts` | `{ enabled }` |
| GET/PUT | `/api/launch-at-login` | `{ enabled }` |

## MCP

Stdio server at `src/mcp/index.js`. This repo’s `.cursor/mcp.json` already points Cursor at it.

Tools: `get_config`, `get_weather`, `get_ai_usage`, `list_links`, `open_desktop`, `set_layout`.

## AI usage sources

- **Claude:** macOS Keychain `Claude Code-credentials`, else `~/.claude/.credentials.json`. Calls Anthropic’s OAuth usage endpoint (same data as `/usage` in Claude Code). Tokens stay in memory for one request.
- **Cursor:** read-only `sqlite3` against the local `state.vscdb`, then Cursor’s dashboard/`auth/usage` endpoints. Same constraint: token never written to landingpage config.

Both of those vendor endpoints are unofficial and can change. The widget degrades to “not signed in” rather than inventing numbers.

## Testing

House process: [docs/TESTING.md](docs/TESTING.md). `npm test` runs the full suite.

## Layout

```
src/server/     HTTP, tray, hosts, LaunchAgent, providers
src/client/     Lit widgets
src/mcp/        stdio MCP server
tests/          node:test
```
