"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { haversineDistanceKm, resolveCoordinates } from "@/lib/geo/distance";
import { requestCurrentLocation } from "@/lib/web/capabilities";
import { secureFetch } from "@/lib/web/secure-fetch";
import {
  extractSkillFacets,
  normalizeSkillKey,
  pruneUnavailableSkills,
  workerMatchesSkills,
  type SkillMatchMode,
} from "@/lib/workers/skills-filter";
import type { TradeType, WorkerProfile } from "@/lib/types";

export interface SmartMatchHit {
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

export function useWorkerDiscovery({
  initialWorkers,
  initialTrade = "all",
}: {
  initialWorkers: WorkerProfile[];
  initialTrade?: TradeType | "all";
}) {
  const t = useTranslations("discovery");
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
      return exists ? prev.filter((s) => normalizeSkillKey(s) !== key) : [...prev, skill];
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

  const runSemanticSearch = async () => {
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
    setGeoNotice(t("gpsRequesting"));
    const loc = await requestCurrentLocation();
    if (loc) {
      setUserLocation({ lat: loc.lat, lng: loc.lng });
      setCity("all");
      setGeoNotice(t("gpsLive", { lat: loc.lat.toFixed(3), lng: loc.lng.toFixed(3), km: maxKm }));
    } else {
      setCity("Pune");
      setGeoNotice(t("gpsFallback"));
    }
  };

  const toggleCompare = (code: string) => {
    setCompareCodes((prev) => {
      if (prev.includes(code)) return prev.filter((c) => c !== code);
      return prev.length >= 3 ? [...prev.slice(1), code] : [...prev, code];
    });
  };

  const comparedWorkers = useMemo(
    () => initialWorkers.filter((w) => compareCodes.includes(w.workerCode)),
    [initialWorkers, compareCodes]
  );

  return {
    trade,
    handleTradeChange,
    selectedSkills,
    setSelectedSkills,
    toggleSkill,
    skillMatchMode,
    setSkillMatchMode,
    skillsOpen,
    setSkillsOpen,
    skillFacets,
    city,
    setCity,
    availability,
    setAvailability,
    minTrust,
    setMinTrust,
    minExp,
    setMinExp,
    minRating,
    setMinRating,
    maxKm,
    setMaxKm,
    viewMode,
    setViewMode,
    setUserLocation,
    geoNotice,
    semanticQuery,
    setSemanticQuery,
    matching,
    smartMatches,
    setSmartMatches,
    compareCodes,
    compareOpen,
    setCompareOpen,
    comparedWorkers,
    toggleCompare,
    refPoint,
    filteredWorkers,
    hasActiveFilters,
    resetAllFilters,
    runSemanticSearch,
    handleNearMe,
  };
}
