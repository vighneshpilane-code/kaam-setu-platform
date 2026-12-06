# KAAM-SETU — 5-Slide Hackathon Pitch Outline

**One-Line Hook:**

> _"India has 400 million skilled builders, plumbers, and electricians who build our cities—yet have zero verifiable proof of their craft; KAAM-SETU turns 60 seconds of voice into a cryptographically signed digital Work Passport."_

---

### Slide 1 — The Invisible Workforce Gap

- **Visual**: Side-by-side of a skilled mason vs. an unverified WhatsApp forwarding chain.
- **Core Insight**: Masons, plumbers, carpenters, and electricians lose up to 30% of potential income to middlemen because they lack portable proof of work, while homeowners fear poor quality or wage disputes.

### Slide 2 — The Solution: Work Passport, Not Just Another Listing App

- **Core Thesis**: _"A worker's skill is a verifiable credential, not a claim."_
- **60s Voice-First Onboarding**: Speak Hindi, Marathi, or English -> Gemini Flash structures profile + reads back aloud -> mints an **Ed25519 signed QR Passport** + printable **CR80 ID card**.
- **Worker Lite**: Customers scan the QR and verify authenticity offline/3G with zero app install.

### Slide 3 — Anti-Fraud AI & Transparent 0–100 Trust Score

- **Zero Black Box**: Identity (`20`) + Portfolio Authenticity (`20`) + Confirmed Jobs (`25`) + Recency-Weighted Ratings (`20`) + Completeness (`5`) + Response (`10`).
- **Proof Authenticity**: Web Worker 64-bit perceptual dHash catches stolen/duplicate photos + EXIF GPS check + Gemini Vision plausibility audit.
- **Confirmed-Only Reviews**: Postgres triggers & API guards block fake reviews unless a job is completed and confirmed.

### Slide 4 — Built for Fairness, Safety & 3G Bharat

- **Fair-Wage Guard**: City-wise trade wage floor alerts customers before underpaying.
- **DPDP Privacy & Dispute-Safe Terms**: Phone numbers stay masked until hire acceptance; AI generates plain-language bilingual scope & UPI payment terms.
- **Patchy-Network Resilient**: Serwist PWA + IndexedDB Background Sync + automatic low-bandwidth mode.

### Slide 5 — Measurable Impact & Scale Roadmap

- **Pilot Impact**: 1,260+ workers onboarded · **+28% avg earnings uplift** · **~45s average onboarding** · **85%+ voice-created**.
- **Scale Path**: WhatsApp Bot & Feature-Phone IVR → Live DigiLocker / e-Shram eKYC → NPCI UPI Milestone Escrow → NSDC / PMKVY Skill Integration.
