# UrbanBreathing — Production Data-Provenance Audit Report

**Audit Date:** `2026-11-29`  
**Audited Production URL:** `https://urban-breathing.vercel.app`  
**Audited Codebase:** `src/lib/engine/aqi.ts`, `src/lib/providers/cpcb.ts`, `src/lib/providers/openaq.ts`, `src/components/ui/AqiBadge.tsx`, `src/components/sections/HomeDashboard.tsx`, `src/components/sections/AirQualityView.tsx`

---

## 1. Executive Summary of Findings

### Question 1: Was `"India CPCB 128 Moderate"` on Vercel obtained directly from CPCB, or calculated from OpenAQ?
- **Pre-Audit Finding:** On `https://urban-breathing.vercel.app`, direct CPCB (`api.data.gov.in`) requests failed (`"CPCB request failed: fetch failed"`). `AirQualityService` fell back to `OpenAQ v3` (`Mandir Marg, New Delhi - DPCC`, `id=6358`), which fetched `/v3/locations/6358/latest` (single point-in-time measurements: `pm25=69 µg/m³`, `pm10=99 µg/m³`, `no2=48.9 ppb`, `so2=6 ppb`, `co=1.1 ppb`, `o3=19.6 µg/m³`), ran `calculateOfficialCPCBAqi()`, and labelled the result **`"India CPCB"` (`128 Moderate`)**.
- **Two Scientific & Provenance Issues Identified:**
  1. **Averaging Period Violation:** OpenAQ `/latest` values are single-hour/instantaneous readings, **not** CPCB's mandatory **24-hour average (`>=16` hourly readings)** for PM2.5/PM10/NO₂/SO₂/NH₃ or **8-hour average (`>=6` hourly readings)** for CO/O₃. At the exact same station (`id=6358`), the actual 24-hour PM2.5 average across `23` valid hours was **`131.4 µg/m³`** (CPCB sub-index **`309` — Very Poor**), compared to the single-hour afternoon dip of `69 µg/m³` (`128` — Moderate)!
  2. **Unit & Attribution Mismatch:** `no2`, `so2`, and `co` sensors on `id=6358` reported `ppb` units (which were mistakenly passed into `µg/m³` / `mg/m³` breakpoint tables), and the computed AQI was labelled `"India CPCB"` without distinguishing a calculated OpenAQ-derived AQI from an official CPCB API feed.

---

## 2. Fixes Implemented & Verified

### A. Strict CPCB Methodology Enforcement (`src/lib/engine/aqi.ts`)
- Added `CPCBCalculationOptions { requireAveragingValidation?: boolean }`:
  - **24-hour pollutants (`PM2.5`, `PM10`, `NO₂`, `SO₂`, `NH₃`):** Requires `windowHours === 24` and `sampleCount >= 16`.
  - **8-hour pollutants (`CO`, `O₃`):** Requires `windowHours === 8` and `sampleCount >= 6` (`>= 75%` of 8h window).
  - **Strict Unit Validation:** Accepts only `µg/m³` (or `mg/m³` / `µg/m³ -> /1000` for `CO`). Rejects `ppb`, `ppm`, and pre-computed sub-index values from concentration breakpoint math.
  - **Minimum 3 Pollutants + PM2.5/PM10:** Refuses to compute any CPCB AQI (`aqi: null`) if fewer than 3 compliant pollutants or neither PM2.5 nor PM10 pass all checks.

### B. OpenAQ 24h/8h Hourly Station Aggregation (`src/lib/providers/openaq.ts`)
- Deduplicates active sensors per parameter on the same selected station (`preferring µg/m³ / mg/m³` native mass units).
- Queries `/v3/sensors/{id}/hours` for the last 25 hours, filtering out flagged (`flagInfo.hasFlags`) and out-of-window values relative to the station's reference timestamp (`refIso`).
- Computes rolling 24h averages (`>=16/24h`) and 8h averages (`>=6/8h`).
- **Live Verification After Fix (`Mandir Marg, New Delhi - DPCC`, `2.6 km`, `within_city`):**
  - `pm25`: `131.4 µg/m³` (`24h rolling avg (23/24h)`)
  - `pm10`: `177.7 µg/m³` (`24h rolling avg (23/24h)`)
  - `o3`: `51.2 µg/m³` (`8h rolling avg (9/8h)`)
  - `no2`, `so2`, `co`: `73.4 ppb`, `12.7 ppb`, `1.1 ppb` (displayed honestly as `ppb` raw concentrations; excluded from CPCB breakpoint calculation)
  - Computed Result: `aqi: 309`, `category: "Very Poor"`, `aqiStandard: "CPCB-Methodology (OpenAQ 24h/8h)"`, `provenanceType: "cpcb_methodology_openaq"`.

