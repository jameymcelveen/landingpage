import { LitElement, css, html } from "lit";

export class SettingsPanel extends LitElement {
  static properties = {
    open: { type: Boolean, reflect: true },
    config: { type: Object },
    hostsPresent: { state: true },
    launchEnabled: { state: true },
    copied: { state: true },
    message: { state: true },
  };

  static styles = css`
    .backdrop {
      position: fixed;
      inset: 0;
      background: rgba(0, 0, 0, 0.45);
      display: none;
    }
    .panel {
      position: fixed;
      top: 0;
      right: 0;
      height: 100vh;
      width: min(420px, 100vw);
      background: #12141a;
      border-left: 1px solid var(--line);
      padding: 24px;
      overflow: auto;
      transform: translateX(100%);
      transition: transform 160ms ease;
    }
    :host([open]) .backdrop {
      display: block;
    }
    :host([open]) .panel {
      transform: none;
    }
    h2 {
      margin: 0 0 8px;
      font-size: 1.2rem;
    }
    h3 {
      margin: 22px 0 8px;
      font-size: 0.82rem;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: var(--muted);
    }
    label {
      display: block;
      margin: 10px 0 6px;
      color: var(--muted);
      font-size: 0.85rem;
    }
    input,
    textarea {
      width: 100%;
      background: #0b0c0e;
      color: var(--text);
      border: 1px solid var(--line);
      border-radius: 10px;
      padding: 8px 10px;
    }
    textarea {
      min-height: 140px;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 0.8rem;
    }
    .row {
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
      margin-top: 10px;
    }
    button {
      appearance: none;
      border: 1px solid var(--line);
      background: rgba(255, 255, 255, 0.04);
      color: var(--text);
      border-radius: 10px;
      padding: 8px 12px;
      cursor: pointer;
    }
    button.primary {
      background: var(--accent);
      color: #1a140c;
      border-color: transparent;
    }
    p,
    li {
      color: var(--muted);
      font-size: 0.92rem;
      line-height: 1.45;
    }
    .flash {
      color: var(--ok);
    }
  `;

  constructor() {
    super();
    this.open = false;
    this.config = null;
    this.hostsPresent = false;
    this.launchEnabled = false;
    this.copied = false;
    this.message = "";
  }

  updated(changed) {
    if (changed.has("open") && this.open) this.refreshFlags();
  }

  get origin() {
    const port = this.config?.server?.port ?? 8787;
    const host = this.config?.hostname ?? "landingpage.local";
    return `http://${host}:${port}`;
  }

  async refreshFlags() {
    try {
      const [hosts, launch] = await Promise.all([
        fetch("/api/hosts").then((r) => r.json()),
        fetch("/api/launch-at-login").then((r) => r.json()),
      ]);
      this.hostsPresent = Boolean(hosts.present);
      this.launchEnabled = Boolean(launch.enabled);
    } catch {
      // Settings still usable without these flags.
    }
  }

  close = () => {
    this.dispatchEvent(new CustomEvent("close", { bubbles: true, composed: true }));
  };

  async copyUrl() {
    await navigator.clipboard.writeText(this.origin);
    this.copied = true;
    setTimeout(() => {
      this.copied = false;
    }, 1500);
  }

  async save() {
    const displayName = this.renderRoot.querySelector("#displayName").value.trim();
    const hostname = this.renderRoot.querySelector("#hostname").value.trim();
    const linksRaw = this.renderRoot.querySelector("#links").value;
    let links;
    try {
      links = JSON.parse(linksRaw);
    } catch {
      this.message = "Links JSON is invalid.";
      return;
    }
    const res = await fetch("/api/config", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ displayName, hostname, links }),
    });
    const body = await res.json();
    this.message = "Saved.";
    this.dispatchEvent(
      new CustomEvent("saved", { detail: { config: body.config }, bubbles: true, composed: true }),
    );
  }

  async toggleHosts(enabled) {
    this.message = enabled ? "macOS will ask for an admin password." : "Removing hosts entry…";
    const res = await fetch("/api/hosts", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ enabled }),
    });
    const body = await res.json();
    if (!res.ok) {
      this.message = body.error ?? "Hosts update failed.";
      return;
    }
    this.hostsPresent = body.present;
    this.message = body.present ? "landingpage.local now points at this machine." : "Hosts entry removed.";
  }

  async toggleLaunch(enabled) {
    const res = await fetch("/api/launch-at-login", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ enabled }),
    });
    const body = await res.json();
    this.launchEnabled = body.enabled;
    this.message = body.enabled ? "Will start at login." : "Removed from login items.";
  }

  render() {
    const config = this.config;
    return html`
      <div class="backdrop" @click=${this.close}></div>
      <aside class="panel">
        <h2>Settings</h2>
        <p>Widgets live on a local server. The tray icon starts it and this panel configures it.</p>
        ${config
          ? html`
              <label for="displayName">Display name</label>
              <input id="displayName" .value=${config.displayName ?? ""} />
              <label for="hostname">Hostname</label>
              <input id="hostname" .value=${config.hostname ?? "landingpage.local"} />
              <label for="links">Links JSON</label>
              <textarea id="links">${JSON.stringify(config.links ?? [], null, 2)}</textarea>
              <div class="row">
                <button class="primary" @click=${() => this.save()}>Save</button>
              </div>
            `
          : ""}

        <h3>Make this the homepage</h3>
        <p>Browsers will not let a page set itself as the homepage. Copy the URL, then:</p>
        <ul>
          <li><strong>Chrome:</strong> chrome://settings/onStartup → Open a specific page → Add ${this.origin}</li>
          <li><strong>Safari:</strong> Settings → General → Homepage</li>
          <li><strong>Firefox:</strong> about:preferences#home</li>
        </ul>
        <div class="row">
          <button @click=${() => this.copyUrl()}>${this.copied ? "Copied" : "Copy URL"}</button>
        </div>
        <p>
          <code>*.localhost</code> already resolves without sudo:
          <code>http://landingpage.localhost:${config?.server?.port ?? 8787}</code>.
          The hosts button writes <code>landingpage.local</code> into /etc/hosts.
        </p>
        <div class="row">
          ${this.hostsPresent
            ? html`<button @click=${() => this.toggleHosts(false)}>Remove hosts entry</button>`
            : html`<button class="primary" @click=${() => this.toggleHosts(true)}>Add landingpage.local to hosts</button>`}
        </div>

        <h3>Tray / login</h3>
        <p>Keep the server in the menu bar. Optional: start it when you log in.</p>
        <div class="row">
          ${this.launchEnabled
            ? html`<button @click=${() => this.toggleLaunch(false)}>Don't start at login</button>`
            : html`<button @click=${() => this.toggleLaunch(true)}>Start at login</button>`}
        </div>
        ${this.message ? html`<p class="flash">${this.message}</p>` : ""}
      </aside>
    `;
  }
}

customElements.define("settings-panel", SettingsPanel);
