import { LitElement, css, html } from "lit";
import "./widget-card.js";

function formatReset(iso) {
  if (!iso) return "";
  const date =
    typeof iso === "number" || /^\d+$/.test(String(iso))
      ? new Date(Number(iso) < 1e12 ? Number(iso) * 1000 : Number(iso))
      : new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return `resets ${new Intl.DateTimeFormat(undefined, {
    weekday: "short",
    hour: "numeric",
    minute: "2-digit",
  }).format(date)}`;
}

function formatUsed(provider) {
  if (provider.unit === "usd") {
    const used = provider.used?.toFixed?.(2) ?? provider.used;
    const limit = provider.limit?.toFixed?.(2) ?? provider.limit;
    return `$${used} / $${limit}`;
  }
  if (provider.unit === "requests") {
    return `${provider.used} / ${provider.limit} requests`;
  }
  return "";
}

export class AiUsageWidget extends LitElement {
  static properties = {
    usage: { type: Object },
  };

  static styles = css`
    .provider + .provider {
      margin-top: 18px;
      padding-top: 16px;
      border-top: 1px solid var(--line);
    }
    .name {
      display: flex;
      justify-content: space-between;
      gap: 8px;
      font-weight: 560;
    }
    .bar {
      height: 8px;
      border-radius: 99px;
      background: rgba(255, 255, 255, 0.06);
      overflow: hidden;
      margin: 8px 0 6px;
    }
    .fill {
      height: 100%;
      background: linear-gradient(90deg, var(--accent), #e4c38a);
    }
    .fill.warn {
      background: var(--danger);
    }
    .meta,
    .empty {
      color: var(--muted);
      font-size: 0.85rem;
    }
    .windows {
      display: grid;
      gap: 8px;
      margin-top: 8px;
    }
  `;

  renderProvider(provider) {
    if (!provider.available) {
      return html`
        <div class="provider">
          <div class="name">${provider.label}</div>
          <div class="empty">${provider.detail ?? "Not available"}</div>
        </div>
      `;
    }

    if (provider.provider === "claude") {
      return html`
        <div class="provider">
          <div class="name">
            <span>${provider.label}</span>
            <span class="meta">${provider.plan ?? ""}</span>
          </div>
          <div class="windows">
            ${provider.windows.map((window) => html`
              <div>
                <div class="name">
                  <span class="meta">${window.title}</span>
                  <span class="meta">${Math.round(window.usedPercent)}%</span>
                </div>
                <div class="bar">
                  <div
                    class="fill ${window.usedPercent >= 80 ? "warn" : ""}"
                    style=${`width:${Math.min(100, window.usedPercent)}%`}
                  ></div>
                </div>
                <div class="meta">${formatReset(window.resetsAt)}</div>
              </div>
            `)}
          </div>
        </div>
      `;
    }

    return html`
      <div class="provider">
        <div class="name">
          <span>${provider.label}</span>
          <span class="meta">${Math.round(provider.usedPercent ?? 0)}%</span>
        </div>
        <div class="bar">
          <div
            class="fill ${(provider.usedPercent ?? 0) >= 80 ? "warn" : ""}"
            style=${`width:${Math.min(100, provider.usedPercent ?? 0)}%`}
          ></div>
        </div>
        <div class="meta">${formatUsed(provider)} ${formatReset(provider.periodEnd)}</div>
      </div>
    `;
  }

  render() {
    const providers = this.usage?.providers ?? [];
    return html`
      <widget-card title="AI Usage">
        ${providers.length
          ? providers.map((provider) => this.renderProvider(provider))
          : html`<p class="empty">Checking Claude and Cursor…</p>`}
      </widget-card>
    `;
  }
}

customElements.define("ai-usage-widget", AiUsageWidget);
