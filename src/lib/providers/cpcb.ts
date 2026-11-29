import { z } from "zod";
import type {
  AirQualityObservation,
  LocationProfile,
  PollutantMap,
  ProviderDiagnostic,
} from "@/types/domain";
import { classifyCPCBCategory, formatPollutantLabel } from "@/lib/engine/aqi";
import { fetchJsonWithTimeout, haversineDistanceKm, logServerEvent } from "@/lib/providers/http";

/**
 * Live data.gov.in resource 3b01bcb8-0b14-4abf-b6f2-c1bfd384ba69
 * ("Real time Air Quality Index from various locations")
 * returns `min_value`, `max_value`, `avg_value` (CPCB NAQI pollutant sub-indices 0–500).
 * We also accept `pollutant_min`/`pollutant_max`/`pollutant_avg` defensively.
 */
const CPCBRecordSchema = z.object({
  country: z.string().optional(),
  state: z.string().optional(),
  city: z.string().optional(),
  station: z.string().optional(),
  last_update: z.string().optional(),
  latitude: z.union([z.string(), z.number()]).optional(),
  longitude: z.union([z.string(), z.number()]).optional(),
  pollutant_id: z.string().optional(),
  min_value: z.union([z.string(), z.number(), z.null()]).optional(),
  max_value: z.union([z.string(), z.number(), z.null()]).optional(),
  avg_value: z.union([z.string(), z.number(), z.null()]).optional(),
  pollutant_min: z.union([z.string(), z.number(), z.null()]).optional(),
  pollutant_max: z.union([z.string(), z.number(), z.null()]).optional(),
  pollutant_avg: z.union([z.string(), z.number(), z.null()]).optional(),
});

const CPCBResponseSchema = z.object({
  records: z.array(CPCBRecordSchema).optional(),
  status: z.string().optional(),
  message: z.string().optional(),
});

export interface ProviderFetchResult {
  observation: AirQualityObservation | null;
  pollutants: Partial<PollutantMap> | null;
  diagnostic: ProviderDiagnostic;
}

const CPCB_RESOURCE_URL =
  "https://api.data.gov.in/resource/3b01bcb8-0b14-4abf-b6f2-c1bfd384ba69";

const MAX_TIMESTAMP_SKEW_MS = 3 * 3600 * 1000; // Do not mix pollutant readings >3h apart at a station

export class CPCBProvider {
  async fetchObservation(location: LocationProfile): Promise<ProviderFetchResult> {
    const apiKey = process.env.CPCB_API_KEY?.trim();
    if (!apiKey) {
      return {
        observation: null,
        pollutants: null,
        diagnostic: {
          provider: "CPCB (data.gov.in)",
          configured: false,
          status: "skipped_no_key",
          message: "CPCB_API_KEY not configured on server. Falling back to next configured provider.",
        },
      };
    }

    try {
      const url = new URL(CPCB_RESOURCE_URL);
      url.searchParams.set("api-key", apiKey);
      url.searchParams.set("format", "json");
      url.searchParams.set("limit", "400");
      url.searchParams.set("filters[city]", location.city);

      const raw = await fetchJsonWithTimeout<unknown>(url.toString(), { timeoutMs: 10000, retries: 1 });
      const parsed = CPCBResponseSchema.safeParse(raw);
      if (!parsed.success || !parsed.data.records || parsed.data.records.length === 0) {
        return {
          observation: null,
          pollutants: null,
          diagnostic: {
            provider: "CPCB (data.gov.in)",
            configured: true,
            status: "no_station_match",
            message: `No CPCB records returned for city filter "${location.city}".`,
          },
        };
      }

      return normalizeCPCBRecords(parsed.data.records, location);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Unknown CPCB error";
      logServerEvent("warn", "cpcb_fetch_failed", { city: location.city, error: msg });
      return {
        observation: null,
        pollutants: null,
        diagnostic: {
          provider: "CPCB (data.gov.in)",
          configured: true,
          status: "error",
          message: `CPCB request failed: ${msg}`,
        },
      };
    }
  }
}

