import { importJWK, jwtVerify, SignJWT, type JWK } from "jose";
import type { WorkerProfile } from "@/lib/types";

const FALLBACK_PRIVATE_JWK: JWK = {
  kty: "OKP",
  crv: "Ed25519",
  x: "LmZKYOf26C5UzPeYXaxMS0DniNJ_uW4UqvpBxyMH4mM",
  d: "jWYAWbyOLCSeYN7TDxlECKT7kgsBNiKud1YbpJBsckU",
  alg: "EdDSA",
  kid: "kaamsetu-ed25519-2026",
};

export const PUBLIC_CREDENTIAL_JWK: JWK = (() => {
  const raw = process.env.NEXT_PUBLIC_CREDENTIAL_PUBLIC_JWK;
  if (raw && raw.trim().startsWith("{")) {
    try {
      return JSON.parse(raw) as JWK;
    } catch {
      // use fallback public key
    }
  }
  return {
    kty: "OKP",
    crv: "Ed25519",
    x: "LmZKYOf26C5UzPeYXaxMS0DniNJ_uW4UqvpBxyMH4mM",
    alg: "EdDSA",
    kid: "kaamsetu-ed25519-2026",
  };
})();

function getPrivateJwk(): JWK {
  const raw = process.env.CREDENTIAL_SIGNING_PRIVATE_JWK;
  if (raw && raw.trim().startsWith("{")) {
    try {
      return JSON.parse(raw) as JWK;
    } catch {
      // fallback
    }
  }
  return FALLBACK_PRIVATE_JWK;
}

export interface CredentialClaims {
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
  iss: string;
  iat?: number;
  exp?: number;
}

export async function signWorkerCredential(worker: WorkerProfile): Promise<string> {
  const privateKey = await importJWK(getPrivateJwk(), "EdDSA");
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
  })
    .setProtectedHeader({ alg: "EdDSA", kid: PUBLIC_CREDENTIAL_JWK.kid })
    .setSubject(worker.id)
    .setIssuer("urn:kaamsetu:passport")
    .setIssuedAt()
    .setExpirationTime("180d")
    .sign(privateKey);
}

export async function verifyWorkerCredential(token: string): Promise<{
  valid: boolean;
  claims?: CredentialClaims;
  error?: string;
}> {
  try {
    const publicKey = await importJWK(PUBLIC_CREDENTIAL_JWK, "EdDSA");
    const { payload } = await jwtVerify(token, publicKey, {
      issuer: "urn:kaamsetu:passport",
      algorithms: ["EdDSA"],
    });
    return {
      valid: true,
      claims: payload as unknown as CredentialClaims,
    };
  } catch (err) {
    return {
      valid: false,
      error: err instanceof Error ? err.message : "Invalid Ed25519 signature",
    };
  }
}
