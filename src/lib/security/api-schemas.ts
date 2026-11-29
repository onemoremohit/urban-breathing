import { z } from "zod";
import type { AirQualityBundle, HouseholdProfile } from "@/types/domain";

const AgeGroupSchema = z.enum([
  "child_0_5",
  "child_6_12",
  "teen_13_17",
  "adult_18_59",
  "senior_60_plus",
]);

const HouseholdRoleSchema = z.enum([
  "parent",
  "child",
  "working_professional",
  "senior_citizen",
  "other",
]);

const TransportModeSchema = z.enum([
  "car_solo",
  "carpool",
  "two_wheeler",
  "metro",
  "bus",
  "auto_rickshaw",
  "walk_cycle",
  "school_bus",
  "work_from_home",
]);

const LocationProfileSchema = z.object({
  city: z.string().min(1).max(100),
  state: z.string().max(100).default("India"),
  country: z.string().max(100).default("India"),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  timezone: z.string().optional(),
});

const MemberRoutineSchema = z.object({
  schoolTiming: z.string().optional(),
  schoolTransport: TransportModeSchema.optional(),
  outdoorPlayTime: z.string().optional(),
  sportsActivities: z.boolean().optional(),
  workingHours: z.string().optional(),
  commuteDeparture: z.string().optional(),
  commuteReturn: z.string().optional(),
  commuteMode: TransportModeSchema.optional(),
  commuteDistanceKm: z.number().optional(),
  wfhFlexibility: z.enum(["none", "occasional", "hybrid", "full"]).optional(),
  typicalHoursIndoors: z.number().optional(),
  morningWalkTime: z.string().optional(),
  outdoorErrands: z.boolean().optional(),
  prefersNaturalVentilation: z.boolean().optional(),
});

const HouseholdMemberSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  ageGroup: AgeGroupSchema,
  role: HouseholdRoleSchema,
  routine: MemberRoutineSchema.default({}),
});

const PollutantReadingSchema = z.object({
  value: z.number().nullable(),
  unit: z.string(),
  averagingPeriod: z.string().optional(),
  sampleCount: z.number().optional(),
  windowHours: z.number().optional(),
  subIndex: z.number().nullable().optional(),
});

/** Validated Zod schema producing a typed {@link HouseholdProfile} without unsafe casts. */
export const HouseholdProfileSchema: z.ZodType<HouseholdProfile, z.ZodTypeDef, unknown> = z.object({
  id: z.string().default("client-profile"),
  createdAt: z.string().default(() => new Date().toISOString()),
  updatedAt: z.string().default(() => new Date().toISOString()),
  onboardingCompleted: z.boolean().default(false),
  personaKey: z
    .enum([
      "working_professional",
      "parent_school_child",
      "senior_citizen",
      "multi_generational",
      "custom",
    ])
    .optional(),
  location: LocationProfileSchema,
  members: z.array(HouseholdMemberSchema).max(15),
  familyRoutine: z
    .object({
      groceryTime: z.string().optional(),
      errandsMode: TransportModeSchema.optional(),
      exerciseWindow: z.string().optional(),
    })
    .default({}),
  indoor: z
    .object({
      cookingFuel: z.enum(["lpg", "electric", "induction", "biomass", "other"]).default("lpg"),
      hasKitchenExhaust: z.boolean().default(true),
      exhaustVentsOutside: z.boolean().default(true),
      ventilation: z.enum(["well_ventilated", "moderate", "sealed_low"]).default("moderate"),
      hasAirPurifier: z.boolean().default(false),
      purifierType: z.enum(["hepa", "activated_carbon", "ionizer_unknown", "none"]).optional(),
      roomSizeCategory: z.enum(["small", "medium", "large", "unknown"]).default("medium"),
      roomLengthFt: z.number().optional(),
      roomWidthFt: z.number().optional(),
      ceilingHeightFt: z.number().optional(),
      purifierCadrCfm: z.number().optional(),
      filterStatus: z.enum(["fresh", "due_soon", "overdue", "unknown"]).optional(),
    })
    .default({}),
  preferences: z
    .object({
      language: z.enum(["en", "hi"]).default("en"),
      budget: z.enum(["free_only", "low_cost", "moderate", "flexible"]).default("low_cost"),
      preferFreeOrLowCost: z.boolean().default(true),
      willingPublicTransport: z.boolean().default(true),
      wfhFlexibility: z.enum(["none", "occasional", "hybrid", "full"]).default("hybrid"),
      largeTextMode: z.boolean().default(false),
      highContrastMode: z.boolean().default(false),
    })
    .default({}),
});

