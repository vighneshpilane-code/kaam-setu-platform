import {
  buildSeedWorkers,
  SEED_APPLICATIONS,
  SEED_JOBS,
  SEED_NOTIFICATIONS,
} from "@/lib/demo/seed-data";
import { calculateTrustScore } from "@/lib/trust/score";
import type { JobApplication, JobPosting, NotificationItem, WorkerProfile } from "@/lib/types";

export interface DemoDatabase {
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

const globalForDemo = globalThis as unknown as {
  __kaamSetuDemoDb?: DemoDatabase;
  __kaamSetuIdSeq?: number;
};

/** Generates a collision-free unique identifier even within sub-millisecond calls. */
export function nextDemoId(prefix: string): string {
  globalForDemo.__kaamSetuIdSeq = (globalForDemo.__kaamSetuIdSeq ?? 0) + 1;
  return `${prefix}-${Date.now()}-${globalForDemo.__kaamSetuIdSeq}`;
}

export function getDb(): DemoDatabase {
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

export function resetDemoDbState() {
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
}

export function recomputeWorkerTrust(worker: WorkerProfile): WorkerProfile {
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
