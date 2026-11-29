import type { HouseholdProfile, LocationProfile } from "@/types/domain";

export const CURATED_INDIAN_CITIES: LocationProfile[] = [
  { city: "Delhi", state: "Delhi", country: "India", latitude: 28.6139, longitude: 77.209, timezone: "Asia/Kolkata" },
  { city: "Gurugram", state: "Haryana", country: "India", latitude: 28.4595, longitude: 77.0266, timezone: "Asia/Kolkata" },
  { city: "Noida", state: "Uttar Pradesh", country: "India", latitude: 28.5355, longitude: 77.391, timezone: "Asia/Kolkata" },
  { city: "Mumbai", state: "Maharashtra", country: "India", latitude: 19.076, longitude: 72.8777, timezone: "Asia/Kolkata" },
  { city: "Bengaluru", state: "Karnataka", country: "India", latitude: 12.9716, longitude: 77.5946, timezone: "Asia/Kolkata" },
  { city: "Kolkata", state: "West Bengal", country: "India", latitude: 22.5726, longitude: 88.3639, timezone: "Asia/Kolkata" },
  { city: "Chennai", state: "Tamil Nadu", country: "India", latitude: 13.0827, longitude: 80.2707, timezone: "Asia/Kolkata" },
  { city: "Hyderabad", state: "Telangana", country: "India", latitude: 17.385, longitude: 78.4867, timezone: "Asia/Kolkata" },
  { city: "Pune", state: "Maharashtra", country: "India", latitude: 18.5204, longitude: 73.8567, timezone: "Asia/Kolkata" },
  { city: "Ahmedabad", state: "Gujarat", country: "India", latitude: 23.0225, longitude: 72.5714, timezone: "Asia/Kolkata" },
  { city: "Jaipur", state: "Rajasthan", country: "India", latitude: 26.9124, longitude: 75.7873, timezone: "Asia/Kolkata" },
  { city: "Lucknow", state: "Uttar Pradesh", country: "India", latitude: 26.8467, longitude: 80.9462, timezone: "Asia/Kolkata" },
  { city: "Patna", state: "Bihar", country: "India", latitude: 25.5941, longitude: 85.1376, timezone: "Asia/Kolkata" },
  { city: "Kanpur", state: "Uttar Pradesh", country: "India", latitude: 26.4499, longitude: 80.3319, timezone: "Asia/Kolkata" },
  { city: "Chandigarh", state: "Chandigarh", country: "India", latitude: 30.7333, longitude: 76.7794, timezone: "Asia/Kolkata" },
];

export interface PersonaPreset {
  key: "working_professional" | "parent_school_child" | "senior_citizen" | "multi_generational";
  title: string;
  subtitle: string;
  profile: Omit<HouseholdProfile, "id" | "createdAt" | "updatedAt">;
}

