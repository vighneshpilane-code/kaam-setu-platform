"use client";

import React, { useEffect, useState } from "react";
import { useLocale } from "next-intl";
import { ArrowRight, BookOpen, CheckCircle2, Compass, HelpCircle, Mic, QrCode, ShieldCheck, Volume2 } from "lucide-react";
import { useRouter } from "@/i18n/navigation";
import { Badge, Button, NativeDialog } from "@/components/ui/Primitives";
import { speakText, stopSpeaking } from "@/lib/web/capabilities";
import type { LocaleCode } from "@/lib/types";

const TOUR_STORAGE_KEY = "kaamsetu_tour_seen_v1";

interface TourStep {
  title: Record<LocaleCode, string>;
  audience: Record<LocaleCode, string>;
  description: Record<LocaleCode, string>;
  href: string;
  cta: Record<LocaleCode, string>;
  icon: typeof Compass;
}

const TOUR_STEPS: TourStep[] = [
  {
    title: {
      en: "1. Who KAAM-SETU Is Built For",
      hi: "1. काम-सेतु किसके लिए बनाया गया है?",
      mr: "1. काम-सेतू कोणासाठी बनवले आहे?",
    },
    audience: {
      en: "Workers + Homeowners / Contractors",
      hi: "कुशल कारीगर + ग्राहक / ठेकेदार",
      mr: "कुशल कामगार + ग्राहक / कंत्राटदार",
    },
    description: {
      en: "Informal workers (masons, plumbers, electricians, carpenters, painters, welders, helpers) get a tamper-proof digital Work Passport. Homeowners & contractors verify real craft, transparent Trust Scores, and fair rates before hiring.",
      hi: "मिस्त्री, प्लंबर, इलेक्ट्रीशियन, बढ़ई, पेंटर और वेल्डर 60 सेकंड में अपना डिजिटल वर्क पासपोर्ट बना सकते हैं। ग्राहक असली काम की फोटो, पारदर्शी ट्रस्ट स्कोर और सही मजदूरी देखकर सुरक्षित हायरिंग कर सकते हैं।",
      mr: "गवंडी, प्लंबर, इलेक्ट्रीशियन, सुतार, पेंटर आणि वेल्डर यांना ६० सेकंदांत डिजिटल वर्क पासपोर्ट मिळतो. ग्राहक प्रत्यक्ष कामाचे फोटो, पारदर्शक ट्रस्ट स्कोर आणि योग्य मजुरी पाहून सुरक्षितपणे कामावर ठेवू शकतात.",
    },
    href: "/",
    cta: {
      en: "Explore Platform",
      hi: "प्लेटफॉर्म देखें",
      mr: "प्लॅटफॉर्म पहा",
    },
    icon: Compass,
  },
  {
    title: {
      en: "2. Voice-First Worker Sign Up (60 Seconds)",
      hi: "2. 60 सेकंड में आवाज़ से कारीगर पंजीकरण",
      mr: "2. ६० सेकंदांत आवाजाद्वारे कामगार नोंदणी",
    },
    audience: {
      en: "For Skilled Workers",
      hi: "कारीगरों के लिए",
      mr: "कामगारांसाठी",
    },
    description: {
      en: "Sign in with your mobile OTP, then speak in Hindi, Marathi, or English. Gemini AI extracts your trade, skills, area, and daily rate and reads it back aloud—zero typing required.",
      hi: "मोबाइल OTP से लॉगिन करें और हिंदी, मराठी या अंग्रेजी में बोलें। AI अपने आप आपका काम, क्षेत्र और दर तैयार करके पढ़कर सुनाएगा।",
      mr: "मोबाईल OTP ने लॉगिन करा आणि मराठी, हिंदी किंवा इंग्रजीमध्ये बोला. AI तुमचे कौशल्य, ठिकाण व दर तयार करून बोलून दाखवते.",
    },
    href: "/auth?role=worker&next=/onboarding",
    cta: {
      en: "Try Worker Sign-In & Voice Setup",
      hi: "कारीगर लॉगिन व आवाज़ सेटअप",
      mr: "कामगार लॉगिन व आवाज सेटअप",
    },
    icon: Mic,
  },
  {
    title: {
      en: "3. Proof of Work & Transparent 0–100 Trust Score",
      hi: "3. काम का सबूत और 0–100 पारदर्शी ट्रस्ट स्कोर",
      mr: "3. कामाचा पुरावा आणि 0–100 पारदर्शक ट्रस्ट स्कोर",
    },
    audience: {
      en: "Anti-Fake Portfolio Engine",
      hi: "असली काम की पहचान",
      mr: "खऱ्या कामाची पडताळणी",
    },
    description: {
      en: "Every photo is checked for perceptual-hash duplicates and EXIF location, paired with an interactive Before/After slider, and summed openly across 6 Trust categories (20+20+25+20+5+10).",
      hi: "हर फोटो की डुप्लीकेट हैश और GPS जांच होती है, बिफोर/आफ्टर स्लाइडर बनता है और 100 अंकों का पूरा हिसाब बिना किसी छुपे नियम के दिखता है।",
      mr: "प्रत्येक फोटोची डुप्लिकेट हॅश व GPS तपासणी होते, बिफोर/आफ्टर स्लाइडर तयार होतो आणि १०० गुणांचा पारदर्शक हिशोब दिसतो.",
    },
    href: "/workers/KS-MH-PUN-000101",
    cta: {
      en: "Inspect Sample Work Passport",
      hi: "उदाहरण पासपोर्ट देखें",
      mr: "नमुना वर्क पासपोर्ट पहा",
    },
    icon: ShieldCheck,
  },
  {
    title: {
      en: "4. Signed Ed25519 QR & DPDP Phone Privacy",
      hi: "4. हस्ताक्षरित QR कोड और फोन नंबर सुरक्षा",
      mr: "4. स्वाक्षरी केलेला QR कोड व फोन गोपनीयता",
    },
    audience: {
      en: "Instant On-Site Check",
      hi: "तुरंत सत्यापन",
      mr: "तात्काळ पडताळणी",
    },
    description: {
      en: "Scan any worker's QR card to open Worker Lite with cryptographic Ed25519 verification—no app install needed. Worker phone numbers stay strictly masked until a hire is accepted.",
      hi: "QR स्कैन करते ही बिना ऐप के Ed25519 हस्ताक्षर की जांच होती है। काम पक्का होने तक कारीगर का फोन नंबर सुरक्षित रूप से छुपा रहता है।",
      mr: "QR स्कॅन करताच अ‍ॅपशिवाय Ed25519 स्वाक्षरी तपासली जाते. काम निश्चित होईपर्यंत कामगाराचा फोन नंबर सुरक्षितपणे लपलेला राहतो.",
    },
    href: "/verify/KS-MH-PUN-000101",
    cta: {
      en: "Test QR Lite Verification",
      hi: "QR सत्यापन जांचें",
      mr: "QR पडताळणी तपासा",
    },
    icon: QrCode,
  },
  {
    title: {
      en: "5. Fair-Wage Hiring & Verified Reviews",
      hi: "5. उचित मजदूरी और पक्के काम के बाद समीक्षा",
      mr: "5. योग्य मजुरी आणि काम पूर्ण झाल्यावर रिव्ह्यू",
    },
    audience: {
      en: "For Customers & Contractors",
      hi: "ग्राहकों और ठेकेदारों के लिए",
      mr: "ग्राहक व कंत्राटदारांसाठी",
    },
    description: {
      en: "Customers sign in via OTP, post jobs checked by Fair-Wage Guard, confirm the safety checklist to generate bilingual Dispute-Safe Terms, and leave reviews only after confirmed completion.",
      hi: "ग्राहक OTP लॉगिन करके उचित मजदूरी जांच के साथ काम पोस्ट करते हैं, हायर करते समय सुरक्षा चेकलिस्ट पूरी करते हैं और काम पूरा होने के बाद ही रेटिंग दे सकते हैं।",
      mr: "ग्राहक OTP ने लॉगिन करून योग्य मजुरी तपासणीसह काम पोस्ट करतात, सुरक्षा अटी मान्य करून हायर करतात आणि काम पूर्ण झाल्यावरच रिव्ह्यू देऊ शकतात.",
    },
    href: "/jobs",
    cta: {
      en: "Explore Jobs & Smart Match",
      hi: "काम और स्मार्ट मैच देखें",
      mr: "कामे आणि स्मार्ट मॅच पहा",
    },
    icon: CheckCircle2,
  },
];

