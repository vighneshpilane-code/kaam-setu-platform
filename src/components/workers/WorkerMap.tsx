"use client";

import React, { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { WorkerProfile } from "@/lib/types";

export default function WorkerMap({
  workers,
  center,
  onSelectWorker,
}: {
  workers: WorkerProfile[];
  center?: { lat: number; lng: number } | null;
  onSelectWorker?: (workerCode: string) => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;
    if (!mapRef.current) {
      const start = center ?? {
        lat: workers[0]?.lat ?? 18.5204,
        lng: workers[0]?.lng ?? 73.8567,
      };
      mapRef.current = L.map(containerRef.current).setView([start.lat, start.lng], 11);
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "&copy; OpenStreetMap contributors",
        maxZoom: 18,
      }).addTo(mapRef.current);
    }

    const map = mapRef.current;
    // Clear previous circle markers
    map.eachLayer((layer) => {
      if (layer instanceof L.CircleMarker) {
        map.removeLayer(layer);
      }
    });

    if (center) {
      map.setView([center.lat, center.lng], 11);
    } else if (workers[0]) {
      map.setView([workers[0].lat, workers[0].lng], 11);
    }

    workers.forEach((w) => {
      const marker = L.circleMarker([w.lat, w.lng], {
        radius: 10,
        color: "#14212B",
        weight: 2,
        fillColor: w.kycVerified ? "#0D6E6E" : "#D95D00",
        fillOpacity: 0.9,
      }).addTo(map);

      marker.bindPopup(
        `<div style="min-width:160px;font-family:sans-serif;">
          <strong>${w.displayName}</strong><br/>
          <span style="text-transform:capitalize;">${w.primaryTrade}</span> · ${w.area}<br/>
          Trust: <b>${w.trustScore}/100</b> · ₹${w.dailyRateInr}/day
        </div>`
      );
      marker.on("click", () => {
        onSelectWorker?.(w.workerCode);
      });
    });
  }, [workers, center, onSelectWorker]);

  useEffect(() => {
    return () => {
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, []);

  return (
    <div
      ref={containerRef}
      role="region"
      aria-label="OpenStreetMap worker locations"
      className="h-[380px] w-full overflow-hidden rounded-2xl border border-[var(--ks-border)]"
    />
  );
}
