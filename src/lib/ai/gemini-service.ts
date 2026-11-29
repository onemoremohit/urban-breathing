import { GoogleGenAI } from "@google/genai";
import { z } from "zod";
import type {
  AirQualityBundle,
  DailyPlanOutput,
  HouseholdProfile,
  LanguageCode,
} from "@/types/domain";
import { AI_SYSTEM_SAFETY_RULES, enforceSafetyLanguage } from "@/lib/engine/safety";
import { AUTHORITATIVE_SOURCES } from "@/lib/knowledge/sources";
import { logServerEvent } from "@/lib/providers/http";

export const DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite";
// Verified fallback if GEMINI_MODEL is explicitly overridden to another model (e.g. gemini-3.8-flash)
export const VERIFIED_SECONDARY_GEMINI_MODEL = "gemini-3.5-flash-lite";
export const FALLBACK_GEMINI_MODELS = [VERIFIED_SECONDARY_GEMINI_MODEL];

export const GeminiPlanRefinementSchema = z.object({
  greeting: z.string().min(5).max(400),
  dailySummary: z.string().min(10).max(600),
  explanation: z.string().min(10).max(800),
  personalizedTipsByCardId: z
    .record(
      z.object({
        what: z.string().min(5).max(300).optional(),
        how: z.string().min(5).max(400).optional(),
        why: z.string().min(5).max(400).optional(),
      })
    )
    .optional(),
});

export type GeminiPlanRefinement = z.infer<typeof GeminiPlanRefinementSchema>;

/** Returns true when a non-empty `GEMINI_API_KEY` is configured on the server. */
export function isGeminiConfigured(): boolean {
  return Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim().length > 0);
}

/** Returns the configured Gemini model identifier or {@link DEFAULT_GEMINI_MODEL}. */
export function getConfiguredGeminiModel(): string {
  return process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL;
}

function getClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({ apiKey });
}

function isTransientCapacityError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return (
    msg.includes("503") ||
    msg.includes("UNAVAILABLE") ||
    msg.includes("429") ||
    msg.includes("RESOURCE_EXHAUSTED") ||
    msg.includes("TIMEOUT")
  );
}

async function generateWithModelFallback(
  client: GoogleGenAI,
  contents: string,
  config: { responseMimeType?: string; temperature?: number }
): Promise<{ text: string; modelUsed: string; primaryModelNote?: string }> {
  const primary = getConfiguredGeminiModel();
  const candidates = [primary, ...FALLBACK_GEMINI_MODELS.filter((m) => m !== primary)];
  let primaryErrorMsg: string | undefined;

  for (let i = 0; i < candidates.length; i++) {
    const model = candidates[i];
    const maxAttempts = model === "gemini-3.5-flash-lite" ? 2 : 1;
    // Fast 4.5s timeout on non-default models to avoid blocking Vercel serverless functions
    const timeoutMs = model === "gemini-3.5-flash-lite" ? 8000 : 4500;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        const response = await Promise.race([
          client.models.generateContent({ model, contents, config }),
          new Promise<never>((_, rej) =>
            setTimeout(() => rej(new Error(`TIMEOUT_${timeoutMs}MS on ${model}`)), timeoutMs)
          ),
        ]);
        const text = response.text?.trim() ?? "";
        if (!text) throw new Error(`Empty response from ${model}`);
        return {
          text,
          modelUsed: model,
          primaryModelNote: i > 0 ? primaryErrorMsg : undefined,
        };
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        if (i === 0 && attempt === 1) {
          primaryErrorMsg = `${primary} returned transient error (${msg})`;
        }
        if (attempt < maxAttempts && isTransientCapacityError(err)) {
          await new Promise((r) => setTimeout(r, 400 * attempt));
          continue;
        }
        if (i < candidates.length - 1 && isTransientCapacityError(err)) {
          logServerEvent("warn", "gemini_model_fallback", { primary, next: candidates[i + 1] });
          break;
        }
        throw err;
      }
    }
  }
  throw new Error(primaryErrorMsg || "All Gemini models failed");
}

