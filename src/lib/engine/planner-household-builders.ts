import type { StructuredRecommendation } from "@/types/domain";
import { isHighRiskSeverity, type PlannerContext } from "@/lib/engine/planner-helpers";

/**
 * Generates whole-household afternoon ventilation, evening kitchen source control,
 * night filter prep, and optional multi-generational errand coordination actions.
 */
export function buildHouseholdRecommendations(
  ctx: PlannerContext,
  flags: { isMultiGenerational: boolean; hasSeniors: boolean; hasWorkers: boolean }
): StructuredRecommendation[] {
  const { profile, aq, severity, contextLine, bestWindow, isFreeBudget } = ctx;
  const recs: StructuredRecommendation[] = [];
  const allMemberIds = profile.members.map((m) => m.id);
  const allMemberLabels = profile.members.map((m) => m.label);
  const targetLabels = allMemberLabels.length ? allMemberLabels : ["Household"];
  const isSevereOrVeryPoor = severity === "very_poor" || severity === "severe";

  recs.push({
    id: "household-afternoon-ventilation",
    timeBlock: "afternoon",
    targetMemberIds: allMemberIds,
    targetMemberLabels: targetLabels,
    category: "ventilation",
    title: isSevereOrVeryPoor
      ? "Keep outdoor air infiltration low — avoid wide-open windows"
      : bestWindow
      ? `Use ${bestWindow.label} as your brief Clean-Air Window`
      : "Manage afternoon indoor ventilation cautiously",
    what: isSevereOrVeryPoor
      ? "Keep exterior windows and balcony doors shut; run mechanical HEPA filtration if available."
      : bestWindow
      ? `Open windows briefly (10–15 mins) around ${bestWindow.label} for fresh air exchange and essential errands.`
      : "Ventilate only briefly during warmer afternoon hours if outdoor road dust is low.",
    how: isSevereOrVeryPoor
      ? "Use wet mopping instead of dry sweeping so settled dust isn't kicked back into indoor air."
      : "Open opposite windows for quick cross-ventilation, then close them before evening traffic/temperature drop.",
    why: "Blindly leaving windows open during elevated outdoor PM2.5 brings outdoor pollution indoors, while sealing forever without filtration traps cooking fumes.",
    todaysContext: bestWindow ? `${contextLine} Best forecast window: ${bestWindow.label}.` : contextLine,
    benefit: "Balances indoor fresh-air exchange against outdoor particulate infiltration.",
    cost: "Free",
    effort: "Easy",
    confidence: aq.forecast.hours.length > 0 ? "Medium" : "Low",
    confidenceReason:
      aq.forecast.hours.length > 0
        ? "Based on Open-Meteo hourly model forecast combined with current observation."
        : "Hourly forecast unavailable; conservative guidance applied.",
    limitations:
      "A comparatively lower-pollution window is not completely safe air; avoid opening windows if nearby construction or smoke is visible.",
    source: "US EPA Indoor Air Quality & Open-Meteo Forecast",
    priority: "medium",
  });

  const needsCookingCaution =
    profile.indoor.cookingFuel === "biomass" ||
    profile.indoor.cookingFuel === "lpg" ||
    !profile.indoor.exhaustVentsOutside;

  recs.push({
    id: "household-evening-kitchen",
    timeBlock: "evening",
    targetMemberIds: allMemberIds,
    targetMemberLabels: targetLabels,
    category: "cooking",
    title: needsCookingCaution
      ? "Control indoor cooking emissions during dinner preparation"
      : "Maintain clean kitchen exhaust habits during dinner",
    what: profile.indoor.hasKitchenExhaust
      ? "Switch on the kitchen exhaust fan/chimney 5 minutes before cooking and keep it running 10 minutes after."
      : "Keep kitchen door closed to bedrooms, crack a kitchen-only window during active frying/tadka, and use lids on pots.",
    how:
      profile.indoor.cookingFuel === "biomass"
        ? "If possible, transition primary cooking to LPG or electric induction to sharply cut indoor smoke."
        : "Avoid charring oils, minimize incense/agarbatti indoors, and keep children & seniors in another room while frying.",
    why: "Indoor cooking spikes PM2.5 and NO₂ sharply inside apartments, often exceeding outdoor concentrations if unvented.",
    todaysContext: `Household uses ${profile.indoor.cookingFuel.toUpperCase()} (${profile.indoor.hasKitchenExhaust ? "exhaust available" : "no kitchen exhaust"}).`,
    benefit: "Prevents indoor PM2.5 and NO₂ buildup across living spaces and bedrooms.",
    cost: "Free",
    effort: "Easy",
    confidence: "High",
    confidenceReason: "Directly tailored to your household's cooking fuel and exhaust setup.",
    limitations:
      "Exhaust fans require a slight make-up airflow path; non-ducted recirculating hoods do not vent NO₂ outdoors.",
    source: "WHO Indoor Air Quality Guidelines & ALA",
    cheaperAlternative: "Cooking with lids on pots and opening only the kitchen window during peak smoke costs nothing.",
    priority: needsCookingCaution ? "high" : "medium",
  });

  recs.push({
    id: "household-night-prep",
    timeBlock: "night",
    targetMemberIds: allMemberIds,
    targetMemberLabels: targetLabels,
    category: "indoor_cleaning",
    title: profile.indoor.hasAirPurifier
      ? "Nighttime HEPA routine & filter check"
      : "Nighttime dust control & tomorrow's air prep",
    what: profile.indoor.hasAirPurifier
      ? profile.indoor.filterStatus === "overdue"
        ? "Your purifier filter is marked overdue — vacuum the outer pre-filter mesh gently and plan a True HEPA replacement soon."
        : "Run purifier on Sleep/Low mode in the primary bedroom (priority: children/seniors) with doors closed."
      : "Damp-wipe bedside surfaces, keep shoes outside the door, and review tomorrow morning's forecast before setting alarms.",
    how: "Avoid dry dusting or aerosol room fresheners before bedtime.",
    why: "Reducing resuspended dust overnight keeps sleeping quarters cleaner for 7–8 continuous hours.",
    todaysContext: contextLine,
    benefit: "Supports cleaner overnight indoor air and readiness for tomorrow's morning conditions.",
    cost: profile.indoor.filterStatus === "overdue" && !isFreeBudget ? "Moderate-cost" : "Free",
    effort: "Easy",
    confidence: "High",
    confidenceReason: "Matched to indoor purifier and filter status.",
    limitations: "Dust wiping lowers resuspended particles but cannot remove fine outdoor smoke entering through unsealed gaps.",
    source: "US EPA Home Air Cleaner Guidance",
    cheaperAlternative: "Vacuuming the reusable outer pre-filter extends the main HEPA filter life without immediate cost.",
    priority: "medium",
  });

  if (flags.isMultiGenerational) {
    recs.push({
      id: "household-coordinated-errands",
      timeBlock: "afternoon",
      targetMemberIds: allMemberIds,
      targetMemberLabels: allMemberLabels,
      category: "errands",
      title: "Coordinate errands & clean-air zoning across generations",
      what:
        flags.hasSeniors && flags.hasWorkers
          ? "Have commuting adults batch grocery/pharmacy errands on their return trip so senior citizens avoid unnecessary outdoor trips."
          : "Align family outdoor errands with the afternoon Clean-Air Window and keep children & seniors together in the lowest-draft indoor room.",
      how:
        profile.indoor.hasAirPurifier
          ? "Concentrate afternoon family time in one closed room where your HEPA purifier runs, rather than leaving doors open across the whole flat."
          : "Keep one interior room well-sealed and damp-mopped as a shared quiet clean-air zone during peak smog hours.",
      why: "Multi-generational homes protect everyone best when lower-vulnerability adults absorb essential outdoor errands and indoor filtration/sealing focuses on shared spaces.",
      todaysContext: contextLine,
      benefit: "Minimizes cumulative outdoor exposure for children and seniors while avoiding duplicate household vehicle trips.",
      cost: "Free",
      effort: "Easy",
      confidence: "High",
      confidenceReason: "Generated specifically for multi-member household composition and schedules.",
      limitations: "Personal exposure reduction is separate from emissions savings; errands still depend on local shop proximity.",
      source: "UrbanBreathing Multi-Generational Household Protocol & ALA",
      priority: isHighRiskSeverity(severity) ? "high" : "medium",
    });
  }

  return recs;
}
