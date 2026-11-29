"use client";

import React, { useEffect, useState } from "react";
import { Eye, FlaskConical, Globe, RefreshCw, Server } from "lucide-react";
import { useApp } from "@/context/AppContext";

interface Props {
  onRestartOnboarding: () => void;
}

interface HealthResponse {
  status: string;
  providers: {
    gemini: { configured: boolean; model: string };
    cpcb: { configured: boolean };
    waqi: { configured: boolean };
    openaq: { configured: boolean };
    openMeteo: { configured: boolean; note: string };
  };
}

export function SettingsView({ onRestartOnboarding }: Props) {
  const { profile, updateProfile, language, setLanguage, demoMode, toggleDemoMode, t } = useApp();
  const [health, setHealth] = useState<HealthResponse | null>(null);

  useEffect(() => {
    fetch("/api/health")
      .then((r) => r.json())
      .then((data: HealthResponse) => setHealth(data))
      .catch(() => setHealth(null));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">{t.settings.title}</h1>
        <p className="text-sm text-slate-600">{t.settings.subtitle}</p>
      </div>

      {/* Language Selection */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
          <Globe className="h-4 w-4 text-teal-700" />
          {t.settings.languageLabel}
        </h2>
        <div className="mt-3 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => setLanguage("en")}
            className={`rounded-xl border px-4 py-2 text-sm font-semibold ${
              language === "en"
                ? "border-teal-600 bg-teal-50 text-teal-900"
                : "border-slate-200 text-slate-700"
            }`}
          >
            English
          </button>
          <button
            type="button"
            onClick={() => setLanguage("hi")}
            className={`rounded-xl border px-4 py-2 text-sm font-semibold ${
              language === "hi"
                ? "border-teal-600 bg-teal-50 text-teal-900"
                : "border-slate-200 text-slate-700"
            }`}
          >
            हिंदी (Hindi)
          </button>
        </div>
      </section>

      {/* Accessibility */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
        <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
          <Eye className="h-4 w-4 text-sky-700" />
          {t.settings.accessibilityLabel}
        </h2>
        <label className="flex items-center gap-3 text-sm text-slate-800">
          <input
            type="checkbox"
            checked={profile.preferences.largeTextMode}
            onChange={(e) =>
              updateProfile({
                ...profile,
                preferences: { ...profile.preferences, largeTextMode: e.target.checked },
              })
            }
          />
          {t.settings.largeText}
        </label>
        <label className="flex items-center gap-3 text-sm text-slate-800">
          <input
            type="checkbox"
            checked={profile.preferences.highContrastMode}
            onChange={(e) =>
              updateProfile({
                ...profile,
                preferences: { ...profile.preferences, highContrastMode: e.target.checked },
              })
            }
          />
          {t.settings.highContrast}
        </label>
      </section>

      {/* Explicit Demonstration Mode */}
      <section className="rounded-2xl border border-amber-200 bg-white p-5 shadow-sm space-y-3">
        <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
          <FlaskConical className="h-4 w-4 text-amber-700" />
          {t.settings.demoModeTitle}
        </h2>
        <p className="text-xs text-slate-600">{t.settings.demoModeDesc}</p>
        <label className="flex items-center gap-3 text-sm font-medium text-slate-900">
          <input
            type="checkbox"
            checked={demoMode}
            onChange={(e) => toggleDemoMode(e.target.checked)}
          />
          Enable Explicit Winter Smog Demonstration Mode
        </label>
      </section>

      {/* Server Provider Configuration Status */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
        <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
          <Server className="h-4 w-4 text-teal-700" />
          {t.settings.providerStatus}
        </h2>
        {health ? (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 text-xs">
            {[
              {
                name: `Gemini AI (${health.providers.gemini.model})`,
                ok: health.providers.gemini.configured,
                hint: "Set GEMINI_API_KEY in .env.local",
              },
              {
                name: "CPCB (data.gov.in)",
                ok: health.providers.cpcb.configured,
                hint: "Set CPCB_API_KEY in .env.local",
              },
              {
                name: "WAQI / AQICN (Optional)",
                ok: health.providers.waqi.configured,
                hint: health.providers.waqi.configured
                  ? "WAQI_API_TOKEN configured"
                  : "Optional extra provider (intentionally unconfigured)",
              },
              {
                name: "OpenAQ v3",
                ok: health.providers.openaq.configured,
                hint: "Set OPENAQ_API_KEY in .env.local",
              },
              {
                name: "Open-Meteo Forecast & Geocoding",
                ok: health.providers.openMeteo.configured,
                hint: health.providers.openMeteo.note,
              },
            ].map((item) => (
              <div
                key={item.name}
                className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-3"
              >
                <div>
                  <p className="font-semibold text-slate-900">{item.name}</p>
                  <p className="text-slate-500">{item.hint}</p>
                </div>
                <span
                  className={`rounded-full px-2.5 py-0.5 font-semibold ${
                    item.ok ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-900"
                  }`}
                >
                  {item.ok ? "Configured" : "Fallback"}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-slate-500">Checking server provider configuration...</p>
        )}

        <div className="pt-2">
          <button
            type="button"
            onClick={onRestartOnboarding}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            {t.settings.resetProfile}
          </button>
        </div>
      </section>
    </div>
  );
}