/** Validated Zod schema producing a typed {@link AirQualityBundle} without unsafe casts. */
export const AirQualityBundleSchema: z.ZodType<AirQualityBundle, z.ZodTypeDef, unknown> = z.object({
  location: LocationProfileSchema,
  observation: z.object({
    source: z.enum(["CPCB (data.gov.in)", "WAQI / AQICN", "OpenAQ v3", "Unavailable"]),
    sourceId: z.enum(["cpcb", "waqi", "openaq", "none"]),
    provenanceType: z
      .enum([
        "official_cpcb_station",
        "cpcb_methodology_openaq",
        "raw_openaq_concentrations",
        "us_epa_station",
        "unavailable",
      ])
      .optional(),
    station: z.string(),
    stationCity: z.string().nullable().optional(),
    stationDistanceKm: z.number().nullable().optional(),
    localityScope: z.enum(["within_city", "nearest_regional", "unavailable"]).optional(),
    timestamp: z.string().nullable(),
    dataType: z.enum(["observation", "unavailable"]),
    aqi: z.number().nullable(),
    aqiStandard: z.enum([
      "India CPCB",
      "CPCB-Methodology (OpenAQ 24h/8h)",
      "US EPA",
      "European EAQI",
      "Raw Pollutants Only",
    ]),
    category: z.string(),
    dominantPollutant: z.string().nullable(),
    attribution: z.array(z.object({ name: z.string(), url: z.string().optional() })).optional(),
    limitations: z.string().optional(),
  }),
  pollutants: z
    .object({
      pm25: PollutantReadingSchema.default({ value: null, unit: "µg/m³" }),
      pm10: PollutantReadingSchema.default({ value: null, unit: "µg/m³" }),
      no2: PollutantReadingSchema.default({ value: null, unit: "µg/m³" }),
      so2: PollutantReadingSchema.default({ value: null, unit: "µg/m³" }),
      co: PollutantReadingSchema.default({ value: null, unit: "mg/m³" }),
      o3: PollutantReadingSchema.default({ value: null, unit: "µg/m³" }),
      nh3: PollutantReadingSchema.optional(),
    })
    .default({}),
  freshness: z.enum(["fresh", "aging", "stale", "unavailable"]).default("unavailable"),
  ageMinutes: z.number().nullable().default(null),
  forecast: z
    .object({
      source: z.string().default("Open-Meteo Air Quality API (ECMWF CAMS)"),
      attribution: z.string().default("Open-Meteo.com & CAMS"),
      dataType: z.literal("model_forecast").default("model_forecast"),
      generatedAt: z.string().default(() => new Date().toISOString()),
      hours: z
        .array(
          z.object({
            time: z.string(),
            pm25: z.number().nullable(),
            pm10: z.number().nullable(),
            co: z.number().nullable(),
            no2: z.number().nullable(),
            so2: z.number().nullable(),
            o3: z.number().nullable(),
            usAqi: z.number().nullable(),
            europeanAqi: z.number().nullable(),
          })
        )
        .default([]),
      unavailableReason: z.string().optional(),
    })
    .default({}),
  cleanAirWindows: z
    .array(
      z.object({
        startIso: z.string(),
        endIso: z.string(),
        label: z.string(),
        purpose: z.enum(["ventilation", "essential_errands", "gentle_walk", "avoid"]),
        confidence: z.enum(["high", "medium", "low"]).default("medium"),
        avgPm25: z.number().nullable(),
        avgUsAqi: z.number().nullable(),
        reasoning: z.string(),
        cautionNote: z.string(),
      })
    )
    .default([]),
  diagnostics: z
    .array(
      z.object({
        provider: z.string(),
        configured: z.boolean(),
        status: z.enum(["ok", "skipped_no_key", "no_station_match", "stale", "error"]),
        message: z.string(),
        timestamp: z.string().nullable().optional(),
      })
    )
    .default([]),
  fetchedAt: z.string().default(() => new Date().toISOString()),
});

/** Extracts a safe, non-stack-trace error message string from an unknown thrown value. */
export function toErrorMessage(err: unknown, fallback = "Unexpected error"): string {
  return err instanceof Error ? err.message : fallback;
}
