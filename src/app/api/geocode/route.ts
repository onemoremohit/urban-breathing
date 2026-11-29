import { NextRequest, NextResponse } from "next/server";
import { OpenMeteoProvider } from "@/lib/providers/openmeteo";
import { CURATED_INDIAN_CITIES } from "@/lib/personas/presets";

const geocoder = new OpenMeteoProvider();

export async function GET(req: NextRequest) {
  const query = req.nextUrl.searchParams.get("q")?.trim() ?? "";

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
  } catch {
    return NextResponse.json({ results: localMatches, source: "curated-fallback" });
  }
}
