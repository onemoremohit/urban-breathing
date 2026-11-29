import { z } from "zod";
import type { LocationProfile, PollutantMap } from "@/types/domain";
import { classifyUSAqiCategory, formatPollutantLabel } from "@/lib/engine/aqi";
import type { ProviderFetchResult } from "@/lib/providers/cpcb";
import { fetchJsonWithTimeout, haversineDistanceKm, logServerEvent } from "@/lib/providers/http";

const WAQIResponseSchema = z.object({
  status: z.string(),
  data: z.union([
    z.string(),
    z.object({
      aqi: z.union([z.number(), z.string()]).optional(),
      dominentpol: z.string().optional(),
      city: z
        .object({
          name: z.string().optional(),
          geo: z.array(z.number()).optional(),
          url: z.string().optional(),
        })
        .optional(),
      attributions: z
        .array(
          z.object({
            name: z.string(),
            url: z.string().optional(),
          })
        )
        .optional(),
      iaqi: z
        .record(
          z.object({
            v: z.number().optional(),
          })
        )
        .optional(),
      time: z
        .object({
          s: z.string().optional(),
          tz: z.string().optional(),
          iso: z.string().optional(),
          v: z.number().optional(),
        })
        .optional(),
    }),
  ]),
});

export class WAQIProvider {
  async fetchObservation(location: LocationProfile): Promise<ProviderFetchResult> {
    const token = process.env.WAQI_API_TOKEN?.trim();
    if (!token) {
      return {
        observation: null,
        pollutants: null,
        diagnostic: {
          provider: "WAQI / AQICN",
          configured: false,
          status: "skipped_no_key",
          message: "WAQI_API_TOKEN not configured on server.",
        },
      };
    }

    try {
      const url = `https://api.waqi.info/feed/geo:${location.latitude};${location.longitude}/?token=${encodeURIComponent(token)}`;
      const raw = await fetchJsonWithTimeout<unknown>(url, { timeoutMs: 8000, retries: 1 });
      const parsed = WAQIResponseSchema.safeParse(raw);

      if (!parsed.success || parsed.data.status !== "ok" || typeof parsed.data.data === "string") {
        const msg =
          parsed.success && typeof parsed.data.data === "string"
            ? parsed.data.data
            : "Invalid WAQI response payload";
        return {
          observation: null,
          pollutants: null,
          diagnostic: {
            provider: "WAQI / AQICN",
            configured: true,
            status: "error",
            message: `WAQI feed error: ${msg}`,
          },
        };
      }

      return normalizeWAQIData(parsed.data.data, location);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Unknown WAQI error";
      logServerEvent("warn", "waqi_fetch_failed", { city: location.city, error: msg });
      return {
        observation: null,
        pollutants: null,
        diagnostic: {
          provider: "WAQI / AQICN",
          configured: true,
          status: "error",
          message: `WAQI request failed: ${msg}`,
        },
      };
    }
  }
}

export function normalizeWAQIData(
  data: Exclude<z.infer<typeof WAQIResponseSchema>["data"], string>,
  location: LocationProfile
): ProviderFetchResult {
  const numericAqi = typeof data.aqi === "number" ? data.aqi : Number(data.aqi);
  const validAqi = Number.isFinite(numericAqi) ? Math.round(numericAqi) : null;

  let timestamp: string | null = null;
  if (data.time?.iso) {
    const d = new Date(data.time.iso);
    if (!Number.isNaN(d.getTime())) timestamp = d.toISOString();
  } else if (data.time?.v) {
    timestamp = new Date(data.time.v * 1000).toISOString();
  } else if (data.time?.s) {
    const tz = data.time.tz || "+05:30";
    const d = new Date(`${data.time.s.replace(" ", "T")}${tz}`);
    if (!Number.isNaN(d.getTime())) timestamp = d.toISOString();
  }

  const geo = data.city?.geo;
  const dist =
    geo && geo.length >= 2
      ? haversineDistanceKm(location.latitude, location.longitude, geo[0], geo[1])
      : null;

  // NOTE: WAQI iaqi fields are US EPA sub-index scores, NOT raw µg/m³!
  // We preserve this distinction strictly in units and metadata so we never mislabel sub-indices as µg/m³.
  const iaqi = data.iaqi ?? {};
  const pollutants: Partial<PollutantMap> = {
    pm25: { value: iaqi.pm25?.v ?? null, unit: "US AQI sub-index" },
    pm10: { value: iaqi.pm10?.v ?? null, unit: "US AQI sub-index" },
    no2: { value: iaqi.no2?.v ?? null, unit: "US AQI sub-index" },
    so2: { value: iaqi.so2?.v ?? null, unit: "US AQI sub-index" },
    co: { value: iaqi.co?.v ?? null, unit: "US AQI sub-index" },
    o3: { value: iaqi.o3?.v ?? null, unit: "US AQI sub-index" },
  };

  const stationName = data.city?.name ?? `${location.city} (WAQI Station)`;

  return {
    observation: {
      source: "WAQI / AQICN",
      sourceId: "waqi",
      provenanceType: "us_epa_station",
      station: stationName,
      stationDistanceKm: dist,
      timestamp,
      dataType: "observation",
      aqi: validAqi,
      aqiStandard: "US EPA",
      category: classifyUSAqiCategory(validAqi),
      dominantPollutant: data.dominentpol ? formatPollutantLabel(data.dominentpol) : null,
      attribution: data.attributions?.map((a) => ({ name: a.name, url: a.url })) ?? [
        { name: "World Air Quality Index Project (WAQI)", url: "https://aqicn.org/" },
      ],
      limitations:
        "WAQI reports US EPA AQI scale and individual US AQI sub-indices (not India CPCB AQI or raw µg/m³). Do not compare numerically 1:1 with India CPCB AQI.",
    },
    pollutants,
    diagnostic: {
      provider: "WAQI / AQICN",
      configured: true,
      status: "ok",
      message: `Loaded station "${stationName}" (US EPA scale).`,
      timestamp,
    },
  };
}
