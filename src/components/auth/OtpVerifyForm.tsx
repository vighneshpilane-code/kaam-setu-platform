"use client";

import React from "react";
import { useTranslations } from "next-intl";
import { Check, Mail } from "lucide-react";
import { Badge, Button } from "@/components/ui/Primitives";
import type { DemoInboxPreview } from "@/components/auth/useAuthFlow";

export function OtpVerifyForm({
  channel,
  role,
  email,
  phone,
  otp,
  setOtp,
  attemptsLeft,
  statusMsg,
  inboxPreview,
  errorMsg,
  loading,
  cooldown,
  onChangeTarget,
  onSubmitVerify,
  onResendOtp,
}: {
  channel: "email" | "phone";
  role: "worker" | "customer";
  email: string;
  phone: string;
  otp: string;
  setOtp: (value: string) => void;
  attemptsLeft: number | null;
  statusMsg: string | null;
  inboxPreview: DemoInboxPreview | null;
  errorMsg: string | null;
  loading: boolean;
  cooldown: number;
  onChangeTarget: () => void;
  onSubmitVerify: (e: React.FormEvent) => void;
  onResendOtp: () => void;
}) {
  const t = useTranslations("auth");

  return (
    <form onSubmit={onSubmitVerify} className="mt-4 space-y-3.5">
      <div className="flex items-center justify-between text-xs">
        <span className="font-bold">
          <span className="font-mono">{channel === "email" ? email : phone}</span> ({role})
        </span>
        <button
          type="button"
          onClick={onChangeTarget}
          className="font-bold text-[var(--ks-saffron)] underline"
        >
          {t("changeTarget")}
        </button>
      </div>

      <div>
        <label htmlFor="auth-otp" className="mb-1 block text-sm font-bold">
          {t("verifyHeading")}
        </label>
        <input
          id="auth-otp"
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="\d{6}"
          maxLength={6}
          required
          value={otp}
          onChange={(e) => setOtp(e.target.value)}
          placeholder="••••••"
          className="ks-touch-target w-full rounded-xl border border-[var(--ks-border)] bg-[var(--ks-bg-card)] px-3 font-mono text-xl tracking-[0.4em]"
        />
        {attemptsLeft !== null && (
          <p className="mt-1 text-xs text-[var(--ks-text-secondary)]">
            {t("attemptsLeftLabel")} <strong>{attemptsLeft}</strong>
          </p>
        )}
      </div>

      {statusMsg && (
        <output className="block rounded-xl bg-[var(--ks-teal-soft)] p-2.5 text-xs font-bold text-[var(--ks-teal-strong)]">
          {statusMsg}
        </output>
      )}

      {inboxPreview && (
        <div className="rounded-xl border-2 border-dashed border-[var(--ks-teal)] bg-[var(--ks-bg-subtle)] p-3 text-xs">
          <div className="flex items-center justify-between gap-2">
            <Badge tone="teal">
              <Mail className="h-3.5 w-3.5" aria-hidden="true" />
              {t("sandboxInboxTitle")}
            </Badge>
            <button
              type="button"
              onClick={() => setOtp(inboxPreview.code)}
              className="inline-flex items-center gap-1 rounded-lg bg-[var(--ks-saffron)] px-2.5 py-1 text-[11px] font-extrabold text-white"
            >
              <Check className="h-3 w-3" aria-hidden="true" />
              {t("autoFillOtpBtn")}
            </button>
          </div>
          <p className="mt-2 font-bold">{inboxPreview.subject}</p>
          <p className="text-[11px] text-[var(--ks-text-secondary)]">
            To: {inboxPreview.to} · From: {inboxPreview.from}
          </p>
          <pre className="mt-2 whitespace-pre-wrap rounded-lg bg-[var(--ks-bg-card)] p-2 font-sans text-[11px]">
            {inboxPreview.text}
          </pre>
          <p className="mt-1.5 text-[10px] text-[var(--ks-text-secondary)]">
            {inboxPreview.providerNote}
          </p>
        </div>
      )}

      {errorMsg && (
        <p role="alert" className="rounded-xl bg-red-50 p-2.5 text-xs font-bold text-red-900">
          {errorMsg}
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={loading} className="flex-1">
          {loading ? t("verifyingBtn") : t("verifyBtn")}
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={loading || cooldown > 0}
          onClick={onResendOtp}
        >
          {cooldown > 0 ? `${t("resendBtn")} (${cooldown}s)` : t("resendBtn")}
        </Button>
      </div>
    </form>
  );
}
