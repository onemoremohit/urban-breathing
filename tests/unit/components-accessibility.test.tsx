import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { LocationStep } from "@/components/onboarding/LocationStep";
import { MembersStep } from "@/components/onboarding/MembersStep";
import { RoutinesStep } from "@/components/onboarding/RoutinesStep";
import { IndoorStep } from "@/components/onboarding/IndoorStep";
import { PreferencesStep } from "@/components/onboarding/PreferencesStep";
import { DemoTourSection } from "@/components/sections/DemoTourSection";
import { FiveQuestionsSection } from "@/components/sections/FiveQuestionsSection";
import { createProfileFromPreset, CURATED_INDIAN_CITIES } from "@/lib/personas/presets";

const delhi = CURATED_INDIAN_CITIES[0];
const multiProfile = createProfileFromPreset("multi_generational", delhi);

describe("Extracted Onboarding & Dashboard Components Accessibility & Rendering", () => {
  it("renders LocationStep with explicit search label, fieldset, and aria-pressed city buttons", () => {
    const html = renderToStaticMarkup(
      React.createElement(LocationStep, {
        location: delhi,
        setLocation: vi.fn(),
        cityQuery: "Delhi",
        onSearchCity: vi.fn(),
        cityResults: CURATED_INDIAN_CITIES.slice(0, 3),
        searchingCity: false,
        geoMessage: "Using Delhi",
        onGeolocate: vi.fn(),
      })
    );

    expect(html).toContain('for="onboarding-city-search"');
    expect(html).toContain('id="onboarding-city-search"');
    expect(html).toContain("<fieldset");
    expect(html).toContain('aria-pressed="true"');
    expect(html).toContain('role="status"');
  });

  it("renders MembersStep with fieldset/legend and bound htmlFor/id controls", () => {
    const html = renderToStaticMarkup(
      React.createElement(MembersStep, {
        members: multiProfile.members,
        onAddMember: vi.fn(),
        onUpdateMember: vi.fn(),
        onRemoveMember: vi.fn(),
      })
    );

    const firstId = multiProfile.members[0].id;
    expect(html).toContain("<fieldset");
    expect(html).toContain("<legend");
    expect(html).toContain(`for="member-label-${firstId}"`);
    expect(html).toContain(`id="member-label-${firstId}"`);
    expect(html).toContain(`for="member-age-${firstId}"`);
    expect(html).toContain(`for="member-role-${firstId}"`);
  });

  it("renders RoutinesStep role-specific inputs for child, senior, and worker", () => {
    const html = renderToStaticMarkup(
      React.createElement(RoutinesStep, {
        members: multiProfile.members,
        onUpdateMember: vi.fn(),
      })
    );

    expect(html).toContain("School Timings");
    expect(html).toContain("Morning Walk Time");
    expect(html).toContain("Commute Mode");
    expect(html).toContain("<fieldset");
    expect(html).toContain("<legend");
  });

  it("renders IndoorStep with bound labels, fieldsets, and conditional CADR input", () => {
    const html = renderToStaticMarkup(
      React.createElement(IndoorStep, {
        cookingFuel: "lpg",
        setCookingFuel: vi.fn(),
        ventilation: "moderate",
        setVentilation: vi.fn(),
        hasKitchenExhaust: true,
        setHasKitchenExhaust: vi.fn(),
        exhaustVentsOutside: true,
        setExhaustVentsOutside: vi.fn(),
        hasAirPurifier: true,
        setHasAirPurifier: vi.fn(),
        roomLengthFt: 14,
        setRoomLengthFt: vi.fn(),
        roomWidthFt: 12,
        setRoomWidthFt: vi.fn(),
        purifierCadrCfm: "250",
        setPurifierCadrCfm: vi.fn(),
      })
    );

    expect(html).toContain('for="indoor-cooking-fuel"');
    expect(html).toContain('id="indoor-cooking-fuel"');
    expect(html).toContain('for="indoor-purifier-cadr"');
    expect(html).toContain('id="indoor-purifier-cadr"');
    expect(html).toContain("<fieldset");
  });

  it("renders PreferencesStep with valid h3 summary heading and household summary", () => {
    const html = renderToStaticMarkup(
      React.createElement(PreferencesStep, {
        language: "en",
        setLanguage: vi.fn(),
        budget: "low_cost",
        setBudget: vi.fn(),
        wfhFlexibility: "hybrid",
        setWfhFlexibility: vi.fn(),
        willingPublicTransport: true,
        setWillingPublicTransport: vi.fn(),
        largeTextMode: false,
        setLargeTextMode: vi.fn(),
        members: multiProfile.members,
        location: delhi,
        cookingFuel: "lpg",
      })
    );

    expect(html).toContain('for="pref-language"');
    expect(html).toContain('for="pref-budget"');
    expect(html).toContain("<h3");
    expect(html).toContain("Your Household Intelligence Summary");
  });

  it("renders DemoTourSection and FiveQuestionsSection with accessible landmarks and headings", () => {
    const tourHtml = renderToStaticMarkup(
      React.createElement(DemoTourSection, {
        demoMode: true,
        onLaunchDemo: vi.fn(),
        onStartOnboarding: vi.fn(),
        onNavigate: vi.fn(),
        onAskAi: vi.fn(),
      })
    );
    expect(tourHtml).toContain("7-Step Walkthrough (Winter Smog Fixture Mode)");
    expect(tourHtml).toContain('aria-pressed="true"');
    expect(tourHtml).toContain("<h3");

    const fiveQHtml = renderToStaticMarkup(
      React.createElement(FiveQuestionsSection, {
        title: "5 Key Questions",
        quickJumpAiLabel: "Ask AI Assistant",
        observationSummary: "CPCB: Poor",
        memberCount: 4,
        scheduledActionsCount: 5,
        ventilationHeadline: "Keep windows closed",
        onNavigate: vi.fn(),
      })
    );
    expect(fiveQHtml).toContain("5 Key Questions");
    expect(fiveQHtml).toContain("4 family profile(s) mapped");
    expect(fiveQHtml).toContain("5 scheduled actions");
  });
});
