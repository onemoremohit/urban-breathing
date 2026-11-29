# UrbanBreathing — System Architecture

## 1. High-Level Architectural Pattern
UrbanBreathing uses a **Hybrid Environmental Intelligence Architecture** implemented on Next.js App Router (TypeScript):

1. **Presentation Layer (Client Components — React + Tailwind CSS + Recharts + Lucide)**
   - Mobile-first responsive shell (desktop sidebar + mobile compact header & bottom navigation).
   - Shared `HouseholdContext` backed by LocalStorage (cleanly abstracted via a `StorageAdapter` interface for future database/auth integration).
   - Bilingual `LanguageContext` (English & Hindi).

2. **Server API Layer (Next.js Route Handlers)**
   - `/api/geocode` — Location lookup via Open-Meteo Geocoding API + curated Indian city fallback.
   - `/api/air-quality` — Centralized `AirQualityService` combining station observations (CPCB -> WAQI -> OpenAQ) and hourly forecasts (Open-Meteo).
   - `/api/plan` — Runs deterministic household planner + optional Gemini personalization with Zod schema validation.
   - `/api/assistant` — Server-side UrbanBreathing AI conversational endpoint grounded in household profile, live AQI, forecast, and curated knowledge base.
   - `/api/health` — Reports provider configuration status (without exposing secret values).

3. **Deterministic Core Engine (`src/lib/engine/`)**
   - `aqi.ts`: Strict separation of India CPCB AQI, US AQI, European AQI; official CPCB sub-index piecewise linear interpolation; dominant pollutant detection; freshness evaluation.
   - `planner.ts`: Persona-aware and multi-generational daily plan generator (Morning, Afternoon, Evening, Night) with budget adaptation, coordinated household actions, explainability/limitations fields, and Clean-Air Window analyzer.
   - `indoor.ts`: Room-by-room indoor protection engine, Outdoor-vs-Indoor Ventilation Advisor, transparent CADR/ACH purifier calculator.
   - `sustainability.ts`: Personalized transport & household alternatives + WRI India emission factor impact calculator (strictly separating emissions avoided from personal exposure).
   - `safety.ts`: Hard safety guardrails (never claim "completely safe", never recommend ozone purifiers, never give medical diagnoses).

4. **Air Quality Data Provider Layer (`src/lib/providers/`)**
   - `CPCBProvider` (primary official India CPCB sub-indices via `data.gov.in`, enforcing `>=3` pollutants + PM2.5/PM10 and `<=3h` timestamp compatibility per station).
   - `OpenAQProvider` (secondary station fallback with `25 km` maximum geographic relevance filter, `within_city` vs `nearest_regional` labelling, and active-sensor freshness filtering).
   - `WAQIProvider` (optional; intentionally skipped when `WAQI_API_TOKEN` is unconfigured).
   - `OpenMeteoProvider` (hourly CAMS air quality forecast and Indian geocoding, strictly separated from station observations).
   - In-memory TTL cache, `AbortController` timeouts, bounded retries, Zod validation of external payloads, and structured server logging without PII.

5. **Generative AI & Knowledge Layer (`src/lib/ai/`, `src/lib/knowledge/`)**
   - `@google/genai` server-only client reading `GEMINI_API_KEY` and `GEMINI_MODEL` (primary `gemini-3.8-flash`, verified secondary `gemini-3.5-flash-lite` on transient `503`/`429`/timeout errors).
   - Grounded system instructions and Zod-validated JSON schemas.
   - Automatic graceful degradation to deterministic plans when credentials are missing or upstream models hit capacity/rate limits.

---

## 2. Data Flow Diagram

```
[Browser UI / LocalStorage Profile]
        │
        ├──► GET /api/geocode ──────────────────► Open-Meteo Geocoding
        │
        ├──► GET /api/air-quality ──────────────► AirQualityService
        │                                            ├── CPCBProvider (data.gov.in)
        │                                            ├── WAQIProvider (aqicn.org)
        │                                            ├── OpenAQProvider (v3)
        │                                            └── OpenMeteoProvider (forecast)
        │
        ├──► POST /api/plan ────────────────────► Deterministic Engine ──► (Optional) Gemini AI
        │                                            ▲                       (Zod validated)
        └──► POST /api/assistant ───────────────► Context + Knowledge Base ─► Gemini AI
```

---

## 3. Data Persistence Strategy (MVP -> Future DB)
- **Current MVP:** `localStorage` under versioned keys (`ub_household_profile_v1`, `ub_action_tracker_v1`, `ub_ui_prefs_v1`) via `src/lib/storage/profile-storage.ts`.
- **Future Readiness:** `ProfileRepository` interface allows swapping `localStorage` for Postgres/Firebase/Supabase without changing UI or engine code.
