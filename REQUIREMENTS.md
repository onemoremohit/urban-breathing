# UrbanBreathing — Functional & Non-Functional Requirements

## 1. Core Five Questions Answered
1. **What is happening to the air around me right now?** — Verified live observation (with source, station, timestamp, freshness, and AQI standard) + hourly forecast.
2. **How does this situation affect my family's daily routine?** — Dynamic household impact summary tailored to children, working professionals, senior citizens, or multi-generational households.
3. **What should each member of my family do differently?** — Member-aware Morning/Afternoon/Evening/Night action plan + Clean-Air Window recommendations.
4. **How can I make the air inside my house cleaner?** — Room-by-room guide, Ventilation Advisor, transparent CADR/ACH calculator, Free/Low-Cost/Advanced tiers.
5. **What sustainable alternatives can I adopt, and what difference will they make?** — Personalized transport & household alternatives with implementation steps, WRI India emission impact calculator, and action tracker.

## 2. Functional Requirements Summary
- **Onboarding & Profiles:** 5-step progressive wizard, Indian city geocoding + geolocation, multi-member age/role support, routine capture, indoor environment, EN/HI language & budget preferences, instant demo persona switcher for evaluation.
- **Air Quality Intelligence:** CPCB (`data.gov.in`), WAQI, OpenAQ v3, and Open-Meteo Forecast; never fabricate readings; never mix AQI scales; display missing fields honestly; stale data alerts; forecast charts via Recharts.
- **Daily Planner & Clean-Air Windows:** 9-field structured recommendation cards; completion/skip/cheaper-alternative/"Ask why" interactions.
- **Indoor Air Module:** Living room, Bedroom, Kitchen; Ventilation Advisor; CADR sizing calculator; strict no-ozone, no-100%-protection-claim rules.
- **Sustainability & Community:** Actionable guides, defensible emission factor calculator (separate from exposure), Household Impact Dashboard, Community Awareness Card generator.
- **Generative AI:** Server-side `@google/genai`, configurable model (`GEMINI_MODEL`), strict Zod output validation, Hindi/English support, graceful fallback when API key is missing.

## 3. Non-Functional Requirements
- **Accessibility & UX:** Mobile-first, high contrast, readable typography for older adults, keyboard navigable, ARIA-labeled controls, plain-language glossary.
- **Security & Privacy:** Zero API keys exposed to client; no sensitive profile PII logged server-side; no forced birthdates or sensitive medical diagnosis data.
- **Reliability & Testing:** API timeouts, bounded retries, caching, loading/empty/error/offline states, Vitest unit/integration suite, Playwright E2E suite.
