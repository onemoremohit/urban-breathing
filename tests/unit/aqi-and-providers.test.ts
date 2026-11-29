import { describe, expect, it } from "vitest";
import {
  calculateOfficialCPCBAqi,
  classifyCPCBCategory,
  classifyUSAqiCategory,
  computeCPCBSubIndex,
  evaluateFreshness,
} from "@/lib/engine/aqi";
import { normalizeCPCBRecords } from "@/lib/providers/cpcb";
import {
  aggregateOpenAQStationForCPCB,
  selectRelevantOpenAQStation,
} from "@/lib/providers/openaq";
import { normalizeWAQIData } from "@/lib/providers/waqi";
import { selectBestObservation } from "@/lib/providers/air-quality-service";
import { CURATED_INDIAN_CITIES } from "@/lib/personas/presets";

const delhi = CURATED_INDIAN_CITIES[0];

describe("CPCB AQI Calculation & Standard Separation", () => {
  it("computes official CPCB PM2.5 sub-index accurately", () => {
    // 45 µg/m3 falls in 31-60 -> 51-100 => round(((100-51)/(60-31))*(45-31) + 51) = 75
    expect(computeCPCBSubIndex("pm25", 45)).toBe(75);
    expect(computeCPCBSubIndex("pm25", 165)).toBe(335);
    expect(classifyCPCBCategory(335)).toBe("Very Poor");
    expect(classifyUSAqiCategory(155)).toBe("Unhealthy (US AQI)");
  });

  it("refuses to manufacture India CPCB AQI when fewer than 3 pollutants or no PM is present", () => {
    const tooFew = calculateOfficialCPCBAqi({
      pm25: { value: 95, unit: "µg/m³" },
      no2: { value: 40, unit: "µg/m³" },
    });
    expect(tooFew.aqi).toBeNull();
    expect(tooFew.category).toBe("Unavailable");

    const noPm = calculateOfficialCPCBAqi({
      no2: { value: 40, unit: "µg/m³" },
      so2: { value: 20, unit: "µg/m³" },
      o3: { value: 55, unit: "µg/m³" },
    });
    expect(noPm.aqi).toBeNull();
    expect(noPm.hasParticulateMatter).toBe(false);
  });

  it("computes overall India CPCB AQI when >=3 pollutants including PM2.5 are valid", () => {
    const res = calculateOfficialCPCBAqi({
      pm25: { value: 165, unit: "µg/m³" },
      pm10: { value: 220, unit: "µg/m³" },
      no2: { value: 60, unit: "µg/m³" },
    });
    expect(res.aqi).toBe(335);
    expect(res.category).toBe("Very Poor");
    expect(res.dominantPollutant).toBe("PM2.5");
  });
});

describe("Freshness Detection & Missing Values", () => {
  it("classifies fresh, aging, stale, and unavailable timestamps accurately", () => {
    const now = new Date("2026-11-26T12:00:00Z");
    expect(evaluateFreshness("2026-11-26T11:00:00Z", now).freshness).toBe("fresh");
    expect(evaluateFreshness("2026-11-26T06:00:00Z", now).freshness).toBe("aging");
    expect(evaluateFreshness("2026-11-25T10:00:00Z", now).freshness).toBe("stale");
    expect(evaluateFreshness(null, now).freshness).toBe("unavailable");
  });
});

