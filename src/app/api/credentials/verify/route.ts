import { NextResponse } from "next/server";
import { z } from "zod";
import { verifyWorkerCredential } from "@/lib/credential/ed25519";
import { demoStore } from "@/lib/demo/store";

const verifySchema = z.object({
  token: z.string().min(10),
  workerCode: z.string().optional(),
});

export async function POST(request: Request) {
  try {
    const body = verifySchema.parse(await request.json());
    const result = await verifyWorkerCredential(body.token);
    if (!result.valid || !result.claims) {
      return NextResponse.json({ valid: false, error: result.error }, { status: 400 });
    }
    const worker = demoStore.getWorkerByIdOrCode(
      body.workerCode || result.claims.workerCode
    );
    return NextResponse.json({
      valid: true,
      claims: result.claims,
      liveTrustScore: worker?.trustScore ?? result.claims.trustScore,
    });
  } catch (err) {
    return NextResponse.json(
      { valid: false, error: err instanceof Error ? err.message : "Verification error" },
      { status: 400 }
    );
  }
}
