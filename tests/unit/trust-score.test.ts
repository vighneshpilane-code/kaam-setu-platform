import { describe, expect, it } from "vitest";
import { calculateTrustScore } from "@/lib/trust/score";

describe("calculateTrustScore", () => {
  it("computes transparent 0-100 breakdown summing exact component caps (20+20+25+20+5+10)", () => {
    const now = Date.parse("2026-12-06T00:00:00Z");
    const result = calculateTrustScore({
      kycVerified: true,
      phoneVerified: true,
      portfolio: [
        {
          aiAuthenticityScore: 95,
          exifGeoPresent: true,
          beforeUrl: "/images/demo-work/plumbing-before.svg",
          isDuplicate: false,
        },
        {
          aiAuthenticityScore: 92,
          exifGeoPresent: true,
          beforeUrl: null,
          isDuplicate: false,
        },
      ],
      completedJobsCount: 16,
      reviews: [
        { rating: 5, createdAt: "2026-12-01T10:00:00Z" },
        { rating: 5, createdAt: "2026-11-20T10:00:00Z" },
        { rating: 5, createdAt: "2026-11-05T10:00:00Z" },
      ],
      displayName: "Ramesh Kamble",
      primaryTrade: "plumber",
      skillsCount: 5,
      bio: "Experienced bathroom leakage and concealed plumbing expert in Pune.",
      hasPhoto: true,
      area: "Hadapsar",
      dailyRateInr: 1000,
      responseRate: 98,
      nowMs: now,
    });

    expect(result.breakdownMap.identity).toBe(20);
    expect(result.breakdownMap.portfolio).toBe(19);
    expect(result.breakdownMap.jobs).toBe(25);
    expect(result.breakdownMap.ratings).toBe(20);
    expect(result.breakdownMap.completeness).toBe(5);
    expect(result.breakdownMap.response).toBe(10);
    expect(result.total).toBe(99);
    expect(result.tier).toBe("trusted_pro");
  });

  it("penalizes duplicate perceptual hashes and weights recent reviews higher", () => {
    const now = Date.parse("2026-12-06T00:00:00Z");
    const oldLowRecentHigh = calculateTrustScore({
      kycVerified: false,
      phoneVerified: true,
      portfolio: [
        { aiAuthenticityScore: 80, exifGeoPresent: false, beforeUrl: null, isDuplicate: false },
        { aiAuthenticityScore: 20, exifGeoPresent: false, beforeUrl: null, isDuplicate: true },
      ],
      completedJobsCount: 3,
      reviews: [
        { rating: 2, createdAt: "2024-01-01T00:00:00Z" },
        { rating: 5, createdAt: "2026-12-05T00:00:00Z" },
      ],
      displayName: "Test Worker",
      primaryTrade: "mason",
      skillsCount: 2,
      bio: "Short bio",
      hasPhoto: false,
      area: "Kothrud",
      dailyRateInr: 800,
      responseRate: 80,
      nowMs: now,
    });

    expect(oldLowRecentHigh.breakdownMap.identity).toBe(5);
    expect(oldLowRecentHigh.breakdownMap.jobs).toBe(9);
    expect(oldLowRecentHigh.breakdownMap.portfolio).toBeLessThan(10);
    expect(oldLowRecentHigh.breakdownMap.ratings).toBeGreaterThanOrEqual(15);
  });
});
