"use client";

import { useEffect, useState } from "react";
import { useLocale } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { detectBrowserCapabilities } from "@/lib/web/capabilities";
import { secureFetch } from "@/lib/web/secure-fetch";
import type { DemoSession, LocaleCode } from "@/lib/types";

export interface DemoInboxPreview {
  to: string;
  from: string;
  subject: string;
  code: string;
  text: string;
  sentAt: string;
  providerNote: string;
}

function toBase64Url(buf: ArrayBuffer | Uint8Array): string {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  let bin = "";
  for (let i = 0; i < bytes.byteLength; i += 1) bin += String.fromCharCode(bytes[i]!);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function useAuthFlow({
  currentSession,
  initialRole,
  nextPath,
}: {
  currentSession: DemoSession | null;
  initialRole: "worker" | "customer";
  nextPath?: string;
}) {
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
      if (!res.ok) throw new Error(json.error || "Failed to send OTP");

      setStep("otp");
      setCooldown(json.cooldownSeconds ?? 30);
      setAttemptsLeft(5);
      setStatusMsg(json.message || "OTP dispatched. Enter the 6-digit code below.");
      if (json.demoInboxPreview) setInboxPreview(json.demoInboxPreview);
      return json;
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not send OTP");
      return null;
    } finally {
      setLoading(false);
    }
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
        if (typeof json.attemptsRemaining === "number") setAttemptsLeft(json.attemptsRemaining);
        throw new Error(json.error || "Invalid OTP");
      }
      navigateAfterLogin(activeRole, json.isNewWorker);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Verification failed");
    } finally {
      setLoading(false);
    }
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
        publicKey: { challenge: challengeBytes, userVerification: "preferred", timeout: 20000 },
      })) as PublicKeyCredential | null;

      if (!cred) {
        throw new Error("No Passkey selected. Sign in via OTP once to register a Passkey.");
      }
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

  const signOut = async () => {
    await secureFetch("/api/auth/otp", { method: "DELETE" });
    router.refresh();
  };

  return {
    authTab,
    setAuthTab,
    channel,
    setChannel,
    role,
    setRole,
    displayName,
    setDisplayName,
    email,
    setEmail,
    phone,
    setPhone,
    otp,
    setOtp,
    step,
    setStep,
    cooldown,
    attemptsLeft,
    dpdpConsent,
    setDpdpConsent,
    statusMsg,
    errorMsg,
    setErrorMsg,
    inboxPreview,
    setInboxPreview,
    loading,
    dispatchOtp,
    submitVerify,
    runJudgeQuickDemo,
    prefillLiveEmailDemo,
    resetDemoData,
    registerDevicePasskey,
    triggerWebAuthnPasskey,
    signOut,
    openHub: (targetRole: "worker" | "customer") =>
      router.push(targetRole === "worker" ? "/dashboard/worker" : "/dashboard/customer"),
  };
}
