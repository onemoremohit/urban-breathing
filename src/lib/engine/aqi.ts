import type {
  CPCBCategory,
  DataFreshness,
  PollutantMap,
  PollutantReading,
} from "@/types/domain";

/**
 * Official CPCB National Air Quality Index (India) breakpoints.
 * Note:
 * - PM2.5, PM10, NO2, SO2, NH3 are 24-hour averages in µg/m³.
 * - O3 is 8-hour average in µg/m³.
 * - CO is 8-hour average in mg/m³.
 * Reference: Central Pollution Control Board (CPCB), Ministry of Environment, Forest and Climate Change, Govt. of India.
 */
interface Breakpoint {
  cLow: number;
  cHigh: number;
  iLow: number;
  iHigh: number;
}

export const CPCB_BREAKPOINTS: Record<string, Breakpoint[]> = {
  pm25: [
    { cLow: 0, cHigh: 30, iLow: 0, iHigh: 50 },
    { cLow: 31, cHigh: 60, iLow: 51, iHigh: 100 },
    { cLow: 61, cHigh: 90, iLow: 101, iHigh: 200 },
    { cLow: 91, cHigh: 120, iLow: 201, iHigh: 300 },
    { cLow: 121, cHigh: 250, iLow: 301, iHigh: 400 },
    { cLow: 251, cHigh: 500, iLow: 401, iHigh: 500 },
  ],
  pm10: [
    { cLow: 0, cHigh: 50, iLow: 0, iHigh: 50 },
    { cLow: 51, cHigh: 100, iLow: 51, iHigh: 100 },
    { cLow: 101, cHigh: 250, iLow: 101, iHigh: 200 },
    { cLow: 251, cHigh: 350, iLow: 201, iHigh: 300 },
    { cLow: 351, cHigh: 430, iLow: 301, iHigh: 400 },
    { cLow: 431, cHigh: 600, iLow: 401, iHigh: 500 },
  ],
  no2: [
    { cLow: 0, cHigh: 40, iLow: 0, iHigh: 50 },
    { cLow: 41, cHigh: 80, iLow: 51, iHigh: 100 },
    { cLow: 81, cHigh: 180, iLow: 101, iHigh: 200 },
    { cLow: 181, cHigh: 280, iLow: 201, iHigh: 300 },
    { cLow: 281, cHigh: 400, iLow: 301, iHigh: 400 },
    { cLow: 401, cHigh: 800, iLow: 401, iHigh: 500 },
  ],
  o3: [
    { cLow: 0, cHigh: 50, iLow: 0, iHigh: 50 },
    { cLow: 51, cHigh: 100, iLow: 51, iHigh: 100 },
    { cLow: 101, cHigh: 168, iLow: 101, iHigh: 200 },
    { cLow: 169, cHigh: 208, iLow: 201, iHigh: 300 },
    { cLow: 209, cHigh: 748, iLow: 301, iHigh: 400 },
    { cLow: 749, cHigh: 1000, iLow: 401, iHigh: 500 },
  ],
  co: [
    { cLow: 0, cHigh: 1.0, iLow: 0, iHigh: 50 },
    { cLow: 1.1, cHigh: 2.0, iLow: 51, iHigh: 100 },
    { cLow: 2.1, cHigh: 10.0, iLow: 101, iHigh: 200 },
    { cLow: 10.1, cHigh: 17.0, iLow: 201, iHigh: 300 },
    { cLow: 17.1, cHigh: 34.0, iLow: 301, iHigh: 400 },
    { cLow: 34.1, cHigh: 50.0, iLow: 401, iHigh: 500 },
  ],
  so2: [
    { cLow: 0, cHigh: 40, iLow: 0, iHigh: 50 },
    { cLow: 41, cHigh: 80, iLow: 51, iHigh: 100 },
    { cLow: 81, cHigh: 380, iLow: 101, iHigh: 200 },
    { cLow: 381, cHigh: 800, iLow: 201, iHigh: 300 },
    { cLow: 801, cHigh: 1600, iLow: 301, iHigh: 400 },
    { cLow: 1601, cHigh: 2400, iLow: 401, iHigh: 500 },
  ],
  nh3: [
    { cLow: 0, cHigh: 200, iLow: 0, iHigh: 50 },
    { cLow: 201, cHigh: 400, iLow: 51, iHigh: 100 },
    { cLow: 401, cHigh: 800, iLow: 101, iHigh: 200 },
    { cLow: 801, cHigh: 1200, iLow: 201, iHigh: 300 },
    { cLow: 1201, cHigh: 1800, iLow: 301, iHigh: 400 },
    { cLow: 1801, cHigh: 2400, iLow: 401, iHigh: 500 },
  ],
};

/**
 * Computes an individual CPCB sub-index using linear interpolation.
 * Returns null if pollutant is invalid or out of defined non-negative bounds.
 */
