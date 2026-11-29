import { NextRequest, NextResponse } from "next/server";
import { OpenMeteoProvider } from "@/lib/providers/openmeteo";
import { logServerEvent } from "@/lib/providers/http";
import { CURATED_INDIAN_CITIES } from "@/lib/personas/presets";
import { toErrorMessage } from "@/lib/security/api-schemas";
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit";

const geocoder = new OpenMeteoProvider();

/**
 * GET /api/geocode
 * Searches Indian cities via Open-Meteo Geocoding with curated-city fallback
 * and per-IP rate limiting.
 */
export async function GET(req: NextRequest) {
  const rl = checkRateLimit(`geocode:${getClientIp(req)}`, 60, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many location searches. Please wait briefly." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
    );
  }

  const query = (req.nextUrl.searchParams.get("q")?.trim() ?? "").slice(0, 80);

  if (!query) {
    return NextResponse.json({ results: CURATED_INDIAN_CITIES, source: "curated" });
  }

  const localMatches = CURATED_INDIAN_CITIES.filter(
    (c) =>
      c.city.toLowerCase().includes(query.toLowerCase()) ||
      c.state.toLowerCase().includes(query.toLowerCase())
  );

  try {
    const remoteMatches = await geocoder.searchCities(query);
    if (remoteMatches.length > 0) {
      return NextResponse.json({ results: remoteMatches, source: "open-meteo-geocoding" });
    }
    return NextResponse.json({ results: localMatches, source: "curated-fallback" });
  } catch (err) {
    logServerEvent("warn", "geocode_fallback_curated", {
      error: toErrorMessage(err, "Geocode error"),
    });
    return NextResponse.json({ results: localMatches, source: "curated-fallback" });
  }
}
