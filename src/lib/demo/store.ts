import { resolveCoordinates, resolveStateCode } from "@/lib/geo/distance";
import { evaluateFairWage } from "@/lib/geo/wages";
import { calculateTrustScore } from "@/lib/trust/score";
import {
  buildSeedWorkers,
  SEED_APPLICATIONS,
  SEED_CUSTOMERS,
  SEED_JOBS,
  SEED_NOTIFICATIONS,
} from "@/lib/demo/seed-data";
import type {
  ApplicationStatus,
  DemoSession,
  DisputeSafeSummary,
  JobApplication,
  JobPosting,
  NotificationItem,
  PortfolioItem,
  ReviewItem,
  WorkerProfile,
} from "@/lib/types";

interface DemoDatabase {
  workers: WorkerProfile[];
  jobs: JobPosting[];
  applications: JobApplication[];
  notifications: NotificationItem[];
  safetyReports: Array<{
    id: string;
    targetType: string;
    targetId: string;
    category: string;
    details: string;
    createdAt: string;
  }>;
  pushSubscriptions: Array<{
    userId: string;
    endpoint: string;
    keys: { p256dh: string; auth: string };
  }>;
}

const globalForDemo = globalThis as unknown as { __kaamSetuDemoDb?: DemoDatabase };

function getDb(): DemoDatabase {
  if (!globalForDemo.__kaamSetuDemoDb) {
    globalForDemo.__kaamSetuDemoDb = {
      workers: buildSeedWorkers(),
      jobs: structuredClone(SEED_JOBS),
      applications: structuredClone(SEED_APPLICATIONS),
      notifications: structuredClone(SEED_NOTIFICATIONS),
      safetyReports: [],
      pushSubscriptions: [],
    };
  }
  return globalForDemo.__kaamSetuDemoDb;
}

function recomputeWorkerTrust(worker: WorkerProfile): WorkerProfile {
  const trust = calculateTrustScore({
    kycVerified: worker.kycVerified,
    phoneVerified: true,
    portfolio: worker.portfolio,
    completedJobsCount: worker.completedJobsCount,
    reviews: worker.reviews,
    fallbackAvgRating: worker.avgRating,
    fallbackTotalReviews: worker.totalReviews,
    displayName: worker.displayName,
    primaryTrade: worker.primaryTrade,
    skillsCount: worker.skills.length,
    bio: worker.bio,
    hasPhoto: Boolean(worker.photoUrl || worker.portfolio.length > 0),
    area: worker.area,
    dailyRateInr: worker.dailyRateInr,
    responseRate: worker.responseRate,
  });
  worker.trustScore = trust.total;
  worker.trustBreakdown = trust;
  return worker;
}

