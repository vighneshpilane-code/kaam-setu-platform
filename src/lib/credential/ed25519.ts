import crypto from "node:crypto";
import { importJWK, jwtVerify, SignJWT, type JWK } from "jose";
import { isDemoMode } from "@/lib/env";
import { PUBLIC_CREDENTIAL_JWK } from "@/lib/credential/public-key";
import type { WorkerProfile } from "@/lib/types";

export { PUBLIC_CREDENTIAL_JWK };

const FALLBACK_PRIVATE_JWK: JWK = {
  kty: "OKP",
  crv: "Ed25519",
  x: "LmZKYOf26C5UzPeYXaxMS0DniNJ_uW4UqvpBxyMH4mM",
  d: "jWYAWbyOLCSeYN7TDxlECKT7kgsBNiKud1YbpJBsckU",
  alg: "EdDSA",
  kid: "kaamsetu-ed25519-2026",
};

function getPrivateJwk(): JWK {
  const raw = process.env.CREDENTIAL_SIGNING_PRIVATE_JWK;
  if (raw && raw.trim().startsWith("{")) {
    try {
      return JSON.parse(raw) as JWK;
    } catch {
      // fall through
    }
  }
  if (process.env.NODE_ENV === "production" && !isDemoMode()) {
    throw new Error("CREDENTIAL_SIGNING_PRIVATE_JWK must be configured in live production mode.");
  }
  return FALLBACK_PRIVATE_JWK;
}

/**
 * Computes a deterministic SHA-256 snapshot digest of immutable worker trust/KYC
 * fields so QR verifiers detect stale or superseded printed cards.
 */
export function computePassportSnapshotHash(
  worker: Pick<WorkerProfile, "workerCode" | "kycVerified" | "completedJobsCount" | "trustScore">
): string {
  const canonical = `${worker.workerCode}|${worker.kycVerified}|${worker.completedJobsCount}|${worker.trustScore}`;
  return crypto.createHash("sha256").update(canonical).digest("hex").slice(0, 24);
}

export interface CredentialClaims {
  jti?: string;
  sub: string;
  workerCode: string;
  displayName: string;
  primaryTrade: string;
  city: string;
  area: string;
  trustScore: number;
  kycVerified: boolean;
  completedJobsCount: number;
  avgRating: number;
  passportHash?: string;
  iss: string;
  iat?: number;
  nbf?: number;
  exp?: number;
}

export async function signWorkerCredential(worker: WorkerProfile): Promise<string> {
  const privateKey = await importJWK(getPrivateJwk(), "EdDSA");
  const passportHash = computePassportSnapshotHash(worker);
  const nowSec = Math.floor(Date.now() / 1000);

  return new SignJWT({
    workerCode: worker.workerCode,
    displayName: worker.displayName,
    primaryTrade: worker.primaryTrade,
    city: worker.city,
    area: worker.area,
    trustScore: worker.trustScore,
    kycVerified: worker.kycVerified,
    completedJobsCount: worker.completedJobsCount,
    avgRating: worker.avgRating,
    passportHash,
  })
    .setProtectedHeader({ alg: "EdDSA", kid: PUBLIC_CREDENTIAL_JWK.kid })
    .setJti(`cred-${crypto.randomUUID()}`)
    .setSubject(worker.id)
    .setIssuer("urn:kaamsetu:passport")
    .setIssuedAt(nowSec)
    .setNotBefore(nowSec - 10)
    .setExpirationTime("180d")
    .sign(privateKey);
}

export async function verifyWorkerCredential(
  token: string,
  liveWorker?: Pick<
    WorkerProfile,
    "workerCode" | "kycVerified" | "completedJobsCount" | "trustScore"
  >
): Promise<{
  valid: boolean;
  stale?: boolean;
  claims?: CredentialClaims;
  error?: string;
}> {
  try {
    const publicKey = await importJWK(PUBLIC_CREDENTIAL_JWK, "EdDSA");
    const { payload } = await jwtVerify(token, publicKey, {
      issuer: "urn:kaamsetu:passport",
      algorithms: ["EdDSA"],
    });
    const claims = payload as unknown as CredentialClaims;
    const stale = Boolean(
      liveWorker &&
      claims.passportHash &&
      claims.passportHash !== computePassportSnapshotHash(liveWorker)
    );
    return {
      valid: true,
      stale,
      claims,
    };
  } catch (err) {
    return {
      valid: false,
      error: err instanceof Error ? err.message : "Invalid Ed25519 signature",
    };
  }
}
