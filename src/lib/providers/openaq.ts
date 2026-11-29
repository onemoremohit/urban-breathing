import { z } from "zod";
import type { LocationProfile, PollutantMap } from "@/types/domain";
import { calculateOfficialCPCBAqi } from "@/lib/engine/aqi";
import type { ProviderFetchResult } from "@/lib/providers/cpcb";
import { fetchJsonWithTimeout, haversineDistanceKm, logServerEvent } from "@/lib/providers/http";

const OpenAQLocationsSchema = z.object({
  results: z
    .array(
      z.object({
        id: z.number(),
        name: z.string().nullable().optional(),
        locality: z.string().nullable().optional(),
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
      const locUrl = `https://api.openaq.org/v3/locations?coordinates=${location.latitude},${location.longitude}&radius=25000&limit=5`;
      const locRaw = await fetchJsonWithTimeout<unknown>(locUrl, {
        timeoutMs: 8000,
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
            message: `No OpenAQ v3 station found within 25 km of ${location.city}.`,
          },
        };
      }

      // Choose station with most sensors
      const stations = [...locParsed.data.results].sort(
        (a, b) => (b.sensors?.length ?? 0) - (a.sensors?.length ?? 0)
      );
      const station = stations[0];

      const latestUrl = `https://api.openaq.org/v3/locations/${station.id}/latest`;
      const latestRaw = await fetchJsonWithTimeout<unknown>(latestUrl, {
        timeoutMs: 8000,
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
            message: `OpenAQ station ${station.name ?? station.id} has no latest readings.`,
          },
        };
      }

      const sensorMetaMap = new Map<number, { name: string; units: string }>();
      for (const s of station.sensors ?? []) {
        sensorMetaMap.set(s.id, { name: s.parameter.name.toLowerCase(), units: s.parameter.units });
      }

      const pollutants: Partial<PollutantMap> = {};
      let latestIso: string | null = null;

      for (const item of latestParsed.data.results) {
        if (item.sensorsId === undefined || item.value === null || item.value === undefined) continue;
        const meta = sensorMetaMap.get(item.sensorsId);
        if (!meta) continue;
        const ts = item.datetime?.utc ?? item.datetime?.local ?? null;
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

      const dist = station.coordinates
        ? haversineDistanceKm(
            location.latitude,
            location.longitude,
            station.coordinates.latitude,
            station.coordinates.longitude
          )
        : null;

      const cpcbCalc = calculateOfficialCPCBAqi(pollutants);
      const stationLabel = station.name || station.locality || `OpenAQ #${station.id}`;

      return {
        observation: {
          source: "OpenAQ v3",
          sourceId: "openaq",
          station: stationLabel,
          stationDistanceKm: dist,
          timestamp: latestIso,
          dataType: "observation",
          aqi: cpcbCalc.aqi,
          aqiStandard: cpcbCalc.aqi !== null ? "India CPCB" : "Raw Pollutants Only",
          category: cpcbCalc.aqi !== null ? cpcbCalc.category : "Raw Concentrations Available",
          dominantPollutant: cpcbCalc.dominantPollutant,
          attribution: [{ name: "OpenAQ v3 Community & Reference Monitors", url: "https://openaq.org/" }],
          limitations:
            "OpenAQ aggregates global reference and low-cost monitors; verify averaging period and sensor provenance. " +
            cpcbCalc.methodologyNote,
        },
        pollutants,
        diagnostic: {
          provider: "OpenAQ v3",
          configured: true,
          status: "ok",
          message: `Loaded OpenAQ station "${stationLabel}".`,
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
