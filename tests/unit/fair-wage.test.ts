import { describe, expect, it } from "vitest";
import { evaluateFairWage } from "@/lib/geo/wages";

describe("evaluateFairWage", () => {
  it("flags underpaid budgets below indicative Pune floor and approves fair budgets", () => {
    const low = evaluateFairWage({
      city: "Pune",
      trade: "plumber",
      budgetMinInr: 700,
      budgetMaxInr: 800,
      durationDays: 2,
    });
    expect(low.isUnderpaid).toBe(true);
    expect(low.severity).toBe("critical");
    expect(low.recommendedMinTotalInr).toBe(1500);

    const fair = evaluateFairWage({
      city: "Pune",
      trade: "plumber",
      budgetMinInr: 1900,
      budgetMaxInr: 2200,
      durationDays: 2,
    });
    expect(fair.isUnderpaid).toBe(false);
    expect(fair.severity).toBe("fair");
  });
});
