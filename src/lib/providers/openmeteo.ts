import { z } from "zod";
import type { ForecastHour, LocationProfile } from "@/types/domain";
import { fetchJsonWithTimeout, logServerEvent } from "@/lib/providers/http";

const OpenMeteoAirQualitySchema = z.object({
  hourly: z
    .object({
      time: z.array(z.string()),
      pm2_5: z.array(z.number().nullable()).optional(),
      pm10: z.array(z.number().nullable()).optional(),
      carbon_monoxide: z.array(z.number().nullable()).optional(),
      nitrogen_dioxide: z.array(z.number().nullable()).optional(),
      sulphur_dioxide: z.array(z.number().nullable()).optional(),
      ozone: z.array(z.number().nullable()).optional(),
      us_aqi: z.array(z.number().nullable()).optional(),
      european_aqi: z.array(z.number().nullable()).optional(),
    })
    .optional(),
});

const OpenMeteoGeocodingSchema = z.object({
  results: z
    .array(
      z.object({
        id: z.number(),
        name: z.string(),
        latitude: z.number(),
        longitude: z.number(),
        country: z.string().optional(),
        country_code: z.string().optional(),
        admin1: z.string().optional(),
        timezone: z.string().optional(),
      })
    )
    .optional(),
});

export class OpenMeteoProvider {
  async fetchForecast(
    latitude: number,
    longitude: number
  ): Promise<{ hours: ForecastHour[]; unavailableReason?: string }> {
    try {
      const url = new URL("https://air-quality-api.open-meteo.com/v1/air-quality");
      url.searchParams.set("latitude", String(latitude));
      url.searchParams.set("longitude", String(longitude));
      url.searchParams.set(
        "hourly",
        "pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone,us_aqi,european_aqi"
      );
      url.searchParams.set("timezone", "Asia/Kolkata");
      url.searchParams.set("forecast_days", "2");

      const apiKey = process.env.OPEN_METEO_API_KEY?.trim();
      if (apiKey) {
        url.searchParams.set("apikey", apiKey);
      }

      const raw = await fetchJsonWithTimeout<unknown>(url.toString(), { timeoutMs: 8000, retries: 1 });
      const parsed = OpenMeteoAirQualitySchema.safeParse(raw);
      if (!parsed.success || !parsed.data.hourly) {
        return { hours: [], unavailableReason: "Open-Meteo returned an unexpected forecast payload." };
      }

      const h = parsed.data.hourly;
      const nowMs = Date.now() - 3600 * 1000; // Include current hour
      const hours: ForecastHour[] = [];

      for (let i = 0; i < h.time.length; i++) {
        const timeIso = h.time[i].includes("+") || h.time[i].endsWith("Z")
          ? h.time[i]
          : `${h.time[i]}:00+05:30`;
        const ts = new Date(timeIso).getTime();
        if (Number.isNaN(ts) || ts < nowMs) continue;
        if (hours.length >= 36) break;

        hours.push({
          time: new Date(ts).toISOString(),
          pm25: roundOrNull(h.pm2_5?.[i]),
          pm10: roundOrNull(h.pm10?.[i]),
          co: roundOrNull(h.carbon_monoxide?.[i]),
          no2: roundOrNull(h.nitrogen_dioxide?.[i]),
          so2: roundOrNull(h.sulphur_dioxide?.[i]),
          o3: roundOrNull(h.ozone?.[i]),
          usAqi: roundOrNull(h.us_aqi?.[i]),
          europeanAqi: roundOrNull(h.european_aqi?.[i]),
        });
      }

      return { hours };
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Unknown Open-Meteo error";
      logServerEvent("warn", "openmeteo_forecast_failed", { error: msg });
      return {
        hours: [],
        unavailableReason: `Forecast temporarily unavailable (${msg}).`,
      };
    }
  }

  async searchCities(query: string): Promise<LocationProfile[]> {
    const trimmed = query.trim();
    if (!trimmed) return [];

    const url = new URL("https://geocoding-api.open-meteo.com/v1/search");
    url.searchParams.set("name", trimmed);
    url.searchParams.set("count", "8");
    url.searchParams.set("language", "en");
    url.searchParams.set("countryCode", "IN");

    const raw = await fetchJsonWithTimeout<unknown>(url.toString(), { timeoutMs: 6000, retries: 1 });
    const parsed = OpenMeteoGeocodingSchema.safeParse(raw);
    if (!parsed.success || !parsed.data.results) {
      return [];
    }

    return parsed.data.results.map((r) => ({
      city: r.name,
      state: r.admin1 ?? "India",
      country: r.country ?? "India",
      latitude: r.latitude,
      longitude: r.longitude,
      timezone: r.timezone ?? "Asia/Kolkata",
    }));
  }
}

function roundOrNull(v: number | null | undefined): number | null {
  if (v === null || v === undefined || !Number.isFinite(v)) return null;
  return Math.round(v * 10) / 10;
}
