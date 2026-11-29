import { z } from "zod";
import type { LocationProfile, PollutantMap, PollutantReading } from "@/types/domain";
import { calculateOfficialCPCBAqi } from "@/lib/engine/aqi";
import type { ProviderFetchResult } from "@/lib/providers/cpcb";
import { fetchJsonWithTimeout, haversineDistanceKm, logServerEvent } from "@/lib/providers/http";

export const MAX_OPENAQ_DISTANCE_KM = 25;
const MAX_OPENAQ_RADIUS_METERS = MAX_OPENAQ_DISTANCE_KM * 1000;
const WITHIN_CITY_THRESHOLD_KM = 12;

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

const OpenAQLatestSchema = z.object({
  results: z
    .array(
      z.object({
        sensorsId: z.number().optional(),
        value: z.number().nullable().optional(),
        datetime: z
          .object({
            utc: z.string().optional(),
            local: z.string().optional(),
          })
          .optional(),
      })
    )
    .optional(),
});

const OpenAQHoursSchema = z.object({
  results: z
    .array(
      z.object({
        value: z.number().nullable().optional(),
        flagInfo: z.object({ hasFlags: z.boolean().optional() }).optional(),
        period: z
          .object({
            datetimeTo: z.object({ utc: z.string().optional() }).optional(),
          })
          .optional(),
      })
    )
    .optional(),
});

const CRITERIA_PARAMS = new Set(["pm25", "pm10", "no2", "so2", "co", "o3", "nh3"]);
const HOURS_8_PARAMS = new Set(["co", "o3"]);

/**
 * Selects the most geographically relevant & active OpenAQ station within MAX_OPENAQ_DISTANCE_KM.
 * Rejects stations without valid coordinates or beyond MAX_OPENAQ_DISTANCE_KM.
 */
