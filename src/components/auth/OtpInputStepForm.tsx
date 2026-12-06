"use client";

import React from "react";
import { useTranslations } from "next-intl";
import { KeyRound, Mail, Phone } from "lucide-react";
import { Button } from "@/components/ui/Primitives";

export function OtpInputStepForm({
  authTab,
  role,
  channel,
  displayName,
  setDisplayName,
  email,
  setEmail,
  phone,
  setPhone,
  dpdpConsent,
  setDpdpConsent,
  errorMsg,
  loading,
  onSubmit,
  onPasskeyLogin,
}: {
  authTab: "signin" | "signup";
  role: "worker" | "customer";
  channel: "email" | "phone";
  displayName: string;
  setDisplayName: (value: string) => void;
  email: string;
  setEmail: (value: string) => void;
  phone: string;
  setPhone: (value: string) => void;
  dpdpConsent: boolean;
  setDpdpConsent: (checked: boolean) => void;
  errorMsg: string | null;
  loading: boolean;
  onSubmit: (e: React.FormEvent) => void;
  onPasskeyLogin: () => void;
}) {
  const t = useTranslations("auth");

  return (
    <form onSubmit={onSubmit} className="mt-4 space-y-3.5">
      {authTab === "signup" && (
        <div>
          <label htmlFor="auth-name" className="mb-1 block text-sm font-bold">
            {t("fullNameLabel")}
          </label>
          <input
            id="auth-name"
            type="text"
            required
            minLength={2}
            autoComplete="name"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder={role === "worker" ? "e.g. Suresh Yadav" : "e.g. Neha Kulkarni"}
            className="ks-touch-target w-full rounded-xl border border-[var(--ks-border)] bg-[var(--ks-bg-card)] px-3"
          />
        </div>
      )}

      {channel === "email" ? (
        <div>
          <label htmlFor="auth-email" className="mb-1 block text-sm font-bold">
            {t("emailLabel")}
          </label>
          <input
            id="auth-email"
            type="email"
            inputMode="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@example.com"
            className="ks-touch-target w-full rounded-xl border border-[var(--ks-border)] bg-[var(--ks-bg-card)] px-3"
          />
        </div>
      ) : (
        <div>
          <label htmlFor="auth-phone" className="mb-1 block text-sm font-bold">
            {t("phoneLabel")}
          </label>
          <input
            id="auth-phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            required
            pattern="^\+?[1-9][0-9]{7,14}$"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+919822100001"
            className="ks-touch-target w-full rounded-xl border border-[var(--ks-border)] bg-[var(--ks-bg-card)] px-3"
          />
        </div>
      )}

      <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-[var(--ks-border)] bg-[var(--ks-bg-subtle)] p-3 text-xs font-semibold">
        <input
          type="checkbox"
          required
          checked={dpdpConsent}
          onChange={(e) => setDpdpConsent(e.target.checked)}
          className="mt-0.5 h-4 w-4 shrink-0"
        />
        <span>{t("dpdpConsentText")}</span>
      </label>

      {errorMsg && (
        <p role="alert" className="rounded-xl bg-red-50 p-2.5 text-xs font-bold text-red-900">
          {errorMsg}
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={loading} className="flex-1">
          {channel === "email" ? (
            <Mail className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Phone className="h-4 w-4" aria-hidden="true" />
          )}
          {loading
            ? t("sendingOtp")
            : channel === "email"
              ? t("sendEmailOtpBtn")
              : t("sendPhoneOtpBtn")}
        </Button>
        <Button type="button" variant="outline" disabled={loading} onClick={onPasskeyLogin}>
          <KeyRound className="h-4 w-4" aria-hidden="true" />
          {t("passkeyBtn")}
        </Button>
      </div>
    </form>
  );
}
