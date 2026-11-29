import { describe, expect, it } from "vitest";
import {
  buildChildRecommendations,
  buildDailySummary,
  buildDataContextString,
  buildHouseholdRecommendations,
  buildPersonalizedGreeting,
  buildSeniorRecommendations,
  buildWorkerRecommendations,
  type PlannerContext,
} from "@/lib/engine/planner-builders";
import { createProfileFromPreset, CURATED_INDIAN_CITIES } from "@/lib/personas/presets";
import { buildDemoSmogBundle } from "@/lib/demo/demo-fixtures";

const delhi = CURATED_INDIAN_CITIES[0];
const smogBundle = buildDemoSmogBundle(delhi);

function makeCtx(
  preset: "working_professional" | "parent_school_child" | "senior_citizen" | "multi_generational",
  severity: PlannerContext["severity"],
  overrides?: { freeOnly?: boolean; hasPurifier?: boolean; overdueFilter?: boolean; biomass?: boolean }
): PlannerContext {
  const profile = createProfileFromPreset(preset, delhi);
  if (overrides?.freeOnly) {
    profile.preferences.budget = "free_only";
    profile.preferences.preferFreeOrLowCost = true;
  }
  if (overrides?.hasPurifier !== undefined) {
    profile.indoor.hasAirPurifier = overrides.hasPurifier;
  }
  if (overrides?.overdueFilter) {
    profile.indoor.filterStatus = "overdue";
  }
  if (overrides?.biomass) {
    profile.indoor.cookingFuel = "biomass";
  }

  return {
    profile,
    aq: smogBundle,
    severity,
    contextLine: buildDataContextString(smogBundle),
    bestWindow: smogBundle.cleanAirWindows.find((w) => w.purpose !== "avoid"),
    avoidWindow: smogBundle.cleanAirWindows.find((w) => w.purpose === "avoid"),
    isFreeBudget: profile.preferences.budget === "free_only",
  };
}

describe("Planner Builders — Persona & Severity Branches", () => {
  it("handles worker open-air commute vs WFH vs moderate severity branches", () => {
    const highRiskCtx = makeCtx("working_professional", "very_poor");
    const highRecs = buildWorkerRecommendations(highRiskCtx.profile.members, highRiskCtx);
    expect(highRecs).toHaveLength(2);
    expect(highRecs[0].priority).toBe("high");

    const openAirCtx = makeCtx("working_professional", "poor", { freeOnly: true });
    openAirCtx.profile.members[0].routine.commuteMode = "two_wheeler";
    openAirCtx.profile.members[0].routine.wfhFlexibility = "none";
    openAirCtx.profile.preferences.wfhFlexibility = "none";
    const freeOpenAirRecs = buildWorkerRecommendations(openAirCtx.profile.members, openAirCtx);
    expect(freeOpenAirRecs[0].cost).toBe("Free");
    expect(freeOpenAirRecs[0].what).toContain("public transit");

    const modCtx = makeCtx("working_professional", "moderate");
    const modRecs = buildWorkerRecommendations(modCtx.profile.members, modCtx);
    expect(modRecs).toHaveLength(1);
    expect(modRecs[0].priority).toBe("low");
  });

  it("handles child school travel & play branches across high-risk and moderate air", () => {
    const highCtx = makeCtx("parent_school_child", "severe");
    const children = highCtx.profile.members.filter((m) => m.role === "child");
    const highRecs = buildChildRecommendations(children, highCtx);
    expect(highRecs).toHaveLength(2);
    expect(highRecs[1].title).toContain("indoors");

    const lowCtx = makeCtx("parent_school_child", "low");
    const lowRecs = buildChildRecommendations(children, lowCtx);
    expect(lowRecs[0].cost).toBe("Free");
    expect(lowRecs[1].priority).toBe("medium");
  });

  it("handles senior walk & overnight bedroom purifier vs low-severity branches", () => {
    const highCtx = makeCtx("senior_citizen", "poor", { hasPurifier: true });
    const highRecs = buildSeniorRecommendations(highCtx.profile.members, highCtx);
    expect(highRecs).toHaveLength(2);
    expect(highRecs[1].what).toContain("HEPA air purifier");

    const lowCtx = makeCtx("senior_citizen", "low", { hasPurifier: false });
    const lowRecs = buildSeniorRecommendations(lowCtx.profile.members, lowCtx);
    expect(lowRecs).toHaveLength(1);
    expect(lowRecs[0].priority).toBe("medium");
  });

  it("handles household biomass cooking, overdue filter, and multi-generational coordination", () => {
    const ctx = makeCtx("multi_generational", "very_poor", {
      hasPurifier: true,
      overdueFilter: true,
      biomass: true,
    });
    const recs = buildHouseholdRecommendations(ctx, {
      isMultiGenerational: true,
      hasSeniors: true,
      hasWorkers: true,
    });

    const kitchen = recs.find((r) => r.id === "household-evening-kitchen");
    const night = recs.find((r) => r.id === "household-night-prep");
    const errands = recs.find((r) => r.id === "household-coordinated-errands");

    expect(kitchen?.how).toContain("LPG or electric induction");
    expect(night?.what).toContain("overdue");
    expect(night?.cost).toBe("Moderate-cost");
    expect(errands?.priority).toBe("high");
  });

  it("produces accurate greetings and daily summaries across English, Hindi, and unavailable data", () => {
    const ctx = makeCtx("multi_generational", "moderate");
    expect(buildPersonalizedGreeting(ctx.profile, "moderate", "en")).toContain("moderate");
    expect(buildPersonalizedGreeting(ctx.profile, "severe", "hi")).toContain("गंभीर");

    const unavailableAq = {
      ...smogBundle,
      observation: { ...smogBundle.observation, dataType: "unavailable" as const },
    };
    expect(buildDailySummary(ctx.profile, unavailableAq, "unknown")).toContain("currently unavailable");
  });
});
