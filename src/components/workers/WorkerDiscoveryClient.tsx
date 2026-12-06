"use client";

import React, { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { useLocale } from "next-intl";
import { Compass, List, MapPin, Scale, Search, ShieldCheck, Sparkles, Star } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { TradeIcon } from "@/components/icons/TradeIcons";
import {
  ActiveSkillsBar,
  SkillsMultiSelectPanel,
  SkillsMultiSelectTrigger,
} from "@/components/workers/SkillsMultiSelect";
import { Badge, Button, Card, NativeDialog, SkeletonBlock } from "@/components/ui/Primitives";
import { formatInr } from "@/lib/format";
import { haversineDistanceKm, resolveCoordinates } from "@/lib/geo/distance";
import { requestCurrentLocation } from "@/lib/web/capabilities";
import { secureFetch } from "@/lib/web/secure-fetch";
import {
  extractSkillFacets,
  normalizeSkillKey,
  orderWorkerSkillsForDisplay,
  pruneUnavailableSkills,
  workerMatchesSkills,
  type SkillMatchMode,
} from "@/lib/workers/skills-filter";
import { TRADES, type LocaleCode, type TradeType, type WorkerProfile } from "@/lib/types";

const DynamicWorkerMap = dynamic(() => import("./WorkerMap"), {
  ssr: false,
  loading: () => <SkeletonBlock className="h-[380px] w-full" />,
});

interface SmartMatchHit {
  worker: WorkerProfile;
  distanceKm: number;
  totalScore: number;
  breakdown: {
    semanticPct: number;
    distancePct: number;
    availabilityPct: number;
    trustPct: number;
    ratingPct: number;
  };
  whyMatch: string;
}

export function WorkerDiscoveryClient({
  initialWorkers,
  initialTrade = "all",
}: {
  initialWorkers: WorkerProfile[];
  initialTrade?: TradeType | "all";
}) {
  const locale = useLocale() as LocaleCode;
  const [trade, setTrade] = useState<TradeType | "all">(initialTrade);
  const [selectedSkills, setSelectedSkills] = useState<string[]>([]);
  const [skillMatchMode, setSkillMatchMode] = useState<SkillMatchMode>("all");
  const [skillsOpen, setSkillsOpen] = useState<boolean>(false);
  const [city, setCity] = useState<string>("all");
  const [availability, setAvailability] = useState<string>("all");
  const [minTrust, setMinTrust] = useState<number>(0);
  const [minExp, setMinExp] = useState<number>(0);
  const [minRating, setMinRating] = useState<number>(0);
  const [maxKm, setMaxKm] = useState<number>(50);
  const [viewMode, setViewMode] = useState<"list" | "map">("list");
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [geoNotice, setGeoNotice] = useState<string | null>(null);

  const [semanticQuery, setSemanticQuery] = useState("");
  const [matching, setMatching] = useState(false);
  const [smartMatches, setSmartMatches] = useState<SmartMatchHit[] | null>(null);
  const [compareCodes, setCompareCodes] = useState<string[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);

  const skillFacets = useMemo(
    () => extractSkillFacets(initialWorkers, trade),
    [initialWorkers, trade]
  );

  const handleTradeChange = (nextTrade: TradeType | "all") => {
    setTrade(nextTrade);
    const nextFacets = extractSkillFacets(initialWorkers, nextTrade);
    setSelectedSkills((prev) => pruneUnavailableSkills(prev, nextFacets));
  };

  const toggleSkill = (skill: string) => {
    const key = normalizeSkillKey(skill);
    setSelectedSkills((prev) => {
      const exists = prev.some((s) => normalizeSkillKey(s) === key);
      if (exists) return prev.filter((s) => normalizeSkillKey(s) !== key);
      return [...prev, skill];
    });
  };

  const resetAllFilters = () => {
    setTrade("all");
    setSelectedSkills([]);
    setSkillMatchMode("all");
    setCity("all");
    setAvailability("all");
    setMinTrust(0);
    setMinExp(0);
    setMinRating(0);
    setMaxKm(50);
    setUserLocation(null);
    setGeoNotice(null);
  };

  const hasActiveFilters =
    trade !== "all" ||
    selectedSkills.length > 0 ||
    city !== "all" ||
    availability !== "all" ||
    minTrust > 0 ||
    minExp > 0 ||
    minRating > 0 ||
    userLocation !== null;

  const refPoint = useMemo(() => {
    if (userLocation) return userLocation;
    if (city !== "all") return resolveCoordinates(city);
    return null;
  }, [userLocation, city]);

  const filteredWorkers = useMemo(() => {
    return initialWorkers
      .map((w) => ({
        worker: w,
        distanceKm: refPoint ? haversineDistanceKm(refPoint, { lat: w.lat, lng: w.lng }) : null,
      }))
      .filter(({ worker, distanceKm }) => {
        if (trade !== "all" && worker.primaryTrade !== trade) return false;
        if (!workerMatchesSkills(worker.skills, selectedSkills, skillMatchMode)) return false;
        if (city !== "all" && worker.city.toLowerCase() !== city.toLowerCase()) return false;
        if (availability !== "all" && worker.availability !== availability) return false;
        if (worker.trustScore < minTrust) return false;
        if (worker.yearsExperience < minExp) return false;
        if (worker.avgRating < minRating) return false;
        if (distanceKm !== null && distanceKm > maxKm) return false;
        return true;
      })
      .sort((a, b) => b.worker.trustScore - a.worker.trustScore);
  }, [
    initialWorkers,
    trade,
    selectedSkills,
    skillMatchMode,
    city,
    availability,
    minTrust,
    minExp,
    minRating,
    maxKm,
    refPoint,
  ]);

  const handleSemanticSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!semanticQuery.trim()) {
      setSmartMatches(null);
      return;
    }
    setMatching(true);
    try {
      const res = await secureFetch("/api/workers/match", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: semanticQuery,
          trade,
          refLat: userLocation?.lat,
          refLng: userLocation?.lng,
          maxDistanceKm: maxKm,
          limit: 5,
        }),
      });
      const json = (await res.json()) as { matches?: SmartMatchHit[] };
      if (json.matches) setSmartMatches(json.matches);
    } finally {
      setMatching(false);
    }
  };

  const handleNearMe = async () => {
    setGeoNotice("Requesting GPS permission...");
    const loc = await requestCurrentLocation();
    if (loc) {
      setUserLocation({ lat: loc.lat, lng: loc.lng });
      setCity("all");
      setGeoNotice(
        `Using live GPS (${loc.lat.toFixed(3)}, ${loc.lng.toFixed(3)}) within ${maxKm} km`
      );
    } else {
      setCity("Pune");
      setGeoNotice("GPS denied or unavailable — fell back to manual Pune area filter.");
    }
  };

  const toggleCompare = (code: string) => {
    setCompareCodes((prev) => {
      if (prev.includes(code)) return prev.filter((c) => c !== code);
      if (prev.length >= 3) return [...prev.slice(1), code];
      return [...prev, code];
    });
  };

  const comparedWorkers = useMemo(
    () => initialWorkers.filter((w) => compareCodes.includes(w.workerCode)),
    [initialWorkers, compareCodes]
  );

  return (
    <div className="space-y-6">
      <Card className="border-2 border-[var(--ks-teal)]/30">
        <form onSubmit={handleSemanticSearch} className="space-y-3">
          <label
            htmlFor="semantic-search"
            className="flex items-center gap-2 text-base font-extrabold"
          >
            <Sparkles className="h-5 w-5 text-[var(--ks-saffron)]" aria-hidden="true" />
            AI Semantic Search & Top-5 Smart Match
          </label>
          <div className="flex flex-wrap gap-2">
            <input
              id="semantic-search"
              type="search"
              value={semanticQuery}
              onChange={(e) => setSemanticQuery(e.target.value)}
              placeholder='Try: "someone who fixes bathroom leaks near Hadapsar"'
              className="ks-touch-target min-w-[240px] flex-1 rounded-xl border border-[var(--ks-border)] bg-[var(--ks-bg-card)] px-3.5 text-sm"
            />
            <Button type="submit" disabled={matching}>
              <Search className="h-4 w-4" aria-hidden="true" />
              {matching ? "Matching..." : "Smart Match"}
            </Button>
            {smartMatches && (
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setSmartMatches(null);
                  setSemanticQuery("");
                }}
              >
                Clear AI Match
              </Button>
            )}
          </div>
          <div className="flex flex-wrap gap-2 text-xs">
            {[
              "someone who fixes bathroom leaks near Hadapsar",
              "MCB inverter electrician in Wakad Pune",
              "modular kitchen carpenter Andheri Mumbai",
            ].map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => setSemanticQuery(q)}
                className="rounded-full border border-[var(--ks-border)] bg-[var(--ks-bg-subtle)] px-3 py-1 font-semibold hover:border-[var(--ks-saffron)]"
              >
                {q}
              </button>
            ))}
          </div>
        </form>

        <div className="mt-4 grid gap-3 border-t border-[var(--ks-border)] pt-4 sm:grid-cols-3 lg:grid-cols-6">
          <select
            aria-label="Filter by trade"
            value={trade}
            onChange={(e) => handleTradeChange(e.target.value as TradeType | "all")}
            className="ks-touch-target rounded-xl border border-[var(--ks-border)] bg-[var(--ks-bg-card)] px-3 text-sm capitalize"
          >
            <option value="all">All Trades</option>
            {TRADES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by city"
            value={city}
            onChange={(e) => {
              setCity(e.target.value);
              setUserLocation(null);
            }}
            className="ks-touch-target rounded-xl border border-[var(--ks-border)] bg-[var(--ks-bg-card)] px-3 text-sm"
          >
            <option value="all">All 6 Cities</option>
            <option value="Pune">Pune</option>
            <option value="Mumbai">Mumbai</option>
            <option value="Nagpur">Nagpur</option>
            <option value="Delhi">Delhi</option>
            <option value="Bengaluru">Bengaluru</option>
            <option value="Lucknow">Lucknow</option>
          </select>

          <select
            aria-label="Filter by availability"
            value={availability}
            onChange={(e) => setAvailability(e.target.value)}
            className="ks-touch-target rounded-xl border border-[var(--ks-border)] bg-[var(--ks-bg-card)] px-3 text-sm"
          >
            <option value="all">Any Availability</option>
            <option value="available">Available Now</option>
            <option value="busy">Busy</option>
          </select>

          <select
            aria-label="Minimum Trust Score"
            value={minTrust}
            onChange={(e) => setMinTrust(Number(e.target.value))}
            className="ks-touch-target rounded-xl border border-[var(--ks-border)] bg-[var(--ks-bg-card)] px-3 text-sm"
          >
            <option value={0}>Any Trust Score</option>
            <option value={60}>Trust 60+</option>
            <option value={80}>Trusted Pro (80+)</option>
          </select>

          <select
            aria-label="Minimum Experience"
            value={minExp}
            onChange={(e) => setMinExp(Number(e.target.value))}
            className="ks-touch-target rounded-xl border border-[var(--ks-border)] bg-[var(--ks-bg-card)] px-3 text-sm"
          >
            <option value={0}>Any Experience</option>
            <option value={5}>5+ yrs</option>
            <option value={10}>10+ yrs</option>
          </select>

          <select
            aria-label="Minimum Rating & Distance"
            value={minRating}
            onChange={(e) => setMinRating(Number(e.target.value))}
            className="ks-touch-target rounded-xl border border-[var(--ks-border)] bg-[var(--ks-bg-card)] px-3 text-sm"
          >
            <option value={0}>Any Rating</option>
            <option value={4.5}>4.5★ & above</option>
          </select>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <SkillsMultiSelectTrigger
              open={skillsOpen}
              selectedCount={selectedSkills.length}
              availableCount={skillFacets.length}
              onToggleOpen={() => setSkillsOpen((prev) => !prev)}
            />
            <Button type="button" size="sm" variant="outline" onClick={handleNearMe}>
              <Compass className="h-4 w-4 text-[var(--ks-teal)]" aria-hidden="true" />
              Workers Near Me
            </Button>
            <label className="flex items-center gap-2 text-xs font-bold">
              Max km: {maxKm}
              <input
                type="range"
                min={5}
                max={100}
                step={5}
                value={maxKm}
                onChange={(e) => setMaxKm(Number(e.target.value))}
              />
            </label>
            {geoNotice && (
              <span className="text-xs font-semibold text-[var(--ks-teal)]">{geoNotice}</span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {compareCodes.length > 0 && (
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={() => setCompareOpen(true)}
              >
                <Scale className="h-4 w-4" aria-hidden="true" />
                Compare ({compareCodes.length}/3)
              </Button>
            )}
            <Button
              type="button"
              size="sm"
              variant={viewMode === "list" ? "primary" : "outline"}
              onClick={() => setViewMode("list")}
            >
              <List className="h-4 w-4" aria-hidden="true" />
              List
            </Button>
            <Button
              type="button"
              size="sm"
              variant={viewMode === "map" ? "primary" : "outline"}
              onClick={() => setViewMode("map")}
            >
              <MapPin className="h-4 w-4" aria-hidden="true" />
              Map
            </Button>
          </div>
        </div>

        <ActiveSkillsBar
          selectedSkills={selectedSkills}
          matchMode={skillMatchMode}
          onRemoveSkill={toggleSkill}
          onClear={() => setSelectedSkills([])}
        />

        {skillsOpen && (
          <SkillsMultiSelectPanel
            facets={skillFacets}
            selectedSkills={selectedSkills}
            matchMode={skillMatchMode}
            tradeLabel={trade === "all" ? "all trades" : trade}
            onToggleSkill={toggleSkill}
            onChangeMatchMode={setSkillMatchMode}
            onClear={() => setSelectedSkills([])}
            onClose={() => setSkillsOpen(false)}
          />
        )}
      </Card>

      <div
        data-testid="discovery-results-summary"
        className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-[var(--ks-text-secondary)] tabular-nums"
      >
        <span>
          Showing{" "}
          <strong className="font-extrabold text-[var(--ks-text-primary)]">
            {filteredWorkers.length}
          </strong>{" "}
          of {initialWorkers.length} verified workers
        </span>
        {hasActiveFilters && (
          <button
            type="button"
            onClick={resetAllFilters}
            className="font-bold text-[var(--ks-saffron-strong)] underline-offset-2 hover:underline"
          >
            Reset all filters
          </button>
        )}
      </div>

      {smartMatches && (
        <section aria-labelledby="smart-match-heading" className="space-y-3">
          <h2
            id="smart-match-heading"
            className="text-xl font-extrabold text-[var(--ks-teal-strong)]"
          >
            Top {smartMatches.length} AI Smart Matches
          </h2>
          <div className="grid gap-3">
            {smartMatches.map((m, idx) => (
              <Card key={m.worker.id} className="border-2 border-[var(--ks-saffron)]/40">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <Badge tone="saffron">
                        #{idx + 1} Match · {m.totalScore}%
                      </Badge>
                      <Badge tone="teal">Trust {m.worker.trustScore}/100</Badge>
                    </div>
                    <h3 className="mt-1 text-lg font-extrabold">{m.worker.displayName}</h3>
                    <p className="text-sm font-semibold text-[var(--ks-teal)]">
                      Why this match: {m.whyMatch}
                    </p>
                  </div>
                  <Link
                    href={`/workers/${m.worker.workerCode}`}
                    className="ks-touch-target inline-flex items-center rounded-xl bg-[var(--ks-saffron)] px-4 text-sm font-bold text-white"
                  >
                    Open Passport
                  </Link>
                </div>
                <div className="mt-3 grid grid-cols-5 gap-2 text-center text-[11px] font-bold">
                  <div className="rounded-lg bg-[var(--ks-bg-subtle)] p-1.5">
                    Semantic {m.breakdown.semanticPct}%
                  </div>
                  <div className="rounded-lg bg-[var(--ks-bg-subtle)] p-1.5">
                    Proximity {m.breakdown.distancePct}%
                  </div>
                  <div className="rounded-lg bg-[var(--ks-bg-subtle)] p-1.5">
                    Avail {m.breakdown.availabilityPct}%
                  </div>
                  <div className="rounded-lg bg-[var(--ks-bg-subtle)] p-1.5">
                    Trust {m.breakdown.trustPct}%
                  </div>
                  <div className="rounded-lg bg-[var(--ks-bg-subtle)] p-1.5">
                    Rating {m.breakdown.ratingPct}%
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </section>
      )}

      {viewMode === "map" ? (
        <DynamicWorkerMap workers={filteredWorkers.map((x) => x.worker)} center={refPoint} />
      ) : filteredWorkers.length === 0 ? (
        <Card className="space-y-3 py-10 text-center">
          <p className="text-base font-extrabold text-[var(--ks-text-primary)]">
            No workers match your current filters
          </p>
          <p className="mx-auto max-w-md text-sm text-[var(--ks-text-secondary)]">
            {selectedSkills.length > 1 && skillMatchMode === "all"
              ? "Try switching sub-skills to 'Match any' or removing a skill filter to broaden results."
              : "Try clearing one or more filters to discover more verified workers."}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            {selectedSkills.length > 1 && skillMatchMode === "all" && (
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={() => setSkillMatchMode("any")}
              >
                Switch to Match Any Skill
              </Button>
            )}
            <Button type="button" size="sm" variant="outline" onClick={resetAllFilters}>
              Reset All Filters
            </Button>
          </div>
        </Card>
      ) : (
        <div data-testid="worker-discovery-grid" className="ks-worker-grid">
          {filteredWorkers.map(({ worker, distanceKm }) => {
            const displaySkills = orderWorkerSkillsForDisplay(worker.skills, selectedSkills, 3);
            return (
              <article key={worker.id} className="ks-card-container">
                <div className="ks-card-inner">
                  <div className="ks-card-header">
                    <div className="flex items-center gap-3">
                      <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-[var(--ks-saffron-soft)] text-[var(--ks-saffron-strong)]">
                        <TradeIcon trade={worker.primaryTrade} size={24} />
                      </div>
                      <div>
                        <h3 className="text-base font-extrabold">{worker.displayName}</h3>
                        <p className="text-xs font-semibold capitalize text-[var(--ks-text-secondary)]">
                          {worker.primaryTrade} · {worker.area}, {worker.city}
                          {distanceKm !== null ? ` (${distanceKm.toFixed(1)} km)` : ""}
                        </p>
                      </div>
                    </div>
                    <Badge tone={worker.trustScore >= 80 ? "teal" : "saffron"}>
                      {worker.trustScore}/100
                    </Badge>
                  </div>

                  <div className="ks-card-metrics grid grid-cols-3 gap-2 rounded-xl bg-[var(--ks-bg-subtle)] p-2.5 text-center text-xs">
                    <div>
                      <span className="block text-[10px] text-[var(--ks-text-secondary)]">
                        Rate
                      </span>
                      <strong>{formatInr(worker.dailyRateInr, locale)}</strong>
                    </div>
                    <div>
                      <span className="block text-[10px] text-[var(--ks-text-secondary)]">
                        Jobs
                      </span>
                      <strong>{worker.completedJobsCount}</strong>
                    </div>
                    <div>
                      <span className="block text-[10px] text-[var(--ks-text-secondary)]">
                        Rating
                      </span>
                      <strong className="inline-flex items-center gap-0.5">
                        <Star
                          className="h-3 w-3 fill-amber-400 text-amber-500"
                          aria-hidden="true"
                        />
                        {worker.avgRating.toFixed(1)}
                      </strong>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1">
                    {worker.kycVerified && (
                      <Badge tone="success">
                        <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                        eKYC (Sim)
                      </Badge>
                    )}
                    <Badge tone="neutral">{worker.availability}</Badge>
                    {displaySkills.map(({ skill, matched }) => (
                      <Badge key={skill} tone={matched ? "teal" : "neutral"}>
                        {skill}
                      </Badge>
                    ))}
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1">
                    <label className="ks-touch-target flex cursor-pointer items-center gap-2 text-xs font-bold">
                      <input
                        type="checkbox"
                        data-compare-toggle="true"
                        checked={compareCodes.includes(worker.workerCode)}
                        onChange={() => toggleCompare(worker.workerCode)}
                        className="h-5 w-5"
                      />
                      Compare
                    </label>

                    <div className="flex gap-2">
                      <Link
                        href={`/verify/${worker.workerCode}`}
                        className="ks-touch-target inline-flex items-center rounded-xl border border-[var(--ks-border)] px-3 text-xs font-bold"
                      >
                        QR Lite
                      </Link>
                      <Link
                        href={`/workers/${worker.workerCode}`}
                        className="ks-touch-target inline-flex items-center rounded-xl bg-[var(--ks-saffron)] px-3.5 text-xs font-bold text-white"
                      >
                        Passport
                      </Link>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <NativeDialog
        open={compareOpen}
        onClose={() => setCompareOpen(false)}
        title={`Compare Workers (${comparedWorkers.length}/3)`}
      >
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--ks-border)]">
                <th className="p-2">Metric</th>
                {comparedWorkers.map((w) => (
                  <th key={w.id} className="p-2 font-extrabold">
                    {w.displayName}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr className="border-b border-[var(--ks-border)]">
                <td className="p-2 font-semibold">Trust Score</td>
                {comparedWorkers.map((w) => (
                  <td key={w.id} className="p-2 font-extrabold text-[var(--ks-teal)]">
                    {w.trustScore}/100
                  </td>
                ))}
              </tr>
              <tr className="border-b border-[var(--ks-border)]">
                <td className="p-2 font-semibold">Daily Rate</td>
                {comparedWorkers.map((w) => (
                  <td key={w.id} className="p-2">
                    {formatInr(w.dailyRateInr, locale)}/day
                  </td>
                ))}
              </tr>
              <tr className="border-b border-[var(--ks-border)]">
                <td className="p-2 font-semibold">Experience</td>
                {comparedWorkers.map((w) => (
                  <td key={w.id} className="p-2">
                    {w.yearsExperience} yrs
                  </td>
                ))}
              </tr>
              <tr className="border-b border-[var(--ks-border)]">
                <td className="p-2 font-semibold">Confirmed Jobs</td>
                {comparedWorkers.map((w) => (
                  <td key={w.id} className="p-2">
                    {w.completedJobsCount}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-2 font-semibold">Identity</td>
                {comparedWorkers.map((w) => (
                  <td key={w.id} className="p-2">
                    {w.kycVerified ? "eKYC Verified (Sim)" : "Phone Verified"}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </NativeDialog>
    </div>
  );
}
