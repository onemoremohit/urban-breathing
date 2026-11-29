# UrbanBreathing — Project Plan

**Tagline:** *"Understand Your Air. Protect Your Family. Change Your Everyday."*  
**Challenge:** PromptWar Challenge 6 — Urban Air Quality Assistant

## Central Product Philosophy
> "Air quality data tells people what is happening. UrbanBreathing helps them decide what to do about it."

---

## Phased Execution Roadmap

### Phase 0: Product Architecture and Technical Foundation
- Establish Next.js (App Router), React, TypeScript, Tailwind CSS, Lucide icons, Recharts, Zod, `@google/genai`, Vitest, and Playwright.
- Define clean modular architecture with deterministic environmental/household logic separated from Generative AI explanation and external data providers.
- Create initial architecture, requirements, plan, and development log documents.

### Phase 1: Premium Environmental UI & Design System
- Build a calm, accessible, mobile-first environmental UI (sky blue, teal, forest green, warm slate neutrals, controlled AQI/warning tones).
- Implement full navigation across 8 sections: Home, My Daily Plan, Air Quality, Indoor Air, Sustainable Living, AI Assistant, My Household, Settings.
- Dynamic Home Dashboard answering the 5 core household questions without fabricated data.

### Phase 2: Personalized Onboarding & Household Intelligence
- Progressive 5-step onboarding wizard: Location (Open-Meteo Geocoding + curated Indian cities + browser geolocation), Household Members (age groups & roles), Daily Routine (dynamic per member), Indoor Environment (cooking fuel, ventilation, purifier), Preferences (EN/HI language, budget, WFH/public transport flexibility).
- LocalStorage persistence with profile editing, demo persona presets (Working Professional, Parent of School Child, Senior Citizen, Multi-Generational Family), and automatic household summary.

### Phase 3: Real-Time Air Quality Intelligence
- Provider-based integration layer:
  - `CPCBProvider` (data.gov.in resource `3b01bcb8-0b14-4abf-b6f2-c1bfd384ba69`)
  - `WAQIProvider` (AQICN geo/city feed)
  - `OpenAQProvider` (OpenAQ API v3 locations/latest)
  - `OpenMeteoProvider` (Open-Meteo Air Quality forecast — strictly separated from ground observations)
- Centralized `AirQualityService` with source priority, freshness detection, response normalization, caching, retry/timeout handling, and strict separation of India CPCB AQI, US AQI, European AQI, and raw pollutant concentrations.
- Official CPCB piecewise linear sub-index calculation where valid raw 24-hr/8-hr concentrations exist, never manufacturing AQI when criteria aren't met.

### Phase 4: Personalized Daily Action & Exposure Planner
- Deterministic household-aware daily planner (Morning, Afternoon, Evening, Night) driven by household routines, indoor setup, live observation, and hourly forecast.
- "Find My Clean-Air Windows" forecast analyzer identifying comparatively lower-pollution periods (without ever claiming air is "completely safe").
- Structured 9-part recommendation cards (What, How, Why, Today's Context, Benefit, Cost, Effort, Confidence, Source) with completion tracking, skip, cheaper alternative lookup, and "Ask AI Why".

### Phase 5: Indoor Air Quality Intelligence
- "Make Your Home a Cleaner-Air Space" organized by Living Room, Bedroom (priority for children/seniors), and Kitchen.
- Indoor Ventilation Advisor comparing live/forecast outdoor PM2.5/AQI with user preferences.
- Transparent Air Purifier Sizing & CADR Assistant (`Required CADR = Room Volume × Target ACH / 60` + AHAM 2/3 benchmark), favoring mechanical HEPA and explicitly warning against ozone generators.
- Budget-tiered improvements: Free, Low-Cost, Advanced.

### Phase 6: Sustainable Alternatives & Impact Calculator
- "Small Changes. Cleaner Tomorrow." covering personalized transport alternatives and cleaner household practices.
- Structured implementation guide for each alternative (current behavior, suggested alternative, suitability, steps, cost, practical difficulties, environmental benefit, limitations).
- Interactive Impact Calculator using documented WRI India / India GHG Program emission factors with transparent formulas, strictly separating CO₂e emissions reduction from personal exposure reduction.
- Household Impact Dashboard & Action Tracker.

### Phase 7: Generative AI Integration
- Hybrid intelligence: Deterministic engine enforces safety thresholds, calculations, and eligibility; Google Gemini (`@google/genai`, configurable via `GEMINI_MODEL`, default `gemini-2.5-flash`) personalizes wording, generates practical implementation steps, explains reasoning, and powers the bilingual "UrbanBreathing AI" chat assistant.
- Strict Zod schema validation on structured Gemini outputs, with deterministic fallback when `GEMINI_API_KEY` is absent or AI fails.

### Phase 8: Knowledge, Safety & Trust
- Curated authoritative knowledge base (CPCB, WHO, US EPA, AirNow, American Lung Association) with verified reference links and plain-language glossary (PM2.5, PM10, AQI, CADR, ACH).
- Non-medical-advice guardrails and emergency symptom guidance.

### Phase 9: Accessibility & Localization (English / Hindi)
- Complete English and Hindi UI switching, extensible i18n dictionary architecture, large readable typography, high contrast, keyboard navigation, and ARIA attributes.

### Phase 10–12: Reliability, Differentiation, Testing & Delivery
- Community Action Mode generating shareable neighborhood clean-air awareness cards (with clear disclaimer distinguishing individual vs. community impact).
- Unit & integration tests via Vitest covering all 15 required scenarios.
- End-to-end verification via Playwright across desktop and mobile viewports.
- Full production build and comprehensive documentation (`README.md`, `ARCHITECTURE.md`, `API_INTEGRATION.md`, `ENVIRONMENT_SETUP.md`, `TESTING.md`, `DEVELOPMENT_LOG.md`).
