"use client";

import React, { useState } from "react";
import { useLocale } from "next-intl";
import { KeyRound, Phone, ShieldCheck, UserCheck } from "lucide-react";
import { useRouter } from "@/i18n/navigation";
import { Badge, Button, Card } from "@/components/ui/Primitives";
import { detectBrowserCapabilities } from "@/lib/web/capabilities";
import type { DemoSession, LocaleCode } from "@/lib/types";

export function AuthClient({ currentSession }: { currentSession: DemoSession | null }) {
  const locale = useLocale() as LocaleCode;
  const router = useRouter();
  const [role, setRole] = useState<"worker" | "customer">("worker");
  const [phone, setPhone] = useState("+919822100001");
  const [otp, setOtp] = useState("123456");
  const [otpSent, setOtpSent] = useState(false);
  const [dpdpConsent, setDpdpConsent] = useState(true);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const sendOtp = async () => {
    setLoading(true);
    setStatusMsg(null);
    try {
      const res = await fetch("/api/auth/otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "send",
          phoneE164: phone,
          role,
          locale,
          dpdpConsent,
        }),
      });
      const json = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) throw new Error(json.error || "Failed to send OTP");
      setOtpSent(true);
      setStatusMsg(json.message || "Demo OTP ready: 123456");
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : "Error");
    } finally {
      setLoading(false);
    }
  };

  const verifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setStatusMsg(null);
    try {
      const res = await fetch("/api/auth/otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "verify",
          phoneE164: phone,
          otp,
          role,
          locale,
          dpdpConsent,
        }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) throw new Error(json.error || "Invalid OTP");
      router.push(role === "worker" ? "/dashboard/worker" : "/dashboard/customer");
      router.refresh();
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : "Verification failed");
    } finally {
      setLoading(false);
    }
  };

  const quickDemoLogin = async (presetRole: "worker" | "customer", presetPhone: string) => {
    setLoading(true);
    const res = await fetch("/api/auth/otp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "demo_quick",
        phoneE164: presetPhone,
        role: presetRole,
        locale,
        dpdpConsent: true,
      }),
    });
    setLoading(false);
    if (res.ok) {
      router.push(presetRole === "worker" ? "/dashboard/worker" : "/dashboard/customer");
      router.refresh();
    }
  };

  const triggerWebAuthnPasskey = async () => {
    const caps = detectBrowserCapabilities();
    let credentialId = `demo-passkey-${Date.now()}`;

    if (caps.webAuthn) {
      try {
        const challengeRes = await fetch("/api/auth/webauthn");
        const challengeJson = (await challengeRes.json()) as { challenge: string };
        const challengeBytes = Uint8Array.from(challengeJson.challenge, (c) => c.charCodeAt(0));
        const cred = await navigator.credentials.create({
          publicKey: {
            challenge: challengeBytes,
            rp: { name: "KAAM-SETU" },
            user: {
              id: new TextEncoder().encode(phone),
              name: phone,
              displayName: `KAAM-SETU ${role}`,
            },
            pubKeyCredParams: [{ alg: -7, type: "public-key" }],
            timeout: 15000,
          },
        });
        if (cred?.id) credentialId = cred.id;
      } catch {
        // Fallback to demo passkey simulation if browser blocks local origin WebAuthn
      }
    }

    const res = await fetch("/api/auth/webauthn", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "login",
        phoneE164: phone,
        role,
        credentialId,
      }),
    });
    if (res.ok) {
      router.push(role === "worker" ? "/dashboard/worker" : "/dashboard/customer");
      router.refresh();
    }
  };

  return (
    <div className="mx-auto max-w-xl space-y-6">
      {currentSession && (
        <Card className="border-2 border-[var(--ks-teal)] bg-[var(--ks-teal-soft)]/50">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <Badge tone="teal">Active Session ({currentSession.authMethod})</Badge>
              <p className="mt-1 font-extrabold">{currentSession.displayName}</p>
              <p className="text-xs text-[var(--ks-text-secondary)]">
                Role: {currentSession.role} · {currentSession.phoneE164}
              </p>
            </div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={async () => {
                await fetch("/api/auth/otp", { method: "DELETE" });
                router.refresh();
              }}
            >
              Sign Out
            </Button>
          </div>
        </Card>
      )}

      <Card>
        <h1 className="text-2xl font-extrabold">Phone OTP & Passkey Sign-In</h1>
        <p className="mt-1 text-sm text-[var(--ks-text-secondary)]">
          Demo Mode fixed OTP is <strong>123456</strong>. Or use 1-tap demo accounts below.
        </p>

        <div className="mt-4 grid grid-cols-2 gap-2">
          <Button
            type="button"
            variant={role === "worker" ? "primary" : "outline"}
            onClick={() => {
              setRole("worker");
              setPhone("+919822100001");
            }}
          >
            <UserCheck className="h-4 w-4" aria-hidden="true" />
            I am a Worker
          </Button>
          <Button
            type="button"
            variant={role === "customer" ? "secondary" : "outline"}
            onClick={() => {
              setRole("customer");
              setPhone("+919822000001");
            }}
          >
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            I am Hiring
          </Button>
        </div>

        <form onSubmit={verifyOtp} className="mt-4 space-y-3">
          <div>
            <label htmlFor="auth-phone" className="mb-1 block text-sm font-bold">
              Mobile Number (+91)
            </label>
            <div className="flex gap-2">
              <input
                id="auth-phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="ks-touch-target flex-1 rounded-xl border border-[var(--ks-border)] bg-[var(--ks-bg-card)] px-3"
              />
              <Button type="button" variant="outline" onClick={sendOtp} disabled={loading}>
                <Phone className="h-4 w-4" aria-hidden="true" />
                Send OTP
              </Button>
            </div>
          </div>

          <div>
            <label htmlFor="auth-otp" className="mb-1 block text-sm font-bold">
              6-Digit OTP {otpSent ? "(Demo: 123456)" : ""}
            </label>
            <input
              id="auth-otp"
              type="text"
              inputMode="numeric"
              pattern="\d{6}"
              required
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              className="ks-touch-target w-full rounded-xl border border-[var(--ks-border)] bg-[var(--ks-bg-card)] px-3 font-mono text-lg tracking-widest"
            />
          </div>

          <label className="flex items-center gap-2 text-xs font-semibold">
            <input
              type="checkbox"
              checked={dpdpConsent}
              onChange={(e) => setDpdpConsent(e.target.checked)}
              className="h-4 w-4"
            />
            DPDP Consent: Keep my phone masked until a hire is accepted.
          </label>

          {statusMsg && (
            <output className="block rounded-xl bg-[var(--ks-bg-subtle)] p-2.5 text-xs font-bold">
              {statusMsg}
            </output>
          )}

          <div className="flex flex-wrap gap-2">
            <Button type="submit" disabled={loading} className="flex-1">
              Verify OTP & Enter
            </Button>
            <Button type="button" variant="outline" onClick={triggerWebAuthnPasskey}>
              <KeyRound className="h-4 w-4" aria-hidden="true" />
              Passkey Login
            </Button>
          </div>
        </form>
      </Card>

      <Card>
        <h2 className="text-sm font-extrabold uppercase tracking-wide text-[var(--ks-text-secondary)]">
          1-Tap Demo Switch (For Judges)
        </h2>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => void quickDemoLogin("worker", "+919822100001")}
          >
            Demo Worker: Ramesh Kamble (Plumber)
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => void quickDemoLogin("customer", "+919822000001")}
          >
            Demo Customer: Ananya Deshmukh
          </Button>
        </div>
      </Card>
    </div>
  );
}
