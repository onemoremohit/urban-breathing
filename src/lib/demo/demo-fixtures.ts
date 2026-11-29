import type { AirQualityBundle, ForecastHour, LocationProfile } from "@/types/domain";
import { analyzeCleanAirWindows } from "@/lib/engine/clean-air-windows";

/**
 * Explicitly labelled demonstration fixture bundle ONLY used when the user
 * deliberately toggles "Demonstration Mode" in Settings (or inside automated tests).
 * Production live mode NEVER returns this unless explicitly requested.
 */
export function buildDemoSmogBundle(location: LocationProfile): AirQualityBundle {
  const now = new Date();
  const obsTime = new Date(now.getTime() - 28 * 60000).toISOString();

  const hours: ForecastHour[] = Array.from({ length: 24 }, (_, idx) => {
    const t = new Date(now.getTime() + idx * 3600000);
    const hr = t.getHours();
    // Realistic winter diurnal pattern: high morning/late-evening, dip in afternoon (13:00-16:00)
    const isAfternoonDip = hr >= 13 && hr <= 16;
    const isMorningPeak = hr >= 6 && hr <= 10;
    const isNightPeak = hr >= 20 || hr <= 2;
    const pm25 = isAfternoonDip ? 98 : isMorningPeak || isNightPeak ? 185 : 138;
    const pm10 = Math.round(pm25 * 1.65);
    const usAqi = Math.round(pm25 * 1.35);

    return {
      time: t.toISOString(),
      pm25,
      pm10,
      co: 1450,
      no2: isMorningPeak ? 68 : 42,
      so2: 18,
      o3: isAfternoonDip ? 62 : 28,
      usAqi,
      europeanAqi: Math.round(pm25 * 0.75),
    };
  });

  return {
    location,
    observation: {
      source: "CPCB (data.gov.in)",
      sourceId: "cpcb",
      station: `${location.city} Demonstration Station (Simulated Fixture)`,
      stationDistanceKm: 3.4,
      timestamp: obsTime,
      dataType: "observation",
      aqi: 336,
      aqiStandard: "India CPCB",
      category: "Very Poor",
      dominantPollutant: "PM2.5",
      attribution: [{ name: "Explicit Demonstration Fixture (Winter Smog Scenario)" }],
      limitations: "Demonstration fixture only — NOT a live station reading.",
    },
    pollutants: {
      pm25: { value: 165, unit: "µg/m³", averagingPeriod: "24h" },
      pm10: { value: 292, unit: "µg/m³", averagingPeriod: "24h" },
      no2: { value: 64, unit: "µg/m³", averagingPeriod: "24h" },
      so2: { value: 16, unit: "µg/m³", averagingPeriod: "24h" },
      co: { value: 1.6, unit: "mg/m³", averagingPeriod: "8h" },
      o3: { value: 38, unit: "µg/m³", averagingPeriod: "8h" },
    },
    freshness: "fresh",
    ageMinutes: 28,
    forecast: {
      source: "Demonstration Diurnal Model Fixture",
      attribution: "Simulated winter-smog diurnal curve for evaluation.",
      dataType: "model_forecast",
      generatedAt: now.toISOString(),
      hours,
    },
    cleanAirWindows: analyzeCleanAirWindows(hours),
    diagnostics: [
      {
        provider: "Demonstration Mode",
        configured: true,
        status: "ok",
        message: "Showing explicit winter-smog demonstration fixture.",
        timestamp: obsTime,
      },
    ],
    fetchedAt: now.toISOString(),
    isDemoMode: true,
  };
}