export function selectRelevantOpenAQStation(
  locations: OpenAQLocationItem[],
  target: LocationProfile,
  nowMs: number = Date.now()
): { station: OpenAQLocationItem; distanceKm: number; localityScope: "within_city" | "nearest_regional" } | null {
  const recentCutoffMs = nowMs - 72 * 3600 * 1000;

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

export interface HourlySensorInput {
  parameter: string;
  units: string;
  latestValue: number | null;
  latestTimestamp: string | null;
  hourlyMeasurements: Array<{ value: number; timestampUtc: string; flagged?: boolean }>;
}

/**
 * Aggregates OpenAQ hourly sensor series into CPCB-compliant 24h (>=16 readings) or
 * 8h (>=6 readings) rolling averages within a compatible time window ending at referenceMs.
 * Never mixes incompatible timestamps or units, and never fabricates averages when sample count is insufficient.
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
    const windowHours = is8hr ? 8 : 24;
    const minRequired = is8hr ? 6 : 16;
    const windowStartMs = !Number.isNaN(refMs) ? refMs - windowHours * 3600 * 1000 : NaN;

    const validInWindow = sensor.hourlyMeasurements.filter((m) => {
      if (m.flagged || !Number.isFinite(m.value) || m.value < 0) return false;
      if (Number.isNaN(refMs) || Number.isNaN(windowStartMs)) return true;
      const t = Date.parse(m.timestampUtc);
      return !Number.isNaN(t) && t >= windowStartMs && t <= refMs + 1800 * 1000;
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

export class OpenAQProvider {
  async fetchObservation(location: LocationProfile): Promise<ProviderFetchResult> {
    const apiKey = process.env.OPENAQ_API_KEY?.trim();
    if (!apiKey) {
      return {
        observation: null,
        pollutants: null,
        diagnostic: {
          provider: "OpenAQ v3",
          configured: false,
          status: "skipped_no_key",
          message: "OPENAQ_API_KEY not configured on server.",
        },
      };
    }

    try {
      const locUrl = `https://api.openaq.org/v3/locations?coordinates=${location.latitude},${location.longitude}&radius=${MAX_OPENAQ_RADIUS_METERS}&limit=100`;
      const locRaw = await fetchJsonWithTimeout<unknown>(locUrl, {
        timeoutMs: 10000,
        retries: 1,
        headers: { "X-API-Key": apiKey },
      });

      const locParsed = OpenAQLocationsSchema.safeParse(locRaw);
      if (!locParsed.success || !locParsed.data.results || locParsed.data.results.length === 0) {
        return {
          observation: null,
          pollutants: null,
          diagnostic: {
            provider: "OpenAQ v3",
            configured: true,
            status: "no_station_match",
            message: `No suitable OpenAQ v3 station found within ${MAX_OPENAQ_DISTANCE_KM} km of ${location.city}.`,
          },
        };
      }

      const selected = selectRelevantOpenAQStation(locParsed.data.results, location);
      if (!selected) {
        return {
          observation: null,
          pollutants: null,
          diagnostic: {
            provider: "OpenAQ v3",
            configured: true,
            status: "no_station_match",
            message: `All returned OpenAQ stations were beyond the ${MAX_OPENAQ_DISTANCE_KM} km relevance radius for ${location.city}.`,
          },
        };
      }

      const { station, distanceKm, localityScope } = selected;
      const latestUrl = `https://api.openaq.org/v3/locations/${station.id}/latest`;
      const latestRaw = await fetchJsonWithTimeout<unknown>(latestUrl, {
        timeoutMs: 10000,
        retries: 1,
        headers: { "X-API-Key": apiKey },
      });
      const latestParsed = OpenAQLatestSchema.safeParse(latestRaw);
      if (!latestParsed.success || !latestParsed.data.results || latestParsed.data.results.length === 0) {
        return {
          observation: null,
          pollutants: null,
          diagnostic: {
            provider: "OpenAQ v3",
            configured: true,
            status: "no_station_match",
            message: `OpenAQ station ${station.name ?? station.id} (${distanceKm} km) has no latest measurements.`,
          },
        };
      }

      const sensorMetaMap = new Map<number, { name: string; units: string }>();
      for (const s of station.sensors ?? []) {
        sensorMetaMap.set(s.id, { name: s.parameter.name.toLowerCase(), units: s.parameter.units });
      }

      const timestampsMs = latestParsed.data.results
        .map((r) => (r.datetime?.utc ? Date.parse(r.datetime.utc) : NaN))
        .filter((n) => !Number.isNaN(n));
      const maxTsMs = timestampsMs.length > 0 ? Math.max(...timestampsMs) : 0;
      const sensorCutoffMs = maxTsMs > 0 ? maxTsMs - 48 * 3600 * 1000 : 0;

      // Deduplicate active criteria sensors per parameter (prefer µg/m³ / mg/m³ units)
      const activeByParam = new Map<
        string,
        { sensorId: number; name: string; units: string; latestValue: number | null; latestTs: string | null }
      >();

      let latestIso: string | null = null;
      for (const item of latestParsed.data.results) {
        if (item.sensorsId === undefined || item.value === null || item.value === undefined) continue;
        const meta = sensorMetaMap.get(item.sensorsId);
        if (!meta || !CRITERIA_PARAMS.has(meta.name)) continue;

        const ts = item.datetime?.utc ?? item.datetime?.local ?? null;
        const tsMs = ts ? Date.parse(ts) : NaN;
        if (!Number.isNaN(tsMs) && sensorCutoffMs > 0 && tsMs < sensorCutoffMs) continue;
        if (ts && (!latestIso || ts > latestIso)) latestIso = ts;

        const existing = activeByParam.get(meta.name);
        const isNativeMassUnit =
          meta.units.toLowerCase().includes("µg") ||
          meta.units.toLowerCase().includes("ug") ||
          meta.units.toLowerCase().includes("mg");
        const existingIsMass =
          existing &&
          (existing.units.toLowerCase().includes("µg") ||
            existing.units.toLowerCase().includes("ug") ||
            existing.units.toLowerCase().includes("mg"));

        if (!existing || (isNativeMassUnit && !existingIsMass)) {
          activeByParam.set(meta.name, {
            sensorId: item.sensorsId,
            name: meta.name,
            units: meta.units,
            latestValue: item.value,
            latestTs: ts,
          });
        }
      }

      // Fetch 25-hour hourly measurement history for active criteria sensors at this same station
      const refIso = latestIso ?? station.datetimeLast?.utc ?? null;
      const refMs = refIso ? Date.parse(refIso) : Date.now();
      const fromIso = new Date(refMs - 25 * 3600 * 1000).toISOString();

      const sensorList = [...activeByParam.values()];
      const hourlyResults = await Promise.all(
        sensorList.map(async (s): Promise<HourlySensorInput> => {
          try {
            const hUrl = `https://api.openaq.org/v3/sensors/${s.sensorId}/hours?datetime_from=${encodeURIComponent(fromIso)}&limit=30`;
            const rawHours = await fetchJsonWithTimeout<unknown>(hUrl, {
              timeoutMs: 8000,
              retries: 0,
              headers: { "X-API-Key": apiKey },
            });
            const parsedHours = OpenAQHoursSchema.safeParse(rawHours);
            const hourlyMeasurements =
              parsedHours.success && parsedHours.data.results
                ? parsedHours.data.results
                    .filter(
                      (h): h is { value: number; flagInfo?: { hasFlags?: boolean }; period?: { datetimeTo?: { utc?: string } } } =>
                        h.value !== null && h.value !== undefined && Boolean(h.period?.datetimeTo?.utc)
                    )
                    .map((h) => ({
                      value: h.value,
                      timestampUtc: h.period!.datetimeTo!.utc!,
                      flagged: Boolean(h.flagInfo?.hasFlags),
                    }))
                : [];
            return {
              parameter: s.name,
              units: s.units,
              latestValue: s.latestValue,
              latestTimestamp: s.latestTs,
              hourlyMeasurements,
            };
          } catch {
            return {
              parameter: s.name,
              units: s.units,
              latestValue: s.latestValue,
              latestTimestamp: s.latestTs,
              hourlyMeasurements: [],
            };
          }
        })
      );

      const { pollutants } = aggregateOpenAQStationForCPCB(hourlyResults, refIso);
      const cpcbCalc = calculateOfficialCPCBAqi(pollutants, { requireAveragingValidation: true });

      const stationLabel = station.name || station.locality || `OpenAQ #${station.id}`;
      const stationCity = station.locality || null;
      const scopeDescription =
        localityScope === "within_city"
          ? `Within selected city (${distanceKm} km from center).`
          : `Nearest regional station (${distanceKm} km from ${location.city} center — outside core city boundary).`;

      const isCpcbMethodology = cpcbCalc.aqi !== null;

      return {
        observation: {
          source: "OpenAQ v3",
          sourceId: "openaq",
          provenanceType: isCpcbMethodology ? "cpcb_methodology_openaq" : "raw_openaq_concentrations",
          station: stationLabel,
          stationCity,
          stationDistanceKm: distanceKm,
          localityScope,
          timestamp: latestIso,
          dataType: "observation",
          aqi: cpcbCalc.aqi,
          aqiStandard: isCpcbMethodology ? "CPCB-Methodology (OpenAQ 24h/8h)" : "Raw Pollutants Only",
          category: isCpcbMethodology ? cpcbCalc.category : "Raw Concentrations Available",
          dominantPollutant: cpcbCalc.dominantPollutant,
          attribution: [{ name: "OpenAQ v3 Community & Reference Monitors", url: "https://openaq.org/" }],
          limitations: `${scopeDescription} ${cpcbCalc.methodologyNote}`,
        },
        pollutants,
        diagnostic: {
          provider: "OpenAQ v3",
          configured: true,
          status: "ok",
          message: isCpcbMethodology
            ? `Loaded ${localityScope === "within_city" ? "in-city" : "nearest regional"} station "${stationLabel}" (${distanceKm} km) — calculated CPCB-methodology AQI ${cpcbCalc.aqi} from ${cpcbCalc.validPollutantCount} compliant 24h/8h averages.`
            : `Loaded ${localityScope === "within_city" ? "in-city" : "nearest regional"} station "${stationLabel}" (${distanceKm} km) — raw concentrations shown (CPCB 24h/8h sufficiency criteria not met).`,
          timestamp: latestIso,
        },
      };
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Unknown OpenAQ error";
      logServerEvent("warn", "openaq_fetch_failed", { city: location.city, error: msg });
      return {
        observation: null,
        pollutants: null,
        diagnostic: {
          provider: "OpenAQ v3",
          configured: true,
          status: "error",
          message: `OpenAQ request failed: ${msg}`,
        },
      };
    }
  }
}
