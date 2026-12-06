export function defineKsQrCard() {
  if (typeof window === "undefined" || typeof HTMLElement === "undefined") return;
  if (customElements.get("ks-qr-card")) return;

  class KsQrCardElement extends HTMLElement {
    static get observedAttributes() {
      return [
        "worker-code",
        "worker-name",
        "trade",
        "city",
        "trust-score",
        "verify-url",
        "qr-svg",
        "verified",
      ];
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
      const code = this.getAttribute("worker-code") ?? "KS-MH-PUN-000101";
      const name = this.getAttribute("worker-name") ?? "Verified Worker";
      const trade = this.getAttribute("trade") ?? "Skilled Worker";
      const city = this.getAttribute("city") ?? "India";
      const trust = this.getAttribute("trust-score") ?? "85";
      const verifyUrl = this.getAttribute("verify-url") ?? "";
      const qrSvg = this.getAttribute("qr-svg") ?? "";
      const verified = this.getAttribute("verified") === "true";

      this.shadowRoot.innerHTML = `
        <style>
          :host { display: block; }
          .card {
            border-radius: 1rem;
            padding: 1rem 1.15rem;
            background: linear-gradient(135deg, #14212b 0%, #0d4b4b 100%);
            color: #ffffff;
            border: 2px solid #ffd166;
            box-shadow: 0 12px 28px rgb(20 33 43 / 0.22);
            display: grid;
            grid-template-columns: 1fr auto;
            gap: 1rem;
            align-items: center;
          }
          .brand {
            font-size: 0.72rem;
            letter-spacing: 0.08em;
            text-transform: uppercase;
            color: #ffd166;
            font-weight: 800;
          }
          h3 {
            margin: 0.2rem 0 0.1rem;
            font-size: 1.15rem;
            line-height: 1.2;
          }
          .meta {
            font-size: 0.85rem;
            color: #d7ebeb;
            text-transform: capitalize;
          }
          .code {
            margin-top: 0.55rem;
            display: inline-block;
            font-family: ui-monospace, monospace;
            font-size: 0.78rem;
            padding: 0.2rem 0.5rem;
            border-radius: 0.35rem;
            background: rgb(255 255 255 / 0.14);
          }
          .badges {
            margin-top: 0.5rem;
            display: flex;
            flex-wrap: wrap;
            gap: 0.4rem;
            font-size: 0.75rem;
            font-weight: 700;
          }
          .badge-trust {
            background: #ffd166;
            color: #14212b;
            padding: 0.2rem 0.55rem;
            border-radius: 9999px;
          }
          .badge-kyc {
            background: ${verified ? "#1b9a6b" : "#64748b"};
            color: #ffffff;
            padding: 0.2rem 0.55rem;
            border-radius: 9999px;
          }
          .qr-frame {
            background: #ffffff;
            padding: 0.45rem;
            border-radius: 0.7rem;
            width: 110px;
            height: 110px;
            display: grid;
            place-items: center;
            color: #14212b;
          }
          .qr-frame svg {
            width: 100%;
            height: 100%;
            display: block;
          }
          .actions {
            grid-column: 1 / -1;
            display: flex;
            flex-wrap: wrap;
            gap: 0.5rem;
          }
          button, a.verify-link {
            min-height: 44px;
            padding: 0.45rem 0.9rem;
            border-radius: 0.6rem;
            border: 1px solid rgb(255 255 255 / 0.28);
            background: rgb(255 255 255 / 0.12);
            color: #ffffff;
            font-weight: 700;
            font-size: 0.82rem;
            cursor: pointer;
            text-decoration: none;
            display: inline-flex;
            align-items: center;
          }
          button.primary {
            background: #d95d00;
            border-color: #d95d00;
          }
        </style>
        <article class="card" aria-label="Digital Work Passport Card">
          <div>
            <div class="brand">KAAM-SETU · Digital Work Passport</div>
            <h3>${name}</h3>
            <div class="meta">${trade} · ${city}</div>
            <div class="code">${code}</div>
            <div class="badges">
              <span class="badge-trust">Trust ${trust}/100</span>
              <span class="badge-kyc">${verified ? "eKYC Verified (Sim)" : "Phone Verified"}</span>
            </div>
          </div>
          <div class="qr-frame" aria-label="Signed Ed25519 QR Code">
            ${qrSvg || `<span style="font-size:11px;text-align:center;">QR ${code}</span>`}
          </div>
          <div class="actions">
            <button type="button" class="primary" id="copy-btn">Copy Verify Link</button>
            <a class="verify-link" href="${verifyUrl}">Open Worker Lite</a>
          </div>
        </article>
      `;

      const copyBtn = this.shadowRoot.getElementById("copy-btn");
      copyBtn?.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(verifyUrl);
          copyBtn.textContent = "Copied!";
          setTimeout(() => {
            copyBtn.textContent = "Copy Verify Link";
          }, 1800);
        } catch {
          // ignore clipboard failure
        }
      });
    }
  }

  customElements.define("ks-qr-card", KsQrCardElement);
}
