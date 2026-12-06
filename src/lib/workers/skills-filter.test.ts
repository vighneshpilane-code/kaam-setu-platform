import test from "node:test";
import assert from "node:assert/strict";
import { buildSeedWorkers } from "../demo/seed-data";
import {
  extractSkillFacets,
  filterSkillFacets,
  orderWorkerSkillsForDisplay,
  pruneUnavailableSkills,
  workerMatchesSkills,
} from "./skills-filter";

test("extractSkillFacets aggregates counts and scopes by primary trade", () => {
  const workers = buildSeedWorkers();
  const allFacets = extractSkillFacets(workers, "all");
  const plumberFacets = extractSkillFacets(workers, "plumber");

  assert.ok(allFacets.length > plumberFacets.length);
  assert.ok(plumberFacets.length > 0);
  for (const facet of plumberFacets) {
    assert.deepEqual(facet.trades, ["plumber"]);
    assert.ok(facet.count >= 1);
  }

  // Verify descending count order
  for (let i = 1; i < allFacets.length; i += 1) {
    assert.ok(allFacets[i - 1]!.count >= allFacets[i]!.count);
  }
});

test("workerMatchesSkills supports both 'all' (AND) and 'any' (OR) modes case-insensitively", () => {
  const skills = ["bathroom waterproofing", "pipe fitting", "CPVC"];

  assert.equal(workerMatchesSkills(skills, [], "all"), true);
  assert.equal(workerMatchesSkills(skills, ["cpvc", "Pipe Fitting"], "all"), true);
  assert.equal(workerMatchesSkills(skills, ["CPVC", "MCB panel"], "all"), false);
  assert.equal(workerMatchesSkills(skills, ["CPVC", "MCB panel"], "any"), true);
  assert.equal(workerMatchesSkills(skills, ["MCB panel", "door framing"], "any"), false);
});

test("filterSkillFacets matches substrings case-insensitively", () => {
  const facets = extractSkillFacets(buildSeedWorkers(), "all");
  const waterMatches = filterSkillFacets(facets, "WATERPROOF");

  assert.ok(waterMatches.length >= 1);
  assert.ok(waterMatches.every((f) => f.normalizedKey.includes("waterproof")));
  assert.equal(filterSkillFacets(facets, "   ").length, facets.length);
});

test("pruneUnavailableSkills drops skills outside the newly selected trade", () => {
  const workers = buildSeedWorkers();
  const plumberFacets = extractSkillFacets(workers, "plumber");
  const electricianFacets = extractSkillFacets(workers, "electrician");

  const plumberSkill = plumberFacets[0]!.skill;
  const electricianSkill = electricianFacets[0]!.skill;

  const pruned = pruneUnavailableSkills(
    [plumberSkill, electricianSkill],
    electricianFacets
  );
  assert.deepEqual(pruned, [electricianSkill]);
});

test("orderWorkerSkillsForDisplay surfaces matched skills first", () => {
  const ordered = orderWorkerSkillsForDisplay(
    ["skill a", "skill b", "skill c", "CPVC"],
    ["cpvc"],
    2
  );

  assert.equal(ordered[0]!.skill, "CPVC");
  assert.equal(ordered[0]!.matched, true);
  assert.equal(ordered[1]!.matched, false);
});
