# KAAM-SETU — 3-Minute Rank #1 Hackathon Stage Demo Script

> **Event:** PromptWars × HackAegis × DYPTC  
> **Tagline:** _"A worker's skill is a verifiable credential, not a claim."_

---

## 0:00 – 0:35 | Problem & Zero-Public-Leak Hook (`/`)

1. Open `/` (`http://localhost:3000` or Vercel URL).
2. Point out the **Interactive Quick-Start Guide** and switch language live between **EN → हिं → मर** right in the header (plus **Sunlight High-Contrast Theme** toggle for outdoor job sites).
3. Highlight our **Zero-Public-Leak Policy**: before signing in, no worker PII, phone numbers, portfolios, or job rates leak in the HTML or `/api/workers` (`401 Unauthorized`).

## 0:35 – 1:25 | Real-Time Email OTP & 60s Voice Onboarding (`/auth` → `/onboarding`)

1. Open `/auth`, show **Real-Time Email OTP** (uses live SMTP / Resend in production or instant Sandbox Inbox with real cryptographic random 6-digit OTP locally) plus **Mobile (+91) OTP** and **WebAuthn Passkey**.
2. Sign in via Email OTP (or click **1-Click Worker** fast-track in Demo Mode).
3. On `/onboarding`: click **"Try Sample MR/HI Voice"** (or live Mic) → Gemini AI structures Skills, Trade, Experience, Daily Rate and **reads it back aloud**. Toggle the **WhatsApp Voice Bot Preview** to show zero-app-download reach.
4. Click **"Confirm & Create Work Passport"** → mints unique ID `KS-XX-XXX-######` + live `Ed25519` QR.

## 1:25 – 2:20 | Discovery, Smart Match, Fair-Wage Guard & UPI Escrow (`/workers` → `/jobs/[id]`)

1. Switch cleanly to Customer view (`1-Click Customer` or Mobile OTP `+919822000001`).
2. On `/workers`: run natural query _"someone who fixes bathroom leaks near Hadapsar"_ → show weighted 5-factor **AI Smart Match**, OpenStreetMap view, and Before/After `<ks-before-after>` proof slider.
3. Open a Job → click **Hire (Fair Checklist)** → show bilingual **Dispute-Safe Terms Summary**, automatic **DPDP Phone Unlock**, and **Simulated UPI Milestone Escrow** (`Held Safely in Escrow` → `Released to Worker UPI` upon dual completion).
4. Submit a **Verified 5★ Review** (SQL-locked to completed jobs only) and watch the worker's live Trust Score rise.

## 2:20 – 3:00 | Cryptographic QR, Impact Charts & Business Model (`/verify/...` → `/impact`)

1. Scan/open `/verify/KS-MH-PUN-000101` — verifies signature client-side offline via Web Crypto Ed25519.
2. Open `/impact` — demonstrate the live **Fair-Wage Intelligence Chart**, **Interactive Trust Score Simulator**, **4-Layer Defense Blueprint**, and **0% Worker Tax / B2B Contractor SaaS Unit Economics**.

---

## Rapid Jury Q&A Cheat Sheet

- **Why Email OTP + Mobile OTP?** Avoids costly Indian DLT/SMS hurdles during early onboarding while supporting genuine live 6-digit OTP verification in production (`SMTP`/`Resend`/`Supabase`) with HMAC digests + 5-attempt lockouts.
- **How do you stop fake photos?** Off-main-thread Web Worker compression + SHA-256 + 64-bit perceptual dHash deduplication + EXIF GPS check + SVG/XSS magic-byte validation.
- **How do you make money without exploiting workers?** Workers pay ₹0 commission (`Fair-Wage Guard` lifts wages +28%). Housing societies, RWAs, and infrastructure contractors pay SaaS verification seats.
- **Does security hold if attacked?** Double-submit CSRF, Origin/Fetch-Metadata checks, UA-bound HttpOnly HMAC sessions, JTI instant revocation, append-only `security_audit_logs` triggers, privilege-escalation column guards (`0005`), and authenticated-only RLS (`0006`).