describe("Provider Normalization & Priority Selection", () => {
  it("normalizes CPCB records preserving missing readings as null", () => {
    const res = normalizeCPCBRecords(
      [
        {
          station: "Anand Vihar, Delhi - DPCC",
          latitude: "28.6468",
          longitude: "77.3160",
          pollutant_id: "PM2.5",
          pollutant_avg: "160",
          last_update: "26-11-2026 10:00:00",
        },
        {
          station: "Anand Vihar, Delhi - DPCC",
          latitude: "28.6468",
          longitude: "77.3160",
          pollutant_id: "PM10",
          pollutant_avg: "280",
          last_update: "26-11-2026 10:00:00",
        },
        {
          station: "Anand Vihar, Delhi - DPCC",
          latitude: "28.6468",
          longitude: "77.3160",
          pollutant_id: "NO2",
          pollutant_avg: "NA",
          last_update: "26-11-2026 10:00:00",
        },
      ],
      delhi
    );

    expect(res.observation?.source).toBe("CPCB (data.gov.in)");
    expect(res.pollutants?.pm25?.value).toBe(160);
    expect(res.pollutants?.no2?.value).toBeNull();
    // Only 2 valid pollutants (NO2 is NA), so AQI is NOT fabricated!
    expect(res.observation?.aqi).toBeNull();
    expect(res.observation?.aqiStandard).toBe("Raw Pollutants Only");
  });

  it("normalizes live CPCB avg_value sub-index fields and computes official India CPCB AQI when >=3 pollutants incl PM", () => {
    const res = normalizeCPCBRecords(
      [
        {
          station: "Burari, Delhi-DPCC",
          latitude: "28.769667",
          longitude: "77.206805",
          pollutant_id: "PM2.5",
          min_value: "240",
          max_value: "330",
          avg_value: "302",
          last_update: "29-11-2026 12:00:00",
        },
        {
          station: "Burari, Delhi-DPCC",
          latitude: "28.769667",
          longitude: "77.206805",
          pollutant_id: "PM10",
          avg_value: "213",
          last_update: "29-11-2026 12:00:00",
        },
        {
          station: "Burari, Delhi-DPCC",
          latitude: "28.769667",
          longitude: "77.206805",
          pollutant_id: "NO2",
          avg_value: "80",
          last_update: "29-11-2026 12:00:00",
        },
      ],
      delhi
    );

    expect(res.observation?.aqi).toBe(302);
    expect(res.observation?.aqiStandard).toBe("India CPCB");
    expect(res.observation?.category).toBe("Very Poor");
    expect(res.observation?.dominantPollutant).toBe("PM2.5");
    expect(res.pollutants?.pm25?.unit).toBe("CPCB Sub-Index");
  });

  it("rejects incompatible timestamps (>3h skew) and out-of-range sub-indices at a CPCB station", () => {
    const res = normalizeCPCBRecords(
      [
        {
          station: "Test Station, Delhi",
          latitude: "28.61",
          longitude: "77.21",
          pollutant_id: "PM2.5",
          avg_value: "210",
          last_update: "29-11-2026 18:00:00",
        },
        {
          station: "Test Station, Delhi",
          latitude: "28.61",
          longitude: "77.21",
          pollutant_id: "PM10",
          avg_value: "180",
          last_update: "29-11-2026 18:00:00",
        },
        {
          station: "Test Station, Delhi",
          latitude: "28.61",
          longitude: "77.21",
          pollutant_id: "NO2",
          avg_value: "65",
          last_update: "29-11-2026 08:00:00", // 10 hours older — incompatible!
        },
        {
          station: "Test Station, Delhi",
          latitude: "28.61",
          longitude: "77.21",
          pollutant_id: "SO2",
          avg_value: "999", // Invalid (>500)
          last_update: "29-11-2026 18:00:00",
        },
      ],
      delhi
    );

    // Only PM2.5 and PM10 remain compatible & valid (2 pollutants < 3), so official CPCB AQI must NOT be published
    expect(res.pollutants?.no2).toBeUndefined();
    expect(res.pollutants?.so2?.value).toBeNull();
    expect(res.observation?.aqi).toBeNull();
  });

  it("filters OpenAQ stations by maximum 25km radius and distinguishes within_city vs nearest_regional", () => {
    const now = Date.now();
    const recentIso = new Date(now - 3600000).toISOString();

    // All stations too far (>25 km) -> returns null
    const farOnly = selectRelevantOpenAQStation(
      [
        {
          id: 1,
          name: "Far Station",
          coordinates: { latitude: 29.2, longitude: 77.8 }, // > 80 km from Delhi
          datetimeLast: { utc: recentIso },
        },
      ],
      delhi,
      now
    );
    expect(farOnly).toBeNull();

    // Mix of regional (18 km) and in-city (4 km) -> chooses within_city
    const mixed = selectRelevantOpenAQStation(
      [
        {
          id: 2,
          name: "Regional Station",
          coordinates: { latitude: 28.77, longitude: 77.28 }, // ~18.7 km
          datetimeLast: { utc: recentIso },
          sensors: [{ id: 1, parameter: { id: 2, name: "pm25", units: "µg/m³" } }],
        },
        {
          id: 3,
          name: "City Core Station",
          coordinates: { latitude: 28.63, longitude: 77.22 }, // ~2.1 km
          datetimeLast: { utc: recentIso },
          sensors: [{ id: 2, parameter: { id: 2, name: "pm25", units: "µg/m³" } }],
        },
      ],
      delhi,
      now
    );
    expect(mixed?.station.id).toBe(3);
    expect(mixed?.localityScope).toBe("within_city");
    expect(mixed?.distanceKm).toBeLessThan(12);
  });

  it("enforces CPCB 24h (>=16h), 8h (>=6h), and unit rules when aggregating OpenAQ measurements", () => {
    const refIso = "2026-11-29T14:00:00Z";
    const refMs = Date.parse(refIso);
    const makeHours = (count: number, val: number) =>
      Array.from({ length: count }, (_, i) => ({
        value: val,
        timestampUtc: new Date(refMs - i * 3600 * 1000).toISOString(),
        flagged: false,
      }));

    // 1. Insufficient (<16h) PM2.5 + ppb gases -> MUST NOT produce CPCB AQI
    const insufficient = aggregateOpenAQStationForCPCB(
      [
        { parameter: "pm25", units: "µg/m³", latestValue: 130, latestTimestamp: refIso, hourlyMeasurements: makeHours(15, 130) },
        { parameter: "pm10", units: "µg/m³", latestValue: 180, latestTimestamp: refIso, hourlyMeasurements: makeHours(20, 180) },
        { parameter: "o3", units: "µg/m³", latestValue: 40, latestTimestamp: refIso, hourlyMeasurements: makeHours(8, 40) },
        { parameter: "no2", units: "ppb", latestValue: 50, latestTimestamp: refIso, hourlyMeasurements: makeHours(22, 50) },
      ],
      refIso
    );
    expect(insufficient.sufficientForCpcb).toBe(false);
    expect(calculateOfficialCPCBAqi(insufficient.pollutants, { requireAveragingValidation: true }).aqi).toBeNull();

    // 2. Compliant >=16h PM2.5/PM10 (µg/m³) + >=6h O3 (µg/m³), rejecting ppb NO2 -> computes CPCB-methodology AQI
    const compliant = aggregateOpenAQStationForCPCB(
      [
        { parameter: "pm25", units: "µg/m³", latestValue: 69, latestTimestamp: refIso, hourlyMeasurements: makeHours(23, 131.4) },
        { parameter: "pm10", units: "µg/m³", latestValue: 99, latestTimestamp: refIso, hourlyMeasurements: makeHours(23, 177.7) },
        { parameter: "o3", units: "µg/m³", latestValue: 19.6, latestTimestamp: refIso, hourlyMeasurements: makeHours(8, 23.1) },
        { parameter: "no2", units: "ppb", latestValue: 48.9, latestTimestamp: refIso, hourlyMeasurements: makeHours(23, 73.4) },
      ],
      refIso
    );
    expect(compliant.sufficientForCpcb).toBe(true);
    const calc = calculateOfficialCPCBAqi(compliant.pollutants, { requireAveragingValidation: true });
    expect(calc.aqi).toBe(309);
    expect(calc.category).toBe("Very Poor");
    expect(calc.subIndices.no2).toBeNull(); // ppb unit excluded
  });

  it("normalizes WAQI data strictly as US EPA scale without mislabelling as CPCB", () => {
    const res = normalizeWAQIData(
      {
        aqi: 215,
        dominentpol: "pm25",
        city: { name: "Mandir Marg, Delhi", geo: [28.636, 77.201] },
        iaqi: { pm25: { v: 215 }, pm10: { v: 140 } },
        time: { iso: new Date().toISOString() },
      },
      delhi
    );
    expect(res.observation?.aqiStandard).toBe("US EPA");
    expect(res.pollutants?.pm25?.unit).toBe("US AQI sub-index");
  });

  it("selects fresh provider over stale provider even if lower priority", () => {
    const staleCpcb = {
      observation: {
        source: "CPCB (data.gov.in)" as const,
        sourceId: "cpcb" as const,
        station: "Old Station",
        timestamp: new Date(Date.now() - 24 * 3600000).toISOString(),
        dataType: "observation" as const,
        aqi: 200,
        aqiStandard: "India CPCB" as const,
        category: "Moderate",
        dominantPollutant: "PM2.5",
      },
      pollutants: null,
      diagnostic: { provider: "CPCB", configured: true, status: "ok" as const, message: "" },
    };
    const freshWaqi = {
      observation: {
        source: "WAQI / AQICN" as const,
        sourceId: "waqi" as const,
        station: "Fresh Station",
        timestamp: new Date(Date.now() - 15 * 60000).toISOString(),
        dataType: "observation" as const,
        aqi: 180,
        aqiStandard: "US EPA" as const,
        category: "Unhealthy (US AQI)",
        dominantPollutant: "PM2.5",
      },
      pollutants: null,
      diagnostic: { provider: "WAQI", configured: true, status: "ok" as const, message: "" },
    };

    const chosen = selectBestObservation([staleCpcb, freshWaqi]);
    expect(chosen?.observation?.station).toBe("Fresh Station");
  });
});
