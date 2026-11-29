import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import type { AirQualityBundle, HouseholdProfile } from "@/types/domain";
import { buildDeterministicDailyPlan } from "@/lib/engine/planner";
import { enhanceDailyPlanWithGemini } from "@/lib/ai/gemini-service";
import { checkRateLimit, getClientIp, isPayloadTooLarge } from "@/lib/security/rate-limit";

const PlanRequestSchema = z.object({
  profile: z.object({
    location: z.object({
      city: z.string().min(1).max(100),
      latitude: z.number().min(-90).max(90),
      longitude: z.number().min(-180).max(180),
    }).passthrough(),
    members: z.array(z.record(z.unknown())).max(15),
  }).passthrough(),
  airQuality: z.record(z.unknown()),
  useAi: z.boolean().optional().default(true),
});

export async function POST(req: NextRequest) {
  if (isPayloadTooLarge(req, 128 * 1024)) {
    return NextResponse.json({ error: "Request payload too large" }, { status: 413 });
  }

  const rl = checkRateLimit(`plan:${getClientIp(req)}`, 20, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many plan generation requests. Please wait a moment." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
    );
  }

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
    return NextResponse.json({ error: "Failed to generate daily plan safely." }, { status: 500 });
  }
}
