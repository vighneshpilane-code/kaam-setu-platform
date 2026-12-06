"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, Lock, ShieldAlert, ShieldCheck } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Badge, Card } from "@/components/ui/Primitives";
import { PUBLIC_CREDENTIAL_JWK } from "@/lib/credential/public-key";
import { cacheWorkerPassport } from "@/lib/web/idb-queue";
import type { WorkerProfile } from "@/lib/types";

function base64UrlToBytes(b64u: string): Uint8Array {
  const b64 = b64u
    .replace(/-/g, "+")
    .replace(/_/g, "/")
    .padEnd(Math.ceil(b64u.length / 4) * 4, "=");
  const str = atob(b64);
  const out = new Uint8Array(str.length);
  for (let i = 0; i < str.length; i += 1) out[i] = str.charCodeAt(i);
  return out;
}

export function VerifyPassportClient({
  worker,
  token,
  serverValid,
  staleCredential = false,
  serverError,
  isAuthenticated = false,
}: {
  worker: WorkerProfile;
  token?: string;
  serverValid: boolean;
  staleCredential?: boolean;
  serverError?: string;
  isAuthenticated?: boolean;
}) {
  const [browserCryptoStatus, setBrowserCryptoStatus] = useState<
    "verifying" | "verified_browser" | "unsupported_fallback" | "tampered"
  >(token ? "verifying" : "unsupported_fallback");

  useEffect(() => {
    if (isAuthenticated) {
      void cacheWorkerPassport(worker.workerCode, worker);
    }
  }, [worker, isAuthenticated]);

  useEffect(() => {
    if (!token) return;
    let active = true;

    void (async () => {
      try {
        const parts = token.split(".");
        if (parts.length !== 3) {
          if (active) setBrowserCryptoStatus("tampered");
          return;
        }
        const key = await crypto.subtle.importKey(
          "jwk",
          PUBLIC_CREDENTIAL_JWK as JsonWebKey,
          { name: "Ed25519" },
          false,
          ["verify"]
        );
        const signingInput = new TextEncoder().encode(`${parts[0]}.${parts[1]}`);
        const signature = base64UrlToBytes(parts[2]!);
        const ok = await crypto.subtle.verify(
          "Ed25519",
          key,
          signature.buffer as ArrayBuffer,
          signingInput
        );
        if (active) setBrowserCryptoStatus(ok ? "verified_browser" : "tampered");
      } catch {
        if (active) setBrowserCryptoStatus(serverValid ? "unsupported_fallback" : "tampered");
      }
    })();

    return () => {
      active = false;
    };
  }, [token, serverValid]);

  const validOverall = token ? serverValid && browserCryptoStatus !== "tampered" : true;

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <Card
        className={`border-2 ${
          validOverall
            ? "border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/40"
            : "border-red-500 bg-red-50/70 dark:bg-red-950/40"
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            {validOverall ? (
              <CheckCircle2 className="h-7 w-7 text-emerald-700" aria-hidden="true" />
            ) : (
              <ShieldAlert className="h-7 w-7 text-red-700" aria-hidden="true" />
            )}
            <div>
              <h1 className="text-xl font-extrabold">
                {token
                  ? validOverall
                    ? staleCredential
                      ? "Signature Authentic — Live Trust Score Updated Since Print"
                      : "Ed25519 QR Signature Authentic"
                    : "Signature Tampered or Expired"
                  : "KAAM-SETU Worker Lite Verification"}
              </h1>
              <p className="text-xs text-[var(--ks-text-secondary)]">
                {token
                  ? browserCryptoStatus === "verified_browser"
                    ? "Verified offline in-browser via Web Crypto Ed25519 + server jose JWS."
                    : serverValid
                      ? "Verified via server jose Ed25519 public key."
                      : serverError || "Invalid signature."
                  : "Instant zero-install passport check via Worker ID."}
              </p>
            </div>
          </div>
          <Badge tone="teal">{worker.workerCode}</Badge>
        </div>
      </Card>

      <Card className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-2xl font-extrabold">{worker.displayName}</h2>
            <p className="text-sm font-semibold capitalize text-[var(--ks-text-secondary)]">
              {worker.primaryTrade} · {worker.city} · {worker.yearsExperience} yrs
            </p>
          </div>
          <div className="text-right">
            <span className="block text-xs text-[var(--ks-text-secondary)]">Trust Score</span>
            <strong className="text-2xl font-extrabold text-[var(--ks-teal)]">
              {worker.trustScore}/100
            </strong>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Badge tone={worker.kycVerified ? "success" : "neutral"}>
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            {worker.kycVerified ? "eKYC Verified (Simulated)" : "Phone Verified"}
          </Badge>
          <Badge tone="saffron">{worker.completedJobsCount} Confirmed Jobs</Badge>
          <Badge tone="teal">{worker.avgRating.toFixed(1)} ★ Rating</Badge>
        </div>

        {isAuthenticated ? (
          <>
            <ks-trust-meter
              score={String(worker.trustScore)}
              label="Verified Trust Breakdown"
              breakdown={JSON.stringify(worker.trustBreakdown.components)}
            />

            <div className="flex flex-wrap gap-2 pt-2">
              <Link
                href={`/workers/${worker.workerCode}`}
                className="ks-touch-target inline-flex items-center rounded-xl bg-[var(--ks-saffron)] px-5 text-sm font-bold text-white"
              >
                View Full Work Portfolio
              </Link>
              <Link
                href="/jobs"
                className="ks-touch-target inline-flex items-center rounded-xl border border-[var(--ks-border)] px-5 text-sm font-bold"
              >
                Hire / Post Job
              </Link>
            </div>
          </>
        ) : (
          <div className="space-y-3 rounded-xl border border-[var(--ks-border)] bg-[var(--ks-bg-subtle)] p-4">
            <p className="flex items-center gap-2 text-sm font-bold">
              <Lock className="h-4 w-4 text-[var(--ks-saffron)]" aria-hidden="true" />
              Full worker name, locality, portfolio photos, rates & reviews are protected until
              sign-in.
            </p>
            <Link
              href={`/auth?next=/workers/${worker.workerCode}`}
              className="ks-touch-target inline-flex items-center rounded-xl bg-[var(--ks-saffron)] px-5 text-sm font-bold text-white"
            >
              Sign In with Mobile OTP to View Full Passport
            </Link>
          </div>
        )}
      </Card>
    </div>
  );
}
