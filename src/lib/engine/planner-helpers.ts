import type {
  AirQualityBundle,
  CleanAirWindow,
  HouseholdMember,
  HouseholdProfile,
} from "@/types/domain";
import type { PollutionSeverityTier } from "@/lib/engine/aqi";

/** Shared context passed to role-specific and household recommendation builders. */
export interface PlannerContext {
  profile: HouseholdProfile;
  aq: AirQualityBundle;
  severity: PollutionSeverityTier;
  contextLine: string;
  bestWindow: CleanAirWindow | undefined;
  avoidWindow: CleanAirWindow | undefined;
  isFreeBudget: boolean;
}

/** Returns true when pollution severity is Poor, Very Poor, or Severe. */
export function isHighRiskSeverity(severity: PollutionSeverityTier): boolean {
  return severity === "poor" || severity === "very_poor" || severity === "severe";
}

/** Returns true when pollution severity is Moderate or higher. */
export function isElevatedSeverity(severity: PollutionSeverityTier): boolean {
  return severity === "moderate" || isHighRiskSeverity(severity);
}

/** Returns true if a household member is a child or teenager. */
export function isChildMember(member: HouseholdMember): boolean {
  return (
    member.ageGroup === "child_0_5" ||
    member.ageGroup === "child_6_12" ||
    member.ageGroup === "teen_13_17" ||
    member.role === "child"
  );
}

/** Returns true if a household member is a senior citizen (60+). */
export function isSeniorMember(member: HouseholdMember): boolean {
  return member.ageGroup === "senior_60_plus" || member.role === "senior_citizen";
}

/** Builds a human-readable context line summarizing the live station or forecast reading. */
export function buildDataContextString(aq: AirQualityBundle): string {
  const obs = aq.observation;
  const pm25 = aq.pollutants.pm25.value;
  if (obs.dataType === "unavailable") {
    const firstHour = aq.forecast.hours[0];
    return firstHour?.pm25 !== null && firstHour?.pm25 !== undefined
      ? `Live station reading unavailable; Open-Meteo model forecast shows ~${firstHour.pm25} µg/m³ PM2.5.`
      : "Live station observation is currently unavailable; precautionary guidance applied.";
  }
  const aqiText = obs.aqi !== null ? `${obs.aqiStandard} ${obs.aqi} (${obs.category})` : obs.category;
  const pmText = pm25 !== null ? `PM2.5: ${pm25} ${aq.pollutants.pm25.unit}` : "PM2.5 unavailable";
  return `${obs.source} at ${obs.station}: ${aqiText}, ${pmText} (${aq.freshness}).`;
}

/** Builds a time-of-day localized greeting tailored to household members and air severity. */
export function buildPersonalizedGreeting(
  profile: HouseholdProfile,
  severity: PollutionSeverityTier,
  lang: "en" | "hi"
): string {
  const hour = new Date().getHours();
  const timeWordEn = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const timeWordHi = hour < 12 ? "सुप्रभात" : hour < 17 ? "नमस्ते" : "शुभ संध्या";
  const city = profile.location.city;

  const hasChild = profile.members.some(isChildMember);
  const hasSenior = profile.members.some(isSeniorMember);
  const hasWorker = profile.members.some((m) => m.role === "working_professional");

  if (lang === "hi") {
    const condHiMap: Record<PollutionSeverityTier, string> = {
      severe: "गंभीर (Severe)",
      very_poor: "बहुत खराब (Very Poor)",
      poor: "खराब (Poor)",
      moderate: "मध्यम (Moderate)",
      low: "संतोषजनक",
      unknown: "अनिश्चित (डेटा सीमित)",
    };
    return `${timeWordHi}! ${city} में आज वायु गुणवत्ता ${condHiMap[severity]} स्तर पर है। यहाँ आपके परिवार की दिनचर्या के अनुसार आज की स्वच्छ-वायु योजना है।`;
  }

  const condEnMap: Record<PollutionSeverityTier, string> = {
    severe: "severe",
    very_poor: "very poor",
    poor: "poor",
    moderate: "moderate",
    low: "satisfactory",
    unknown: "unverified (station data limited)",
  };

  const focuses: string[] = [];
  if (hasChild) focuses.push("children's outdoor play & school travel");
  if (hasSenior) focuses.push("senior indoor protection");
  if (hasWorker) focuses.push("daily commute exposure");

  const focusSentence =
    focuses.length > 0
      ? `Today's plan prioritizes ${focuses.join(", ")}.`
      : "Here is your household's personalized clean-air plan.";

  return `${timeWordEn}! ${city}'s air quality is ${condEnMap[severity]} today. ${focusSentence}`;
}

/** Builds a concise summary of the environmental basis used for the daily plan. */
export function buildDailySummary(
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
