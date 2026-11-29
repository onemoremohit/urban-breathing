import type {
  AirQualityBundle,
  DailyPlanOutput,
  HouseholdMember,
  HouseholdProfile,
  StructuredRecommendation,
} from "@/types/domain";
import { deriveSeverityTier, type PollutionSeverityTier } from "@/lib/engine/aqi";
import { MEDICAL_DISCLAIMER_EN, MEDICAL_DISCLAIMER_HI } from "@/lib/engine/safety";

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

  const recs: StructuredRecommendation[] = [];
  const contextLine = buildDataContextString(aq);
  const bestWindow = aq.cleanAirWindows.find((w) => w.purpose !== "avoid");
  const avoidWindow = aq.cleanAirWindows.find((w) => w.purpose === "avoid");

  const children = profile.members.filter(
    (m) => m.ageGroup === "child_0_5" || m.ageGroup === "child_6_12" || m.ageGroup === "teen_13_17" || m.role === "child"
  );
  const workers = profile.members.filter((m) => m.role === "working_professional");
  const seniors = profile.members.filter(
    (m) => m.ageGroup === "senior_60_plus" || m.role === "senior_citizen"
  );
  const isFreeBudget = profile.preferences.budget === "free_only" || profile.preferences.preferFreeOrLowCost;
  const isMultiGenerational =
    (workers.length > 0 ? 1 : 0) + (children.length > 0 ? 1 : 0) + (seniors.length > 0 ? 1 : 0) >= 2;

  // 1. Working professional commute & WFH logic
  for (const worker of workers) {
    const mode = worker.routine.commuteMode ?? "car_solo";
    const dep = worker.routine.commuteDeparture ?? "08:30";
    const ret = worker.routine.commuteReturn ?? "18:30";
    const canWfh =
      worker.routine.wfhFlexibility === "hybrid" ||
      worker.routine.wfhFlexibility === "full" ||
      profile.preferences.wfhFlexibility === "hybrid" ||
      profile.preferences.wfhFlexibility === "full";

    if (severity === "poor" || severity === "very_poor" || severity === "severe") {
      recs.push({
        id: `worker-morning-commute-${worker.id}`,
        timeBlock: "morning",
        targetMemberIds: [worker.id],
        targetMemberLabels: [worker.label],
        category: "commute",
        title: canWfh
          ? `Use remote work or shift ${worker.label}'s ${dep} commute`
          : `Protect ${worker.label}'s ${dep} commute & switch from high-exposure travel`,
        what: canWfh
          ? "Work from home today if duties allow, or reschedule commute outside peak morning smog."
          : mode === "two_wheeler" || mode === "walk_cycle" || mode === "auto_rickshaw"
          ? isFreeBudget
            ? "Shift travel away from peak rush corridors, avoid idling junctions, and use enclosed public transit where available."
            : "Avoid open-air commuting; switch to enclosed metro/bus or use a well-fitted N95/FFP2 respirator."
          : "Keep vehicle windows closed on recirculation mode and prefer metro/shared transit where practical.",
        how: canWfh
          ? "Coordinate a WFH day during high-pollution conditions; if travelling, leave after morning inversion lifts and wear a snug N95 mask at stations/roadsides."
          : "Choose less congested arterial routes or enclosed metro transit; avoid waiting directly beside idling diesel traffic.",
        why: `${worker.label} commutes (${worker.routine.commuteDistanceKm ?? 10} km) during peak morning buildup when ground-level particulate accumulation is high.`,
        todaysContext: contextLine,
        benefit: "Reduces direct roadside fine-particulate inhalation during daily commuting hours.",
        cost: canWfh || isFreeBudget ? "Free" : "Low-cost",
        effort: canWfh ? "Easy" : "Moderate",
        confidence: aq.observation.dataType === "observation" ? "High" : "Medium",
        confidenceReason:
          aq.observation.dataType === "observation"
            ? `Backed by ${aq.observation.source} observation and hourly forecast.`
            : "Based on modelled forecast; live station observation was unavailable.",
        limitations:
          "Personal exposure reduction depends on actual traffic congestion, cabin ventilation, and mask seal; emissions reduction is tracked separately.",
        source: "AirNow / CPCB Commute Exposure Guidance",
        cheaperAlternative: "Walk away from main traffic lanes and keep existing cloth/surgical masks only as dust barrier while prioritizing N95 when available.",
        priority: "high",
      });

      recs.push({
        id: `worker-evening-return-${worker.id}`,
        timeBlock: "evening",
        targetMemberIds: [worker.id],
        targetMemberLabels: [worker.label],
        category: "commute",
        title: `Plan ${worker.label}'s ${ret} return commute to avoid solo vehicle emissions`,
        what:
          mode === "car_solo" && profile.preferences.willingPublicTransport
            ? "Replace the solo car return trip with metro, bus, or carpool when feasible."
            : "Keep evening commute enclosed and skip outdoor roadside errands on the way home.",
        how: avoidWindow
          ? `Peak forecast pollution aligns around ${avoidWindow.label}; combine errands online or delay non-urgent stops.`
          : "Travel directly home with cabin air on recirculation; wash face and hands after arriving indoors.",
        why: "Evening traffic emissions coincide with cooling temperatures that trap pollutants near street level.",
        todaysContext: contextLine,
        benefit: "Lowers both evening commuter exposure and household per-trip tailpipe emissions.",
        cost: "Free",
        effort: "Moderate",
        confidence: "High",
        confidenceReason: "Combines user commute schedule with winter evening dispersion patterns and current readings.",
        limitations:
          "Shared transit lowers per-person tailpipe emissions, though station/bus cabin air quality depends on route congestion and ventilation.",
        source: "CPCB & WRI India Urban Mobility Guidance",
        cheaperAlternative: "Share a ride with a coworker on the same corridor at zero extra cost.",
        priority: "medium",
      });
    } else {
      recs.push({
        id: `worker-moderate-commute-${worker.id}`,
        timeBlock: "morning",
        targetMemberIds: [worker.id],
        targetMemberLabels: [worker.label],
        category: "commute",
        title: `Lower-emission commute check for ${worker.label} (${dep})`,
        what:
          mode === "car_solo" && profile.preferences.willingPublicTransport
            ? "Opt for metro, bus, or carpool for today's office trip."
            : "Maintain your regular commute while avoiding heavy idling junctions where possible.",
        how: "Check the hourly forecast before leaving; choose shaded, lower-traffic feeder routes.",
        why: `Current conditions (${severity}) allow normal travel while keeping transport emissions lower.`,
        todaysContext: contextLine,
        benefit: "Cuts daily transport CO₂e and avoids unnecessary exposure spikes.",
        cost: "Free",
        effort: "Easy",
        confidence: "Medium",
        confidenceReason: "Matched to current observation and user's transport willingness.",
        limitations:
          "Even on moderate days, busy junctions can cause localized exposure spikes; route choice still matters.",
        source: "WRI India Transport Framework",
        priority: "low",
      });
    }
  }

  // 2. Children & school-going logic
  for (const child of children) {
    const playTime = child.routine.outdoorPlayTime ?? "17:00-18:00";
    const schoolTransport = child.routine.schoolTransport ?? "school_bus";
    const isHighRiskAir = severity === "poor" || severity === "very_poor" || severity === "severe";

    recs.push({
      id: `child-school-travel-${child.id}`,
      timeBlock: "morning",
      targetMemberIds: [child.id],
      targetMemberLabels: [child.label],
      category: "child_outdoor",
      title: isHighRiskAir
        ? `Protect ${child.label} during ${child.routine.schoolTiming ?? "morning"} school commute`
        : `Monitor morning school travel for ${child.label}`,
      what: isHighRiskAir
        ? `Keep ${schoolTransport.replace("_", " ")} windows closed if traffic is dense and equip ${child.label} with a child-sized well-fitting mask for open waiting areas.`
        : `Normal school travel is reasonable today; avoid lingering near idling school buses at drop-off.`,
      how: "Wait inside school gates or home until the vehicle arrives instead of standing beside idling tailpipes.",
      why: "Children breathe faster per kilogram of body weight than adults, making peak morning traffic exposure disproportionately higher.",
      todaysContext: contextLine,
      benefit: "Reduces fine particulate dose during morning school transit.",
      cost: isHighRiskAir ? "Low-cost" : "Free",
      effort: "Easy",
      confidence: "High",
      confidenceReason: "Grounded in pediatric air-pollution guidance (WHO / ALA) and local observation.",
      limitations:
        "Mask effectiveness for children depends on snug fit and comfort; minimizing time near idling vehicles remains essential.",
      source: "WHO & American Lung Association",
      cheaperAlternative: "Minimize roadside waiting time inside enclosed waiting areas at zero cost.",
      priority: isHighRiskAir ? "high" : "medium",
    });

    recs.push({
      id: `child-evening-play-${child.id}`,
      timeBlock: "evening",
      targetMemberIds: [child.id],
      targetMemberLabels: [child.label],
      category: "child_outdoor",
      title: isHighRiskAir
        ? `Move ${child.label}'s ${playTime} outdoor play indoors today`
        : `Adjust ${child.label}'s ${playTime} play intensity using forecast`,
      what: isHighRiskAir
        ? "Replace evening outdoor play or sports practice with active indoor games, stretching, reading, or creative play."
        : bestWindow
        ? `Prefer outdoor play during comparatively lower-burden window (${bestWindow.label}) and keep strenuous sprints shorter.`
        : "Keep outdoor play moderate and avoid dusty playgrounds near busy roads.",
      how: isHighRiskAir
        ? "Set up an indoor movement circuit, board games, or hallway activity; coordinate with school coaches to move sports indoors."
        : "Choose parks set back from main roads and hydrate well.",
      why: isHighRiskAir
        ? `Elevated particulate levels around ${playTime} increase inhaled dose during vigorous breathing.`
        : "Choosing lower-pollution windows and off-road parks lowers inhaled particle dose.",
      todaysContext: contextLine,
      benefit: "Directly lowers the child's daily particulate exposure during active breathing.",
      cost: "Free",
      effort: "Easy",
      confidence: aq.forecast.hours.length > 0 ? "High" : "Medium",
      confidenceReason: "Combines child play schedule with live readings and hourly PM2.5 trend.",
      limitations:
        "Forecast curves represent regional modelled trends and may miss hyper-local street dust or leaf burning.",
      source: "AirNow Activity Guide & WHO",
      priority: isHighRiskAir ? "high" : "medium",
    });
  }

  // 3. Senior citizen logic
  for (const senior of seniors) {
    const walkTime = senior.routine.morningWalkTime ?? "06:30";
    const isElevated = severity === "poor" || severity === "very_poor" || severity === "severe" || severity === "moderate";

    recs.push({
      id: `senior-morning-walk-${senior.id}`,
      timeBlock: "morning",
      targetMemberIds: [senior.id],
      targetMemberLabels: [senior.label],
      category: "senior_protection",
      title:
        severity === "poor" || severity === "very_poor" || severity === "severe"
          ? `Skip ${senior.label}'s early ${walkTime} outdoor walk — switch to indoor mobility`
          : `Shift ${senior.label}'s ${walkTime} walk to a warmer, cleaner-air window`,
      what:
        severity === "poor" || severity === "very_poor" || severity === "severe"
          ? "Avoid early-morning outdoor walks today; do gentle indoor walking, chair yoga, or stretching indoors."
          : bestWindow
          ? `Delay outdoor walking from ${walkTime} to ${bestWindow.label} when atmospheric mixing lowers ground-level smog.`
          : "Keep morning walks short, gentle, and away from main roads.",
      how: "Early winter mornings often trap stagnant smoke near ground level before sunlight warms the air. Moving mobility indoors or later in the day avoids this peak.",
      why: `${senior.label} spends ~${senior.routine.typicalHoursIndoors ?? 20} hrs indoors and is more vulnerable to cold-morning smog spikes.`,
      todaysContext: contextLine,
      benefit: "Prevents early-morning cold smog exposure without sacrificing safe daily movement.",
      cost: "Free",
      effort: "Easy",
      confidence: "High",
      confidenceReason: "Winter diurnal inversion dynamics + household senior routine.",
      limitations:
        "General environmental guidance only; older adults with cardiac or respiratory conditions should follow their physician's activity plan.",
      source: "CPCB Winter Advisory & American Lung Association",
      priority: severity === "poor" || severity === "very_poor" || severity === "severe" ? "high" : "medium",
    });

    if (isElevated) {
      recs.push({
        id: `senior-indoor-bedroom-${senior.id}`,
        timeBlock: "night",
        targetMemberIds: [senior.id],
        targetMemberLabels: [senior.label],
        category: "purifier",
        title: `Prioritize clean sleeping air in ${senior.label}'s room`,
        what: profile.indoor.hasAirPurifier
          ? "Keep bedroom windows closed and run the HEPA air purifier continuously on medium/auto overnight."
          : "Seal obvious window gaps with damp cloth/draft strips and damp-mop the bedroom before evening.",
        how: profile.indoor.hasAirPurifier
          ? "Place the purifier at least 1–2 feet from walls/curtains and verify the filter isn't clogged."
          : "Keep bedroom doors closed during peak outdoor smog hours and avoid burning incense or mosquito coils inside.",
        why: `Because ${senior.label} spends most hours indoors, bedroom air quality determines the majority of total daily exposure.`,
        todaysContext: contextLine,
        benefit: "Improves overnight indoor air cleanliness in the household's highest-occupancy room.",
        cost: profile.indoor.hasAirPurifier ? "Free" : "Free",
        effort: "Easy",
        confidence: "High",
        confidenceReason: "Matches senior indoor occupancy profile with household purifier status.",
        limitations:
          "HEPA filtration lowers indoor fine particles when doors/windows stay shut, but does not remove all pollutants or guarantee zero health risk.",
        source: "US EPA Guide to Air Cleaners in the Home",
        priority: "high",
      });
    }
  }

  // 4. Afternoon Clean-Air Window & Ventilation Advisor
  const allMemberIds = profile.members.map((m) => m.id);
  const allMemberLabels = profile.members.map((m) => m.label);

  recs.push({
    id: "household-afternoon-ventilation",
    timeBlock: "afternoon",
    targetMemberIds: allMemberIds,
    targetMemberLabels: allMemberLabels.length ? allMemberLabels : ["Household"],
    category: "ventilation",
    title:
      severity === "very_poor" || severity === "severe"
        ? "Keep outdoor air infiltration low — avoid wide-open windows"
        : bestWindow
        ? `Use ${bestWindow.label} as your brief Clean-Air Window`
        : "Manage afternoon indoor ventilation cautiously",
    what:
      severity === "very_poor" || severity === "severe"
        ? "Keep exterior windows and balcony doors shut; run mechanical HEPA filtration if available."
        : bestWindow
        ? `Open windows briefly (10–15 mins) around ${bestWindow.label} for fresh air exchange and essential errands.`
        : "Ventilate only briefly during warmer afternoon hours if outdoor road dust is low.",
    how:
      severity === "very_poor" || severity === "severe"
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

  // 5. Evening Kitchen Source Control
  const needsCookingCaution =
    profile.indoor.cookingFuel === "biomass" ||
    profile.indoor.cookingFuel === "lpg" ||
    !profile.indoor.exhaustVentsOutside;

  recs.push({
    id: "household-evening-kitchen",
    timeBlock: "evening",
    targetMemberIds: allMemberIds,
    targetMemberLabels: allMemberLabels.length ? allMemberLabels : ["Household"],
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

  // 6. Night Filter Maintenance & Summary
  recs.push({
    id: "household-night-prep",
    timeBlock: "night",
    targetMemberIds: allMemberIds,
    targetMemberLabels: allMemberLabels.length ? allMemberLabels : ["Household"],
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

  // 7. Coordinated Multi-Generational Household Actions
  if (isMultiGenerational) {
    recs.push({
      id: "household-coordinated-errands",
      timeBlock: "afternoon",
      targetMemberIds: allMemberIds,
      targetMemberLabels: allMemberLabels,
      category: "errands",
      title: "Coordinate errands & clean-air zoning across generations",
      what:
        seniors.length > 0 && workers.length > 0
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
      priority: severity === "poor" || severity === "very_poor" || severity === "severe" ? "high" : "medium",
    });
  }

  const morningPlan = recs.filter((r) => r.timeBlock === "morning");
  const afternoonPlan = recs.filter((r) => r.timeBlock === "afternoon");
  const eveningPlan = recs.filter((r) => r.timeBlock === "evening");
  const nightPlan = recs.filter((r) => r.timeBlock === "night");

  const priorityActions = [...recs]
    .sort((a, b) => priorityScore(b.priority) - priorityScore(a.priority))
    .slice(0, 3);

  const greeting = buildPersonalizedGreeting(profile, aq, severity, lang);
  const dailySummary = buildDailySummary(profile, aq, severity);
  const cleanAirWindowSummary = bestWindow
    ? `Next comparatively lower-pollution window: ${bestWindow.label} (${bestWindow.avgPm25 !== null ? `~${bestWindow.avgPm25} µg/m³ PM2.5` : "model forecast"}).`
    : "No distinct cleaner-air window identified in the upcoming forecast; prioritize indoor source control.";

  return {
    generatedAt: new Date().toISOString(),
    aiEnhanced: false,
    greeting,
    dailySummary,
    priorityActions,
    morningPlan,
    afternoonPlan,
    eveningPlan,
    nightPlan,
    cleanAirWindowSummary,
    disclaimer: lang === "hi" ? MEDICAL_DISCLAIMER_HI : MEDICAL_DISCLAIMER_EN,
  };
}

function priorityScore(p: "high" | "medium" | "low"): number {
  if (p === "high") return 3;
  if (p === "medium") return 2;
  return 1;
}

function buildDataContextString(aq: AirQualityBundle): string {
  const obs = aq.observation;
  const pm25 = aq.pollutants.pm25.value;
  if (obs.dataType === "unavailable") {
    const firstHour = aq.forecast.hours[0];
    return firstHour?.pm25 !== null && firstHour?.pm25 !== undefined
      ? `Live station reading unavailable; Open-Meteo model forecast shows ~${firstHour.pm25} µg/m³ PM2.5.`
      : "Live station observation is currently unavailable; precautionary guidance applied.";
  }
  const aqiText = obs.aqi !== null ? `${obs.aqiStandard} ${obs.aqi} (${obs.category})` : obs.category;
  const pmText =
    pm25 !== null ? `PM2.5: ${pm25} ${aq.pollutants.pm25.unit}` : "PM2.5 unavailable";
  return `${obs.source} at ${obs.station}: ${aqiText}, ${pmText} (${aq.freshness}).`;
}

function buildPersonalizedGreeting(
  profile: HouseholdProfile,
  aq: AirQualityBundle,
  severity: PollutionSeverityTier,
  lang: "en" | "hi"
): string {
  const hour = new Date().getHours();
  const timeWordEn = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const timeWordHi = hour < 12 ? "सुप्रभात" : hour < 17 ? "नमस्ते" : "शुभ संध्या";
  const city = profile.location.city;

  const hasChild = profile.members.some((m) => m.ageGroup.startsWith("child") || m.role === "child");
  const hasSenior = profile.members.some((m) => m.ageGroup === "senior_60_plus" || m.role === "senior_citizen");
  const hasWorker = profile.members.some((m) => m.role === "working_professional");

  if (lang === "hi") {
    const condHi =
      severity === "severe"
        ? "गंभीर (Severe)"
        : severity === "very_poor"
        ? "बहुत खराब (Very Poor)"
        : severity === "poor"
        ? "खराब (Poor)"
        : severity === "moderate"
        ? "मध्यम (Moderate)"
        : severity === "low"
        ? "संतोषजनक"
        : "अनिश्चित (डेटा सीमित)";
    return `${timeWordHi}! ${city} में आज वायु गुणवत्ता ${condHi} स्तर पर है। यहाँ आपके परिवार की दिनचर्या के अनुसार आज की स्वच्छ-वायु योजना है।`;
  }

  const condText =
    severity === "severe"
      ? "severe"
      : severity === "very_poor"
      ? "very poor"
      : severity === "poor"
      ? "poor"
      : severity === "moderate"
      ? "moderate"
      : severity === "low"
      ? "satisfactory"
      : "unverified (station data limited)";

  const focuses: string[] = [];
  if (hasChild) focuses.push("children's outdoor play & school travel");
  if (hasSenior) focuses.push("senior indoor protection");
  if (hasWorker) focuses.push("daily commute exposure");

  const focusSentence =
    focuses.length > 0
      ? `Today's plan prioritizes ${focuses.join(", ")}.`
      : "Here is your household's personalized clean-air plan.";

  return `${timeWordEn}! ${city}'s air quality is ${condText} today. ${focusSentence}`;
}

function buildDailySummary(
  profile: HouseholdProfile,
  aq: AirQualityBundle,
  severity: PollutionSeverityTier
): string {
  const memberSummary = profile.members.map((m) => m.label).join(", ");
  const obs = aq.observation;
  if (obs.dataType === "unavailable") {
    return `Live monitoring station readings for ${profile.location.city} are currently unavailable. Precautionary recommendations for ${memberSummary || "your household"} use available forecast guidance.`;
  }
  return `Based on ${obs.source} (${obs.station}) reporting ${obs.aqi !== null ? `${obs.aqi} ${obs.aqiStandard}` : "raw pollutant readings"} (${severity.replace("_", " ")}), this plan adapts routines for ${memberSummary || "your household"}.`;
}

/**
 * Helper to generate a short descriptive summary for onboarding completion.
 */
export function generateHouseholdSummaryText(members: HouseholdMember[]): string {
  if (!members || members.length === 0) {
    return "No household members added yet.";
  }
  const workers = members.filter((m) => m.role === "working_professional").length;
  const children = members.filter(
    (m) => m.ageGroup === "child_0_5" || m.ageGroup === "child_6_12" || m.ageGroup === "teen_13_17" || m.role === "child"
  ).length;
  const seniors = members.filter((m) => m.ageGroup === "senior_60_plus" || m.role === "senior_citizen").length;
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
