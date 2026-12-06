"use client";

import React from "react";
import { useTranslations } from "next-intl";
import { Lock, Mail, Phone, ShieldCheck, UserCheck } from "lucide-react";
import { ActiveSessionBanner } from "@/components/auth/ActiveSessionBanner";
import { JudgeQuickDemoCard } from "@/components/auth/JudgeQuickDemoCard";
import { OtpInputStepForm } from "@/components/auth/OtpInputStepForm";
import { OtpVerifyForm } from "@/components/auth/OtpVerifyForm";
import { useAuthFlow } from "@/components/auth/useAuthFlow";
import { Badge, Button, Card } from "@/components/ui/Primitives";
import type { DemoSession } from "@/lib/types";

export function AuthClient({
  currentSession,
  initialRole = "worker",
  nextPath,
  demoMode = true,
}: {
  currentSession: DemoSession | null;
  initialRole?: "worker" | "customer";
  nextPath?: string;
  demoMode?: boolean;
}) {
  const t = useTranslations("auth");
  const flow = useAuthFlow({ currentSession, initialRole, nextPath });

  return (
    <div className="mx-auto max-w-xl space-y-6">
      {nextPath && !currentSession && (
        <aside className="rounded-2xl border border-amber-300 bg-amber-50 p-3.5 text-sm font-semibold text-amber-950">
          {t("verifyBtn")}: <code>{nextPath}</code>
        </aside>
      )}

      {currentSession && (
        <ActiveSessionBanner
          session={currentSession}
          loading={flow.loading}
          onOpenHub={() => flow.openHub(currentSession.role)}
          onRegisterPasskey={() => void flow.registerDevicePasskey()}
          onSignOut={() => void flow.signOut()}
        />
      )}

      {demoMode && (
        <JudgeQuickDemoCard
          loading={flow.loading}
          onResetDemo={() => void flow.resetDemoData()}
          onQuickDemo={(presetRole) => void flow.runJudgeQuickDemo(presetRole)}
          onPrefillEmail={flow.prefillLiveEmailDemo}
        />
      )}

      <Card className="border-2 border-[var(--ks-border)]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-2xl font-extrabold">
            {flow.authTab === "signin" ? t("signInTitle") : t("createTitle")}
          </h1>
          <Badge tone="teal">
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            {t("csrfBadge")}
          </Badge>
        </div>

        <div
          role="tablist"
          className="mt-4 grid grid-cols-2 rounded-xl bg-[var(--ks-bg-subtle)] p-1"
        >
          {(["signin", "signup"] as const).map((tabKey) => (
            <button
              key={tabKey}
              type="button"
              role="tab"
              aria-selected={flow.authTab === tabKey}
              onClick={() => {
                flow.setAuthTab(tabKey);
                flow.setStep("input");
                flow.setErrorMsg(null);
              }}
              className={`min-h-[44px] rounded-lg text-sm font-extrabold transition ${
                flow.authTab === tabKey
                  ? "bg-[var(--ks-bg-card)] text-[var(--ks-text-primary)] shadow-sm"
                  : "text-[var(--ks-text-secondary)]"
              }`}
            >
              {tabKey === "signin" ? t("signInTab") : t("createTab")}
            </button>
          ))}
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2">
          <Button
            type="button"
            variant={flow.role === "worker" ? "primary" : "outline"}
            onClick={() => flow.setRole("worker")}
          >
            <UserCheck className="h-4 w-4" aria-hidden="true" />
            {t("workerRole")}
          </Button>
          <Button
            type="button"
            variant={flow.role === "customer" ? "secondary" : "outline"}
            onClick={() => flow.setRole("customer")}
          >
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            {t("customerRole")}
          </Button>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl border border-[var(--ks-border)] bg-[var(--ks-bg-subtle)] p-1">
          <button
            type="button"
            onClick={() => {
              flow.setChannel("email");
              flow.setStep("input");
              flow.setErrorMsg(null);
            }}
            className={`flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg text-xs font-extrabold transition ${
              flow.channel === "email"
                ? "bg-[var(--ks-teal)] text-white shadow-sm"
                : "text-[var(--ks-text-secondary)]"
            }`}
          >
            <Mail className="h-3.5 w-3.5" aria-hidden="true" />
            {t("emailOtpTab")}
          </button>
          <button
            type="button"
            onClick={() => {
              flow.setChannel("phone");
              flow.setStep("input");
              flow.setErrorMsg(null);
            }}
            className={`flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg text-xs font-extrabold transition ${
              flow.channel === "phone"
                ? "bg-[var(--ks-teal)] text-white shadow-sm"
                : "text-[var(--ks-text-secondary)]"
            }`}
          >
            <Phone className="h-3.5 w-3.5" aria-hidden="true" />
            {t("mobileOtpTab")}
          </button>
        </div>

        {flow.step === "input" ? (
          <OtpInputStepForm
            authTab={flow.authTab}
            role={flow.role}
            channel={flow.channel}
            displayName={flow.displayName}
            setDisplayName={flow.setDisplayName}
            email={flow.email}
            setEmail={flow.setEmail}
            phone={flow.phone}
            setPhone={flow.setPhone}
            dpdpConsent={flow.dpdpConsent}
            setDpdpConsent={flow.setDpdpConsent}
            errorMsg={flow.errorMsg}
            loading={flow.loading}
            onSubmit={(e) => {
              e.preventDefault();
              void flow.dispatchOtp();
            }}
            onPasskeyLogin={() => void flow.triggerWebAuthnPasskey()}
          />
        ) : (
          <OtpVerifyForm
            channel={flow.channel}
            role={flow.role}
            email={flow.email}
            phone={flow.phone}
            otp={flow.otp}
            setOtp={flow.setOtp}
            attemptsLeft={flow.attemptsLeft}
            statusMsg={flow.statusMsg}
            inboxPreview={flow.inboxPreview}
            errorMsg={flow.errorMsg}
            loading={flow.loading}
            cooldown={flow.cooldown}
            onChangeTarget={() => {
              flow.setStep("input");
              flow.setOtp("");
              flow.setInboxPreview(null);
            }}
            onSubmitVerify={(e) => {
              e.preventDefault();
              void flow.submitVerify();
            }}
            onResendOtp={() => void flow.dispatchOtp()}
          />
        )}

        {demoMode && (
          <details className="mt-5 rounded-xl border border-[var(--ks-border)] bg-[var(--ks-bg-subtle)] p-3 text-xs">
            <summary className="cursor-pointer font-bold text-[var(--ks-teal-strong)]">
              Sandbox Evaluator Details (Phone + Real-Time Email)
            </summary>
            <div className="mt-2 space-y-1 text-[var(--ks-text-secondary)]">
              <p>
                <strong>Real-Time Email OTP:</strong> Generates a fresh random 6-digit HMAC code.
                Set <code>RESEND_API_KEY</code> or <code>SMTP_HOST/USER/PASS</code> (e.g. Gmail App
                Password) for real inbox dispatch, or test instantly via the Sandbox Inbox preview
                above.
              </p>
              <p>
                <strong>Phone Sandbox:</strong> Worker <code>+919822100001</code> · Customer{" "}
                <code>+919822000001</code> · OTP <code>123456</code>.
              </p>
            </div>
          </details>
        )}
      </Card>
    </div>
  );
}
