"use client";

import React, { useState } from "react";
import { AlertCircle, Calculator, CheckCircle2, Home, ShieldAlert, Wind } from "lucide-react";
import { useApp } from "@/context/AppContext";
import {
  buildIndoorRoomGuide,
  calculatePurifierSizing,
  evaluateVentilationAdvice,
} from "@/lib/engine/indoor";

export function IndoorAirView() {
  const { profile, airQuality, t } = useApp();

  const [lengthFt, setLengthFt] = useState<number>(profile.indoor.roomLengthFt ?? 14);
  const [widthFt, setWidthFt] = useState<number>(profile.indoor.roomWidthFt ?? 12);
  const [heightFt, setHeightFt] = useState<number>(profile.indoor.ceilingHeightFt ?? 9.5);
  const [targetAch, setTargetAch] = useState<number>(4.8);
  const [existingCadr, setExistingCadr] = useState<string>(
    profile.indoor.purifierCadrCfm ? String(profile.indoor.purifierCadrCfm) : ""
  );
  const [budgetFilter, setBudgetFilter] = useState<"all" | "free" | "low_cost" | "advanced">("all");

  const sizing = calculatePurifierSizing({
    lengthFt,
    widthFt,
    ceilingHeightFt: heightFt,
    targetAch,
    existingCadrCfm: existingCadr ? Number(existingCadr) : null,
  });

  const ventilation = airQuality ? evaluateVentilationAdvice(profile, airQuality) : null;
  const roomGuide = buildIndoorRoomGuide(profile);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">{t.indoor.title}</h1>
        <p className="text-sm text-slate-600">{t.indoor.subtitle}</p>
      </div>

      {/* Ventilation Advisor */}
      <section className="rounded-2xl border border-teal-200 bg-white p-5 shadow-sm">
        <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
          <Wind className="h-4 w-4 text-teal-700" />
          {t.indoor.ventilationAdvisor}
        </h2>
        {ventilation ? (
          <div className="mt-3 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`rounded-full px-3 py-1 text-xs font-bold ${
                  ventilation.status === "keep_closed"
                    ? "bg-amber-100 text-amber-900"
                    : ventilation.status === "cautious_open"
                    ? "bg-emerald-100 text-emerald-900"
                    : "bg-sky-100 text-sky-900"
                }`}
              >
                {ventilation.headline}
              </span>
              {ventilation.suggestedWindowLabel && (
                <span className="text-xs font-medium text-slate-600">
                  Comparatively cleaner forecast slot: <strong>{ventilation.suggestedWindowLabel}</strong>
                </span>
              )}
            </div>
            <p className="text-sm text-slate-700">{ventilation.explanation}</p>
          </div>
        ) : (
          <p className="mt-2 text-sm text-slate-600">Waiting for environmental data...</p>
        )}
      </section>

      {/* Air Purifier Sizing & CADR Assistant */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
          <Calculator className="h-4 w-4 text-sky-700" />
          {t.indoor.purifierSizing}
        </h2>
        <p className="mt-1 text-xs text-slate-600">
          Transparent US EPA / AHAM planning estimate. Prioritizes mechanical True HEPA filtration — never
          ozone-generating cleaners.
        </p>

        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
          <div>
            <label className="block text-xs font-semibold text-slate-700">Length (ft)</label>
            <input
              type="number"
              min={4}
              max={100}
              value={lengthFt}
              onChange={(e) => setLengthFt(Number(e.target.value))}
              className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">Width (ft)</label>
            <input
              type="number"
              min={4}
              max={100}
              value={widthFt}
              onChange={(e) => setWidthFt(Number(e.target.value))}
              className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">Ceiling Height (ft)</label>
            <input
              type="number"
              min={7}
              max={20}
              step={0.5}
              value={heightFt}
              onChange={(e) => setHeightFt(Number(e.target.value))}
              className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">Target ACH</label>
            <select
              value={targetAch}
              onChange={(e) => setTargetAch(Number(e.target.value))}
              className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm"
            >
              <option value={4}>4.0 ACH (General)</option>
              <option value={4.8}>4.8 ACH (EPA/AHAM Standard)</option>
              <option value={5}>5.0 ACH (Severe Smog)</option>
              <option value={6}>6.0 ACH (High-Risk Event)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">Your Purifier CADR (CFM)</label>
            <input
              type="number"
              placeholder="Optional"
              value={existingCadr}
              onChange={(e) => setExistingCadr(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm"
            />
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-sky-200 bg-sky-50 p-3.5">
            <span className="text-xs font-medium text-sky-900">Room Volume</span>
            <p className="mt-1 text-lg font-bold text-slate-900">{sizing.roomVolumeCuFt} cu. ft.</p>
            <span className="text-[11px] text-slate-600">{sizing.roomAreaSqFt} sq. ft. floor area</span>
          </div>
          <div className="rounded-xl border border-teal-200 bg-teal-50 p-3.5">
            <span className="text-xs font-medium text-teal-900">Required Smoke CADR</span>
            <p className="mt-1 text-lg font-bold text-teal-950">{sizing.requiredCadrCfm} CFM</p>
            <span className="text-[11px] text-slate-600">≈ {sizing.requiredCadrM3h} m³/h</span>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
            <span className="text-xs font-medium text-slate-700">AHAM 2/3 Rule (8 ft ref)</span>
            <p className="mt-1 text-lg font-bold text-slate-900">{sizing.ahamTwoThirdsMinCadrCfm} CFM</p>
            <span className="text-[11px] text-slate-500">Quick floor-area benchmark</span>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
            <span className="text-xs font-medium text-slate-700">Existing Purifier Check</span>
            {sizing.achWithExistingPurifier !== null ? (
              <>
                <p className="mt-1 text-lg font-bold text-slate-900">
                  {sizing.achWithExistingPurifier} ACH
                </p>
                <span
                  className={`text-[11px] font-semibold ${
                    sizing.existingPurifierAdequate ? "text-emerald-700" : "text-amber-700"
                  }`}
                >
                  {sizing.existingPurifierAdequate ? "Meets target ACH" : "Undersized for high speed"}
                </span>
              </>
            ) : (
              <p className="mt-1 text-xs text-slate-500">Enter your CADR above to verify.</p>
            )}
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 text-xs text-slate-600">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-1">
            <p className="font-semibold text-slate-800">Transparent Formula & Planning Assumptions</p>
            {sizing.assumptions.map((a) => (
              <p key={a}>• {a}</p>
            ))}
          </div>
          <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-3.5 space-y-1">
            <p className="font-semibold text-amber-950 flex items-center gap-1.5">
              <ShieldAlert className="h-4 w-4 text-amber-700" />
              HEPA Guidance & Ozone Warning
            </p>
            {sizing.guidance.map((g) => (
              <p key={g}>• {g}</p>
            ))}
          </div>
        </div>
      </section>

      {/* Room-by-Room Guide + Budget Filter */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
            <Home className="h-5 w-5 text-teal-700" />
            {t.indoor.roomGuide}
          </h2>
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: "all", label: "All Levels" },
                { id: "free", label: "Free" },
                { id: "low_cost", label: "Low-Cost" },
                { id: "advanced", label: "Advanced" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setBudgetFilter(opt.id)}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                  budgetFilter === opt.id
                    ? "bg-teal-600 text-white"
                    : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {roomGuide.map((room) => {
            const filtered =
              budgetFilter === "all"
                ? room.actions
                : room.actions.filter((a) => a.tier === budgetFilter);
            return (
              <div key={room.room} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <h3 className="text-base font-bold text-slate-900">{room.title}</h3>
                {room.priorityBadge && (
                  <span className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-900">
                    <AlertCircle className="h-3 w-3" />
                    {room.priorityBadge}
                  </span>
                )}
                <div className="mt-3 space-y-3">
                  {filtered.map((act) => (
                    <div key={act.title} className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-slate-900 flex items-center gap-1.5">
                          <CheckCircle2 className="h-3.5 w-3.5 text-teal-600 shrink-0" />
                          {act.title}
                        </span>
                        <span className="rounded-md bg-white px-2 py-0.5 text-[10px] font-semibold uppercase text-slate-600 border border-slate-200">
                          {act.tier.replace("_", " ")}
                        </span>
                      </div>
                      <p className="mt-1.5 text-slate-700">{act.detail}</p>
                      <p className="mt-1.5 text-emerald-800">
                        <strong>Benefit:</strong> {act.benefit}
                      </p>
                      <p className="mt-1 text-slate-500">
                        <strong>Limitation:</strong> {act.limitation}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
