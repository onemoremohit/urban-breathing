# UrbanBreathing — Development Log

## 2026-11-26 — Phase 0 Initialization
- Inspected workspace (`d:\All-Projects\prompt-war\promptwar6\urban air quality assistant`): confirmed empty directory, Node `v24.17.0`, npm `11.13.0`, git `2.56.1`.
- Researched and verified live API specifications for CPCB/data.gov.in (`3b01bcb8-0b14-4abf-b6f2-c1bfd384ba69`), WAQI/AQICN, OpenAQ v3, Open-Meteo Air Quality & Geocoding, `@google/genai`, CPCB National AQI breakpoints, US EPA/AHAM CADR formulas, and WRI India transport emission factors.
- Created `PROJECT_PLAN.md`, `ARCHITECTURE.md`, `REQUIREMENTS.md`, and `DEVELOPMENT_LOG.md`.

## 2026-11-26 — Phases 1 to 11 Implementation
- **Foundation:** Configured Next.js 15 App Router, React 19, TypeScript strict mode, Tailwind CSS, Vitest, Playwright, and `.env.example`.
- **Deterministic Engine (`src/lib/engine/`):**
  - Implemented `aqi.ts` with official CPCB piecewise linear breakpoints, ≥3 pollutant + PM2.5/PM10 rule, freshness evaluation, and strict scale separation.
  - Implemented `clean-air-windows.ts` to identify comparatively better forecast windows without claiming completely safe air.
  - Implemented `planner.ts` generating Morning/Afternoon/Evening/Night schedules and 9-field explainable recommendation cards differentiated across Working Professional, Parent of School Child, Senior Citizen, and Multi-Generational personas.
  - Implemented `indoor.ts` (Room-by-room guide, Ventilation Advisor, CADR/ACH/AHAM 2/3 calculator, ozone warning) and `sustainability.ts` (WRI India emission calculator strictly separated from personal exposure).
  - Implemented `safety.ts` and `src/lib/knowledge/sources.ts` with verified references and non-medical guardrails.
- **Data Providers & Server Routes:** Implemented `CPCBProvider`, `WAQIProvider`, `OpenAQProvider`, `OpenMeteoProvider`, centralized `AirQualityService` with 10-min cache and timeouts, plus `/api/health`, `/api/geocode`, `/api/air-quality`, `/api/plan`, and `/api/assistant`.
- **Generative AI:** Implemented `src/lib/ai/gemini-service.ts` using `@google/genai` with configurable `GEMINI_MODEL`, Zod validation, and deterministic fallback.
- **Frontend UI & Localization:** Implemented responsive `AppShell`, 5-step `OnboardingWizard`, all 8 sections (`HomeDashboard`, `DailyPlanView`, `AirQualityView`, `IndoorAirView`, `SustainableLivingView`, `AssistantView`, `HouseholdView`, `SettingsView`), English/Hindi dictionary, Accessibility modes (Large Text & High Contrast), Community Awareness Card, and explicit Demo Mode toggle.
- **Testing & Documentation:** Created Vitest suite (`tests/unit/*.test.ts`), Playwright E2E suite (`tests/e2e/urbanbreathing.spec.ts`), `README.md`, `API_INTEGRATION.md`, `ENVIRONMENT_SETUP.md`, and `TESTING.md`.

## 2026-11-26 — Phase 12 Final Verification Results
- **Typecheck (`npm run typecheck`):** Passed (0 errors).
- **Lint (`npm run lint`):** Passed (`No ESLint warnings or errors`).
- **Unit & Integration Tests (`npm run test`):** 3 test files, 16/16 tests passed (Vitest).
- **Production Build (`npm run build`):** Passed (`next build` compiled `/` and all 5 API routes cleanly).
- **Live Server & API Probe:** Verified HTTP 200 on `/`, `/api/health`, `/api/geocode?q=Jaipur` (Open-Meteo Geocoding returned 8 results), `/api/air-quality?city=Delhi&lat=28.6139&lon=77.2090` (Open-Meteo Forecast returned 26 hours & 2 Clean-Air Windows; station observations reported `Unavailable` transparently when keys are unset), `/api/plan` (generated personalized recommendations), and `/api/assistant` (deterministic fallback active when `GEMINI_API_KEY` unset).
- **Playwright E2E (`npx playwright test`):** 2/2 passed (`chromium` Desktop & `mobile-chrome` Pixel 7) in 3.6s with zero console errors.

