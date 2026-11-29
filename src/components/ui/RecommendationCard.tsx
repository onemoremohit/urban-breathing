"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  HelpCircle,
  SkipForward,
  Sparkles,
  Wallet,
} from "lucide-react";
import type { StructuredRecommendation } from "@/types/domain";
import { useApp } from "@/context/AppContext";

interface Props {
  card: StructuredRecommendation;
  onAskAi?: (question: string) => void;
}

export function RecommendationCard({ card, onAskAi }: Props) {
  const { tracker, toggleCompleteAction, toggleSkipAction, t } = useApp();
  const [expanded, setExpanded] = useState(false);
  const [showCheaper, setShowCheaper] = useState(false);

  const isCompleted = tracker.completedIds.includes(card.id);
  const isSkipped = tracker.skippedIds.includes(card.id);

  return (
    <article
      className={`rounded-xl border p-4 transition-colors ${
        isCompleted
          ? "border-emerald-300 bg-emerald-50/40"
          : isSkipped
          ? "border-slate-200 bg-slate-50 opacity-75"
          : "border-slate-200 bg-white shadow-sm"
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {card.targetMemberLabels.map((lbl) => (
            <span
              key={lbl}
              className="rounded-md bg-sky-50 px-2 py-0.5 text-xs font-semibold text-sky-800 border border-sky-200"
            >
              {lbl}
            </span>
          ))}
          <span
            className={`rounded-md px-2 py-0.5 text-xs font-medium border ${
              card.priority === "high"
                ? "bg-amber-50 text-amber-900 border-amber-200"
                : "bg-slate-50 text-slate-700 border-slate-200"
            }`}
          >
            {card.cost} • {card.effort}
          </span>
        </div>

        <span className="text-xs font-medium text-slate-500">
          Confidence: <strong className="text-slate-700">{card.confidence}</strong>
        </span>
      </div>

      <h3 className="mt-2.5 text-base font-semibold text-slate-900">{card.title}</h3>

      <div className="mt-2 space-y-1.5 text-sm text-slate-700">
        <p>
          <strong className="text-slate-900">What: </strong>
          {card.what}
        </p>
        <p>
          <strong className="text-slate-900">How: </strong>
          {card.how}
        </p>
      </div>

      {showCheaper && card.cheaperAlternative && (
        <div className="mt-3 rounded-lg border border-teal-200 bg-teal-50/70 p-3 text-sm text-teal-950">
          <p className="font-semibold flex items-center gap-1.5">
            <Wallet className="h-4 w-4 text-teal-700" />
            Lower-Cost / Free Alternative
          </p>
          <p className="mt-1">{card.cheaperAlternative}</p>
        </div>
      )}

      {expanded && (
        <div className="mt-3 space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700">
          <p>
            <strong className="text-slate-900">Why this fits: </strong>
            {card.why}
          </p>
          <p>
            <strong className="text-slate-900">Today&apos;s data context: </strong>
            {card.todaysContext}
          </p>
          <p>
            <strong className="text-slate-900">Expected benefit: </strong>
            {card.benefit}
          </p>
          <p>
            <strong className="text-slate-900">Confidence basis: </strong>
            {card.confidenceReason}
          </p>
          {card.limitations && (
            <p>
              <strong className="text-slate-900">Limitations: </strong>
              {card.limitations}
            </p>
          )}
          <p>
            <strong className="text-slate-900">Source: </strong>
            {card.source}
          </p>
        </div>
      )}

      <div className="mt-3.5 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
        <button
          type="button"
          onClick={() => toggleCompleteAction(card.id)}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
            isCompleted
              ? "bg-emerald-600 text-white"
              : "bg-teal-600 text-white hover:bg-teal-700"
          }`}
        >
          <CheckCircle2 className="h-3.5 w-3.5" />
          {isCompleted ? t.common.completed : t.common.complete}
        </button>

        <button
          type="button"
          onClick={() => toggleSkipAction(card.id)}
          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
            isSkipped
              ? "border-slate-400 bg-slate-200 text-slate-800"
              : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
          }`}
        >
          <SkipForward className="h-3.5 w-3.5" />
          {isSkipped ? t.common.skipped : t.common.skip}
        </button>

        {card.cheaperAlternative && (
          <button
            type="button"
            onClick={() => setShowCheaper((v) => !v)}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <Wallet className="h-3.5 w-3.5 text-teal-700" />
            {t.common.cheaperAlt}
          </button>
        )}

        {onAskAi && (
          <button
            type="button"
            onClick={() =>
              onAskAi(
                `Why did UrbanBreathing recommend "${card.title}" for ${card.targetMemberLabels.join(", ")} today, and how can we adapt it?`
              )
            }
            className="inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1.5 text-xs font-medium text-sky-800 hover:bg-sky-100"
          >
            <Sparkles className="h-3.5 w-3.5" />
            {t.common.whySuggested}
          </button>
        )}

        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="ml-auto inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900"
          aria-expanded={expanded}
        >
          <HelpCircle className="h-3.5 w-3.5" />
          <span>{expanded ? "Hide Details" : "Explainability & Source"}</span>
          {expanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
        </button>
      </div>
    </article>
  );
}
