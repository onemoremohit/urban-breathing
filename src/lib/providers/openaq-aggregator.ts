import { z } from "zod";
import type { LocationProfile, PollutantMap, PollutantReading } from "@/types/domain";
import { calculateOfficialCPCBAqi } from "@/lib/engine/aqi";
import { haversineDistanceKm } from "@/lib/providers/http";

export const MAX_OPENAQ_DISTANCE_KM = 25;
export const MAX_OPENAQ_RADIUS_METERS = MAX_OPENAQ_DISTANCE_KM * 1000;
const WITHIN_CITY_THRESHOLD_KM = 12;
const RECENT_STATION_CUTOFF_HOURS = 72;
const CPCB_24H_WINDOW_HOURS = 24;
const CPCB_24H_MIN_SAMPLES = 16;
const CPCB_8H_WINDOW_HOURS = 8;
const CPCB_8H_MIN_SAMPLES = 6;
const WINDOW_END_TOLERANCE_MS = 1800 * 1000;

export const CRITERIA_PARAMS = new Set(["pm25", "pm10", "no2", "so2", "co", "o3", "nh3"]);
const HOURS_8_PARAMS = new Set(["co", "o3"]);

export const OpenAQLocationsSchema = z.object({
  results: z
    .array(
      z.object({
        id: z.number(),
        name: z.string().nullable().optional(),
        locality: z.string().nullable().optional(),
        datetimeLast: z
          .object({
            utc: z.string().optional(),
            local: z.string().optional(),
          })
          .nullable()
          .optional(),
        coordinates: z
          .object({
            latitude: z.number(),
            longitude: z.number(),
          })
          .optional(),
        sensors: z
          .array(
            z.object({
              id: z.number(),
              name: z.string().optional(),
              parameter: z.object({
                id: z.number(),
                name: z.string(),
                units: z.string(),
              }),
            })
          )
          .optional(),
      })
    )
    .optional(),
});

export type OpenAQLocationItem = NonNullable<z.infer<typeof OpenAQLocationsSchema>["results"]>[number];

export interface HourlySensorInput {
  parameter: string;
  units: string;
  latestValue: number | null;
  latestTimestamp: string | null;
  hourlyMeasurements: Array<{ value: number; timestampUtc: string; flagged?: boolean }>;
}

/**
 * Selects the most geographically relevant & active OpenAQ station within MAX_OPENAQ_DISTANCE_KM.
 * Rejects stations without valid coordinates or beyond MAX_OPENAQ_DISTANCE_KM.
 */
export function selectRelevantOpenAQStation(
  locations: OpenAQLocationItem[],
  target: LocationProfile,
  nowMs: number = Date.now()
): { station: OpenAQLocationItem; distanceKm: number; localityScope: "within_city" | "nearest_regional" } | null {
  const recentCutoffMs = nowMs - RECENT_STATION_CUTOFF_HOURS * 3600 * 1000;

  const withDistance = locations
    .filter(
      (loc) =>
        loc.coordinates &&
        Number.isFinite(loc.coordinates.latitude) &&
        Number.isFinite(loc.coordinates.longitude)
    )
    .map((loc) => ({
      station: loc,
      distanceKm: haversineDistanceKm(
        target.latitude,
        target.longitude,
        loc.coordinates!.latitude,
        loc.coordinates!.longitude
      ),
      lastMs: loc.datetimeLast?.utc ? Date.parse(loc.datetimeLast.utc) : 0,
      hasCriteriaPm: (loc.sensors ?? []).some((s) => {
        const p = s.parameter.name.toLowerCase();
        return p === "pm25" || p === "pm10";
      }),
      sensorCount: loc.sensors?.length ?? 0,
    }))
    .filter((item) => item.distanceKm <= MAX_OPENAQ_DISTANCE_KM);

  if (withDistance.length === 0) {
    return null;
  }

  withDistance.sort((a, b) => {
    const aRecent = a.lastMs >= recentCutoffMs ? 1 : 0;
    const bRecent = b.lastMs >= recentCutoffMs ? 1 : 0;
    if (bRecent !== aRecent) return bRecent - aRecent;

    const aInCity = a.distanceKm <= WITHIN_CITY_THRESHOLD_KM ? 1 : 0;
    const bInCity = b.distanceKm <= WITHIN_CITY_THRESHOLD_KM ? 1 : 0;
    if (bInCity !== aInCity) return bInCity - aInCity;

    if (a.hasCriteriaPm !== b.hasCriteriaPm) return Number(b.hasCriteriaPm) - Number(a.hasCriteriaPm);
    if (Math.abs(a.distanceKm - b.distanceKm) > 1.5) return a.distanceKm - b.distanceKm;
    if (b.sensorCount !== a.sensorCount) return b.sensorCount - a.sensorCount;
    return b.lastMs - a.lastMs;
  });

  const chosen = withDistance[0];
  return {
    station: chosen.station,
    distanceKm: chosen.distanceKm,
    localityScope: chosen.distanceKm <= WITHIN_CITY_THRESHOLD_KM ? "within_city" : "nearest_regional",
  };
}

