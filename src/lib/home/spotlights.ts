import type { LocaleCode, TradeType, TrustComponent, WorkerProfile } from "@/lib/types";

export interface SpotlightWorker {
  id: string;
  workerCode: string;
  displayName: string;
  primaryTrade: TradeType;
  city: string;
  /** Exact locality is only populated for authenticated viewers to preserve DPDP privacy. */
  area: string | null;
  yearsExperience: number;
  dailyRateInr: number;
  availability: WorkerProfile["availability"];
  kycVerified: boolean;
  voiceCreated: boolean;
  trustScore: number;
  trustTier: WorkerProfile["trustBreakdown"]["tier"];
  trustComponents: TrustComponent[];
  avgRating: number;
  totalReviews: number;
  completedJobsCount: number;
  responseRate: number;
  topSkills: string[];
  bio: string;
  featuredWorkTitle: string | null;
  featuredWorkImage: string | null;
  languages: LocaleCode[];
}

export interface SpotlightSelectionOptions {
  limit?: number;
  minTrustScore?: number;
  diversifyTrades?: boolean;
  isAuthenticated?: boolean;
}

/**
 * Deterministic comparator prioritizing highest Trust Score, then confirmed jobs,
 * then average rating, then workerCode for stable ordering.
 */
function compareWorkersByCredibility(a: WorkerProfile, b: WorkerProfile): number {
  if (b.trustScore !== a.trustScore) return b.trustScore - a.trustScore;
  if (b.completedJobsCount !== a.completedJobsCount) {
    return b.completedJobsCount - a.completedJobsCount;
  }
  if (b.avgRating !== a.avgRating) return b.avgRating - a.avgRating;
  return a.workerCode.localeCompare(b.workerCode);
}

/**
 * Converts a full WorkerProfile into a privacy-safe public SpotlightWorker DTO.
 * Never exposes phone numbers, eKYC digits, or internal profile IDs.
 */
export function toPublicSpotlightWorker(
  worker: WorkerProfile,
  isAuthenticated: boolean
): SpotlightWorker {
  const leadWork = worker.portfolio.find((p) => !p.isDuplicate) ?? worker.portfolio[0];
  const rawWorkTitle = leadWork?.title ?? null;
  const sanitizedWorkTitle =
    rawWorkTitle && !isAuthenticated && worker.area
      ? rawWorkTitle
          .replace(
            new RegExp(`\\s*[—–-]\\s*${worker.area.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i"),
            ""
          )
          .trim()
      : rawWorkTitle;

  return {
    id: worker.id,
    workerCode: worker.workerCode,
    displayName: worker.displayName,
    primaryTrade: worker.primaryTrade,
    city: worker.city,
    area: isAuthenticated ? worker.area : null,
    yearsExperience: worker.yearsExperience,
    dailyRateInr: worker.dailyRateInr,
    availability: worker.availability,
    kycVerified: worker.kycVerified,
    voiceCreated: worker.voiceCreated,
    trustScore: worker.trustScore,
    trustTier: worker.trustBreakdown.tier,
    trustComponents: worker.trustBreakdown.components,
    avgRating: worker.avgRating,
    totalReviews: worker.totalReviews,
    completedJobsCount: worker.completedJobsCount,
    responseRate: worker.responseRate,
    topSkills: worker.skills.slice(0, 3),
    bio: worker.bio,
    featuredWorkTitle: sanitizedWorkTitle,
    featuredWorkImage: leadWork?.afterUrl ?? null,
    languages: worker.languages,
  };
}

/**
 * Selects high-trust featured workers for the homepage Worker Spotlights section.
 * Prefers workers meeting `minTrustScore` and diversifies across trades when enabled.
 */
export function selectSpotlightWorkers(
  workers: WorkerProfile[],
  options: SpotlightSelectionOptions = {}
): SpotlightWorker[] {
  const {
    limit = 6,
    minTrustScore = 80,
    diversifyTrades = true,
    isAuthenticated = false,
  } = options;

  if (limit <= 0 || workers.length === 0) return [];

  const sorted = [...workers].sort(compareWorkersByCredibility);
  const qualified = sorted.filter((w) => w.trustScore >= minTrustScore);
  const pool = qualified.length >= Math.min(limit, sorted.length) ? qualified : sorted;

  let chosen: WorkerProfile[];
  if (!diversifyTrades) {
    chosen = pool.slice(0, limit);
  } else {
    const primaryPass: WorkerProfile[] = [];
    const overflow: WorkerProfile[] = [];
    const seenTrades = new Set<TradeType>();

    for (const worker of pool) {
      if (!seenTrades.has(worker.primaryTrade)) {
        seenTrades.add(worker.primaryTrade);
        primaryPass.push(worker);
      } else {
        overflow.push(worker);
      }
    }

    chosen = [...primaryPass, ...overflow].slice(0, limit);
  }

  return chosen.map((w) => toPublicSpotlightWorker(w, isAuthenticated));
}

/**
 * Filters a list of spotlight workers by trade ("all" returns the full list).
 */
export function filterSpotlightsByTrade(
  spotlights: SpotlightWorker[],
  trade: TradeType | "all"
): SpotlightWorker[] {
  if (trade === "all") return spotlights;
  return spotlights.filter((w) => w.primaryTrade === trade);
}

/**
 * Computes summary credibility stats for the Worker Spotlights cohort.
 */
export function computeSpotlightCohortStats(spotlights: SpotlightWorker[]): {
  avgTrustScore: number;
  totalConfirmedJobs: number;
  kycVerifiedCount: number;
  distinctCities: number;
} {
  if (spotlights.length === 0) {
    return {
      avgTrustScore: 0,
      totalConfirmedJobs: 0,
      kycVerifiedCount: 0,
      distinctCities: 0,
    };
  }

  const trustSum = spotlights.reduce((sum, w) => sum + w.trustScore, 0);
  const jobsSum = spotlights.reduce((sum, w) => sum + w.completedJobsCount, 0);
  const kycCount = spotlights.filter((w) => w.kycVerified).length;
  const cities = new Set(spotlights.map((w) => w.city));

  return {
    avgTrustScore: Math.round(trustSum / spotlights.length),
    totalConfirmedJobs: jobsSum,
    kycVerifiedCount: kycCount,
    distinctCities: cities.size,
  };
}
