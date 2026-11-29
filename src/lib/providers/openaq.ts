import { z } from "zod";
import type { LocationProfile, PollutantMap } from "@/types/domain";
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

/**
 * Selects the most geographically relevant & active OpenAQ station within MAX_OPENAQ_DISTANCE_KM.
 * Rejects stations without valid coordinates or beyond MAX_OPENAQ_DISTANCE_KM so an unrelated
 * distant station is never returned.
 */
export function selectRelevantOpenAQStation(
  locations: OpenAQLocationItem[],
  target: LocationProfile,
  nowMs: number = Date.now()
): { station: OpenAQLocationItem; distanceKm: number; localityScope: "within_city" | "nearest_regional" } | null {
  const recentCutoffMs = nowMs - 72 * 3600 * 1000;

  const withDistance = locations
    .filter((loc) => loc.coordinates && Number.isFinite(loc.coordinates.latitude) && Number.isFinite(loc.coordinates.longitude))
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

      const pollutants: Partial<PollutantMap> = {};
      let latestIso: string | null = null;

      for (const item of latestParsed.data.results) {
        if (item.sensorsId === undefined || item.value === null || item.value === undefined) continue;
        const meta = sensorMetaMap.get(item.sensorsId);
        if (!meta) continue;

        const ts = item.datetime?.utc ?? item.datetime?.local ?? null;
        const tsMs = ts ? Date.parse(ts) : NaN;
        if (!Number.isNaN(tsMs) && sensorCutoffMs > 0 && tsMs < sensorCutoffMs) {
          continue;
        }
        if (ts && (!latestIso || ts > latestIso)) {
          latestIso = ts;
        }

        const val = Math.round(item.value * 10) / 10;
        if (meta.name === "pm25") pollutants.pm25 = { value: val, unit: meta.units || "µg/m³" };
        else if (meta.name === "pm10") pollutants.pm10 = { value: val, unit: meta.units || "µg/m³" };
        else if (meta.name === "no2") pollutants.no2 = { value: val, unit: meta.units || "µg/m³" };
        else if (meta.name === "so2") pollutants.so2 = { value: val, unit: meta.units || "µg/m³" };
        else if (meta.name === "co") pollutants.co = { value: val, unit: meta.units || "µg/m³" };
        else if (meta.name === "o3") pollutants.o3 = { value: val, unit: meta.units || "µg/m³" };
      }

      const cpcbCalc = calculateOfficialCPCBAqi(pollutants);
      const stationLabel = station.name || station.locality || `OpenAQ #${station.id}`;
      const stationCity = station.locality || null;
      const scopeDescription =
        localityScope === "within_city"
          ? `Within selected city (${distanceKm} km from center).`
          : `Nearest regional station (${distanceKm} km from ${location.city} center — outside core city boundary).`;

      return {
        observation: {
          source: "OpenAQ v3",
          sourceId: "openaq",
          station: stationLabel,
          stationCity,
          stationDistanceKm: distanceKm,
          localityScope,
          timestamp: latestIso,
          dataType: "observation",
          aqi: cpcbCalc.aqi,
          aqiStandard: cpcbCalc.aqi !== null ? "India CPCB" : "Raw Pollutants Only",
          category: cpcbCalc.aqi !== null ? cpcbCalc.category : "Raw Concentrations Available",
          dominantPollutant: cpcbCalc.dominantPollutant,
          attribution: [{ name: "OpenAQ v3 Community & Reference Monitors", url: "https://openaq.org/" }],
          limitations: `${scopeDescription} OpenAQ aggregates reference and low-cost monitors; verify averaging period and sensor provenance. ${cpcbCalc.methodologyNote}`,
        },
        pollutants,
        diagnostic: {
          provider: "OpenAQ v3",
          configured: true,
          status: "ok",
          message: `Loaded ${localityScope === "within_city" ? "in-city" : "nearest regional"} station "${stationLabel}" (${distanceKm} km, ${cpcbCalc.validPollutantCount} valid pollutants).`,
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
