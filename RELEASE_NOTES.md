# UrbanBreathing — Release Notes (v1.0.0)

**Tagline:** *"Understand Your Air. Protect Your Family. Change Your Everyday."*  
**Release Date:** `2026-11-29`

---

## Highlights
1. **Household-First Air Intelligence:** Progressive 5-step onboarding and 4 distinct persona profiles (**Working Professional**, **Parent + School Child**, **Senior Citizen**, **Multi-Generational Family**) that adapt daily routines, timings, budgets, and indoor actions.
2. **Real Environmental Data Integrity:**
   - **CPCB (`data.gov.in`):** Verified station sub-index ingestion (`avg_value`, 0–500 India NAQI scale), `<= 3h` timestamp compatibility checks, and strict ≥3 pollutants + PM2.5/PM10 validation.
   - **OpenAQ v3:** Verified secondary observation fallback with `25 km` geographic relevance filter (`within_city` vs `nearest_regional`) and 48h active-sensor filtering.
   - **Open-Meteo:** Hourly CAMS forecast and Indian geocoding strictly separated from ground station observations.
3. **Smart Daily Planner & Clean-Air Windows:** Morning/Afternoon/Evening/Night schedules with 9-field explainable cards (What, How, Why, Context, Benefit, Cost, Effort, Confidence, Limitations, Source) and action completion tracking.
4. **Indoor Air & Sustainability Modules:** Room-by-room guide, Ventilation Advisor, US EPA/AHAM CADR sizing calculator (HEPA-only, explicit ozone warning), WRI India CO₂e calculator (separate from personal exposure), and Community Awareness Card.
5. **Production-Hardened Gemini AI (`gemini-3.5-flash-lite`):** Bilingual (English & Hindi) AI Assistant and plan personalization backed by bounded timeouts, deterministic fallback, secret redaction, payload bounds, and per-IP API rate limiting.

## Status Distinction
- **Locally Verified:** All unit tests, typechecks, lint, production build, and desktop/mobile Playwright E2E tests pass against live CPCB, OpenAQ, Open-Meteo, and Gemini APIs.
- **Pending Hosted Verification:** Vercel Preview deployment and live hosted verification (`HOSTED_TEST_REPORT.md`) await Preview URL deployment.
