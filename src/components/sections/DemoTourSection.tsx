"use client";

import React from "react";
import type { NavSectionId } from "@/components/layout/AppShell";

interface DemoTourSectionProps {
  demoMode: boolean;
  onLaunchDemo: (useSimulatedSmog: boolean) => void;
  onStartOnboarding: () => void;
  onNavigate: (section: NavSectionId) => void;
  onAskAi: (question: string) => void;
}

/**
 * Interactive 7-step Competition Demonstration Journey panel shown when toggled
 * from the home dashboard.
 */
export function DemoTourSection({
  demoMode,
  onLaunchDemo,
  onStartOnboarding,
  onNavigate,
  onAskAi,
}: DemoTourSectionProps) {
  const steps = [
    { step: "1. Household Onboarding", desc: "Capture members, commutes, school timings & indoor setup", action: onStartOnboarding, cta: "Open Wizard" },
    { step: "2. Live Observations", desc: "CPCB / OpenAQ ground stations separated from forecasts", action: () => onNavigate("air_quality"), cta: "Air Quality" },
    { step: "3. Vulnerable Members", desc: "Identifies child (8 yrs) & grandmother (68 yrs) automatically", action: () => onNavigate("household"), cta: "Household" },
    { step: "4. Morning–Night Plan", desc: "Coordinated family actions + Clean-Air Windows", action: () => onNavigate("daily_plan"), cta: "Daily Plan" },
    { step: "5. Indoor Protection", desc: "Ventilation advisor + US EPA CADR/ACH purifier sizing", action: () => onNavigate("indoor_air"), cta: "Indoor Air" },
    { step: "6. Sustainable Impact", desc: "WRI India CO₂e calculator separate from personal exposure", action: () => onNavigate("sustainable"), cta: "Sustainable" },
    { step: "7. Explainable Gemini AI", desc: "Ask why actions were chosen grounded in live context", action: () => onAskAi("Why did UrbanBreathing prioritize indoor protection for Grandmother and Aarav today?"), cta: "Ask AI Why" },
  ];

  return (
    <section aria-label="Competition Demonstration Journey" className="rounded-2xl border border-sky-300 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-sky-700">
            Competition Demonstration Journey
          </span>
          <h2 className="text-base font-bold text-slate-900">
            7-Step Walkthrough ({demoMode ? "Winter Smog Fixture Mode" : "Live Environmental Data Mode"})
          </h2>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            aria-pressed={!demoMode}
            onClick={() => onLaunchDemo(false)}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-1 ${
              !demoMode
                ? "bg-teal-600 text-white border-teal-600"
                : "bg-white text-slate-700 border-slate-300"
            }`}
          >
            Use Live CPCB/Open-Meteo Data
          </button>
          <button
            type="button"
            aria-pressed={demoMode}
            onClick={() => onLaunchDemo(true)}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-600 focus-visible:ring-offset-1 ${
              demoMode
                ? "bg-amber-600 text-white border-amber-600"
                : "bg-white text-amber-900 border-amber-300"
            }`}
          >
            Preview Winter Smog Fixture
          </button>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4 text-xs">
        {steps.map((item) => (
          <div key={item.step} className="rounded-xl border border-slate-200 bg-slate-50 p-3 flex flex-col justify-between">
            <div>
              <h3 className="font-bold text-slate-900">{item.step}</h3>
              <p className="mt-1 text-slate-600">{item.desc}</p>
            </div>
            <button
              type="button"
              onClick={item.action}
              className="mt-2.5 self-start text-xs font-semibold text-teal-700 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 rounded"
            >
              {item.cta} →
            </button>
          </div>
        ))}
      </div>
    </section>
  );
}
