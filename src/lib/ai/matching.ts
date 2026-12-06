import {
  cosineSimilarity,
  deterministicTextEmbedding,
  getCachedTextEmbedding,
} from "@/lib/ai/client";
import { haversineDistanceKm, resolveCoordinates } from "@/lib/geo/distance";
import type { TradeType, WorkerProfile } from "@/lib/types";

export interface WorkerMatchResult {
  worker: WorkerProfile;
  distanceKm: number;
  totalScore: number;
  breakdown: {
    semanticPct: number;
    distancePct: number;
    availabilityPct: number;
    trustPct: number;
    ratingPct: number;
  };
  whyMatch: string;
}

const KNOWN_AREAS = [
  "Hadapsar",
  "Kothrud",
  "Wakad",
  "Andheri West",
  "Thane West",
  "Indiranagar",
  "Koramangala",
  "Whitefield",
  "Lajpat Nagar",
  "Rohini",
  "Dharampeth",
  "Gomti Nagar",
];

const KNOWN_CITIES = ["Pune", "Mumbai", "Nagpur", "Delhi", "Bengaluru", "Lucknow"];

/**
 * AI Feature 4: Hybrid Smart Matching (Semantic Embedding + Distance + Availability + Trust + Rating).
 */
export async function rankWorkersSmartMatch(params: {
  query: string;
  workers: WorkerProfile[];
  tradeFilter?: TradeType | "all";
  refLat?: number;
  refLng?: number;
  maxDistanceKm?: number;
  limit?: number;
}): Promise<WorkerMatchResult[]> {
  const maxDistanceKm = params.maxDistanceKm ?? 45;
  const limit = params.limit ?? 5;
  const queryText = params.query.trim();

  let refCoords =
    params.refLat !== undefined && params.refLng !== undefined
      ? { lat: params.refLat, lng: params.refLng }
      : resolveCoordinates("Pune");

  if (params.refLat === undefined && queryText) {
    const matchedArea = KNOWN_AREAS.find((a) => queryText.toLowerCase().includes(a.toLowerCase()));
    const matchedCity = KNOWN_CITIES.find((c) => queryText.toLowerCase().includes(c.toLowerCase()));
    if (matchedArea || matchedCity) {
      refCoords = resolveCoordinates(matchedCity || "Pune", matchedArea);
    }
  }

  const queryVec = queryText ? await getCachedTextEmbedding(queryText) : null;
  const useSameDimFallback = queryVec ? queryVec.length === 64 : true;

  const filtered = params.workers.filter((w) =>
    params.tradeFilter && params.tradeFilter !== "all"
      ? w.primaryTrade === params.tradeFilter
      : true
  );

  const scored: WorkerMatchResult[] = await Promise.all(
    filtered.map(async (worker) => {
      const distanceKm = haversineDistanceKm(refCoords, { lat: worker.lat, lng: worker.lng });
      const profileDoc = `${worker.primaryTrade} ${worker.skills.join(" ")} ${worker.area} ${worker.city} ${worker.bio}`;

      let semanticSim = 0.65;
      if (queryText && queryVec) {
        const workerVec = useSameDimFallback
          ? deterministicTextEmbedding(profileDoc)
          : await getCachedTextEmbedding(profileDoc);
        semanticSim =
          workerVec.length === queryVec.length
            ? cosineSimilarity(queryVec, workerVec)
            : cosineSimilarity(
                deterministicTextEmbedding(queryText),
                deterministicTextEmbedding(profileDoc)
              );
      }

      const distanceFactor = Math.max(0, 1 - distanceKm / Math.max(1, maxDistanceKm));
      const availabilityFactor =
        worker.availability === "available" ? 1 : worker.availability === "busy" ? 0.45 : 0.1;
      const trustFactor = worker.trustScore / 100;
      const ratingFactor = worker.avgRating / 5;

      const total =
        0.35 * semanticSim +
        0.25 * distanceFactor +
        0.15 * availabilityFactor +
        0.15 * trustFactor +
        0.1 * ratingFactor;

      const matchedSkill = worker.skills.find((s) =>
        queryText.toLowerCase().includes(s.toLowerCase().split(" ")[0] ?? s.toLowerCase())
      );

      const whyMatch = [
        `${distanceKm < 100 ? `${distanceKm.toFixed(1)} km away` : `${worker.area}, ${worker.city}`}`,
        matchedSkill
          ? `skill match (${matchedSkill})`
          : `${worker.yearsExperience} yrs ${worker.primaryTrade}`,
        `Trust ${worker.trustScore}/100`,
        worker.availability === "available" ? "available now" : worker.availability,
      ].join(" · ");

      return {
        worker,
        distanceKm,
        totalScore: Math.round(total * 1000) / 10,
        breakdown: {
          semanticPct: Math.round(semanticSim * 100),
          distancePct: Math.round(distanceFactor * 100),
          availabilityPct: Math.round(availabilityFactor * 100),
          trustPct: worker.trustScore,
          ratingPct: Math.round(ratingFactor * 100),
        },
        whyMatch,
      };
    })
  );

  scored.sort((a, b) => b.totalScore - a.totalScore);
  return scored.slice(0, limit);
}
