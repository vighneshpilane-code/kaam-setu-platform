import { NextResponse } from "next/server";
import { getActiveSession } from "@/lib/auth/session";
import { demoStore } from "@/lib/demo/store";

export async function GET() {
  const session = await getActiveSession();
  const full = demoStore.getImpactMetrics();

  if (!session) {
    // Public requests receive aggregate totals only — no detailed city/cohort breakdown
    return NextResponse.json({
      authenticated: false,
      workersOnboardedTotal: full.workersOnboardedTotal,
      jobsCompletedTotal: full.jobsCompletedTotal,
      avgEarningsUpliftPercent: full.avgEarningsUpliftPercent,
      voiceCreatedPercent: full.voiceCreatedPercent,
      avgOnboardingSeconds: full.avgOnboardingSeconds,
    });
  }

  return NextResponse.json({ authenticated: true, ...full });
}
