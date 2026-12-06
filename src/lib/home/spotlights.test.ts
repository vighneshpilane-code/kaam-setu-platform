import test from "node:test";
import assert from "node:assert/strict";
import { buildSeedWorkers } from "../demo/seed-data";
import {
  computeSpotlightCohortStats,
  filterSpotlightsByTrade,
  selectSpotlightWorkers,
  toPublicSpotlightWorker,
} from "./spotlights";

test("selectSpotlightWorkers ranks highest trust scores first and diversifies trades", () => {
  const workers = buildSeedWorkers();
  const spotlights = selectSpotlightWorkers(workers, {
    limit: 6,
    minTrustScore: 80,
    diversifyTrades: true,
    isAuthenticated: false,
  });

  assert.equal(spotlights.length, 6);

  // Every selected spotlight meets the high-trust threshold
  for (const w of spotlights) {
    assert.ok(w.trustScore >= 80, `Expected ${w.displayName} trust >= 80, got ${w.trustScore}`);
  }

  // Trade diversity: at least 5 distinct trades across top 6 spotlights
  const uniqueTrades = new Set(spotlights.map((w) => w.primaryTrade));
  assert.ok(uniqueTrades.size >= 5, `Expected >= 5 distinct trades, got ${uniqueTrades.size}`);
});

test("toPublicSpotlightWorker strips sensitive PII and hides exact area for unauthenticated visitors", () => {
  const worker = buildSeedWorkers()[0]!;

  const anonSpotlight = toPublicSpotlightWorker(worker, false);
  const authSpotlight = toPublicSpotlightWorker(worker, true);

  // Sensitive fields must never appear on the public DTO
  assert.equal("phoneE164" in anonSpotlight, false);
  assert.equal("ekycLast4" in anonSpotlight, false);
  assert.equal("profileId" in anonSpotlight, false);

  // City is visible for credibility, exact locality is masked until sign-in
  assert.equal(anonSpotlight.city, worker.city);
  assert.equal(anonSpotlight.area, null);
  assert.equal(authSpotlight.area, worker.area);
  assert.equal(anonSpotlight.responseRate, worker.responseRate);
  if (anonSpotlight.featuredWorkTitle) {
    assert.equal(
      anonSpotlight.featuredWorkTitle.includes(worker.area),
      false,
      "Unauthenticated work title should not expose exact locality suffix"
    );
  }

  // Trust components are preserved for open transparency
  assert.equal(anonSpotlight.trustComponents.length, 6);
  assert.ok(anonSpotlight.topSkills.length <= 3);
});

test("filterSpotlightsByTrade filters cleanly and preserves full list for 'all'", () => {
  const spotlights = selectSpotlightWorkers(buildSeedWorkers(), { limit: 6 });

  const all = filterSpotlightsByTrade(spotlights, "all");
  assert.equal(all.length, spotlights.length);

  const firstTrade = spotlights[0]!.primaryTrade;
  const filtered = filterSpotlightsByTrade(spotlights, firstTrade);
  assert.ok(filtered.length >= 1);
  assert.ok(filtered.every((w) => w.primaryTrade === firstTrade));
});

test("computeSpotlightCohortStats returns accurate aggregates and handles empty input", () => {
  const empty = computeSpotlightCohortStats([]);
  assert.deepEqual(empty, {
    avgTrustScore: 0,
    totalConfirmedJobs: 0,
    kycVerifiedCount: 0,
    distinctCities: 0,
  });

  const spotlights = selectSpotlightWorkers(buildSeedWorkers(), { limit: 4 });
  const stats = computeSpotlightCohortStats(spotlights);

  assert.ok(stats.avgTrustScore >= 85);
  assert.ok(stats.totalConfirmedJobs > 0);
  assert.ok(stats.kycVerifiedCount > 0);
  assert.ok(stats.distinctCities >= 1);
});
