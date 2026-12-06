"use server";

import { revalidatePath } from "next/cache";
import { requireSession } from "@/lib/auth/session";
import { demoStore } from "@/lib/demo/store";
import { recordSecurityEvent } from "@/lib/security/audit";
import { sanitizePlainText } from "@/lib/security/sanitize";
import { jobCreateSchema } from "@/lib/types";

export async function createJobAction(rawInput: unknown) {
  const auth = await requireSession("customer");
  if ("error" in auth) {
    throw new Error(auth.error);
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
