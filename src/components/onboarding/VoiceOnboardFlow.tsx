"use client";

import React from "react";
import { MessageSquare } from "lucide-react";
import { DpdpConsentDialog } from "@/components/onboarding/DpdpConsentDialog";
import {
  SAMPLE_VOICE_SCRIPTS,
  useVoiceOnboarding,
} from "@/components/onboarding/useVoiceOnboarding";
import { VoiceCaptureCard } from "@/components/onboarding/VoiceCaptureCard";
import { WorkerPassportFormCard } from "@/components/onboarding/WorkerPassportFormCard";
import { Badge, Button, Card } from "@/components/ui/Primitives";

export function VoiceOnboardFlow({
  sessionPhone = "",
  sessionEmail,
  sessionName = "",
}: {
  sessionPhone?: string;
  sessionEmail?: string;
  sessionName?: string;
}) {
  const flow = useVoiceOnboarding({ sessionPhone, sessionName });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--ks-border)] bg-[var(--ks-bg-card)] px-4 py-3 text-xs">
        <span className="font-bold text-[var(--ks-text-secondary)]">
          Verified Channel:{" "}
          <strong className="text-[var(--ks-text-primary)]">
            {sessionEmail || sessionPhone || "Authenticated Session"}
          </strong>
        </span>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => flow.setWaBotOpen((v) => !v)}
        >
          <MessageSquare className="h-4 w-4 text-emerald-700" aria-hidden="true" />
          WhatsApp Voice Bot Preview (Demo)
        </Button>
      </div>

      {flow.waBotOpen && (
        <Card className="border-2 border-emerald-500/40 bg-emerald-50/60 text-xs dark:bg-emerald-950/30">
          <div className="flex items-center justify-between gap-2">
            <Badge tone="success">Zero-Install Distribution · WhatsApp Voice Simulation</Badge>
            <button
              type="button"
              onClick={() => flow.setWaBotOpen(false)}
              className="font-bold underline"
            >
              Close
            </button>
          </div>
          <div className="mt-3 space-y-2 rounded-xl border border-emerald-200 bg-[var(--ks-bg-card)] p-3">
            <p className="rounded-lg bg-emerald-100/70 p-2 font-semibold text-emerald-950 dark:bg-emerald-900/40 dark:text-emerald-100">
              <strong>Worker (Voice Note 0:24):</strong> &ldquo;
              {SAMPLE_VOICE_SCRIPTS[flow.locale]}
              &rdquo;
            </p>
            <p className="rounded-lg bg-[var(--ks-bg-subtle)] p-2">
              <strong>KAAM-SETU Bot:</strong> Work Passport minted! Verified Trade:{" "}
              <span className="capitalize">{flow.primaryTrade}</span> · City: {flow.city} · Ed25519
              QR Card attached below. Share your QR code with any site contractor — your phone stays
              hidden until you accept a hire.
            </p>
          </div>
        </Card>
      )}

      <VoiceCaptureCard
        locale={flow.locale}
        elapsedSec={flow.elapsedSec}
        recording={flow.recording}
        extracting={flow.extracting}
        transcript={flow.transcript}
        setTranscript={flow.setTranscript}
        audioPreviewUrl={flow.audioPreviewUrl}
        readBackSummary={flow.readBackSummary}
        providerTag={flow.providerTag}
        caps={flow.caps}
        onStartVoice={() => void flow.startVoiceCapture()}
        onStopVoice={flow.stopVoiceCapture}
        onUseSample={() => {
          const sample = SAMPLE_VOICE_SCRIPTS[flow.locale];
          flow.setTranscript(sample);
          void flow.runExtraction({ text: sample });
        }}
        onExtractText={() => void flow.runExtraction({ text: flow.transcript })}
      />

      {flow.errorMsg && (
        <div
          role="alert"
          className="rounded-xl border border-red-300 bg-red-50 p-3 text-sm font-semibold text-red-900"
        >
          {flow.errorMsg}
        </div>
      )}

      <WorkerPassportFormCard
        sessionPhoneLocked={Boolean(sessionPhone)}
        saving={flow.saving}
        displayName={flow.displayName}
        setDisplayName={flow.setDisplayName}
        phoneE164={flow.phoneE164}
        setPhoneE164={flow.setPhoneE164}
        primaryTrade={flow.primaryTrade}
        setPrimaryTrade={flow.setPrimaryTrade}
        skillsText={flow.skillsText}
        setSkillsText={flow.setSkillsText}
        city={flow.city}
        setCity={flow.setCity}
        area={flow.area}
        setArea={flow.setArea}
        yearsExperience={flow.yearsExperience}
        setYearsExperience={flow.setYearsExperience}
        dailyRateInr={flow.dailyRateInr}
        setDailyRateInr={flow.setDailyRateInr}
        bio={flow.bio}
        setBio={flow.setBio}
        dpdpConsent={flow.dpdpConsent}
        setDpdpConsent={flow.setDpdpConsent}
        onOpenConsent={() => flow.setConsentOpen(true)}
        onSubmit={(e) => {
          e.preventDefault();
          void flow.submitWorkerPassport();
        }}
      />

      <DpdpConsentDialog
        open={flow.consentOpen}
        onClose={() => flow.setConsentOpen(false)}
        onAgree={() => {
          flow.setDpdpConsent(true);
          flow.setConsentOpen(false);
        }}
      />
    </div>
  );
}
