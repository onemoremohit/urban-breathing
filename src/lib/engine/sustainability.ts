import type {
  HouseholdProfile,
  SustainableAlternative,
} from "@/types/domain";
import type { PollutionSeverityTier } from "@/lib/engine/aqi";

/**
 * Documented India-specific GHG emission benchmarks (WRI India / India GHG Program & LCA benchmarks):
 * - Average petrol/diesel passenger car (India mid/small mix): ~0.145 kg CO2e / vehicle-km
 * - Urban Metro Rail (India grid LCA benchmark): ~0.025 kg CO2e / passenger-km
 * - Intracity Bus (WRI India SRTU benchmark): ~0.0152 kg CO2e / passenger-km
 * - Carpool (2 people sharing 1 car): splits vehicle-km emissions (~0.0725 kg CO2e / passenger-km)
 * - Fuel savings estimate (India urban driving ~14 km/L, petrol ~₹100/L fallback estimate, clearly labeled as user-adjustable)
 */
export const INDIA_EMISSION_FACTORS = {
  carPerKmKg: 0.145,
  metroPerPaxKmKg: 0.025,
  busPerPaxKmKg: 0.0152,
  carpool2PerPaxKmKg: 0.0725,
  avgCarMileageKmPerLitre: 14,
  indicativeFuelPriceInrPerLitre: 100,
  lpgVsBiomassNote:
    "Transitioning from solid biomass to LPG/electric significantly cuts indoor PM2.5 and black carbon; exact CO2e depends on fuel mix and stove efficiency, so numerical CO2e is only shown for documented transport shifts.",
};

export interface TransportImpactInput {
  carTripsReplacedPerWeek: number;
  oneWayDistanceKm: number;
  replacementMode: "metro" | "bus" | "carpool" | "wfh";
  fuelPriceInrPerLitre?: number;
}

export interface TransportImpactOutput {
  weeklyDistanceKm: number;
  monthlyCo2AvoidedKg: number;
  annualCo2AvoidedKg: number;
  annualFuelLitresSaved: number;
  annualEstimatedSavingsInr: number;
  assumptions: string[];
  exposureCaveat: string;
}

export function calculateTransportImpact(input: TransportImpactInput): TransportImpactOutput {
  const trips = Math.max(0, Math.min(30, input.carTripsReplacedPerWeek));
  const dist = Math.max(0, Math.min(150, input.oneWayDistanceKm));
  const fuelPrice = input.fuelPriceInrPerLitre ?? INDIA_EMISSION_FACTORS.indicativeFuelPriceInrPerLitre;

  const weeklyDistanceKm = Math.round(trips * dist * 10) / 10;
  const monthlyKm = weeklyDistanceKm * 4.33;
  const annualKm = weeklyDistanceKm * 52;

  const replacementFactor =
    input.replacementMode === "metro"
      ? INDIA_EMISSION_FACTORS.metroPerPaxKmKg
      : input.replacementMode === "bus"
      ? INDIA_EMISSION_FACTORS.busPerPaxKmKg
      : input.replacementMode === "carpool"
      ? INDIA_EMISSION_FACTORS.carpool2PerPaxKmKg
      : 0; // WFH eliminates tailpipe commute travel

  const netSavingsPerKm = Math.max(0, INDIA_EMISSION_FACTORS.carPerKmKg - replacementFactor);
  const monthlyCo2AvoidedKg = Math.round(monthlyKm * netSavingsPerKm * 10) / 10;
  const annualCo2AvoidedKg = Math.round(annualKm * netSavingsPerKm * 10) / 10;

  const fuelFactor = input.replacementMode === "carpool" ? 0.5 : 1.0;
  const annualFuelLitresSaved =
    Math.round(((annualKm / INDIA_EMISSION_FACTORS.avgCarMileageKmPerLitre) * fuelFactor) * 10) / 10;
  const annualEstimatedSavingsInr = Math.round(annualFuelLitresSaved * fuelPrice);

  return {
    weeklyDistanceKm,
    monthlyCo2AvoidedKg,
    annualCo2AvoidedKg,
    annualFuelLitresSaved,
    annualEstimatedSavingsInr,
    assumptions: [
      `Baseline passenger car factor: ${INDIA_EMISSION_FACTORS.carPerKmKg} kg CO₂e/km (India GHG Program / WRI India mid-range estimate).`,
      input.replacementMode === "metro"
        ? `Metro rail factor: ${INDIA_EMISSION_FACTORS.metroPerPaxKmKg} kg CO₂e/pax-km (Indian urban rail grid LCA benchmark).`
        : input.replacementMode === "bus"
        ? `Intracity bus factor: ${INDIA_EMISSION_FACTORS.busPerPaxKmKg} kg CO₂e/pax-km (WRI India SRTU benchmark).`
        : input.replacementMode === "carpool"
        ? `2-person carpool splits car emissions: ${INDIA_EMISSION_FACTORS.carpool2PerPaxKmKg} kg CO₂e/pax-km.`
        : "Remote work eliminates the motorized commute trip (excluding minor home electricity variance).",
      `Fuel cost estimate assumes ${INDIA_EMISSION_FACTORS.avgCarMileageKmPerLitre} km/L urban efficiency and ₹${fuelPrice}/L.`,
    ],
    exposureCaveat:
      "Important: Emissions avoided (CO₂e) and personal pollution exposure are separate. Public transit reduces per-person road emissions, while your personal inhaled dose depends on station/bus ventilation, route traffic, and mask fit.",
  };
}

