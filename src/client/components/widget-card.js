import { LitElement, css, html } from "lit";

export class WidgetCard extends LitElement {
  static properties = {
    title: { type: String },
  };

  static styles = css`
    :host {
      display: block;
      height: 100%;
    }
    .card {
      height: 100%;
      padding: 18px 18px 16px;
      border: 1px solid var(--line);
      border-radius: var(--radius);
      background: var(--bg-elev);
      box-shadow: var(--shadow);
      backdrop-filter: blur(18px);
    }
    .title {
      font-size: 0.78rem;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: var(--muted);
      margin-bottom: 14px;
    }
  `;

  render() {
    return html`
      <section class="card">
        <div class="title">${this.title}</div>
        <slot></slot>
      </section>
    `;
  }
}

customElements.define("widget-card", WidgetCard);
