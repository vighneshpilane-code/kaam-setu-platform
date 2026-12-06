import { getDb, nextDemoId, recomputeWorkerTrust } from "@/lib/demo/db";
import { resolveCoordinates, resolveStateCode } from "@/lib/geo/distance";
import { calculateTrustScore } from "@/lib/trust/score";
import type { DemoSession, PortfolioItem, WorkerProfile } from "@/lib/types";

export const workersRepo = {
  getWorkers(): WorkerProfile[] {
    return getDb().workers;
  },

  getWorkerByIdOrCode(idOrCode: string): WorkerProfile | undefined {
    const normalized = idOrCode.trim().toLowerCase();
    return getDb().workers.find(
      (w) => w.id.toLowerCase() === normalized || w.workerCode.toLowerCase() === normalized
    );
  },

  canViewPhone(worker: WorkerProfile, session: DemoSession | null): boolean {
    if (worker.publicContactOptIn) return true;
    if (!session) return false;
    if (session.userId === worker.profileId) return true;
    const db = getDb();
    return db.applications.some((app) => {
      if (app.workerId !== worker.id) return false;
      if (!["hired", "in_progress", "completed"].includes(app.status)) return false;
      const job = db.jobs.find((j) => j.id === app.jobId);
      return job?.customerId === session.userId;
    });
  },

  createOrUpdateWorker(input: {
    profileId: string;
    displayName: string;
    primaryTrade: WorkerProfile["primaryTrade"];
    skills: string[];
    yearsExperience: number;
    city: string;
    area: string;
    availability: WorkerProfile["availability"];
    preferredWorkType: WorkerProfile["preferredWorkType"];
    dailyRateInr: number;
    languages: WorkerProfile["languages"];
    bio: string;
    voiceCreated: boolean;
    onboardingSeconds?: number;
    phoneE164?: string;
    email?: string;
  }): WorkerProfile {
    const db = getDb();
    const existing = db.workers.find((w) => w.profileId === input.profileId);
    const coords = resolveCoordinates(input.city, input.area);
    const stateCode = resolveStateCode(input.city);
    const cityPrefix = input.city.slice(0, 3).toUpperCase().padEnd(3, "X");

    if (existing) {
      Object.assign(existing, {
        displayName: input.displayName,
        primaryTrade: input.primaryTrade,
        skills: input.skills,
        yearsExperience: input.yearsExperience,
        city: input.city,
        stateCode,
        area: input.area,
        lat: coords.lat,
        lng: coords.lng,
        availability: input.availability,
        preferredWorkType: input.preferredWorkType,
        dailyRateInr: input.dailyRateInr,
        languages: input.languages,
        bio: input.bio,
        voiceCreated: input.voiceCreated || existing.voiceCreated,
        onboardingSeconds: input.onboardingSeconds ?? existing.onboardingSeconds,
        phoneE164: input.phoneE164 || existing.phoneE164,
        email: input.email ?? existing.email,
      });
      return recomputeWorkerTrust(existing);
    }

    const seq = String(101 + db.workers.length).padStart(6, "0");
    const newWorker: WorkerProfile = {
      id: `30000000-0000-4000-8000-${String(db.workers.length + 1).padStart(12, "0")}`,
      profileId: input.profileId,
      workerCode: `KS-${stateCode}-${cityPrefix}-${seq}`,
      displayName: input.displayName,
      primaryTrade: input.primaryTrade,
      skills: input.skills,
      yearsExperience: input.yearsExperience,
      city: input.city,
      stateCode,
      area: input.area,
      lat: coords.lat,
      lng: coords.lng,
      availability: input.availability,
      preferredWorkType: input.preferredWorkType,
      dailyRateInr: input.dailyRateInr,
      languages: input.languages,
      bio: input.bio,
      photoUrl: null,
      voiceCreated: input.voiceCreated,
      onboardingSeconds: input.onboardingSeconds ?? null,
      kycVerified: false,
      phoneE164: input.phoneE164 || "+919822199999",
      email: input.email,
      publicContactOptIn: false,
      responseRate: 100,
      avgRating: 0,
      totalReviews: 0,
      completedJobsCount: 0,
      trustScore: 0,
      trustBreakdown: calculateTrustScore({
        kycVerified: false,
        phoneVerified: true,
        portfolio: [],
        completedJobsCount: 0,
        reviews: [],
        displayName: input.displayName,
        primaryTrade: input.primaryTrade,
        skillsCount: input.skills.length,
        bio: input.bio,
        hasPhoto: false,
        area: input.area,
        dailyRateInr: input.dailyRateInr,
        responseRate: 100,
      }),
      credentialJws: null,
      credentialIssuedAt: null,
      portfolio: [],
      reviews: [],
      createdAt: new Date().toISOString(),
    };

    recomputeWorkerTrust(newWorker);
    db.workers.unshift(newWorker);
    return newWorker;
  },

  verifySimulatedEkyc(workerId: string, last4: string): WorkerProfile | null {
    const db = getDb();
    const worker = workersRepo.getWorkerByIdOrCode(workerId);
    if (!worker) return null;
    worker.kycVerified = true;
    worker.ekycLast4 = last4.slice(-4);
    recomputeWorkerTrust(worker);
    db.notifications.unshift({
      id: nextDemoId("notif"),
      userId: worker.profileId,
      eventType: "ekyc.verified",
      title: "Simulated eKYC Verified (+15 Trust pts)",
      body: `Demo Aadhaar/DigiLocker check completed (•••• ${worker.ekycLast4}). Trust Score is now ${worker.trustScore}/100.`,
      read: false,
      createdAt: new Date().toISOString(),
      link: `/workers/${worker.workerCode}`,
    });
    return worker;
  },

  addPortfolioItem(
    workerId: string,
    item: Omit<PortfolioItem, "id" | "workerId" | "sortOrder" | "createdAt" | "isDuplicate">
  ): { item: PortfolioItem; worker: WorkerProfile } | null {
    const db = getDb();
    const worker = workersRepo.getWorkerByIdOrCode(workerId);
    if (!worker) return null;

    const allItems = db.workers.flatMap((w) => w.portfolio);
    const isDuplicate = allItems.some(
      (existing) =>
        existing.sha256Hash === item.sha256Hash || existing.perceptualHash === item.perceptualHash
    );

    const newItem: PortfolioItem = {
      ...item,
      id: nextDemoId("port"),
      workerId: worker.id,
      isDuplicate,
      sortOrder: worker.portfolio.length,
      createdAt: new Date().toISOString(),
    };

    worker.portfolio.push(newItem);
    recomputeWorkerTrust(worker);
    return { item: newItem, worker };
  },

  reorderPortfolio(workerId: string, orderedIds: string[]): WorkerProfile | null {
    const worker = workersRepo.getWorkerByIdOrCode(workerId);
    if (!worker) return null;
    const map = new Map(worker.portfolio.map((p) => [p.id, p]));
    const reordered: PortfolioItem[] = [];
    orderedIds.forEach((id, idx) => {
      const found = map.get(id);
      if (found) {
        found.sortOrder = idx;
        reordered.push(found);
        map.delete(id);
      }
    });
    for (const leftover of map.values()) {
      leftover.sortOrder = reordered.length;
      reordered.push(leftover);
    }
    worker.portfolio = reordered;
    return worker;
  },
};