export function normalizeCPCBRecords(
  records: z.infer<typeof CPCBRecordSchema>[],
  location: LocationProfile
): ProviderFetchResult {
  // Never mix records across different stations
  const byStation = new Map<string, z.infer<typeof CPCBRecordSchema>[]>();
  for (const r of records) {
    const st = r.station?.trim();
    if (!st) continue;
    const arr = byStation.get(st) ?? [];
    arr.push(r);
    byStation.set(st, arr);
  }

  let bestStationName = "";
  let bestRecords: z.infer<typeof CPCBRecordSchema>[] = [];
  let bestDistance: number | null = null;
  let bestScore = -Infinity;

  for (const [stationName, recs] of byStation.entries()) {
    const lat = Number(recs[0].latitude);
    const lon = Number(recs[0].longitude);
    const dist =
      !Number.isNaN(lat) && !Number.isNaN(lon)
        ? haversineDistanceKm(location.latitude, location.longitude, lat, lon)
        : null;

    // Only consider records with compatible timestamps (within 3h of station's newest timestamp)
    const compatible = filterCompatibleTimestampRecords(recs);
    const validRecs = compatible.filter((r) => parseValidSubIndex(r.avg_value ?? r.pollutant_avg) !== null);
    const hasPm = validRecs.some((r) => {
      const id = (r.pollutant_id ?? "").toUpperCase();
      return id === "PM2.5" || id === "PM25" || id === "PM10";
    });
    const meetsAqiCriteria = validRecs.length >= 3 && hasPm;

    // Prefer stations that satisfy official CPCB AQI criteria (>=3 pollutants + PM2.5/PM10), then closest distance
    const score = (meetsAqiCriteria ? 1000 : 0) + validRecs.length * 15 - (dist ?? 25);
    if (score > bestScore) {
      bestScore = score;
      bestStationName = stationName;
      bestRecords = compatible;
      bestDistance = dist;
    }
  }

  if (!bestStationName || bestRecords.length === 0) {
    return {
      observation: null,
      pollutants: null,
      diagnostic: {
        provider: "CPCB (data.gov.in)",
        configured: true,
        status: "no_station_match",
        message: "CPCB returned records but no valid station readings.",
      },
    };
  }

  const pollutants: Partial<PollutantMap> = {};
  const validSubIndices: Array<{ key: string; subIndex: number }> = [];
  let latestTimestamp: string | null = null;
  const stationCity = bestRecords[0]?.city?.trim() || location.city;

  for (const rec of bestRecords) {
    const val = parseValidSubIndex(rec.avg_value ?? rec.pollutant_avg);
    const id = (rec.pollutant_id ?? "").toUpperCase();
    const ts = parseCPCBTimestamp(rec.last_update);
    if (ts && (!latestTimestamp || ts > latestTimestamp)) {
      latestTimestamp = ts;
    }

    const mappedKey =
      id === "PM2.5" || id === "PM25"
        ? "pm25"
        : id === "PM10"
        ? "pm10"
        : id === "NO2"
        ? "no2"
        : id === "SO2"
        ? "so2"
        : id === "CO"
        ? "co"
        : id === "OZONE" || id === "O3"
        ? "o3"
        : id === "NH3"
        ? "nh3"
        : null;

    if (!mappedKey) continue;

    // data.gov.in 3b01bcb8 reports CPCB AQI sub-index values (0–500 scale) in avg_value
    pollutants[mappedKey] = {
      value: val,
      unit: "CPCB Sub-Index",
      averagingPeriod: mappedKey === "co" || mappedKey === "o3" ? "8h sub-index" : "24h sub-index",
      subIndex: val,
    };

    if (val !== null) {
      validSubIndices.push({ key: mappedKey, subIndex: Math.round(val) });
    }
  }

  const hasParticulate =
    (pollutants.pm25?.value !== null && pollutants.pm25?.value !== undefined) ||
    (pollutants.pm10?.value !== null && pollutants.pm10?.value !== undefined);

  const canComputeOfficialAqi = validSubIndices.length >= 3 && hasParticulate;
  validSubIndices.sort((a, b) => b.subIndex - a.subIndex);

  const officialAqi = canComputeOfficialAqi ? validSubIndices[0].subIndex : null;
  const dominantPollutant =
    validSubIndices.length > 0 ? formatPollutantLabel(validSubIndices[0].key) : null;

  const localityScope: "within_city" | "nearest_regional" =
    bestDistance === null || bestDistance <= 15 ? "within_city" : "nearest_regional";

  return {
    observation: {
      source: "CPCB (data.gov.in)",
      sourceId: "cpcb",
      provenanceType: officialAqi !== null ? "official_cpcb_station" : "unavailable",
      station: bestStationName,
      stationCity,
      stationDistanceKm: bestDistance,
      localityScope,
      timestamp: latestTimestamp,
      dataType: "observation",
      aqi: officialAqi,
      aqiStandard: officialAqi !== null ? "India CPCB" : "Raw Pollutants Only",
      category: officialAqi !== null ? classifyCPCBCategory(officialAqi) : "Partial Sub-Indices Only",
      dominantPollutant,
      attribution: [
        {
          name: "Central Pollution Control Board (CPCB) via data.gov.in",
          url: "https://data.gov.in/resource/3b01bcb8-0b14-4abf-b6f2-c1bfd384ba69",
        },
      ],
      limitations:
        officialAqi !== null
          ? "Derived from CPCB data.gov.in pollutant sub-indices (avg_value on 0–500 India NAQI sub-index scale, not raw µg/m³; overall AQI = max sub-index across ≥3 pollutants including PM2.5/PM10 with compatible timestamps)."
          : "Station reported fewer than 3 pollutants with compatible timestamps or lacks PM2.5/PM10; overall India CPCB AQI is not manufactured under CPCB rules.",
    },
    pollutants,
    diagnostic: {
      provider: "CPCB (data.gov.in)",
      configured: true,
      status: "ok",
      message: `Loaded station "${bestStationName}" (${validSubIndices.length} valid CPCB sub-indices${
        officialAqi !== null ? `, AQI ${officialAqi}` : ", partial data"
      }).`,
      timestamp: latestTimestamp,
    },
  };
}

