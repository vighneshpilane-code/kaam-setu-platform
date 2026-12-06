import { describe, expect, it } from "vitest";
import { signWorkerCredential, verifyWorkerCredential } from "@/lib/credential/ed25519";
import { buildSeedWorkers } from "@/lib/demo/seed-data";

describe("Ed25519 Worker Credential", () => {
  it("signs and verifies a valid EdDSA Work Passport JWT and rejects tampering", async () => {
    const worker = buildSeedWorkers()[0]!;
    const token = await signWorkerCredential(worker);
    expect(token.split(".")).toHaveLength(3);

    const verified = await verifyWorkerCredential(token);
    expect(verified.valid).toBe(true);
    expect(verified.claims?.workerCode).toBe(worker.workerCode);
    expect(verified.claims?.trustScore).toBe(worker.trustScore);

    // Tamper signature byte
    const parts = token.split(".");
    const tampered = `${parts[0]}.${parts[1]}.${parts[2]!.slice(0, -2)}AA`;
    const rejected = await verifyWorkerCredential(tampered);
    expect(rejected.valid).toBe(false);
  });
});
