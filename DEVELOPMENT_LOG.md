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
