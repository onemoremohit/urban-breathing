import { z } from "zod";
import type { LocationProfile } from "@/types/domain";
import { calculateOfficialCPCBAqi } from "@/lib/engine/aqi";
import type { ProviderFetchResult } from "@/lib/providers/cpcb";
import { fetchJsonWithTimeout, logServerEvent } from "@/lib/providers/http";
import {
  aggregateOpenAQStationForCPCB,
  CRITERIA_PARAMS,
  type HourlySensorInput,
  MAX_OPENAQ_DISTANCE_KM,
  MAX_OPENAQ_RADIUS_METERS,
  OpenAQLocationsSchema,
  selectRelevantOpenAQStation,
} from "@/lib/providers/openaq-aggregator";

export {
  aggregateOpenAQStationForCPCB,
  type HourlySensorInput,
  MAX_OPENAQ_DISTANCE_KM,
  type OpenAQLocationItem,
  OpenAQLocationsSchema,
  selectRelevantOpenAQStation,
} from "@/lib/providers/openaq-aggregator";

const SENSOR_STALE_CUTOFF_HOURS = 48;
const HOURLY_LOOKBACK_HOURS = 25;
const OPENAQ_TIMEOUT_MS = 10000;
const OPENAQ_HOURS_TIMEOUT_MS = 8000;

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

/**
 * Fetches live ambient monitor data from OpenAQ v3 within 25 km,
 * aggregates hourly measurements for CPCB 24h/8h methodology compliance,
 * and falls back to raw pollutant concentrations if requirements are unmet.
 */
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
        timeoutMs: OPENAQ_TIMEOUT_MS,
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
        timeoutMs: OPENAQ_TIMEOUT_MS,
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
      const sensorCutoffMs = maxTsMs > 0 ? maxTsMs - SENSOR_STALE_CUTOFF_HOURS * 3600 * 1000 : 0;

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

      const refIso = latestIso ?? station.datetimeLast?.utc ?? null;
      const refMs = refIso ? Date.parse(refIso) : Date.now();
      const fromIso = new Date(refMs - HOURLY_LOOKBACK_HOURS * 3600 * 1000).toISOString();

      const hourlyResults = await Promise.all(
        [...activeByParam.values()].map(async (s): Promise<HourlySensorInput> => {
          try {
            const hUrl = `https://api.openaq.org/v3/sensors/${s.sensorId}/hours?datetime_from=${encodeURIComponent(fromIso)}&limit=30`;
            const rawHours = await fetchJsonWithTimeout<unknown>(hUrl, {
              timeoutMs: OPENAQ_HOURS_TIMEOUT_MS,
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
          } catch (err) {
            logServerEvent("warn", "openaq_sensor_hours_failed", {
              sensorId: s.sensorId,
              error: err instanceof Error ? err.message : "Unknown sensor hours error",
            });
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
