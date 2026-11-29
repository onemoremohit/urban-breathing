"use client";

import React from "react";
import {
  Activity,
  Bot,
  CalendarCheck2,
  FlaskConical,
  Home,
  Leaf,
  MapPin,
  RefreshCw,
  Settings,
  ShieldAlert,
  Users,
  Wind,
} from "lucide-react";
import { useApp } from "@/context/AppContext";

export type NavSectionId =
  | "home"
  | "daily_plan"
  | "air_quality"
  | "indoor_air"
  | "sustainable"
  | "assistant"
  | "household"
  | "settings";

interface AppShellProps {
  activeSection: NavSectionId;
  onNavigate: (id: NavSectionId) => void;
  children: React.ReactNode;
}

export function AppShell({ activeSection, onNavigate, children }: AppShellProps) {
  const {
    profile,
    t,
    language,
    setLanguage,
    demoMode,
    toggleDemoMode,
    refreshAirQuality,
    loadingAq,
  } = useApp();

  const navItems: Array<{ id: NavSectionId; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: "home", label: t.nav.home, icon: Home },
    { id: "daily_plan", label: t.nav.dailyPlan, icon: CalendarCheck2 },
    { id: "air_quality", label: t.nav.airQuality, icon: Activity },
    { id: "indoor_air", label: t.nav.indoorAir, icon: Wind },
    { id: "sustainable", label: t.nav.sustainable, icon: Leaf },
    { id: "assistant", label: t.nav.assistant, icon: Bot },
    { id: "household", label: t.nav.household, icon: Users },
    { id: "settings", label: t.nav.settings, icon: Settings },
  ];

  const mobilePrimaryIds: NavSectionId[] = ["home", "daily_plan", "air_quality", "indoor_air", "assistant"];

  const textScaleClass = profile.preferences.largeTextMode ? "text-[17px] leading-relaxed" : "text-base";

  return (
    <div
      data-high-contrast={profile.preferences.highContrastMode ? "true" : "false"}
      className={`min-h-screen bg-[#f4f8f9] text-slate-900 ${textScaleClass}`}
    >
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-teal-700 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to main content
      </a>
      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-slate-200 bg-white lg:flex">
        <div className="border-b border-slate-200 px-5 py-5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-600 text-white shadow-sm">
              <Wind className="h-5 w-5" />
            </div>
            <div>
              <span className="block text-lg font-bold tracking-tight text-slate-900">{t.appName}</span>
              <span className="block text-[11px] font-medium text-teal-700">Household Air Intelligence</span>
            </div>
          </div>
          <p className="mt-2 text-xs text-slate-500">{t.tagline}</p>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Main Navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                aria-current={active ? "page" : undefined}
                className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm font-medium transition ${
                  active
                    ? "bg-teal-50 text-teal-900 border border-teal-200"
                    : "text-slate-700 hover:bg-slate-50 hover:text-slate-900 border border-transparent"
                }`}
              >
                <Icon className={`h-4 w-4 shrink-0 ${active ? "text-teal-700" : "text-slate-500"}`} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="border-t border-slate-200 p-4 text-xs text-slate-600 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 font-medium text-slate-800">
              <MapPin className="h-3.5 w-3.5 text-sky-600" />
              {profile.location.city}
            </span>
            <button
              type="button"
              onClick={() => setLanguage(language === "en" ? "hi" : "en")}
              className="rounded-md border border-slate-200 px-2 py-0.5 font-semibold text-slate-700 hover:bg-slate-100"
            >
              {language === "en" ? "हिंदी" : "EN"}
            </button>
          </div>
          <button
            type="button"
            onClick={() => void refreshAirQuality(true)}
            disabled={loadingAq}
            className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loadingAq ? "animate-spin" : ""}`} />
            {t.common.refresh}
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="lg:pl-64 pb-24 lg:pb-10">
        {/* Top Mobile Header + Compact Nav Strip */}
        <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur px-4 py-3 lg:px-8">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
            <div className="flex items-center gap-2 lg:hidden">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-600 text-white">
                <Wind className="h-4 w-4" />
              </div>
              <div>
                <span className="block text-sm font-bold text-slate-900">{t.appName}</span>
                <span className="flex items-center gap-1 text-[11px] text-slate-600">
                  <MapPin className="h-3 w-3 text-sky-600" />
                  {profile.location.city}
                </span>
              </div>
            </div>

            <div className="hidden lg:flex items-center gap-2 text-sm text-slate-600">
              <MapPin className="h-4 w-4 text-sky-600" />
              <span className="font-semibold text-slate-900">
                {profile.location.city}, {profile.location.state}
              </span>
              <span className="text-slate-300">|</span>
              <span>
                {profile.members.length} household member{profile.members.length === 1 ? "" : "s"}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setLanguage(language === "en" ? "hi" : "en")}
                className="min-h-[40px] rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                aria-label="Switch language"
              >
                {language === "en" ? "हिंदी / HI" : "English / EN"}
              </button>
              <button
                type="button"
                onClick={() => void refreshAirQuality(true)}
                disabled={loadingAq}
                aria-label={t.common.refresh}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loadingAq ? "animate-spin" : ""}`} />
                <span className="hidden sm:inline">{t.common.refresh}</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate("household")}
                aria-label={t.nav.household}
                className="lg:hidden min-h-[40px] rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700"
              >
                <Users className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Mobile secondary nav overflow chips */}
          <div className="mt-2.5 flex items-center gap-1.5 overflow-x-auto pb-1 lg:hidden">
            {navItems.map((item) => {
              const active = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  aria-current={active ? "page" : undefined}
                  className={`shrink-0 min-h-[36px] rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                    active
                      ? "bg-teal-600 text-white"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </header>

        {/* Explicit Demonstration Banner (only when toggled on by user) */}
        {demoMode && (
          <div className="border-b border-amber-300 bg-amber-50 px-4 py-2.5 text-xs text-amber-950 lg:px-8">
            <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2">
              <span className="flex items-center gap-2 font-medium">
                <FlaskConical className="h-4 w-4 text-amber-700 shrink-0" />
                {t.common.demoBanner}
              </span>
              <button
                type="button"
                onClick={() => toggleDemoMode(false)}
                className="rounded-md border border-amber-400 bg-white px-2.5 py-1 font-semibold text-amber-900 hover:bg-amber-100"
              >
                {t.common.exitDemo}
              </button>
            </div>
          </div>
        )}

        <main id="main-content" className="mx-auto max-w-6xl px-4 py-6 lg:px-8">{children}</main>

        {/* Safety & Non-Medical Guidance Footer */}
        <footer className="mx-auto mt-8 max-w-6xl border-t border-slate-200 px-4 py-5 text-xs text-slate-600 lg:px-8">
          <div className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-white p-3.5">
            <ShieldAlert className="h-4 w-4 shrink-0 text-teal-700 mt-0.5" />
            <div>
              <p className="font-semibold text-slate-800">{t.common.disclaimerTitle}</p>
              <p className="mt-1 leading-relaxed">
                {language === "hi"
                  ? "UrbanBreathing केवल पर्यावरणीय और घरेलू सुरक्षा जानकारी के लिए है, यह चिकित्सीय निदान या उपचार नहीं है। गंभीर सांस लेने में तकलीफ, सीने में दर्द या चक्कर आने पर तुरंत डॉक्टर या आपातकालीन सेवा (108 / 112) से संपर्क करें।"
                  : "UrbanBreathing provides environmental and household protection guidance for educational purposes only — it does not offer medical diagnosis or treatment. If anyone experiences severe breathlessness, chest pain, or wheezing, seek medical help or emergency services (108 / 112 in India) immediately."}
              </p>
            </div>
          </div>
        </footer>
      </div>

      {/* Mobile Compact Bottom Nav */}
      <nav
        className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t border-slate-200 bg-white py-1.5 lg:hidden"
        aria-label="Mobile Quick Navigation"
      >
        {navItems
          .filter((item) => mobilePrimaryIds.includes(item.id))
          .map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`flex flex-col items-center gap-0.5 px-2 py-1 text-[11px] font-medium ${
                  active ? "text-teal-700" : "text-slate-600"
                }`}
              >
                <Icon className="h-4 w-4" />
                <span className="max-w-[68px] truncate">{item.label}</span>
              </button>
            );
          })}
      </nav>
    </div>
  );
}
