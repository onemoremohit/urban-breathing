"use client";

import React, { useState } from "react";
import { ArrowRight, Clock, MapPin, Sparkles, Users, Wind } from "lucide-react";
import { useApp } from "@/context/AppContext";
import type { NavSectionId } from "@/components/layout/AppShell";
import { FreshnessBadge } from "@/components/ui/AqiBadge";
import { RecommendationCard } from "@/components/ui/RecommendationCard";
import { evaluateVentilationAdvice } from "@/lib/engine/indoor";
import { deriveSeverityTier } from "@/lib/engine/aqi";
import {
  isChildMember,
  isElevatedSeverity,
  isHighRiskSeverity,
  isSeniorMember,
} from "@/lib/engine/planner-builders";
import { createProfileFromPreset } from "@/lib/personas/presets";
import { DemoTourSection } from "./DemoTourSection";
import { FiveQuestionsSection } from "./FiveQuestionsSection";
import { HomeAirSnapshotCard } from "./HomeAirSnapshotCard";
import { HomeAttentionGrid, type MemberAttentionStatus } from "./HomeAttentionGrid";

interface Props {
  onNavigate: (section: NavSectionId) => void;
  onStartOnboarding: () => void;
  onAskAi: (question: string) => void;
}

/**
 * Home dashboard answering the 4 core daily household air-quality questions above the fold,
 * plus clean-air windows, indoor ventilation summary, priority cards, and optional demo tour.
 */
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

  const isElevated = isElevatedSeverity(severity);
  const isHighRisk = isHighRiskSeverity(severity);

  const allPlanCards = dailyPlan
    ? [
        ...dailyPlan.morningPlan,
        ...dailyPlan.afternoonPlan,
        ...dailyPlan.eveningPlan,
        ...dailyPlan.nightPlan,
      ]
    : [];

  const memberStatuses: MemberAttentionStatus[] = profile.members.map((m) => {
    const isChild = isChildMember(m);
    const isSenior = isSeniorMember(m);
    const isWorker = m.role === "working_professional";

    let attention: MemberAttentionStatus["attention"] = "Routine Care";
    let reason = "Follow standard cleaner-air habits";

    if (isSenior && isElevated) {
      attention = severity === "moderate" ? "Moderate Attention" : "High Attention";
      reason = `Early ${m.routine.morningWalkTime ?? "morning"} walk & indoor air protection`;
    } else if (isChild && isElevated) {
      attention = severity === "moderate" ? "Moderate Attention" : "High Attention";
      reason = `School travel & ${m.routine.outdoorPlayTime ?? "evening"} outdoor play`;
    } else if (isWorker && isHighRisk) {
      attention = "Moderate Attention";
      reason = `${m.routine.commuteDistanceKm ?? 10} km ${m.routine.commuteMode?.replace("_", " ") ?? "commute"} exposure`;
    }

    const firstActionForMember = allPlanCards.find((c) => c.targetMemberIds.includes(m.id));
    return {
      member: m,
      attention,
      reason,
      actionHeadline: firstActionForMember?.title ?? reason,
    };
  });

  const nextUsefulAction = dailyPlan?.priorityActions[0] ?? null;

  function launchCompetitionDemoScenario(useSimulatedSmog: boolean) {
    const demoProfile = createProfileFromPreset("multi_generational");
    updateProfile(demoProfile);
    toggleDemoMode(useSimulatedSmog);
    setShowDemoGuide(true);
  }

  return (
    <div className="space-y-6">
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
                className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-teal-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:ring-offset-1"
              >
                <Users className="h-4 w-4" />
                {t.home.startOnboarding}
              </button>
              <button
                type="button"
                onClick={() => launchCompetitionDemoScenario(false)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-teal-300 bg-white px-3.5 py-2.5 text-xs font-semibold text-teal-900 hover:bg-teal-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-1"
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

          <HomeAirSnapshotCard
            airQuality={airQuality}
            loadingAq={loadingAq}
            aqError={aqError}
            loadingLabel={t.common.loading}
          />
        </div>

        <HomeAttentionGrid
          city={profile.location.city}
          memberStatuses={memberStatuses}
          nextUsefulAction={nextUsefulAction}
          showDemoGuide={showDemoGuide}
          onToggleDemoGuide={() => setShowDemoGuide((v) => !v)}
          onNavigate={onNavigate}
          onAskAi={onAskAi}
        />
      </section>

      {showDemoGuide && (
        <DemoTourSection
          demoMode={demoMode}
          onLaunchDemo={launchCompetitionDemoScenario}
          onStartOnboarding={onStartOnboarding}
          onNavigate={onNavigate}
          onAskAi={onAskAi}
        />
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
              className="text-xs font-semibold text-sky-700 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 rounded"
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
              Indoor Air &amp; Ventilation Status
            </h2>
            <button
              type="button"
              onClick={() => onNavigate("indoor_air")}
              className="text-xs font-semibold text-teal-700 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 rounded"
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
            className="inline-flex items-center gap-1 text-sm font-semibold text-teal-700 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 rounded"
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

      <FiveQuestionsSection
        title={t.home.fiveQuestionsTitle}
        quickJumpAiLabel={t.home.quickJumpAi}
        observationSummary={
          obs?.dataType === "observation"
            ? `${obs.source}: ${obs.category}`
            : "Forecast active; check Air Quality tab"
        }
        memberCount={profile.members.length}
        scheduledActionsCount={(dailyPlan?.morningPlan.length ?? 0) + (dailyPlan?.eveningPlan.length ?? 0)}
        ventilationHeadline={ventilationAdvice?.headline ?? "Room & CADR guide"}
        onNavigate={onNavigate}
      />
    </div>
  );
}