## 2026-11-29 — Live API Credentials Verification & Provider Hardening
- Verified `.env.local` keys (`GEMINI_API_KEY`, `GEMINI_MODEL=gemini-3.8-flash`, `CPCB_API_KEY`, `OPENAQ_API_KEY`) without printing or exposing any secret values; confirmed `.env.local` in `.gitignore` and zero `NEXT_PUBLIC_` secret leakage.
- **CPCB Schema Fix (`src/lib/providers/cpcb.ts`):** Live `data.gov.in` responses return `min_value`, `max_value`, and `avg_value` (CPCB AQI sub-indices on 0–500 scale) instead of `pollutant_avg`. Updated parser, station selection (preferring ≥3 pollutants + PM2.5/PM10), and `CPCB Sub-Index` unit labeling.
- **OpenAQ Recency Fix (`src/lib/providers/openaq.ts`):** Updated `/v3/locations` query to `limit=100`, sorted by `datetimeLast.utc` recency and multi-sensor richness, and filtered out stale (>48h older) sensor readings so active 2026 stations are selected instead of 2018 decommissioned stations.
- **Gemini Model & Transient 503 Handling (`src/lib/ai/gemini-service.ts`):** Updated `DEFAULT_GEMINI_MODEL` to `gemini-3.8-flash` and added bounded transient fallback (`503`/`429`/timeout) to `gemini-2.5-flash` / `gemini-3-flash-preview` while transparently reporting `modelUsed` and any primary model transient error.
- Created `API_VERIFICATION_REPORT.md` documenting live responses, freshness, and limitations.

## 2026-11-29 — Phase 14: Personalization, Reliability & Competition Experience
- **Part 1 (Gemini Reliability):** Live-verified `gemini-3.5-flash-lite` (`1127 ms`). Updated `src/lib/ai/gemini-service.ts` to keep `gemini-3.8-flash` primary, set `FALLBACK_GEMINI_MODELS = ["gemini-3.5-flash-lite"]`, enforce bounded timeouts/retries, and expose `modelUsed` on both `/api/plan` and `/api/assistant`.
- **Part 2 (CPCB Data Integrity):** Empirically verified `Shastri Nagar, Jaipur - RSPCB` CPCB vs OpenAQ readings, confirming `avg_value` is on the 0–500 CPCB sub-index scale. Added `<= 3h` station timestamp skew filtering and `0..500` bounds checking in `src/lib/providers/cpcb.ts`. Documented in `DATA_VALIDATION.md`.
- **Part 3 (OpenAQ Geographic Relevance):** Added `MAX_OPENAQ_DISTANCE_KM = 25` filter and `selectRelevantOpenAQStation()` preferring `within_city` (`<= 12 km`) over `nearest_regional` (`12–25 km`), plus `stationCity` and `localityScope` metadata in `src/lib/providers/openaq.ts`, `HomeDashboard.tsx`, and `AirQualityView.tsx`.
- **Part 4–8 (Planner, First-Screen UX & Demo Journey):** Added budget adaptation, coordinated multi-generational actions, explicit `limitations` field on `RecommendationCard.tsx`, 4-Answer Competition First Screen, and interactive 7-Step Competition Demo Tour in `HomeDashboard.tsx`.
- **Part 9 (Verification):** Passed `npm run test` (21/21), `npm run typecheck`, `npm run lint`, clean `npm run build`, and `npx playwright test` (2/2 across desktop Chromium & mobile Chrome in 9.9s with `gemini-3.5-flash-lite` serving all live AI requests seamlessly). Created `COMPETITION_READINESS_REPORT.md`.

## 2026-11-29 — Phase 15: Real-World Validation & Competition Experience
- **Task 1 (4-Persona Validation):** Ran all 4 personas (`working_professional`, `parent_school_child`, `senior_citizen`, `multi_generational`) under identical Delhi Very Poor conditions; verified distinct actions, timings, cost tiers, indoor cooking/purifier behaviors, and coordinated multi-generational actions. Documented in `PERSONA_VALIDATION_REPORT.md`.
- **Task 2 & 3 (Edge Cases & Recommendation Audit):** Populated explicit `limitations` on every recommendation card in `src/lib/engine/planner.ts`; expanded Vitest tests to 23/23 covering incompatible timestamps, >25 km OpenAQ distance rejection, missing pollutants, missing forecasts, and Gemini fallback. Documented in `REAL_WORLD_TEST_REPORT.md`.
- **Task 4, 5 & 6 (UX, Demo Journey & Accessibility):** Added skip-to-content link, `aria-live="polite"` chat log, larger mobile touch targets, true high-contrast CSS variables/borders, and verified zero horizontal overflow across desktop & mobile (`Pixel 7`). Documented in `UX_AUDIT.md`, `COMPETITION_DEMO_GUIDE.md`, and updated `COMPETITION_READINESS_REPORT.md`.
- **Task 7 (Final Verification):** Passed `npm run test` (23/23), `npm run typecheck`, `npm run lint`, clean `npm run build`, and `npx playwright test` (2/2 in 10.8s with zero console errors).

