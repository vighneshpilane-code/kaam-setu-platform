# KAAM-SETU Architecture & Browser Support Matrix

## 1. Five-Line Product Summary

1. **KAAM-SETU** gives India's informal skilled workers a cryptographically verifiable digital Work Passport (`KS-XX-XXX-######`) instead of unverified word-of-mouth claims.
2. Workers onboard in under **60 seconds by voice** in Hindi, Marathi, or English via Gemini Flash audio-to-JSON extraction with spoken read-back confirmation.
3. Every uploaded site photo is compressed off-main-thread, fingerprinted via SHA-256 + 64-bit dHash duplicate checks, audited by Gemini Vision, and showcased on a before/after slider.
4. Customers discover nearby workers via PostGIS/Haversine distance, pgvector semantic search, side-by-side comparison, and an open **0–100 Trust Score** with zero black box.
5. Fair-Wage Guard, DPDP phone masking until hire, Ed25519 signed QR cards, offline IndexedDB Background Sync, and Realtime job pipelines work seamlessly from 360px budget Android devices.

---

## 2. System Architecture Diagram

```mermaid
flowchart TB
  subgraph Client["Budget Android / PWA Client (360px+, Offline-First)"]
    UI["Next.js 15 App Router UI + Shadow DOM Web Components"]
    Voice["Web Speech API + MediaRecorder (audio/webm)"]
    WorkerThread["Web Worker (Canvas Resize + SHA-256 + 64-bit dHash)"]
    IDB["IndexedDB Offline Queue + Serwist Service Worker"]
    CryptoClient["Web Crypto Ed25519 Verifier + BarcodeDetector"]
  end

  subgraph Server["Next.js 15 Server Actions & Route Handlers"]
    Auth["OTP / Demo OTP / WebAuthn + httpOnly Session"]
    AI["lib/ai (Gemini Flash + Pro + Embeddings + Fallbacks)"]
    Trust["lib/trust (0-100 Transparent Calculator)"]
    Cred["lib/credential (jose Ed25519 Signer & JWKS)"]
    Guard["CSRF + Rate Limiter + Fair-Wage Guard"]
  end

  subgraph Data["Supabase & Automation Backplane"]
    PG["Postgres + PostGIS (ST_DWithin) + pgvector + RLS"]
    Storage["Supabase Storage (kaamsetu-media)"]
    Realtime["Supabase Realtime + Web Push VAPID"]
    N8N["n8n Notification Workflow (WhatsApp / SMS / Push)"]
  end

  UI --> Auth
  Voice --> AI
  UI --> WorkerThread --> AI
  UI --> IDB
  CryptoClient --> Cred
  Auth --> PG
  AI --> PG
  Trust --> PG
  AI --> Storage
  Guard --> PG
  Server --> Realtime
  Server --> N8N
```

---

## 3. Folder Structure

```text
kaam-setu/
├── .env.example
├── next.config.ts
├── postcss.config.mjs
├── tsconfig.json
├── vitest.config.ts
├── playwright.config.ts
├── n8n/kaam-setu-notifications.json
├── supabase/
│   ├── migrations/
│   │   ├── 0001_extensions_and_types.sql
│   │   ├── 0002_core_tables.sql
│   │   ├── 0003_functions_and_rls.sql
│   │   └── 0004_storage_and_realtime.sql
│   └── seed.sql
├── public/
│   ├── manifest.webmanifest
│   ├── icons/
│   ├── captions/voice-intro-{en,hi,mr}.vtt
│   └── images/demo-work/*.svg
├── src/
│   ├── app/
│   │   ├── sw.ts
│   │   ├── .well-known/kaamsetu-jwks.json/route.ts
│   │   ├── api/... (auth, workers, portfolio, jobs, reviews, ai/*, credentials/*, push, share-target, impact, og)
│   │   └── [locale]/ (layout, page, auth, onboarding, workers, workers/[id], verify/[id], jobs, jobs/[id], dashboard/worker, dashboard/customer, impact)
│   ├── actions/ (workers.ts, jobs.ts)
│   ├── components/ (ui, icons, layout, auth, onboarding, portfolio, workers, jobs, dashboards, verify)
│   ├── web-components/ (ks-trust-meter.ts, ks-before-after.ts, ks-qr-card.ts, register.ts)
│   ├── i18n/ (routing.ts, request.ts, navigation.ts, messages/{en,hi,mr}.json)
│   ├── styles/tokens.css
│   └── lib/ (env.ts, types.ts, format.ts, auth/*, ai/*, trust/*, geo/*, credential/*, demo/*, security/*, supabase/*, web/*, workers/*, notifications/*)
└── tests/
    ├── unit/*.test.ts
    └── e2e/demo-flow.spec.ts
```

---

## 4. Browser-Support & Graceful Fallback Matrix

