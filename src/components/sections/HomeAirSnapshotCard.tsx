"use client";

import React from "react";
import type { AirQualityBundle } from "@/types/domain";
import { AqiStatusBadge, ProvenanceBadge } from "@/components/ui/AqiBadge";

interface HomeAirSnapshotCardProps {
  airQuality: AirQualityBundle | null;
  loadingAq: boolean;
  aqError: string | null;
  loadingLabel: string;
}

/**
 * Displays live monitoring-station status, provenance badge, timestamp, and
 * primary PM2.5 / PM10 readings for Question 1 on the home dashboard.
 */
export function HomeAirSnapshotCard({
  airQuality,
  loadingAq,
  aqError,
  loadingLabel,
}: HomeAirSnapshotCardProps) {
  const obs = airQuality?.observation;

  return (
    <div className="w-full sm:w-auto sm:min-w-[290px] rounded-xl border border-slate-200 bg-slate-50 p-4">
      <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">
        1. What&apos;s Happening to the Air Today
      </span>
      {loadingAq && !airQuality ? (
        <p className="mt-2 text-xs text-slate-600">{loadingLabel}</p>
      ) : aqError ? (
        <p className="mt-2 text-xs text-rose-700">{aqError}</p>
      ) : obs ? (
        <div className="mt-2 space-y-2">
          <AqiStatusBadge category={obs.category} aqi={obs.aqi} standard={obs.aqiStandard} />
          <ProvenanceBadge provenanceType={obs.provenanceType} />
          <div className="text-xs text-slate-600 space-y-1">
            <p>
              <strong className="text-slate-800">Source:</strong> {obs.source}
            </p>
            <p className="truncate" title={obs.station}>
              <strong className="text-slate-800">Station:</strong> {obs.station}
              {obs.stationDistanceKm !== null && obs.stationDistanceKm !== undefined
                ? ` (${obs.stationDistanceKm} km)`
                : ""}
            </p>
            {obs.localityScope && obs.localityScope !== "unavailable" && (
              <p>
                <strong className="text-slate-800">Relevance:</strong>{" "}
                {obs.localityScope === "within_city"
                  ? "Inside selected city area"
                  : "Nearest regional station (12–25 km)"}
              </p>
            )}
            <p>
              <strong className="text-slate-800">Observed:</strong>{" "}
              {obs.timestamp
                ? new Date(obs.timestamp).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })
                : "Unavailable"}
            </p>
            <p>
              <strong className="text-slate-800">Main Pollutants:</strong>{" "}
              {airQuality?.pollutants.pm25.value !== null &&
              airQuality?.pollutants.pm25.value !== undefined
                ? `PM2.5: ${airQuality.pollutants.pm25.value} ${airQuality.pollutants.pm25.unit}`
                : "PM2.5 N/A"}
              {airQuality?.pollutants.pm10.value !== null &&
              airQuality?.pollutants.pm10.value !== undefined
                ? ` • PM10: ${airQuality.pollutants.pm10.value} ${airQuality.pollutants.pm10.unit}`
                : ""}
            </p>
          </div>
        </div>
      ) : null}
    </div>
  );
}
