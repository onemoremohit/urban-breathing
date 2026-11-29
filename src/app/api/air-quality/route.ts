import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { AirQualityService } from "@/lib/providers/air-quality-service";
import { CURATED_INDIAN_CITIES } from "@/lib/personas/presets";

const QuerySchema = z.object({
  city: z.string().min(1).max(100),
  state: z.string().max(100).optional(),
  lat: z.coerce.number().min(-90).max(90),
  lon: z.coerce.number().min(-180).max(180),
  refresh: z.enum(["true", "false"]).optional(),
});

const aqService = new AirQualityService();

export async function GET(req: NextRequest) {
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
      { error: "Invalid location parameters", details: parsed.error.flatten() },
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
}
