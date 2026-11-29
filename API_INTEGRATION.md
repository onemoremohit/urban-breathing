# API Integration Guide

UrbanBreathing separates ground-level **monitoring station observations** from **modelled hourly forecasts** and runs all external provider calls strictly on the server via `src/lib/providers/`.

## 1. Provider Priority & Normalization (`AirQualityService`)

1. **Freshness Priority:** `fresh` (≤ 3 hrs) > `aging` (3–12 hrs) > `stale` (> 12 hrs) > `unavailable`.
2. **Source Priority (on freshness tie):**
   1. `CPCBProvider` (Official India CPCB / data.gov.in)
   2. `WAQIProvider` (AQICN geo feed)
   3. `OpenAQProvider` (OpenAQ v3 locations/latest)
3. **Forecast Provider:** `OpenMeteoProvider` runs independently in parallel and is always labelled `dataType: "model_forecast"`.

## 2. Integrated Providers

| Provider | Endpoint | Auth | Scale / Units | Notes |
| :--- | :--- | :--- | :--- | :--- |
| **CPCB (data.gov.in)** | `https://api.data.gov.in/resource/3b01bcb8-0b14-4abf-b6f2-c1bfd384ba69` | Query param `api-key` (`CPCB_API_KEY`) | Official India CPCB AQI (calculated only when ≥3 valid pollutants incl. PM2.5/PM10) | Supports `filters[city]`; selects closest station with valid coordinates |
| **WAQI / AQICN** | `https://api.waqi.info/feed/geo:{lat};{lon}/?token={token}` | Query param `token` (`WAQI_API_TOKEN`) | US EPA AQI & US AQI sub-indices (`iaqi`) | Strictly labelled `US EPA`; never mislabelled as India CPCB or µg/m³ |
| **OpenAQ v3** | `https://api.openaq.org/v3/locations` & `/v3/locations/{id}/latest` | Header `X-API-Key` (`OPENAQ_API_KEY`) | Raw concentrations (µg/m³) + CPCB calculation if ≥3 pollutants + PM | 25 km radius coordinate search |
| **Open-Meteo Air Quality** | `https://air-quality-api.open-meteo.com/v1/air-quality` | None for non-commercial (`OPEN_METEO_API_KEY` optional) | Hourly `pm2_5`, `pm10`, `carbon_monoxide`, `nitrogen_dioxide`, `sulphur_dioxide`, `ozone`, `us_aqi`, `european_aqi` | CAMS / ECMWF forecast; attributed on Air Quality page |
| **Open-Meteo Geocoding** | `https://geocoding-api.open-meteo.com/v1/search` | None | Latitude, longitude, state, timezone (`countryCode=IN`) | Backed by curated Indian cities fallback |
| **Google Gemini (`@google/genai`)** | Server-side `GoogleGenAI` | `GEMINI_API_KEY` & `GEMINI_MODEL` | Structured JSON plan personalization & bilingual Q&A | Strict Zod validation + deterministic fallback |