| Category               | Standard / Web Platform API                                                                                                                                                                                                                                                                    | Graceful Fallback                                                                                                   | Where Used                                                                                                       |
| :--------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------ | :--------------------------------------------------------------------------------------------------------------- |
| **HTML5 Semantics**    | `<header>`, `<nav>`, `<main>`, `<section>`, `<article>`, `<aside>`, `<figure>/<figcaption>`, `<footer>`, `<address>`, `<time>`                                                                                                                                                                 | Native CSS block layout styling                                                                                     | `SiteShell.tsx`, `page.tsx`, `WorkerPassportView.tsx`                                                            |
| **HTML5 Interactive**  | `<details>/<summary>`, native `<dialog>` + `::backdrop`, `<progress>`, `<meter>`, `<output>`                                                                                                                                                                                                   | Accessible state toggle / CSS bar fallback                                                                          | `ks-trust-meter.ts`, `Primitives.tsx`, `VoiceOnboardFlow.tsx`                                                    |
| **HTML5 Forms**        | `tel`, `number`, `search`, `inputmode`, `autocomplete`, `pattern`, `<datalist>`, `capture="environment"`, `accept`                                                                                                                                                                             | Text inputs & standard file picker                                                                                  | `VoiceOnboardFlow.tsx`, `AuthClient.tsx`, `PortfolioManager.tsx`                                                 |
| **HTML5 Media**        | `<picture>` + `<source>`, `<video>` + `poster` + `preload="metadata"` + `<track kind="captions">`, `<audio>`, `loading="lazy"`, `decoding="async"`, `fetchpriority`                                                                                                                            | Standard `<img>` fallback                                                                                           | `src/app/[locale]/page.tsx`, `PortfolioManager.tsx`                                                              |
| **Graphics & DnD**     | `<canvas>` export & resize, inline SVG icons + QR frame, HTML5 Drag-and-Drop, Clipboard API, Fullscreen API                                                                                                                                                                                    | Link copy via prompt / inline scroll gallery                                                                        | `ks-before-after.ts`, `TradeIcons.tsx`, `PortfolioManager.tsx`, `ks-qr-card.ts`                                  |
| **Metadata & SEO**     | JSON-LD (`Person`, `Service`, `AggregateRating`), OG + Twitter Cards, `@vercel/og` (`next/og`), `canonical` + `hreflang`                                                                                                                                                                       | Static meta tags fallback                                                                                           | `workers/[id]/page.tsx`, `api/og/worker/[id]/route.tsx`, `[locale]/layout.tsx`                                   |
| **Web Components**     | Custom Elements v1 + Shadow DOM (`<ks-trust-meter>`, `<ks-before-after>`, `<ks-qr-card>`)                                                                                                                                                                                                      | SSR-safe attributes & progressive hydration                                                                         | `src/web-components/*.ts`, `WorkerPassportView.tsx`, `IdCardExporter.tsx`                                        |
| **CSS3 Modern**        | Grid, Flexbox, `subgrid`, `@container`, `clamp()`, `100dvh`/`90svh`, `env(safe-area-inset-*)`, `:has()`, `:user-invalid`, `@layer`, `@supports`, `color-mix()`, `light-dark()`, `animation-timeline`, View Transitions, `@media print` (CR80/A4), `prefers-reduced-motion`, `prefers-contrast` | `@supports` & media query fallbacks to standard light/dark tokens                                                   | `src/styles/tokens.css`, `src/app/globals.css`                                                                   |
| **PWA & Offline**      | Serwist Service Worker, `manifest.webmanifest` (maskable icons, shortcuts), Web Share Target (`/api/share-target`), IndexedDB (`idb`), Background Sync (`sync` tag)                                                                                                                            | `online` event listener queue flush + standard form upload                                                          | `src/app/sw.ts`, `public/manifest.webmanifest`, `src/lib/web/idb-queue.ts`                                       |
| **Voice & Media APIs** | `SpeechRecognition` (`hi-IN`/`mr-IN`/`en-IN`), `SpeechSynthesis`, `MediaDevices.getUserMedia`, `MediaRecorder` (`audio/webm`)                                                                                                                                                                  | Sample voice scripts + manual editable transcript & form                                                            | `src/components/onboarding/VoiceOnboardFlow.tsx`, `src/lib/web/capabilities.ts`                                  |
| **Geo & Network**      | Geolocation + Permissions API, Network Information API (`saveData`, `effectiveType`)                                                                                                                                                                                                           | Manual city/area selector + default standard image quality                                                          | `WorkerDiscoveryClient.tsx`, `OfflineBanner`                                                                     |
| **QR, Crypto & Auth**  | `BarcodeDetector` API, Web Crypto (`SHA-256` & `Ed25519` verify), Web Workers (`OffscreenCanvas` dHash), WebAuthn Passkeys, Web NFC (`NDEFReader`)                                                                                                                                             | `html5-qrcode` + manual ID search; server `jose` verification; main-thread canvas; demo OTP; QR card instead of NFC | `QrScanner.tsx`, `VerifyPassportClient.tsx`, `image-processor.worker.ts`, `AuthClient.tsx`, `IdCardExporter.tsx` |
| **Realtime & Push**    | Supabase Realtime WebSockets, Web Push API (VAPID)                                                                                                                                                                                                                                             | Visibility-aware polling + n8n webhook dispatcher (`n8n/kaam-setu-notifications.json`)                              | `JobDetailClient.tsx`, `WorkerDashboardClient.tsx`, `src/lib/notifications/dispatch.ts`                          |