export function computeCPCBSubIndex(
  pollutant: keyof typeof CPCB_BREAKPOINTS,
  concentration: number | null | undefined
): number | null {
  if (concentration === null || concentration === undefined || Number.isNaN(concentration) || concentration < 0) {
    return null;
  }

  const table = CPCB_BREAKPOINTS[pollutant];
  if (!table) return null;

  // For concentrations between integer breakpoints (e.g. 30.4), round to nearest integer except CO (1 decimal)
  const val = pollutant === "co" ? Math.round(concentration * 10) / 10 : Math.round(concentration);

  for (const bp of table) {
    if (val >= bp.cLow && val <= bp.cHigh) {
      const sub = ((bp.iHigh - bp.iLow) / (bp.cHigh - bp.cLow)) * (val - bp.cLow) + bp.iLow;
      return Math.round(sub);
    }
  }

  // Above highest defined breakpoint
  const last = table[table.length - 1];
  if (val > last.cHigh) {
    return 500;
  }

  return null;
}

export interface CPCBCalculationResult {
  aqi: number | null;
  category: CPCBCategory;
  dominantPollutant: string | null;
  validPollutantCount: number;
  hasParticulateMatter: boolean;
  subIndices: Record<string, number | null>;
  methodologyNote: string;
}

export interface CPCBCalculationOptions {
  /**
   * When true (required for OpenAQ raw sensor aggregation), enforces:
   * - 24-hour average with >= 16 hourly readings for PM2.5, PM10, NO2, SO2, NH3
   * - 8-hour average with >= 6 hourly readings for CO, O3
   */
  requireAveragingValidation?: boolean;
}

const POLLUTANTS_8HR = new Set(["co", "o3"]);

function isValidMicrogramUnit(unit: string): boolean {
  const u = unit.trim().toLowerCase();
  return u === "µg/m³" || u === "ug/m3" || u === "μg/m³";
}

function isValidMgUnit(unit: string): boolean {
  const u = unit.trim().toLowerCase();
  return u === "mg/m³" || u === "mg/m3";
}

/**
 * Official CPCB rule:
 * - Minimum 3 pollutants must have valid sub-indices.
 * - At least one of the 3 must be PM2.5 or PM10.
 * - 24-hr avg (>=16 hourly readings) for PM2.5, PM10, NO2, SO2, NH3; 8-hr avg (>=6 hourly readings) for CO, O3.
 * - Compatible concentration units (µg/m³; mg/m³ for CO).
 * - Overall AQI = max(subIndices).
 * If requirements are NOT met, we NEVER manufacture a CPCB AQI.
 */
export function calculateOfficialCPCBAqi(
  pollutants: Partial<PollutantMap>,
  options: CPCBCalculationOptions = {}
): CPCBCalculationResult {
  const keys: Array<keyof typeof CPCB_BREAKPOINTS> = ["pm25", "pm10", "no2", "so2", "co", "o3", "nh3"];
  const subIndices: Record<string, number | null> = {};
  const validEntries: Array<{ key: string; subIndex: number }> = [];

  for (const key of keys) {
    const reading = pollutants[key as keyof PollutantMap] as PollutantReading | undefined;
    if (!reading || reading.value === null || reading.value === undefined) {
      subIndices[key] = null;
      continue;
    }

    // Strict unit validation: never feed ppb/ppm or precomputed sub-indices into concentration breakpoints
    let valueInExpectedUnit: number | null = null;
    if (key === "co") {
      if (isValidMgUnit(reading.unit)) {
        valueInExpectedUnit = reading.value;
      } else if (isValidMicrogramUnit(reading.unit)) {
        valueInExpectedUnit = reading.value / 1000;
      }
    } else if (isValidMicrogramUnit(reading.unit)) {
      valueInExpectedUnit = reading.value;
    }

    if (valueInExpectedUnit === null) {
      subIndices[key] = null;
      continue;
    }

    // Strict averaging-period & minimum sample count validation
    if (options.requireAveragingValidation) {
      const is8hr = POLLUTANTS_8HR.has(key);
      const expectedWindow = is8hr ? 8 : 24;
      const minSamples = is8hr ? 6 : 16;
      if (
        reading.windowHours !== expectedWindow ||
        reading.sampleCount === undefined ||
        reading.sampleCount < minSamples
      ) {
        subIndices[key] = null;
        continue;
      }
    }

    const sub = computeCPCBSubIndex(key, valueInExpectedUnit);
    subIndices[key] = sub;
    if (sub !== null) {
      validEntries.push({ key, subIndex: sub });
    }
  }

  const hasPm = subIndices.pm25 !== null || subIndices.pm10 !== null;
  const validCount = validEntries.length;

  if (validCount < 3 || !hasPm) {
    return {
      aqi: null,
      category: "Unavailable",
      dominantPollutant:
        validEntries.length > 0
          ? formatPollutantLabel(validEntries.sort((a, b) => b.subIndex - a.subIndex)[0].key)
          : null,
      validPollutantCount: validCount,
      hasParticulateMatter: hasPm,
      subIndices,
      methodologyNote: options.requireAveragingValidation
        ? "CPCB AQI requires >=3 pollutants (including PM2.5 or PM10) in compatible units (µg/m³; mg/m³ for CO) with >=16/24 hourly readings (24h pollutants) and >=6/8 hourly readings (CO/O₃). Raw concentrations are displayed instead."
        : "India CPCB AQI requires valid readings for at least 3 pollutants including PM2.5 or PM10. Raw pollutant concentrations are shown instead.",
    };
  }

  validEntries.sort((a, b) => b.subIndex - a.subIndex);
  const worst = validEntries[0];

  return {
    aqi: worst.subIndex,
    category: classifyCPCBCategory(worst.subIndex),
    dominantPollutant: formatPollutantLabel(worst.key),
    validPollutantCount: validCount,
    hasParticulateMatter: true,
    subIndices,
    methodologyNote: options.requireAveragingValidation
      ? "Calculated using CPCB piecewise linear breakpoints from verified 24-hr (>=16/24h) and 8-hr (>=6/8h) station averages (not an official CPCB API feed)."
      : "Calculated using official CPCB India National AQI piecewise linear breakpoints (max sub-index across >=3 pollutants including PM2.5/PM10).",
  };
}

