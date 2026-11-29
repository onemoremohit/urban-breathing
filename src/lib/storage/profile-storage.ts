import type { ActionTrackerState, HouseholdProfile } from "@/types/domain";
import { createProfileFromPreset } from "@/lib/personas/presets";

const PROFILE_KEY = "ub_household_profile_v1";
const TRACKER_KEY = "ub_action_tracker_v1";
const DEMO_MODE_KEY = "ub_demo_mode_v1";

/**
 * Storage repository abstraction so LocalStorage can later be swapped
 * cleanly for a database/cloud API without touching UI or engine code.
 */
export interface ProfileRepository {
  loadProfile(): HouseholdProfile | null;
  saveProfile(profile: HouseholdProfile): void;
  clearProfile(): void;
  loadTracker(): ActionTrackerState;
  saveTracker(state: ActionTrackerState): void;
}

export const defaultTrackerState = (): ActionTrackerState => ({
  completedIds: [],
  skippedIds: [],
  adoptedSustainableIds: [],
  loggedCarTripsReplaced: 2,
  loggedCarpoolKm: 20,
  loggedCleanCookingDays: 5,
  lastUpdated: new Date().toISOString(),
});

class LocalProfileRepository implements ProfileRepository {
  loadProfile(): HouseholdProfile | null {
    if (typeof window === "undefined") return null;
    try {
      const raw = window.localStorage.getItem(PROFILE_KEY);
      if (!raw) return null;
      return JSON.parse(raw) as HouseholdProfile;
    } catch {
      return null;
    }
  }

  saveProfile(profile: HouseholdProfile): void {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
    } catch {
      // Ignore storage quota errors
    }
  }

  clearProfile(): void {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.removeItem(PROFILE_KEY);
    } catch {
      // Ignore
    }
  }

  loadTracker(): ActionTrackerState {
    if (typeof window === "undefined") return defaultTrackerState();
    try {
      const raw = window.localStorage.getItem(TRACKER_KEY);
      if (!raw) return defaultTrackerState();
      return { ...defaultTrackerState(), ...JSON.parse(raw) };
    } catch {
      return defaultTrackerState();
    }
  }

  saveTracker(state: ActionTrackerState): void {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(TRACKER_KEY, JSON.stringify(state));
    } catch {
      // Ignore
    }
  }
}

export const profileStorage: ProfileRepository = new LocalProfileRepository();

export function createInitialDefaultProfile(): HouseholdProfile {
  const base = createProfileFromPreset("multi_generational");
  return {
    ...base,
    onboardingCompleted: false,
  };
}

export function loadDemoModeFlag(): boolean {
  if (typeof window === "undefined") return false;
  return window.localStorage.getItem(DEMO_MODE_KEY) === "true";
}

export function saveDemoModeFlag(enabled: boolean): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(DEMO_MODE_KEY, enabled ? "true" : "false");
}
