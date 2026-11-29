"use client";

import React from "react";
import { Bot, CalendarCheck2, FlaskConical, ShieldAlert, Sparkles } from "lucide-react";
import type { HouseholdMember, StructuredRecommendation } from "@/types/domain";
import type { NavSectionId } from "@/components/layout/AppShell";

export interface MemberAttentionStatus {
  member: HouseholdMember;
  attention: "High Attention" | "Moderate Attention" | "Routine Care";
  reason: string;
  actionHeadline: string;
}

interface HomeAttentionGridProps {
  city: string;
  memberStatuses: MemberAttentionStatus[];
  nextUsefulAction: StructuredRecommendation | null;
  showDemoGuide: boolean;
  onToggleDemoGuide: () => void;
  onNavigate: (section: NavSectionId) => void;
  onAskAi: (question: string) => void;
}

/**
 * Above-the-fold 3-column grid answering Questions 2, 3, and 4:
 * member attention levels, per-person actions, and next immediate action.
 */
export function HomeAttentionGrid({
  city,
  memberStatuses,
  nextUsefulAction,
  showDemoGuide,
  onToggleDemoGuide,
  onNavigate,
  onAskAi,
}: HomeAttentionGridProps) {
  return (
    <div className="mt-5 grid grid-cols-1 gap-4 border-t border-slate-100 pt-5 lg:grid-cols-3">
      <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
        <h2 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-600">
          <ShieldAlert className="h-3.5 w-3.5 text-amber-600" />
          2. Household Members Needing Attention
        </h2>
        <ul className="mt-3 space-y-2">
          {memberStatuses.map(({ member, attention, reason }) => (
            <li
              key={member.id}
              className="flex items-start justify-between gap-2 rounded-lg bg-white p-2.5 border border-slate-200 text-xs"
            >
              <div>
                <p className="font-semibold text-slate-900">{member.label}</p>
                <p className="text-slate-600">{reason}</p>
              </div>
              <span
                className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                  attention === "High Attention"
                    ? "bg-rose-100 text-rose-800"
                    : attention === "Moderate Attention"
                    ? "bg-amber-100 text-amber-900"
                    : "bg-emerald-100 text-emerald-800"
                }`}
              >
                {attention}
              </span>
            </li>
          ))}
        </ul>
      </div>

      <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-600">
            <CalendarCheck2 className="h-3.5 w-3.5 text-teal-700" />
            3. What Each Person Should Do
          </h2>
          <button
            type="button"
            onClick={() => onNavigate("daily_plan")}
            className="text-xs font-semibold text-teal-700 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 rounded"
          >
            Full Plan
          </button>
        </div>
        <ul className="mt-3 space-y-2">
          {memberStatuses.map(({ member, actionHeadline }) => (
            <li
              key={member.id}
              className="rounded-lg bg-white p-2.5 border border-slate-200 text-xs"
            >
              <span className="font-semibold text-teal-900">{member.label}: </span>
              <span className="text-slate-700">{actionHeadline}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="rounded-xl border border-teal-200 bg-teal-50/50 p-4 flex flex-col justify-between">
        <div>
          <h2 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-teal-900">
            <Sparkles className="h-3.5 w-3.5 text-teal-700" />
            4. Next Useful Action Right Now
          </h2>
          {nextUsefulAction ? (
            <div className="mt-3 space-y-1.5 text-xs">
              <p className="text-sm font-bold text-slate-900">{nextUsefulAction.title}</p>
              <p className="text-slate-700">{nextUsefulAction.what}</p>
              <p className="text-teal-900 font-medium">
                {nextUsefulAction.cost} • {nextUsefulAction.effort} • {nextUsefulAction.confidence} confidence
              </p>
            </div>
          ) : (
            <p className="mt-3 text-xs text-slate-600">Loading next priority action...</p>
          )}
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() =>
              onAskAi(
                `Explain why "${nextUsefulAction?.title ?? "today's actions"}" was recommended for our household in ${city}.`
              )
            }
            className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:ring-offset-1"
          >
            <Bot className="h-3.5 w-3.5" />
            Ask AI Why
          </button>
          <button
            type="button"
            onClick={onToggleDemoGuide}
            className="inline-flex items-center gap-1.5 rounded-lg border border-teal-300 bg-white px-3 py-1.5 text-xs font-semibold text-teal-900 hover:bg-teal-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-1"
          >
            <FlaskConical className="h-3.5 w-3.5" />
            {showDemoGuide ? "Hide Demo Tour" : "Competition Demo Tour"}
          </button>
        </div>
      </div>
    </div>
  );
}
