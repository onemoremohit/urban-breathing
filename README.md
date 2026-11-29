# UrbanBreathing — AI-Powered Urban Air Quality & Household Protection Assistant

> **"Understand Your Air. Protect Your Family. Change Your Everyday."**  
> *"Air quality data tells people what is happening. UrbanBreathing helps them decide what to do about it."*

UrbanBreathing is a competition-grade environmental intelligence web application built for **PromptWar Challenge 6**. Instead of displaying generic AQI numbers or a disconnected chatbot, UrbanBreathing combines **real monitoring-station observations**, **hourly air-quality forecasts**, **household member routines**, **indoor home conditions**, **deterministic environmental rules**, and **Google Gemini AI** to turn complex air-quality conditions into practical, personalized daily decisions for Indian households.

---

## Main Features

1. **Progressive 5-Step Onboarding & Household Intelligence**
   - Indian city search via Open-Meteo Geocoding + curated Indian cities + browser geolocation.
   - Multi-member households (children 0–5 / 6–12, teens, working adults, senior citizens 60+) without requiring birthdates or sensitive medical records.
   - Role-specific routine capture and instant 4-Persona Comparison Switcher.
2. **Real-Time Air Quality Intelligence (No Fabricated Data)**
   - Provider-based server integration: **CPCB (data.gov.in)**, **WAQI / AQICN**, **OpenAQ v3**, and **Open-Meteo Air Quality Forecast (ECMWF CAMS)**.
   - Strict separation of India CPCB AQI, US EPA AQI, raw pollutant concentrations, and model forecasts.
   - Official CPCB piecewise linear sub-index calculation (only when ≥3 pollutants including PM2.5 or PM10 are valid).
   - Freshness detection (`fresh`, `aging`, `stale`, `unavailable`) and honest missing-data display.
