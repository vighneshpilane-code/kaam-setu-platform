import type { TrustComponent } from "@/lib/types";

export function defineKsTrustMeter() {
  if (typeof window === "undefined" || typeof HTMLElement === "undefined") return;
  if (customElements.get("ks-trust-meter")) return;

  class KsTrustMeterElement extends HTMLElement {
    static get observedAttributes() {
      return ["score", "label", "breakdown"];
    }

    constructor() {
      super();
      this.attachShadow({ mode: "open" });
    }

    connectedCallback() {
      this.render();
    }

    attributeChangedCallback() {
      this.render();
    }

    private render() {
      if (!this.shadowRoot) return;
      const score = Math.max(0, Math.min(100, Number(this.getAttribute("score") ?? 0)));
      const label = this.getAttribute("label") ?? "KAAM-SETU Trust Score";
      let breakdown: TrustComponent[] = [];
      try {
        const raw = this.getAttribute("breakdown");
        if (raw) breakdown = JSON.parse(raw) as TrustComponent[];
      } catch {
        breakdown = [];
      }

      const tierColor = score >= 80 ? "#0d6e6e" : score >= 60 ? "#d95d00" : "#7c5832";
      const tierText = score >= 80 ? "Trusted Pro" : score >= 60 ? "Verified" : "Starter";

      this.shadowRoot.innerHTML = `
        <style>
          :host {
            display: block;
            font-family: inherit;
            color: inherit;
          }
          .wrap {
            border: 1.5px solid var(--ks-border, #d9cfc2);
            border-radius: 1rem;
            padding: 1rem;
            background: var(--ks-bg-card, #ffffff);
          }
          .top {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 0.75rem;
            margin-bottom: 0.5rem;
          }
          .title {
            font-weight: 700;
            font-size: 0.95rem;
          }
          .score-pill {
            display: inline-flex;
            align-items: baseline;
            gap: 0.25rem;
            padding: 0.25rem 0.65rem;
            border-radius: 9999px;
            background: ${tierColor};
            color: #ffffff;
            font-weight: 800;
            font-size: 0.9rem;
          }
          meter.main-meter {
            width: 100%;
            height: 0.9rem;
            border-radius: 9999px;
          }
          details {
            margin-top: 0.75rem;
          }
          summary {
            cursor: pointer;
            font-size: 0.85rem;
            font-weight: 600;
            color: ${tierColor};
            min-height: 40px;
            display: flex;
            align-items: center;
          }
          .rows {
            display: grid;
            gap: 0.6rem;
            margin-top: 0.6rem;
          }
          .row {
            font-size: 0.82rem;
          }
          .row-head {
            display: flex;
            justify-content: space-between;
            font-weight: 600;
            margin-bottom: 0.2rem;
          }
          meter.sub-meter {
            width: 100%;
            height: 0.5rem;
          }
          .explain {
            margin: 0.15rem 0 0;
            opacity: 0.8;
            font-size: 0.76rem;
          }
        </style>
        <div class="wrap" role="region" aria-label="${label}">
          <div class="top">
            <span class="title">${label} · ${tierText}</span>
            <output class="score-pill">${score} / 100</output>
          </div>
          <meter
            class="main-meter"
            min="0"
            max="100"
            low="45"
            high="75"
            optimum="95"
            value="${score}"
            aria-label="${label}: ${score} out of 100"
          >${score}%</meter>
          ${
            breakdown.length > 0
              ? `<details open>
                  <summary>Transparent point breakdown (No black box)</summary>
                  <div class="rows">
                    ${breakdown
                      .map(
                        (c) => `
                      <div class="row">
                        <div class="row-head">
                          <span>${c.label}</span>
                          <span>${c.score} / ${c.maxScore}</span>
                        </div>
                        <meter class="sub-meter" min="0" max="${c.maxScore}" value="${c.score}"></meter>
                        <p class="explain">${c.explanation}</p>
                      </div>
                    `
                      )
                      .join("")}
                  </div>
                </details>`
              : ""
          }
        </div>
      `;
    }
  }

  customElements.define("ks-trust-meter", KsTrustMeterElement);
}
