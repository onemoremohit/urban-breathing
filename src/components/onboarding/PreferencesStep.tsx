"use client";

import React from "react";
import { Sparkles } from "lucide-react";
import type { BudgetPreference, HouseholdMember, LocationProfile } from "@/types/domain";
import { generateHouseholdSummaryText } from "@/lib/engine/planner";

interface PreferencesStepProps {
  language: "en" | "hi";
  setLanguage: (v: "en" | "hi") => void;
  budget: BudgetPreference;
  setBudget: (v: BudgetPreference) => void;
  wfhFlexibility: "none" | "occasional" | "hybrid" | "full";
  setWfhFlexibility: (v: "none" | "occasional" | "hybrid" | "full") => void;
  willingPublicTransport: boolean;
  setWillingPublicTransport: (v: boolean) => void;
  largeTextMode: boolean;
  setLargeTextMode: (v: boolean) => void;
  members: HouseholdMember[];
  location: LocationProfile;
  cookingFuel: string;
}

/** Step 5 of onboarding: language, budget and comfort preferences with summary. */
export function PreferencesStep({
  language,
  setLanguage,
  budget,
  setBudget,
  wfhFlexibility,
  setWfhFlexibility,
  willingPublicTransport,
  setWillingPublicTransport,
  largeTextMode,
  setLargeTextMode,
  members,
  location,
  cookingFuel,
}: PreferencesStepProps) {
  return (
    <div className="mt-5 space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="pref-language" className="block text-xs font-semibold text-slate-700">
            Preferred Language
          </label>
          <select
            id="pref-language"
            value={language}
            onChange={(e) => setLanguage(e.target.value as "en" | "hi")}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
          >
            <option value="en">English</option>
            <option value="hi">हिंदी (Hindi)</option>
          </select>
        </div>
        <div>
          <label htmlFor="pref-budget" className="block text-xs font-semibold text-slate-700">
            Solution Budget Focus
          </label>
          <select
            id="pref-budget"
            value={budget}
            onChange={(e) => setBudget(e.target.value as BudgetPreference)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
          >
            <option value="free_only">Free solutions only</option>
            <option value="low_cost">Low-cost practical solutions</option>
            <option value="moderate">Moderate budget</option>
            <option value="flexible">Flexible (incl. HEPA equipment)</option>
          </select>
        </div>
        <div>
          <label htmlFor="pref-wfh" className="block text-xs font-semibold text-slate-700">
            Work-From-Home Flexibility
          </label>
          <select
            id="pref-wfh"
            value={wfhFlexibility}
            onChange={(e) =>
              setWfhFlexibility(e.target.value as "none" | "occasional" | "hybrid" | "full")
            }
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
          >
            <option value="none">No WFH option</option>
            <option value="occasional">Occasional on severe smog days</option>
            <option value="hybrid">Hybrid schedule</option>
            <option value="full">Fully remote</option>
          </select>
        </div>
        <fieldset className="flex flex-col justify-end gap-2">
          <legend className="sr-only">Transport and readability preferences</legend>
          <label htmlFor="pref-public-transport" className="flex items-center gap-2 text-sm text-slate-700">
            <input
              id="pref-public-transport"
              type="checkbox"
              checked={willingPublicTransport}
              onChange={(e) => setWillingPublicTransport(e.target.checked)}
              className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
            />
            Open to Metro / Bus / Carpooling
          </label>
          <label htmlFor="pref-large-text" className="flex items-center gap-2 text-sm text-slate-700">
            <input
              id="pref-large-text"
              type="checkbox"
              checked={largeTextMode}
              onChange={(e) => setLargeTextMode(e.target.checked)}
              className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
            />
            Enable larger text for easier reading
          </label>
        </fieldset>
      </div>

      <div className="rounded-xl border border-teal-200 bg-teal-50 p-4 text-sm text-teal-950">
        <h3 className="font-semibold flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-teal-700" aria-hidden="true" />
          Your Household Intelligence Summary
        </h3>
        <p className="mt-1">{generateHouseholdSummaryText(members)}</p>
        <p className="mt-1 text-xs text-teal-800">
          Location: {location.city}, {location.state} • Cooking: {cookingFuel.toUpperCase()}
        </p>
      </div>
    </div>
  );
}
