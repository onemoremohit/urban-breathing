import { NextResponse } from "next/server";
import { getConfiguredGeminiModel, isGeminiConfigured } from "@/lib/ai/gemini-service";

/**
 * GET /api/health
 * Reports server readiness and boolean provider configuration status without exposing secrets.
 */
export async function GET() {
  return NextResponse.json({
    status: "ok",
    timestamp: new Date().toISOString(),
    providers: {
      gemini: {
        configured: isGeminiConfigured(),
        model: getConfiguredGeminiModel(),
      },
      cpcb: {
        configured: Boolean(process.env.CPCB_API_KEY?.trim()),
      },
      waqi: {
        configured: Boolean(process.env.WAQI_API_TOKEN?.trim()),
      },
      openaq: {
        configured: Boolean(process.env.OPENAQ_API_KEY?.trim()),
      },
      openMeteo: {
        configured: true,
        note: "Public non-commercial forecast & geocoding endpoint enabled",
      },
    },
  });
}
