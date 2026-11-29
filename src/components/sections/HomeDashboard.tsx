"use client";

import React from "react";
import {
  Activity,
  ArrowRight,
  Bot,
  CalendarCheck2,
  Clock,
  Leaf,
  MapPin,
  Sparkles,
  Users,
  Wind,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import type { NavSectionId } from "@/components/layout/AppShell";
import { AqiStatusBadge, FreshnessBadge } from "@/components/ui/AqiBadge";
import { RecommendationCard } from "@/components/ui/RecommendationCard";
import { evaluateVentilationAdvice } from "@/lib/engine/indoor";

interface Props {
  onNavigate: (section: NavSectionId) => void;
  onStartOnboarding: () => void;
  onAskAi: (question: string) => void;
}

export function HomeDashboard({ onNavigate, onStartOnboarding, onAskAi }: Props) {
  const { profile, airQuality, dailyPlan, loadingAq, aqError, t } = useApp();

  const obs = airQuality?.observation;
  const bestWindow = airQuality?.cleanAirWindows.find((w) => w.purpose !== "avoid");
  const ventilationAdvice = airQuality ? evaluateVentilationAdvice(profile, airQuality) : null;

  return (
    <div className="space-y-6">
      {/* Onboarding CTA banner if profile not yet personalized by user */}
      {!profile.onboardingCompleted && (
        <section className="rounded-2xl border border-teal-300 bg-gradient-to-r from-teal-50 via-sky-50 to-emerald-50 p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-600 px-2.5 py-0.5 text-[11px] font-semibold text-white">
                <Sparkles className="h-3 w-3" />
                Personalized Household Setup
              </span>
              <h2 className="mt-2 text-lg font-bold text-slate-900">{t.home.onboardingCtaTitle}</h2>
              <p className="mt-1 text-sm text-slate-700">{t.home.onboardingCtaDesc}</p>
            </div>
            <button
              type="button"
              onClick={onStartOnboarding}
              className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-teal-700"
            >
              <Users className="h-4 w-4" />
              {t.home.startOnboarding}
            </button>
          </div>
        </section>
      )}

      {/* Prominent Personalized Daily Message & Live Air Snapshot */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl space-y-2">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1 font-semibold text-sky-800 bg-sky-50 border border-sky-200 rounded-full px-2.5 py-0.5">
                <MapPin className="h-3.5 w-3.5" />
                {profile.location.city}, {profile.location.state}
              </span>
              {airQuality && (
                <FreshnessBadge freshness={airQuality.freshness} ageMinutes={airQuality.ageMinutes} />
              )}
              {dailyPlan?.aiEnhanced && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 font-medium text-emerald-800">
                  <Sparkles className="h-3 w-3" /> Gemini Personalized
                </span>
              )}
            </div>

            <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
              {dailyPlan?.greeting ??
                `Checking air quality and household schedule for ${profile.location.city}...`}
            </h1>
            <p className="text-sm text-slate-600">
              {dailyPlan?.dailySummary ??
                "Combining local observations, hourly forecast, and your household profile."}
            </p>
          </div>

          {/* Live Observation Card */}
          <div className="w-full sm:w-auto sm:min-w-[270px] rounded-xl border border-slate-200 bg-slate-50 p-4">
            {loadingAq && !airQuality ? (
              <p className="text-xs text-slate-600">{t.common.loading}</p>
            ) : aqError ? (
              <p className="text-xs text-rose-700">{aqError}</p>
            ) : obs ? (
              <div className="space-y-2">
                <AqiStatusBadge
                  category={obs.category}
                  aqi={obs.aqi}
                  standard={obs.aqiStandard}
                />
                <div className="text-xs text-slate-600 space-y-1">
                  <p>
                    <strong className="text-slate-800">Source:</strong> {obs.source}
                  </p>
                  <p className="truncate" title={obs.station}>
                    <strong className="text-slate-800">Station:</strong> {obs.station}
                  </p>
                  <p>
                    <strong className="text-slate-800">Observed:</strong>{" "}
                    {obs.timestamp
                      ? new Date(obs.timestamp).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })
                      : "Unavailable"}
                  </p>
                  <p>
                    <strong className="text-slate-800">Main Pollutants:</strong>{" "}
                    {airQuality?.pollutants.pm25.value !== null && airQuality?.pollutants.pm25.value !== undefined
                      ? `PM2.5: ${airQuality.pollutants.pm25.value} ${airQuality.pollutants.pm25.unit}`
                      : "PM2.5 N/A"}
                    {airQuality?.pollutants.pm10.value !== null && airQuality?.pollutants.pm10.value !== undefined
                      ? ` • PM10: ${airQuality.pollutants.pm10.value} ${airQuality.pollutants.pm10.unit}`
                      : ""}
                  </p>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </section>

      {/* Next Recommended Clean-Air Window + Indoor Quick Status */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-sky-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Clock className="h-4 w-4 text-sky-600" />
              {t.home.cleanWindowTitle}
            </h2>
            <button
              type="button"
              onClick={() => onNavigate("daily_plan")}
              className="text-xs font-semibold text-sky-700 hover:underline"
            >
              View All Windows
            </button>
          </div>
          {bestWindow ? (
            <div className="mt-3 space-y-1.5">
              <p className="text-lg font-bold text-sky-900">{bestWindow.label}</p>
              <p className="text-sm text-slate-700">{bestWindow.reasoning}</p>
              <p className="text-xs text-slate-500 italic">{bestWindow.cautionNote}</p>
            </div>
          ) : (
            <p className="mt-3 text-sm text-slate-600">
              {airQuality?.forecast.hours.length
                ? "No markedly lower-pollution window detected in upcoming forecast; keep outdoor exertion minimal."
                : "Forecast data unavailable right now."}
            </p>
          )}
        </div>

        <div className="rounded-2xl border border-teal-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Wind className="h-4 w-4 text-teal-600" />
              Indoor Air & Ventilation Status
            </h2>
            <button
              type="button"
              onClick={() => onNavigate("indoor_air")}
              className="text-xs font-semibold text-teal-700 hover:underline"
            >
              Indoor Advisor
            </button>
          </div>
          {ventilationAdvice ? (
            <div className="mt-3 space-y-1.5">
              <p className="text-base font-bold text-teal-900">{ventilationAdvice.headline}</p>
              <p className="text-sm text-slate-700">{ventilationAdvice.explanation}</p>
            </div>
          ) : (
            <p className="mt-3 text-sm text-slate-600">Loading indoor ventilation guidance...</p>
          )}
        </div>
      </section>

      {/* Today's Priority Actions */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-slate-900">{t.home.priorityTitle}</h2>
          <button
            type="button"
            onClick={() => onNavigate("daily_plan")}
            className="inline-flex items-center gap-1 text-sm font-semibold text-teal-700 hover:underline"
          >
            {t.home.quickJumpPlan}
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4">
          {dailyPlan?.priorityActions.map((card) => (
            <RecommendationCard key={card.id} card={card} onAskAi={onAskAi} />
          ))}
        </div>
      </section>

      {/* The 5 Questions UrbanBreathing Answers */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-base font-bold text-slate-900">{t.home.fiveQuestionsTitle}</h2>
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {[
            {
              q: "1. What is happening right now?",
              a: obs?.dataType === "observation" ? `${obs.source}: ${obs.category}` : "Forecast active; check Air Quality tab",
              nav: "air_quality" as NavSectionId,
              icon: Activity,
            },
            {
              q: "2. How does it affect our routine?",
              a: `${profile.members.length} family profile(s) mapped`,
              nav: "household" as NavSectionId,
              icon: Users,
            },
            {
              q: "3. What should each member do?",
              a: `${(dailyPlan?.morningPlan.length ?? 0) + (dailyPlan?.eveningPlan.length ?? 0)} scheduled actions`,
              nav: "daily_plan" as NavSectionId,
              icon: CalendarCheck2,
            },
            {
              q: "4. How to clean indoor air?",
              a: ventilationAdvice?.headline ?? "Room & CADR guide",
              nav: "indoor_air" as NavSectionId,
              icon: Wind,
            },
            {
              q: "5. What sustainable choices help?",
              a: "Commute & home impact math",
              nav: "sustainable" as NavSectionId,
              icon: Leaf,
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.q}
                type="button"
                onClick={() => onNavigate(item.nav)}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-left transition hover:border-teal-300 hover:bg-teal-50/40"
              >
                <div>
                  <Icon className="h-4 w-4 text-teal-700" />
                  <p className="mt-2 text-xs font-bold text-slate-900">{item.q}</p>
                </div>
                <p className="mt-2 text-xs text-slate-600">{item.a}</p>
              </button>
            );
          })}
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onNavigate("assistant")}
            className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-700"
          >
            <Bot className="h-4 w-4" />
            {t.home.quickJumpAi}
          </button>
        </div>
      </section>
    </div>
  );
}
