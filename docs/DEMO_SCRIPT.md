# KAAM-SETU — 2-Minute Live Judge Demo Script

**Total Runtime:** ~2:00 minutes  
**Setup:** Run `npm run dev` (works immediately in Demo Mode with seeded data + fixed OTP `123456`).

---

### [0:00 – 0:25] 1. Voice-First Onboarding (Zero Typing, <60s)
- Open `/` in Hindi (`हिं`) or Marathi (`मर`) using the header pill (`EN | हिं | मर`).
- Tap **"Create Profile by Voice (60s)"** (`/onboarding`).
- Tap **"Tap to Speak"** (or **"Try Sample HI/MR Voice"** if mic is unavailable on stage).
- Highlight how Gemini extracts name, trade (`plumber`/`mason`), skills, locality, years, and daily rate into structured JSON, and **reads the summary back aloud** via `SpeechSynthesis`.
- Tap **"Confirm & Create Work Passport"** -> lands directly on `/workers/KS-...`.

### [0:25 – 0:50] 2. AI Portfolio, Signed Ed25519 QR & CR80 ID Card
- Open **Worker Hub** (`/dashboard/worker`) or the worker passport page.
- Show **Photo-to-Portfolio AI**: upload a site work photo -> Web Worker computes SHA-256 + 64-bit dHash duplicate check off-main-thread + Gemini Vision scores quality & authenticity (`plausiblyRealSiteWork`).
- Drag the `<ks-before-after>` slider across the bathroom/tile before-after work proof.
- Point out the **`<ks-qr-card>`** signed with an **`Ed25519` JWT (`jose`)** + click **Export CR80 ID PDF** (`85.6mm × 53.98mm`) or **Work Resume PDF**.

### [0:50 – 1:15] 3. Customer QR Scan & Semantic Discovery
- Tap **"Open Worker Lite"** from the QR card (or visit `/verify/KS-MH-PUN-000101`) — show instant zero-install verification and **Web Crypto Ed25519** signature check (`Authentic`), with phone number **masked** until hire (DPDP privacy).
- Open **Find Workers** (`/workers`), type semantic query `"someone who fixes bathroom leaks near Hadapsar"`, and click **Smart Match**.
- Highlight the **Top 5 AI matches**, explicit 5-factor score breakdown, 1-line `"Why this match"`, OpenStreetMap toggle, and 3-worker Compare modal.

### [1:15 – 1:45] 4. Fair-Wage Job Pipeline → Hire → Confirmed Review → Trust Score Rises
- Open `/jobs` -> test typing a low budget (e.g., `₹800` for 2 days in Pune) to trigger the red **Fair-Wage Guard Alert** and 1-click fair adjustment.
- Open `/jobs/40000000-0000-4000-8000-000000000001`:
  1. Click **"Hire (Fair Checklist)"**, confirm the 3 worker-safety/wage protections -> auto-generates the bilingual **Dispute-Safe Summary** and **unlocks the worker's phone number**.
  2. Click **"Confirm Completion"** -> job moves to `completed` (+confirmed jobs points).
  3. Click **"Leave Verified Review"** (only unlocked after confirmed completion!) -> submit `5★` review.
  4. Point to the updated **Trust Score** rising transparently with every point explained in `<ks-trust-meter>`.

### [1:45 – 2:00] 5. Measurable Impact Dashboard
- Open `/impact` to show combined pilot + live metrics: **1,260+ workers onboarded**, **+28% avg earnings uplift**, **~45s average voice onboarding**, and city-wise cohort analytics.
- Close with tagline: *"KAAM-SETU: Har Hunar Ki Pehchaan. Har Worker Ko Kaam."*
