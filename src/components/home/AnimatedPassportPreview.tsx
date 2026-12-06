"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, domAnimation, LazyMotion, m, useReducedMotion } from "framer-motion";
import { Camera, Mic, QrCode, ShieldCheck } from "lucide-react";

const STAGES = [
  {
    step: 1,
    badge: "Voice-First · 44s",
    title: "Speak in Hindi, Marathi, or English",
    detail: '"मैं रमेश कांबळे, हडपसर पुणे से प्लंबर हूँ..." → AI extracts skills & rate.',
    trust: 45,
    icon: Mic,
    accent: "#D95D00",
  },
  {
    step: 2,
    badge: "Gemini Vision + dHash",
    title: "Site Photo Verified & Deduped",
    detail: "Off-thread SHA-256 + EXIF GPS check + before/after site proof.",
    trust: 73,
    icon: Camera,
    accent: "#0D6E6E",
  },
  {
    step: 3,
    badge: "Ed25519 Signed QR",
    title: "Portable Work Passport Ready",
    detail: "18 confirmed jobs · 4.9★ · Cryptographic QR verifiable in 1 tap.",
    trust: 93,
    icon: QrCode,
    accent: "#137333",
  },
] as const;

const WAVE_BARS = [0.45, 0.9, 0.65, 1, 0.72, 0.95, 0.5, 0.85, 0.6];

export default function AnimatedPassportPreview() {
  const reduced = useReducedMotion();
  const [stageIdx, setStageIdx] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused || reduced) return;
    const id = window.setInterval(() => {
      setStageIdx((prev) => (prev + 1) % STAGES.length);
    }, 3400);
    return () => window.clearInterval(id);
  }, [paused, reduced]);

  const active = STAGES[stageIdx]!;
  const ActiveIcon = active.icon;

  return (
    <LazyMotion features={domAnimation}>
      <div
        className="relative overflow-hidden rounded-2xl border border-[var(--ks-border)] bg-gradient-to-br from-[#14212B] via-[#122D35] to-[#0D6E6E] p-4 text-white shadow-[var(--ks-shadow-md)]"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-extrabold text-[#FFD166]">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            LIVE PASSPORT FLOW
          </span>
          <div className="flex gap-1.5" role="tablist" aria-label="Passport creation stages">
            {STAGES.map((st, idx) => (
              <button
                key={st.step}
                type="button"
                role="tab"
                aria-selected={stageIdx === idx}
                aria-label={`Stage ${st.step}: ${st.title}`}
                onClick={() => setStageIdx(idx)}
                className={`h-2.5 rounded-full transition-all ${
                  stageIdx === idx ? "w-7 bg-[#FFD166]" : "w-2.5 bg-white/30 hover:bg-white/60"
                }`}
              />
            ))}
          </div>
        </div>

        <AnimatePresence mode="wait">
          <m.div
            key={active.step}
            initial={reduced ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduced ? undefined : { opacity: 0, y: -10 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="mt-4 space-y-3"
          >
            <div className="flex items-center gap-3">
              <div
                className="grid h-12 w-12 shrink-0 place-items-center rounded-xl text-white shadow-md"
                style={{ backgroundColor: active.accent }}
              >
                <ActiveIcon className="h-6 w-6" aria-hidden="true" />
              </div>
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#FFD166]">
                  Step {active.step}/3 · {active.badge}
                </span>
                <h3 className="text-base font-extrabold leading-snug">{active.title}</h3>
              </div>
            </div>

            <p className="rounded-xl bg-white/10 px-3 py-2 text-xs text-teal-50">{active.detail}</p>

            {/* Acoustic Waveform when on Step 1, Authenticity bars on Step 2, QR badge on Step 3 */}
            {active.step === 1 && (
              <div className="flex h-8 items-center gap-1.5 px-1" aria-hidden="true">
                {WAVE_BARS.map((height, i) => (
                  <m.span
                    key={i}
                    className="w-1.5 rounded-full bg-[#FFD166]"
                    animate={
                      reduced
                        ? { height: `${Math.round(height * 24)}px` }
                        : {
                            height: [
                              `${Math.round(height * 10)}px`,
                              `${Math.round(height * 28)}px`,
                              `${Math.round(height * 12)}px`,
                            ],
                          }
                    }
                    transition={{
                      duration: 0.9,
                      repeat: Infinity,
                      delay: i * 0.08,
                      ease: "easeInOut",
                    }}
                  />
                ))}
                <span className="ml-2 text-[11px] font-semibold text-teal-100">
                  Listening hi-IN / mr-IN / en-IN...
                </span>
              </div>
            )}

            <div className="space-y-1 pt-1">
              <div className="flex items-center justify-between text-xs font-bold">
                <span>Transparent Trust Score</span>
                <span className="text-[#FFD166]">{active.trust} / 100</span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/15">
                <m.div
                  className="h-full rounded-full bg-gradient-to-r from-[#D95D00] via-[#FFD166] to-[#2EB8B8]"
                  initial={{ width: "25%" }}
                  animate={{ width: `${active.trust}%` }}
                  transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                />
              </div>
            </div>
          </m.div>
        </AnimatePresence>
      </div>
    </LazyMotion>
  );
}
