import { LitElement, css, html } from "lit";
import { unsafeHTML } from "lit/directives/unsafe-html.js";
import { iconSvg } from "../icons.js";
import "./widget-card.js";

export class LinksWidget extends LitElement {
  static properties = {
    links: { type: Array },
  };

  static styles = css`
    .grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(72px, 1fr));
      gap: 12px;
    }
    button {
      appearance: none;
      border: 0;
      background: transparent;
      color: inherit;
      cursor: pointer;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 8px;
      padding: 4px;
    }
    .icon {
      width: 52px;
      height: 52px;
      border-radius: 16px;
      display: grid;
      place-items: center;
      background: rgba(255, 255, 255, 0.05);
      border: 1px solid var(--line);
    }
    .icon :first-child {
      width: 24px;
      height: 24px;
    }
    .label {
      font-size: 0.75rem;
      color: var(--muted);
      max-width: 72px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    button:hover .icon {
      border-color: rgba(201, 163, 106, 0.5);
      background: rgba(201, 163, 106, 0.1);
    }
  `;

  constructor() {
    super();
    this.links = [];
  }

  async launch(link) {
    await fetch("/api/desktop/open", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        url: link.url,
        app: link.app,
        path: link.path,
      }),
    });
  }

  render() {
    return html`
      <widget-card title="Links">
        <div class="grid">
          ${(this.links ?? []).map(
            (link) => html`
              <button title=${link.title} @click=${() => this.launch(link)}>
                <span class="icon">${unsafeHTML(iconSvg(link.icon))}</span>
                <span class="label">${link.title}</span>
              </button>
            `,
          )}
        </div>
      </widget-card>
    `;
  }
}

customElements.define("links-widget", LinksWidget);