export function InteractiveTourGuide() {
  const locale = useLocale() as LocaleCode;
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [stepIdx, setStepIdx] = useState(0);

  useEffect(() => {
    try {
      const seen = localStorage.getItem(TOUR_STORAGE_KEY);
      if (!seen) {
        const t = window.setTimeout(() => setOpen(true), 600);
        return () => window.clearTimeout(t);
      }
    } catch {
      // ignore storage errors
    }
    return undefined;
  }, []);

  useEffect(() => {
    const handler = () => {
      setStepIdx(0);
      setOpen(true);
    };
    window.addEventListener("kaamsetu:open-tour", handler);
    return () => {
      window.removeEventListener("kaamsetu:open-tour", handler);
      stopSpeaking();
    };
  }, []);

  const dismissTour = () => {
    stopSpeaking();
    setOpen(false);
    try {
      localStorage.setItem(TOUR_STORAGE_KEY, "1");
    } catch {
      // ignore
    }
  };

  const step = TOUR_STEPS[stepIdx]!;
  const Icon = step.icon;

  return (
    <NativeDialog
      open={open}
      onClose={dismissTour}
      title="KAAM-SETU · Interactive Quick Start Guide"
    >
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <Badge tone="teal">
            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
            Step {stepIdx + 1} of {TOUR_STEPS.length}
          </Badge>
          <Badge tone="saffron">{step.audience[locale]}</Badge>
        </div>

        <progress
          max={TOUR_STEPS.length}
          value={stepIdx + 1}
          aria-label="Tutorial progress"
          className="h-2.5 w-full accent-[var(--ks-saffron)]"
        />

        <div className="rounded-2xl border border-[var(--ks-border)] bg-[var(--ks-bg-subtle)] p-4">
          <div className="flex items-start gap-3">
            <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[var(--ks-saffron)] text-white">
              <Icon className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h3 className="text-base font-extrabold">{step.title[locale]}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[var(--ks-text-secondary)]">
                {step.description[locale]}
              </p>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => speakText(`${step.title[locale]}. ${step.description[locale]}`, locale)}
            >
              <Volume2 className="h-4 w-4" aria-hidden="true" />
              Listen ({locale.toUpperCase()})
            </Button>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => {
                dismissTour();
                router.push(step.href);
              }}
            >
              {step.cta[locale]}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 pt-1">
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={dismissTour}
          >
            Skip Guide
          </Button>
          <div className="flex gap-2">
            {stepIdx > 0 && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
              >
                Back
              </Button>
            )}
            {stepIdx < TOUR_STEPS.length - 1 ? (
              <Button
                type="button"
                size="sm"
                onClick={() => setStepIdx((i) => Math.min(TOUR_STEPS.length - 1, i + 1))}
              >
                Next Step
              </Button>
            ) : (
              <Button type="button" size="sm" onClick={dismissTour}>
                Got It — Start Using KAAM-SETU
              </Button>
            )}
          </div>
        </div>
      </div>
    </NativeDialog>
  );
}

export function TourTriggerButton() {
  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new CustomEvent("kaamsetu:open-tour"))}
      className="ks-touch-target inline-flex items-center gap-1 rounded-xl border border-[var(--ks-border)] bg-[var(--ks-bg-card)] px-2.5 text-xs font-bold text-[var(--ks-teal-strong)] hover:bg-[var(--ks-bg-subtle)]"
      aria-label="Open interactive tutor guide"
    >
      <HelpCircle className="h-4 w-4 text-[var(--ks-saffron)]" aria-hidden="true" />
      <span className="hidden sm:inline">Guide</span>
    </button>
  );
}
