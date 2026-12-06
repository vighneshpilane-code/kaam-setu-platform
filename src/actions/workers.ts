"use server";

import { revalidatePath } from "next/cache";
import { requireSession, setActiveSessionCookie } from "@/lib/auth/session";
import { demoStore } from "@/lib/demo/store";
import { recordSecurityEvent } from "@/lib/security/audit";
import { sanitizePlainText } from "@/lib/security/sanitize";
import { workerOnboardingSchema } from "@/lib/types";

export async function saveWorkerProfileAction(rawInput: unknown) {
  const auth = await requireSession("worker");
  if ("error" in auth) {
    throw new Error(auth.error);
  }
  const parsed = workerOnboardingSchema.parse(rawInput);

  const worker = demoStore.createOrUpdateWorker({
    profileId: auth.session.userId,
    displayName: sanitizePlainText(parsed.displayName, 80),
    primaryTrade: parsed.primaryTrade,
    skills: parsed.skills.map((s) => sanitizePlainText(s, 50)),
    yearsExperience: parsed.yearsExperience,
    city: sanitizePlainText(parsed.city, 60),
    area: sanitizePlainText(parsed.area, 80),
    availability: parsed.availability,
    preferredWorkType: parsed.preferredWorkType,
    dailyRateInr: parsed.dailyRateInr,
    languages: parsed.languages,
    bio: sanitizePlainText(parsed.bio, 500),
    voiceCreated: parsed.voiceCreated,
    onboardingSeconds: parsed.onboardingSeconds,
    phoneE164: auth.session.phoneE164,
  });

  await setActiveSessionCookie({
    ...auth.session,
    displayName: worker.displayName,
    workerId: worker.id,
    workerCode: worker.workerCode,
    locale: worker.languages[0] ?? auth.session.locale,
  });

  await recordSecurityEvent({
    actorId: auth.session.userId,
    actorRole: auth.session.role,
    eventType: "worker.action_saved",
    targetType: "worker",
    targetId: worker.workerCode,
    outcome: "allowed",
  });

  revalidatePath("/workers");
  revalidatePath(`/workers/${worker.workerCode}`);
  revalidatePath("/dashboard/worker");
  revalidatePath("/impact");
  return { ok: true, worker };
}