export function classifyCPCBCategory(aqi: number | null): CPCBCategory {
  if (aqi === null || Number.isNaN(aqi)) return "Unavailable";
  if (aqi <= 50) return "Good";
  if (aqi <= 100) return "Satisfactory";
  if (aqi <= 200) return "Moderate";
  if (aqi <= 300) return "Poor";
  if (aqi <= 400) return "Very Poor";
  return "Severe";
}

export function classifyUSAqiCategory(usAqi: number | null): string {
  if (usAqi === null || Number.isNaN(usAqi)) return "Unavailable";
  if (usAqi <= 50) return "Good (US AQI)";
  if (usAqi <= 100) return "Moderate (US AQI)";
  if (usAqi <= 150) return "Unhealthy for Sensitive Groups (US AQI)";
  if (usAqi <= 200) return "Unhealthy (US AQI)";
  if (usAqi <= 300) return "Very Unhealthy (US AQI)";
  return "Hazardous (US AQI)";
}

export function formatPollutantLabel(key: string): string {
  const map: Record<string, string> = {
    pm25: "PM2.5",
    pm10: "PM10",
    no2: "NO₂",
    so2: "SO₂",
    co: "CO",
    o3: "O₃",
    nh3: "NH₃",
  };
  return map[key.toLowerCase()] ?? key.toUpperCase();
}

/**
 * Evaluates observation freshness from ISO timestamp.
 * - <= 180 minutes (3 hours): fresh
 * - 181 to 720 minutes (3-12 hours): aging
 * - > 720 minutes (> 12 hours): stale
 */
export function evaluateFreshness(
  timestampIso: string | null | undefined,
  now: Date = new Date()
): { freshness: DataFreshness; ageMinutes: number | null } {
  if (!timestampIso) {
    return { freshness: "unavailable", ageMinutes: null };
  }
  const parsed = new Date(timestampIso);
  if (Number.isNaN(parsed.getTime())) {
    return { freshness: "unavailable", ageMinutes: null };
  }
  const diffMinutes = Math.max(0, Math.round((now.getTime() - parsed.getTime()) / 60000));
  if (diffMinutes <= 180) {
    return { freshness: "fresh", ageMinutes: diffMinutes };
  }
  if (diffMinutes <= 720) {
    return { freshness: "aging", ageMinutes: diffMinutes };
  }
  return { freshness: "stale", ageMinutes: diffMinutes };
}

/**
 * Unified severity tier (1 to 5) derived cleanly without mixing standards:
 * Priority: India CPCB AQI -> US AQI -> PM2.5 µg/m³ -> unknown (2 precautionary)
 */
export type PollutionSeverityTier = "low" | "moderate" | "poor" | "very_poor" | "severe" | "unknown";

export function deriveSeverityTier(params: {
  aqi: number | null;
  aqiStandard: string;
  pm25: number | null;
  pm10: number | null;
}): PollutionSeverityTier {
  const { aqi, aqiStandard, pm25, pm10 } = params;

  if (aqi !== null) {
    if (aqiStandard === "India CPCB" || aqiStandard === "CPCB-Methodology (OpenAQ 24h/8h)") {
      if (aqi <= 50) return "low";
      if (aqi <= 100) return "moderate";
      if (aqi <= 200) return "moderate";
      if (aqi <= 300) return "poor";
      if (aqi <= 400) return "very_poor";
      return "severe";
    }
    if (aqiStandard === "US EPA") {
      if (aqi <= 50) return "low";
      if (aqi <= 100) return "moderate";
      if (aqi <= 150) return "poor";
      if (aqi <= 200) return "very_poor";
      return "severe";
    }
  }

  // Fallback to raw PM2.5 (using CPCB 24h bands)
  if (pm25 !== null) {
    if (pm25 <= 30) return "low";
    if (pm25 <= 60) return "moderate";
    if (pm25 <= 90) return "poor";
    if (pm25 <= 120) return "very_poor";
    return "severe";
  }

  if (pm10 !== null) {
    if (pm10 <= 50) return "low";
    if (pm10 <= 100) return "moderate";
    if (pm10 <= 250) return "poor";
    if (pm10 <= 350) return "very_poor";
    return "severe";
  }

  return "unknown";
}
