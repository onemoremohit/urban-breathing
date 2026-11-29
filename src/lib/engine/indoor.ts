import type {
  AirQualityBundle,
  HouseholdProfile,
  PurifierSizingResult,
} from "@/types/domain";
import { deriveSeverityTier } from "@/lib/engine/aqi";

export interface RoomRecommendation {
  room: "living_room" | "bedroom" | "kitchen";
  title: string;
  priorityBadge?: string;
  actions: Array<{
    title: string;
    detail: string;
    tier: "free" | "low_cost" | "advanced";
    benefit: string;
    limitation: string;
  }>;
}

export interface VentilationAdvice {
  status: "keep_closed" | "brief_window" | "cautious_open" | "unknown";
  headline: string;
  explanation: string;
  suggestedWindowLabel?: string;
}

/**
 * Transparent CADR & ACH planning estimate based on US EPA / AHAM guidance:
 * Room Volume (cu. ft.) = Length * Width * Ceiling Height
 * Required CADR (CFM) = (Room Volume * Target ACH) / 60
 * AHAM 2/3 benchmark (for 8 ft ceiling): 2/3 * Floor Area (sq. ft.)
 * 1 CFM ≈ 1.699 m³/h
 */
export function calculatePurifierSizing(params: {
  lengthFt: number;
  widthFt: number;
  ceilingHeightFt?: number;
  targetAch?: number;
  existingCadrCfm?: number | null;
}): PurifierSizingResult {
  const length = Math.max(4, Math.min(100, params.lengthFt || 12));
  const width = Math.max(4, Math.min(100, params.widthFt || 12));
  const height = Math.max(7, Math.min(20, params.ceilingHeightFt ?? 9.5));
  const targetAch = Math.max(2, Math.min(8, params.targetAch ?? 4.8));

  const roomAreaSqFt = Math.round(length * width);
  const roomVolumeCuFt = Math.round(roomAreaSqFt * height);
  const requiredCadrCfm = Math.round((roomVolumeCuFt * targetAch) / 60);
  const requiredCadrM3h = Math.round(requiredCadrCfm * 1.699);
  const ahamTwoThirdsMinCadrCfm = Math.round((2 / 3) * roomAreaSqFt);

  let existingPurifierAdequate: boolean | null = null;
  let achWithExistingPurifier: number | null = null;

  if (params.existingCadrCfm && params.existingCadrCfm > 0) {
    achWithExistingPurifier = Math.round(((params.existingCadrCfm * 60) / roomVolumeCuFt) * 10) / 10;
    existingPurifierAdequate = params.existingCadrCfm >= requiredCadrCfm;
  }

  return {
    roomAreaSqFt,
    roomVolumeCuFt,
    targetAch,
    requiredCadrCfm,
    requiredCadrM3h,
    ahamTwoThirdsMinCadrCfm,
    existingPurifierAdequate,
    achWithExistingPurifier,
    assumptions: [
      `Planning estimate only: assumes ${height} ft ceiling height and target ${targetAch} Air Changes per Hour (ACH).`,
      "Formula: Required CADR (CFM) = (Length × Width × Height × Target ACH) ÷ 60.",
      "AHAM 2/3 rule (for standard 8 ft ceilings): Smoke CADR ≥ 2/3 × Floor Area (sq. ft.).",
      "Certified CADR values are measured at maximum fan speed; running on quiet Sleep mode delivers lower airflow.",
    ],
    guidance: [
      "Prefer mechanical True HEPA (H13/H14 or equivalent) + activated carbon filtration.",
      "Do NOT use ozone-generating air cleaners or uncertified ionizers that emit ozone (US EPA advises against ozone generators).",
      "Position the purifier with at least 30–60 cm clearance from walls and curtains so air circulates freely.",
      "An air purifier reduces indoor particulates meaningfully when windows are closed, but cannot eliminate all pollution or health risks.",
    ],
  };
}

export function evaluateVentilationAdvice(
  profile: HouseholdProfile,
  aq: AirQualityBundle
): VentilationAdvice {
  const severity = deriveSeverityTier({
    aqi: aq.observation.aqi,
    aqiStandard: aq.observation.aqiStandard,
    pm25: aq.pollutants.pm25.value,
    pm10: aq.pollutants.pm10.value,
  });

  const bestWindow = aq.cleanAirWindows.find(
    (w) => w.purpose === "ventilation" || w.purpose === "gentle_walk" || w.purpose === "essential_errands"
  );

  if (severity === "severe" || severity === "very_poor" || severity === "poor") {
    return {
      status: "keep_closed",
      headline: "Keep outdoor air infiltration low right now",
      explanation: profile.indoor.hasAirPurifier
        ? "Outdoor particulate pollution is elevated. Keep windows closed and run your mechanical HEPA air purifier. Use brief kitchen exhaust only while actively cooking."
        : "Outdoor particulate pollution is elevated. Keep exterior windows closed during peak smog and prioritize reducing indoor smoke/dust sources.",
      suggestedWindowLabel: bestWindow?.label,
    };
  }

  if (severity === "moderate") {
    return {
      status: "brief_window",
      headline: bestWindow
        ? `Consider brief ventilation during ${bestWindow.label}`
        : "Use short, targeted cross-ventilation only",
      explanation:
        "Outdoor pollution is moderate. Short 10–15 minute cross-ventilation helps clear indoor CO₂ and cooking fumes if nearby traffic/dust is low, rather than leaving windows open all day.",
      suggestedWindowLabel: bestWindow?.label,
    };
  }

  if (severity === "low") {
    return {
      status: "cautious_open",
      headline: "Natural ventilation is comparatively favourable right now",
      explanation:
        "Current readings are in the lower range. Cross-ventilate living spaces while avoiding peak local traffic hours if you live beside a busy road.",
      suggestedWindowLabel: bestWindow?.label,
    };
  }

  return {
    status: "unknown",
    headline: "Station observations unavailable — ventilate cautiously",
    explanation: bestWindow
      ? `Live station readings are unavailable. Forecast suggests ${bestWindow.label} as a comparatively lighter period for brief ventilation.`
      : "Live station readings are unavailable. Prefer brief daytime ventilation over early-morning or late-evening hours during winter.",
    suggestedWindowLabel: bestWindow?.label,
  };
}

