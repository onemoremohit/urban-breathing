# UrbanBreathing — Live API Verification Report

**Verification Date:** `2026-11-29`  
**Security Note:** Zero API key values or tokens are printed or stored in this report. All secrets remain server-side in `.env.local` (ignored by `.gitignore`) and are never exposed via `NEXT_PUBLIC_*` variables.

---

## 1. Environment & Credential Isolation Summary

| Variable | Configured in `.env.local` | Server-Only Read Verified | Git-Ignored (`.gitignore`) | Client Exposure (`NEXT_PUBLIC_*`) |
| :--- | :--- | :--- | :--- | :--- |
| `GEMINI_API_KEY` | Yes (53 chars) | Yes (`src/lib/ai/gemini-service.ts`) | Yes (`.env*`, `.env.local`) | None |
| `GEMINI_MODEL` | Yes (`gemini-3.8-flash`) | Yes (`getConfiguredGeminiModel()`) | Yes | None |
| `CPCB_API_KEY` | Yes (56 chars) | Yes (`src/lib/providers/cpcb.ts`) | Yes | None |
| `OPENAQ_API_KEY` | Yes (64 chars) | Yes (`src/lib/providers/openaq.ts`) | Yes | None |
| `WAQI_API_TOKEN` | Intentionally Unconfigured | Optional (`src/lib/providers/waqi.ts`) | Yes | None |

---

## 2. Provider Verification Matrix (Configured vs. Authenticated vs. Data-Returning vs. Fully Verified)

| Provider / Service | Configured | Authenticated | Data-Returning | Fully Verified | Notes |
| :--- | :---: | :---: | :---: | :---: | :--- |
| **Google Gemini (`@google/genai`)** | Yes | Yes (`200` on `models.list`) | Yes (via fallback) | **Partially / Verified with Transient Fallback** | `GEMINI_MODEL=gemini-3.8-flash` is listed in the Gemini model catalog (`models/gemini-3.8-flash`) and authenticated cleanly, but returned transient `503 UNAVAILABLE` ("currently experiencing high demand") during verification. Automatic transient fallback (`503`/`429`/timeout) succeeded via `gemini-2.5-flash` and `gemini-3-flash-preview` in both `/api/plan` and `/api/assistant`. |
| **CPCB (`data.gov.in`)** | Yes | Yes (`200 OK`) | Yes (`3,934` records across `261+` cities / `490+` stations) | **Yes** | Live inspection caught that `data.gov.in` resource `3b01bcb8-0b14-4abf-b6f2-c1bfd384ba69` uses `min_value`, `max_value`, `avg_value` (not `pollutant_avg`) representing India CPCB sub-indices (0–500 scale). `CPCBProvider` was updated and verified against Delhi (`Talkatora Garden, Delhi - DPCC`, AQI `319` Very Poor, dominant `PM2.5`, 7 sub-indices) and Bengaluru (`Jayanagar 5th Block, Bengaluru - KSPCB`, AQI `122` Moderate, 7 sub-indices). |
| **OpenAQ v3** | Yes | Yes (`200 OK` with `X-API-Key`) | Yes | **Yes** | Live inspection showed default `limit=5` returned decommissioned 2018/2020 stations. Updated `OpenAQProvider` to query `limit=100`, sort by `datetimeLast.utc` recency (72h priority) and sensor count, and filter out abandoned sensors (>48h older than station max). Verified live 2026 readings for Delhi (`GK1 (Oberoi Terrace)`, `2026-11-29T06:00:00Z`) and fallback behavior when CPCB has no city match (`RuralTestTown` fell back cleanly to OpenAQ with `Raw Concentrations Available`). |
| **Open-Meteo (Air Quality & Geocoding)** | Yes (No key required for non-commercial) | N/A (Public endpoint) | Yes (`36` hourly forecast points + geocoding) | **Yes** | `/api/geocode?q=Lucknow` returned live results (`open-meteo-geocoding`); `/api/air-quality` returned `36` hourly CAMS forecast hours and `2` Clean-Air Windows strictly separated as `dataType: "model_forecast"`. |
| **WAQI / AQICN** | Intentionally Unconfigured | Skipped | N/A | **N/A (Optional)** | Intentionally omitted; `AirQualityService` skips WAQI cleanly (`skipped_no_key`) without affecting CPCB, OpenAQ, or Open-Meteo. |

