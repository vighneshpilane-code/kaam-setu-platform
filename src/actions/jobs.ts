"use server";

import { revalidatePath } from "next/cache";
import { getActiveSession } from "@/lib/auth/session";
import { SEED_CUSTOMERS } from "@/lib/demo/seed-data";
import { demoStore } from "@/lib/demo/store";
import { sanitizePlainText } from "@/lib/security/sanitize";
import { jobCreateSchema } from "@/lib/types";

export async function createJobAction(rawInput: unknown) {
  const parsed = jobCreateSchema.parse(rawInput);
  const session = await getActiveSession();
  const customer =
    session?.role === "customer"
      ? { id: session.userId, name: session.displayName }
      : SEED_CUSTOMERS[0]!;

  const job = demoStore.createJob({
    customerId: customer.id,
    customerName: customer.name,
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

  revalidatePath("/jobs");
  revalidatePath("/dashboard/customer");
  return { ok: true, job };
}
