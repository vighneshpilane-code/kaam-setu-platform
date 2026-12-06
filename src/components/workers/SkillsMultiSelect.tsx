"use client";

import React, { useMemo, useState } from "react";
import { Check, ChevronDown, ChevronUp, Search, SlidersHorizontal, X } from "lucide-react";
import {
  filterSkillFacets,
  normalizeSkillKey,
  type SkillFacet,
  type SkillMatchMode,
} from "@/lib/workers/skills-filter";

export function SkillsMultiSelectTrigger({
  open,
  selectedCount,
  availableCount,
  onToggleOpen,
}: {
  open: boolean;
  selectedCount: number;
  availableCount: number;
  onToggleOpen: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onToggleOpen}
      aria-expanded={open}
      aria-controls="skills-multiselect-panel"
      className={`ks-touch-target inline-flex items-center justify-between gap-2 whitespace-nowrap rounded-xl border px-3.5 text-sm font-semibold transition-colors ${
        selectedCount > 0 || open
          ? "border-[var(--ks-teal)] bg-[var(--ks-teal-soft)] text-[var(--ks-teal-strong)]"
          : "border-[var(--ks-border)] bg-[var(--ks-bg-card)] text-[var(--ks-text-primary)] hover:bg-[var(--ks-bg-subtle)]"
      }`}
    >
      <span className="inline-flex items-center gap-2">
        <SlidersHorizontal className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span className="tabular-nums">
          {selectedCount > 0
            ? `Skills (${selectedCount})`
            : `Skills (${availableCount})`}
        </span>
      </span>
      {open ? (
        <ChevronUp className="h-4 w-4 shrink-0" aria-hidden="true" />
      ) : (
        <ChevronDown className="h-4 w-4 shrink-0" aria-hidden="true" />
      )}
    </button>
  );
}

