import { NextResponse } from "next/server";
import { z } from "zod";
import { demoStore } from "@/lib/demo/store";
import { assertSameOrigin } from "@/lib/security/sanitize";

const ekycSchema = z.object({
  workerId: z.string().min(4),
  last4Digits: z.string().regex(/^\d{4}$/, "Enter last 4 simulated digits"),
});

export async function POST(request: Request) {
  if (!assertSameOrigin(request)) {
    return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  }
  try {
    const body = ekycSchema.parse(await request.json());
    const worker = demoStore.verifySimulatedEkyc(body.workerId, body.last4Digits);
    if (!worker) {
      return NextResponse.json({ error: "Worker not found" }, { status: 404 });
    }
    return NextResponse.json({
      ok: true,
      simulatedNotice: "Simulated DigiLocker/Aadhaar eKYC completed for demo verification.",
      worker,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "eKYC validation failed" },
      { status: 400 }
    );
  }
}
