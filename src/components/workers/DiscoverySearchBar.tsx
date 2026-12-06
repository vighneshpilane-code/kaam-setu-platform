"use client";

import React from "react";
import { useTranslations } from "next-intl";
import { Compass, List, MapPin, Scale, Search, Sparkles } from "lucide-react";
import {
  ActiveSkillsBar,
  SkillsMultiSelectPanel,
  SkillsMultiSelectTrigger,
} from "@/components/workers/SkillsMultiSelect";
import { Button, Card } from "@/components/ui/Primitives";
import type { SkillFacet, SkillMatchMode } from "@/lib/workers/skills-filter";
import { TRADES, type TradeType } from "@/lib/types";

interface DiscoverySearchBarProps {
  semanticQuery: string;
  setSemanticQuery: (value: string) => void;
  matching: boolean;
  hasSmartMatches: boolean;
  onSubmitSearch: (e: React.FormEvent) => void;
  onClearSmartMatches: () => void;
  trade: TradeType | "all";
  onTradeChange: (nextTrade: TradeType | "all") => void;
  city: string;
  onCityChange: (city: string) => void;
  availability: string;
  setAvailability: (value: string) => void;
  minTrust: number;
  setMinTrust: (value: number) => void;
  minExp: number;
  setMinExp: (value: number) => void;
  minRating: number;
  setMinRating: (value: number) => void;
  maxKm: number;
  setMaxKm: (value: number) => void;
  geoNotice: string | null;
  onNearMe: () => void;
  skillsOpen: boolean;
  setSkillsOpen: (updater: (prev: boolean) => boolean) => void;
  skillFacets: SkillFacet[];
  selectedSkills: string[];
  skillMatchMode: SkillMatchMode;
  setSkillMatchMode: (mode: SkillMatchMode) => void;
  onToggleSkill: (skill: string) => void;
  onClearSkills: () => void;
  compareCount: number;
  onOpenCompare: () => void;
  viewMode: "list" | "map";
  setViewMode: (mode: "list" | "map") => void;
}

const SAMPLE_QUERIES = [
  "someone who fixes bathroom leaks near Hadapsar",
  "MCB inverter electrician in Wakad Pune",
  "modular kitchen carpenter Andheri Mumbai",
];

