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
