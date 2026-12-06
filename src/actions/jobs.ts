"use server";

import { revalidatePath } from "next/cache";
import { requireSession } from "@/lib/auth/session";
import { demoStore } from "@/lib/demo/store";
import { recordSecurityEvent } from "@/lib/security/audit";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { sanitizePlainText } from "@/lib/security/sanitize";
import { syncJobToSupabase } from "@/lib/supabase/sync";
import { jobCreateSchema } from "@/lib/types";

export async function createJobAction(rawInput: unknown) {
  const auth = await requireSession("customer");
  if ("error" in auth) {
    throw new Error(auth.error);
  }
  const rl = checkRateLimit(`action:job:${auth.session.userId}`, 20, 60_000);
  if (!rl.allowed) {
    throw new Error("Too many job submissions. Please wait briefly.");
  }
  const parsed = jobCreateSchema.parse(rawInput);

  const job = demoStore.createJob({
    customerId: auth.session.userId,
    customerName: auth.session.displayName,
    title: sanitizePlainText(parsed.title, 120),
    description: sanitizePlainText(parsed.description, 1200),
    trade: parsed.trade,
    requiredSkills: parsed.requiredSkills.map((s) => sanitizePlainText(s, 50)),
    city: sanitizePlainText(parsed.city, 60),
    area: sanitizePlainText(parsed.area, 80),
    budgetMinInr: parsed.budgetMinInr,
    budgetMaxInr: Math.max(parsed.budgetMinInr, parsed.budgetMaxInr),
    durationDays: parsed.durationDays,
  });

  await syncJobToSupabase(job);

  await recordSecurityEvent({
    actorId: auth.session.userId,
    actorRole: auth.session.role,
    eventType: "job.action_created",
    targetType: "job",
    targetId: job.id,
    outcome: "allowed",
  });

  revalidatePath("/jobs");
  revalidatePath("/dashboard/customer");
  return { ok: true, job };
}
