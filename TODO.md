# TODO

Shipped in v0.1: Links, Weather, AI Usage (Claude + Cursor), Lit widget grid with drag-reorder, loopback HTTP API, macOS tray, hosts helper, login item, stdio MCP server.

## Next widgets

- [ ] Notes (plain Markdown file in `~/.landingpage/`)
- [ ] Calendar (next few events from macOS Calendar / a CalDAV URL)
- [ ] Now playing
- [ ] Clipboard shelf
- [ ] Search bar that shells out to the desktop (`open`, Spotlight-ish)
- [ ] System vitals (battery, disk, uptime) via the desktop API
- [ ] RSS / GitHub PR inbox
- [ ] Widget catalog: add/remove from a tray instead of a fixed three

## Home screen

- [ ] iOS-style sizes (`1x1`, `2x1`, `2x2`) instead of equal CSS grid cells
- [ ] Multiple desktops / pages
- [ ] Snap to grid while dragging, not just reorder
- [ ] Per-widget settings sheet (location picker, which AI providers, icon upload)
- [ ] Fetch favicons for link tiles
- [ ] Dark/light follow system, plus a user accent color

## AI usage

- [ ] ChatGPT / Codex
- [ ] Gemini
- [ ] GitHub Copilot
- [ ] Claude token refresh without asking the user to re-login (careful: shared credentials file)
- [ ] Switch to official vendor APIs when they exist
- [ ] Optional Anthropic Admin API key in settings for console/API spend (org accounts)
- [ ] Sparkline of the last 7 days

## Desktop / tray

- [ ] Weather location picker (geocode search, not just IP)
- [ ] Windows + Linux tray and hosts/login equivalents
- [ ] Fallback Electron tray shell if `systray2` dies on a given OS
- [ ] Signed macOS app / `pkg` so Gatekeeper stops asking
- [ ] Menu-bar weather + AI % without opening the page
- [ ] Local TLS (`landingpage.local` cert) if a browser starts nagging

## MCP / agents

- [ ] Streamable HTTP MCP on the same loopback server (stdio is Cursor-first)
- [ ] Resources: `landingpage://config`, `landingpage://layout`
- [ ] Prompt: “set up my homepage”
- [ ] Tool to add/edit a link without hand-editing JSON

## Hardening

- [ ] CSRF token or loopback origin check on mutating routes (Host allowlist is the current gate)
- [ ] Don’t serve `node_modules` forever — bundle Lit
- [ ] Integration test for Host-header refusal
- [ ] Refuse `open_desktop` for unexpected URL schemes

## Browser homepage

Browsers block pages from setting themselves as the homepage. Current UI is copy-URL + instructions.

- [ ] Optional Safari `defaults write com.apple.Safari HomePage`
- [ ] Document Chrome “On startup” policies for a locked-down personal Mac
- [ ] New-tab override via a tiny extension, if homepage-on-new-tab matters more than homepage-on-launch
