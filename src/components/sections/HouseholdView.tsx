"use client";

import React, { useState } from "react";
import { MapPin, Plus, Sparkles, Trash2, Users } from "lucide-react";
import { useApp } from "@/context/AppContext";
import type { AgeGroup, HouseholdMember, HouseholdRole, TransportMode } from "@/types/domain";
import { CURATED_INDIAN_CITIES, createProfileFromPreset, PERSONA_PRESETS } from "@/lib/personas/presets";
import { generateHouseholdSummaryText } from "@/lib/engine/planner";

interface Props {
  onRestartOnboarding: () => void;
}

export function HouseholdView({ onRestartOnboarding }: Props) {
  const { profile, updateProfile, t } = useApp();
  const [newName, setNewName] = useState("");
  const [newAge, setNewAge] = useState<AgeGroup>("child_6_12");
  const [newRole, setNewRole] = useState<HouseholdRole>("child");

  function switchPersona(key: (typeof PERSONA_PRESETS)[number]["key"]) {
    const next = createProfileFromPreset(key, profile.location);
    next.preferences.language = profile.preferences.language;
    updateProfile(next);
  }

  function handleAddMember(e: React.FormEvent) {
    e.preventDefault();
    const label = newName.trim() || "New Family Member";
    const member: HouseholdMember = {
      id: `mem-${Date.now()}`,
      label,
      ageGroup: newAge,
      role: newRole,
      routine:
        newRole === "child"
          ? { schoolTiming: "08:00-14:00", schoolTransport: "school_bus", outdoorPlayTime: "17:00-18:00" }
          : newRole === "senior_citizen"
          ? { morningWalkTime: "06:30", typicalHoursIndoors: 20, prefersNaturalVentilation: true }
          : { commuteMode: "metro", commuteDistanceKm: 10, commuteDeparture: "08:30", commuteReturn: "18:30" },
    };
    updateProfile({
      ...profile,
      personaKey: "custom",
      members: [...profile.members, member],
    });
    setNewName("");
  }

  function removeMember(id: string) {
    if (profile.members.length <= 1) return;
    updateProfile({
      ...profile,
      personaKey: "custom",
      members: profile.members.filter((m) => m.id !== id),
    });
  }

  function changeCity(cityName: string) {
    const found = CURATED_INDIAN_CITIES.find((c) => c.city === cityName);
    if (!found) return;
    updateProfile({ ...profile, location: found });
  }

  function updateCommuteMode(id: string, mode: TransportMode) {
    updateProfile({
      ...profile,
      members: profile.members.map((m) =>
        m.id === id ? { ...m, routine: { ...m.routine, commuteMode: mode } } : m
      ),
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{t.household.title}</h1>
          <p className="text-sm text-slate-600">{t.household.subtitle}</p>
        </div>
        <button
          type="button"
          onClick={onRestartOnboarding}
          className="rounded-xl border border-teal-300 bg-teal-50 px-4 py-2 text-xs font-semibold text-teal-900 hover:bg-teal-100"
        >
          Full Onboarding Wizard
        </button>
      </div>

      {/* Household Intelligence Summary */}
      <div className="rounded-2xl border border-teal-200 bg-teal-50/70 p-4 text-sm text-teal-950">
        <p className="font-bold flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-teal-700" />
          Active Household Profile Summary
        </p>
        <p className="mt-1">{generateHouseholdSummaryText(profile.members)}</p>
      </div>

      {/* Quick City Switcher */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
          <MapPin className="h-4 w-4 text-sky-600" />
          Location Selection
        </h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {CURATED_INDIAN_CITIES.slice(0, 10).map((c) => (
            <button
              key={c.city}
              type="button"
              onClick={() => changeCity(c.city)}
              className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${
                profile.location.city === c.city
                  ? "bg-sky-600 text-white"
                  : "border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
              }`}
            >
              {c.city}
            </button>
          ))}
        </div>
      </section>

      {/* 4 Persona Switcher for Verification & Comparison */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-base font-bold text-slate-900">{t.household.personaSwitcher}</h2>
        <p className="mt-1 text-xs text-slate-600">
          Switch profiles instantly to verify how UrbanBreathing adapts daily actions, indoor priorities, and
          sustainable alternatives.
        </p>

        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {PERSONA_PRESETS.map((p) => {
            const active = profile.personaKey === p.key;
            return (
              <button
                key={p.key}
                type="button"
                onClick={() => switchPersona(p.key)}
                className={`rounded-xl border p-3.5 text-left transition ${
                  active
                    ? "border-teal-600 bg-teal-50 text-teal-950"
                    : "border-slate-200 bg-slate-50 hover:bg-slate-100"
                }`}
              >
                <p className="text-sm font-bold">{p.title}</p>
                <p className="mt-1 text-xs text-slate-600">{p.subtitle}</p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Members List & Add Member */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
        <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
          <Users className="h-4 w-4 text-teal-700" />
          {t.household.membersTitle}
        </h2>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {profile.members.map((m) => (
            <div key={m.id} className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-bold text-slate-900">{m.label}</p>
                  <p className="text-slate-600">
                    {m.role.replace("_", " ")} • {m.ageGroup.replace(/_/g, " ")}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => removeMember(m.id)}
                  disabled={profile.members.length <= 1}
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-700 disabled:opacity-30"
                  aria-label={`Remove ${m.label}`}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              <div className="mt-2 space-y-1 text-slate-700">
                {m.routine.schoolTiming && <p>School: {m.routine.schoolTiming}</p>}
                {m.routine.outdoorPlayTime && <p>Outdoor Play: {m.routine.outdoorPlayTime}</p>}
                {m.routine.morningWalkTime && <p>Morning Walk: {m.routine.morningWalkTime}</p>}
                {m.role === "working_professional" && (
                  <div className="flex items-center gap-2 pt-1">
                    <span>Commute:</span>
                    <select
                      value={m.routine.commuteMode ?? "car_solo"}
                      onChange={(e) => updateCommuteMode(m.id, e.target.value as TransportMode)}
                      className="rounded border border-slate-300 bg-white px-2 py-0.5 text-xs"
                    >
                      <option value="car_solo">Solo Car</option>
                      <option value="metro">Metro</option>
                      <option value="bus">Bus</option>
                      <option value="carpool">Carpool</option>
                      <option value="two_wheeler">Two-wheeler</option>
                      <option value="work_from_home">WFH</option>
                    </select>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        <form
          onSubmit={handleAddMember}
          className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5 sm:grid-cols-4 sm:items-end"
        >
          <div>
            <label className="block text-xs font-semibold text-slate-700">Member Label</label>
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="e.g., Grandfather"
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">Age Group</label>
            <select
              value={newAge}
              onChange={(e) => setNewAge(e.target.value as AgeGroup)}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm"
            >
              <option value="child_0_5">Child: 0–5 yrs</option>
              <option value="child_6_12">Child: 6–12 yrs</option>
              <option value="teen_13_17">Teen: 13–17 yrs</option>
              <option value="adult_18_59">Adult: 18–59 yrs</option>
              <option value="senior_60_plus">Senior: 60+ yrs</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">Role</label>
            <select
              value={newRole}
              onChange={(e) => setNewRole(e.target.value as HouseholdRole)}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm"
            >
              <option value="child">Child / Student</option>
              <option value="working_professional">Working Professional</option>
              <option value="parent">Parent</option>
              <option value="senior_citizen">Senior Citizen</option>
              <option value="other">Other</option>
            </select>
          </div>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-teal-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-700"
          >
            <Plus className="h-4 w-4" />
            {t.household.addMember}
          </button>
        </form>
      </section>
    </div>
  );
}
