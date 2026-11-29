"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import type {
  ActionTrackerState,
  AirQualityBundle,
  DailyPlanOutput,
  HouseholdProfile,
  LanguageCode,
} from "@/types/domain";
import { buildDeterministicDailyPlan } from "@/lib/engine/planner";
import { buildDemoSmogBundle } from "@/lib/demo/demo-fixtures";
import { TRANSLATIONS, type TranslationDictionary } from "@/lib/i18n/translations";
import {
  createInitialDefaultProfile,
  defaultTrackerState,
  loadDemoModeFlag,
  profileStorage,
  saveDemoModeFlag,
} from "@/lib/storage/profile-storage";

interface AppContextValue {
  hydrated: boolean;
  profile: HouseholdProfile;
  airQuality: AirQualityBundle | null;
  dailyPlan: DailyPlanOutput | null;
  tracker: ActionTrackerState;
  loadingAq: boolean;
  loadingPlan: boolean;
  aqError: string | null;
  demoMode: boolean;
  t: TranslationDictionary;
  language: LanguageCode;
  updateProfile: (next: HouseholdProfile) => void;
  setLanguage: (lang: LanguageCode) => void;
  toggleDemoMode: (enabled: boolean) => void;
  refreshAirQuality: (force?: boolean) => Promise<void>;
  regeneratePlan: (useAi?: boolean) => Promise<void>;
  toggleCompleteAction: (id: string) => void;
  toggleSkipAction: (id: string) => void;
  toggleAdoptSustainable: (id: string) => void;
  updateTrackerStats: (partial: Partial<ActionTrackerState>) => void;
  pendingAssistantQuestion: string | null;
  setPendingAssistantQuestion: (q: string | null) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [hydrated, setHydrated] = useState(false);
  const [profile, setProfile] = useState<HouseholdProfile>(() => createInitialDefaultProfile());
  const [tracker, setTracker] = useState<ActionTrackerState>(() => defaultTrackerState());
  const [airQuality, setAirQuality] = useState<AirQualityBundle | null>(null);
  const [dailyPlan, setDailyPlan] = useState<DailyPlanOutput | null>(null);
  const [loadingAq, setLoadingAq] = useState(false);
  const [loadingPlan, setLoadingPlan] = useState(false);
  const [aqError, setAqError] = useState<string | null>(null);
  const [demoMode, setDemoMode] = useState(false);
  const [pendingAssistantQuestion, setPendingAssistantQuestion] = useState<string | null>(null);

  useEffect(() => {
    const saved = profileStorage.loadProfile();
    if (saved) {
      setProfile(saved);
    }
    setTracker(profileStorage.loadTracker());
    setDemoMode(loadDemoModeFlag());
    setHydrated(true);
  }, []);

