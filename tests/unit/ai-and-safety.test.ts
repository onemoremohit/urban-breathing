import { describe, expect, it } from "vitest";
import {
  extractAndParseJson,
  GeminiPlanRefinementSchema,
} from "@/lib/ai/gemini-service";
import { enforceSafetyLanguage } from "@/lib/engine/safety";
import { TRANSLATIONS } from "@/lib/i18n/translations";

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
});
