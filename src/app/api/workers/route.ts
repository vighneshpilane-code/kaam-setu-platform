import { NextResponse } from "next/server";
import { requireSession, setActiveSessionCookie } from "@/lib/auth/session";
import { demoStore } from "@/lib/demo/store";
import { haversineDistanceKm, resolveCoordinates } from "@/lib/geo/distance";
import { getClientIpFromRequest, recordSecurityEvent } from "@/lib/security/audit";
import { verifyCsrfRequest } from "@/lib/security/csrf";
import { sanitizePlainText, sanitizeWorkerForViewer } from "@/lib/security/sanitize";
import { syncWorkerToSupabase } from "@/lib/supabase/sync";
import { workerMatchesSkills, type SkillMatchMode } from "@/lib/workers/skills-filter";
import { workerOnboardingSchema } from "@/lib/types";

export async function GET(request: Request) {
  const auth = await requireSession();
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  const session = auth.session;

  const { searchParams } = new URL(request.url);
  const trade = searchParams.get("trade");
  const skillsParam = searchParams.get("skills");
  const selectedSkills = skillsParam
    ? skillsParam
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
    : [];
  const skillMode: SkillMatchMode =
    searchParams.get("skillMode") === "any" ? "any" : "all";
  const city = searchParams.get("city");
  const availability = searchParams.get("availability");
  const minTrust = Number(searchParams.get("minTrust") || 0);
  const minExp = Number(searchParams.get("minExp") || 0);
  const minRating = Number(searchParams.get("minRating") || 0);
  const latParam = searchParams.get("lat");
  const lngParam = searchParams.get("lng");
  const maxKm = Number(searchParams.get("maxKm") || 500);

  const refPoint =
    latParam && lngParam
      ? { lat: Number(latParam), lng: Number(lngParam) }
      : city && city !== "all"
        ? resolveCoordinates(city)
        : null;

  const list = demoStore
    .getWorkers()
    .map((w) => {
      const distanceKm = refPoint
        ? haversineDistanceKm(refPoint, { lat: w.lat, lng: w.lng })
        : null;
      const canPhone = demoStore.canViewPhone(w, session);
      return {
        ...sanitizeWorkerForViewer(w, session, canPhone),
        phoneUnlocked: canPhone,
        distanceKm,
      };
    })
    .filter((w) => {
      if (trade && trade !== "all" && w.primaryTrade !== trade) return false;
      if (!workerMatchesSkills(w.skills, selectedSkills, skillMode)) return false;
      if (city && city !== "all" && w.city.toLowerCase() !== city.toLowerCase()) return false;
      if (availability && availability !== "all" && w.availability !== availability) return false;
      if (w.trustScore < minTrust) return false;
      if (w.yearsExperience < minExp) return false;
      if (w.avgRating < minRating) return false;
      if (w.distanceKm !== null && w.distanceKm > maxKm) return false;
      return true;
    });

  return NextResponse.json({ workers: list });
}

export async function POST(request: Request) {
  const csrf = verifyCsrfRequest(request);
  if (!csrf.ok) {
    return NextResponse.json({ error: csrf.reason || "Invalid CSRF token" }, { status: 403 });
  }

  const auth = await requireSession("worker");
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const ip = getClientIpFromRequest(request);
  const ua = request.headers.get("user-agent");

  try {
    const raw = await request.json();
    const parsed = workerOnboardingSchema.parse(raw);

    const resolvedPhone = auth.session.phoneE164 || parsed.phoneE164 || "+919822199999";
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
      phoneE164: resolvedPhone,
      email: auth.session.email,
    });

    await syncWorkerToSupabase(worker);

    await setActiveSessionCookie({
      ...auth.session,
      displayName: worker.displayName,
      phoneE164: worker.phoneE164 ?? resolvedPhone,
      workerId: worker.id,
      workerCode: worker.workerCode,
      locale: worker.languages[0] ?? auth.session.locale,
    });

    await recordSecurityEvent({
      actorId: auth.session.userId,
      actorRole: auth.session.role,
      eventType: "worker.passport_saved",
      targetType: "worker",
      targetId: worker.workerCode,
      ip,
      userAgent: ua,
      outcome: "allowed",
    });

    return NextResponse.json({ ok: true, worker });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Invalid worker profile" },
      { status: 400 }
    );
  }
}
