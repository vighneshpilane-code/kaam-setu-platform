"use client";

import React, { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  Check,
  KeyRound,
  Lock,
  LogOut,
  Mail,
  Phone,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from "lucide-react";
import { useRouter } from "@/i18n/navigation";
import { Badge, Button, Card } from "@/components/ui/Primitives";
import { detectBrowserCapabilities } from "@/lib/web/capabilities";
import { secureFetch } from "@/lib/web/secure-fetch";
import type { DemoSession, LocaleCode } from "@/lib/types";

interface DemoInboxPreview {
  to: string;
  from: string;
  subject: string;
  code: string;
  text: string;
  sentAt: string;
  providerNote: string;
}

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
  const locale = useLocale() as LocaleCode;
  const router = useRouter();

  const [authTab, setAuthTab] = useState<"signin" | "signup">("signin");
  const [channel, setChannel] = useState<"email" | "phone">("email");
  const [role, setRole] = useState<"worker" | "customer">(initialRole);
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [step, setStep] = useState<"input" | "otp">("input");
  const [cooldown, setCooldown] = useState(0);
  const [attemptsLeft, setAttemptsLeft] = useState<number | null>(null);
  const [dpdpConsent, setDpdpConsent] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [inboxPreview, setInboxPreview] = useState<DemoInboxPreview | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (cooldown <= 0) return;
    const id = window.setTimeout(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => window.clearTimeout(id);
  }, [cooldown]);

  const navigateAfterLogin = (loginRole: "worker" | "customer", isNewWorker?: boolean) => {
    if (loginRole === "worker" && (isNewWorker || nextPath === "/onboarding")) {
      router.push("/onboarding");
    } else if (nextPath && nextPath.startsWith("/")) {
      router.push(nextPath);
    } else {
      router.push(loginRole === "worker" ? "/dashboard/worker" : "/dashboard/customer");
    }
    router.refresh();
  };

  const dispatchOtp = async (override?: {
    channel: "email" | "phone";
    email?: string;
    phone?: string;
    role: "worker" | "customer";
    consent?: boolean;
  }) => {
    const activeChannel = override?.channel ?? channel;
    const activeRole = override?.role ?? role;
    const activeEmail = (override?.email ?? email).trim().toLowerCase();
    const activePhone = (override?.phone ?? phone).trim();
    const activeConsent = override?.consent ?? dpdpConsent;

    setLoading(true);
    setStatusMsg(null);
    setErrorMsg(null);
    setInboxPreview(null);

    try {
      const res = await secureFetch("/api/auth/otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "send",
          channel: activeChannel,
          mode: authTab,
          email: activeChannel === "email" ? activeEmail : undefined,
          phoneE164: activeChannel === "phone" ? activePhone : undefined,
          role: activeRole,
          displayName: authTab === "signup" ? displayName.trim() : undefined,
          locale,
          dpdpConsent: activeConsent,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        message?: string;
        cooldownSeconds?: number;
        demoInboxPreview?: DemoInboxPreview;
        error?: string;
      };
      if (!res.ok) {
        throw new Error(json.error || "Failed to send OTP");
      }
      setStep("otp");
      setCooldown(json.cooldownSeconds ?? 30);
      setAttemptsLeft(5);
      setStatusMsg(json.message || "OTP dispatched. Enter the 6-digit code below.");
      if (json.demoInboxPreview) {
        setInboxPreview(json.demoInboxPreview);
      }
      return json;
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not send OTP");
      return null;
    } finally {
      setLoading(false);
    }
  };

  const sendOtp = async (e?: React.FormEvent) => {
    e?.preventDefault();
    await dispatchOtp();
  };

  const submitVerify = async (override?: {
    channel: "email" | "phone";
    email?: string;
    phone?: string;
    otp: string;
    role: "worker" | "customer";
    consent?: boolean;
  }) => {
    const activeChannel = override?.channel ?? channel;
    const activeRole = override?.role ?? role;
    const activeEmail = (override?.email ?? email).trim().toLowerCase();
    const activePhone = (override?.phone ?? phone).trim();
    const activeOtp = (override?.otp ?? otp).trim();
    const activeConsent = override?.consent ?? dpdpConsent;

    setLoading(true);
    setErrorMsg(null);
    setStatusMsg(null);

    try {
      const res = await secureFetch("/api/auth/otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "verify",
          channel: activeChannel,
          mode: authTab,
          email: activeChannel === "email" ? activeEmail : undefined,
          phoneE164: activeChannel === "phone" ? activePhone : undefined,
          otp: activeOtp,
          role: activeRole,
          displayName: authTab === "signup" ? displayName.trim() : undefined,
          locale,
          dpdpConsent: activeConsent,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        isNewWorker?: boolean;
        attemptsRemaining?: number;
        error?: string;
      };
      if (!res.ok) {
        if (typeof json.attemptsRemaining === "number") {
          setAttemptsLeft(json.attemptsRemaining);
        }
        throw new Error(json.error || "Invalid OTP");
      }

      navigateAfterLogin(activeRole, json.isNewWorker);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Verification failed");
    } finally {
      setLoading(false);
    }
  };

  const verifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitVerify();
  };

  const runJudgeQuickDemo = async (presetRole: "worker" | "customer") => {
    const presetPhone = presetRole === "worker" ? "+919822100001" : "+919822000001";
    setChannel("phone");
    setRole(presetRole);
    setPhone(presetPhone);
    setDpdpConsent(true);
    const sent = await dispatchOtp({
      channel: "phone",
      phone: presetPhone,
      role: presetRole,
      consent: true,
    });
    if (sent) {
      setOtp("123456");
      await submitVerify({
        channel: "phone",
        phone: presetPhone,
        otp: "123456",
        role: presetRole,
        consent: true,
      });
    }
  };

  const prefillLiveEmailDemo = () => {
    setChannel("email");
    setStep("input");
    setEmail(role === "worker" ? "ramesh.kamble@kaamsetu.demo" : "ananya@kaamsetu.demo");
    setDpdpConsent(true);
    setErrorMsg(null);
    setStatusMsg("Tap 'Send Real-Time Email OTP' to watch a live 6-digit code get generated.");
  };

  const resetDemoData = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await secureFetch("/api/demo/reset", { method: "POST" });
      if (!res.ok) throw new Error("Failed to reset sandbox database");
      setInboxPreview(null);
      setStep("input");
      setOtp("");
      setStatusMsg("Sandbox dataset reset cleanly to seeded pilot baseline.");
      router.refresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Reset failed");
    } finally {
      setLoading(false);
    }
  };

  const toBase64Url = (buf: ArrayBuffer | Uint8Array): string => {
    const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
    let bin = "";
    for (let i = 0; i < bytes.byteLength; i += 1) bin += String.fromCharCode(bytes[i]!);
    return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  };

  const registerDevicePasskey = async () => {
    if (!currentSession) return;
    setLoading(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const caps = detectBrowserCapabilities();
      if (!caps.webAuthn) {
        throw new Error("Hardware/platform WebAuthn Passkeys are not supported in this browser.");
      }
      const challengeRes = await fetch("/api/auth/webauthn", { credentials: "same-origin" });
      const challengeJson = (await challengeRes.json()) as { challenge: string };
      const challengeBytes = Uint8Array.from(challengeJson.challenge, (c) => c.charCodeAt(0));
      const userIdLabel = currentSession.email || currentSession.phoneE164 || currentSession.userId;

      const cred = (await navigator.credentials.create({
        publicKey: {
          challenge: challengeBytes,
          rp: { name: "KAAM-SETU" },
          user: {
            id: new TextEncoder().encode(currentSession.userId),
            name: userIdLabel,
            displayName: currentSession.displayName,
          },
          pubKeyCredParams: [{ alg: -7, type: "public-key" }],
          timeout: 20000,
        },
      })) as PublicKeyCredential | null;

      if (!cred) throw new Error("Passkey registration was cancelled.");
      const att = cred.response as AuthenticatorAttestationResponse & {
        getPublicKey?: () => ArrayBuffer | null;
      };
      const spki = att.getPublicKey?.();
      if (!spki) {
        throw new Error("Browser did not expose an EC P-256 public key for Passkey binding.");
      }

      const res = await secureFetch("/api/auth/webauthn", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "register",
          credentialId: cred.id,
          publicKeySpkiB64: toBase64Url(spki),
          challenge: challengeJson.challenge,
        }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) throw new Error(json.error || "Passkey registration failed");
      setStatusMsg("Cryptographic WebAuthn Passkey bound to your verified session.");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Passkey setup failed");
    } finally {
      setLoading(false);
    }
  };

  const triggerWebAuthnPasskey = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const caps = detectBrowserCapabilities();
      if (!caps.webAuthn) {
        throw new Error(
          "WebAuthn Passkeys are unsupported in this browser. Use Email or Mobile OTP."
        );
      }
      const challengeRes = await fetch("/api/auth/webauthn", { credentials: "same-origin" });
      const challengeJson = (await challengeRes.json()) as { challenge: string };
      const challengeBytes = Uint8Array.from(challengeJson.challenge, (c) => c.charCodeAt(0));

      const cred = (await navigator.credentials.get({
        publicKey: {
          challenge: challengeBytes,
          userVerification: "preferred",
          timeout: 20000,
        },
      })) as PublicKeyCredential | null;

      if (!cred)
        throw new Error("No Passkey selected. Sign in via OTP once to register a Passkey.");
      const assertion = cred.response as AuthenticatorAssertionResponse;

      const res = await secureFetch("/api/auth/webauthn", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "login",
          credentialId: cred.id,
          challenge: challengeJson.challenge,
          clientDataJSONB64: toBase64Url(assertion.clientDataJSON),
          authenticatorDataB64: toBase64Url(assertion.authenticatorData),
          signatureB64: toBase64Url(assertion.signature),
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        isNewWorker?: boolean;
        session?: { role: "worker" | "customer" };
        error?: string;
      };
      if (!res.ok) throw new Error(json.error || "Passkey verification failed");

      navigateAfterLogin(json.session?.role ?? role, json.isNewWorker);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Passkey login failed. Sign in with OTP first to register this device."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-xl space-y-6">
      {nextPath && !currentSession && (
        <aside className="rounded-2xl border border-amber-300 bg-amber-50 p-3.5 text-sm font-semibold text-amber-950">
          {t("verifyBtn")}: <code>{nextPath}</code>
        </aside>
      )}

      {currentSession && (
        <Card className="border-2 border-[var(--ks-teal)] bg-[var(--ks-teal-soft)]/50">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <Badge tone="teal">
                {currentSession.role.toUpperCase()} ({currentSession.authMethod})
              </Badge>
              <p className="mt-1 font-extrabold">{currentSession.displayName}</p>
              <p className="text-xs text-[var(--ks-text-secondary)]">
                {currentSession.email || currentSession.phoneE164}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                size="sm"
                onClick={() =>
                  router.push(
                    currentSession.role === "worker" ? "/dashboard/worker" : "/dashboard/customer"
                  )
                }
              >
                {t("openMyHub")}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={loading}
                onClick={() => void registerDevicePasskey()}
              >
                <KeyRound className="h-4 w-4" aria-hidden="true" />
                {t("passkeyBtn")}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={async () => {
                  await secureFetch("/api/auth/otp", { method: "DELETE" });
                  router.refresh();
                }}
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                {t("signOut")}
              </Button>
            </div>
          </div>
        </Card>
      )}

      {demoMode && (
        <Card className="border-2 border-[var(--ks-saffron)]/40 bg-[var(--ks-saffron-soft)]/45">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <Badge tone="saffron">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                {t("judgeTitle")}
              </Badge>
              <p className="mt-1.5 text-xs font-medium text-[var(--ks-text-secondary)]">
                {t("judgeDesc")}
              </p>
            </div>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              disabled={loading}
              onClick={() => void resetDemoData()}
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              {t("resetDemoBtn")}
            </Button>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button
              type="button"
              size="sm"
              variant="primary"
              disabled={loading}
              onClick={() => void runJudgeQuickDemo("worker")}
            >
              {t("judgeWorkerBtn")}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              disabled={loading}
              onClick={() => void runJudgeQuickDemo("customer")}
            >
              {t("judgeCustomerBtn")}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={loading}
              onClick={prefillLiveEmailDemo}
            >
              <Mail className="h-3.5 w-3.5" aria-hidden="true" />
              {t("judgeEmailDemoBtn")}
            </Button>
          </div>
        </Card>
      )}

      <Card className="border-2 border-[var(--ks-border)]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-2xl font-extrabold">
            {authTab === "signin" ? t("signInTitle") : t("createTitle")}
          </h1>
          <Badge tone="teal">
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            {t("csrfBadge")}
          </Badge>
        </div>

        {/* Sign In vs Create Account */}
        <div
          role="tablist"
          className="mt-4 grid grid-cols-2 rounded-xl bg-[var(--ks-bg-subtle)] p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={authTab === "signin"}
            onClick={() => {
              setAuthTab("signin");
              setStep("input");
              setErrorMsg(null);
            }}
            className={`min-h-[44px] rounded-lg text-sm font-extrabold transition ${
              authTab === "signin"
                ? "bg-[var(--ks-bg-card)] text-[var(--ks-text-primary)] shadow-sm"
                : "text-[var(--ks-text-secondary)]"
            }`}
          >
            {t("signInTab")}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={authTab === "signup"}
            onClick={() => {
              setAuthTab("signup");
              setStep("input");
              setErrorMsg(null);
            }}
            className={`min-h-[44px] rounded-lg text-sm font-extrabold transition ${
              authTab === "signup"
                ? "bg-[var(--ks-bg-card)] text-[var(--ks-text-primary)] shadow-sm"
                : "text-[var(--ks-text-secondary)]"
            }`}
          >
            {t("createTab")}
          </button>
        </div>

        {/* Role Choice */}
        <div className="mt-4 grid grid-cols-2 gap-2">
          <Button
            type="button"
            variant={role === "worker" ? "primary" : "outline"}
            onClick={() => setRole("worker")}
          >
            <UserCheck className="h-4 w-4" aria-hidden="true" />
            {t("workerRole")}
          </Button>
          <Button
            type="button"
            variant={role === "customer" ? "secondary" : "outline"}
            onClick={() => setRole("customer")}
          >
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            {t("customerRole")}
          </Button>
        </div>

        {/* Delivery Channel Toggle: Real-Time Email OTP vs Mobile (+91) OTP */}
        <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl border border-[var(--ks-border)] bg-[var(--ks-bg-subtle)] p-1">
          <button
            type="button"
            onClick={() => {
              setChannel("email");
              setStep("input");
              setErrorMsg(null);
            }}
            className={`flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg text-xs font-extrabold transition ${
              channel === "email"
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
              setChannel("phone");
              setStep("input");
              setErrorMsg(null);
            }}
            className={`flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg text-xs font-extrabold transition ${
              channel === "phone"
                ? "bg-[var(--ks-teal)] text-white shadow-sm"
                : "text-[var(--ks-text-secondary)]"
            }`}
          >
            <Phone className="h-3.5 w-3.5" aria-hidden="true" />
            {t("mobileOtpTab")}
          </button>
        </div>

        {step === "input" ? (
          <form onSubmit={sendOtp} className="mt-4 space-y-3.5">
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
              <Button
                type="button"
                variant="outline"
                disabled={loading}
                onClick={triggerWebAuthnPasskey}
              >
                <KeyRound className="h-4 w-4" aria-hidden="true" />
                {t("passkeyBtn")}
              </Button>
            </div>
          </form>
        ) : (
          <form onSubmit={verifyOtp} className="mt-4 space-y-3.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold">
                <span className="font-mono">{channel === "email" ? email : phone}</span> ({role})
              </span>
              <button
                type="button"
                onClick={() => {
                  setStep("input");
                  setOtp("");
                  setInboxPreview(null);
                }}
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
                onClick={() => void sendOtp()}
              >
                {cooldown > 0 ? `${t("resendBtn")} (${cooldown}s)` : t("resendBtn")}
              </Button>
            </div>
          </form>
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