3. **Personalized Daily Action & Exposure Planner**
   - Morning, Afternoon, Evening, and Night plans tailored to each family member.
   - **"Find My Clean-Air Windows"** forecast analyzer identifying comparatively lower-pollution periods without ever claiming air is "completely safe".
   - 9-part explainable Recommendation Cards (What, How, Why, Today's Context, Benefit, Cost, Effort, Confidence, Source) with completion tracking, skip, cheaper alternatives, and "Ask AI Why".
4. **Indoor Air Quality Intelligence ("Make Your Home a Cleaner-Air Space")**
   - Room-by-room guide (Bedroom with child/senior priority, Kitchen source control, Living Room).
   - Indoor Ventilation Advisor comparing outdoor conditions to home setup.
   - Transparent **Air Purifier Sizing & CADR Assistant** (`Required CADR = Room Volume × Target ACH ÷ 60` + AHAM 2/3 rule) favoring mechanical True HEPA and warning against ozone generators.
5. **Sustainable Living, Impact Calculator & Community Action Mode**
   - Personalized transport & cleaner-cooking implementation guides.
   - Interactive Impact Calculator using documented **WRI India / India GHG Program** factors, strictly separating CO₂e emissions avoided from personal exposure reduction.
   - Shareable Community Clean-Air Awareness Card generator.
6. **UrbanBreathing AI (Bilingual English & Hindi)**
   - Powered by `@google/genai` (configurable via `GEMINI_MODEL`, default `gemini-3.5-flash-lite`) with Zod schema validation and automatic deterministic fallback when `GEMINI_API_KEY` is unconfigured.

---

## Project Structure

```text
src/
├── app/
│   ├── api/                 # Server routes (/air-quality, /assistant, /geocode, /health, /plan)
│   ├── globals.css          # Tailwind & high-contrast accessibility tokens
│   ├── layout.tsx           # Root layout
│   └── page.tsx             # Entry shell
├── components/
│   ├── layout/              # AppShell navigation, accessibility toggles & disclaimer
│   ├── onboarding/          # OnboardingWizard + LocationStep, MembersStep, RoutinesStep, IndoorStep, PreferencesStep
│   ├── sections/            # HomeDashboard (+ DemoTourSection, FiveQuestionsSection), DailyPlanView, AirQualityView, IndoorAirView, SustainableLivingView, AssistantView, HouseholdView, SettingsView
│   └── ui/                  # AqiBadge, ProvenanceBadge, RecommendationCard
├── context/                 # AppContext state & caching
├── lib/
│   ├── ai/                  # Gemini service with bounded retries & deterministic fallback
│   ├── demo/                # Explicit Winter Smog demonstration fixtures
│   ├── engine/              # AQI math, clean-air windows, planner & planner-builders, indoor CADR, safety, sustainability
│   ├── i18n/                # English & Hindi translations
│   ├── knowledge/           # Verified environmental & health reference sources
│   ├── personas/            # Curated Indian cities & 4 household presets
│   ├── providers/           # CPCB, OpenAQ v3, WAQI, Open-Meteo, AirQualityService & HTTP helpers
│   ├── security/            # Rate limiting & payload size guards
│   └── storage/             # LocalStorage ProfileRepository abstraction
└── types/                   # Strict TypeScript domain contracts
```

---

## Technology Stack

- **Frontend:** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS, Lucide Icons, Recharts
- **Backend:** Next.js Server API Routes, Zod validation, per-IP rate limiting, security headers (`next.config.ts`), Vercel `bom1` region (`vercel.json`)
- **Generative AI:** `@google/genai` (server-side only)
- **Persistence:** LocalStorage via abstracted `ProfileRepository` (ready for database integration)
- **Testing:** Vitest (unit/integration) & Playwright (desktop + mobile E2E)

---

## Installation & Running Locally

```bash
# 1. Install dependencies
npm install

# 2. Configure environment variables (optional for fallback/demo; required for Gemini & CPCB/WAQI/OpenAQ)
cp .env.example .env.local

# 3. Start development server
npm run dev
```

Open `http://localhost:3000`.

### Build & Test Commands

```bash
npm run typecheck   # TypeScript verification
npm run lint        # ESLint verification
npm run test        # Vitest unit & integration suite
npm run build       # Production Next.js build
npm run start       # Run production build locally
npm run test:e2e    # Playwright end-to-end tests
```

---

## Deployment Instructions

UrbanBreathing is compatible with **Vercel**, **Cloudflare / Node.js hosts**, or **Docker** (`next build` + `next start`).
1. Push the repository to GitHub/GitLab.
2. Import into Vercel or your Node.js hosting provider.
3. Add environment variables from `.env.example` (`GEMINI_API_KEY`, `GEMINI_MODEL`, `CPCB_API_KEY`, `WAQI_API_TOKEN`, `OPENAQ_API_KEY`) in the host's server-side environment settings.
4. Build command: `npm run build`, Start command: `npm run start`.

---

## API Sources & Attribution

- **Central Pollution Control Board (CPCB) via data.gov.in** — Resource `3b01bcb8-0b14-4abf-b6f2-c1bfd384ba69`.
- **World Air Quality Index Project (WAQI / AQICN)** — Station observations & attributions.
- **OpenAQ v3** — Community & reference ambient air monitors.
- **Open-Meteo Air Quality & Geocoding APIs** — Hourly air quality forecasts sourced from Copernicus Atmosphere Monitoring Service (CAMS) / ECMWF.
- **Guidance Sources:** CPCB NAQI, WHO Global Air Quality Guidelines (2021), US EPA Guide to Air Cleaners in the Home, AirNow, American Lung Association, and India GHG Program (WRI India).

---

## Known Limitations

- Without server API keys (`CPCB_API_KEY`, `WAQI_API_TOKEN`, `OPENAQ_API_KEY`), live monitoring-station readings show an honest "Unavailable" state while Open-Meteo hourly forecasts and the optional **Demonstration Mode** (in Settings) remain available.
- Without `GEMINI_API_KEY`, the AI Assistant and Daily Planner operate in transparent Deterministic Fallback mode.
- Household profiles are currently stored locally in browser `localStorage` (no multi-device cloud sync in the MVP).
