import { describe, expect, it } from "vitest";
import { buildDeterministicDailyPlan, generateHouseholdSummaryText } from "@/lib/engine/planner";
import { analyzeCleanAirWindows } from "@/lib/engine/clean-air-windows";
import { calculatePurifierSizing } from "@/lib/engine/indoor";
import { calculateTransportImpact } from "@/lib/engine/sustainability";
import { createProfileFromPreset, CURATED_INDIAN_CITIES } from "@/lib/personas/presets";
import { buildDemoSmogBundle } from "@/lib/demo/demo-fixtures";

const delhi = CURATED_INDIAN_CITIES[0];
const smogBundle = buildDemoSmogBundle(delhi);

describe("Persona Personalization & Multi-Generational Daily Planner", () => {
  it("generates noticeably different plans across Working Professional, Parent, Senior, and Multi-Gen", () => {
    const workerPlan = buildDeterministicDailyPlan(
      createProfileFromPreset("working_professional", delhi),
      smogBundle
    );
    const parentPlan = buildDeterministicDailyPlan(
      createProfileFromPreset("parent_school_child", delhi),
      smogBundle
    );
    const seniorPlan = buildDeterministicDailyPlan(
      createProfileFromPreset("senior_citizen", delhi),
      smogBundle
    );
    const multiPlan = buildDeterministicDailyPlan(
      createProfileFromPreset("multi_generational", delhi),
      smogBundle
    );

    const workerTitles = workerPlan.morningPlan.map((c) => c.title).join(" ");
    const parentTitles = parentPlan.eveningPlan.map((c) => c.title).join(" ");
    const seniorTitles = seniorPlan.morningPlan.map((c) => c.title).join(" ");

    expect(workerTitles.toLowerCase()).toContain("commute");
    expect(parentTitles.toLowerCase()).toContain("play");
    expect(seniorTitles.toLowerCase()).toContain("walk");

    // Multi-generational plan covers workers, children, and seniors simultaneously
    const allMultiIds = [
      ...multiPlan.morningPlan,
      ...multiPlan.afternoonPlan,
      ...multiPlan.eveningPlan,
      ...multiPlan.nightPlan,
    ].map((c) => c.category);

    expect(allMultiIds).toContain("commute");
    expect(allMultiIds).toContain("child_outdoor");
    expect(allMultiIds).toContain("senior_protection");
    expect(allMultiIds).toContain("errands");

    // Verify all 4 plans have distinct titles, costs/timings, and explainable limitations
    expect(workerPlan.priorityActions[0].id).not.toBe(seniorPlan.priorityActions[0].id);
    expect(parentPlan.eveningPlan[0].title).not.toBe(workerPlan.eveningPlan[0].title);
    expect(multiPlan.afternoonPlan.some((c) => c.id === "household-coordinated-errands")).toBe(true);
    expect(multiPlan.morningPlan[0].limitations).toBeTruthy();
  });

  it("adapts recommendations to free_only budget and cleaner air severity", () => {
    const cleanBundle = {
      ...smogBundle,
      observation: { ...smogBundle.observation, aqi: 42, category: "Good" },
      pollutants: { ...smogBundle.pollutants, pm25: { value: 22, unit: "µg/m³" } },
    };
    const lowAirPlan = buildDeterministicDailyPlan(
      createProfileFromPreset("working_professional", delhi),
      cleanBundle
    );
    const highAirPlan = buildDeterministicDailyPlan(
      createProfileFromPreset("working_professional", delhi),
      smogBundle
    );
    expect(lowAirPlan.morningPlan[0].priority).toBe("low");
    expect(highAirPlan.morningPlan[0].priority).toBe("high");
    expect(highAirPlan.morningPlan[0].cost).toBe("Free");
  });

  it("ensures every recommendation card across all 4 personas has complete explainability and limitations", () => {
    for (const key of [
      "working_professional",
      "parent_school_child",
      "senior_citizen",
      "multi_generational",
    ] as const) {
      const plan = buildDeterministicDailyPlan(createProfileFromPreset(key, delhi), smogBundle);
      const cards = [
        ...plan.morningPlan,
        ...plan.afternoonPlan,
        ...plan.eveningPlan,
        ...plan.nightPlan,
      ];
      expect(cards.length).toBeGreaterThanOrEqual(4);
      for (const c of cards) {
        expect(c.what.length).toBeGreaterThan(5);
        expect(c.how.length).toBeGreaterThan(5);
        expect(c.why.length).toBeGreaterThan(5);
        expect(c.todaysContext.length).toBeGreaterThan(5);
        expect(c.benefit.length).toBeGreaterThan(5);
        expect(c.cost).toBeTruthy();
        expect(c.effort).toBeTruthy();
        expect(c.confidence).toBeTruthy();
        expect(c.limitations?.length).toBeGreaterThan(10);
        expect(c.source.length).toBeGreaterThan(3);
      }
    }
  });

  it("handles unavailable station observation and missing forecast gracefully without fabricating readings", () => {
    const unavailableBundle = {
      ...smogBundle,
      observation: {
        ...smogBundle.observation,
        source: "Unavailable" as const,
        sourceId: "none" as const,
        station: "No active station",
        timestamp: null,
        dataType: "unavailable" as const,
        aqi: null,
        category: "Unavailable",
      },
      pollutants: {
        pm25: { value: null, unit: "µg/m³" },
        pm10: { value: null, unit: "µg/m³" },
        no2: { value: null, unit: "µg/m³" },
        so2: { value: null, unit: "µg/m³" },
        co: { value: null, unit: "mg/m³" },
        o3: { value: null, unit: "µg/m³" },
      },
      freshness: "unavailable" as const,
      forecast: {
        ...smogBundle.forecast,
        hours: [],
        unavailableReason: "Timeout",
      },
      cleanAirWindows: [],
    };
    const plan = buildDeterministicDailyPlan(
      createProfileFromPreset("multi_generational", delhi),
      unavailableBundle
    );
    expect(plan.dailySummary.toLowerCase()).toContain("unavailable");
    expect(analyzeCleanAirWindows([])).toEqual([]);
  });

  it("summarizes household composition accurately", () => {
    const multi = createProfileFromPreset("multi_generational", delhi);
    const summary = generateHouseholdSummaryText(multi.members);
    expect(summary).toContain("2 working adults");
    expect(summary).toContain("1 child/teen");
    expect(summary).toContain("1 senior citizen");
  });
});

