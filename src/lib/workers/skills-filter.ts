import type { TradeType, WorkerProfile } from "@/lib/types";

export type SkillMatchMode = "all" | "any";

export interface SkillFacet {
  skill: string;
  normalizedKey: string;
  count: number;
  trades: TradeType[];
}

export function normalizeSkillKey(skill: string): string {
  return skill.trim().toLowerCase().replace(/\s+/g, " ");
}

/**
 * Extracts unique, normalized sub-skill facets from workers, optionally scoped to a primary trade.
 * Sorted by worker frequency descending, then alphabetically.
 */
export function extractSkillFacets(
  workers: Pick<WorkerProfile, "primaryTrade" | "skills">[],
  tradeFilter: TradeType | "all" = "all"
): SkillFacet[] {
  const scoped =
    tradeFilter === "all"
      ? workers
      : workers.filter((w) => w.primaryTrade === tradeFilter);

  const map = new Map<
    string,
    { skill: string; count: number; trades: Set<TradeType> }
  >();

  for (const worker of scoped) {
    const seenOnWorker = new Set<string>();
    for (const raw of worker.skills) {
      const trimmed = raw.trim();
      if (!trimmed) continue;
      const key = normalizeSkillKey(trimmed);
      if (seenOnWorker.has(key)) continue;
      seenOnWorker.add(key);

      const existing = map.get(key);
      if (existing) {
        existing.count += 1;
        existing.trades.add(worker.primaryTrade);
      } else {
        map.set(key, {
          skill: trimmed,
          count: 1,
          trades: new Set([worker.primaryTrade]),
        });
      }
    }
  }

  return Array.from(map.entries())
    .map(([normalizedKey, entry]) => ({
      skill: entry.skill,
      normalizedKey,
      count: entry.count,
      trades: Array.from(entry.trades).sort(),
    }))
    .sort((a, b) => {
      if (b.count !== a.count) return b.count - a.count;
      return a.skill.localeCompare(b.skill);
    });
}

/**
 * Filters available skill facets by a user search query.
 */
export function filterSkillFacets(
  facets: SkillFacet[],
  query: string
): SkillFacet[] {
  const q = normalizeSkillKey(query);
  if (!q) return facets;
  return facets.filter((f) => f.normalizedKey.includes(q));
}

/**
 * Returns true if a worker's skills satisfy the selected sub-skills under the given match mode.
 * - "all": worker must have every selected skill (strict drill-down)
 * - "any": worker must have at least one selected skill
 */
export function workerMatchesSkills(
  workerSkills: string[],
  selectedSkills: string[],
  mode: SkillMatchMode = "all"
): boolean {
  if (selectedSkills.length === 0) return true;

  const workerKeySet = new Set(
    workerSkills.map(normalizeSkillKey).filter(Boolean)
  );
  const selectedKeys = selectedSkills.map(normalizeSkillKey).filter(Boolean);
  if (selectedKeys.length === 0) return true;

  if (mode === "any") {
    return selectedKeys.some((key) => workerKeySet.has(key));
  }
  return selectedKeys.every((key) => workerKeySet.has(key));
}

/**
 * Keeps only selected skills that still appear in the current trade's available facets.
 */
export function pruneUnavailableSkills(
  selectedSkills: string[],
  availableFacets: SkillFacet[]
): string[] {
  if (selectedSkills.length === 0) return [];
  const availableSet = new Set(availableFacets.map((f) => f.normalizedKey));
  return selectedSkills.filter((sk) => availableSet.has(normalizeSkillKey(sk)));
}

/**
 * Orders a worker's skills so any skills matching active filters are shown first.
 */
export function orderWorkerSkillsForDisplay(
  workerSkills: string[],
  selectedSkills: string[],
  limit = 3
): Array<{ skill: string; matched: boolean }> {
  const selectedSet = new Set(selectedSkills.map(normalizeSkillKey));
  const annotated = workerSkills.map((skill) => ({
    skill,
    matched: selectedSet.has(normalizeSkillKey(skill)),
  }));
  annotated.sort((a, b) => Number(b.matched) - Number(a.matched));
  return annotated.slice(0, Math.max(limit, selectedSkills.length));
}
