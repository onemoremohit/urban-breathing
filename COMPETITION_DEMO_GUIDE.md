# UrbanBreathing — Competition Demonstration Guide

**Scenario:** Multi-Generational Indian Household in Delhi (*Father + Mother + 8-Year-Old School Child + 68-Year-Old Grandmother*)

---

## 8-Step Live Demonstration Walkthrough

1. **Household Onboarding:** Open **Home** → click **Setup Household Profile (2 mins)** (or click **Competition Demo Tour** → **Open Wizard**) to show progressive profiling of location, member roles, school/commute/walk schedules, indoor cooking/purifier setup, and EN/HI preferences.
2. **Live Location-Specific Pollution Information:** Inspect the top-right **1. What's Happening to the Air Today** snapshot and **Air Quality** tab showing live **CPCB (`data.gov.in`)** station observation (station name, distance, `within_city` relevance, `fresh` timestamp, India CPCB AQI & sub-indices) strictly separated from the **Open-Meteo** hourly forecast chart. *(If testing a severe-smog scenario offline/controlled, enable **Preview Winter Smog Fixture** — explicitly badged as Demonstration Mode.)*
3. **Identification of Household Priorities:** Point to **2. Household Members Needing Attention** on Home, highlighting Grandmother (68 yrs, morning walk + indoor air) and Child (8 yrs, school travel + evening play) alongside commuting parents.
4. **Personalized Daily Plan (Morning–Night):** Open **My Daily Plan** to demonstrate member-specific actions, coordinated multi-generational errand batching, Clean-Air Windows, and 9-field explainability (What, How, Why, Context, Benefit, Cost/Effort, Confidence, Limitations, Source).
5. **Indoor Air-Quality Recommendations:** Open **Indoor Air** to show the Ventilation Advisor, room-by-room priorities (Grandmother & Child bedrooms), Free/Low-Cost/Advanced filters, and live **CADR/ACH** purifier sizing calculator.
6. **Sustainable Alternatives & Impact Math:** Open **Sustainable Living** to show role-specific commute/household guides, WRI India CO₂e avoided vs. separate personal exposure explanation, and the copyable **Community Awareness Card**.
7. **Explainable Gemini AI:** Click **Ask AI Why** on any recommendation card (or open **AI Assistant**) to show server-side Gemini (`gemini-3.8-flash` primary / verified `gemini-3.5-flash-lite` fallback) answering in English or Hindi grounded in the family's exact profile and live air readings.
8. **Mark Actions Completed:** Click **Mark Completed** on a recommendation card on Home or My Daily Plan and inspect the updated completion counter in the Daily Plan & Household Impact Tracker.
