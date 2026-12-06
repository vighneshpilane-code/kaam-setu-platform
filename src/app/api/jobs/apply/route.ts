import { NextResponse } from "next/server";
import { z } from "zod";
import { getActiveSession } from "@/lib/auth/session";
import { demoStore } from "@/lib/demo/store";
import { assertSameOrigin, sanitizePlainText } from "@/lib/security/sanitize";

const applySchema = z.object({
  jobId: z.string().min(4),
  workerId: z.string().optional(),
  workerNote: z.string().trim().max(400).optional(),
  proposedRateInr: z.coerce.number().int().min(200).max(20000).optional(),
});

export async function POST(request: Request) {
  if (!assertSameOrigin(request)) {
    return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  }
  try {
    const body = applySchema.parse(await request.json());
    const session = await getActiveSession();
    const resolvedWorkerId =
      body.workerId || session?.workerId || demoStore.getWorkers()[0]!.id;

    const app = demoStore.applyToJob({
      jobId: body.jobId,
      workerId: resolvedWorkerId,
      workerNote: body.workerNote ? sanitizePlainText(body.workerNote, 400) : undefined,
      proposedRateInr: body.proposedRateInr,
    });

    if (!app) {
      return NextResponse.json({ error: "Job or worker not found" }, { status: 404 });
    }
    return NextResponse.json({ ok: true, application: app });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Application failed" },
      { status: 400 }
    );
  }
}