## 2026-11-29 — Phase 16: Production Deployment & Release Readiness
- **Deployment Readiness Audit (Task 1):** Verified `package.json`, `next.config.ts` (`poweredByHeader: false`), `.gitignore` (`.env.local` untracked), `.env.example`, zero `NEXT_PUBLIC_` secret usage, and Vercel compatibility.
- **Gemini Production Strategy (Task 2):** Re-verified `gemini-3.5-flash-lite` (`982 ms`, `"OK"`) vs `gemini-3.8-flash` (`6s` timeout). Updated `DEFAULT_GEMINI_MODEL` in `src/lib/ai/gemini-service.ts`, `.env.example`, and `.env.local` to `gemini-3.5-flash-lite` with fast `4.5s` cap on non-default overrides and deterministic fallback.
- **Public API Protection (Task 3):** Created `src/lib/security/rate-limit.ts` (per-IP fixed-window limiter + payload size guard) and `redactSecrets()` in `src/lib/providers/http.ts`. Hardened `/api/assistant`, `/api/plan`, `/api/air-quality`, and `/api/geocode` with HTTP `413` / `429` / `400` / safe `500` handling.
- **Vercel Release Package (Tasks 4 & 6):** Created `VERCEL_DEPLOYMENT_GUIDE.md`, `PRODUCTION_CHECKLIST.md`, `RELEASE_NOTES.md`, and `scripts/verify-hosted.mjs` ready for Preview URL verification once deployed by the user.

## 2026-11-29 — Phase 16 Task 5: Live Hosted Verification (`https://urban-breathing.vercel.app`)
- Verified live hosted endpoints (`GET /`, `/api/health`, `/api/geocode`, `/api/air-quality` for Delhi/Bengaluru/Jaipur, `POST /api/plan`, `POST /api/assistant` in English and Hindi).
- Confirmed Gemini `gemini-3.5-flash-lite` handled all hosted `/api/plan` and `/api/assistant` requests cleanly (`aiEnhanced: true`).
- Confirmed graceful fallback on Vercel when `api.data.gov.in` failed from Vercel's runtime (`CPCB request failed: fetch failed`): `AirQualityService` automatically served fresh in-city DPCC/KSPCB/RSPCB station data via `OpenAQ v3` (`Mandir Marg, New Delhi - DPCC`, `City Railway Station, Bengaluru - KSPCB`, `Police Commissionerate, Jaipur - RSPCB`) alongside Open-Meteo forecasts.
- Ran Playwright E2E (`PLAYWRIGHT_BASE_URL=https://urban-breathing.vercel.app npx playwright test`): **2/2 passed** (`chromium` Desktop `5.9s`, `mobile-chrome` Pixel 7 `5.4s`, total `6.9s`, zero console errors).
- Created `HOSTED_TEST_REPORT.md` and updated `PRODUCTION_CHECKLIST.md`.

## 2026-11-29 — Production Data-Provenance Audit
- Audited `https://urban-breathing.vercel.app` fallback behavior: identified that `OpenAQProvider` previously computed `"India CPCB"` AQI from single-point `/latest` readings (`69 µg/m³` -> `128 Moderate`) and `ppb` gas units instead of CPCB's 24h (`>=16h`) / 8h (`>=6h`) rules.
- Updated `src/lib/engine/aqi.ts` (`calculateOfficialCPCBAqi` with `requireAveragingValidation` & strict `µg/m³`/`mg/m³` unit checks) and `src/lib/providers/openaq.ts` (`aggregateOpenAQStationForCPCB` fetching `/v3/sensors/{id}/hours` for active deduplicated sensors).
- Added `ProvenanceType` & `ProvenanceBadge` (`Official CPCB Station AQI`, `CPCB-Methodology AQI (from OpenAQ 24h/8h)`, `Raw OpenAQ Concentrations (No CPCB AQI)`, `US EPA Station AQI`, `Station Reading Unavailable`) plus per-pollutant `averagingPeriod` labels in `HomeDashboard.tsx` and `AirQualityView.tsx`.
- Verified `25/25` Vitest tests, `typecheck`, `lint`, `build`, Playwright E2E (`2/2`), and live OpenAQ 24h/8h fallback (`Mandir Marg`: `23/24h` PM2.5 `131.4 µg/m³` -> `309 Very Poor` under `CPCB-Methodology (OpenAQ 24h/8h)`). Documented findings & `bom1` Preview test steps in `PRODUCTION_DATA_PROVENANCE_AUDIT.md`.
