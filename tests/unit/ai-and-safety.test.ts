import { describe, expect, it } from "vitest";
import {
  askUrbanBreathingAssistant,
  DEFAULT_GEMINI_MODEL,
  extractAndParseJson,
  FALLBACK_GEMINI_MODELS,
  GeminiPlanRefinementSchema,
  VERIFIED_SECONDARY_GEMINI_MODEL,
} from "@/lib/ai/gemini-service";
import { enforceSafetyLanguage } from "@/lib/engine/safety";
import { TRANSLATIONS } from "@/lib/i18n/translations";
import { createProfileFromPreset, CURATED_INDIAN_CITIES } from "@/lib/personas/presets";
import { buildDemoSmogBundle } from "@/lib/demo/demo-fixtures";
import { checkRateLimit, resetRateLimiterForTests } from "@/lib/security/rate-limit";
import { redactSecrets } from "@/lib/providers/http";

describe("Gemini Schema Validation & Safety Guardrails", () => {
  it("validates well-formed Gemini refinement JSON and strips markdown fences", () => {
    const fenced = `\`\`\`json
    {
      "greeting": "Good morning! Delhi has high PM2.5 today.",
      "dailySummary": "Your household should keep outdoor exertion low today.",
      "explanation": "Grounded in CPCB PM2.5 readings.",
      "personalizedTipsByCardId": {
        "card-1": { "what": "Move play indoors", "how": "Play board games", "why": "High PM2.5" }
      }
    }
    \`\`\``;

    const parsed = extractAndParseJson(fenced);
    const check = GeminiPlanRefinementSchema.safeParse(parsed);
    expect(check.success).toBe(true);
  });

  it("rejects malformed Gemini JSON cleanly", () => {
    const bad = { greeting: "Hi", dailySummary: "Too short" };
    const check = GeminiPlanRefinementSchema.safeParse(bad);
    expect(check.success).toBe(false);
  });

  it("neutralizes unsafe 'completely safe' or '100% protection' language", () => {
    const raw = "Opening windows at 2 PM is completely safe and gives 100% protection.";
    const safe = enforceSafetyLanguage(raw);
    expect(safe.toLowerCase()).not.toContain("completely safe");
    expect(safe.toLowerCase()).not.toContain("100% protection");
  });

  it("provides full English and Hindi translation dictionaries", () => {
    expect(TRANSLATIONS.en.nav.home).toBe("Home");
    expect(TRANSLATIONS.hi.nav.home).toBe("होम");
    expect(TRANSLATIONS.hi.nav.dailyPlan).toBe("मेरी दैनिक योजना");
  });

  it("prefers verified gemini-3.5-flash-lite primary with deterministic fallback when key is missing", async () => {
    expect(DEFAULT_GEMINI_MODEL).toBe("gemini-3.5-flash-lite");
    expect(VERIFIED_SECONDARY_GEMINI_MODEL).toBe("gemini-3.5-flash-lite");
    expect(FALLBACK_GEMINI_MODELS).toEqual(["gemini-3.5-flash-lite"]);

    const prevKey = process.env.GEMINI_API_KEY;
    delete process.env.GEMINI_API_KEY;
    try {
      const delhi = CURATED_INDIAN_CITIES[0];
      const res = await askUrbanBreathingAssistant({
        question: "When should I open my windows?",
        history: [],
        profile: createProfileFromPreset("multi_generational", delhi),
        airQuality: buildDemoSmogBundle(delhi),
        language: "en",
      });
      expect(res.aiEnhanced).toBe(false);
      expect(res.answer).toContain("Deterministic Guidance Mode");
    } finally {
      if (prevKey !== undefined) process.env.GEMINI_API_KEY = prevKey;
    }
  });

  it("enforces per-IP rate limiting and redacts API secrets in logs", () => {
    resetRateLimiterForTests();
    const r1 = checkRateLimit("test-ip", 2, 60_000, 1000);
    const r2 = checkRateLimit("test-ip", 2, 60_000, 1000);
    const r3 = checkRateLimit("test-ip", 2, 60_000, 1000);
    expect(r1.allowed).toBe(true);
    expect(r2.allowed).toBe(true);
    expect(r3.allowed).toBe(false);

    const leaked = "https://api.data.gov.in/resource/x?api-key=secret12345&format=json";
    expect(redactSecrets(leaked)).not.toContain("secret12345");
    expect(redactSecrets(leaked)).toContain("api-key=[REDACTED]");
  });
});
