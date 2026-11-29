import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import type { AirQualityBundle, HouseholdProfile, LanguageCode } from "@/types/domain";
import { askUrbanBreathingAssistant } from "@/lib/ai/gemini-service";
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
  profile: z.object({
    location: z.object({
      city: z.string().min(1).max(100),
      state: z.string().max(100).optional(),
      latitude: z.number().min(-90).max(90),
      longitude: z.number().min(-180).max(180),
    }).passthrough(),
    members: z.array(z.object({
      id: z.string(),
      label: z.string(),
      ageGroup: z.string(),
      role: z.string(),
    }).passthrough()).max(15),
  }).passthrough(),
  airQuality: z.object({
    observation: z.object({ aqi: z.number().nullable() }).passthrough(),
  }).passthrough(),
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
    const body = await req.json();
    const parsed = AssistantRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid assistant payload" }, { status: 400 });
    }

    const result = await askUrbanBreathingAssistant({
      question: parsed.data.question,
      history: parsed.data.history,
      profile: parsed.data.profile as unknown as HouseholdProfile,
      airQuality: parsed.data.airQuality as unknown as AirQualityBundle,
      language: parsed.data.language as LanguageCode,
    });

    return NextResponse.json(result);
  } catch {
    return NextResponse.json({ error: "Assistant request failed safely." }, { status: 500 });
  }
}
