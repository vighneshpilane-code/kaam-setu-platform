import { describe, expect, it } from "vitest";
import { buildSeedWorkers } from "@/lib/demo/seed-data";
import {
  computeSpotlightCohortStats,
  filterSpotlightsByTrade,
  selectSpotlightWorkers,
  toPublicSpotlightWorker,
} from "@/lib/home/spotlights";

describe("Worker Spotlights Selector", () => {
  it("ranks highest trust scores first and diversifies trades", () => {
    const workers = buildSeedWorkers();
    const spotlights = selectSpotlightWorkers(workers, {
      limit: 6,
      minTrustScore: 80,
      diversifyTrades: true,
      isAuthenticated: false,
    });

    expect(spotlights).toHaveLength(6);
    for (const w of spotlights) {
      expect(w.trustScore).toBeGreaterThanOrEqual(80);
    }

    const uniqueTrades = new Set(spotlights.map((w) => w.primaryTrade));
    expect(uniqueTrades.size).toBeGreaterThanOrEqual(5);
  });

  it("handles empty worker arrays, zero limits, and disabled diversification", () => {
    const workers = buildSeedWorkers();
    expect(selectSpotlightWorkers([], { limit: 6 })).toEqual([]);
    expect(selectSpotlightWorkers(workers, { limit: 0 })).toEqual([]);

    const nonDiversified = selectSpotlightWorkers(workers, {
      limit: 3,
      minTrustScore: 99,
      diversifyTrades: false,
    });
    expect(nonDiversified).toHaveLength(3);
  });

  it("strips sensitive PII and hides exact area for unauthenticated visitors", () => {
    const worker = buildSeedWorkers()[0]!;
    const anonSpotlight = toPublicSpotlightWorker(worker, false);
    const authSpotlight = toPublicSpotlightWorker(worker, true);

    expect("phoneE164" in anonSpotlight).toBe(false);
    expect("ekycLast4" in anonSpotlight).toBe(false);
    expect("profileId" in anonSpotlight).toBe(false);
    expect(anonSpotlight.city).toBe(worker.city);
    expect(anonSpotlight.area).toBeNull();
    expect(authSpotlight.area).toBe(worker.area);
    expect(anonSpotlight.trustComponents).toHaveLength(6);
    expect(anonSpotlight.topSkills.length).toBeLessThanOrEqual(3);
  });

  it("filters spotlights by trade and computes cohort stats", () => {
    const spotlights = selectSpotlightWorkers(buildSeedWorkers(), { limit: 6 });
    expect(filterSpotlightsByTrade(spotlights, "all")).toHaveLength(spotlights.length);

    const firstTrade = spotlights[0]!.primaryTrade;
    const filtered = filterSpotlightsByTrade(spotlights, firstTrade);
    expect(filtered.length).toBeGreaterThanOrEqual(1);
    expect(filtered.every((w) => w.primaryTrade === firstTrade)).toBe(true);

    expect(computeSpotlightCohortStats([])).toEqual({
      avgTrustScore: 0,
      totalConfirmedJobs: 0,
      kycVerifiedCount: 0,
      distinctCities: 0,
    });

    const stats = computeSpotlightCohortStats(spotlights);
    expect(stats.avgTrustScore).toBeGreaterThanOrEqual(80);
    expect(stats.totalConfirmedJobs).toBeGreaterThan(0);
    expect(stats.kycVerifiedCount).toBeGreaterThan(0);
    expect(stats.distinctCities).toBeGreaterThanOrEqual(1);
  });
});
