import { LitElement, css, html } from "lit";
import "./widget-grid.js";
import "./links-widget.js";
import "./weather-widget.js";
import "./ai-usage-widget.js";
import "./settings-panel.js";

function greeting(name) {
  const hour = new Date().getHours();
  const when = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  return name ? `${when}, ${name}` : when;
}

function clockParts() {
  const now = new Date();
  return {
    time: new Intl.DateTimeFormat(undefined, {
      hour: "numeric",
      minute: "2-digit",
    }).format(now),
    date: new Intl.DateTimeFormat(undefined, {
      weekday: "long",
      month: "long",
      day: "numeric",
    }).format(now),
  };
}

export class LandingApp extends LitElement {
  static properties = {
    config: { state: true },
    weather: { state: true },
    usage: { state: true },
    settingsOpen: { state: true },
    clock: { state: true },
    error: { state: true },
  };

  static styles = css`
    :host {
      display: block;
      min-height: 100vh;
    }
    .shell {
      max-width: 1120px;
      margin: 0 auto;
      padding: 28px 24px 64px;
    }
    header {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 16px;
      margin-bottom: 28px;
    }
    .hello {
      font-size: 1.35rem;
      letter-spacing: -0.02em;
    }
    .date {
      color: var(--muted);
      margin-top: 4px;
      font-size: 0.95rem;
    }
    .clock {
      font-variant-numeric: tabular-nums;
      font-size: 2.4rem;
      letter-spacing: -0.04em;
      line-height: 1;
    }
    .gear {
      appearance: none;
      border: 1px solid var(--line);
      background: var(--bg-elev);
      color: var(--text);
      width: 40px;
      height: 40px;
      border-radius: 12px;
      cursor: pointer;
      backdrop-filter: blur(16px);
    }
    .gear:hover {
      border-color: rgba(201, 163, 106, 0.45);
    }
    .status {
      color: var(--muted);
      margin: 24px 0;
    }
    .error {
      color: var(--danger);
    }
  `;

  constructor() {
    super();
    this.config = null;
    this.weather = null;
    this.usage = null;
    this.settingsOpen = location.hash === "#settings";
    this.clock = clockParts();
    this.error = "";
    this._timer = null;
  }

  connectedCallback() {
    super.connectedCallback();
    this._timer = setInterval(() => {
      this.clock = clockParts();
    }, 15_000);
    window.addEventListener("hashchange", this._onHash);
    this.reload();
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    clearInterval(this._timer);
    window.removeEventListener("hashchange", this._onHash);
  }

  _onHash = () => {
    this.settingsOpen = location.hash === "#settings";
  };

  async reload() {
    try {
      const cfgRes = await fetch("/api/config");
      const cfgBody = await cfgRes.json();
      this.config = cfgBody.config;
      const [weather, usage] = await Promise.all([
        fetch("/api/weather").then((r) => r.json()),
        fetch("/api/ai-usage").then((r) => r.json()),
      ]);
      this.weather = weather.error ? null : weather;
      this.usage = usage.error ? null : usage;
      this.error = weather.error || usage.error || "";
    } catch (err) {
      this.error = err.message;
    }
  }

  openSettings = () => {
    location.hash = "settings";
    this.settingsOpen = true;
  };

  closeSettings = () => {
    history.replaceState(null, "", " ");
    this.settingsOpen = false;
  };

  onLayoutChange = async (event) => {
    const layout = event.detail.layout;
    const res = await fetch("/api/config", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ layout }),
    });
    const body = await res.json();
    this.config = body.config;
  };

  onConfigSaved = (event) => {
    this.config = event.detail.config;
    this.reload();
  };

  renderWidget(item) {
    if (item.type === "links") {
      return html`<links-widget .links=${this.config.links}></links-widget>`;
    }
    if (item.type === "weather") {
      return html`<weather-widget .weather=${this.weather}></weather-widget>`;
    }
    if (item.type === "ai-usage") {
      return html`<ai-usage-widget .usage=${this.usage}></ai-usage-widget>`;
    }
    return html``;
  }

  render() {
    const name = this.config?.displayName;
    const layout = [...(this.config?.layout ?? [])].sort((a, b) => a.order - b.order);
    return html`
      <div class="shell">
        <header>
          <div>
            <div class="hello">${greeting(name)}</div>
            <div class="date">${this.clock.date}</div>
          </div>
          <div style="display:flex;align-items:center;gap:12px">
            <div class="clock">${this.clock.time}</div>
            <button class="gear" title="Settings" @click=${this.openSettings}>⚙</button>
          </div>
        </header>
        ${this.config
          ? html`
              <widget-grid .layout=${layout} @layout-change=${this.onLayoutChange}>
                ${layout.map(
                  (item) => html`
                    <div slot=${item.id} data-widget-id=${item.id}>${this.renderWidget(item)}</div>
                  `,
                )}
              </widget-grid>
            `
          : html`<p class="status">Loading the home screen…</p>`}
        ${this.error ? html`<p class="error">${this.error}</p>` : ""}
      </div>
      <settings-panel
        .open=${this.settingsOpen}
        .config=${this.config}
        @close=${this.closeSettings}
        @saved=${this.onConfigSaved}
      ></settings-panel>
    `;
  }
}

customElements.define("landing-app", LandingApp);
