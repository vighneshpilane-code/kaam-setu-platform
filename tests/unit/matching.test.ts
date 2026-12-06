import { describe, expect, it } from "vitest";
import { rankWorkersSmartMatch } from "@/lib/ai/services";
import { buildSeedWorkers } from "@/lib/demo/seed-data";

describe("rankWorkersSmartMatch", () => {
  it("ranks nearby Hadapsar plumbing expert #1 for bathroom leak query with score breakdown", async () => {
    const workers = buildSeedWorkers();
    const matches = await rankWorkersSmartMatch({
      query: "someone who fixes bathroom leaks near Hadapsar",
      workers,
      maxDistanceKm: 50,
      limit: 5,
    });

    expect(matches).toHaveLength(5);
    expect(matches[0]!.worker.workerCode).toBe("KS-MH-PUN-000101");
    expect(matches[0]!.worker.primaryTrade).toBe("plumber");
    expect(matches[0]!.distanceKm).toBeLessThan(5);
    expect(matches[0]!.whyMatch).toContain("Trust");
    expect(matches[0]!.totalScore).toBeGreaterThan(matches[1]!.totalScore);
  });

  it("filters accurately by trade when tradeFilter is set", async () => {
    const workers = buildSeedWorkers();
    const matches = await rankWorkersSmartMatch({
      query: "inverter wiring in Pune",
      workers,
      tradeFilter: "electrician",
      maxDistanceKm: 100,
      limit: 5,
    });

    expect(matches.length).toBeGreaterThan(0);
    expect(matches.every((m) => m.worker.primaryTrade === "electrician")).toBe(true);
  });
});