---

## 3. Actual API Response & Data Freshness Verification

### `/api/health`
- Reported `status: "ok"`, `gemini: { configured: true, model: "gemini-3.8-flash" }`, `cpcb: { configured: true }`, `waqi: { configured: false }`, `openaq: { configured: true }`, `openMeteo: { configured: true }`.

### `/api/air-quality`
- **Delhi (`28.6139, 77.2090`):**
  - Observation Source: `CPCB (data.gov.in)` — Station: `Talkatora Garden, Delhi - DPCC` (`1.7 km` away)
  - Timestamp: `2026-11-29T06:30:00.000Z` (`12:00:00 IST`)
  - Freshness: `fresh` (`46` minutes old at verification time)
  - Official India CPCB AQI: `319` (`Very Poor`, dominant pollutant `PM2.5`, 7 valid sub-indices)
  - Forecast: `36` hours from `Open-Meteo Air Quality API (ECMWF CAMS)` with `2` Clean-Air Windows
- **Bengaluru (`12.9716, 77.5946`):**
  - Observation Source: `CPCB (data.gov.in)` — Station: `Jayanagar 5th Block, Bengaluru - KSPCB` (`5.7 km` away)
  - Timestamp: `2026-11-29T06:30:00.000Z`
  - Official India CPCB AQI: `122` (`Moderate`, dominant pollutant `PM2.5`, 7 valid sub-indices)
- **Fallback Verification (`city=RuralTestTown`):**
  - CPCB returned `no_station_match` -> `AirQualityService` seamlessly selected `OpenAQ v3` (`GK1 (Oberoi Terrace)`, `2026-11-29T06:00:00Z`), displaying `aqi: null`, `aqiStandard: "Raw Pollutants Only"`, `category: "Raw Concentrations Available"` without fabricating an AQI.

### `/api/plan` & `/api/assistant`
- `/api/plan` (`useAi: true`): Returned `aiEnhanced: true` with personalized greeting and structured household actions.
- `/api/assistant`: Attempted `gemini-3.8-flash` first, caught the `503 UNAVAILABLE` high-demand response, automatically fell back to `gemini-3-flash-preview`, and returned household-grounded guidance citing Delhi's `Talkatora Garden` reading alongside child (`Aarav`) and senior (`Grandmother`) schedules.

---

## 4. Known Limitations & Remaining Notes
1. **`gemini-3.8-flash` Upstream Capacity:** `gemini-3.8-flash` is currently returning upstream `503 UNAVAILABLE` ("high demand") on Google's API. `DEFAULT_GEMINI_MODEL` is set to `gemini-3.8-flash` and always attempted first, with automatic transient fallback (`503`/`429`/timeout) to `gemini-2.5-flash` and `gemini-3-flash-preview` so users receive live AI responses without interruption.
2. **CPCB Dataset Granularity:** `data.gov.in` resource `3b01bcb8-0b14-4abf-b6f2-c1bfd384ba69` publishes pollutant sub-indices (`avg_value`, `min_value`, `max_value` on the 0–500 India NAQI scale) rather than raw µg/m³ concentrations. UrbanBreathing preserves and labels this explicitly as `CPCB Sub-Index` and applies the official CPCB ≥3-pollutant + PM2.5/PM10 rule before publishing an overall India CPCB AQI.
3. **OpenAQ Sensor Heterogeneity:** Some OpenAQ stations in India report non-standard or partially offline sensors (e.g., `Bellandur` returning `0` mapped criteria pollutants). In those cases, UrbanBreathing preserves `null` for unmeasured pollutants and never fabricates AQI values.
4. **Gemini Free-Tier Rate Limits (5 RPM):** During parallel desktop+mobile Playwright E2E execution, concurrent `/api/plan` calls hit the Gemini Free-Tier `429 RESOURCE_EXHAUSTED` limit (`limit: 5` requests/minute on `gemini-3-flash`). UrbanBreathing caught the `429` cleanly, logged it structurally without exposing secrets or PII, preserved the deterministic household plan, and passed both E2E browser suites (`2 passed (26.5s)`).
