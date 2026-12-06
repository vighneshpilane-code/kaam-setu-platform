import type {
  PortfolioItem,
  ReviewItem,
  TrustComponent,
  TrustScoreResult,
} from "@/lib/types";

export interface TrustScoreInput {
  kycVerified: boolean;
  phoneVerified?: boolean;
  portfolio: Pick<
    PortfolioItem,
    "aiAuthenticityScore" | "exifGeoPresent" | "beforeUrl" | "isDuplicate"
  >[];
  completedJobsCount: number;
  reviews: Pick<ReviewItem, "rating" | "createdAt">[];
  fallbackAvgRating?: number;
  fallbackTotalReviews?: number;
  displayName: string;
  primaryTrade: string;
  skillsCount: number;
  bio: string;
  hasPhoto: boolean;
  area: string;
  dailyRateInr: number;
  responseRate: number;
  nowMs?: number;
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

/**
 * Computes the transparent 0-100 KAAM-SETU Trust Score with explicit
 * component weights:
 * - Identity verified:           20 pts
 * - Portfolio authenticity:      20 pts
 * - Completed & confirmed jobs:  25 pts
 * - Ratings (recency-weighted):  20 pts
 * - Profile completeness:         5 pts
 * - Response rate:               10 pts
 */
export function calculateTrustScore(input: TrustScoreInput): TrustScoreResult {
  const nowMs = input.nowMs ?? Date.now();

  // 1. Identity verified (0..20)
  const identityScore = input.kycVerified ? 20 : input.phoneVerified !== false ? 5 : 0;
  const identityExplanation = input.kycVerified
    ? "20/20: Phone OTP + Simulated DigiLocker/Aadhaar eKYC verified."
    : "5/20: Phone verified; complete simulated eKYC (+15 pts) to unlock full identity badge.";

  // 2. Portfolio authenticity (0..20)
  const nonDupes = input.portfolio.filter((p) => !p.isDuplicate);
  const dupeCount = input.portfolio.length - nonDupes.length;
  let portfolioScore = 0;
  if (nonDupes.length > 0) {
    const countPts = Math.min(8, nonDupes.length * 4);
    const avgAuth =
      nonDupes.reduce((acc, item) => acc + clamp(item.aiAuthenticityScore, 0, 100), 0) /
      nonDupes.length;
    const authPts = (avgAuth / 100) * 8;
    const geoEvidence = nonDupes.some((p) => p.exifGeoPresent) ? 2 : 0;
    const beforeAfterEvidence = nonDupes.some((p) => Boolean(p.beforeUrl)) ? 2 : 0;
    const dupPenalty = dupeCount * 5;
    portfolioScore = clamp(
      Math.round(countPts + authPts + geoEvidence + beforeAfterEvidence - dupPenalty),
      0,
      20
    );
  }
  const portfolioExplanation =
    nonDupes.length === 0
      ? "0/20: Upload verified site photos/videos to earn up to 20 authenticity points."
      : `${portfolioScore}/20: ${nonDupes.length} unique work sample(s), hash & Gemini Vision site-plausibility checked${dupeCount > 0 ? ` (-${dupeCount * 5} duplicate penalty)` : ""}.`;

  // 3. Completed & confirmed jobs (0..25)
  const jobsCount = Math.max(0, Math.floor(input.completedJobsCount));
  const jobsScore =
    jobsCount === 0 ? 0 : jobsCount <= 5 ? jobsCount * 3 : Math.min(25, 15 + (jobsCount - 5));
  const jobsExplanation = `${jobsScore}/25: ${jobsCount} customer-confirmed completed job(s) on ledger (15+ confirmed jobs = full 25 pts).`;

  // 4. Recency-weighted ratings (0..20)
  let ratingsScore = 0;
  let ratingsExplanation = "0/20: Complete a confirmed job and receive a customer review.";
  if (input.reviews.length > 0) {
    let weightedSum = 0;
    let totalWeight = 0;
    for (const review of input.reviews) {
      const created = Date.parse(review.createdAt);
      const ageDays = Number.isNaN(created) ? 30 : Math.max(0, (nowMs - created) / 86_400_000);
      // 180-day half-decay weighting favors recent site reliability
      const weight = Math.exp(-ageDays / 180);
      weightedSum += clamp(review.rating, 1, 5) * weight;
      totalWeight += weight;
    }
    const weightedAvg = totalWeight > 0 ? weightedSum / totalWeight : 0;
    const confidence = Math.min(1, 0.55 + input.reviews.length * 0.15);
    ratingsScore = clamp(Math.round((weightedAvg / 5) * 20 * confidence), 0, 20);
    ratingsExplanation = `${ratingsScore}/20: Recency-weighted avg ${weightedAvg.toFixed(2)}★ across ${input.reviews.length} verified job review(s).`;
  } else if ((input.fallbackTotalReviews ?? 0) > 0 && (input.fallbackAvgRating ?? 0) > 0) {
    const count = input.fallbackTotalReviews ?? 0;
    const avg = input.fallbackAvgRating ?? 0;
    const confidence = Math.min(1, 0.55 + count * 0.1);
    ratingsScore = clamp(Math.round((avg / 5) * 20 * confidence), 0, 20);
    ratingsExplanation = `${ratingsScore}/20: ${avg.toFixed(1)}★ across ${count} confirmed review(s).`;
  }

  // 5. Profile completeness (0..5)
  const checks = [
    Boolean(input.displayName.trim() && input.primaryTrade.trim()),
    input.skillsCount >= 2,
    input.bio.trim().length >= 20,
    input.hasPhoto,
    Boolean(input.area.trim() && input.dailyRateInr >= 250),
  ];
  const completenessScore = checks.filter(Boolean).length;
  const completenessExplanation = `${completenessScore}/5: Name/trade, >=2 skills, bio, photo, and area/daily rate.`;

  // 6. Response rate (0..10)
  const clampedRate = clamp(input.responseRate, 0, 100);
  const responseScore = clamp(Math.round((clampedRate / 100) * 10), 0, 10);
  const responseExplanation = `${responseScore}/10: ${Math.round(clampedRate)}% timely response rate to job invites.`;

  const components: TrustComponent[] = [
    {
      key: "identity",
      label: "Identity verified",
      score: identityScore,
      maxScore: 20,
      explanation: identityExplanation,
    },
    {
      key: "portfolio",
      label: "Portfolio authenticity",
      score: portfolioScore,
      maxScore: 20,
      explanation: portfolioExplanation,
    },
    {
      key: "jobs",
      label: "Completed & confirmed jobs",
      score: jobsScore,
      maxScore: 25,
      explanation: jobsExplanation,
    },
    {
      key: "ratings",
      label: "Ratings (recency-weighted)",
      score: ratingsScore,
      maxScore: 20,
      explanation: ratingsExplanation,
    },
    {
      key: "completeness",
      label: "Profile completeness",
      score: completenessScore,
      maxScore: 5,
      explanation: completenessExplanation,
    },
    {
      key: "response",
      label: "Response rate",
      score: responseScore,
      maxScore: 10,
      explanation: responseExplanation,
    },
  ];

  const total = clamp(
    components.reduce((sum, c) => sum + c.score, 0),
    0,
    100
  );

  const tier: TrustScoreResult["tier"] =
    total >= 80 ? "trusted_pro" : total >= 60 ? "verified" : "starter";

  return {
    total,
    tier,
    components,
    breakdownMap: {
      identity: identityScore,
      portfolio: portfolioScore,
      jobs: jobsScore,
      ratings: ratingsScore,
      completeness: completenessScore,
      response: responseScore,
    },
  };
}
