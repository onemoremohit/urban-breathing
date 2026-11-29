"use client";

import React, { useState } from "react";
import {
  Activity,
  ArrowRight,
  Bot,
  CalendarCheck2,
  Clock,
  FlaskConical,
  Leaf,
  MapPin,
  ShieldAlert,
  Sparkles,
  Users,
  Wind,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import type { NavSectionId } from "@/components/layout/AppShell";
import { AqiStatusBadge, FreshnessBadge, ProvenanceBadge } from "@/components/ui/AqiBadge";
import { RecommendationCard } from "@/components/ui/RecommendationCard";
import { evaluateVentilationAdvice } from "@/lib/engine/indoor";
import { deriveSeverityTier } from "@/lib/engine/aqi";
import { createProfileFromPreset } from "@/lib/personas/presets";

interface Props {
  onNavigate: (section: NavSectionId) => void;
  onStartOnboarding: () => void;
  onAskAi: (question: string) => void;
}

export function HomeDashboard({ onNavigate, onStartOnboarding, onAskAi }: Props) {
  const {
    profile,
    airQuality,
    dailyPlan,
    loadingAq,
    aqError,
    demoMode,
    toggleDemoMode,
    updateProfile,
    t,
  } = useApp();
  const [showDemoGuide, setShowDemoGuide] = useState(false);

  const obs = airQuality?.observation;
  const bestWindow = airQuality?.cleanAirWindows.find((w) => w.purpose !== "avoid");
  const ventilationAdvice = airQuality ? evaluateVentilationAdvice(profile, airQuality) : null;

  const severity = airQuality
    ? deriveSeverityTier({
        aqi: airQuality.observation.aqi,
        aqiStandard: airQuality.observation.aqiStandard,
        pm25: airQuality.pollutants.pm25.value,
        pm10: airQuality.pollutants.pm10.value,
      })
    : "unknown";

  const isElevated =
    severity === "poor" || severity === "very_poor" || severity === "severe" || severity === "moderate";

  // 2. Which members need attention?
  const memberStatuses = profile.members.map((m) => {
    const isChild = m.ageGroup.startsWith("child") || m.role === "child";
    const isSenior = m.ageGroup === "senior_60_plus" || m.role === "senior_citizen";
    const isWorker = m.role === "working_professional";

    let attention: "High Attention" | "Moderate Attention" | "Routine Care" = "Routine Care";
    let reason = "Follow standard cleaner-air habits";

    if (isSenior && isElevated) {
      attention = severity === "moderate" ? "Moderate Attention" : "High Attention";
      reason = `Early ${m.routine.morningWalkTime ?? "morning"} walk & indoor air protection`;
    } else if (isChild && isElevated) {
      attention = severity === "moderate" ? "Moderate Attention" : "High Attention";
      reason = `School travel & ${m.routine.outdoorPlayTime ?? "evening"} outdoor play`;
    } else if (isWorker && (severity === "poor" || severity === "very_poor" || severity === "severe")) {
      attention = "Moderate Attention";
      reason = `${m.routine.commuteDistanceKm ?? 10} km ${m.routine.commuteMode?.replace("_", " ") ?? "commute"} exposure`;
    }

    const allPlanCards = dailyPlan
      ? [
          ...dailyPlan.morningPlan,
          ...dailyPlan.afternoonPlan,
          ...dailyPlan.eveningPlan,
          ...dailyPlan.nightPlan,
        ]
      : [];
    const firstActionForMember = allPlanCards.find((c) => c.targetMemberIds.includes(m.id));

    return {
      member: m,
      attention,
      reason,
      actionHeadline: firstActionForMember?.title ?? reason,
    };
  });

  // 4. Next immediate useful action
  const nextUsefulAction = dailyPlan?.priorityActions[0] ?? null;

  function launchCompetitionDemoScenario(useSimulatedSmog: boolean) {
    const demoProfile = createProfileFromPreset("multi_generational");
    updateProfile(demoProfile);
    toggleDemoMode(useSimulatedSmog);
    setShowDemoGuide(true);
  }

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
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onStartOnboarding}
                className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-teal-700"
              >
                <Users className="h-4 w-4" />
                {t.home.startOnboarding}
              </button>
              <button
                type="button"
                onClick={() => launchCompetitionDemoScenario(false)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-teal-300 bg-white px-3.5 py-2.5 text-xs font-semibold text-teal-900 hover:bg-teal-50"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Try Multi-Gen Live Demo
              </button>
            </div>
          </div>
        </section>
      )}

      {/* FIRST-SCREEN HERO: Immediately Answers the 4 Core Decision Questions */}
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
                  {dailyPlan.modelUsed ? ` (${dailyPlan.modelUsed})` : ""}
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

          {/* 1. What's happening to the air today? */}
          <div className="w-full sm:w-auto sm:min-w-[290px] rounded-xl border border-slate-200 bg-slate-50 p-4">
            <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">
              1. What&apos;s Happening to the Air Today
            </span>
            {loadingAq && !airQuality ? (
              <p className="mt-2 text-xs text-slate-600">{t.common.loading}</p>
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
        </div>

        {/* Questions 2, 3 & 4 Above-the-Fold Grid */}
        <div className="mt-5 grid grid-cols-1 gap-4 border-t border-slate-100 pt-5 lg:grid-cols-3">
          {/* 2. Which members need attention? */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <h2 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-600">
              <ShieldAlert className="h-3.5 w-3.5 text-amber-600" />
              2. Household Members Needing Attention
            </h2>
            <ul className="mt-3 space-y-2">
              {memberStatuses.map(({ member, attention, reason }) => (
                <li
                  key={member.id}
                  className="flex items-start justify-between gap-2 rounded-lg bg-white p-2.5 border border-slate-200 text-xs"
                >
                  <div>
                    <p className="font-semibold text-slate-900">{member.label}</p>
                    <p className="text-slate-600">{reason}</p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      attention === "High Attention"
                        ? "bg-rose-100 text-rose-800"
                        : attention === "Moderate Attention"
                        ? "bg-amber-100 text-amber-900"
                        : "bg-emerald-100 text-emerald-800"
                    }`}
                  >
                    {attention}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          {/* 3. What should each person do? */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-600">
                <CalendarCheck2 className="h-3.5 w-3.5 text-teal-700" />
                3. What Each Person Should Do
              </h2>
              <button
                type="button"
                onClick={() => onNavigate("daily_plan")}
                className="text-xs font-semibold text-teal-700 hover:underline"
              >
                Full Plan
              </button>
            </div>
            <ul className="mt-3 space-y-2">
              {memberStatuses.map(({ member, actionHeadline }) => (
                <li
                  key={member.id}
                  className="rounded-lg bg-white p-2.5 border border-slate-200 text-xs"
                >
                  <span className="font-semibold text-teal-900">{member.label}: </span>
                  <span className="text-slate-700">{actionHeadline}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* 4. What is the next useful action? */}
          <div className="rounded-xl border border-teal-200 bg-teal-50/50 p-4 flex flex-col justify-between">
            <div>
              <h2 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-teal-900">
                <Sparkles className="h-3.5 w-3.5 text-teal-700" />
                4. Next Useful Action Right Now
              </h2>
              {nextUsefulAction ? (
                <div className="mt-3 space-y-1.5 text-xs">
                  <p className="text-sm font-bold text-slate-900">{nextUsefulAction.title}</p>
                  <p className="text-slate-700">{nextUsefulAction.what}</p>
                  <p className="text-teal-900 font-medium">
                    {nextUsefulAction.cost} • {nextUsefulAction.effort} • {nextUsefulAction.confidence} confidence
                  </p>
                </div>
              ) : (
                <p className="mt-3 text-xs text-slate-600">Loading next priority action...</p>
              )}
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() =>
                  onAskAi(
                    `Explain why "${nextUsefulAction?.title ?? "today's actions"}" was recommended for our household in ${profile.location.city}.`
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-700"
              >
                <Bot className="h-3.5 w-3.5" />
                Ask AI Why
              </button>
              <button
                type="button"
                onClick={() => setShowDemoGuide((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-teal-300 bg-white px-3 py-1.5 text-xs font-semibold text-teal-900 hover:bg-teal-50"
              >
                <FlaskConical className="h-3.5 w-3.5" />
                {showDemoGuide ? "Hide Demo Tour" : "Competition Demo Tour"}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Competition Demonstration Journey (Part 8) */}
      {showDemoGuide && (
        <section className="rounded-2xl border border-sky-300 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-sky-700">
                Competition Demonstration Journey
              </span>
              <h2 className="text-base font-bold text-slate-900">
                7-Step Walkthrough ({demoMode ? "Winter Smog Fixture Mode" : "Live Environmental Data Mode"})
              </h2>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => launchCompetitionDemoScenario(false)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold border ${
                  !demoMode
                    ? "bg-teal-600 text-white border-teal-600"
                    : "bg-white text-slate-700 border-slate-300"
                }`}
              >
                Use Live CPCB/Open-Meteo Data
              </button>
              <button
                type="button"
                onClick={() => launchCompetitionDemoScenario(true)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold border ${
                  demoMode
                    ? "bg-amber-600 text-white border-amber-600"
                    : "bg-white text-amber-900 border-amber-300"
                }`}
              >
                Preview Winter Smog Fixture
              </button>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4 text-xs">
            {[
              { step: "1. Household Onboarding", desc: "Capture members, commutes, school timings & indoor setup", action: onStartOnboarding, cta: "Open Wizard" },
              { step: "2. Live Observations", desc: "CPCB / OpenAQ ground stations separated from forecasts", action: () => onNavigate("air_quality"), cta: "Air Quality" },
              { step: "3. Vulnerable Members", desc: "Identifies child (8 yrs) & grandmother (68 yrs) automatically", action: () => onNavigate("household"), cta: "Household" },
              { step: "4. Morning–Night Plan", desc: "Coordinated family actions + Clean-Air Windows", action: () => onNavigate("daily_plan"), cta: "Daily Plan" },
              { step: "5. Indoor Protection", desc: "Ventilation advisor + US EPA CADR/ACH purifier sizing", action: () => onNavigate("indoor_air"), cta: "Indoor Air" },
              { step: "6. Sustainable Impact", desc: "WRI India CO₂e calculator separate from personal exposure", action: () => onNavigate("sustainable"), cta: "Sustainable" },
              { step: "7. Explainable Gemini AI", desc: "Ask why actions were chosen grounded in live context", action: () => onAskAi("Why did UrbanBreathing prioritize indoor protection for Grandmother and Aarav today?"), cta: "Ask AI Why" },
            ].map((item) => (
              <div key={item.step} className="rounded-xl border border-slate-200 bg-slate-50 p-3 flex flex-col justify-between">
                <div>
                  <p className="font-bold text-slate-900">{item.step}</p>
                  <p className="mt-1 text-slate-600">{item.desc}</p>
                </div>
                <button
                  type="button"
                  onClick={item.action}
                  className="mt-2.5 self-start text-xs font-semibold text-teal-700 hover:underline"
                >
                  {item.cta} →
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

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
              a:
                obs?.dataType === "observation"
                  ? `${obs.source}: ${obs.category}`
                  : "Forecast active; check Air Quality tab",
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