  const fetchPlanForBundle = useCallback(
    async (prof: HouseholdProfile, bundle: AirQualityBundle, useAi = true) => {
      // Immediately render deterministic plan so UI is never blank
      const det = buildDeterministicDailyPlan(prof, bundle);
      setDailyPlan(det);

      if (!useAi || bundle.isDemoMode) {
        return;
      }

      setLoadingPlan(true);
      try {
        const res = await fetch("/api/plan", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ profile: prof, airQuality: bundle, useAi: true }),
        });
        if (res.ok) {
          const enhanced = (await res.json()) as DailyPlanOutput;
          setDailyPlan(enhanced);
        }
      } catch {
        // Keep deterministic plan cleanly on network/AI errors
      } finally {
        setLoadingPlan(false);
      }
    },
    []
  );

  const refreshAirQuality = useCallback(
    async (force = false) => {
      if (!hydrated) return;
      if (demoMode) {
        const demoBundle = buildDemoSmogBundle(profile.location);
        setAirQuality(demoBundle);
        setAqError(null);
        await fetchPlanForBundle(profile, demoBundle, false);
        return;
      }

      setLoadingAq(true);
      setAqError(null);
      try {
        const params = new URLSearchParams({
          city: profile.location.city,
          state: profile.location.state,
          lat: String(profile.location.latitude),
          lon: String(profile.location.longitude),
          refresh: force ? "true" : "false",
        });
        const res = await fetch(`/api/air-quality?${params.toString()}`);
        if (!res.ok) {
          throw new Error(`Air quality request failed (${res.status})`);
        }
        const bundle = (await res.json()) as AirQualityBundle;
        setAirQuality(bundle);
        await fetchPlanForBundle(profile, bundle, true);
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Failed to load air quality data";
        setAqError(msg);
      } finally {
        setLoadingAq(false);
      }
    },
    [demoMode, fetchPlanForBundle, hydrated, profile]
  );

  // Fetch when location or demoMode changes after hydration
  useEffect(() => {
    if (hydrated) {
      void refreshAirQuality(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, profile.location.city, profile.location.latitude, profile.location.longitude, demoMode]);

  const updateProfile = useCallback(
    (next: HouseholdProfile) => {
      const updated = { ...next, updatedAt: new Date().toISOString() };
      setProfile(updated);
      profileStorage.saveProfile(updated);
      if (airQuality) {
        void fetchPlanForBundle(updated, airQuality, true);
      }
    },
    [airQuality, fetchPlanForBundle]
  );

  const setLanguage = useCallback(
    (lang: LanguageCode) => {
      updateProfile({
        ...profile,
        preferences: { ...profile.preferences, language: lang },
      });
    },
    [profile, updateProfile]
  );

  const toggleDemoMode = useCallback((enabled: boolean) => {
    setDemoMode(enabled);
    saveDemoModeFlag(enabled);
  }, []);

  const regeneratePlan = useCallback(
    async (useAi = true) => {
      if (!airQuality) return;
      await fetchPlanForBundle(profile, airQuality, useAi);
    },
    [airQuality, fetchPlanForBundle, profile]
  );

  const toggleCompleteAction = useCallback((id: string) => {
    setTracker((prev) => {
      const exists = prev.completedIds.includes(id);
      const completedIds = exists
        ? prev.completedIds.filter((x) => x !== id)
        : [...prev.completedIds, id];
      const skippedIds = prev.skippedIds.filter((x) => x !== id);
      const next = { ...prev, completedIds, skippedIds, lastUpdated: new Date().toISOString() };
      profileStorage.saveTracker(next);
      return next;
    });
  }, []);

  const toggleSkipAction = useCallback((id: string) => {
    setTracker((prev) => {
      const exists = prev.skippedIds.includes(id);
      const skippedIds = exists ? prev.skippedIds.filter((x) => x !== id) : [...prev.skippedIds, id];
      const completedIds = prev.completedIds.filter((x) => x !== id);
      const next = { ...prev, completedIds, skippedIds, lastUpdated: new Date().toISOString() };
      profileStorage.saveTracker(next);
      return next;
    });
  }, []);

  const toggleAdoptSustainable = useCallback((id: string) => {
    setTracker((prev) => {
      const exists = prev.adoptedSustainableIds.includes(id);
      const adoptedSustainableIds = exists
        ? prev.adoptedSustainableIds.filter((x) => x !== id)
        : [...prev.adoptedSustainableIds, id];
      const next = { ...prev, adoptedSustainableIds, lastUpdated: new Date().toISOString() };
      profileStorage.saveTracker(next);
      return next;
    });
  }, []);

  const updateTrackerStats = useCallback((partial: Partial<ActionTrackerState>) => {
    setTracker((prev) => {
      const next = { ...prev, ...partial, lastUpdated: new Date().toISOString() };
      profileStorage.saveTracker(next);
      return next;
    });
  }, []);

  const language = profile.preferences.language;
  const t = TRANSLATIONS[language] ?? TRANSLATIONS.en;

  return (
    <AppContext.Provider
      value={{
        hydrated,
        profile,
        airQuality,
        dailyPlan,
        tracker,
        loadingAq,
        loadingPlan,
        aqError,
        demoMode,
        t,
        language,
        updateProfile,
        setLanguage,
        toggleDemoMode,
        refreshAirQuality,
        regeneratePlan,
        toggleCompleteAction,
        toggleSkipAction,
        toggleAdoptSustainable,
        updateTrackerStats,
        pendingAssistantQuestion,
        setPendingAssistantQuestion,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}
