import { LitElement, css, html } from "lit";
import "./widget-card.js";

export class WeatherWidget extends LitElement {
  static properties = {
    weather: { type: Object },
  };

  static styles = css`
    .temp {
      font-size: 4rem;
      letter-spacing: -0.06em;
      line-height: 0.95;
      font-weight: 500;
    }
    .condition {
      font-size: 1.15rem;
      margin-top: 6px;
    }
    .meta,
    .row {
      color: var(--muted);
    }
    .meta {
      margin-top: 8px;
    }
    .row {
      display: flex;
      gap: 16px;
      margin-top: 18px;
      font-size: 0.92rem;
    }
  `;

  render() {
    const w = this.weather;
    if (!w) {
      return html`<widget-card title="Weather"><p class="meta">Waiting on the sky…</p></widget-card>`;
    }
    const unit = (w.units?.temperature ?? "°").replace("°C", "°");
    return html`
      <widget-card title="Weather">
        <div class="temp">${Math.round(w.temperature)}${unit}</div>
        <div class="condition">${w.label}</div>
        <div class="meta">${w.place ?? "Local"}</div>
        <div class="row">
          <span>H ${Math.round(w.high)}${unit}</span>
          <span>L ${Math.round(w.low)}${unit}</span>
          <span>${Math.round(w.wind)} ${w.units?.wind ?? ""}</span>
        </div>
      </widget-card>
    `;
  }
}

customElements.define("weather-widget", WeatherWidget);