### C. Clear Four-Way Provenance Distinction Across Code & UI (`src/types/domain.ts`, `AqiBadge.tsx`, `HomeDashboard.tsx`, `AirQualityView.tsx`)
| Provenance Type | `aqiStandard` Label | UI `ProvenanceBadge` | When Used |
| :--- | :--- | :--- | :--- |
| `official_cpcb_station` | `India CPCB` | **Official CPCB Station AQI** | Direct CPCB `data.gov.in` station sub-indices (`>=3` pollutants incl. PM2.5/PM10, `<=3h` timestamp skew). |
| `cpcb_methodology_openaq` | `CPCB-Methodology (OpenAQ 24h/8h)` | **CPCB-Methodology AQI (from OpenAQ 24h/8h)** | OpenAQ station meeting `>=3` unit-compatible pollutants incl. PM2.5/PM10 AND `>=16/24h` (24h) / `>=6/8h` (8h) sufficiency. |
| `raw_openaq_concentrations` | `Raw Pollutants Only` | **Raw OpenAQ Concentrations (No CPCB AQI)** | OpenAQ station where 24h/8h sufficiency, unit compatibility, or `>=3` pollutants is NOT met (`aqi: null`). |
| `model_forecast` | N/A | **Model Forecast • Open-Meteo / CAMS** | Always displayed in a separate chart/section from ground observations. |

---

## 3. Investigation: Moving Vercel Functions to Mumbai (`bom1`)

- **Why Direct CPCB Fails on Current Production:** Local requests from India to `api.data.gov.in/resource/3b01bcb8-0b14-4abf-b6f2-c1bfd384ba69` succeed (`200 OK`), while requests from Vercel's default US-East (`iad1`) runtime fail (`fetch failed`), indicating NIC/data.gov.in regional/cloud egress blocking or timeouts from non-Indian IP ranges.
- **Preview Deployment Test Status:** **Not executed yet** — Vercel CLI is not installed/authenticated in this local workspace (`Test-Path .vercel === False`), and pushing to GitHub/creating deployments requires your explicit action/approval. Current Production (`https://urban-breathing.vercel.app`) was **not modified**.
- **How to Test `bom1` Safely in a Vercel Preview First:**
  1. Create a Preview branch (without touching `main`):
     ```bash
     git checkout -b preview/bom1-cpcb-test
     ```
  2. Add `vercel.json` in the project root:
     ```json
     {
       "$schema": "https://openapi.vercel.sh/vercel.json",
       "regions": ["bom1"]
     }
     ```
  3. Push only the Preview branch (`git push -u origin preview/bom1-cpcb-test`) to trigger a Vercel **Preview** URL.
  4. Run `node scripts/verify-hosted.mjs <PREVIEW_URL>` and inspect `GET <PREVIEW_URL>/api/air-quality?city=Delhi&lat=28.6139&lon=77.2090&refresh=true` diagnostics to verify whether `CPCB (data.gov.in)` returns `status: "ok"` from `bom1`.
  5. Only merge/promote to `main` after verifying the Preview URL.

---

## 4. Verification Results After Provenance Fixes
- **Vitest (`npm run test`):** **25/25 passed** (including new tests rejecting `<16h` PM2.5 averages and `ppb` gas units, and verifying `23/24h` + `9/8h` `CPCB-Methodology (OpenAQ 24h/8h)` calculation).
- **TypeScript (`npm run typecheck`):** Passed (`0` errors).
- **ESLint (`npm run lint`):** Passed (`No ESLint warnings or errors`).
- **Production Build (`npm run build`):** Passed cleanly.
- **Playwright E2E (`npx playwright test`):** **2/2 passed** (`chromium` & `mobile-chrome` in `10.7s`).
- **Local Production Server Probes:** Verified both Official CPCB (`Talkatora Garden`, `official_cpcb_station`, `267 Poor`) and OpenAQ 24h/8h fallback (`Mandir Marg`, `cpcb_methodology_openaq`, `309 Very Poor`, `23/24h` PM2.5/PM10 & `9/8h` O₃).