export function SkillsMultiSelectPanel({
  facets,
  selectedSkills,
  matchMode,
  tradeLabel,
  onToggleSkill,
  onChangeMatchMode,
  onClear,
  onClose,
}: {
  facets: SkillFacet[];
  selectedSkills: string[];
  matchMode: SkillMatchMode;
  tradeLabel: string;
  onToggleSkill: (skill: string) => void;
  onChangeMatchMode: (mode: SkillMatchMode) => void;
  onClear: () => void;
  onClose: () => void;
}) {
  const [search, setSearch] = useState("");

  const selectedKeySet = useMemo(
    () => new Set(selectedSkills.map(normalizeSkillKey)),
    [selectedSkills]
  );

  const visibleFacets = useMemo(
    () => filterSkillFacets(facets, search),
    [facets, search]
  );

  return (
    <div
      id="skills-multiselect-panel"
      data-testid="skills-multiselect-panel"
      className="mt-3 space-y-3 rounded-2xl border border-[var(--ks-border)] bg-[var(--ks-bg-subtle)]/70 p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-extrabold text-[var(--ks-text-primary)]">
            Filter by specific sub-skills{" "}
            <span className="font-semibold capitalize text-[var(--ks-text-secondary)]">
              ({tradeLabel})
            </span>
          </p>
          <p className="text-xs text-[var(--ks-text-secondary)]">
            Select one or more skills to drill down beyond the primary trade.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Skill match mode"
            className="inline-flex items-center rounded-lg border border-[var(--ks-border)] bg-[var(--ks-bg-card)] p-0.5"
          >
            <button
              type="button"
              onClick={() => onChangeMatchMode("all")}
              aria-pressed={matchMode === "all"}
              className={`min-h-[36px] whitespace-nowrap rounded-md px-3 text-xs font-bold transition-colors ${
                matchMode === "all"
                  ? "bg-[var(--ks-teal)] text-white"
                  : "text-[var(--ks-text-secondary)] hover:text-[var(--ks-text-primary)]"
              }`}
            >
              Match all
            </button>
            <button
              type="button"
              onClick={() => onChangeMatchMode("any")}
              aria-pressed={matchMode === "any"}
              className={`min-h-[36px] whitespace-nowrap rounded-md px-3 text-xs font-bold transition-colors ${
                matchMode === "any"
                  ? "bg-[var(--ks-teal)] text-white"
                  : "text-[var(--ks-text-secondary)] hover:text-[var(--ks-text-primary)]"
              }`}
            >
              Match any
            </button>
          </div>

          {selectedSkills.length > 0 && (
            <button
              type="button"
              onClick={onClear}
              className="min-h-[38px] whitespace-nowrap rounded-lg border border-[var(--ks-border)] bg-[var(--ks-bg-card)] px-3 text-xs font-bold text-[var(--ks-text-primary)] hover:bg-[var(--ks-bg-subtle)]"
            >
              Clear skills
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            className="min-h-[38px] whitespace-nowrap rounded-lg bg-[var(--ks-ink)] px-3.5 text-xs font-bold text-white hover:opacity-90"
          >
            Done
          </button>
        </div>
      </div>

      {/* Sub-skill search box */}
      <div className="relative">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ks-text-secondary)]"
          aria-hidden="true"
        />
        <input
          type="search"
          aria-label="Search sub-skills"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search sub-skills (e.g. bathroom waterproofing, CPVC, MCB panel, modular kitchen)..."
          className="min-h-[42px] w-full rounded-xl border border-[var(--ks-border)] bg-[var(--ks-bg-card)] pl-9 pr-3 text-sm"
        />
      </div>

      {/* Multi-select sub-skill options */}
      {visibleFacets.length === 0 ? (
        <p className="py-3 text-center text-xs font-semibold text-[var(--ks-text-secondary)]">
          No sub-skills match &ldquo;{search}&rdquo;.
        </p>
      ) : (
        <div
          role="group"
          aria-label="Available sub-skills"
          className="grid max-h-56 grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-3"
        >
          {visibleFacets.map((facet) => {
            const isSelected = selectedKeySet.has(facet.normalizedKey);
            return (
              <button
                key={facet.normalizedKey}
                type="button"
                aria-pressed={isSelected}
                onClick={() => onToggleSkill(facet.skill)}
                className={`flex min-h-[40px] items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs font-semibold transition-colors ${
                  isSelected
                    ? "border-[var(--ks-teal)] bg-[var(--ks-teal-soft)] text-[var(--ks-teal-strong)]"
                    : "border-[var(--ks-border)] bg-[var(--ks-bg-card)] text-[var(--ks-text-primary)] hover:border-[var(--ks-saffron)]"
                }`}
              >
                <span className="flex min-w-0 items-center gap-2">
                  <span
                    aria-hidden="true"
                    className={`grid h-4 w-4 shrink-0 place-items-center rounded border ${
                      isSelected
                        ? "border-[var(--ks-teal)] bg-[var(--ks-teal)] text-white"
                        : "border-[var(--ks-border)] bg-transparent"
                    }`}
                  >
                    {isSelected && <Check className="h-3 w-3" />}
                  </span>
                  <span className="truncate">{facet.skill}</span>
                </span>
                <span className="shrink-0 font-mono text-[11px] text-[var(--ks-text-secondary)] tabular-nums">
                  {facet.count}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function ActiveSkillsBar({
  selectedSkills,
  matchMode,
  onRemoveSkill,
  onClear,
}: {
  selectedSkills: string[];
  matchMode: SkillMatchMode;
  onRemoveSkill: (skill: string) => void;
  onClear: () => void;
}) {
  if (selectedSkills.length === 0) return null;

  return (
    <div
      data-testid="active-skills-bar"
      className="mt-3 flex flex-wrap items-center gap-2 border-t border-[var(--ks-border)] pt-3"
    >
      <span className="text-xs font-bold text-[var(--ks-text-secondary)]">
        Active skills ({matchMode === "all" ? "match all" : "match any"}):
      </span>
      {selectedSkills.map((skill) => (
        <button
          key={normalizeSkillKey(skill)}
          type="button"
          onClick={() => onRemoveSkill(skill)}
          aria-label={`Remove skill filter ${skill}`}
          className="inline-flex min-h-[34px] items-center gap-1.5 whitespace-nowrap rounded-lg border border-[var(--ks-teal)]/40 bg-[var(--ks-teal-soft)] px-2.5 text-xs font-bold text-[var(--ks-teal-strong)] transition-colors hover:border-[var(--ks-teal)]"
        >
          <span>{skill}</span>
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      ))}
      <button
        type="button"
        onClick={onClear}
        className="ml-auto text-xs font-bold text-[var(--ks-saffron-strong)] underline-offset-2 hover:underline"
      >
        Clear skills
      </button>
    </div>
  );
}
