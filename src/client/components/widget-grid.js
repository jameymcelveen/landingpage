import { LitElement, css, html } from "lit";

export class WidgetGrid extends LitElement {
  static properties = {
    layout: { type: Array },
    draggingId: { state: true },
  };

  static styles = css`
    :host {
      display: block;
    }
    .grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
      gap: 16px;
    }
    .cell {
      min-height: 220px;
    }
    .cell.over {
      outline: 1px dashed var(--accent);
      outline-offset: 4px;
      border-radius: var(--radius);
    }
  `;

  constructor() {
    super();
    this.layout = [];
    this.draggingId = null;
  }

  onDragStart(id, event) {
    this.draggingId = id;
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", id);
  }

  onDragOver(event) {
    event.preventDefault();
  }

  onDrop(targetId, event) {
    event.preventDefault();
    const sourceId = this.draggingId || event.dataTransfer.getData("text/plain");
    this.draggingId = null;
    if (!sourceId || sourceId === targetId) return;
    const next = [...this.layout].sort((a, b) => a.order - b.order);
    const from = next.findIndex((item) => item.id === sourceId);
    const to = next.findIndex((item) => item.id === targetId);
    if (from < 0 || to < 0) return;
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    const layout = next.map((item, index) => ({ ...item, order: index }));
    this.dispatchEvent(
      new CustomEvent("layout-change", { detail: { layout }, bubbles: true, composed: true }),
    );
  }

  render() {
    const items = [...this.layout].sort((a, b) => a.order - b.order);
    return html`
      <div class="grid">
        ${items.map(
          (item) => html`
            <div
              class="cell ${this.draggingId && this.draggingId !== item.id ? "over-ready" : ""}"
              draggable="true"
              @dragstart=${(event) => this.onDragStart(item.id, event)}
              @dragover=${this.onDragOver}
              @drop=${(event) => this.onDrop(item.id, event)}
            >
              <slot name=${item.id}></slot>
            </div>
          `,
        )}
      </div>
    `;
  }
}

customElements.define("widget-grid", WidgetGrid);