export function DiscoverySearchBar(props: DiscoverySearchBarProps) {
  const t = useTranslations("discovery");
  const tTrades = useTranslations("trades");

  return (
    <Card className="border-2 border-[var(--ks-teal)]/30">
      <form onSubmit={props.onSubmitSearch} className="space-y-3">
        <label
          htmlFor="semantic-search"
          className="flex items-center gap-2 text-base font-extrabold"
        >
          <Sparkles className="h-5 w-5 text-[var(--ks-saffron)]" aria-hidden="true" />
          {t("searchHeading")}
        </label>
        <div className="flex flex-wrap gap-2">
          <input
            id="semantic-search"
            type="search"
            value={props.semanticQuery}
            onChange={(e) => props.setSemanticQuery(e.target.value)}
            placeholder={t("searchPlaceholder")}
            className="ks-touch-target min-w-[200px] flex-1 rounded-xl border border-[var(--ks-border)] bg-[var(--ks-bg-card)] px-3.5 text-sm"
          />
          <Button type="submit" disabled={props.matching}>
            <Search className="h-4 w-4" aria-hidden="true" />
            {props.matching ? t("matching") : t("smartMatchBtn")}
          </Button>
          {props.hasSmartMatches && (
            <Button type="button" variant="outline" onClick={props.onClearSmartMatches}>
              {t("clearMatchBtn")}
            </Button>
          )}
        </div>
        <div className="flex flex-wrap gap-2 text-xs">
          {SAMPLE_QUERIES.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => props.setSemanticQuery(q)}
              className="rounded-full border border-[var(--ks-border)] bg-[var(--ks-bg-subtle)] px-3 py-1 font-semibold hover:border-[var(--ks-saffron)]"
            >
              {q}
            </button>
          ))}
        </div>
      </form>

      <div className="mt-4 grid gap-3 border-t border-[var(--ks-border)] pt-4 sm:grid-cols-3 lg:grid-cols-6">
        <select
          aria-label={t("allTrades")}
          value={props.trade}
          onChange={(e) => props.onTradeChange(e.target.value as TradeType | "all")}
          className="ks-touch-target rounded-xl border border-[var(--ks-border)] bg-[var(--ks-bg-card)] px-3 text-sm capitalize"
        >
          <option value="all">{t("allTrades")}</option>
          {TRADES.map((tr) => (
            <option key={tr} value={tr}>
              {tTrades(tr)}
            </option>
          ))}
        </select>

        <select
          aria-label={t("allCities")}
          value={props.city}
          onChange={(e) => props.onCityChange(e.target.value)}
          className="ks-touch-target rounded-xl border border-[var(--ks-border)] bg-[var(--ks-bg-card)] px-3 text-sm"
        >
          <option value="all">{t("allCities")}</option>
          <option value="Pune">Pune</option>
          <option value="Mumbai">Mumbai</option>
          <option value="Nagpur">Nagpur</option>
          <option value="Delhi">Delhi</option>
          <option value="Bengaluru">Bengaluru</option>
          <option value="Lucknow">Lucknow</option>
        </select>

        <select
          aria-label={t("anyAvailability")}
          value={props.availability}
          onChange={(e) => props.setAvailability(e.target.value)}
          className="ks-touch-target rounded-xl border border-[var(--ks-border)] bg-[var(--ks-bg-card)] px-3 text-sm"
        >
          <option value="all">{t("anyAvailability")}</option>
          <option value="available">{t("availableNow")}</option>
          <option value="busy">{t("busy")}</option>
        </select>

        <select
          aria-label={t("anyTrust")}
          value={props.minTrust}
          onChange={(e) => props.setMinTrust(Number(e.target.value))}
          className="ks-touch-target rounded-xl border border-[var(--ks-border)] bg-[var(--ks-bg-card)] px-3 text-sm"
        >
          <option value={0}>{t("anyTrust")}</option>
          <option value={60}>{t("trust60")}</option>
          <option value={80}>{t("trust80")}</option>
        </select>

        <select
          aria-label={t("anyExperience")}
          value={props.minExp}
          onChange={(e) => props.setMinExp(Number(e.target.value))}
          className="ks-touch-target rounded-xl border border-[var(--ks-border)] bg-[var(--ks-bg-card)] px-3 text-sm"
        >
          <option value={0}>{t("anyExperience")}</option>
          <option value={5}>{t("exp5")}</option>
          <option value={10}>{t("exp10")}</option>
        </select>

        <select
          aria-label={t("anyRating")}
          value={props.minRating}
          onChange={(e) => props.setMinRating(Number(e.target.value))}
          className="ks-touch-target rounded-xl border border-[var(--ks-border)] bg-[var(--ks-bg-card)] px-3 text-sm"
        >
          <option value={0}>{t("anyRating")}</option>
          <option value={4.5}>{t("rating45")}</option>
        </select>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <SkillsMultiSelectTrigger
            open={props.skillsOpen}
            selectedCount={props.selectedSkills.length}
            availableCount={props.skillFacets.length}
            onToggleOpen={() => props.setSkillsOpen((prev) => !prev)}
          />
          <Button type="button" size="sm" variant="outline" onClick={props.onNearMe}>
            <Compass className="h-4 w-4 text-[var(--ks-teal)]" aria-hidden="true" />
            {t("nearMeBtn")}
          </Button>
          <label className="flex items-center gap-2 text-xs font-bold">
            {t("maxKmLabel", { km: props.maxKm })}
            <input
              type="range"
              min={5}
              max={100}
              step={5}
              value={props.maxKm}
              onChange={(e) => props.setMaxKm(Number(e.target.value))}
            />
          </label>
          {props.geoNotice && (
            <span className="text-xs font-semibold text-[var(--ks-teal)]">{props.geoNotice}</span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {props.compareCount > 0 && (
            <Button type="button" size="sm" variant="secondary" onClick={props.onOpenCompare}>
              <Scale className="h-4 w-4" aria-hidden="true" />
              {t("compareBtn", { count: props.compareCount })}
            </Button>
          )}
          <Button
            type="button"
            size="sm"
            variant={props.viewMode === "list" ? "primary" : "outline"}
            onClick={() => props.setViewMode("list")}
          >
            <List className="h-4 w-4" aria-hidden="true" />
            {t("listView")}
          </Button>
          <Button
            type="button"
            size="sm"
            variant={props.viewMode === "map" ? "primary" : "outline"}
            onClick={() => props.setViewMode("map")}
          >
            <MapPin className="h-4 w-4" aria-hidden="true" />
            {t("mapView")}
          </Button>
        </div>
      </div>

      <ActiveSkillsBar
        selectedSkills={props.selectedSkills}
        matchMode={props.skillMatchMode}
        onRemoveSkill={props.onToggleSkill}
        onClear={props.onClearSkills}
      />

      {props.skillsOpen && (
        <SkillsMultiSelectPanel
          facets={props.skillFacets}
          selectedSkills={props.selectedSkills}
          matchMode={props.skillMatchMode}
          tradeLabel={props.trade === "all" ? t("allTrades") : tTrades(props.trade)}
          onToggleSkill={props.onToggleSkill}
          onChangeMatchMode={props.setSkillMatchMode}
          onClear={props.onClearSkills}
          onClose={() => props.setSkillsOpen(() => false)}
        />
      )}
    </Card>
  );
}
