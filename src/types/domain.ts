export type LanguageCode = "en" | "hi";

export type AgeGroup =
  | "child_0_5"
  | "child_6_12"
  | "teen_13_17"
  | "adult_18_59"
  | "senior_60_plus";

export type HouseholdRole =
  | "parent"
  | "child"
  | "working_professional"
  | "senior_citizen"
  | "other";

export type TransportMode =
  | "car_solo"
  | "carpool"
  | "two_wheeler"
  | "metro"
  | "bus"
  | "auto_rickshaw"
  | "walk_cycle"
  | "school_bus"
  | "work_from_home";

export type CookingFuel = "lpg" | "electric" | "induction" | "biomass" | "other";

export type VentilationQuality = "well_ventilated" | "moderate" | "sealed_low";

export type BudgetPreference = "free_only" | "low_cost" | "moderate" | "flexible";

export type RoomSizeCategory = "small" | "medium" | "large" | "unknown";

export interface LocationProfile {
  city: string;
  state: string;
  country: string;
  latitude: number;
  longitude: number;
  timezone?: string;
}

export interface MemberRoutine {
  // Child / Teen fields
  schoolTiming?: string; // e.g., "07:30-14:00"
  schoolTransport?: TransportMode;
  outdoorPlayTime?: string; // e.g., "17:00-18:30"
  sportsActivities?: boolean;

  // Working professional fields
  workingHours?: string; // e.g., "09:30-18:30"
  commuteDeparture?: string; // e.g., "08:30"
  commuteReturn?: string; // e.g., "18:30"
  commuteMode?: TransportMode;
  commuteDistanceKm?: number;
  wfhFlexibility?: "none" | "occasional" | "hybrid" | "full";

  // Senior citizen fields
  typicalHoursIndoors?: number;
  morningWalkTime?: string; // e.g., "06:30"
  outdoorErrands?: boolean;
  prefersNaturalVentilation?: boolean;
}

export interface HouseholdMember {
  id: string;
  label: string; // Display label like "Father", "Aarav (Child)", "Grandmother" - no sensitive PII required
  ageGroup: AgeGroup;
  role: HouseholdRole;
  routine: MemberRoutine;
}

export interface IndoorEnvironment {
  cookingFuel: CookingFuel;
  hasKitchenExhaust: boolean;
  exhaustVentsOutside: boolean;
  ventilation: VentilationQuality;
  hasAirPurifier: boolean;
  purifierType?: "hepa" | "activated_carbon" | "ionizer_unknown" | "none";
  roomSizeCategory: RoomSizeCategory;
  roomLengthFt?: number;
  roomWidthFt?: number;
  ceilingHeightFt?: number;
  purifierCadrCfm?: number;
  filterStatus?: "fresh" | "due_soon" | "overdue" | "unknown";
}

export interface HouseholdPreferences {
  language: LanguageCode;
  budget: BudgetPreference;
  preferFreeOrLowCost: boolean;
  willingPublicTransport: boolean;
  wfhFlexibility: "none" | "occasional" | "hybrid" | "full";
  largeTextMode: boolean;
  highContrastMode: boolean;
}

export interface FamilyRoutineSummary {
  groceryTime?: string;
  errandsMode?: TransportMode;
  exerciseWindow?: string;
}

export interface HouseholdProfile {
  id: string;
  createdAt: string;
  updatedAt: string;
  onboardingCompleted: boolean;
  personaKey?: "working_professional" | "parent_school_child" | "senior_citizen" | "multi_generational" | "custom";
  location: LocationProfile;
  members: HouseholdMember[];
  familyRoutine: FamilyRoutineSummary;
  indoor: IndoorEnvironment;
  preferences: HouseholdPreferences;
}

// ==========================================
// Air Quality Domain Types
// ==========================================

export type AQIStandard =
  | "India CPCB"
  | "CPCB-Methodology (OpenAQ 24h/8h)"
  | "US EPA"
  | "European EAQI"
  | "Raw Pollutants Only";

export type ProvenanceType =
  | "official_cpcb_station"
  | "cpcb_methodology_openaq"
  | "raw_openaq_concentrations"
  | "us_epa_station"
  | "unavailable";

export type CPCBCategory =
  | "Good"
  | "Satisfactory"
  | "Moderate"
  | "Poor"
  | "Very Poor"
  | "Severe"
  | "Unavailable";

export type DataFreshness = "fresh" | "aging" | "stale" | "unavailable";

export interface PollutantReading {
  value: number | null;
  unit: string;
  averagingPeriod?: string;
  sampleCount?: number;
  windowHours?: number;
  subIndex?: number | null;
}

export interface PollutantMap {
  pm25: PollutantReading;
  pm10: PollutantReading;
  no2: PollutantReading;
  so2: PollutantReading;
  co: PollutantReading;
  o3: PollutantReading;
  nh3?: PollutantReading;
}