export const PERSONA_PRESETS: PersonaPreset[] = [
  {
    key: "working_professional",
    title: "Working Professional",
    subtitle: "Solo commuter travelling 14 km daily with hybrid WFH option",
    profile: {
      onboardingCompleted: true,
      personaKey: "working_professional",
      location: CURATED_INDIAN_CITIES[0], // Delhi
      members: [
        {
          id: "wp-1",
          label: "Rohan (Working Professional)",
          ageGroup: "adult_18_59",
          role: "working_professional",
          routine: {
            workingHours: "09:30-18:30",
            commuteDeparture: "08:30",
            commuteReturn: "18:45",
            commuteMode: "car_solo",
            commuteDistanceKm: 14,
            wfhFlexibility: "hybrid",
          },
        },
      ],
      familyRoutine: {
        groceryTime: "19:30",
        errandsMode: "walk_cycle",
        exerciseWindow: "07:00",
      },
      indoor: {
        cookingFuel: "induction",
        hasKitchenExhaust: true,
        exhaustVentsOutside: true,
        ventilation: "moderate",
        hasAirPurifier: false,
        purifierType: "none",
        roomSizeCategory: "small",
        roomLengthFt: 12,
        roomWidthFt: 11,
        ceilingHeightFt: 9.5,
      },
      preferences: {
        language: "en",
        budget: "low_cost",
        preferFreeOrLowCost: true,
        willingPublicTransport: true,
        wfhFlexibility: "hybrid",
        largeTextMode: false,
        highContrastMode: false,
      },
    },
  },
  {
    key: "parent_school_child",
    title: "Parent of School Child",
    subtitle: "Parent + 8-year-old school child with evening outdoor play",
    profile: {
      onboardingCompleted: true,
      personaKey: "parent_school_child",
      location: CURATED_INDIAN_CITIES[0],
      members: [
        {
          id: "psc-parent",
          label: "Meera (Parent)",
          ageGroup: "adult_18_59",
          role: "parent",
          routine: {
            workingHours: "09:00-17:30",
            commuteMode: "metro",
            commuteDistanceKm: 8,
            wfhFlexibility: "occasional",
          },
        },
        {
          id: "psc-child",
          label: "Aarav (Child, 8 yrs)",
          ageGroup: "child_6_12",
          role: "child",
          routine: {
            schoolTiming: "07:45-14:00",
            schoolTransport: "school_bus",
            outdoorPlayTime: "17:00-18:30",
            sportsActivities: true,
          },
        },
      ],
      familyRoutine: {
        groceryTime: "18:30",
        errandsMode: "walk_cycle",
      },
      indoor: {
        cookingFuel: "lpg",
        hasKitchenExhaust: true,
        exhaustVentsOutside: true,
        ventilation: "moderate",
        hasAirPurifier: true,
        purifierType: "hepa",
        roomSizeCategory: "medium",
        roomLengthFt: 14,
        roomWidthFt: 12,
        ceilingHeightFt: 9.5,
        purifierCadrCfm: 190,
        filterStatus: "fresh",
      },
      preferences: {
        language: "en",
        budget: "moderate",
        preferFreeOrLowCost: false,
        willingPublicTransport: true,
        wfhFlexibility: "occasional",
        largeTextMode: false,
        highContrastMode: false,
      },
    },
  },
  {
    key: "senior_citizen",
    title: "Senior Citizen Household",
    subtitle: "Retired couple (68 yrs) with morning walk & mostly indoor time",
    profile: {
      onboardingCompleted: true,
      personaKey: "senior_citizen",
      location: CURATED_INDIAN_CITIES[0],
      members: [
        {
          id: "sc-1",
          label: "Dadi / Grandmother (68 yrs)",
          ageGroup: "senior_60_plus",
          role: "senior_citizen",
          routine: {
            typicalHoursIndoors: 21,
            morningWalkTime: "06:30",
            outdoorErrands: true,
            prefersNaturalVentilation: true,
          },
        },
      ],
      familyRoutine: {
        groceryTime: "11:30",
        errandsMode: "auto_rickshaw",
      },
      indoor: {
        cookingFuel: "lpg",
        hasKitchenExhaust: false,
        exhaustVentsOutside: false,
        ventilation: "well_ventilated",
        hasAirPurifier: false,
        purifierType: "none",
        roomSizeCategory: "medium",
        roomLengthFt: 13,
        roomWidthFt: 12,
        ceilingHeightFt: 10,
      },
      preferences: {
        language: "en",
        budget: "free_only",
        preferFreeOrLowCost: true,
        willingPublicTransport: false,
        wfhFlexibility: "none",
        largeTextMode: true,
        highContrastMode: false,
      },
    },
  },
  {
    key: "multi_generational",
    title: "Multi-Generational Family",
    subtitle: "Two working parents + 8-yr school child + 68-yr grandmother",
    profile: {
      onboardingCompleted: true,
      personaKey: "multi_generational",
      location: CURATED_INDIAN_CITIES[0],
      members: [
        {
          id: "mg-father",
          label: "Father (Working Professional)",
          ageGroup: "adult_18_59",
          role: "working_professional",
          routine: {
            workingHours: "09:30-18:30",
            commuteDeparture: "08:30",
            commuteReturn: "18:45",
            commuteMode: "car_solo",
            commuteDistanceKm: 15,
            wfhFlexibility: "hybrid",
          },
        },
        {
          id: "mg-mother",
          label: "Mother (Working Professional)",
          ageGroup: "adult_18_59",
          role: "working_professional",
          routine: {
            workingHours: "09:00-17:30",
            commuteDeparture: "08:15",
            commuteReturn: "18:00",
            commuteMode: "metro",
            commuteDistanceKm: 11,
            wfhFlexibility: "occasional",
          },
        },
        {
          id: "mg-child",
          label: "Child (8 yrs)",
          ageGroup: "child_6_12",
          role: "child",
          routine: {
            schoolTiming: "07:45-14:00",
            schoolTransport: "school_bus",
            outdoorPlayTime: "17:00-18:15",
            sportsActivities: true,
          },
        },
        {
          id: "mg-grandma",
          label: "Grandmother (68 yrs)",
          ageGroup: "senior_60_plus",
          role: "senior_citizen",
          routine: {
            typicalHoursIndoors: 21,
            morningWalkTime: "06:30",
            outdoorErrands: false,
            prefersNaturalVentilation: true,
          },
        },
      ],
      familyRoutine: {
        groceryTime: "19:00",
        errandsMode: "walk_cycle",
      },
      indoor: {
        cookingFuel: "lpg",
        hasKitchenExhaust: true,
        exhaustVentsOutside: true,
        ventilation: "moderate",
        hasAirPurifier: true,
        purifierType: "hepa",
        roomSizeCategory: "medium",
        roomLengthFt: 14,
        roomWidthFt: 12,
        ceilingHeightFt: 9.5,
        purifierCadrCfm: 210,
        filterStatus: "due_soon",
      },
      preferences: {
        language: "en",
        budget: "low_cost",
        preferFreeOrLowCost: true,
        willingPublicTransport: true,
        wfhFlexibility: "hybrid",
        largeTextMode: false,
        highContrastMode: false,
      },
    },
  },
];

export function createProfileFromPreset(
  presetKey: PersonaPreset["key"],
  locationOverride?: LocationProfile
): HouseholdProfile {
  const preset = PERSONA_PRESETS.find((p) => p.key === presetKey) ?? PERSONA_PRESETS[3];
  const now = new Date().toISOString();
  return {
    id: `hh-${presetKey}-${Date.now()}`,
    createdAt: now,
    updatedAt: now,
    ...preset.profile,
    location: locationOverride ?? preset.profile.location,
  };
}
