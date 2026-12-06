"use client";

import React, { useEffect, useState } from "react";
import { useLocale } from "next-intl";
import { Pause, Play, Subtitles, Volume2 } from "lucide-react";
import { speakText, stopSpeaking } from "@/lib/web/capabilities";
import type { LocaleCode } from "@/lib/types";

const INTRO_SCRIPTS: Record<LocaleCode, { label: string; cues: string[] }> = {
  hi: {
    label: "हिंदी",
    cues: [
      "नमस्ते, मैं हडपसर पुणे से एक कुशल प्लंबर हूँ और 11 साल का अनुभव रखता हूँ।",
      "मेरा हर काम, फोटो और ग्राहक की रेटिंग मेरे काम-सेतु पासपोर्ट को मजबूत बनाती है।",
    ],
  },
  mr: {
    label: "मराठी",
    cues: [
      "नमस्कार, मी हडपसर पुणे येथील कुशल प्लंबर असून मला ११ वर्षांचा अनुभव आहे.",
      "प्रत्येक काम, फोटो आणि ग्राहकाचे रेटिंग माझा काम-सेतू पासपोर्ट मजबूत बनवते.",
    ],
  },
  en: {
    label: "English",
    cues: [
      "Namaste, I am a skilled plumber from Hadapsar, Pune with 11 years of experience.",
      "Every verified tile grout, pipe repair, and customer review builds my Work Passport.",
    ],
  },
};

export function InteractiveIntroPlayer() {
  const appLocale = useLocale() as LocaleCode;
  const [captionLang, setCaptionLang] = useState<LocaleCode>(appLocale);
  const [playing, setPlaying] = useState(false);
  const [cueIdx, setCueIdx] = useState(0);

  useEffect(() => {
    setCaptionLang(appLocale);
  }, [appLocale]);

  useEffect(() => {
    if (!playing) return;
    const cues = INTRO_SCRIPTS[captionLang].cues;
    const t1 = window.setTimeout(() => setCueIdx(1), 4200);
    const t2 = window.setTimeout(() => {
      setPlaying(false);
      setCueIdx(0);
    }, 8800);
    speakText(cues.join(" "), captionLang);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      stopSpeaking();
    };
  }, [playing, captionLang]);

  const togglePlay = () => {
    if (playing) {
      stopSpeaking();
      setPlaying(false);
      setCueIdx(0);
    } else {
      setCueIdx(0);
      setPlaying(true);
    }
  };

  const activeCue = INTRO_SCRIPTS[captionLang].cues[cueIdx]!;

  return (
    <div className="mt-2 space-y-2.5 rounded-xl border border-[var(--ks-border)] bg-[#14212B] p-3 text-white">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={togglePlay}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[var(--ks-saffron)] px-3 py-1.5 text-xs font-extrabold text-white"
        >
          {playing ? (
            <Pause className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <Play className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          {playing ? "Stop Audio Track" : "Play Voice Intro"}
        </button>

        <div className="flex items-center gap-1">
          <Subtitles className="mr-1 h-3.5 w-3.5 text-[#FFD166]" aria-hidden="true" />
          {(["hi", "mr", "en"] as const).map((code) => (
            <button
              key={code}
              type="button"
              onClick={() => {
                setPlaying(false);
                setCueIdx(0);
                setCaptionLang(code);
              }}
              className={`rounded-md px-2 py-1 text-[11px] font-bold transition ${
                captionLang === code ? "bg-[#0D6E6E] text-white" : "bg-white/10 text-teal-100"
              }`}
            >
              {INTRO_SCRIPTS[code].label}
            </button>
          ))}
        </div>
      </div>

      <p className="min-h-[44px] rounded-lg bg-black/40 px-3 py-2 text-xs leading-relaxed text-[#FFFBF5]">
        <Volume2 className="mr-1.5 inline h-3.5 w-3.5 text-[#FFD166]" aria-hidden="true" />
        {activeCue}
      </p>

      <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/15">
        <div
          className="h-full rounded-full bg-[#FFD166] transition-all duration-500"
          style={{ width: playing ? (cueIdx === 0 ? "50%" : "100%") : "12%" }}
        />
      </div>
    </div>
  );
}
