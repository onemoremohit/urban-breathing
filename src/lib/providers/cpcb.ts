import { z } from "zod";
import type {
  AirQualityObservation,
  LocationProfile,
  PollutantMap,
  ProviderDiagnostic,
} from "@/types/domain";
import { calculateOfficialCPCBAqi } from "@/lib/engine/aqi";
import { fetchJsonWithTimeout, haversineDistanceKm, logServerEvent } from "@/lib/providers/http";

const CPCBRecordSchema = z.object({
  country: z.string().optional(),
  state: z.string().optional(),
  city: z.string().optional(),
  station: z.string().optional(),
  last_update: z.string().optional(),
  latitude: z.union([z.string(), z.number()]).optional(),
  longitude: z.union([z.string(), z.number()]).optional(),
  pollutant_id: z.string().optional(),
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
      url.searchParams.set("limit", "100");
      url.searchParams.set("filters[city]", location.city);

      const raw = await fetchJsonWithTimeout<unknown>(url.toString(), { timeoutMs: 8000, retries: 1 });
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
  // Group records by station and pick the closest station with valid coordinates & freshest timestamp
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
    const validReadings = recs.filter((r) => parseNumber(r.pollutant_avg) !== null).length;
    const score = validReadings * 10 - (dist ?? 20);
    if (score > bestScore) {
      bestScore = score;
      bestStationName = stationName;
      bestRecords = recs;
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
  let latestTimestamp: string | null = null;

  for (const rec of bestRecords) {
    const val = parseNumber(rec.pollutant_avg);
    const id = (rec.pollutant_id ?? "").toUpperCase();
    const ts = parseCPCBTimestamp(rec.last_update);
    if (ts && (!latestTimestamp || ts > latestTimestamp)) {
      latestTimestamp = ts;
    }

    if (id === "PM2.5" || id === "PM25") {
      pollutants.pm25 = { value: val, unit: "µg/m³", averagingPeriod: "24h/station" };
    } else if (id === "PM10") {
      pollutants.pm10 = { value: val, unit: "µg/m³", averagingPeriod: "24h/station" };
    } else if (id === "NO2") {
      pollutants.no2 = { value: val, unit: "µg/m³", averagingPeriod: "24h/station" };
    } else if (id === "SO2") {
      pollutants.so2 = { value: val, unit: "µg/m³", averagingPeriod: "24h/station" };
    } else if (id === "CO") {
      // CPCB data.gov.in reports CO sub-index or mg/m³; preserve unit transparently
      pollutants.co = { value: val, unit: "mg/m³", averagingPeriod: "8h/station" };
    } else if (id === "OZONE" || id === "O3") {
      pollutants.o3 = { value: val, unit: "µg/m³", averagingPeriod: "8h/station" };
    } else if (id === "NH3") {
      pollutants.nh3 = { value: val, unit: "µg/m³", averagingPeriod: "24h/station" };
    }
  }

  const cpcbCalc = calculateOfficialCPCBAqi(pollutants);

  return {
    observation: {
      source: "CPCB (data.gov.in)",
      sourceId: "cpcb",
      station: bestStationName,
      stationDistanceKm: bestDistance,
      timestamp: latestTimestamp,
      dataType: "observation",
      aqi: cpcbCalc.aqi,
      aqiStandard: cpcbCalc.aqi !== null ? "India CPCB" : "Raw Pollutants Only",
      category: cpcbCalc.aqi !== null ? cpcbCalc.category : "Raw Concentrations Available",
      dominantPollutant: cpcbCalc.dominantPollutant,
      attribution: [
        {
          name: "Central Pollution Control Board (CPCB) via data.gov.in",
          url: "https://data.gov.in/resource/3b01bcb8-0b14-4abf-b6f2-c1bfd384ba69",
        },
      ],
      limitations: cpcbCalc.methodologyNote,
    },
    pollutants,
    diagnostic: {
      provider: "CPCB (data.gov.in)",
      configured: true,
      status: "ok",
      message: `Loaded station "${bestStationName}" (${cpcbCalc.validPollutantCount} valid pollutants).`,
      timestamp: latestTimestamp,
    },
  };
}

function parseNumber(val: string | number | null | undefined): number | null {
  if (val === null || val === undefined || val === "" || val === "NA") return null;
  const n = Number(val);
  return Number.isFinite(n) ? Math.round(n * 10) / 10 : null;
}

function parseCPCBTimestamp(raw: string | undefined): string | null {
  if (!raw) return null;
  // Format often "26-11-2026 21:00:00" (DD-MM-YYYY HH:mm:ss) or ISO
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