function filterCompatibleTimestampRecords(
  recs: z.infer<typeof CPCBRecordSchema>[]
): z.infer<typeof CPCBRecordSchema>[] {
  const parsedMs = recs
    .map((r) => {
      const iso = parseCPCBTimestamp(r.last_update);
      return iso ? Date.parse(iso) : NaN;
    })
    .filter((ms) => !Number.isNaN(ms));

  if (parsedMs.length === 0) return recs;
  const maxMs = Math.max(...parsedMs);

  return recs.filter((r) => {
    const iso = parseCPCBTimestamp(r.last_update);
    if (!iso) return false;
    const ms = Date.parse(iso);
    return maxMs - ms <= MAX_TIMESTAMP_SKEW_MS;
  });
}

function parseValidSubIndex(val: string | number | null | undefined): number | null {
  if (val === null || val === undefined || val === "" || val === "NA") return null;
  const n = Number(val);
  if (!Number.isFinite(n) || n < 0 || n > 500) return null;
  return Math.round(n * 10) / 10;
}

function parseCPCBTimestamp(raw: string | undefined): string | null {
  if (!raw) return null;
  const match = raw.trim().match(/^(\d{2})-(\d{2})-(\d{4})\s+(\d{2}):(\d{2}):(\d{2})$/);
  if (match) {
    const [, dd, mm, yyyy, hh, min, ss] = match;
    const isoCandidate = `${yyyy}-${mm}-${dd}T${hh}:${min}:${ss}+05:30`;
    const d = new Date(isoCandidate);
    return Number.isNaN(d.getTime()) ? null : d.toISOString();
  }
  const parsed = new Date(raw);
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
}
