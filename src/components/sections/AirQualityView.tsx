"use client";

import React from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AlertTriangle, BookOpen, ExternalLink, Info, RefreshCw } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { AqiStatusBadge, FreshnessBadge, ProvenanceBadge } from "@/components/ui/AqiBadge";
import { AUTHORITATIVE_SOURCES, GLOSSARY_TERMS } from "@/lib/knowledge/sources";

export function AirQualityView() {
  const { airQuality, loadingAq, refreshAirQuality, language, t } = useApp();

  if (!airQuality && loadingAq) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
        {t.common.loading}
      </div>
    );
  }

  if (!airQuality) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-white p-6 text-sm text-rose-800">
        Unable to load air quality data. Click Refresh Data to retry.
      </div>
    );
  }

  const obs = airQuality.observation;
  const p = airQuality.pollutants;

  const chartData = airQuality.forecast.hours.slice(0, 24).map((h) => ({
    time: new Date(h.time).toLocaleTimeString("en-IN", {
      hour: "2-digit",
      hour12: true,
      timeZone: "Asia/Kolkata",
    }),
    pm25: h.pm25,
    pm10: h.pm10,
    usAqi: h.usAqi,
  }));

  const pollutantList = [
    { key: "PM2.5", data: p.pm25 },
    { key: "PM10", data: p.pm10 },
    { key: "NO₂", data: p.no2 },
    { key: "SO₂", data: p.so2 },
    { key: "CO", data: p.co },
    { key: "O₃", data: p.o3 },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{t.airQuality.title}</h1>
          <p className="text-sm text-slate-600">{t.airQuality.subtitle}</p>
        </div>
        <button
          type="button"
          onClick={() => void refreshAirQuality(true)}
          disabled={loadingAq}
          className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-700 disabled:opacity-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loadingAq ? "animate-spin" : ""}`} />
          {t.common.refresh}
        </button>
      </div>

      {/* Station Observation Section */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-slate-900">{t.airQuality.stationObsTitle}</h2>
          <div className="flex items-center gap-2">
            <FreshnessBadge freshness={airQuality.freshness} ageMinutes={airQuality.ageMinutes} />
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
              {obs.dataType === "observation" ? "Ground Station" : "Unavailable"}
            </span>
          </div>
        </div>

        {obs.dataType === "unavailable" ? (
          <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
            <p className="font-semibold flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-700" />
              {t.airQuality.noStationTitle}
            </p>
            <p className="mt-1 text-xs leading-relaxed">{t.airQuality.noStationDesc}</p>
            {obs.limitations && <p className="mt-2 text-xs text-amber-900">{obs.limitations}</p>}
          </div>
        ) : (
          <div className="mt-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <AqiStatusBadge category={obs.category} aqi={obs.aqi} standard={obs.aqiStandard} />
                <ProvenanceBadge provenanceType={obs.provenanceType} />
              </div>
              <div className="text-xs text-slate-600">
                <span>
                  <strong>Station:</strong> {obs.station}
                  {obs.stationCity ? `, ${obs.stationCity}` : ""}
                  {obs.stationDistanceKm !== null && obs.stationDistanceKm !== undefined
                    ? ` (${obs.stationDistanceKm} km away`
                    : ""}
                  {obs.localityScope && obs.localityScope !== "unavailable"
                    ? ` — ${obs.localityScope === "within_city" ? "within city" : "nearest regional station"}`
                    : ""}
                  {obs.stationDistanceKm !== null && obs.stationDistanceKm !== undefined ? ")" : ""}
                </span>
                <span className="mx-2">•</span>
                <span>
                  <strong>Observed:</strong>{" "}
                  {obs.timestamp
                    ? new Date(obs.timestamp).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })
                    : "Unavailable"}
                </span>
                <span className="mx-2">•</span>
                <span>
                  <strong>Dominant:</strong> {obs.dominantPollutant ?? "Not specified"}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              {pollutantList.map((item) => (
                <div
                  key={item.key}
                  className="rounded-xl border border-slate-200 bg-slate-50 p-3"
                >
                  <span className="block text-xs font-semibold text-slate-600">{item.key}</span>
                  <span className="mt-1 block text-lg font-bold text-slate-900">
                    {item.data.value !== null && item.data.value !== undefined ? item.data.value : "—"}
                  </span>
                  <span className="block text-[11px] text-slate-500">
                    {item.data.value !== null ? item.data.unit : "Missing"}
                  </span>
                  {item.data.value !== null && item.data.averagingPeriod && (
                    <span className="mt-0.5 block text-[10px] text-slate-500">
                      {item.data.averagingPeriod}
                    </span>
                  )}
                </div>
              ))}
            </div>

            {obs.limitations && (
              <p className="flex items-start gap-2 rounded-lg bg-slate-50 p-3 text-xs text-slate-600 border border-slate-200">
                <Info className="h-4 w-4 shrink-0 text-sky-600 mt-0.5" />
                <span>{obs.limitations}</span>
              </p>
            )}
          </div>
        )}
      </section>

      {/* Hourly Forecast Chart (Explicitly Separated Model Forecast) */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900">{t.airQuality.forecastTitle}</h2>
            <p className="text-xs text-slate-600">{t.airQuality.forecastSubtitle}</p>
          </div>
          <span className="rounded-full border border-sky-200 bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-800">
            Model Forecast • Open-Meteo / CAMS
          </span>
        </div>

        {chartData.length > 0 ? (
          <div className="mt-4 h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 16, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="time" tick={{ fontSize: 11 }} interval={3} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="pm25"
                  name="Forecast PM2.5 (µg/m³)"
                  stroke="#0d9488"
                  fill="#ccfbf1"
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="pm10"
                  name="Forecast PM10 (µg/m³)"
                  stroke="#0284c7"
                  fill="#e0f2fe"
                  strokeWidth={1.5}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <p className="mt-4 text-sm text-slate-600">
            {airQuality.forecast.unavailableReason ?? "Hourly forecast is currently unavailable."}
          </p>
        )}

        <p className="mt-3 text-[11px] text-slate-500">{airQuality.forecast.attribution}</p>
      </section>

      {/* Plain-Language Glossary */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
          <BookOpen className="h-4 w-4 text-teal-700" />
          {t.airQuality.glossaryTitle}
        </h2>
        <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
          {GLOSSARY_TERMS.map((g) => (
            <div key={g.term} className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <p className="text-sm font-bold text-slate-900">
                {language === "hi" ? g.hiTerm : g.term}
              </p>
              <p className="mt-1 text-xs font-medium text-teal-800">
                {language === "hi" ? g.shortExplainHi : g.shortExplainEn}
              </p>
              <p className="mt-1 text-xs text-slate-600">
                {language === "hi" ? g.detailHi : g.detailEn}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Provider Diagnostics & Trusted References */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-sm font-bold text-slate-900">{t.airQuality.diagnosticsTitle}</h2>
          <div className="mt-3 space-y-2">
            {airQuality.diagnostics.map((d) => (
              <div
                key={d.provider}
                className="flex items-start justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-xs"
              >
                <div>
                  <p className="font-semibold text-slate-800">{d.provider}</p>
                  <p className="text-slate-600">{d.message}</p>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                    d.status === "ok"
                      ? "bg-emerald-100 text-emerald-800"
                      : d.status === "skipped_no_key"
                      ? "bg-slate-200 text-slate-700"
                      : "bg-amber-100 text-amber-800"
                  }`}
                >
                  {d.status}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-sm font-bold text-slate-900">Authoritative Guidance References</h2>
          <ul className="mt-3 space-y-2 text-xs">
            {AUTHORITATIVE_SOURCES.slice(0, 5).map((src) => (
              <li key={src.id} className="rounded-lg border border-slate-200 p-2.5">
                <a
                  href={src.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-teal-800 hover:underline"
                >
                  {src.organization} — {src.title}
                  <ExternalLink className="h-3 w-3" />
                </a>
                <p className="mt-0.5 text-slate-600">{src.summary}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
