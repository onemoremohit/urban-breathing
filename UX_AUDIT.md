# UrbanBreathing — UI/UX & Accessibility Audit (Phase 15)

**Audit Date:** `2026-11-29`  
**Viewports Tested:** Desktop Chromium (`1280×720`) & Mobile Chrome (`Pixel 7`)

---

## 1. Section-by-Section Review
1. **Home Dashboard (`HomeDashboard.tsx`):** Redesigned first screen around the 4 essential decision questions (*What's happening to the air today?*, *Which household members need attention?*, *What should each person do?*, *What is the next useful action?*) plus an expandable 7-step Competition Demo Tour.
2. **Onboarding (`OnboardingWizard.tsx`):** 5-step progressive flow (Location w/ Open-Meteo search & geolocation, Members, Dynamic Routines, Optional Indoor Environment, Preferences & Summary).
3. **My Household (`HouseholdView.tsx`):** 4-persona instant switcher, member add/remove, commute editor, and city quick switcher.
4. **Air Quality (`AirQualityView.tsx`):** Clear separation of ground-station observations (`India CPCB`, `OpenAQ v3`) vs `Open-Meteo` hourly model forecast (`Recharts` responsive chart), station distance + `within_city` / `nearest_regional` relevance badge, plain-language glossary, and provider diagnostics.
5. **My Daily Plan (`DailyPlanView.tsx`):** Clean-Air Window cards, Morning/Afternoon/Evening/Night timeline, completion counter, and 9-field explainable `RecommendationCard`s.
6. **Indoor Air (`IndoorAirView.tsx`):** Ventilation Advisor, transparent CADR/ACH/AHAM 2/3 calculator, room-by-room guide with Free/Low-Cost/Advanced filters, and ozone warning.
7. **Sustainable Living (`SustainableLivingView.tsx`):** Impact tracker, WRI India CO₂e calculator with explicit exposure caveat, personalized implementation guides, and copyable Community Awareness Card.
8. **AI Assistant (`AssistantView.tsx`) & Settings (`SettingsView.tsx`):** Context strip, bilingual suggested chips, `aria-live="polite"` transcript, `modelUsed` display, EN/HI switcher, Large Text Mode, High Contrast Mode, and explicit Demo Smog toggle.

---

## 2. Accessibility & Mobile Fixes Applied in Phase 15
- Added keyboard `"Skip to main content"` link (`#main-content`) in `AppShell.tsx`.
- Increased mobile header button & nav chip touch targets (`min-h-[40px]` / `min-h-[36px]`) and added explicit `aria-label` and `aria-current="page"` attributes.
- Upgraded High Contrast Mode from a CSS filter to explicit high-contrast borders (`#334155`) and darker foreground text (`#020617` / `#1e293b`) in `globals.css`.
- Added `aria-live="polite"` and input `aria-label` in `AssistantView.tsx`.
- Verified zero horizontal overflow (`scrollWidth <= innerWidth + 2`) on desktop and mobile in Playwright E2E.
