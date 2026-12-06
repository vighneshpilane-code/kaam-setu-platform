"use server";

import { revalidatePath } from "next/cache";
import { getActiveSession, setActiveSessionCookie } from "@/lib/auth/session";
import { demoStore } from "@/lib/demo/store";
import { sanitizePlainText } from "@/lib/security/sanitize";
import { workerOnboardingSchema } from "@/lib/types";

export async function saveWorkerProfileAction(rawInput: unknown) {
  const parsed = workerOnboardingSchema.parse(rawInput);
  const session = await getActiveSession();
  const profileId =
    session?.role === "worker"
      ? session.userId
      : `20000000-0000-4000-8000-${String(Date.now()).slice(-12).padStart(12, "0")}`;

  const worker = demoStore.createOrUpdateWorker({
    profileId,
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
    phoneE164: parsed.phoneE164 ?? session?.phoneE164 ?? "+919822900099",
  });

  await setActiveSessionCookie({
    userId: worker.profileId,
    role: "worker",
    displayName: worker.displayName,
    phoneE164: worker.phoneE164 || "+919822900099",
    workerId: worker.id,
    workerCode: worker.workerCode,
    locale: worker.languages[0] ?? "hi",
    dpdpConsentAt: new Date().toISOString(),
    authMethod: session?.authMethod ?? "demo",
  });

  revalidatePath("/workers");
  revalidatePath(`/workers/${worker.workerCode}`);
  revalidatePath("/dashboard/worker");
  revalidatePath("/impact");
  return { ok: true, worker };
}
