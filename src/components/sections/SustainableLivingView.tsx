"use client";

import React, { useState } from "react";
import {
  Award,
  Calculator,
  CheckCircle2,
  Copy,
  Info,
  Leaf,
  Share2,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import { deriveSeverityTier } from "@/lib/engine/aqi";
import {
  calculateTransportImpact,
  getPersonalizedSustainableAlternatives,
  INDIA_EMISSION_FACTORS,
} from "@/lib/engine/sustainability";

export function SustainableLivingView() {
  const { profile, airQuality, tracker, toggleAdoptSustainable, updateTrackerStats, t } = useApp();

  const severity = airQuality
    ? deriveSeverityTier({
        aqi: airQuality.observation.aqi,
        aqiStandard: airQuality.observation.aqiStandard,
        pm25: airQuality.pollutants.pm25.value,
        pm10: airQuality.pollutants.pm10.value,
      })
    : "unknown";

  const alternatives = getPersonalizedSustainableAlternatives(profile, severity);

  // Interactive Impact Calculator state
  const [tripsPerWeek, setTripsPerWeek] = useState<number>(tracker.loggedCarTripsReplaced || 2);
  const [oneWayKm, setOneWayKm] = useState<number>(12);
  const [mode, setMode] = useState<"metro" | "bus" | "carpool" | "wfh">("metro");
  const [copiedCard, setCopiedCard] = useState(false);

  const impact = calculateTransportImpact({
    carTripsReplacedPerWeek: tripsPerWeek,
    oneWayDistanceKm: oneWayKm,
    replacementMode: mode,
  });

  const communityCardText = `Clean-Air Neighbourhood Action (${profile.location.city}): Today our community can help reduce local winter smoke by avoiding leaf/waste burning, batching errands or sharing rides, keeping engines off at school gates, and checking on children & elderly neighbours during high-pollution hours. (Individual actions reduce local emissions; regional AQI improves through shared community & city action.) — Shared via UrbanBreathing`;

  async function copyCommunityCard() {
    try {
      await navigator.clipboard.writeText(communityCardText);
      setCopiedCard(true);
      setTimeout(() => setCopiedCard(false), 2500);
    } catch {
      setCopiedCard(true);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">{t.sustainable.title}</h1>
        <p className="text-sm text-slate-600">{t.sustainable.subtitle}</p>
      </div>

      {/* Household Impact Dashboard */}
      <section className="rounded-2xl border border-emerald-200 bg-white p-5 shadow-sm">
        <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
          <Award className="h-4 w-4 text-emerald-700" />
          {t.sustainable.householdTracker}
        </h2>
        <p className="mt-1 text-xs text-slate-600">
          Clearly separates your tracked actions from modelled CO₂e estimates.
        </p>

        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
            <span className="text-xs text-slate-600">Daily Actions Completed</span>
            <p className="mt-1 text-xl font-bold text-slate-900">{tracker.completedIds.length}</p>
            <span className="text-[11px] text-emerald-700">Verified user log</span>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
            <span className="text-xs text-slate-600">Sustainable Habits Adopted</span>
            <p className="mt-1 text-xl font-bold text-slate-900">
              {tracker.adoptedSustainableIds.length}
            </p>
            <span className="text-[11px] text-emerald-700">Verified user log</span>
          </div>
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5">
            <span className="text-xs text-emerald-900">Est. Annual CO₂e Avoided</span>
            <p className="mt-1 text-xl font-bold text-emerald-950">{impact.annualCo2AvoidedKg} kg</p>
            <span className="text-[11px] text-emerald-800">Estimated (WRI India)</span>
          </div>
          <div className="rounded-xl border border-sky-200 bg-sky-50 p-3.5">
            <span className="text-xs text-sky-900">Est. Annual Fuel Saved</span>
            <p className="mt-1 text-xl font-bold text-sky-950">
              ₹{impact.annualEstimatedSavingsInr.toLocaleString("en-IN")}
            </p>
            <span className="text-[11px] text-sky-800">
              ~{impact.annualFuelLitresSaved} L (est.)
            </span>
          </div>
        </div>
      </section>

      {/* Interactive Impact Calculator */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
          <Calculator className="h-4 w-4 text-teal-700" />
          {t.sustainable.impactCalculator}
        </h2>
        <p className="mt-1 text-xs text-slate-600">
          Estimate transport emissions avoided from replacing solo car trips using documented India-specific
          emission factors.
        </p>

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Solo Car Trips Replaced / Week
            </label>
            <input
              type="number"
              min={0}
              max={30}
              value={tripsPerWeek}
              onChange={(e) => {
                const v = Number(e.target.value);
                setTripsPerWeek(v);
                updateTrackerStats({ loggedCarTripsReplaced: v });
              }}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Distance per Trip (km)
            </label>
            <input
              type="number"
              min={1}
              max={150}
              value={oneWayKm}
              onChange={(e) => setOneWayKm(Number(e.target.value))}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">Replacement Mode</label>
            <select
              value={mode}
              onChange={(e) => setMode(e.target.value as "metro" | "bus" | "carpool" | "wfh")}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              <option value="metro">Urban Metro Rail</option>
              <option value="bus">Intracity Bus</option>
              <option value="carpool">2-Person Carpool</option>
              <option value="wfh">Work From Home (No Trip)</option>
            </select>
          </div>
        </div>

        <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs space-y-2">
          <div className="flex flex-wrap gap-6 text-sm">
            <span>
              <strong>Weekly Shifted Distance:</strong> {impact.weeklyDistanceKm} km
            </span>
            <span>
              <strong>Monthly CO₂e Avoided:</strong> {impact.monthlyCo2AvoidedKg} kg
            </span>
            <span>
              <strong>Annual CO₂e Avoided:</strong> {impact.annualCo2AvoidedKg} kg
            </span>
          </div>
          <div className="pt-2 border-t border-slate-200 space-y-1 text-slate-600">
            <p className="font-semibold text-slate-800">Documented Assumptions & Formulas:</p>
            {impact.assumptions.map((a) => (
              <p key={a}>• {a}</p>
            ))}
            <p className="pt-1 text-slate-500">• {INDIA_EMISSION_FACTORS.lpgVsBiomassNote}</p>
          </div>
          <div className="mt-2 flex items-start gap-2 rounded-lg border border-sky-200 bg-sky-50 p-2.5 text-sky-950">
            <Info className="h-4 w-4 shrink-0 text-sky-700 mt-0.5" />
            <p>{impact.exposureCaveat}</p>
          </div>
        </div>
      </section>

      {/* Personalized Sustainable Alternatives Guide */}
      <section className="space-y-3">
        <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
          <Leaf className="h-5 w-5 text-emerald-700" />
          Personalized Implementation Guides
        </h2>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {alternatives.map((alt) => {
            const adopted = tracker.adoptedSustainableIds.includes(alt.id);
            return (
              <article
                key={alt.id}
                className={`rounded-2xl border p-5 shadow-sm transition ${
                  adopted ? "border-emerald-300 bg-emerald-50/40" : "border-slate-200 bg-white"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold uppercase text-slate-700">
                    {alt.domain}
                  </span>
                  <button
                    type="button"
                    onClick={() => toggleAdoptSustainable(alt.id)}
                    className={`inline-flex items-center gap-1 rounded-lg px-3 py-1 text-xs font-semibold ${
                      adopted
                        ? "bg-emerald-600 text-white"
                        : "border border-teal-300 bg-teal-50 text-teal-900 hover:bg-teal-100"
                    }`}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {adopted ? "Adopted" : "Adopt Habit"}
                  </button>
                </div>

                <h3 className="mt-2.5 text-base font-bold text-slate-900">{alt.title}</h3>
                <div className="mt-2 space-y-1.5 text-xs text-slate-700">
                  <p>
                    <strong>Current behavior:</strong> {alt.currentBehavior}
                  </p>
                  <p>
                    <strong>Suggested alternative:</strong> {alt.suggestedAlternative}
                  </p>
                  <p>
                    <strong>Why it suits your household:</strong> {alt.whySuitable}
                  </p>
                  <div>
                    <strong>Steps to implement:</strong>
                    <ul className="mt-1 list-disc pl-4 space-y-0.5">
                      {alt.implementationSteps.map((s) => (
                        <li key={s}>{s}</li>
                      ))}
                    </ul>
                  </div>
                  <p>
                    <strong>Approximate cost:</strong> {alt.approximateCost}
                  </p>
                  <p>
                    <strong>Practical difficulties:</strong> {alt.practicalDifficulties.join("; ")}
                  </p>
                  <p className="text-emerald-800">
                    <strong>Environmental benefit:</strong> {alt.environmentalBenefit}
                  </p>
                  <p className="text-slate-500">
                    <strong>Limitations:</strong> {alt.limitations}
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Feature 7: Community Action Mode */}
      <section className="rounded-2xl border border-teal-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
            <Share2 className="h-4 w-4 text-teal-700" />
            {t.sustainable.communityMode}
          </h2>
          <button
            type="button"
            onClick={() => void copyCommunityCard()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-teal-700"
          >
            <Copy className="h-3.5 w-3.5" />
            {copiedCard ? "Copied Awareness Card!" : "Copy Shareable Card"}
          </button>
        </div>

        <div className="mt-3 rounded-xl border border-teal-200 bg-gradient-to-br from-teal-50 to-sky-50 p-4 text-sm text-slate-800">
          <p className="text-xs font-bold uppercase tracking-wider text-teal-800">
            Community Action • {profile.location.city}
          </p>
          <p className="mt-1.5 leading-relaxed">{communityCardText}</p>
        </div>
      </section>
    </div>
  );
}
