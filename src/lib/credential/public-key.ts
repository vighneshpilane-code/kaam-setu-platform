import type { JWK } from "jose";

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