describe("Clean-Air Window Forecast Analyzer", () => {
  it("identifies comparatively better and avoid windows without claiming completely safe air", () => {
    const windows = analyzeCleanAirWindows(smogBundle.forecast.hours);
    expect(windows.length).toBeGreaterThan(0);
    for (const w of windows) {
      expect(w.cautionNote.toLowerCase()).not.toContain("is completely safe");
    }
    expect(windows.some((w) => w.purpose === "avoid")).toBe(true);
  });
});

describe("Air Purifier CADR & Sustainability Calculators", () => {
  it("calculates room volume, required CADR (CFM & m3/h), and AHAM 2/3 accurately", () => {
    // 15 x 12 x 10 = 1800 cu. ft. * 4.8 ACH / 60 = 144 CFM
    const res = calculatePurifierSizing({
      lengthFt: 15,
      widthFt: 12,
      ceilingHeightFt: 10,
      targetAch: 4.8,
      existingCadrCfm: 180,
    });
    expect(res.roomVolumeCuFt).toBe(1800);
    expect(res.requiredCadrCfm).toBe(144);
    expect(res.ahamTwoThirdsMinCadrCfm).toBe(120);
    expect(res.existingPurifierAdequate).toBe(true);
  });

  it("calculates WRI India transport CO2e avoided and separates exposure caveat", () => {
    const impact = calculateTransportImpact({
      carTripsReplacedPerWeek: 4,
      oneWayDistanceKm: 10,
      replacementMode: "metro",
    });
    // 40 km/week * 52 = 2080 km/year * (0.145 - 0.025 = 0.12) = 249.6 kg CO2e/year
    expect(impact.weeklyDistanceKm).toBe(40);
    expect(impact.annualCo2AvoidedKg).toBe(249.6);
    expect(impact.exposureCaveat.toLowerCase()).toContain("separate");
  });
});
