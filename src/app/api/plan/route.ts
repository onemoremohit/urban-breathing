import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { buildDeterministicDailyPlan } from "@/lib/engine/planner";
import { enhanceDailyPlanWithGemini } from "@/lib/ai/gemini-service";
import { logServerEvent } from "@/lib/providers/http";
import {
  AirQualityBundleSchema,
  HouseholdProfileSchema,
  toErrorMessage,
} from "@/lib/security/api-schemas";
import { checkRateLimit, getClientIp, isPayloadTooLarge } from "@/lib/security/rate-limit";

/** Zod schema for validating incoming plan generation payloads. */
const PlanRequestSchema = z.object({
  profile: HouseholdProfileSchema,
  airQuality: AirQualityBundleSchema,
  useAi: z.boolean().optional().default(true),
});

/**
 * POST /api/plan
 * Builds a personalized Morning–Night household action plan using deterministic
 * environmental rules optionally enhanced by Gemini AI.
 */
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
    const body: unknown = await req.json();
    const parsed = PlanRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid plan request payload" }, { status: 400 });
    }

    const { profile, airQuality, useAi } = parsed.data;
    const deterministicPlan = buildDeterministicDailyPlan(profile, airQuality);

    if (!useAi) {
      return NextResponse.json(deterministicPlan);
    }

    const enhancedPlan = await enhanceDailyPlanWithGemini(profile, airQuality, deterministicPlan);
    return NextResponse.json(enhancedPlan);
  } catch (err) {
    logServerEvent("error", "plan_route_error", {
      error: toErrorMessage(err, "Plan generation error"),
    });
    return NextResponse.json({ error: "Failed to generate daily plan safely." }, { status: 500 });
  }
}
