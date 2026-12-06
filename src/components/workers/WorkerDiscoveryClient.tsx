"use client";

import React from "react";
import dynamic from "next/dynamic";
import { useLocale } from "next-intl";
import { DiscoverySearchBar } from "@/components/workers/DiscoverySearchBar";
import { SmartMatchResults } from "@/components/workers/SmartMatchResults";
import { useWorkerDiscovery } from "@/components/workers/useWorkerDiscovery";
import { WorkerCompareDialog } from "@/components/workers/WorkerCompareDialog";
import { WorkerProfileCard } from "@/components/workers/WorkerProfileCard";
import { Button, Card, SkeletonBlock } from "@/components/ui/Primitives";
import type { LocaleCode, TradeType, WorkerProfile } from "@/lib/types";

const DynamicWorkerMap = dynamic(() => import("./WorkerMap"), {
  ssr: false,
  loading: () => <SkeletonBlock className="h-[380px] w-full" />,
});

export function WorkerDiscoveryClient({
  initialWorkers,
  initialTrade = "all",
}: {
  initialWorkers: WorkerProfile[];
  initialTrade?: TradeType | "all";
}) {
  const locale = useLocale() as LocaleCode;
  const state = useWorkerDiscovery({ initialWorkers, initialTrade });

  return (
    <div className="space-y-6">
      <DiscoverySearchBar
        semanticQuery={state.semanticQuery}
        setSemanticQuery={state.setSemanticQuery}
        matching={state.matching}
        hasSmartMatches={Boolean(state.smartMatches)}
        onSubmitSearch={(e) => {
          e.preventDefault();
          void state.runSemanticSearch();
        }}
        onClearSmartMatches={() => {
          state.setSmartMatches(null);
          state.setSemanticQuery("");
        }}
        trade={state.trade}
        onTradeChange={state.handleTradeChange}
        city={state.city}
        onCityChange={(nextCity) => {
          state.setCity(nextCity);
          state.setUserLocation(null);
        }}
        availability={state.availability}
        setAvailability={state.setAvailability}
        minTrust={state.minTrust}
        setMinTrust={state.setMinTrust}
        minExp={state.minExp}
        setMinExp={state.setMinExp}
        minRating={state.minRating}
        setMinRating={state.setMinRating}
        maxKm={state.maxKm}
        setMaxKm={state.setMaxKm}
        geoNotice={state.geoNotice}
        onNearMe={() => void state.handleNearMe()}
        skillsOpen={state.skillsOpen}
        setSkillsOpen={(updater) => state.setSkillsOpen(updater)}
        skillFacets={state.skillFacets}
        selectedSkills={state.selectedSkills}
        skillMatchMode={state.skillMatchMode}
        setSkillMatchMode={state.setSkillMatchMode}
        onToggleSkill={state.toggleSkill}
        onClearSkills={() => state.setSelectedSkills([])}
        compareCount={state.compareCodes.length}
        onOpenCompare={() => state.setCompareOpen(true)}
        viewMode={state.viewMode}
        setViewMode={state.setViewMode}
      />

      <div
        data-testid="discovery-results-summary"
        className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-[var(--ks-text-secondary)] tabular-nums"
      >
        <span>
          Showing{" "}
          <strong className="font-extrabold text-[var(--ks-text-primary)]">
            {state.filteredWorkers.length}
          </strong>{" "}
          of {initialWorkers.length} verified workers
        </span>
        {state.hasActiveFilters && (
          <button
            type="button"
            onClick={state.resetAllFilters}
            className="font-bold text-[var(--ks-saffron-strong)] underline-offset-2 hover:underline"
          >
            Reset all filters
          </button>
        )}
      </div>

      {state.smartMatches && <SmartMatchResults matches={state.smartMatches} />}

      {state.viewMode === "map" ? (
        <DynamicWorkerMap
          workers={state.filteredWorkers.map((x) => x.worker)}
          center={state.refPoint}
        />
      ) : state.filteredWorkers.length === 0 ? (
        <Card className="space-y-3 py-10 text-center">
          <p className="text-base font-extrabold text-[var(--ks-text-primary)]">
            No workers match your current filters
          </p>
          <p className="mx-auto max-w-md text-sm text-[var(--ks-text-secondary)]">
            {state.selectedSkills.length > 1 && state.skillMatchMode === "all"
              ? "Try switching sub-skills to 'Match any' or removing a skill filter to broaden results."
              : "Try clearing one or more filters to discover more verified workers."}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            {state.selectedSkills.length > 1 && state.skillMatchMode === "all" && (
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={() => state.setSkillMatchMode("any")}
              >
                Switch to Match Any Skill
              </Button>
            )}
            <Button type="button" size="sm" variant="outline" onClick={state.resetAllFilters}>
              Reset All Filters
            </Button>
          </div>
        </Card>
      ) : (
        <div data-testid="worker-discovery-grid" className="ks-worker-grid">
          {state.filteredWorkers.map(({ worker, distanceKm }) => (
            <WorkerProfileCard
              key={worker.id}
              worker={worker}
              distanceKm={distanceKm}
              locale={locale}
              selectedSkills={state.selectedSkills}
              isCompared={state.compareCodes.includes(worker.workerCode)}
              onToggleCompare={state.toggleCompare}
            />
          ))}
        </div>
      )}

      <WorkerCompareDialog
        open={state.compareOpen}
        onClose={() => state.setCompareOpen(false)}
        workers={state.comparedWorkers}
        locale={locale}
      />
    </div>
  );
}