/**
 * Enhances the deterministic plan's wording, reasoning, and practical steps using Gemini,
 * while strictly validating the JSON schema and never letting AI alter safety thresholds
 * or invent pollutant numbers.
 */
export async function enhanceDailyPlanWithGemini(
  profile: HouseholdProfile,
  aq: AirQualityBundle,
  deterministicPlan: DailyPlanOutput
): Promise<DailyPlanOutput> {
  const client = getClient();
  if (!client) {
    return {
      ...deterministicPlan,
      aiEnhanced: false,
      aiUnavailableReason:
        "GEMINI_API_KEY is not configured on the server. Showing verified deterministic household plan.",
    };
  }

  try {
    const allCards = [
      ...deterministicPlan.morningPlan,
      ...deterministicPlan.afternoonPlan,
      ...deterministicPlan.eveningPlan,
      ...deterministicPlan.nightPlan,
    ];

    const compactContext = {
      language: profile.preferences.language,
      city: profile.location.city,
      members: profile.members.map((m) => ({
        label: m.label,
        ageGroup: m.ageGroup,
        role: m.role,
        routine: m.routine,
      })),
      indoor: {
        cookingFuel: profile.indoor.cookingFuel,
        hasKitchenExhaust: profile.indoor.hasKitchenExhaust,
        hasAirPurifier: profile.indoor.hasAirPurifier,
      },
      observation: {
        source: aq.observation.source,
        station: aq.observation.station,
        timestamp: aq.observation.timestamp,
        freshness: aq.freshness,
        aqi: aq.observation.aqi,
        aqiStandard: aq.observation.aqiStandard,
        category: aq.observation.category,
        pm25: aq.pollutants.pm25,
        pm10: aq.pollutants.pm10,
      },
      cleanAirWindows: aq.cleanAirWindows.slice(0, 2),
      cards: allCards.map((c) => ({
        id: c.id,
        title: c.title,
        what: c.what,
        how: c.how,
        why: c.why,
        cost: c.cost,
      })),
    };

    const prompt = `${AI_SYSTEM_SAFETY_RULES}

Respond strictly with valid JSON matching this shape:
{
  "greeting": "string",
  "dailySummary": "string",
  "explanation": "string",
  "personalizedTipsByCardId": {
    "<card_id>": { "what": "string", "how": "string", "why": "string" }
  }
}

Language required: ${profile.preferences.language === "hi" ? "Hindi (Devanagari script, clear everyday words)" : "English"}.
Only refine the wording of existing card IDs provided below; do not invent new metrics or medical advice.

Context JSON:
${JSON.stringify(compactContext)}`;

    const { text: rawText, modelUsed, primaryModelNote } = await generateWithModelFallback(client, prompt, {
      responseMimeType: "application/json",
      temperature: 0.3,
    });

    const parsedJson = extractAndParseJson(rawText);
    const validated = GeminiPlanRefinementSchema.safeParse(parsedJson);

    if (!validated.success) {
      logServerEvent("warn", "gemini_plan_schema_mismatch", {
        issues: validated.error.issues.length,
      });
      return {
        ...deterministicPlan,
        aiEnhanced: false,
        modelUsed,
        aiUnavailableReason: "AI response did not pass schema validation; deterministic plan preserved.",
      };
    }

    const tips = validated.data.personalizedTipsByCardId ?? {};
    const applyRefinement = (cards: DailyPlanOutput["morningPlan"]) =>
      cards.map((card) => {
        const ref = tips[card.id];
        if (!ref) return card;
        return {
          ...card,
          what: ref.what ? enforceSafetyLanguage(ref.what) : card.what,
          how: ref.how ? enforceSafetyLanguage(ref.how) : card.how,
          why: ref.why ? enforceSafetyLanguage(ref.why) : card.why,
        };
      });

    const morningPlan = applyRefinement(deterministicPlan.morningPlan);
    const afternoonPlan = applyRefinement(deterministicPlan.afternoonPlan);
    const eveningPlan = applyRefinement(deterministicPlan.eveningPlan);
    const nightPlan = applyRefinement(deterministicPlan.nightPlan);

    const priorityIds = new Set(deterministicPlan.priorityActions.map((p) => p.id));
    const priorityActions = [...morningPlan, ...afternoonPlan, ...eveningPlan, ...nightPlan].filter((c) =>
      priorityIds.has(c.id)
    );

    return {
      ...deterministicPlan,
      aiEnhanced: true,
      modelUsed,
      ...(primaryModelNote ? { aiUnavailableReason: primaryModelNote } : {}),
      greeting: enforceSafetyLanguage(validated.data.greeting),
      dailySummary: enforceSafetyLanguage(validated.data.dailySummary),
      priorityActions: priorityActions.length > 0 ? priorityActions : deterministicPlan.priorityActions,
      morningPlan,
      afternoonPlan,
      eveningPlan,
      nightPlan,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Gemini API error";
    logServerEvent("warn", "gemini_plan_failed", { error: msg });
    return {
      ...deterministicPlan,
      aiEnhanced: false,
      aiUnavailableReason: `AI personalization temporarily unavailable (${msg}). Deterministic plan active.`,
    };
  }
}

/**
 * Answers a household air-quality question grounded in live observations and profile context,
 * using Gemini AI with automatic safety language enforcement and deterministic fallback.
 */
export async function askUrbanBreathingAssistant(params: {
  question: string;
  history: Array<{ role: "user" | "assistant"; text: string }>;
  profile: HouseholdProfile;
  airQuality: AirQualityBundle;
  language: LanguageCode;
}): Promise<{ answer: string; aiEnhanced: boolean; modelUsed?: string; errorReason?: string }> {
  const client = getClient();
  if (!client) {
    return {
      answer: buildDeterministicAssistantFallback(params.question, params.profile, params.airQuality, params.language),
      aiEnhanced: false,
      errorReason: "GEMINI_API_KEY not configured on server.",
    };
  }

  try {
    const knowledgeSummary = AUTHORITATIVE_SOURCES.map(
      (s) => `- ${s.organization}: ${s.title} (${s.url}) — ${s.summary}`
    ).join("\n");

    const systemContext = `${AI_SYSTEM_SAFETY_RULES}

Authoritative References:
${knowledgeSummary}

Current Household Context:
${JSON.stringify({
  location: params.profile.location,
  members: params.profile.members,
  indoor: params.profile.indoor,
  preferences: params.profile.preferences,
})}

Current Air Quality Context:
${JSON.stringify({
  observation: params.airQuality.observation,
  freshness: params.airQuality.freshness,
  pollutants: params.airQuality.pollutants,
  cleanAirWindows: params.airQuality.cleanAirWindows,
  forecastFirst8Hours: params.airQuality.forecast.hours.slice(0, 8),
})}

Language required: ${params.language === "hi" ? "Hindi (Devanagari script, easy everyday words)" : "English"}.
Structure your reply clearly with:
1. Direct answer grounded in the exact city, household members, and data above.
2. Practical steps tailored to their routine and budget.
3. Data/source & limitation note.`;

    const recentHistory = params.history
      .slice(-6)
      .map((h) => `${h.role === "user" ? "User" : "Assistant"}: ${h.text}`)
      .join("\n");

    const fullPrompt = `${systemContext}\n\nRecent Conversation:\n${recentHistory}\n\nUser Question: ${params.question}`;

    const { text, modelUsed, primaryModelNote } = await generateWithModelFallback(
      client,
      fullPrompt,
      { temperature: 0.35 }
    );

    return {
      answer: enforceSafetyLanguage(text),
      aiEnhanced: true,
      modelUsed,
      ...(primaryModelNote ? { errorReason: primaryModelNote } : {}),
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Gemini error";
    logServerEvent("warn", "gemini_assistant_failed", { error: msg });
    return {
      answer: buildDeterministicAssistantFallback(params.question, params.profile, params.airQuality, params.language),
      aiEnhanced: false,
      errorReason: msg,
    };
  }
}

function buildDeterministicAssistantFallback(
  question: string,
  profile: HouseholdProfile,
  aq: AirQualityBundle,
  lang: LanguageCode
): string {
  const q = question.toLowerCase();
  const obs = aq.observation;
  const pm25 = aq.pollutants.pm25.value;
  const bestWin = aq.cleanAirWindows.find((w) => w.purpose !== "avoid");
  const dataSummary =
    obs.dataType === "observation"
      ? `${obs.source} (${obs.station}) reports ${obs.aqi !== null ? `${obs.aqi} ${obs.aqiStandard}` : "raw pollutant readings"}${pm25 !== null ? `, PM2.5: ${pm25} ${aq.pollutants.pm25.unit}` : ""}.`
      : `Live station observation is currently unavailable for ${profile.location.city}; forecast guidance is active.`;

  if (lang === "hi") {
    return `⚠️ **AI मोड सीमित है** (सर्वर पर GEMINI_API_KEY कॉन्फ़िगर नहीं है), लेकिन आपके परिवार के डेटा के आधार पर यह सुरक्षित मार्गदर्शन है:\n\n**वर्तमान स्थिति (${profile.location.city}):** ${dataSummary}\n\n• यदि बाहर पीएम2.5 अधिक है, तो बच्चों का खेल और बुजुर्गों की सुबह की सैर घर के अंदर रखें।\n• ${bestWin ? `अपेक्षाकृत कम प्रदूषण अवधि: ${bestWin.label} (यह केवल मॉडल अनुमान है, पूरी तरह सुरक्षित हवा नहीं)।` : "खिड़कियाँ बंद रखें और रसोई में एग्जॉस्ट चलाएं।"}\n• बजट-अनुकूल उपाय: गीला पोंछा लगाएं, घर के अंदर अगरबत्ती/धुआं न करें।`;
  }

  let topicTip =
    "Keep indoor air cleaner by wet-mopping dust, running kitchen exhaust during cooking, and avoiding indoor smoke.";
  if (q.includes("child") || q.includes("play")) {
    topicTip =
      "For school-going children, move vigorous outdoor play indoors during elevated PM2.5 periods and wait inside gates rather than beside idling school buses.";
  } else if (q.includes("window") || q.includes("ventilat")) {
    topicTip = bestWin
      ? `Avoid leaving windows open all day during smog. Forecast indicates ${bestWin.label} as a comparatively lower-pollution window for brief 10–15 minute cross-ventilation if street dust is low.`
      : "Keep exterior windows closed during elevated PM2.5 hours and prioritize indoor source control.";
  } else if (q.includes("purifier") || q.includes("afford")) {
    topicTip =
      "If a HEPA air purifier isn't affordable right now, focus on zero-cost protections: damp mopping instead of dry sweeping, sealing window/door gaps with cloth/foam strips, avoiding incense/coils, and running kitchen exhaust outdoors.";
  } else if (q.includes("elderly") || q.includes("senior") || q.includes("parent")) {
    topicTip =
      "For senior citizens, avoid cold early-morning outdoor walks when ground-level smog is trapped; shift gentle movement indoors and keep sleeping areas well-sealed from outdoor smoke.";
  }

  return `**Deterministic Guidance Mode** *(Configure \`GEMINI_API_KEY\` on the server to enable full conversational Gemini AI)*\n\n**Current Context for ${profile.location.city}:** ${dataSummary}\n\n**Guidance:** ${topicTip}\n\n*Note: Environmental guidance only — consult a doctor if anyone experiences breathing discomfort.*`;
}

/** Strips optional Markdown JSON code fences and parses the resulting JSON string. */
export function extractAndParseJson(text: string): unknown {
  const cleaned = text
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```$/i, "")
    .trim();
  return JSON.parse(cleaned);
}
