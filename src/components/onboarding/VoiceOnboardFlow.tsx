"use client";

import React, { useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { CheckCircle2, MessageSquare, Mic, MicOff, Shield, Sparkles, Volume2 } from "lucide-react";
import { useRouter } from "@/i18n/navigation";
import { Badge, Button, Card, NativeDialog } from "@/components/ui/Primitives";
import { detectBrowserCapabilities, speakText, stopSpeaking } from "@/lib/web/capabilities";
import { secureFetch } from "@/lib/web/secure-fetch";
import { TRADES, type LocaleCode, type TradeType, type WorkPreference } from "@/lib/types";

const SAMPLE_VOICE_SCRIPTS: Record<LocaleCode, string> = {
  hi: "मेरा नाम सुरेश यादव है, मैं पुणे के हडपसर से प्लंबर हूँ। 9 साल का अनुभव है, बाथरूम लीकेज और पाइप फिटिंग करता हूँ, रोज़ का 950 रुपये लेता हूँ।",
  mr: "माझं नाव विठ्ठल मोरे, मी पुण्यातील कोथरूडमध्ये राहतो. १२ वर्षांपासून गवंडी काम आणि टाईल्स बसवतो. दिवसाला ११०० रुपये मजुरी घेतो.",
  en: "My name is Arjun Patkar, electrician in Wakad Pune with 8 years experience in MCB panels and inverter wiring, daily rate 1000 rupees.",
};

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export function VoiceOnboardFlow({
  sessionPhone = "",
  sessionEmail,
  sessionName = "",
}: {
  sessionPhone?: string;
  sessionEmail?: string;
  sessionName?: string;
}) {
  const t = useTranslations("onboarding");
  const locale = useLocale() as LocaleCode;
  const router = useRouter();

  const [recording, setRecording] = useState(false);
  const [extracting, setExtracting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [audioPreviewUrl, setAudioPreviewUrl] = useState<string | null>(null);
  const [readBackSummary, setReadBackSummary] = useState("");
  const [providerTag, setProviderTag] = useState<string>("");
  const [elapsedSec, setElapsedSec] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [consentOpen, setConsentOpen] = useState(false);
  const [dpdpConsent, setDpdpConsent] = useState(true);
  const [caps, setCaps] = useState(() => detectBrowserCapabilities());
  const [waBotOpen, setWaBotOpen] = useState(false);

  // Editable extracted profile fields
  const cleanSessionName =
    sessionName && !sessionName.startsWith("New Worker") && !sessionName.includes("@")
      ? sessionName
      : "";
  const [displayName, setDisplayName] = useState(cleanSessionName);
  const [primaryTrade, setPrimaryTrade] = useState<TradeType>("plumber");
  const [skillsText, setSkillsText] = useState("pipe fitting, bathroom waterproofing");
  const [yearsExperience, setYearsExperience] = useState(6);
  const [city, setCity] = useState("Pune");
  const [area, setArea] = useState("Hadapsar");
  const [dailyRateInr, setDailyRateInr] = useState(950);
  const [preferredWorkType, setPreferredWorkType] = useState<WorkPreference>("both");
  const [phoneE164, setPhoneE164] = useState(sessionPhone || "+91");
  const [bio, setBio] = useState("");

  const startTimeRef = useRef<number>(Date.now());
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const speechRecRef = useRef<SpeechRecognitionLike | null>(null);

  useEffect(() => {
    setCaps(detectBrowserCapabilities());
    startTimeRef.current = Date.now();
    const interval = window.setInterval(() => {
      setElapsedSec(Math.round((Date.now() - startTimeRef.current) / 1000));
    }, 1000);
    return () => {
      window.clearInterval(interval);
      stopSpeaking();
    };
  }, []);

  const runExtraction = async (opts: {
    audioBase64?: string;
    mimeType?: string;
    text?: string;
  }) => {
    setExtracting(true);
    setErrorMsg(null);
    try {
      const res = await secureFetch("/api/ai/voice-onboard", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          audioBase64: opts.audioBase64,
          mimeType: opts.mimeType,
          transcript: opts.text ?? transcript,
          locale,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        result?: {
          transcript: string;
          displayName: string;
          primaryTrade: TradeType;
          skills: string[];
          yearsExperience: number;
          city: string;
          area: string;
          dailyRateInr: number;
          preferredWorkType: WorkPreference;
          bio: string;
          readBackSummary: string;
          provider: string;
        };
      };
      if (!res.ok || !json.result) {
        throw new Error(json.error || "Voice extraction failed");
      }
      const r = json.result;
      setTranscript(r.transcript);
      setDisplayName(r.displayName);
      setPrimaryTrade(r.primaryTrade);
      setSkillsText(r.skills.join(", "));
      setYearsExperience(r.yearsExperience);
      setCity(r.city);
      setArea(r.area);
      setDailyRateInr(r.dailyRateInr);
      setPreferredWorkType(r.preferredWorkType);
      setBio(r.bio);
      setReadBackSummary(r.readBackSummary);
      setProviderTag(r.provider);
      speakText(r.readBackSummary, locale);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not process voice");
    } finally {
      setExtracting(false);
    }
  };

  const startVoiceCapture = async () => {
    setErrorMsg(null);
    chunksRef.current = [];
    setRecording(true);

    // 1. Live browser SpeechRecognition (if supported)
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const RecCtor = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (RecCtor) {
      try {
        const rec = new RecCtor();
        rec.lang = locale === "mr" ? "mr-IN" : locale === "hi" ? "hi-IN" : "en-IN";
        rec.interimResults = true;
        rec.continuous = true;
        rec.onresult = (ev) => {
          const lines: string[] = [];
          for (let i = 0; i < ev.results.length; i += 1) {
            lines.push(ev.results[i]?.[0]?.transcript ?? "");
          }
          setTranscript(lines.join(" ").trim());
        };
        rec.onerror = () => undefined;
        rec.start();
        speechRecRef.current = rec;
      } catch {
        speechRecRef.current = null;
      }
    }

    // 2. Native MediaRecorder (audio/webm) for direct Gemini multimodal audio input
    if (navigator.mediaDevices?.getUserMedia && "MediaRecorder" in window) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const recorder = new MediaRecorder(stream);
        recorder.ondataavailable = (e) => {
          if (e.data.size > 0) chunksRef.current.push(e.data);
        };
        recorder.onstop = async () => {
          stream.getTracks().forEach((tr) => tr.stop());
          const blob = new Blob(chunksRef.current, { type: recorder.mimeType || "audio/webm" });
          const url = URL.createObjectURL(blob);
          setAudioPreviewUrl(url);
          const buf = await blob.arrayBuffer();
          const bytes = new Uint8Array(buf);
          let bin = "";
          for (let i = 0; i < bytes.byteLength; i += 1) bin += String.fromCharCode(bytes[i]!);
          await runExtraction({
            audioBase64: btoa(bin),
            mimeType: blob.type || "audio/webm",
          });
        };
        recorder.start();
        mediaRecorderRef.current = recorder;
      } catch {
        setErrorMsg("Microphone permission blocked — type or tap Sample Voice below.");
        setRecording(false);
      }
    }
  };

  const stopVoiceCapture = () => {
    setRecording(false);
    try {
      speechRecRef.current?.stop();
    } catch {
      // ignore
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    } else {
      void runExtraction({ text: transcript || SAMPLE_VOICE_SCRIPTS[locale] });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dpdpConsent) {
      setConsentOpen(true);
      return;
    }
    setSaving(true);
    setErrorMsg(null);
    try {
      const skills = skillsText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

      const res = await secureFetch("/api/workers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          displayName,
          primaryTrade,
          skills: skills.length ? skills : [primaryTrade],
          yearsExperience,
          city,
          area,
          availability: "available",
          preferredWorkType,
          dailyRateInr,
          languages: [locale],
          bio: bio || `${yearsExperience} yrs ${primaryTrade} in ${area}, ${city}.`,
          voiceCreated: Boolean(transcript),
          onboardingSeconds: Math.max(10, Math.min(120, elapsedSec || 35)),
          phoneE164,
          dpdpConsent,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        worker?: { workerCode: string };
      };
      if (!res.ok || !json.worker) {
        throw new Error(json.error || "Failed to save Work Passport");
      }
      router.push(`/workers/${json.worker.workerCode}`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not save profile");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--ks-border)] bg-[var(--ks-bg-card)] px-4 py-3 text-xs">
        <span className="font-bold text-[var(--ks-text-secondary)]">
          Verified Channel:{" "}
          <strong className="text-[var(--ks-text-primary)]">
            {sessionEmail || sessionPhone || "Authenticated Session"}
          </strong>
        </span>
        <Button type="button" size="sm" variant="outline" onClick={() => setWaBotOpen((v) => !v)}>
          <MessageSquare className="h-4 w-4 text-emerald-700" aria-hidden="true" />
          WhatsApp Voice Bot Preview (Demo)
        </Button>
      </div>

      {waBotOpen && (
        <Card className="border-2 border-emerald-500/40 bg-emerald-50/60 text-xs dark:bg-emerald-950/30">
          <div className="flex items-center justify-between gap-2">
            <Badge tone="success">Zero-Install Distribution · WhatsApp Voice Simulation</Badge>
            <button
              type="button"
              onClick={() => setWaBotOpen(false)}
              className="font-bold underline"
            >
              Close
            </button>
          </div>
          <div className="mt-3 space-y-2 rounded-xl border border-emerald-200 bg-[var(--ks-bg-card)] p-3">
            <p className="rounded-lg bg-emerald-100/70 p-2 font-semibold text-emerald-950 dark:bg-emerald-900/40 dark:text-emerald-100">
              <strong>Worker (Voice Note 0:24):</strong> &ldquo;{SAMPLE_VOICE_SCRIPTS[locale]}
              &rdquo;
            </p>
            <p className="rounded-lg bg-[var(--ks-bg-subtle)] p-2">
              <strong>KAAM-SETU Bot:</strong> Work Passport minted! Verified Trade:{" "}
              <span className="capitalize">{primaryTrade}</span> · City: {city} · Ed25519 QR Card
              attached below. Share your QR code with any site contractor — your phone stays hidden
              until you accept a hire.
            </p>
          </div>
        </Card>
      )}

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
              onClick={startVoiceCapture}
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
              onClick={stopVoiceCapture}
              className="ks-mic-active w-full sm:w-auto"
            >
              <MicOff className="h-5 w-5" aria-hidden="true" />
              {t("micStop")}
            </Button>
          )}

          <Button
            type="button"
            variant="secondary"
            disabled={extracting}
            onClick={() => {
              const sample = SAMPLE_VOICE_SCRIPTS[locale];
              setTranscript(sample);
              void runExtraction({ text: sample });
            }}
          >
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
                onClick={() => void runExtraction({ text: transcript })}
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

      {errorMsg && (
        <div
          role="alert"
          className="rounded-xl border border-red-300 bg-red-50 p-3 text-sm font-semibold text-red-900"
        >
          {errorMsg}
        </div>
      )}

      <Card>
        <h2 className="text-lg font-extrabold">{t("manualFallback")}</h2>
        <form onSubmit={handleSubmit} className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="onb-name" className="mb-1 block text-sm font-bold">
              Full Name *
            </label>
            <input
              id="onb-name"
              type="text"
              required
              minLength={2}
              autoComplete="name"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="e.g. Suresh Yadav"
              className="ks-touch-target w-full rounded-xl border border-[var(--ks-border)] bg-[var(--ks-bg-card)] px-3"
            />
          </div>

          <div>
            <label htmlFor="onb-phone" className="mb-1 block text-sm font-bold">
              Mobile Number (Hidden until hire) *
            </label>
            <input
              id="onb-phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              required
              readOnly={Boolean(sessionPhone)}
              pattern="^\+?[1-9][0-9]{7,14}$"
              value={phoneE164}
              onChange={(e) => setPhoneE164(e.target.value)}
              placeholder="+919822900099"
              className={`ks-touch-target w-full rounded-xl border border-[var(--ks-border)] px-3 ${
                sessionPhone ? "bg-[var(--ks-bg-subtle)] opacity-85" : "bg-[var(--ks-bg-card)]"
              }`}
            />
          </div>

          <div>
            <label htmlFor="onb-trade" className="mb-1 block text-sm font-bold">
              Primary Trade *
            </label>
            <select
              id="onb-trade"
              value={primaryTrade}
              onChange={(e) => setPrimaryTrade(e.target.value as TradeType)}
              className="ks-touch-target w-full rounded-xl border border-[var(--ks-border)] bg-[var(--ks-bg-card)] px-3 capitalize"
            >
              {TRADES.map((tr) => (
                <option key={tr} value={tr}>
                  {tr}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="onb-skills" className="mb-1 block text-sm font-bold">
              Skills (comma separated) *
            </label>
            <input
              id="onb-skills"
              type="text"
              required
              list="kaamsetu-skill-suggestions"
              value={skillsText}
              onChange={(e) => setSkillsText(e.target.value)}
              className="ks-touch-target w-full rounded-xl border border-[var(--ks-border)] bg-[var(--ks-bg-card)] px-3"
            />
            <datalist id="kaamsetu-skill-suggestions">
              <option value="bathroom waterproofing, pipe fitting, concealed leakage" />
              <option value="tile laying, brickwork, plastering" />
              <option value="MCB panel, inverter wiring, earthing" />
              <option value="modular kitchen, wardrobe laminate, door framing" />
              <option value="interior emulsion, wall putty, damp proofing" />
              <option value="MS safety grill, arc welding, sliding gate" />
            </datalist>
          </div>

          <div>
            <label htmlFor="onb-city" className="mb-1 block text-sm font-bold">
              City *
            </label>
            <input
              id="onb-city"
              type="text"
              required
              list="kaamsetu-cities"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="ks-touch-target w-full rounded-xl border border-[var(--ks-border)] bg-[var(--ks-bg-card)] px-3"
            />
            <datalist id="kaamsetu-cities">
              <option value="Pune" />
              <option value="Mumbai" />
              <option value="Nagpur" />
              <option value="Delhi" />
              <option value="Bengaluru" />
              <option value="Lucknow" />
            </datalist>
          </div>

          <div>
            <label htmlFor="onb-area" className="mb-1 block text-sm font-bold">
              Locality / Area *
            </label>
            <input
              id="onb-area"
              type="text"
              required
              value={area}
              onChange={(e) => setArea(e.target.value)}
              className="ks-touch-target w-full rounded-xl border border-[var(--ks-border)] bg-[var(--ks-bg-card)] px-3"
            />
          </div>

          <div>
            <label htmlFor="onb-exp" className="mb-1 block text-sm font-bold">
              Years Experience *
            </label>
            <input
              id="onb-exp"
              type="number"
              inputMode="numeric"
              min={0}
              max={60}
              required
              value={yearsExperience}
              onChange={(e) => setYearsExperience(Number(e.target.value))}
              className="ks-touch-target w-full rounded-xl border border-[var(--ks-border)] bg-[var(--ks-bg-card)] px-3"
            />
          </div>

          <div>
            <label htmlFor="onb-rate" className="mb-1 block text-sm font-bold">
              Expected Daily Rate (₹) *
            </label>
            <input
              id="onb-rate"
              type="number"
              inputMode="numeric"
              min={250}
              max={10000}
              required
              value={dailyRateInr}
              onChange={(e) => setDailyRateInr(Number(e.target.value))}
              className="ks-touch-target w-full rounded-xl border border-[var(--ks-border)] bg-[var(--ks-bg-card)] px-3"
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="onb-bio" className="mb-1 block text-sm font-bold">
              Work Summary
            </label>
            <textarea
              id="onb-bio"
              rows={2}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="w-full rounded-xl border border-[var(--ks-border)] bg-[var(--ks-bg-card)] p-3"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--ks-border)] bg-[var(--ks-bg-subtle)] p-3 sm:col-span-2">
            <label className="flex cursor-pointer items-center gap-2.5 text-sm font-semibold">
              <input
                type="checkbox"
                checked={dpdpConsent}
                onChange={(e) => setDpdpConsent(e.target.checked)}
                className="h-5 w-5"
              />
              <span>
                DPDP Consent: I own my Work Passport and agree to hide my phone until a job hire is
                confirmed.
              </span>
            </label>
            <button
              type="button"
              onClick={() => setConsentOpen(true)}
              className="text-xs font-bold text-[var(--ks-teal)] underline"
            >
              Read Consent Notice
            </button>
          </div>

          <div className="sm:col-span-2">
            <Button type="submit" size="lg" disabled={saving} className="w-full">
              <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
              {saving ? "Minting Signed Work Passport..." : t("confirmSave")}
            </Button>
          </div>
        </form>
      </Card>

      <NativeDialog
        open={consentOpen}
        onClose={() => setConsentOpen(false)}
        title="DPDP Worker Data Ownership & Privacy"
      >
        <div className="space-y-3 text-sm">
          <p className="flex items-center gap-2 font-bold text-[var(--ks-teal)]">
            <Shield className="h-5 w-5" aria-hidden="true" />
            You control your digital Work Passport.
          </p>
          <ul className="ks-checklist list-disc space-y-1.5 pl-5">
            <li>
              Your mobile number stays masked on public discovery & QR scans until you accept a
              hire.
            </li>
            <li>
              Simulated eKYC badge never stores raw Aadhaar numbers — only a demo verification
              token.
            </li>
            <li>You can export your portable Work Resume PDF and QR credential anytime.</li>
          </ul>
          <Button
            type="button"
            onClick={() => {
              setDpdpConsent(true);
              setConsentOpen(false);
            }}
          >
            Agree & Continue
          </Button>
        </div>
      </NativeDialog>
    </div>
  );
}