export function buildIndoorRoomGuide(profile: HouseholdProfile): RoomRecommendation[] {
  const hasChild = profile.members.some((m) => m.ageGroup.startsWith("child") || m.role === "child");
  const hasSenior = profile.members.some((m) => m.ageGroup === "senior_60_plus" || m.role === "senior_citizen");

  const bedroomPriority =
    hasChild && hasSenior
      ? "High Priority — Children & Senior Citizens Sleep Here"
      : hasSenior
      ? "High Priority — Senior Citizen Room"
      : hasChild
      ? "High Priority — Child's Sleeping Space"
      : undefined;

  return [
    {
      room: "bedroom",
      title: "Bedroom Protection",
      priorityBadge: bedroomPriority,
      actions: [
        {
          title: "Damp-dust & wet-mop instead of dry sweeping",
          detail: "Use a damp microfiber cloth on shelves and bedframes before evening to trap settled PM2.5/PM10.",
          tier: "free",
          benefit: "Prevents settled indoor dust from re-entering breathing air overnight.",
          limitation: "Addresses resuspended dust, not infiltrating outdoor smoke.",
        },
        {
          title: "Seal door & window gaps during high-smog nights",
          detail: "Use inexpensive foam weather-stripping or a rolled towel under exterior-facing doors.",
          tier: "low_cost",
          benefit: "Slows outdoor smog infiltration into sleeping rooms.",
          limitation: "Does not clean indoor air already trapped inside; ensure brief daytime ventilation on cleaner windows.",
        },
        {
          title: "Run properly sized True HEPA filtration overnight",
          detail: "Size purifier CADR to room volume (4–5 ACH target) and run on Sleep/Medium mode 1 hour before bedtime.",
          tier: "advanced",
          benefit: "Substantially reduces indoor fine particulate concentrations while sleeping.",
          limitation: "Requires periodic filter replacement and closed doors/windows for best effect; never promises 100% elimination.",
        },
      ],
    },
    {
      room: "kitchen",
      title: "Kitchen Source Control",
      priorityBadge:
        profile.indoor.cookingFuel === "biomass" || !profile.indoor.exhaustVentsOutside
          ? "Attention Needed — High Indoor Emission Risk"
          : undefined,
      actions: [
        {
          title: "Cover pots & reduce high-smoke oil frying",
          detail: "Use lids when boiling/simmering and keep doors to bedrooms closed during tadka or high-heat frying.",
          tier: "free",
          benefit: "Cuts acute indoor PM2.5 and NO₂ spikes during meal prep.",
          limitation: "Reduces peak smoke but does not replace proper exhaust ventilation.",
        },
        {
          title: "Run outdoor-vented kitchen exhaust every cooking session",
          detail: profile.indoor.hasKitchenExhaust
            ? "Turn on the chimney/exhaust fan before lighting the stove and keep it on 10 minutes afterward."
            : "Install or use an exhaust fan that vents directly outdoors (avoid recirculating-only hoods without ducting).",
          tier: "low_cost",
          benefit: "Captures combustion gases and cooking aerosols before they spread indoors.",
          limitation: "Make-up air still enters from other rooms; keep adjacent bedroom doors shut.",
        },
        {
          title: "Adopt electric / induction cooking where practical",
          detail: "Shift tea, boiling, or daily staples to an induction cooktop to eliminate indoor combustion NO₂.",
          tier: "advanced",
          benefit: "Removes direct indoor gas/biomass combustion byproducts.",
          limitation: "Depends on household electricity reliability and cookware compatibility.",
        },
      ],
    },
    {
      room: "living_room",
      title: "Living Room & Entryway",
      actions: [
        {
          title: "Eliminate indoor smoke sources (incense, coils, smoking)",
          detail: "Avoid agarbatti/dhoop, mosquito coils, candles, and indoor tobacco smoke during poor-air months.",
          tier: "free",
          benefit: "Removes one of the largest controllable indoor PM2.5 sources immediately.",
          limitation: "Cultural or mosquito-control alternatives (nets/window mesh) may be needed.",
        },
        {
          title: "Keep outdoor footwear at the entrance & use door mats",
          detail: "Remove shoes at the entryway and vacuum/wash doormats weekly so outdoor road dust stays outside.",
          tier: "free",
          benefit: "Cuts tracked-in coarse dust and heavy-metal road particles.",
          limitation: "Targets tracked-in dust rather than airborne infiltration.",
        },
        {
          title: "Scheduled HEPA cleaning in main family gathering area",
          detail: "Run a mechanical HEPA unit sized for the living room during evening family hours; avoid ozone ionizers.",
          tier: "advanced",
          benefit: "Lowers particulate exposure when all family members gather in the evening.",
          limitation: "Open-plan living areas require higher CADR units or localized placement near seating.",
        },
      ],
    },
  ];
}
