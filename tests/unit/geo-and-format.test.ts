import { describe, expect, it, vi } from "vitest";
import {
  getServerEnv,
  isDemoMode,
  isEmailDeliveryConfigured,
  isGeminiConfigured,
  isPushConfigured,
  isSupabaseConfigured,
} from "@/lib/env";
import {
  formatDateLocalized,
  formatInr,
  formatRelativeTimeLocalized,
  pluralizeJobs,
  sortLocalizedStrings,
} from "@/lib/format";
import { haversineDistanceKm, resolveCoordinates, resolveStateCode } from "@/lib/geo/distance";
import { evaluateFairWage, lookupWageBenchmark } from "@/lib/geo/wages";

describe("Geo, Wages, Formatting & Environment Utilities", () => {
  it("resolves city/area coordinates, state codes, and Haversine distances accurately", () => {
    const hadapsar = resolveCoordinates("Pune", "Hadapsar");
    const pune = resolveCoordinates("Pune");
    const unknown = resolveCoordinates("UnknownCity", "UnknownArea");

    expect(hadapsar.lat).not.toBe(pune.lat);
    expect(unknown).toEqual({ lat: 18.5204, lng: 73.8567 });
    expect(resolveStateCode("Mumbai")).toBe("MH");
    expect(resolveStateCode("Delhi")).toBe("DL");
    expect(resolveStateCode("Bengaluru")).toBe("KA");
    expect(resolveStateCode("Lucknow")).toBe("UP");
    expect(resolveStateCode("Unknown")).toBe("IN");

    expect(haversineDistanceKm(hadapsar, hadapsar)).toBe(0);
    const puneToMumbai = haversineDistanceKm(pune, resolveCoordinates("Mumbai"));
    expect(puneToMumbai).toBeGreaterThan(100);
    expect(puneToMumbai).toBeLessThan(180);
  });

  it("evaluates Fair-Wage Guard across critical, low, fair, and fallback city benchmarks", () => {
    const fallbackBench = lookupWageBenchmark("Nashik", "welder");
    expect(fallbackBench.trade).toBe("welder");

    const critical = evaluateFairWage({
      city: "Mumbai",
      trade: "mason",
      budgetMinInr: 400,
      budgetMaxInr: 450,
      durationDays: 1,
    });
    expect(critical.isUnderpaid).toBe(true);
    expect(critical.severity).toBe("critical");

    const low = evaluateFairWage({
      city: "Pune",
      trade: "plumber",
      budgetMinInr: 1200,
      budgetMaxInr: 1400,
      durationDays: 2,
    });
    expect(low.isUnderpaid).toBe(true);
    expect(low.severity).toBe("low");

    const fair = evaluateFairWage({
      city: "Pune",
      trade: "plumber",
      budgetMinInr: 2000,
      budgetMaxInr: 2400,
      durationDays: 2,
    });
    expect(fair.isUnderpaid).toBe(false);
    expect(fair.severity).toBe("fair");
  });

  it("formats INR currencies, localized dates, relative time, plurals, and Devanagari sorting", () => {
    expect(formatInr(125000, "en", true)).toContain("L");
    expect(formatInr(15000000, "en", true)).toContain("Cr");
    expect(formatInr(950, "mr")).toMatch(/950|९५०/);

    expect(formatDateLocalized("not-a-date", "en")).toBe("not-a-date");
    expect(formatDateLocalized("2026-12-06T10:00:00Z", "en")).toContain("2026");

    expect(formatRelativeTimeLocalized("invalid", "en")).toBe("invalid");
    const recentIso = new Date(Date.now() - 30_000).toISOString();
    expect(formatRelativeTimeLocalized(recentIso, "en")).toBeTruthy();

    expect(pluralizeJobs(1, "en")).toBe("1 job");
    expect(pluralizeJobs(3, "en")).toBe("3 jobs");
    expect(pluralizeJobs(2, "hi")).toBe("2 काम");
    expect(pluralizeJobs(2, "mr")).toBe("2 कामे");

    expect(sortLocalizedStrings(["Zebra", "Apple"], "en")).toEqual(["Apple", "Zebra"]);
  });

  it("reads server environment flags safely across demo and live combinations", () => {
    const parsed = getServerEnv();
    expect(parsed.AI_RATE_LIMIT_PER_MIN).toBeGreaterThanOrEqual(1);
    expect(isDemoMode()).toBe(true);
    expect(isSupabaseConfigured()).toBe(false);
    expect(isGeminiConfigured()).toBe(false);
    expect(isEmailDeliveryConfigured()).toBe(false);
    expect(isPushConfigured()).toBe(false);

    vi.stubEnv("RESEND_API_KEY", "re_live_1234567890abcd");
    expect(isEmailDeliveryConfigured()).toBe(true);
    vi.stubEnv("GEMINI_API_KEY", "AIzaSyExampleKeyLongValue");
    expect(isGeminiConfigured()).toBe(true);
    vi.unstubAllEnvs();
  });
});
