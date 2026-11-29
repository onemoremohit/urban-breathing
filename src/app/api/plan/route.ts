import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import type { AirQualityBundle, HouseholdProfile } from "@/types/domain";
import { buildDeterministicDailyPlan } from "@/lib/engine/planner";
import { enhanceDailyPlanWithGemini } from "@/lib/ai/gemini-service";

const PlanRequestSchema = z.object({
  profile: z.record(z.unknown()),
  airQuality: z.record(z.unknown()),
  useAi: z.boolean().optional().default(true),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = PlanRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid plan request payload" }, { status: 400 });
    }

    const profile = parsed.data.profile as unknown as HouseholdProfile;
    const airQuality = parsed.data.airQuality as unknown as AirQualityBundle;

    const deterministicPlan = buildDeterministicDailyPlan(profile, airQuality);

    if (!parsed.data.useAi) {
      return NextResponse.json(deterministicPlan);
    }

    const enhancedPlan = await enhanceDailyPlanWithGemini(profile, airQuality, deterministicPlan);
    return NextResponse.json(enhancedPlan);
  } catch {
    return NextResponse.json({ error: "Failed to generate daily plan" }, { status: 500 });
  }
}
