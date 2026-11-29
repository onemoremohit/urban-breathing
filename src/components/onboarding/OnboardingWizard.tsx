"use client";

import React, { useState } from "react";
import { Home } from "lucide-react";
import type {
  BudgetPreference,
  CookingFuel,
  HouseholdMember,
  HouseholdProfile,
  LocationProfile,
  VentilationQuality,
} from "@/types/domain";
import { CURATED_INDIAN_CITIES } from "@/lib/personas/presets";
import { useApp } from "@/context/AppContext";
import { LocationStep } from "./LocationStep";
import { MembersStep } from "./MembersStep";
import { RoutinesStep } from "./RoutinesStep";
import { IndoorStep } from "./IndoorStep";
import { PreferencesStep } from "./PreferencesStep";

/** Total number of onboarding steps. */
const TOTAL_STEPS = 5;

/** Default ceiling height in feet used for indoor volume calculations. */
const DEFAULT_CEILING_HEIGHT_FT = 9.5;

/** Step titles shown in the wizard header. */
const STEP_TITLES: Record<number, string> = {
  1: "Where does your household live?",
  2: "Who lives in your household?",
  3: "Tell us each member's daily routine",
  4: "Indoor home & cooking environment (Optional)",
  5: "Language, budget & comfort preferences",
};

interface Props {
  onComplete: () => void;
  onCancel?: () => void;
}

/**
 * Progressive 5-step household onboarding wizard.
 *
 * Captures location, members, routines, indoor setup and preferences,
 * then persists a complete {@link HouseholdProfile}.
 */
export function OnboardingWizard({ onComplete, onCancel }: Props) {
  const { profile, updateProfile } = useApp();
  const [step, setStep] = useState(1);

  // Step 1: Location
  const [location, setLocation] = useState<LocationProfile>(profile.location);
  const [cityQuery, setCityQuery] = useState("");
  const [cityResults, setCityResults] = useState<LocationProfile[]>(CURATED_INDIAN_CITIES.slice(0, 8));
  const [searchingCity, setSearchingCity] = useState(false);
  const [geoMessage, setGeoMessage] = useState<string | null>(null);

  // Step 2 & 3: Members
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
        ceilingHeightFt: DEFAULT_CEILING_HEIGHT_FT,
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

  return (
    <div className="mx-auto max-w-3xl rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-teal-700">
            Step {step} of {TOTAL_STEPS}
          </span>
          <h2 className="text-xl font-bold text-slate-900">{STEP_TITLES[step]}</h2>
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
          style={{ width: `${(step / TOTAL_STEPS) * 100}%` }}
        />
      </div>

      {step === 1 && (
        <LocationStep
          location={location}
          setLocation={setLocation}
          cityQuery={cityQuery}
          onSearchCity={searchCities}
          cityResults={cityResults}
          searchingCity={searchingCity}
          geoMessage={geoMessage}
          onGeolocate={handleGeolocate}
        />
      )}
      {step === 2 && (
        <MembersStep
          members={members}
          onAddMember={addMember}
          onUpdateMember={updateMember}
          onRemoveMember={removeMember}
        />
      )}
      {step === 3 && <RoutinesStep members={members} onUpdateMember={updateMember} />}
      {step === 4 && (
        <IndoorStep
          cookingFuel={cookingFuel}
          setCookingFuel={setCookingFuel}
          ventilation={ventilation}
          setVentilation={setVentilation}
          hasKitchenExhaust={hasKitchenExhaust}
          setHasKitchenExhaust={setHasKitchenExhaust}
          exhaustVentsOutside={exhaustVentsOutside}
          setExhaustVentsOutside={setExhaustVentsOutside}
          hasAirPurifier={hasAirPurifier}
          setHasAirPurifier={setHasAirPurifier}
          roomLengthFt={roomLengthFt}
          setRoomLengthFt={setRoomLengthFt}
          roomWidthFt={roomWidthFt}
          setRoomWidthFt={setRoomWidthFt}
          purifierCadrCfm={purifierCadrCfm}
          setPurifierCadrCfm={setPurifierCadrCfm}
        />
      )}
      {step === 5 && (
        <PreferencesStep
          language={language}
          setLanguage={setLanguage}
          budget={budget}
          setBudget={setBudget}
          wfhFlexibility={wfhFlexibility}
          setWfhFlexibility={setWfhFlexibility}
          willingPublicTransport={willingPublicTransport}
          setWillingPublicTransport={setWillingPublicTransport}
          largeTextMode={largeTextMode}
          setLargeTextMode={setLargeTextMode}
          members={members}
          location={location}
          cookingFuel={cookingFuel}
        />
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
          {step < TOTAL_STEPS ? (
            <button
              type="button"
              onClick={() => setStep((s) => Math.min(TOTAL_STEPS, s + 1))}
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
              Save &amp; Launch My Plan
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
