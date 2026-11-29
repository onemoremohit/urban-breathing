# UrbanBreathing — Vercel Deployment Guide

This guide walks through deploying **UrbanBreathing** safely to **Vercel** (Preview first, then Production) without exposing any API credentials.

---

## 1. Connect the GitHub Repository
1. Ensure `.env.local` is **not** committed (`.gitignore` excludes `.env*` and `.env.local`).
2. Push your verified local branch to your GitHub repository.
3. Sign in to [vercel.com](https://vercel.com) with your GitHub account.

## 2. Import the Next.js Project
1. Click **Add New… → Project** in the Vercel Dashboard.
2. Select your UrbanBreathing GitHub repository and click **Import**.
3. Confirm Vercel auto-detects:
   - **Framework Preset:** `Next.js`
   - **Build Command:** `npm run build`
   - **Install Command:** `npm install`
   - **Output Directory:** `.next` (default)

## 3. Configure Server-Side Environment Variables
In the **Environment Variables** section of the import screen (or **Project Settings → Environment Variables**), add **only** the required server-side variables:

| Variable Name | Value Guidance | Environments |
| :--- | :--- | :--- |
| `GEMINI_API_KEY` | Your Google AI Studio API key | **Preview** & **Production** |
| `GEMINI_MODEL` | `gemini-3.5-flash-lite` *(verified fast model for competition stability)* | **Preview** & **Production** |
| `CPCB_API_KEY` | Your `data.gov.in` API key (resource `3b01bcb8-0b14-4abf-b6f2-c1bfd384ba69`) | **Preview** & **Production** |
| `OPENAQ_API_KEY` | Your OpenAQ v3 API key | **Preview** & **Production** |

> [!IMPORTANT]
> - **WAQI (`WAQI_API_TOKEN`) is intentionally excluded** and does not need to be configured.
> - **Do NOT prefix any API key with `NEXT_PUBLIC_`.** All four keys above are read strictly in Next.js server routes.

## 4. Select Preview and Production Environments
- Check both **Preview** and **Production** when adding the 4 environment variables so Preview builds can be tested end-to-end before promoting to Production.

## 5. Deploy a Preview Version
1. Push a commit to a non-production branch (or open a Pull Request, or click **Deploy** on a preview branch).
2. Wait for Vercel to finish `npm run build` and assign a Preview URL (e.g., `https://urban-breathing-git-...vercel.app`).

## 6. Verify All Integrations on the Preview URL
Once the Preview URL is live, verify:
- `GET https://<preview-url>/api/health` returns `gemini.configured: true`, `gemini.model: "gemini-3.5-flash-lite"`, `cpcb.configured: true`, `openaq.configured: true`, `openMeteo.configured: true`, and `waqi.configured: false`.
- Or run our included non-secret verification helper:
  ```bash
  node scripts/verify-hosted.mjs https://<preview-url>
  ```
- Open the Preview URL in desktop and mobile browsers to confirm Onboarding, Household Personas, Live CPCB/OpenAQ/Open-Meteo data, Daily Planner, Clean-Air Windows, Indoor CADR, Sustainable Living, Gemini AI Assistant, and English/Hindi switching.

## 7. Promote the Verified Release to Production
1. After all Preview checks pass, open the verified Preview deployment in Vercel.
2. Merge the PR into `main` (or click **Promote to Production** in Vercel Deployments).
3. Re-check `/api/health` and the homepage on the final Production domain.
