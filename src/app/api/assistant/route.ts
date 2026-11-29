import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import type { AirQualityBundle, HouseholdProfile, LanguageCode } from "@/types/domain";
import { askUrbanBreathingAssistant } from "@/lib/ai/gemini-service";

const AssistantRequestSchema = z.object({
  question: z.string().min(1).max(1500),
  history: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        text: z.string(),
      })
    )
    .optional()
    .default([]),
  profile: z.record(z.unknown()),
  airQuality: z.record(z.unknown()),
  language: z.enum(["en", "hi"]).optional().default("en"),
});

export async function POST(req: NextRequest) {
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
    return NextResponse.json({ error: "Assistant request failed" }, { status: 500 });
  }
}
