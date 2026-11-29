"use client";

import React from "react";
import { Activity, Bot, CalendarCheck2, Leaf, Users, Wind } from "lucide-react";
import type { NavSectionId } from "@/components/layout/AppShell";

interface FiveQuestionsSectionProps {
  title: string;
  quickJumpAiLabel: string;
  observationSummary: string;
  memberCount: number;
  scheduledActionsCount: number;
  ventilationHeadline: string;
  onNavigate: (section: NavSectionId) => void;
}

/**
 * 5-question quick-navigation summary card on the home dashboard.
 */
export function FiveQuestionsSection({
  title,
  quickJumpAiLabel,
  observationSummary,
  memberCount,
  scheduledActionsCount,
  ventilationHeadline,
  onNavigate,
}: FiveQuestionsSectionProps) {
  const items = [
    {
      q: "1. What is happening right now?",
      a: observationSummary,
      nav: "air_quality" as NavSectionId,
      icon: Activity,
    },
    {
      q: "2. How does it affect our routine?",
      a: `${memberCount} family profile(s) mapped`,
      nav: "household" as NavSectionId,
      icon: Users,
    },
    {
      q: "3. What should each member do?",
      a: `${scheduledActionsCount} scheduled actions`,
      nav: "daily_plan" as NavSectionId,
      icon: CalendarCheck2,
    },
    {
      q: "4. How to clean indoor air?",
      a: ventilationHeadline,
      nav: "indoor_air" as NavSectionId,
      icon: Wind,
    },
    {
      q: "5. What sustainable choices help?",
      a: "Commute & home impact math",
      nav: "sustainable" as NavSectionId,
      icon: Leaf,
    },
  ];

  return (
    <section aria-label={title} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <h2 className="text-base font-bold text-slate-900">{title}</h2>
      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.q}
              type="button"
              onClick={() => onNavigate(item.nav)}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-left transition hover:border-teal-300 hover:bg-teal-50/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-1"
            >
              <div>
                <Icon className="h-4 w-4 text-teal-700" aria-hidden="true" />
                <p className="mt-2 text-xs font-bold text-slate-900">{item.q}</p>
              </div>
              <p className="mt-2 text-xs text-slate-600">{item.a}</p>
            </button>
          );
        })}
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => onNavigate("assistant")}
          className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 focus-visible:ring-offset-1"
        >
          <Bot className="h-4 w-4" aria-hidden="true" />
          {quickJumpAiLabel}
        </button>
      </div>
    </section>
  );
}
