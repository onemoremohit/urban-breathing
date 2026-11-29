#!/usr/bin/env node
/**
 * Hosted Verification Helper for Vercel Preview / Production URLs.
 * Usage: node scripts/verify-hosted.mjs https://your-app.vercel.app
 * Never prints or requires any secret keys.
 */
const baseUrl = process.argv[2]?.replace(/\/$/, "");
if (!baseUrl || !baseUrl.startsWith("http")) {
  console.error("Usage: node scripts/verify-hosted.mjs https://your-preview-url.vercel.app");
  process.exit(1);
}

async function run() {
  console.log(`Verifying hosted UrbanBreathing deployment at: ${baseUrl}\n`);

  const home = await fetch(`${baseUrl}/`);
  console.log("1. GET / ->", home.status);

  const health = await fetch(`${baseUrl}/api/health`).then((r) => r.json());
  console.log("2. GET /api/health ->", JSON.stringify(health));

  const geo = await fetch(`${baseUrl}/api/geocode?q=Jaipur`).then((r) => r.json());
  console.log("3. GET /api/geocode?q=Jaipur ->", `results=${geo.results?.length}, source=${geo.source}`);

  const aq = await fetch(`${baseUrl}/api/air-quality?city=Delhi&lat=28.6139&lon=77.2090`).then((r) => r.json());
  console.log(
    "4. GET /api/air-quality (Delhi) ->",
    JSON.stringify({
      source: aq.observation?.source,
      station: aq.observation?.station,
      aqi: aq.observation?.aqi,
      standard: aq.observation?.aqiStandard,
      freshness: aq.freshness,
      forecastHours: aq.forecast?.hours?.length,
      cleanAirWindows: aq.cleanAirWindows?.length,
    })
  );

  const prof = {
    id: "hosted-verify",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    onboardingCompleted: true,
    location: { city: "Delhi", state: "Delhi", country: "India", latitude: 28.6139, longitude: 77.209 },
    members: [
      { id: "m1", label: "Child (8 yrs)", ageGroup: "child_6_12", role: "child", routine: { outdoorPlayTime: "17:00-18:15" } },
      { id: "m2", label: "Grandmother (68 yrs)", ageGroup: "senior_60_plus", role: "senior_citizen", routine: { morningWalkTime: "06:30" } },
    ],
    familyRoutine: {},
    indoor: { cookingFuel: "lpg", hasKitchenExhaust: true, exhaustVentsOutside: true, ventilation: "moderate", hasAirPurifier: true, roomSizeCategory: "medium" },
    preferences: { language: "en", budget: "low_cost", preferFreeOrLowCost: true, willingPublicTransport: true, wfhFlexibility: "hybrid", largeTextMode: false, highContrastMode: false },
  };

  const plan = await fetch(`${baseUrl}/api/plan`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ profile: prof, airQuality: aq, useAi: true }),
  }).then((r) => r.json());
  console.log(
    "5. POST /api/plan ->",
    JSON.stringify({ aiEnhanced: plan.aiEnhanced, modelUsed: plan.modelUsed, priorityCount: plan.priorityActions?.length })
  );

  const assistant = await fetch(`${baseUrl}/api/assistant`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      question: "When should I open my windows today?",
      history: [],
      profile: prof,
      airQuality: aq,
      language: "en",
    }),
  }).then((r) => r.json());
  console.log(
    "6. POST /api/assistant ->",
    JSON.stringify({ aiEnhanced: assistant.aiEnhanced, modelUsed: assistant.modelUsed, answerLength: assistant.answer?.length })
  );
}

run().catch((err) => {
  console.error("Hosted verification failed:", err.message);
  process.exit(1);
});
