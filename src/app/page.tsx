"use client";

import React, { useState } from "react";
import { AppShell, type NavSectionId } from "@/components/layout/AppShell";
import { OnboardingWizard } from "@/components/onboarding/OnboardingWizard";
import { HomeDashboard } from "@/components/sections/HomeDashboard";
import { DailyPlanView } from "@/components/sections/DailyPlanView";
import { AirQualityView } from "@/components/sections/AirQualityView";
import { IndoorAirView } from "@/components/sections/IndoorAirView";
import { SustainableLivingView } from "@/components/sections/SustainableLivingView";
import { AssistantView } from "@/components/sections/AssistantView";
import { HouseholdView } from "@/components/sections/HouseholdView";
import { SettingsView } from "@/components/sections/SettingsView";
import { useApp } from "@/context/AppContext";

export default function UrbanBreathingAppPage() {
  const { hydrated, setPendingAssistantQuestion } = useApp();
  const [activeSection, setActiveSection] = useState<NavSectionId>("home");
  const [showOnboarding, setShowOnboarding] = useState(false);

  function handleAskAi(question: string) {
    setPendingAssistantQuestion(question);
    setActiveSection("assistant");
  }

  if (!hydrated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f4f8f9] text-sm text-slate-600">
        Loading UrbanBreathing...
      </div>
    );
  }

  return (
    <AppShell
      activeSection={activeSection}
      onNavigate={(section) => {
        setShowOnboarding(false);
        setActiveSection(section);
      }}
    >
      {showOnboarding ? (
        <OnboardingWizard
          onComplete={() => {
            setShowOnboarding(false);
            setActiveSection("home");
          }}
          onCancel={() => setShowOnboarding(false)}
        />
      ) : (
        <>
          {activeSection === "home" && (
            <HomeDashboard
              onNavigate={setActiveSection}
              onStartOnboarding={() => setShowOnboarding(true)}
              onAskAi={handleAskAi}
            />
          )}
          {activeSection === "daily_plan" && <DailyPlanView onAskAi={handleAskAi} />}
          {activeSection === "air_quality" && <AirQualityView />}
          {activeSection === "indoor_air" && <IndoorAirView />}
          {activeSection === "sustainable" && <SustainableLivingView />}
          {activeSection === "assistant" && <AssistantView />}
          {activeSection === "household" && (
            <HouseholdView onRestartOnboarding={() => setShowOnboarding(true)} />
          )}
          {activeSection === "settings" && (
            <SettingsView onRestartOnboarding={() => setShowOnboarding(true)} />
          )}
        </>
      )}
    </AppShell>
  );
}
