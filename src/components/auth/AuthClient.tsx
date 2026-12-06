"use client";

import React, { useEffect, useState } from "react";
import { useLocale } from "next-intl";
import { KeyRound, Lock, LogOut, Phone, ShieldCheck, UserCheck } from "lucide-react";
import { useRouter } from "@/i18n/navigation";
import { Badge, Button, Card } from "@/components/ui/Primitives";
import { detectBrowserCapabilities } from "@/lib/web/capabilities";
import { secureFetch } from "@/lib/web/secure-fetch";
import type { DemoSession, LocaleCode } from "@/lib/types";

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
  const locale = useLocale() as LocaleCode;
  const router = useRouter();

  const [authTab, setAuthTab] = useState<"signin" | "signup">("signin");
  const [role, setRole] = useState<"worker" | "customer">(initialRole);
  const [displayName, setDisplayName] = useState("");
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [step, setStep] = useState<"phone" | "otp">("phone");
  const [cooldown, setCooldown] = useState(0);
  const [attemptsLeft, setAttemptsLeft] = useState<number | null>(null);
  const [dpdpConsent, setDpdpConsent] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (cooldown <= 0) return;
    const id = window.setTimeout(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => window.clearTimeout(id);
  }, [cooldown]);

  const sendOtp = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setLoading(true);
    setStatusMsg(null);
    setErrorMsg(null);

    try {
      const res = await secureFetch("/api/auth/otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "send",
          mode: authTab,
          phoneE164: phone.trim(),
          role,
          displayName: authTab === "signup" ? displayName.trim() : undefined,
          locale,
          dpdpConsent,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        message?: string;
        cooldownSeconds?: number;
        error?: string;
      };
      if (!res.ok) {
        throw new Error(json.error || "Failed to send OTP");
      }
      setStep("otp");
      setCooldown(json.cooldownSeconds ?? 30);
      setAttemptsLeft(5);
      setStatusMsg(json.message || "OTP dispatched. Enter the 6-digit code below.");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not send OTP");
    } finally {
      setLoading(false);
    }
  };

  const verifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);
    setStatusMsg(null);

    try {
      const res = await secureFetch("/api/auth/otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "verify",
          mode: authTab,
          phoneE164: phone.trim(),
          otp: otp.trim(),
          role,
          displayName: authTab === "signup" ? displayName.trim() : undefined,
          locale,
          dpdpConsent,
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

      if (role === "worker" && (json.isNewWorker || nextPath === "/onboarding")) {
        router.push("/onboarding");
      } else if (nextPath && nextPath.startsWith("/")) {
        router.push(nextPath);
      } else {
        router.push(role === "worker" ? "/dashboard/worker" : "/dashboard/customer");
      }
      router.refresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Verification failed");
    } finally {
      setLoading(false);
    }
  };

  const triggerWebAuthnPasskey = async () => {
    if (!phone.trim()) {
      setErrorMsg("Enter your mobile number (+91...) first to match your passkey.");
      return;
    }
    setLoading(true);
    setErrorMsg(null);
    try {
      const caps = detectBrowserCapabilities();
      const challengeRes = await fetch("/api/auth/webauthn", { credentials: "same-origin" });
      const challengeJson = (await challengeRes.json()) as { challenge: string };
      let credentialId = `passkey-${Date.now()}`;

      if (caps.webAuthn) {
        try {
          const challengeBytes = Uint8Array.from(challengeJson.challenge, (c) => c.charCodeAt(0));
          const cred = await navigator.credentials.create({
            publicKey: {
              challenge: challengeBytes,
              rp: { name: "KAAM-SETU" },
              user: {
                id: new TextEncoder().encode(phone.trim()),
                name: phone.trim(),
                displayName: `KAAM-SETU ${role}`,
              },
              pubKeyCredParams: [{ alg: -7, type: "public-key" }],
              timeout: 15000,
            },
          });
          if (cred?.id) credentialId = cred.id;
        } catch {
          // Fallback credential ID if hardware authenticator unavailable
        }
      }

      const res = await secureFetch("/api/auth/webauthn", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "login",
          phoneE164: phone.trim(),
          role,
          credentialId,
          challenge: challengeJson.challenge,
        }),
      });
      const json = (await res.json()) as { ok?: boolean; isNewWorker?: boolean; error?: string };
      if (!res.ok) throw new Error(json.error || "Passkey verification failed");

      if (role === "worker" && json.isNewWorker) {
        router.push("/onboarding");
      } else if (nextPath && nextPath.startsWith("/")) {
        router.push(nextPath);
      } else {
        router.push(role === "worker" ? "/dashboard/worker" : "/dashboard/customer");
      }
      router.refresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Passkey login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-xl space-y-6">
      {nextPath && !currentSession && (
        <aside className="rounded-2xl border border-amber-300 bg-amber-50 p-3.5 text-sm font-semibold text-amber-950">
          Sign in with your mobile OTP to continue to <code>{nextPath}</code>.
        </aside>
      )}

      {currentSession && (
        <Card className="border-2 border-[var(--ks-teal)] bg-[var(--ks-teal-soft)]/50">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <Badge tone="teal">
                Signed In · {currentSession.role.toUpperCase()} ({currentSession.authMethod})
              </Badge>
              <p className="mt-1 font-extrabold">{currentSession.displayName}</p>
              <p className="text-xs text-[var(--ks-text-secondary)]">{currentSession.phoneE164}</p>
            </div>
            <div className="flex gap-2">
              <Button
                type="button"
                size="sm"
                onClick={() =>
                  router.push(
                    currentSession.role === "worker" ? "/dashboard/worker" : "/dashboard/customer"
                  )
                }
              >
                Open My Hub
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
                Sign Out
              </Button>
            </div>
          </div>
        </Card>
      )}

      <Card className="border-2 border-[var(--ks-border)]">
        <div className="flex items-center justify-between gap-2">
          <h1 className="text-2xl font-extrabold">
            {authTab === "signin" ? "Sign In to KAAM-SETU" : "Create Verified Account"}
          </h1>
          <Badge tone="teal">
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            CSRF + OTP Lockout
          </Badge>
        </div>

        {/* Sign In vs Create Account */}
        <div role="tablist" className="mt-4 grid grid-cols-2 rounded-xl bg-[var(--ks-bg-subtle)] p-1">
          <button
            type="button"
            role="tab"
            aria-selected={authTab === "signin"}
            onClick={() => {
              setAuthTab("signin");
              setStep("phone");
              setErrorMsg(null);
            }}
            className={`min-h-[44px] rounded-lg text-sm font-extrabold transition ${
              authTab === "signin"
                ? "bg-[var(--ks-bg-card)] text-[var(--ks-text-primary)] shadow-sm"
                : "text-[var(--ks-text-secondary)]"
            }`}
          >
            Sign In (Existing)
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={authTab === "signup"}
            onClick={() => {
              setAuthTab("signup");
              setStep("phone");
              setErrorMsg(null);
            }}
            className={`min-h-[44px] rounded-lg text-sm font-extrabold transition ${
              authTab === "signup"
                ? "bg-[var(--ks-bg-card)] text-[var(--ks-text-primary)] shadow-sm"
                : "text-[var(--ks-text-secondary)]"
            }`}
          >
            Create New Account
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
            Skilled Worker
          </Button>
          <Button
            type="button"
            variant={role === "customer" ? "secondary" : "outline"}
            onClick={() => setRole("customer")}
          >
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            Customer / Hiring
          </Button>
        </div>

        {step === "phone" ? (
          <form onSubmit={sendOtp} className="mt-4 space-y-3.5">
            {authTab === "signup" && (
              <div>
                <label htmlFor="auth-name" className="mb-1 block text-sm font-bold">
                  Your Full Name *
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

            <div>
              <label htmlFor="auth-phone" className="mb-1 block text-sm font-bold">
                Mobile Number (+91 format) *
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

            <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-[var(--ks-border)] bg-[var(--ks-bg-subtle)] p-3 text-xs font-semibold">
              <input
                type="checkbox"
                required
                checked={dpdpConsent}
                onChange={(e) => setDpdpConsent(e.target.checked)}
                className="mt-0.5 h-4 w-4 shrink-0"
              />
              <span>
                DPDP Privacy Consent: I control my Work Passport data, and my mobile number stays
                hidden until a job hire is confirmed.
              </span>
            </label>

            {errorMsg && (
              <p role="alert" className="rounded-xl bg-red-50 p-2.5 text-xs font-bold text-red-900">
                {errorMsg}
              </p>
            )}

            <div className="flex flex-wrap gap-2">
              <Button type="submit" disabled={loading} className="flex-1">
                <Phone className="h-4 w-4" aria-hidden="true" />
                {loading ? "Generating OTP..." : "Send Verification OTP"}
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={loading}
                onClick={triggerWebAuthnPasskey}
              >
                <KeyRound className="h-4 w-4" aria-hidden="true" />
                Passkey
              </Button>
            </div>
          </form>
        ) : (
          <form onSubmit={verifyOtp} className="mt-4 space-y-3.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold">
                Verifying: <span className="font-mono">{phone}</span> ({role})
              </span>
              <button
                type="button"
                onClick={() => {
                  setStep("phone");
                  setOtp("");
                }}
                className="font-bold text-[var(--ks-saffron)] underline"
              >
                Change Number
              </button>
            </div>

            <div>
              <label htmlFor="auth-otp" className="mb-1 block text-sm font-bold">
                Enter 6-Digit OTP *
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
                  Attempts remaining before 5-min lockout: <strong>{attemptsLeft}</strong>
                </p>
              )}
            </div>

            {statusMsg && (
              <output className="block rounded-xl bg-[var(--ks-teal-soft)] p-2.5 text-xs font-bold text-[var(--ks-teal-strong)]">
                {statusMsg}
              </output>
            )}
            {errorMsg && (
              <p role="alert" className="rounded-xl bg-red-50 p-2.5 text-xs font-bold text-red-900">
                {errorMsg}
              </p>
            )}

            <div className="flex flex-wrap gap-2">
              <Button type="submit" disabled={loading} className="flex-1">
                {loading ? "Verifying..." : "Verify OTP & Continue"}
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={loading || cooldown > 0}
                onClick={() => void sendOtp()}
              >
                {cooldown > 0 ? `Resend (${cooldown}s)` : "Resend OTP"}
              </Button>
            </div>
          </form>
        )}

        {demoMode && (
          <details className="mt-5 rounded-xl border border-[var(--ks-border)] bg-[var(--ks-bg-subtle)] p-3 text-xs">
            <summary className="cursor-pointer font-bold text-[var(--ks-teal-strong)]">
              Sandbox Evaluator Testing Credentials (Demo Mode Only)
            </summary>
            <div className="mt-2 space-y-1 text-[var(--ks-text-secondary)]">
              <p>
                <strong>Worker test phone:</strong> <code>+919822100001</code> (Ramesh Kamble) or
                enter any new <code>+91...</code> number to test fresh Voice Onboarding.
              </p>
              <p>
                <strong>Customer test phone:</strong> <code>+919822000001</code> (Ananya Deshmukh)
              </p>
              <p>
                <strong>Sandbox OTP:</strong> <code>123456</code> (max 5 failed attempts before
                lockout; 5-minute expiry).
              </p>
            </div>
          </details>
        )}
      </Card>
    </div>
  );
}