export const demoStore = {
  getWorkers(): WorkerProfile[] {
    return getDb().workers;
  },

  getWorkerByIdOrCode(idOrCode: string): WorkerProfile | undefined {
    const normalized = idOrCode.trim().toLowerCase();
    return getDb().workers.find(
      (w) => w.id.toLowerCase() === normalized || w.workerCode.toLowerCase() === normalized
    );
  },

  /**
   * Returns whether a customer has unlocked the worker's private phone number
   * via an accepted hire or explicit worker opt-in.
   */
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
    const worker = db.workers.find((w) => w.id === workerId || w.workerCode === workerId);
    if (!worker) return null;
    worker.kycVerified = true;
    worker.ekycLast4 = last4.slice(-4);
    recomputeWorkerTrust(worker);
    db.notifications.unshift({
      id: `notif-${Date.now()}`,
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
    const worker = db.workers.find((w) => w.id === workerId || w.workerCode === workerId);
    if (!worker) return null;

    // Duplicate perceptual/sha256 check across all workers
    const allItems = db.workers.flatMap((w) => w.portfolio);
    const isDuplicate = allItems.some(
      (existing) =>
        existing.sha256Hash === item.sha256Hash ||
        existing.perceptualHash === item.perceptualHash
    );

    const newItem: PortfolioItem = {
      ...item,
      id: `port-${Date.now()}`,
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
    const worker = this.getWorkerByIdOrCode(workerId);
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

  getJobs(): JobPosting[] {
    return getDb().jobs;
  },

  getJobById(id: string): JobPosting | undefined {
    return getDb().jobs.find((j) => j.id === id);
  },

  createJob(input: {
    customerId: string;
    customerName: string;
    title: string;
    description: string;
    trade: JobPosting["trade"];
    requiredSkills: string[];
    city: string;
    area: string;
    budgetMinInr: number;
    budgetMaxInr: number;
    durationDays: number;
  }): JobPosting {
    const db = getDb();
    const coords = resolveCoordinates(input.city, input.area);
    const wageEval = evaluateFairWage({
      city: input.city,
      trade: input.trade,
      budgetMinInr: input.budgetMinInr,
      budgetMaxInr: input.budgetMaxInr,
      durationDays: input.durationDays,
    });

    const job: JobPosting = {
      id: `40000000-0000-4000-8000-${String(db.jobs.length + 1).padStart(12, "0")}`,
      customerId: input.customerId,
      customerName: input.customerName,
      title: input.title,
      description: input.description,
      trade: input.trade,
      requiredSkills: input.requiredSkills,
      city: input.city,
      area: input.area,
      lat: coords.lat,
      lng: coords.lng,
      budgetMinInr: input.budgetMinInr,
      budgetMaxInr: input.budgetMaxInr,
      durationDays: input.durationDays,
      fairWageFlag: wageEval.isUnderpaid,
      fairWageHint: wageEval.message,
      status: "open",
      createdAt: new Date().toISOString(),
    };

    db.jobs.unshift(job);
    return job;
  },

  getApplicationsForJob(jobId: string): JobApplication[] {
    return getDb().applications.filter((a) => a.jobId === jobId);
  },

  getApplicationsForWorker(workerId: string): JobApplication[] {
    return getDb().applications.filter((a) => a.workerId === workerId);
  },

  applyToJob(params: {
    jobId: string;
    workerId: string;
    workerNote?: string;
    proposedRateInr?: number;
    matchScore?: number;
    matchReason?: string;
  }): JobApplication | null {
    const db = getDb();
    const job = db.jobs.find((j) => j.id === params.jobId);
    const worker = this.getWorkerByIdOrCode(params.workerId);
    if (!job || !worker) return null;

    const existing = db.applications.find(
      (a) => a.jobId === job.id && a.workerId === worker.id
    );
    if (existing) return existing;

    const app: JobApplication = {
      id: `app-${Date.now()}`,
      jobId: job.id,
      workerId: worker.id,
      workerCode: worker.workerCode,
      workerName: worker.displayName,
      workerTrade: worker.primaryTrade,
      workerTrustScore: worker.trustScore,
      status: "applied",
      workerNote: params.workerNote,
      proposedRateInr: params.proposedRateInr ?? worker.dailyRateInr,
      matchScore: params.matchScore,
      matchReason: params.matchReason,
      fairChecklistConfirmed: false,
      disputeSummary: null,
      customerConfirmedComplete: false,
      workerConfirmedComplete: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    db.applications.unshift(app);
    db.notifications.unshift({
      id: `notif-${Date.now()}`,
      userId: job.customerId,
      eventType: "job.posted",
      title: `New applicant: ${worker.displayName}`,
      body: `${worker.displayName} (Trust ${worker.trustScore}/100) applied to "${job.title}".`,
      read: false,
      createdAt: new Date().toISOString(),
      link: `/jobs/${job.id}`,
    });

    return app;
  },

  transitionApplication(params: {
    applicationId: string;
    nextStatus: ApplicationStatus;
    fairChecklistConfirmed?: boolean;
    disputeSummary?: DisputeSafeSummary | null;
    confirmCompleteBy?: "customer" | "worker";
  }): JobApplication | null {
    const db = getDb();
    const app = db.applications.find((a) => a.id === params.applicationId);
    if (!app) return null;

    const job = db.jobs.find((j) => j.id === app.jobId);
    const worker = db.workers.find((w) => w.id === app.workerId);

    app.status = params.nextStatus;
    app.updatedAt = new Date().toISOString();

    if (typeof params.fairChecklistConfirmed === "boolean") {
      app.fairChecklistConfirmed = params.fairChecklistConfirmed;
    }
    if (params.disputeSummary) {
      app.disputeSummary = params.disputeSummary;
    }
    if (params.confirmCompleteBy === "customer") {
      app.customerConfirmedComplete = true;
    }
    if (params.confirmCompleteBy === "worker") {
      app.workerConfirmedComplete = true;
    }

    if (job) {
      const escrowTotal = Math.max(
        job.budgetMinInr,
        (app.proposedRateInr ?? worker?.dailyRateInr ?? 850) * Math.max(1, job.durationDays)
      );

      if (params.nextStatus === "hired" || params.nextStatus === "in_progress") {
        job.status = "in_progress";
        app.escrowStatus = "held_demo";
        app.escrowAmountInr = app.escrowAmountInr ?? escrowTotal;
        app.escrowUpiRef =
          app.escrowUpiRef ?? `UPI-KS-${job.id.slice(-4).toUpperCase()}-${app.id.slice(-4).toUpperCase()}`;
      } else if (params.nextStatus === "completed") {
        app.customerConfirmedComplete = true;
        job.status = "completed";
        app.escrowStatus = "released_demo";
        app.escrowAmountInr = app.escrowAmountInr ?? escrowTotal;
        app.escrowUpiRef =
          app.escrowUpiRef ?? `UPI-KS-${job.id.slice(-4).toUpperCase()}-${app.id.slice(-4).toUpperCase()}`;
        if (worker) {
          worker.completedJobsCount += 1;
          recomputeWorkerTrust(worker);
          app.workerTrustScore = worker.trustScore;
        }
      }

      if (worker) {
        const eventMap: Partial<Record<ApplicationStatus, NotificationItem["eventType"]>> = {
          shortlisted: "application.shortlisted",
          hired: "job.hired",
          completed: "job.completed",
        };
        const evt = eventMap[params.nextStatus];
        if (evt) {
          db.notifications.unshift({
            id: `notif-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
            userId: worker.profileId,
            eventType: evt,
            title:
              params.nextStatus === "shortlisted"
                ? `Shortlisted for ${job.title}`
                : params.nextStatus === "hired"
                  ? `Hired for ${job.title}`
                  : `Job Completed: ${job.title}`,
            body:
              params.nextStatus === "hired"
                ? "Customer confirmed fair-employment checklist. Phone contact unlocked!"
                : params.nextStatus === "completed"
                  ? `Confirmed completion recorded! Trust Score updated to ${worker.trustScore}/100.`
                  : "You have been shortlisted — check job details.",
            read: false,
            createdAt: new Date().toISOString(),
            link: `/jobs/${job.id}`,
          });
        }
      }
    }

    return app;
  },

  addVerifiedReview(params: {
    jobId: string;
    applicationId: string;
    workerId: string;
    customerId: string;
    rating: number;
    comment: string;
    tags: string[];
  }): { review: ReviewItem; worker: WorkerProfile } | { error: string } {
    const db = getDb();
    const app = db.applications.find(
      (a) => a.id === params.applicationId && a.jobId === params.jobId
    );
    if (!app) return { error: "Job application not found." };
    if (app.status !== "completed" || !app.customerConfirmedComplete) {
      return { error: "Reviews are permitted only after job completion is confirmed." };
    }

    const worker = db.workers.find((w) => w.id === params.workerId);
    if (!worker) return { error: "Worker not found." };

    const already = worker.reviews.some((r) => r.applicationId === params.applicationId);
    if (already) return { error: "A verified review already exists for this completed job." };

    const customer = SEED_CUSTOMERS.find((c) => c.id === params.customerId);
    const review: ReviewItem = {
      id: `rev-${Date.now()}`,
      jobId: params.jobId,
      applicationId: params.applicationId,
      workerId: worker.id,
      customerId: params.customerId,
      customerName: customer?.name ?? "Verified Customer",
      rating: params.rating,
      comment: params.comment,
      tags: params.tags,
      createdAt: new Date().toISOString(),
    };

    worker.reviews.unshift(review);
    const prevTotal = worker.totalReviews;
    const prevSum = worker.avgRating * prevTotal;
    worker.totalReviews = prevTotal + 1;
    worker.avgRating = Math.round(((prevSum + params.rating) / worker.totalReviews) * 100) / 100;
    recomputeWorkerTrust(worker);

    db.notifications.unshift({
      id: `notif-${Date.now()}`,
      userId: worker.profileId,
      eventType: "review.received",
      title: `Verified ${params.rating}★ Review Received!`,
      body: `New review added to your Work Passport. Trust Score is now ${worker.trustScore}/100.`,
      read: false,
      createdAt: new Date().toISOString(),
      link: `/workers/${worker.workerCode}`,
    });

    return { review, worker };
  },

  getNotificationsForUser(userId?: string): NotificationItem[] {
    const list = getDb().notifications;
    if (!userId) return list.slice(0, 12);
    return list.filter((n) => n.userId === userId);
  },

  addSafetyReport(report: {
    targetType: string;
    targetId: string;
    category: string;
    details: string;
  }) {
    const item = {
      id: `rep-${Date.now()}`,
      ...report,
      createdAt: new Date().toISOString(),
    };
    getDb().safetyReports.unshift(item);
    return item;
  },

  savePushSubscription(sub: {
    userId: string;
    endpoint: string;
    keys: { p256dh: string; auth: string };
  }) {
    const db = getDb();
    const idx = db.pushSubscriptions.findIndex((s) => s.endpoint === sub.endpoint);
    if (idx >= 0) db.pushSubscriptions[idx] = sub;
    else db.pushSubscriptions.push(sub);
    return sub;
  },

  getImpactMetrics() {
    const db = getDb();
    const seededBaselineWorkers = 1240;
    const seededBaselineJobs = 3810;

    const liveWorkers = db.workers.length;
    const voiceProfiles = db.workers.filter((w) => w.voiceCreated).length;
    const voicePercent = Math.round((voiceProfiles / Math.max(1, liveWorkers)) * 100);
    const onboardingDurations = db.workers
      .map((w) => w.onboardingSeconds)
      .filter((s): s is number => typeof s === "number" && s > 0);
    const avgOnboardingSeconds = onboardingDurations.length
      ? Math.round(
          onboardingDurations.reduce((a, b) => a + b, 0) / onboardingDurations.length
        )
      : 45;

    const liveCompletedJobs = db.workers.reduce((sum, w) => sum + w.completedJobsCount, 0);
    const avgTrustScore = Math.round(
      db.workers.reduce((sum, w) => sum + w.trustScore, 0) / Math.max(1, liveWorkers)
    );

    const byCityMap = new Map<string, { workers: number; avgTrust: number; avgRate: number }>();
    for (const w of db.workers) {
      const cur = byCityMap.get(w.city) ?? { workers: 0, avgTrust: 0, avgRate: 0 };
      cur.workers += 1;
      cur.avgTrust += w.trustScore;
      cur.avgRate += w.dailyRateInr;
      byCityMap.set(w.city, cur);
    }

    const cityBreakdown = Array.from(byCityMap.entries()).map(([city, agg]) => ({
      city,
      workers: agg.workers,
      avgTrust: Math.round(agg.avgTrust / agg.workers),
      avgDailyRateInr: Math.round(agg.avgRate / agg.workers),
    }));

    return {
      workersOnboardedTotal: seededBaselineWorkers + liveWorkers,
      liveDemoWorkers: liveWorkers,
      jobsCompletedTotal: seededBaselineJobs + liveCompletedJobs,
      liveCompletedJobs,
      avgEarningsUpliftPercent: 28,
      voiceCreatedPercent: voicePercent,
      avgOnboardingSeconds,
      avgTrustScore,
      cityBreakdown,
      disclaimer:
        "Combines seeded pilot cohort baseline (1,240 workers / 3,810 jobs) with live interactive workspace mutations.",
    };
  },

  resetDemoDatabase() {
    globalForDemo.__kaamSetuDemoDb = {
      workers: buildSeedWorkers(),
      jobs: structuredClone(SEED_JOBS),
      applications: structuredClone(SEED_APPLICATIONS),
      notifications: structuredClone(SEED_NOTIFICATIONS),
      safetyReports: [],
      pushSubscriptions: [],
    };
    return {
      workers: globalForDemo.__kaamSetuDemoDb.workers.length,
      jobs: globalForDemo.__kaamSetuDemoDb.jobs.length,
    };
  },
};