export function getPersonalizedSustainableAlternatives(
  profile: HouseholdProfile,
  severity: PollutionSeverityTier
): SustainableAlternative[] {
  const hasWorker = profile.members.some((m) => m.role === "working_professional");
  const hasChild = profile.members.some((m) => m.ageGroup.startsWith("child") || m.role === "child");
  const hasSenior = profile.members.some((m) => m.ageGroup === "senior_60_plus" || m.role === "senior_citizen");
  const canWalkCycleSafely = severity === "low" || severity === "moderate";

  const list: SustainableAlternative[] = [];

  if (hasWorker) {
    list.push({
      id: "alt-metro-commute",
      domain: "transport",
      title: "Replace 1–2 weekly solo car/two-wheeler commutes with Metro or AC Bus",
      suitableForRoles: ["working_professional"],
      currentBehavior: "Daily solo motorised commuting during office peak hours.",
      suggestedAlternative: "Shift even 2 one-way trips per week to metro or intracity bus when routes connect.",
      whySuitable: "Ideal for working professionals with predictable office corridors and willingness to try transit.",
      implementationSteps: [
        "Map the nearest metro/bus feeder stop and test the route on one non-urgent workday.",
        "Use an e-rickshaw or shared feeder for last-mile gaps during poor air days.",
        "Track fuel saved and weekly CO₂e avoided in the Household Impact Calculator.",
      ],
      approximateCost: "Usually saves money compared to solo fuel + parking costs.",
      practicalDifficulties: ["Last-mile connectivity", "Peak-hour crowding", "Slightly longer door-to-door time"],
      environmentalBenefit: "Cuts per-km transport CO₂e by ~80%+ per shifted car trip.",
      limitations: "Does not automatically reduce personal exposure if transit stations are unenclosed or beside heavy traffic.",
      calculableImpactKey: "metro_replace",
    });
  }

  if (hasChild) {
    list.push({
      id: "alt-school-carpool",
      domain: "transport",
      title: "Coordinate shared school transport or neighbourhood carpool",
      suitableForRoles: ["parent", "child"],
      currentBehavior: "Individual family drop-offs and pickups at school gates.",
      suggestedAlternative: "Use the school bus or rotate a 2–3 family carpool for nearby classmates.",
      whySuitable: "Reduces school-gate idling congestion right where children walk and wait.",
      implementationSteps: [
        "Connect with 1–2 parents in your apartment or lane attending the same school.",
        "Agree on a morning pickup rotation and turn engines off while waiting at gates.",
      ],
      approximateCost: "Free (splits fuel expenses across families).",
      practicalDifficulties: ["Different after-school timings", "Coordination during exams"],
      environmentalBenefit: "Eliminates duplicate daily school runs and reduces school-zone idling exhaust.",
      limitations: "Requires schedule alignment across families.",
      calculableImpactKey: "carpool",
    });
  }

  if (hasSenior) {
    list.push({
      id: "alt-senior-errands",
      domain: "transport",
      title: "Batch errands & use neighbourhood delivery on poor-air days",
      suitableForRoles: ["senior_citizen", "other"],
      currentBehavior: "Frequent short trips for groceries, pharmacy, or bank visits.",
      suggestedAlternative: "Consolidate errands into one trip during a cleaner-air window or use local doorstep delivery.",
      whySuitable: "Protects older adults from repeated roadside dust & exhaust exposure while cutting short cold-start trips.",
      implementationSteps: [
        "Keep a shared household weekly shopping list so family members pick up items on existing commutes.",
        "Use local neighbourhood kirana/pharmacy delivery during Poor/Severe air days.",
      ],
      approximateCost: "Free to ₹20–40 delivery fee.",
      practicalDifficulties: ["Preference for inspecting fresh produce personally"],
      environmentalBenefit: "Avoids high-emission cold-start short vehicle trips.",
      limitations: "If delivery uses petrol two-wheelers without batching, emissions benefit is smaller unless bundled.",
    });
  }

  if (canWalkCycleSafely) {
    list.push({
      id: "alt-short-walk-cycle",
      domain: "transport",
      title: "Walk or cycle short errands (<2 km) during lower-pollution windows",
      suitableForRoles: ["working_professional", "parent", "other"],
      currentBehavior: "Using a scooter or car for short 1–2 km neighbourhood errands.",
      suggestedAlternative: "Walk or cycle along quiet interior lanes only when air quality is Good/Satisfactory/Moderate.",
      whySuitable: "Air quality is currently within levels where brief low-intensity walking on low-traffic lanes is reasonable.",
      implementationSteps: [
        "Pick interior residential lanes rather than main arterial roads.",
        "Pause this habit whenever local PM2.5 rises into Poor/Severe territory.",
      ],
      approximateCost: "Free",
      practicalDifficulties: ["Heat, rain, or sudden winter smog spikes"],
      environmentalBenefit: "Zero tailpipe emissions for short neighbourhood trips.",
      limitations: "Never recommended during Poor, Very Poor, or Severe pollution periods.",
    });
  }

  // Household practices (always applicable)
  list.push({
    id: "alt-no-waste-burning",
    domain: "household",
    title: "Zero leaf/waste burning & wet-waste segregation",
    suitableForRoles: ["parent", "working_professional", "senior_citizen", "other"],
    currentBehavior: "Mixed household waste or dry garden leaves burned in winter.",
    suggestedAlternative: "Segregate wet/dry waste, compost garden leaves locally, and report open burning to municipal helplines.",
    whySuitable: "Open biomass and plastic burning are major hyper-local winter PM2.5 and toxic smoke triggers.",
    implementationSteps: [
      "Keep separate wet and dry bins at home.",
      "Coordinate with RWA/building staff to bag dry leaves for municipal composting instead of morning bonfires.",
    ],
    approximateCost: "Free",
    practicalDifficulties: ["Requires RWA/guard cooperation in winter nights"],
    environmentalBenefit: "Directly prevents toxic local particulate and dioxin smoke near homes.",
    limitations: "Qualitative environmental benefit — household action helps local micro-air, though regional AQI depends on city-wide adoption.",
  });

  list.push({
    id: "alt-cleaner-cooking",
    domain: "household",
    title: "Transition cooking steps toward induction / cleaner electric appliances",
    suitableForRoles: ["parent", "working_professional", "senior_citizen", "other"],
    currentBehavior: `Primary cooking using ${profile.indoor.cookingFuel.toUpperCase()}.`,
    suggestedAlternative:
      profile.indoor.cookingFuel === "biomass"
        ? "Adopt LPG or electric induction for primary indoor cooking."
        : "Use electric kettle, rice cooker, or single-burner induction for everyday boiling and reheating.",
    whySuitable: "Reduces indoor combustion NO₂ and ultrafine particles inside closed winter kitchens.",
    implementationSteps: [
      "Start by shifting morning tea, milk boiling, and water heating to electric appliances.",
      "Keep kitchen exhaust running whenever cooking on gas.",
    ],
    approximateCost: profile.indoor.cookingFuel === "biomass" ? "Moderate-cost (subsidy programs available)" : "Low-cost",
    practicalDifficulties: ["Power fluctuations or cookware adjustments"],
    environmentalBenefit: "Lowers household fossil gas/biomass use and sharply reduces indoor emissions.",
    limitations: "Qualitative CO₂e estimate varies with regional electricity grid mix.",
  });

  return list;
}
