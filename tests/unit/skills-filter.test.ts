import { describe, expect, it } from "vitest";
import { buildSeedWorkers } from "@/lib/demo/seed-data";
import {
  extractSkillFacets,
  filterSkillFacets,
  normalizeSkillKey,
  orderWorkerSkillsForDisplay,
  pruneUnavailableSkills,
  workerMatchesSkills,
} from "@/lib/workers/skills-filter";

describe("Worker Skills Filtering Utilities", () => {
  it("normalizes skill tokens and aggregates counts per trade", () => {
    expect(normalizeSkillKey("  MCB   Panel  ")).toBe("mcb panel");

    const workers = buildSeedWorkers();
    const allFacets = extractSkillFacets(workers, "all");
    const plumberFacets = extractSkillFacets(workers, "plumber");

    expect(allFacets.length).toBeGreaterThan(plumberFacets.length);
    expect(plumberFacets.length).toBeGreaterThan(0);
    for (const facet of plumberFacets) {
      expect(facet.trades).toEqual(["plumber"]);
      expect(facet.count).toBeGreaterThanOrEqual(1);
    }
    for (let i = 1; i < allFacets.length; i += 1) {
      expect(allFacets[i - 1]!.count).toBeGreaterThanOrEqual(allFacets[i]!.count);
    }
  });

  it("supports both 'all' (AND) and 'any' (OR) match modes case-insensitively", () => {
    const skills = ["bathroom waterproofing", "pipe fitting", "CPVC"];

    expect(workerMatchesSkills(skills, [], "all")).toBe(true);
    expect(workerMatchesSkills([], ["CPVC"], "all")).toBe(false);
    expect(workerMatchesSkills(skills, ["cpvc", "Pipe Fitting"], "all")).toBe(true);
    expect(workerMatchesSkills(skills, ["CPVC", "MCB panel"], "all")).toBe(false);
    expect(workerMatchesSkills(skills, ["CPVC", "MCB panel"], "any")).toBe(true);
    expect(workerMatchesSkills(skills, ["MCB panel", "door framing"], "any")).toBe(false);
  });

  it("filters facets, prunes unavailable skills on trade switch, and orders matched skills first", () => {
    const workers = buildSeedWorkers();
    const facets = extractSkillFacets(workers, "all");
    const waterMatches = filterSkillFacets(facets, "WATERPROOF");

    expect(waterMatches.length).toBeGreaterThanOrEqual(1);
    expect(waterMatches.every((f) => f.normalizedKey.includes("waterproof"))).toBe(true);
    expect(filterSkillFacets(facets, "   ")).toHaveLength(facets.length);

    const plumberFacets = extractSkillFacets(workers, "plumber");
    const electricianFacets = extractSkillFacets(workers, "electrician");
    const pruned = pruneUnavailableSkills(
      [plumberFacets[0]!.skill, electricianFacets[0]!.skill],
      electricianFacets
    );
    expect(pruned).toEqual([electricianFacets[0]!.skill]);
    expect(pruneUnavailableSkills([], electricianFacets)).toEqual([]);

    const ordered = orderWorkerSkillsForDisplay(
      ["skill a", "skill b", "skill c", "CPVC"],
      ["cpvc"],
      2
    );
    expect(ordered).toHaveLength(2);
    expect(ordered[0]!.skill).toBe("CPVC");
    expect(ordered[0]!.matched).toBe(true);
    expect(ordered[1]!.matched).toBe(false);
  });
});
