"use client";

import React, { useState } from "react";
import {
  Check,
  Compass,
  Home,
  MapPin,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Users,
} from "lucide-react";
import type {
  AgeGroup,
  BudgetPreference,
  CookingFuel,
  HouseholdMember,
  HouseholdProfile,
  HouseholdRole,
  LocationProfile,
  TransportMode,
  VentilationQuality,
} from "@/types/domain";
import { CURATED_INDIAN_CITIES } from "@/lib/personas/presets";
import { generateHouseholdSummaryText } from "@/lib/engine/planner";
import { useApp } from "@/context/AppContext";

interface Props {
  onComplete: () => void;
  onCancel?: () => void;
}

export function OnboardingWizard({ onComplete, onCancel }: Props) {
  const { profile, updateProfile } = useApp();
  const [step, setStep] = useState(1);

  // Step 1: Location
  const [location, setLocation] = useState<LocationProfile>(profile.location);
  const [cityQuery, setCityQuery] = useState("");
  const [cityResults, setCityResults] = useState<LocationProfile[]>(CURATED_INDIAN_CITIES.slice(0, 8));
  const [searchingCity, setSearchingCity] = useState(false);
  const [geoMessage, setGeoMessage] = useState<string | null>(null);

  // Step 2 & 3: Members & Routines
  const [members, setMembers] = useState<HouseholdMember[]>(
    profile.members.length > 0
      ? profile.members
      : [
          {
            id: `m-${Date.now()}`,
            label: "Primary Adult",
            ageGroup: "adult_18_59",
            role: "working_professional",
            routine: {
              workingHours: "09:30-18:30",
              commuteDeparture: "08:30",
              commuteReturn: "18:30",
              commuteMode: "car_solo",
              commuteDistanceKm: 12,
              wfhFlexibility: "hybrid",
            },
          },
        ]
  );

  // Step 4: Indoor Environment
  const [cookingFuel, setCookingFuel] = useState<CookingFuel>(profile.indoor.cookingFuel);
  const [hasKitchenExhaust, setHasKitchenExhaust] = useState(profile.indoor.hasKitchenExhaust);
  const [exhaustVentsOutside, setExhaustVentsOutside] = useState(profile.indoor.exhaustVentsOutside);
  const [ventilation, setVentilation] = useState<VentilationQuality>(profile.indoor.ventilation);
  const [hasAirPurifier, setHasAirPurifier] = useState(profile.indoor.hasAirPurifier);
  const [roomLengthFt, setRoomLengthFt] = useState<number>(profile.indoor.roomLengthFt ?? 14);
  const [roomWidthFt, setRoomWidthFt] = useState<number>(profile.indoor.roomWidthFt ?? 12);
  const [purifierCadrCfm, setPurifierCadrCfm] = useState<string>(
    profile.indoor.purifierCadrCfm ? String(profile.indoor.purifierCadrCfm) : ""
  );

  // Step 5: Preferences
  const [language, setLanguage] = useState<"en" | "hi">(profile.preferences.language);
  const [budget, setBudget] = useState<BudgetPreference>(profile.preferences.budget);
  const [willingPublicTransport, setWillingPublicTransport] = useState(
    profile.preferences.willingPublicTransport
  );
  const [wfhFlexibility, setWfhFlexibility] = useState(profile.preferences.wfhFlexibility);
  const [largeTextMode, setLargeTextMode] = useState(profile.preferences.largeTextMode);

  async function searchCities(q: string) {
    setCityQuery(q);
    if (!q.trim()) {
      setCityResults(CURATED_INDIAN_CITIES.slice(0, 8));
      return;
    }
    setSearchingCity(true);
    try {
      const res = await fetch(`/api/geocode?q=${encodeURIComponent(q)}`);
      if (res.ok) {
        const data = (await res.json()) as { results: LocationProfile[] };
        setCityResults(data.results);
      }
    } finally {
      setSearchingCity(false);
    }
  }

  function handleGeolocate() {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setGeoMessage("Browser geolocation is not available; please choose a city below.");
      return;
    }
    setGeoMessage("Detecting current coordinates...");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocation({
          city: "Current Location",
          state: "India",
          country: "India",
          latitude: Math.round(pos.coords.latitude * 10000) / 10000,
          longitude: Math.round(pos.coords.longitude * 10000) / 10000,
          timezone: "Asia/Kolkata",
        });
        setGeoMessage(
          `Using coordinates ${pos.coords.latitude.toFixed(3)}, ${pos.coords.longitude.toFixed(3)}.`
        );
      },
      () => {
        setGeoMessage("Location access denied; please select your Indian city from the list.");
      }
    );
  }

  function addMember() {
    setMembers((prev) => [
      ...prev,
      {
        id: `m-${Date.now()}-${prev.length}`,
        label: `Family Member ${prev.length + 1}`,
        ageGroup: "child_6_12",
        role: "child",
        routine: {
          schoolTiming: "07:45-14:00",
          schoolTransport: "school_bus",
          outdoorPlayTime: "17:00-18:15",
          sportsActivities: true,
        },
      },
    ]);
  }

  function updateMember(id: string, patch: Partial<HouseholdMember>) {
    setMembers((prev) => prev.map((m) => (m.id === id ? { ...m, ...patch } : m)));
  }

  function removeMember(id: string) {
    if (members.length <= 1) return;
    setMembers((prev) => prev.filter((m) => m.id !== id));
  }

  function finishOnboarding() {
    const nextProfile: HouseholdProfile = {
      ...profile,
      onboardingCompleted: true,
      personaKey: "custom",
      location,
      members,
      indoor: {
        ...profile.indoor,
        cookingFuel,
        hasKitchenExhaust,
        exhaustVentsOutside,
        ventilation,
        hasAirPurifier,
        purifierType: hasAirPurifier ? "hepa" : "none",
        roomLengthFt,
        roomWidthFt,
        ceilingHeightFt: 9.5,
        purifierCadrCfm: purifierCadrCfm ? Number(purifierCadrCfm) : undefined,
      },
      preferences: {
        ...profile.preferences,
        language,
        budget,
        preferFreeOrLowCost: budget === "free_only" || budget === "low_cost",
        willingPublicTransport,
        wfhFlexibility,
        largeTextMode,
      },
      updatedAt: new Date().toISOString(),
    };
    updateProfile(nextProfile);
    onComplete();
  }

  const totalSteps = 5;

  return (
    <div className="mx-auto max-w-3xl rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-teal-700">
            Step {step} of {totalSteps}
          </span>
          <h2 className="text-xl font-bold text-slate-900">
            {step === 1 && "Where does your household live?"}
            {step === 2 && "Who lives in your household?"}
            {step === 3 && "Tell us each member's daily routine"}
            {step === 4 && "Indoor home & cooking environment (Optional)"}
            {step === 5 && "Language, budget & comfort preferences"}
          </h2>
        </div>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="text-xs font-medium text-slate-500 hover:text-slate-800"
          >
            Cancel
          </button>
        )}
      </div>

      {/* Progress bar */}
      <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-slate-100">
        <div
          className="h-full rounded-full bg-teal-600 transition-all"
          style={{ width: `${(step / totalSteps) * 100}%` }}
        />
      </div>

      {/* STEP 1: LOCATION */}
      {step === 1 && (
        <div className="mt-5 space-y-4">
          <div className="flex flex-wrap gap-2">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={cityQuery}
                onChange={(e) => void searchCities(e.target.value)}
                placeholder="Search Indian city or town (e.g., Delhi, Pune, Patna, Jaipur)"
                className="w-full rounded-xl border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-teal-600 focus:outline-none"
                aria-label="Search city"
              />
            </div>
            <button
              type="button"
              onClick={handleGeolocate}
              className="inline-flex items-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50 px-3.5 py-2 text-xs font-semibold text-sky-800 hover:bg-sky-100"
            >
              <Compass className="h-4 w-4" />
              Use Current Location
            </button>
          </div>

          {geoMessage && <p className="text-xs text-teal-800">{geoMessage}</p>}
          {searchingCity && <p className="text-xs text-slate-500">Searching Open-Meteo Geocoding...</p>}

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {cityResults.map((c) => {
              const selected =
                c.city === location.city && Math.abs(c.latitude - location.latitude) < 0.05;
              return (
                <button
                  key={`${c.city}-${c.latitude}`}
                  type="button"
                  onClick={() => setLocation(c)}
                  className={`flex items-center justify-between rounded-xl border p-3 text-left text-sm transition ${
                    selected
                      ? "border-teal-600 bg-teal-50 text-teal-950"
                      : "border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  <div>
                    <p className="font-semibold">{c.city}</p>
                    <p className="text-xs text-slate-500">
                      {c.state} ({c.latitude.toFixed(2)}, {c.longitude.toFixed(2)})
                    </p>
                  </div>
                  {selected && <Check className="h-4 w-4 text-teal-700" />}
                </button>
              );
            })}
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700 flex items-center gap-2">
            <MapPin className="h-4 w-4 text-teal-700 shrink-0" />
            <span>
              Selected: <strong>{location.city}</strong>, {location.state} ({location.latitude.toFixed(3)},{" "}
              {location.longitude.toFixed(3)})
            </span>
          </div>
        </div>
      )}

      {/* STEP 2: HOUSEHOLD MEMBERS */}
      {step === 2 && (
        <div className="mt-5 space-y-4">
          <p className="text-sm text-slate-600">
            No exact birth dates or sensitive medical records needed. Add everyone whose daily routine we
            should protect.
          </p>

          <div className="space-y-3">
            {members.map((m, idx) => (
              <div
                key={m.id}
                className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 sm:grid-cols-12 sm:items-end"
              >
                <div className="sm:col-span-4">
                  <label className="block text-xs font-semibold text-slate-700">
                    Label / Name (#{idx + 1})
                  </label>
                  <input
                    type="text"
                    value={m.label}
                    onChange={(e) => updateMember(m.id, { label: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm"
                  />
                </div>
                <div className="sm:col-span-4">
                  <label className="block text-xs font-semibold text-slate-700">Age Group</label>
                  <select
                    value={m.ageGroup}
                    onChange={(e) => updateMember(m.id, { ageGroup: e.target.value as AgeGroup })}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm"
                  >
                    <option value="child_0_5">Child: 0–5 years</option>
                    <option value="child_6_12">Child: 6–12 years</option>
                    <option value="teen_13_17">Teenager: 13–17 years</option>
                    <option value="adult_18_59">Adult: 18–59 years</option>
                    <option value="senior_60_plus">Senior citizen: 60+ years</option>
                  </select>
                </div>
                <div className="sm:col-span-3">
                  <label className="block text-xs font-semibold text-slate-700">Household Role</label>
                  <select
                    value={m.role}
                    onChange={(e) => updateMember(m.id, { role: e.target.value as HouseholdRole })}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm"
                  >
                    <option value="working_professional">Working Professional</option>
                    <option value="parent">Parent</option>
                    <option value="child">Child / Student</option>
                    <option value="senior_citizen">Senior Citizen</option>
                    <option value="other">Other</option>
                  </select>
                </div>
                <div className="sm:col-span-1 flex justify-end">
                  <button
                    type="button"
                    onClick={() => removeMember(m.id)}
                    disabled={members.length <= 1}
                    aria-label="Remove member"
                    className="rounded-lg p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-700 disabled:opacity-30"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={addMember}
            className="inline-flex items-center gap-1.5 rounded-xl border border-teal-300 bg-teal-50 px-3.5 py-2 text-xs font-semibold text-teal-900 hover:bg-teal-100"
          >
            <Plus className="h-4 w-4" />
            Add Household Member
          </button>
        </div>
      )}

      {/* STEP 3: DYNAMIC DAILY ROUTINES */}
      {step === 3 && (
        <div className="mt-5 space-y-4">
          <p className="text-sm text-slate-600">
            Questions adapt automatically to each household member&apos;s role.
          </p>

          {members.map((m) => {
            const isChild =
              m.ageGroup.startsWith("child") || m.ageGroup === "teen_13_17" || m.role === "child";
            const isSenior = m.ageGroup === "senior_60_plus" || m.role === "senior_citizen";
            const isWorker = m.role === "working_professional" || m.role === "parent";

            return (
              <div key={m.id} className="rounded-xl border border-slate-200 p-4 space-y-3">
                <div className="flex items-center gap-2 font-semibold text-slate-900">
                  <Users className="h-4 w-4 text-teal-700" />
                  <span>{m.label}</span>
                </div>

                {isChild && (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-700">School Timings</label>
                      <input
                        type="text"
                        value={m.routine.schoolTiming ?? "07:45-14:00"}
                        onChange={(e) =>
                          updateMember(m.id, { routine: { ...m.routine, schoolTiming: e.target.value } })
                        }
                        className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700">School Transport</label>
                      <select
                        value={m.routine.schoolTransport ?? "school_bus"}
                        onChange={(e) =>
                          updateMember(m.id, {
                            routine: { ...m.routine, schoolTransport: e.target.value as TransportMode },
                          })
                        }
                        className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm"
                      >
                        <option value="school_bus">School Bus</option>
                        <option value="carpool">Shared Carpool</option>
                        <option value="car_solo">Family Car</option>
                        <option value="two_wheeler">Two-wheeler</option>
                        <option value="walk_cycle">Walk / Cycle</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700">Outdoor Play Window</label>
                      <input
                        type="text"
                        value={m.routine.outdoorPlayTime ?? "17:00-18:15"}
                        onChange={(e) =>
                          updateMember(m.id, {
                            routine: { ...m.routine, outdoorPlayTime: e.target.value },
                          })
                        }
                        className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm"
                      />
                    </div>
                  </div>
                )}

                {isSenior && (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-700">Morning Walk Time</label>
                      <input
                        type="text"
                        value={m.routine.morningWalkTime ?? "06:30"}
                        onChange={(e) =>
                          updateMember(m.id, {
                            routine: { ...m.routine, morningWalkTime: e.target.value },
                          })
                        }
                        className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700">
                        Typical Hours Indoors / Day
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={24}
                        value={m.routine.typicalHoursIndoors ?? 20}
                        onChange={(e) =>
                          updateMember(m.id, {
                            routine: { ...m.routine, typicalHoursIndoors: Number(e.target.value) },
                          })
                        }
                        className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm"
                      />
                    </div>
                    <div className="flex items-center pt-5">
                      <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
                        <input
                          type="checkbox"
                          checked={m.routine.prefersNaturalVentilation ?? true}
                          onChange={(e) =>
                            updateMember(m.id, {
                              routine: { ...m.routine, prefersNaturalVentilation: e.target.checked },
                            })
                          }
                        />
                        Prefers natural window ventilation
                      </label>
                    </div>
                  </div>
                )}

                {isWorker && !isChild && !isSenior && (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-700">Commute Mode</label>
                      <select
                        value={m.routine.commuteMode ?? "car_solo"}
                        onChange={(e) =>
                          updateMember(m.id, {
                            routine: { ...m.routine, commuteMode: e.target.value as TransportMode },
                          })
                        }
                        className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm"
                      >
                        <option value="car_solo">Solo Car</option>
                        <option value="two_wheeler">Two-wheeler</option>
                        <option value="metro">Metro</option>
                        <option value="bus">City Bus</option>
                        <option value="carpool">Carpool</option>
                        <option value="work_from_home">Remote / WFH</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700">
                        One-Way Distance (km)
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={120}
                        value={m.routine.commuteDistanceKm ?? 12}
                        onChange={(e) =>
                          updateMember(m.id, {
                            routine: { ...m.routine, commuteDistanceKm: Number(e.target.value) },
                          })
                        }
                        className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700">
                        Morning Departure
                      </label>
                      <input
                        type="text"
                        value={m.routine.commuteDeparture ?? "08:30"}
                        onChange={(e) =>
                          updateMember(m.id, {
                            routine: { ...m.routine, commuteDeparture: e.target.value },
                          })
                        }
                        className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm"
                      />
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* STEP 4: INDOOR ENVIRONMENT */}
      {step === 4 && (
        <div className="mt-5 space-y-4">
          <p className="text-sm text-slate-600">
            Optional — leave anything blank if you aren&apos;t sure. We use this to tailor indoor & budget tips.
          </p>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700">Primary Cooking Fuel</label>
              <select
                value={cookingFuel}
                onChange={(e) => setCookingFuel(e.target.value as CookingFuel)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="lpg">LPG Gas</option>
                <option value="induction">Induction</option>
                <option value="electric">Electric</option>
                <option value="biomass">Biomass / Wood / Coal</option>
                <option value="other">Other</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">Home Ventilation</label>
              <select
                value={ventilation}
                onChange={(e) => setVentilation(e.target.value as VentilationQuality)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="well_ventilated">Well ventilated (cross breeze)</option>
                <option value="moderate">Moderate ventilation</option>
                <option value="sealed_low">Mostly sealed / AC home</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap gap-4 pt-1">
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={hasKitchenExhaust}
                onChange={(e) => setHasKitchenExhaust(e.target.checked)}
              />
              Kitchen has exhaust fan / chimney
            </label>
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={exhaustVentsOutside}
                onChange={(e) => setExhaustVentsOutside(e.target.checked)}
              />
              Exhaust ducts directly outdoors
            </label>
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={hasAirPurifier}
                onChange={(e) => setHasAirPurifier(e.target.checked)}
              />
              Have a HEPA air purifier
            </label>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-700">Main Room Length (ft)</label>
              <input
                type="number"
                value={roomLengthFt}
                onChange={(e) => setRoomLengthFt(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Main Room Width (ft)</label>
              <input
                type="number"
                value={roomWidthFt}
                onChange={(e) => setRoomWidthFt(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm"
              />
            </div>
            {hasAirPurifier && (
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Purifier CADR (CFM, if known)
                </label>
                <input
                  type="number"
                  placeholder="Optional"
                  value={purifierCadrCfm}
                  onChange={(e) => setPurifierCadrCfm(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm"
                />
              </div>
            )}
          </div>
        </div>
      )}

      {/* STEP 5: PREFERENCES & SUMMARY */}
      {step === 5 && (
        <div className="mt-5 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700">Preferred Language</label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value as "en" | "hi")}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="en">English</option>
                <option value="hi">हिंदी (Hindi)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Solution Budget Focus</label>
              <select
                value={budget}
                onChange={(e) => setBudget(e.target.value as BudgetPreference)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="free_only">Free solutions only</option>
                <option value="low_cost">Low-cost practical solutions</option>
                <option value="moderate">Moderate budget</option>
                <option value="flexible">Flexible (incl. HEPA equipment)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Work-From-Home Flexibility</label>
              <select
                value={wfhFlexibility}
                onChange={(e) =>
                  setWfhFlexibility(e.target.value as "none" | "occasional" | "hybrid" | "full")
                }
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="none">No WFH option</option>
                <option value="occasional">Occasional on severe smog days</option>
                <option value="hybrid">Hybrid schedule</option>
                <option value="full">Fully remote</option>
              </select>
            </div>
            <div className="flex flex-col justify-end gap-2">
              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={willingPublicTransport}
                  onChange={(e) => setWillingPublicTransport(e.target.checked)}
                />
                Open to Metro / Bus / Carpooling
              </label>
              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={largeTextMode}
                  onChange={(e) => setLargeTextMode(e.target.checked)}
                />
                Enable larger text for easier reading
              </label>
            </div>
          </div>

          <div className="rounded-xl border border-teal-200 bg-teal-50 p-4 text-sm text-teal-950">
            <p className="font-semibold flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-teal-700" />
              Your Household Intelligence Summary
            </p>
            <p className="mt-1">{generateHouseholdSummaryText(members)}</p>
            <p className="mt-1 text-xs text-teal-800">
              Location: {location.city}, {location.state} • Cooking: {cookingFuel.toUpperCase()}
            </p>
          </div>
        </div>
      )}

      {/* Navigation buttons */}
      <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4">
        <button
          type="button"
          onClick={() => setStep((s) => Math.max(1, s - 1))}
          disabled={step === 1}
          className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
        >
          Back
        </button>

        <div className="flex items-center gap-2">
          {step === 4 && (
            <button
              type="button"
              onClick={() => setStep(5)}
              className="rounded-xl px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100"
            >
              Skip Optional Step
            </button>
          )}
          {step < totalSteps ? (
            <button
              type="button"
              onClick={() => setStep((s) => Math.min(totalSteps, s + 1))}
              className="rounded-xl bg-teal-600 px-5 py-2 text-sm font-semibold text-white hover:bg-teal-700"
            >
              Continue
            </button>
          ) : (
            <button
              type="button"
              onClick={finishOnboarding}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              <Home className="h-4 w-4" />
              Save & Launch My Plan
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
