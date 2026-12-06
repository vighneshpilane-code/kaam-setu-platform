import { DEMO_WORK_MEDIA, RAW_WORKERS_PART_A } from "@/lib/demo/seed-workers-a";
import { RAW_WORKERS_PART_B } from "@/lib/demo/seed-workers-b";
import {
  SEED_APPLICATIONS,
  SEED_CUSTOMERS,
  SEED_JOBS,
  SEED_NOTIFICATIONS,
} from "@/lib/demo/seed-jobs";
import { calculateTrustScore } from "@/lib/trust/score";
import type { PortfolioItem, ReviewItem, WorkerProfile } from "@/lib/types";

export { SEED_APPLICATIONS, SEED_CUSTOMERS, SEED_JOBS, SEED_NOTIFICATIONS };

const RAW_WORKERS = [...RAW_WORKERS_PART_A, ...RAW_WORKERS_PART_B];

export function buildSeedWorkers(): WorkerProfile[] {
  return RAW_WORKERS.map((raw, index) => {
    const media = DEMO_WORK_MEDIA[raw.primaryTrade];
    const portfolio: PortfolioItem[] = [
      {
        id: `port-${raw.workerCode}-1`,
        workerId: raw.id,
        title: `${media.title} — ${raw.area}`,
        category: raw.primaryTrade,
        description: `${raw.displayName} completed ${raw.skills.slice(0, 2).join(" & ")} work in ${raw.area}, ${raw.city} with verified site photos.`,
        skillsShown: raw.skills.slice(0, 3),
        mediaType: "image",
        beforeUrl: media.before,
        afterUrl: media.after,
        sha256Hash: `sha256-seed-${raw.workerCode.toLowerCase()}-01`,
        perceptualHash: `phash-seed-${(1000 + index * 37).toString(16)}`,
        exifGeoPresent: raw.kycVerified,
        exifTimestamp: "2026-11-18T11:20:00Z",
        isDuplicate: false,
        aiQualityScore: raw.kycVerified ? 90 : 76,
        aiAuthenticityScore: raw.kycVerified ? 92 : 74,
        authenticityNotes: raw.kycVerified
          ? "Site lighting, material texture, and EXIF GPS area match worker profile."
          : "Valid work image; add GPS timestamp on next upload for higher authenticity.",
        verifiedBySite: raw.kycVerified,
        sortOrder: 0,
        language: raw.languages[0] ?? "hi",
        createdAt: "2026-11-18T11:25:00Z",
      },
      {
        id: `port-${raw.workerCode}-2`,
        workerId: raw.id,
        title: `${raw.skills[0] ?? raw.primaryTrade} Project Inspection`,
        category: raw.primaryTrade,
        description: `Quality-checked finishing work delivered on schedule in ${raw.city}.`,
        skillsShown: raw.skills.slice(1, 4),
        mediaType: "image",
        beforeUrl: null,
        afterUrl: media.after,
        sha256Hash: `sha256-seed-${raw.workerCode.toLowerCase()}-02`,
        perceptualHash: `phash-seed-${(2000 + index * 53).toString(16)}`,
        exifGeoPresent: raw.kycVerified,
        exifTimestamp: "2026-11-25T15:10:00Z",
        isDuplicate: false,
        aiQualityScore: 85,
        aiAuthenticityScore: raw.kycVerified ? 88 : 72,
        authenticityNotes: "Consistent site work sample; zero perceptual-hash duplicates detected.",
        verifiedBySite: raw.kycVerified,
        sortOrder: 1,
        language: raw.languages[0] ?? "hi",
        createdAt: "2026-11-25T15:15:00Z",
      },
    ];

    const reviews: ReviewItem[] =
      raw.totalReviews > 0
        ? [
            {
              id: `rev-${raw.workerCode}-1`,
              jobId: "40000000-0000-4000-8000-000000000008",
              applicationId: `app-seed-${index + 1}`,
              workerId: raw.id,
              customerId: SEED_CUSTOMERS[index % SEED_CUSTOMERS.length]!.id,
              customerName: SEED_CUSTOMERS[index % SEED_CUSTOMERS.length]!.name,
              rating: Math.round(raw.avgRating),
              comment: `${raw.displayName} delivered clean ${raw.primaryTrade} work in ${raw.area} with transparent rates and punctual arrival.`,
              tags: ["punctual", "clean_work", "fair_price"],
              createdAt: "2026-11-28T17:00:00Z",
            },
          ]
        : [];

    const trustBreakdown = calculateTrustScore({
      kycVerified: raw.kycVerified,
      phoneVerified: true,
      portfolio,
      completedJobsCount: raw.completedJobsCount,
      reviews,
      fallbackAvgRating: raw.avgRating,
      fallbackTotalReviews: raw.totalReviews,
      displayName: raw.displayName,
      primaryTrade: raw.primaryTrade,
      skillsCount: raw.skills.length,
      bio: raw.bio,
      hasPhoto: true,
      area: raw.area,
      dailyRateInr: raw.dailyRateInr,
      responseRate: raw.responseRate,
    });

    return {
      ...raw,
      photoUrl: null,
      publicContactOptIn: false,
      trustScore: trustBreakdown.total,
      trustBreakdown,
      credentialJws: null,
      credentialIssuedAt: null,
      portfolio,
      reviews,
      createdAt: "2026-10-15T09:00:00Z",
    };
  });
}
