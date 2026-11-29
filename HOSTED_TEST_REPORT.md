# UrbanBreathing — Hosted Deployment Test Report

**Hosted Production URL:** `https://urban-breathing.vercel.app`  
**Verification Date:** `2026-11-29`  
**Security Note:** Zero API key values or credentials are exposed or printed in this report.

---

## 1. Hosted Endpoint Verification Results

| Endpoint / Check | Observed Status & Output on `https://urban-breathing.vercel.app` | Result |
| :--- | :--- | :---: |
| **`GET /`** | HTTP `200 OK`; full UI renders on desktop and mobile viewports | **Verified** |
| **`GET /api/health`** | `status: "ok"`, `gemini: { configured: true, model: "gemini-3.5-flash-lite" }`, `cpcb: { configured: true }`, `waqi: { configured: false }`, `openaq: { configured: true }`, `openMeteo: { configured: true }` | **Verified** |
| **`GET /api/geocode?q=Jaipur`** | Returned `8` results via `open-meteo-geocoding` | **Verified** |
| **`GET /api/air-quality` (Delhi)** | `OpenAQ v3` → `"Mandir Marg, New Delhi - DPCC"` (`2.6 km`, `within_city`, `6` valid pollutants, `India CPCB 128 Moderate`, `fresh`) + `27` Open-Meteo forecast hours & `3` Clean-Air Windows | **Verified (via OpenAQ fallback)** |
| **`GET /api/air-quality` (Bengaluru)** | `OpenAQ v3` → `"City Railway Station, Bengaluru - KSPCB"` (`within_city`, `India CPCB 101`, `fresh`) | **Verified (via OpenAQ fallback)** |
| **`GET /api/air-quality` (Jaipur)** | `OpenAQ v3` → `"Police Commissionerate, Jaipur - RSPCB"` (`India CPCB 228`, `fresh`) | **Verified (via OpenAQ fallback)** |
| **`POST /api/plan`** | `aiEnhanced: true`, `modelUsed: "gemini-3.5-flash-lite"`, `priorityCount: 3` | **Verified** |
| **`POST /api/assistant` (English)** | `aiEnhanced: true`, `modelUsed: "gemini-3.5-flash-lite"`, `2487` chars | **Verified** |
| **`POST /api/assistant` (Hindi)** | `aiEnhanced: true`, `modelUsed: "gemini-3.5-flash-lite"`, `2186` chars | **Verified** |

---

## 2. Hosted Browser E2E Verification (`Playwright`)
Executed `PLAYWRIGHT_BASE_URL=https://urban-breathing.vercel.app npx playwright test`:
- **`[chromium]` (Desktop Chrome):** **Passed (`5.9s`)**
- **`[mobile-chrome]` (Pixel 7):** **Passed (`5.4s`)**
- **Total Duration:** `6.9s` (`2 passed`, `0` browser console errors)
- **Flows Verified Live on Hosted URL:**
  - Homepage 4-Answer first screen + Competition Demo Tour + Mark Action Completed
  - 5-step Household Onboarding Wizard
  - Air Quality page (`India CPCB` badge, station details, Open-Meteo forecast chart, glossary)
  - Indoor Air module & CADR calculator
  - Sustainable Living CO₂e calculator & Community Awareness Card
  - My Household Persona Switcher (`Senior Citizen`)
  - Hindi / English live switching
  - Real Gemini AI Assistant conversation (`gemini-3.5-flash-lite`)
  - Settings High Contrast toggle + zero horizontal layout overflow (`scrollWidth <= innerWidth + 2`)

---

## 3. Important Hosted Observation: Direct CPCB (`api.data.gov.in`) vs. OpenAQ Fallback
- **Observation:** On Vercel's hosted serverless runtime, `CPCB (data.gov.in)` returned `status: "error"` (`"CPCB request failed: fetch failed"`), whereas calling `api.data.gov.in` from local India IP returned `200 OK` immediately. Indian NIC/data.gov.in gateways commonly restrict or drop requests originating from default US-East (`iad1`) cloud regions.
- **Resilience Confirmed:** UrbanBreathing handled the upstream CPCB failure cleanly with zero downtime — `AirQualityService` fell back to `OpenAQ v3` (`within_city` DPCC/KSPCB/RSPCB stations with `6` valid pollutants and `India CPCB` AQI) while preserving honest `OpenAQ v3` source attribution and timestamps.
- **Optional Future Enhancement:** If you want direct `api.data.gov.in` hits on Vercel in addition to OpenAQ v3, configure Vercel Function Region to **Mumbai (`bom1`)** in Project Settings → Functions (or `vercel.json` `regions: ["bom1"]`) and redeploy.
