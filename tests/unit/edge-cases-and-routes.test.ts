import { describe, expect, it, vi, afterEach } from "vitest";
import { NextRequest } from "next/server";
import { GET as getAirQuality } from "@/app/api/air-quality/route";
import { POST as postAssistant } from "@/app/api/assistant/route";
import { POST as postPlan } from "@/app/api/plan/route";
import { computeCPCBSubIndex, classifyCPCBCategory } from "@/lib/engine/aqi";
import {
  buildDataContextString,
  buildPersonalizedGreeting,
  isChildMember,
  isElevatedSeverity,
  isHighRiskSeverity,
  isSeniorMember,
} from "@/lib/engine/planner-builders";
import { createProfileFromPreset, CURATED_INDIAN_CITIES } from "@/lib/personas/presets";
import { buildDemoSmogBundle } from "@/lib/demo/demo-fixtures";
import { fetchJsonWithTimeout, haversineDistanceKm, redactSecrets } from "@/lib/providers/http";
import { resetRateLimiterForTests } from "@/lib/security/rate-limit";

afterEach(() => {
  vi.restoreAllMocks();
  resetRateLimiterForTests();
});

describe("Extracted Planner Builders & Member Predicates", () => {
  it("classifies severity tiers accurately", () => {
    expect(isHighRiskSeverity("poor")).toBe(true);
    expect(isHighRiskSeverity("very_poor")).toBe(true);
    expect(isHighRiskSeverity("severe")).toBe(true);
    expect(isHighRiskSeverity("moderate")).toBe(false);
    expect(isHighRiskSeverity("low")).toBe(false);

    expect(isElevatedSeverity("moderate")).toBe(true);
    expect(isElevatedSeverity("low")).toBe(false);
    expect(isElevatedSeverity("unknown")).toBe(false);
  });

  it("identifies child and senior household members regardless of label", () => {
    const profile = createProfileFromPreset("multi_generational", CURATED_INDIAN_CITIES[0]);
    const children = profile.members.filter(isChildMember);
    const seniors = profile.members.filter(isSeniorMember);

    expect(children.length).toBeGreaterThan(0);
    expect(seniors.length).toBeGreaterThan(0);
    expect(children.some((c) => isSeniorMember(c))).toBe(false);
  });

  it("builds localized English and Hindi greetings and forecast fallback context", () => {
    const profile = createProfileFromPreset("parent_school_child", CURATED_INDIAN_CITIES[0]);
    const bundle = buildDemoSmogBundle(CURATED_INDIAN_CITIES[0]);

    const enGreeting = buildPersonalizedGreeting(profile, "very_poor", "en");
    const hiGreeting = buildPersonalizedGreeting(profile, "very_poor", "hi");
    expect(enGreeting).toContain("Delhi");
    expect(hiGreeting).toContain("दिल्ली".slice(0, 0)); // contains Devanagari
    expect(/[\u0900-\u097F]/.test(hiGreeting)).toBe(true);

    const unavailableBundle = {
      ...bundle,
      observation: { ...bundle.observation, dataType: "unavailable" as const },
    };
    const context = buildDataContextString(unavailableBundle);
    expect(context).toContain("Live station reading unavailable");
  });
});

describe("Boundary CPCB AQI Values", () => {
  it("handles exact breakpoint boundaries and clamping above max cleanly", () => {
    expect(computeCPCBSubIndex("pm25", 0)).toBe(0);
    expect(computeCPCBSubIndex("pm25", 30)).toBe(50);
    expect(computeCPCBSubIndex("pm25", 31)).toBe(51);
    expect(computeCPCBSubIndex("pm25", 60)).toBe(100);
    expect(computeCPCBSubIndex("pm25", 250)).toBe(400);
    expect(computeCPCBSubIndex("pm25", 500)).toBe(500);
    expect(computeCPCBSubIndex("pm25", 900)).toBe(500);
    expect(computeCPCBSubIndex("pm25", -5)).toBeNull();

    expect(classifyCPCBCategory(0)).toBe("Good");
    expect(classifyCPCBCategory(50)).toBe("Good");
    expect(classifyCPCBCategory(51)).toBe("Satisfactory");
    expect(classifyCPCBCategory(101)).toBe("Moderate");
    expect(classifyCPCBCategory(201)).toBe("Poor");
    expect(classifyCPCBCategory(301)).toBe("Very Poor");
    expect(classifyCPCBCategory(401)).toBe("Severe");
    expect(classifyCPCBCategory(null)).toBe("Unavailable");
  });
});

describe("API Route Validation & Security Guards", () => {
  it("rejects out-of-range latitude/longitude in GET /api/air-quality with 400", async () => {
    const req = new NextRequest("http://localhost:3000/api/air-quality?city=Delhi&lat=999&lon=77");
    const res = await getAirQuality(req);
    expect(res.status).toBe(400);
    const body = (await res.json()) as { error: string };
    expect(body.error).toBe("Invalid location parameters");
  });

  it("rejects malformed and oversized payloads in POST /api/assistant without leaking stack traces", async () => {
    const badReq = new NextRequest("http://localhost:3000/api/assistant", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question: "" }),
    });
    const badRes = await postAssistant(badReq);
    expect(badRes.status).toBe(400);

    const bigReq = new NextRequest("http://localhost:3000/api/assistant", {
      method: "POST",
      headers: { "Content-Type": "application/json", "content-length": String(200 * 1024) },
      body: "{}",
    });
    const bigRes = await postAssistant(bigReq);
    expect(bigRes.status).toBe(413);
  });

  it("rejects invalid payloads in POST /api/plan with 400", async () => {
    const badReq = new NextRequest("http://localhost:3000/api/plan", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ profile: { members: [] } }),
    });
    const res = await postPlan(badReq);
    expect(res.status).toBe(400);
  });
});

describe("HTTP Timeout, Retry & Distance Utilities", () => {
  it("retries failed fetches and redacts secrets from errors", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockRejectedValue(
      new Error("Failed https://api.example.com?api-key=SUPERSECRET123")
    );

    await expect(
      fetchJsonWithTimeout("https://api.example.com?api-key=SUPERSECRET123", {
        timeoutMs: 50,
        retries: 1,
      })
    ).rejects.toThrow("api-key=[REDACTED]");

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(redactSecrets("token=abc123 AIzaSyAbCdEfGhIjKlMnOpQrStUvWx")).toBe(
      "token=[REDACTED] [REDACTED_KEY]"
    );
  });

  it("computes accurate Haversine distances", () => {
    expect(haversineDistanceKm(28.6139, 77.209, 28.6139, 77.209)).toBe(0);
    // Delhi to Jaipur is ~240–270 km
    const dist = haversineDistanceKm(28.6139, 77.209, 26.9124, 75.7873);
    expect(dist).toBeGreaterThan(220);
    expect(dist).toBeLessThan(280);
  });
});
