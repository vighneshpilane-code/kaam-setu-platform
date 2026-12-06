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
    const preliminary = await verifyWorkerCredential(body.token);
    if (!preliminary.valid || !preliminary.claims) {
      return NextResponse.json({ valid: false, error: preliminary.error }, { status: 400 });
    }
    const worker = demoStore.getWorkerByIdOrCode(
      body.workerCode || preliminary.claims.workerCode
    );
    const checked = await verifyWorkerCredential(body.token, worker);
    return NextResponse.json({
      valid: checked.valid,
      stale: checked.stale ?? false,
      claims: checked.claims,
      liveTrustScore: worker?.trustScore ?? checked.claims?.trustScore,
    });
  } catch (err) {
    return NextResponse.json(
      { valid: false, error: err instanceof Error ? err.message : "Verification error" },
      { status: 400 }
    );
  }
}
