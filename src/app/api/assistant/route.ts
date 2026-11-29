import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { askUrbanBreathingAssistant } from "@/lib/ai/gemini-service";
import { logServerEvent } from "@/lib/providers/http";
import {
  AirQualityBundleSchema,
  HouseholdProfileSchema,
  toErrorMessage,
} from "@/lib/security/api-schemas";
import { checkRateLimit, getClientIp, isPayloadTooLarge } from "@/lib/security/rate-limit";

/** Zod schema for validating incoming assistant request payloads. */
const AssistantRequestSchema = z.object({
  question: z.string().trim().min(1).max(1000),
  history: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        text: z.string().max(1500),
      })
    )
    .max(12)
    .optional()
    .default([]),
  profile: HouseholdProfileSchema,
  airQuality: AirQualityBundleSchema,
  language: z.enum(["en", "hi"]).optional().default("en"),
});

/**
 * POST /api/assistant
 * Answers bilingual household air-quality questions grounded in live observations
 * using Gemini AI with deterministic safety fallback.
 */
export async function POST(req: NextRequest) {
  if (isPayloadTooLarge(req, 128 * 1024)) {
    return NextResponse.json({ error: "Request payload too large" }, { status: 413 });
  }

  const rl = checkRateLimit(`assistant:${getClientIp(req)}`, 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many assistant requests. Please wait a moment and try again." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
    );
  }

  try {
    const body: unknown = await req.json();
    const parsed = AssistantRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid assistant payload" }, { status: 400 });
    }

    const result = await askUrbanBreathingAssistant({
      question: parsed.data.question,
      history: parsed.data.history,
      profile: parsed.data.profile,
      airQuality: parsed.data.airQuality,
      language: parsed.data.language,
    });

    return NextResponse.json(result);
  } catch (err) {
    logServerEvent("error", "assistant_route_error", {
      error: toErrorMessage(err, "Assistant error"),
    });
    return NextResponse.json({ error: "Assistant request failed safely." }, { status: 500 });
  }
}
