import type {
  AirQualityBundle,
  DailyPlanOutput,
  HouseholdMember,
  HouseholdProfile,
  StructuredRecommendation,
} from "@/types/domain";
import { deriveSeverityTier } from "@/lib/engine/aqi";
import { MEDICAL_DISCLAIMER_EN, MEDICAL_DISCLAIMER_HI } from "@/lib/engine/safety";
import {
  buildChildRecommendations,
  buildDailySummary,
  buildDataContextString,
  buildHouseholdRecommendations,
  buildPersonalizedGreeting,
  buildSeniorRecommendations,
  buildWorkerRecommendations,
  isChildMember,
  isSeniorMember,
  type PlannerContext,
} from "@/lib/engine/planner-builders";

/** Priority ranking weights for sorting top daily actions. */
const PRIORITY_WEIGHTS: Record<"high" | "medium" | "low", number> = {
  high: 3,
  medium: 2,
  low: 1,
};

/** Maximum number of top-priority cards highlighted on the home screen. */
const TOP_PRIORITY_LIMIT = 3;

/**
 * Generates a deterministic, rule-based personalized daily air-quality plan
 * tailored to household members, routines, indoor setup, and live observations.
 *
 * @param profile - Complete household profile including members and preferences.
 * @param aq - Current air quality observations, pollutants, and forecast bundle.
 * @returns Structured Morning/Afternoon/Evening/Night daily plan with priority actions.
 */
export function buildDeterministicDailyPlan(
  profile: HouseholdProfile,
  aq: AirQualityBundle
): DailyPlanOutput {
  const lang = profile.preferences.language;
  const severity = deriveSeverityTier({
    aqi: aq.observation.aqi,
    aqiStandard: aq.observation.aqiStandard,
    pm25: aq.pollutants.pm25.value,
    pm10: aq.pollutants.pm10.value,
  });

  const ctx: PlannerContext = {
    profile,
    aq,
    severity,
    contextLine: buildDataContextString(aq),
    bestWindow: aq.cleanAirWindows.find((w) => w.purpose !== "avoid"),
    avoidWindow: aq.cleanAirWindows.find((w) => w.purpose === "avoid"),
    isFreeBudget: profile.preferences.budget === "free_only" || profile.preferences.preferFreeOrLowCost,
  };

  const children = profile.members.filter(isChildMember);
  const workers = profile.members.filter((m) => m.role === "working_professional");
  const seniors = profile.members.filter(isSeniorMember);
  const isMultiGenerational =
    (workers.length > 0 ? 1 : 0) + (children.length > 0 ? 1 : 0) + (seniors.length > 0 ? 1 : 0) >= 2;

  const recs: StructuredRecommendation[] = [
    ...buildWorkerRecommendations(workers, ctx),
    ...buildChildRecommendations(children, ctx),
    ...buildSeniorRecommendations(seniors, ctx),
    ...buildHouseholdRecommendations(ctx, {
      isMultiGenerational,
      hasSeniors: seniors.length > 0,
      hasWorkers: workers.length > 0,
    }),
  ];

  const morningPlan = recs.filter((r) => r.timeBlock === "morning");
  const afternoonPlan = recs.filter((r) => r.timeBlock === "afternoon");
  const eveningPlan = recs.filter((r) => r.timeBlock === "evening");
  const nightPlan = recs.filter((r) => r.timeBlock === "night");

  const priorityActions = [...recs]
    .sort((a, b) => PRIORITY_WEIGHTS[b.priority] - PRIORITY_WEIGHTS[a.priority])
    .slice(0, TOP_PRIORITY_LIMIT);

  const cleanAirWindowSummary = ctx.bestWindow
    ? `Next comparatively lower-pollution window: ${ctx.bestWindow.label} (${ctx.bestWindow.avgPm25 !== null ? `~${ctx.bestWindow.avgPm25} µg/m³ PM2.5` : "model forecast"}).`
    : "No distinct cleaner-air window identified in the upcoming forecast; prioritize indoor source control.";

  return {
    generatedAt: new Date().toISOString(),
    aiEnhanced: false,
    greeting: buildPersonalizedGreeting(profile, severity, lang),
    dailySummary: buildDailySummary(profile, aq, severity),
    priorityActions,
    morningPlan,
    afternoonPlan,
    eveningPlan,
    nightPlan,
    cleanAirWindowSummary,
    disclaimer: lang === "hi" ? MEDICAL_DISCLAIMER_HI : MEDICAL_DISCLAIMER_EN,
  };
}

/**
 * Generates a short descriptive summary for onboarding completion.
 *
 * @param members - List of household members.
 * @returns Human-readable household composition and priority summary.
 */
export function generateHouseholdSummaryText(members: HouseholdMember[]): string {
  if (!members || members.length === 0) {
    return "No household members added yet.";
  }
  const workers = members.filter((m) => m.role === "working_professional").length;
  const children = members.filter(isChildMember).length;
  const seniors = members.filter(isSeniorMember).length;
  const others = Math.max(0, members.length - workers - children - seniors);

  const parts: string[] = [];
  if (workers > 0) parts.push(`${workers} working adult${workers > 1 ? "s" : ""}`);
  if (children > 0) parts.push(`${children} child/teen${children > 1 ? "ren" : ""}`);
  if (seniors > 0) parts.push(`${seniors} senior citizen${seniors > 1 ? "s" : ""}`);
  if (others > 0) parts.push(`${others} other household member${others > 1 ? "s" : ""}`);

  const priorities: string[] = [];
  if (children > 0) priorities.push("school commute & outdoor play adjustments");
  if (seniors > 0) priorities.push("elderly indoor air protection");
  if (workers > 0) priorities.push("lower-emission commuting");
  if (priorities.length === 0) priorities.push("balanced indoor & outdoor exposure reduction");

  return `Your household includes ${parts.join(", ")}. We will prioritize ${priorities.join(", ")}.`;
}
