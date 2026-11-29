# Environment Setup Guide

Copy `.env.example` to `.env.local` in the project root:

```bash
cp .env.example .env.local
```

## Environment Variables

| Variable | Required? | Purpose | How to Obtain |
| :--- | :--- | :--- | :--- |
| `GEMINI_API_KEY` | Optional (enables full GenAI) | Server-side Google Gemini API key for plan personalization and UrbanBreathing AI chat | Create a key in [Google AI Studio](https://aistudio.google.com/apikey) |
| `GEMINI_MODEL` | Optional (default: `gemini-2.5-flash`) | Configurable stable Gemini model ID | Keep `gemini-2.5-flash` or set another supported stable model |
| `CPCB_API_KEY` | Optional (enables official India CPCB) | data.gov.in API key for resource `3b01bcb8-0b14-4abf-b6f2-c1bfd384ba69` | Register on [data.gov.in](https://data.gov.in/) |
| `WAQI_API_TOKEN` | Optional (enables WAQI station fallback) | AQICN API token | Request a free token at [aqicn.org/data-platform/token](https://aqicn.org/data-platform/token/) |
| `OPENAQ_API_KEY` | Optional (enables OpenAQ v3) | OpenAQ API v3 key | Register on [explore.openaq.org](https://explore.openaq.org/) |
| `OPEN_METEO_API_KEY` | Optional | Only required for commercial/high-volume Open-Meteo plans | [open-meteo.com](https://open-meteo.com/) |

## Graceful Fallback Behavior
- **No `GEMINI_API_KEY`:** All deterministic daily plans, Clean-Air Windows, CADR sizing, Sustainability calculators, and fallback assistant answers continue working normally.
- **No station observation keys (`CPCB_API_KEY`, `WAQI_API_TOKEN`, `OPENAQ_API_KEY`):** Station readings display honestly as *Unavailable* (never fabricated), Open-Meteo hourly forecasts load separately, and you can toggle **Demonstration Mode** in **Settings** to preview severe winter smog behavior.
