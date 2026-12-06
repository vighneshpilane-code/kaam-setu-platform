import { getDb, nextDemoId } from "@/lib/demo/db";
import type { NotificationItem } from "@/lib/types";

export const metricsRepo = {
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
      id: nextDemoId("rep"),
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
      ? Math.round(onboardingDurations.reduce((a, b) => a + b, 0) / onboardingDurations.length)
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
};
