export function defineKsBeforeAfter() {
  if (typeof window === "undefined" || typeof HTMLElement === "undefined") return;
  if (customElements.get("ks-before-after")) return;

  class KsBeforeAfterElement extends HTMLElement {
    static get observedAttributes() {
      return ["before", "after", "title", "position"];
    }

    private pos = 52;

    constructor() {
      super();
      this.attachShadow({ mode: "open" });
    }

    connectedCallback() {
      const initial = Number(this.getAttribute("position") ?? 52);
      this.pos = Number.isFinite(initial) ? Math.max(0, Math.min(100, initial)) : 52;
      this.render();
    }

    attributeChangedCallback() {
      this.render();
    }

    private async exportComparisonCanvas() {
      const beforeSrc = this.getAttribute("before") || "";
      const afterSrc = this.getAttribute("after") || "";
      const title = this.getAttribute("title") || "KAAM-SETU Work Proof";
      if (!afterSrc) return;

      const loadImg = (src: string) =>
        new Promise<HTMLImageElement>((resolve, reject) => {
          const img = new Image();
          img.crossOrigin = "anonymous";
          img.onload = () => resolve(img);
          img.onerror = reject;
          img.src = src;
        });

      try {
        const [afterImg, beforeImg] = await Promise.all([
          loadImg(afterSrc),
          beforeSrc ? loadImg(beforeSrc) : Promise.resolve(null),
        ]);
        const canvas = document.createElement("canvas");
        canvas.width = 1200;
        canvas.height = 520;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        ctx.fillStyle = "#14212b";
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        if (beforeImg) {
          ctx.drawImage(beforeImg, 24, 64, 560, 420);
          ctx.drawImage(afterImg, 616, 64, 560, 420);
        } else {
          ctx.drawImage(afterImg, 300, 64, 600, 420);
        }

        ctx.fillStyle = "#ffd166";
        ctx.font = "bold 24px sans-serif";
        ctx.fillText(`KAAM-SETU · ${title}`, 24, 40);

        const url = canvas.toDataURL("image/png");
        const a = document.createElement("a");
        a.href = url;
        a.download = `kaamsetu-proof-${Date.now()}.png`;
        a.click();
      } catch {
        // ignore cross-origin image export issues
      }
    }

    private render() {
      if (!this.shadowRoot) return;
      const before = this.getAttribute("before") ?? "";
      const after = this.getAttribute("after") ?? "";
      const title = this.getAttribute("title") ?? "Before & After Comparison";

      this.shadowRoot.innerHTML = `
        <style>
          :host { display: block; }
          .frame {
            position: relative;
            border-radius: 1rem;
            overflow: hidden;
            border: 1.5px solid var(--ks-border, #d9cfc2);
            background: #14212b;
          }
          .stage {
            position: relative;
            width: 100%;
            aspect-ratio: 16 / 10;
            overflow: hidden;
            user-select: none;
          }
          .stage img {
            position: absolute;
            inset: 0;
            width: 100%;
            height: 100%;
            object-fit: cover;
            display: block;
          }
          .before-layer {
            clip-path: inset(0 calc(100% - var(--pos, ${this.pos}%)) 0 0);
          }
          .divider {
            position: absolute;
            inset-block: 0;
            left: var(--pos, ${this.pos}%);
            width: 3px;
            background: #ffd166;
            box-shadow: 0 0 8px rgb(0 0 0 / 0.5);
            pointer-events: none;
          }
          .controls {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            justify-content: space-between;
            gap: 0.5rem;
            padding: 0.6rem 0.9rem;
            background: var(--ks-bg-subtle, #f5efe6);
            color: var(--ks-text-primary, #14212b);
            font-size: 0.84rem;
          }
          input[type="range"] {
            flex: 1 1 160px;
            min-height: 44px;
            accent-color: #d95d00;
          }
          button {
            min-height: 44px;
            padding: 0.45rem 0.85rem;
            border-radius: 0.6rem;
            border: 1px solid #0d6e6e;
            background: #0d6e6e;
            color: #ffffff;
            font-weight: 700;
            cursor: pointer;
          }
        </style>
        <figure class="frame" style="--pos: ${this.pos}%">
          <div class="stage">
            <img src="${after}" alt="${title} — after work" loading="lazy" decoding="async" />
            ${
              before
                ? `<img class="before-layer" src="${before}" alt="${title} — before work" loading="lazy" decoding="async" />
                   <div class="divider" aria-hidden="true"></div>`
                : ""
            }
          </div>
          <figcaption class="controls">
            ${
              before
                ? `<label for="slider" style="font-weight:600;">Slide Before/After</label>
                   <input id="slider" type="range" min="0" max="100" value="${this.pos}" aria-label="Compare before and after work photo" />`
                : `<span>${title}</span>`
            }
            <button type="button" id="export-btn">Export PNG</button>
          </figcaption>
        </figure>
      `;

      const slider = this.shadowRoot.getElementById("slider") as HTMLInputElement | null;
      const frame = this.shadowRoot.querySelector(".frame") as HTMLElement | null;
      slider?.addEventListener("input", (e) => {
        const val = Number((e.target as HTMLInputElement).value);
        this.pos = val;
        frame?.style.setProperty("--pos", `${val}%`);
      });

      const exportBtn = this.shadowRoot.getElementById("export-btn");
      exportBtn?.addEventListener("click", () => {
        void this.exportComparisonCanvas();
      });
    }
  }

  customElements.define("ks-before-after", KsBeforeAfterElement);
}