/**
 * Aggregates OpenAQ hourly sensor series into CPCB-compliant 24h (>=16 readings) or
 * 8h (>=6 readings) rolling averages within a compatible time window ending at referenceIso.
 */
export function aggregateOpenAQStationForCPCB(
  sensors: HourlySensorInput[],
  referenceIso: string | null
): { pollutants: Partial<PollutantMap>; sufficientForCpcb: boolean } {
  const refMs = referenceIso ? Date.parse(referenceIso) : NaN;
  const pollutants: Partial<PollutantMap> = {};

  for (const sensor of sensors) {
    const key = sensor.parameter.toLowerCase();
    if (!CRITERIA_PARAMS.has(key)) continue;

    const is8hr = HOURS_8_PARAMS.has(key);
    const windowHours = is8hr ? CPCB_8H_WINDOW_HOURS : CPCB_24H_WINDOW_HOURS;
    const minRequired = is8hr ? CPCB_8H_MIN_SAMPLES : CPCB_24H_MIN_SAMPLES;
    const windowStartMs = !Number.isNaN(refMs) ? refMs - windowHours * 3600 * 1000 : NaN;

    const validInWindow = sensor.hourlyMeasurements.filter((m) => {
      if (m.flagged || !Number.isFinite(m.value) || m.value < 0) return false;
      if (Number.isNaN(refMs) || Number.isNaN(windowStartMs)) return true;
      const t = Date.parse(m.timestampUtc);
      return !Number.isNaN(t) && t >= windowStartMs && t <= refMs + WINDOW_END_TOLERANCE_MS;
    });

    let reading: PollutantReading;
    if (validInWindow.length >= minRequired) {
      const mean =
        Math.round((validInWindow.reduce((sum, x) => sum + x.value, 0) / validInWindow.length) * 10) /
        10;
      reading = {
        value: mean,
        unit: sensor.units || "µg/m³",
        averagingPeriod: `${windowHours}h rolling avg (${validInWindow.length}/${windowHours}h)`,
        sampleCount: validInWindow.length,
        windowHours,
      };
    } else {
      reading = {
        value: sensor.latestValue !== null ? Math.round(sensor.latestValue * 10) / 10 : null,
        unit: sensor.units || "µg/m³",
        averagingPeriod:
          validInWindow.length > 0
            ? `Latest point only (${validInWindow.length}/${windowHours}h — below CPCB ${minRequired}h min)`
            : "Latest point reading (no 24h/8h average)",
        sampleCount: validInWindow.length,
        windowHours,
      };
    }

    (pollutants as Record<string, PollutantReading>)[key] = reading;
  }

  const check = calculateOfficialCPCBAqi(pollutants, { requireAveragingValidation: true });
  return { pollutants, sufficientForCpcb: check.aqi !== null };
}
