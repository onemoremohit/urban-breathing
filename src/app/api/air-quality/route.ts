import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { AirQualityService } from "@/lib/providers/air-quality-service";
import { logServerEvent } from "@/lib/providers/http";
import { CURATED_INDIAN_CITIES } from "@/lib/personas/presets";
import { toErrorMessage } from "@/lib/security/api-schemas";
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit";

const QuerySchema = z.object({
  city: z.string().trim().min(1).max(100),
  state: z.string().trim().max(100).optional(),
  lat: z.coerce.number().min(-90).max(90),
  lon: z.coerce.number().min(-180).max(180),
  refresh: z.enum(["true", "false"]).optional(),
});

const aqService = new AirQualityService();

/**
 * GET /api/air-quality
 * Aggregates live CPCB/WAQI/OpenAQ station observations with Open-Meteo hourly forecasts
 * and Clean-Air Windows for a validated coordinate pair.
 */
export async function GET(req: NextRequest) {
  const rl = checkRateLimit(`aq:${getClientIp(req)}`, 40, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many air quality requests. Please wait briefly." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
    );
  }

  try {
    const sp = req.nextUrl.searchParams;
    const fallbackCity = CURATED_INDIAN_CITIES[0];

    const parsed = QuerySchema.safeParse({
      city: sp.get("city") ?? fallbackCity.city,
      state: sp.get("state") ?? fallbackCity.state,
      lat: sp.get("lat") ?? fallbackCity.latitude,
      lon: sp.get("lon") ?? fallbackCity.longitude,
      refresh: sp.get("refresh") ?? "false",
    });

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid location parameters" },
        { status: 400 }
      );
    }

    const bundle = await aqService.getAirQuality(
      {
        city: parsed.data.city,
        state: parsed.data.state ?? "India",
        country: "India",
        latitude: parsed.data.lat,
        longitude: parsed.data.lon,
        timezone: "Asia/Kolkata",
      },
      parsed.data.refresh === "true"
    );

    return NextResponse.json(bundle);
  } catch (err) {
    logServerEvent("error", "air_quality_route_error", {
      error: toErrorMessage(err, "Air quality route error"),
    });
    return NextResponse.json(
      { error: "Unable to retrieve air quality data right now." },
      { status: 500 }
    );
  }
}