export interface AirQualityObservation {
  source: "CPCB (data.gov.in)" | "WAQI / AQICN" | "OpenAQ v3" | "Unavailable";
  sourceId: "cpcb" | "waqi" | "openaq" | "none";
  provenanceType?: ProvenanceType;
  station: string;
  stationCity?: string | null;
  stationDistanceKm?: number | null;
  localityScope?: "within_city" | "nearest_regional" | "unavailable";
  timestamp: string | null;
  dataType: "observation" | "unavailable";
  aqi: number | null;
  aqiStandard: AQIStandard;
  category: CPCBCategory | string;
  dominantPollutant: string | null;
  attribution?: Array<{ name: string; url?: string }>;
  limitations?: string;
}

export interface ForecastHour {
  time: string; // ISO string
  pm25: number | null;
  pm10: number | null;
  co: number | null;
  no2: number | null;
  so2: number | null;
  o3: number | null;
  usAqi: number | null;
  europeanAqi: number | null;
}

export interface CleanAirWindow {
  startIso: string;
  endIso: string;
  label: string;
  avgPm25: number | null;
  avgUsAqi: number | null;
  purpose: "ventilation" | "essential_errands" | "gentle_walk" | "avoid";
  confidence: "high" | "medium" | "low";
  reasoning: string;
  cautionNote: string;
}

export interface ProviderDiagnostic {
  provider: string;
  configured: boolean;
  status: "ok" | "skipped_no_key" | "no_station_match" | "stale" | "error";
  message: string;
  timestamp?: string | null;
}

export interface AirQualityBundle {
  location: LocationProfile;
  observation: AirQualityObservation;
  pollutants: PollutantMap;
  freshness: DataFreshness;
  ageMinutes: number | null;
  forecast: {
    source: string;
    attribution: string;
    dataType: "model_forecast";
    generatedAt: string;
    hours: ForecastHour[];
    unavailableReason?: string;
  };
  cleanAirWindows: CleanAirWindow[];
  diagnostics: ProviderDiagnostic[];
  fetchedAt: string;
  isDemoMode?: boolean;
}

// ==========================================
// Daily Planner & Recommendation Types
// ==========================================

export type TimeBlock = "morning" | "afternoon" | "evening" | "night";

export type CostTier = "Free" | "Low-cost" | "Moderate-cost" | "Optional investment";
export type EffortLevel = "Easy" | "Moderate" | "Requires planning";
export type ConfidenceLevel = "High" | "Medium" | "Low";

export interface StructuredRecommendation {
  id: string;
  timeBlock: TimeBlock;
  targetMemberIds: string[];
  targetMemberLabels: string[];
  category: "commute" | "child_outdoor" | "senior_protection" | "ventilation" | "indoor_cleaning" | "cooking" | "purifier" | "errands";
  title: string;
  what: string;
  how: string;
  why: string;
  todaysContext: string;
  benefit: string;
  cost: CostTier;
  effort: EffortLevel;
  confidence: ConfidenceLevel;
  confidenceReason: string;
  limitations?: string;
  source: string;
  cheaperAlternative?: string;
  priority: "high" | "medium" | "low";
}

export interface DailyPlanOutput {
  generatedAt: string;
  aiEnhanced: boolean;
  modelUsed?: string;
  aiUnavailableReason?: string;
  greeting: string;
  dailySummary: string;
  priorityActions: StructuredRecommendation[];
  morningPlan: StructuredRecommendation[];
  afternoonPlan: StructuredRecommendation[];
  eveningPlan: StructuredRecommendation[];
  nightPlan: StructuredRecommendation[];
  cleanAirWindowSummary: string;
  disclaimer: string;
}

// ==========================================
// Indoor & Sustainability Types
// ==========================================

export interface ActionTrackerState {
  completedIds: string[];
  skippedIds: string[];
  adoptedSustainableIds: string[];
  loggedCarTripsReplaced: number;
  loggedCarpoolKm: number;
  loggedCleanCookingDays: number;
  lastUpdated: string;
}

export interface PurifierSizingResult {
  roomAreaSqFt: number;
  roomVolumeCuFt: number;
  targetAch: number;
  requiredCadrCfm: number;
  requiredCadrM3h: number;
  ahamTwoThirdsMinCadrCfm: number;
  existingPurifierAdequate: boolean | null;
  achWithExistingPurifier: number | null;
  assumptions: string[];
  guidance: string[];
}

export interface SustainableAlternative {
  id: string;
  domain: "transport" | "household";
  title: string;
  suitableForRoles: HouseholdRole[];
  currentBehavior: string;
  suggestedAlternative: string;
  whySuitable: string;
  implementationSteps: string[];
  approximateCost: string;
  practicalDifficulties: string[];
  environmentalBenefit: string;
  limitations: string;
  calculableImpactKey?: "metro_replace" | "bus_replace" | "carpool" | "wfh" | "clean_cooking";
}
