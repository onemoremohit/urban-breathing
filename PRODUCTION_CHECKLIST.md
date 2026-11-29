# UrbanBreathing — Production Readiness Checklist

**Release Version:** `1.0.0`  
**Audit Date:** `2026-11-29`

---

## Status Legend
- **Prepared & Locally Verified:** Built, tested, and verified on local production build (`next build` + `next start`).
- **Pending Hosted Verification:** Requires live Preview/Production Vercel URL after deployment.

---

## 1. Security & Secrets Hygiene
- [x] **Prepared & Verified:** `.env.local` ignored by `.gitignore` and untracked in Git.
- [x] **Prepared & Verified:** Zero `NEXT_PUBLIC_*` private API keys; all credentials read strictly server-side.
- [x] **Prepared & Verified:** `redactSecrets()` strips `api-key`, `token`, and Google key patterns from server error messages/logs.
- [x] **Prepared & Verified:** `poweredByHeader: false` enabled in `next.config.ts`.

## 2. Public API Protection & Serverless Reliability
- [x] **Prepared & Verified:** `/api/assistant` protected by `128 KB` payload cap (`413`), `1000`-char question cap, `12`-turn history cap, and `15 req/min/IP` rate limit (`429` + `Retry-After`).
- [x] **Prepared & Verified:** `/api/plan` protected by `128 KB` payload cap (`413`), strict Zod validation, and `20 req/min/IP` rate limit (`429`).
- [x] **Prepared & Verified:** `/api/air-quality` (`40 req/min/IP`) and `/api/geocode` (`60 req/min/IP`) protected with Zod validation and safe `500` error handling.
- [x] **Prepared & Verified:** Primary Gemini model updated to verified `gemini-3.5-flash-lite` (`~1s` latency) with bounded timeouts (`8s`) and deterministic fallback — preventing Vercel 10s serverless timeouts.
- [!] **Known Serverless Limitation:** Rate limiting uses in-memory per-instance buckets (`src/lib/security/rate-limit.ts`). Across concurrent serverless instances or cold starts on Vercel, counters are per-instance rather than globally shared (global enforcement would require Upstash Redis or Vercel WAF in a future phase).

## 3. Code Quality & Automated Gates
- [x] `npm run test` (Vitest unit & integration suite)
- [x] `npm run typecheck` (`tsc --noEmit`)
- [x] `npm run lint` (`next lint`)
- [x] `npm run build` (`next build`)
- [x] `npx playwright test` (Desktop Chromium & Mobile Pixel 7 E2E)

## 4. Hosted Deployment Verification (`https://urban-breathing.vercel.app`)
- [x] Deployed to Vercel with `GEMINI_API_KEY`, `GEMINI_MODEL=gemini-3.5-flash-lite`, `CPCB_API_KEY`, `OPENAQ_API_KEY`.
- [x] Verified `scripts/verify-hosted.mjs` across `/`, `/api/health`, `/api/geocode`, `/api/air-quality` (Delhi, Bengaluru, Jaipur), `/api/plan`, and `/api/assistant` (EN & HI).
- [x] Executed Playwright E2E (`chromium` & `mobile-chrome` Pixel 7) against `https://urban-breathing.vercel.app` (`2 passed (6.9s)`, zero console errors).
- [x] Documented live hosted verification & CPCB region finding in [HOSTED_TEST_REPORT.md](HOSTED_TEST_REPORT.md).
