"use client";

import { useEffect, useRef, useState } from "react";
import { useLocale } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { detectBrowserCapabilities, speakText, stopSpeaking } from "@/lib/web/capabilities";
import { secureFetch } from "@/lib/web/secure-fetch";
import type { LocaleCode, TradeType, WorkPreference } from "@/lib/types";

export const SAMPLE_VOICE_SCRIPTS: Record<LocaleCode, string> = {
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

export function useVoiceOnboarding({
  sessionPhone = "",
  sessionName = "",
}: {
  sessionPhone?: string;
  sessionName?: string;
}) {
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
  const [preferredWorkType] = useState<WorkPreference>("both");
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
          setAudioPreviewUrl(URL.createObjectURL(blob));
          const buf = await blob.arrayBuffer();
          const bytes = new Uint8Array(buf);
          let bin = "";
          for (let i = 0; i < bytes.byteLength; i += 1) bin += String.fromCharCode(bytes[i]!);
          await runExtraction({ audioBase64: btoa(bin), mimeType: blob.type || "audio/webm" });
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

  const submitWorkerPassport = async () => {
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

  return {
    locale,
    recording,
    extracting,
    saving,
    transcript,
    setTranscript,
    audioPreviewUrl,
    readBackSummary,
    providerTag,
    elapsedSec,
    errorMsg,
    consentOpen,
    setConsentOpen,
    dpdpConsent,
    setDpdpConsent,
    caps,
    waBotOpen,
    setWaBotOpen,
    displayName,
    setDisplayName,
    primaryTrade,
    setPrimaryTrade,
    skillsText,
    setSkillsText,
    yearsExperience,
    setYearsExperience,
    city,
    setCity,
    area,
    setArea,
    dailyRateInr,
    setDailyRateInr,
    phoneE164,
    setPhoneE164,
    bio,
    setBio,
    runExtraction,
    startVoiceCapture,
    stopVoiceCapture,
    submitWorkerPassport,
  };
}
