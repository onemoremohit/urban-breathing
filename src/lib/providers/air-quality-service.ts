import type {
  AirQualityBundle,
  AirQualityObservation,
  LocationProfile,
  PollutantMap,
  ProviderDiagnostic,
} from "@/types/domain";
import { evaluateFreshness } from "@/lib/engine/aqi";
import { analyzeCleanAirWindows } from "@/lib/engine/clean-air-windows";
import { CPCBProvider, type ProviderFetchResult } from "@/lib/providers/cpcb";
import { WAQIProvider } from "@/lib/providers/waqi";
import { OpenAQProvider } from "@/lib/providers/openaq";
import { OpenMeteoProvider } from "@/lib/providers/openmeteo";

/** Server-side cache TTL — 10 minutes to avoid excessive upstream API calls. */
const CACHE_TTL_MS = 10 * 60 * 1000;

interface CacheEntry {
  expiresAt: number;
  bundle: AirQualityBundle;
}

const memoryCache = new Map<string, CacheEntry>();

/** Creates a PollutantMap with all readings set to null (unavailable). */
function emptyPollutantMap(): PollutantMap {
  return {
    pm25: { value: null, unit: "µg/m³" },
    pm10: { value: null, unit: "µg/m³" },
    no2: { value: null, unit: "µg/m³" },
    so2: { value: null, unit: "µg/m³" },
    co: { value: null, unit: "mg/m³" },
    o3: { value: null, unit: "µg/m³" },
  };
}

/** Merges a partial pollutant map onto a null-filled base map. */
export function mergePollutants(partial: Partial<PollutantMap> | null): PollutantMap {
  const base = emptyPollutantMap();
  if (!partial) return base;
  return {
    pm25: partial.pm25 ?? base.pm25,
    pm10: partial.pm10 ?? base.pm10,
    no2: partial.no2 ?? base.no2,
    so2: partial.so2 ?? base.so2,
    co: partial.co ?? base.co,
    o3: partial.o3 ?? base.o3,
    ...(partial.nh3 ? { nh3: partial.nh3 } : {}),
  };
}

/**
 * Selects the best station observation across configured providers using:
 * 1. Freshness priority: fresh > aging > stale
 * 2. Official source priority on tie: CPCB (India official) > WAQI > OpenAQ v3
 */
export function selectBestObservation(candidates: ProviderFetchResult[]): ProviderFetchResult | null {
  const valid = candidates.filter((c) => c.observation !== null);
  if (valid.length === 0) return null;

  const freshnessRank = { fresh: 3, aging: 2, stale: 1, unavailable: 0 };
  const sourceRank = { cpcb: 3, waqi: 2, openaq: 1, none: 0 };

  valid.sort((a, b) => {
    const fA = evaluateFreshness(a.observation?.timestamp).freshness;
    const fB = evaluateFreshness(b.observation?.timestamp).freshness;
    if (freshnessRank[fB] !== freshnessRank[fA]) {
      return freshnessRank[fB] - freshnessRank[fA];
    }
    const sA = a.observation?.sourceId ?? "none";
    const sB = b.observation?.sourceId ?? "none";
    return sourceRank[sB] - sourceRank[sA];
  });

  return valid[0];
}

/**
 * Coordinates parallel station observations (CPCB, WAQI, OpenAQ v3) and
 * Open-Meteo hourly forecasts with a 10-minute in-memory server cache.
 */
export class AirQualityService {
  private cpcb = new CPCBProvider();
  private waqi = new WAQIProvider();
  private openaq = new OpenAQProvider();
  private openMeteo = new OpenMeteoProvider();

  async getAirQuality(location: LocationProfile, forceRefresh = false): Promise<AirQualityBundle> {
    const cacheKey = `${location.city.toLowerCase()}:${location.latitude.toFixed(2)}:${location.longitude.toFixed(2)}`;
    if (!forceRefresh) {
      const cached = memoryCache.get(cacheKey);
      if (cached && cached.expiresAt > Date.now()) {
        return cached.bundle;
      }
    }

    // Fetch observations and Open-Meteo hourly forecast in parallel
    const [cpcbRes, waqiRes, openaqRes, forecastRes] = await Promise.all([
      this.cpcb.fetchObservation(location),
      this.waqi.fetchObservation(location),
      this.openaq.fetchObservation(location),
      this.openMeteo.fetchForecast(location.latitude, location.longitude),
    ]);

    const diagnostics: ProviderDiagnostic[] = [
      cpcbRes.diagnostic,
      waqiRes.diagnostic,
      openaqRes.diagnostic,
      {
        provider: "Open-Meteo Air Quality Forecast",
        configured: true,
        status: forecastRes.hours.length > 0 ? "ok" : "error",
        message:
          forecastRes.hours.length > 0
            ? `Loaded ${forecastRes.hours.length} forecast hours (CAMS model).`
            : forecastRes.unavailableReason ?? "Forecast unavailable.",
      },
    ];

    const best = selectBestObservation([cpcbRes, waqiRes, openaqRes]);
    const observation: AirQualityObservation = best?.observation ?? {
      source: "Unavailable",
      sourceId: "none",
      provenanceType: "unavailable",
      station: "No active station feed configured or reachable",
      stationDistanceKm: null,
      timestamp: null,
      dataType: "unavailable",
      aqi: null,
      aqiStandard: "Raw Pollutants Only",
      category: "Unavailable",
      dominantPollutant: null,
      limitations:
        "No live monitoring-station provider (CPCB, WAQI, OpenAQ) returned an active reading. Configure provider API keys in .env.local or inspect Open-Meteo forecast separately.",
    };

    const { freshness, ageMinutes } = evaluateFreshness(observation.timestamp);
    const pollutants = mergePollutants(best?.pollutants ?? null);
    const cleanAirWindows = analyzeCleanAirWindows(forecastRes.hours);

    const bundle: AirQualityBundle = {
      location,
      observation,
      pollutants,
      freshness,
      ageMinutes,
      forecast: {
        source: "Open-Meteo Air Quality API (ECMWF CAMS)",
        attribution: "Air quality forecast data by Open-Meteo.com & Copernicus Atmosphere Monitoring Service (CAMS).",
        dataType: "model_forecast",
        generatedAt: new Date().toISOString(),
        hours: forecastRes.hours,
        unavailableReason: forecastRes.unavailableReason,
      },
      cleanAirWindows,
      diagnostics,
      fetchedAt: new Date().toISOString(),
    };

    memoryCache.set(cacheKey, { expiresAt: Date.now() + CACHE_TTL_MS, bundle });
    return bundle;
  }
}

/** Clears the in-memory air-quality response cache (primarily used in tests). */
export function clearAirQualityCache() {
  memoryCache.clear();
}
