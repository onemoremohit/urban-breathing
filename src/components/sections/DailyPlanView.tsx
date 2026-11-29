"use client";

import React from "react";
import { Clock, Moon, RefreshCw, Sparkles, Sun, Sunrise, Sunset } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { RecommendationCard } from "@/components/ui/RecommendationCard";

interface Props {
  onAskAi: (question: string) => void;
}

export function DailyPlanView({ onAskAi }: Props) {
  const { dailyPlan, airQuality, loadingPlan, regeneratePlan, tracker, t } = useApp();

  const totalActions = dailyPlan
    ? dailyPlan.morningPlan.length +
      dailyPlan.afternoonPlan.length +
      dailyPlan.eveningPlan.length +
      dailyPlan.nightPlan.length
    : 0;
  const completedCount = tracker.completedIds.length;

  const blocks = [
    {
      id: "morning",
      title: t.planner.morning,
      icon: Sunrise,
      items: dailyPlan?.morningPlan ?? [],
    },
    {
      id: "afternoon",
      title: t.planner.afternoon,
      icon: Sun,
      items: dailyPlan?.afternoonPlan ?? [],
    },
    {
      id: "evening",
      title: t.planner.evening,
      icon: Sunset,
      items: dailyPlan?.eveningPlan ?? [],
    },
    {
      id: "night",
      title: t.planner.night,
      icon: Moon,
      items: dailyPlan?.nightPlan ?? [],
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{t.planner.title}</h1>
          <p className="text-sm text-slate-600">{t.planner.subtitle}</p>
        </div>

        <div className="flex items-center gap-2">
          <span className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800">
            {completedCount} / {totalActions} completed
          </span>
          <button
            type="button"
            onClick={() => void regeneratePlan(true)}
            disabled={loadingPlan}
            className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-700 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loadingPlan ? "animate-spin" : ""}`} />
            {t.planner.regenerate}
          </button>
        </div>
      </div>

      {/* AI status banner */}
      {dailyPlan && (
        <div
          className={`rounded-xl border px-4 py-3 text-xs ${
            dailyPlan.aiEnhanced
              ? "border-emerald-200 bg-emerald-50 text-emerald-900"
              : "border-slate-200 bg-white text-slate-700"
          }`}
        >
          {dailyPlan.aiEnhanced ? (
            <span className="flex items-center gap-2 font-medium">
              <Sparkles className="h-4 w-4 text-emerald-700" />
              Personalized by Gemini AI within deterministic safety & exposure rules.
            </span>
          ) : (
            <span>
              <strong>Deterministic Engine Active:</strong>{" "}
              {dailyPlan.aiUnavailableReason ??
                "Recommendations verified directly against household schedules and air thresholds."}
            </span>
          )}
        </div>
      )}

      {/* Clean-Air Window Planner */}
      <section className="rounded-2xl border border-sky-200 bg-white p-5 shadow-sm">
        <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
          <Clock className="h-4 w-4 text-sky-600" />
          {t.planner.cleanWindows}
        </h2>
        <p className="mt-1 text-xs text-slate-600">
          Compares hourly forecast hours to highlight relatively lower-pollution periods vs peak buildup.
          Comparatively cleaner air is never labelled completely safe.
        </p>

        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
          {airQuality && airQuality.cleanAirWindows.length > 0 ? (
            airQuality.cleanAirWindows.map((w, idx) => (
              <div
                key={`${w.startIso}-${idx}`}
                className={`rounded-xl border p-3.5 ${
                  w.purpose === "avoid"
                    ? "border-rose-200 bg-rose-50/60"
                    : "border-sky-200 bg-sky-50/50"
                }`}
              >
                <span className="inline-block rounded-full bg-white px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-slate-700 border border-slate-200">
                  {w.purpose.replace("_", " ")} • {w.confidence} confidence
                </span>
                <p className="mt-2 text-sm font-bold text-slate-900">{w.label}</p>
                {w.avgPm25 !== null && (
                  <p className="text-xs font-semibold text-teal-800">
                    Forecast avg PM2.5: ~{w.avgPm25} µg/m³
                  </p>
                )}
                <p className="mt-1.5 text-xs text-slate-700">{w.reasoning}</p>
                <p className="mt-1.5 text-[11px] text-slate-500 italic">{w.cautionNote}</p>
              </div>
            ))
          ) : (
            <p className="text-sm text-slate-600 col-span-3">
              Forecast windows unavailable right now. Use indoor source control and avoid peak rush hours.
            </p>
          )}
        </div>
      </section>

      {/* Time-blocked Schedule */}
      <div className="space-y-6">
        {blocks.map((block) => {
          const Icon = block.icon;
          return (
            <section key={block.id} className="space-y-3">
              <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
                <Icon className="h-5 w-5 text-teal-700" />
                <span>{block.title}</span>
                <span className="text-xs font-normal text-slate-500">({block.items.length})</span>
              </h2>
              {block.items.length > 0 ? (
                <div className="grid grid-cols-1 gap-4">
                  {block.items.map((card) => (
                    <RecommendationCard key={card.id} card={card} onAskAi={onAskAi} />
                  ))}
                </div>
              ) : (
                <p className="rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-500">
                  No special actions triggered for this time block.
                </p>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
