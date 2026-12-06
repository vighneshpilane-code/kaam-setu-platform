"use client";

import React from "react";
import { useTranslations } from "next-intl";
import { Mic, MicOff, Sparkles, Volume2 } from "lucide-react";
import { SAMPLE_VOICE_SCRIPTS } from "@/components/onboarding/useVoiceOnboarding";
import { Badge, Button, Card } from "@/components/ui/Primitives";
import { speakText } from "@/lib/web/capabilities";
import type { LocaleCode } from "@/lib/types";

export function VoiceCaptureCard({
  locale,
  elapsedSec,
  recording,
  extracting,
  transcript,
  setTranscript,
  audioPreviewUrl,
  readBackSummary,
  providerTag,
  caps,
  onStartVoice,
  onStopVoice,
  onUseSample,
  onExtractText,
}: {
  locale: LocaleCode;
  elapsedSec: number;
  recording: boolean;
  extracting: boolean;
  transcript: string;
  setTranscript: (value: string) => void;
  audioPreviewUrl: string | null;
  readBackSummary: string;
  providerTag: string;
  caps: { mediaRecorder: boolean; speechRecognition: boolean };
  onStartVoice: () => void;
  onStopVoice: () => void;
  onUseSample: () => void;
  onExtractText: () => void;
}) {
  const t = useTranslations("onboarding");

  return (
    <Card className="border-2 border-[var(--ks-saffron)]/40 bg-gradient-to-br from-[var(--ks-saffron-soft)]/50 to-[var(--ks-bg-card)]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Badge tone="saffron">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            Under 60s Target · {elapsedSec}s elapsed
          </Badge>
          <h1 className="mt-2 text-2xl font-extrabold">{t("title")}</h1>
          <p className="mt-1 text-sm text-[var(--ks-text-secondary)]">{t("subtitle")}</p>
        </div>
        <progress
          max={60}
          value={Math.min(60, elapsedSec)}
          aria-label="60 second onboarding target progress"
          className="h-3 w-40 accent-[var(--ks-saffron)]"
        />
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-3">
        {!recording ? (
          <Button
            type="button"
            size="lg"
            onClick={onStartVoice}
            disabled={extracting}
            className="w-full sm:w-auto"
          >
            <Mic className="h-5 w-5" aria-hidden="true" />
            {t("micStart")}
          </Button>
        ) : (
          <Button
            type="button"
            size="lg"
            variant="danger"
            onClick={onStopVoice}
            className="ks-mic-active w-full sm:w-auto"
          >
            <MicOff className="h-5 w-5" aria-hidden="true" />
            {t("micStop")}
          </Button>
        )}

        <Button type="button" variant="secondary" disabled={extracting} onClick={onUseSample}>
          <Sparkles className="h-4 w-4" aria-hidden="true" />
          Try Sample {locale.toUpperCase()} Voice
        </Button>

        {readBackSummary && (
          <Button
            type="button"
            variant="outline"
            onClick={() => speakText(readBackSummary, locale)}
          >
            <Volume2 className="h-4 w-4" aria-hidden="true" />
            {t("readAloud")}
          </Button>
        )}
      </div>

      <div className="mt-4 space-y-2">
        <label htmlFor="voice-transcript" className="block text-sm font-bold">
          Live Transcript / Speak or Paste ({locale.toUpperCase()})
        </label>
        <textarea
          id="voice-transcript"
          rows={3}
          value={transcript}
          onChange={(e) => setTranscript(e.target.value)}
          placeholder={SAMPLE_VOICE_SCRIPTS[locale]}
          className="w-full rounded-xl border border-[var(--ks-border)] bg-[var(--ks-bg-card)] p-3 text-base"
        />
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--ks-text-secondary)]">
          <span>
            Browser Voice: {caps.mediaRecorder ? "MediaRecorder Ready" : "Text Fallback"} ·{" "}
            {caps.speechRecognition ? "SpeechRecognition Ready" : "Gemini Audio Ready"}
          </span>
          {transcript.trim() && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={onExtractText}
              disabled={extracting}
            >
              {extracting ? "Extracting JSON..." : "Extract from Text"}
            </Button>
          )}
        </div>
        {audioPreviewUrl && (
          <audio controls src={audioPreviewUrl} className="mt-2 w-full">
            Your browser does not support audio playback.
          </audio>
        )}
        {readBackSummary && (
          <output className="block rounded-xl border border-[var(--ks-teal)]/40 bg-[var(--ks-teal-soft)] p-3 text-sm font-semibold">
            {readBackSummary}{" "}
            {providerTag && <span className="ml-2 text-xs opacity-75">({providerTag})</span>}
          </output>
        )}
      </div>
    </Card>
  );
}
