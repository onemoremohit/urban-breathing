# Testing Guide

UrbanBreathing includes both a **Vitest** unit/integration suite and a **Playwright** end-to-end browser suite.

## 1. Unit & Integration Tests (`npm run test`)
Located in `tests/unit/`:
- `aqi-and-providers.test.ts` — Official CPCB sub-index math, ≥3-pollutant + PM validation rule, US EPA vs CPCB standard separation, missing pollutant null preservation, freshness classification (`fresh`, `aging`, `stale`, `unavailable`), and provider priority selection.
- `planner-and-calculators.test.ts` — Persona differentiation (Working Professional, Parent of School Child, Senior Citizen, Multi-Generational Family), household summary generation, Clean-Air Window analyzer (no "completely safe" claims), CADR/ACH/AHAM 2/3 calculations, and WRI India CO₂e impact math.
- `ai-and-safety.test.ts` — Gemini JSON schema validation, markdown fence stripping, invalid JSON rejection, safety language enforcement, and English/Hindi translation completeness.

## 2. End-to-End Browser Tests (`npm run test:e2e`)
Located in `tests/e2e/urbanbreathing.spec.ts`:
- Runs against a live Next.js server across Chromium Desktop and Mobile Chrome (`Pixel 7`).
- Verifies onboarding wizard completion, navigation across modules, CADR calculator, Impact Calculator, Community Awareness Card, 4-persona switching, English/Hindi UI switching, and zero browser console errors.
