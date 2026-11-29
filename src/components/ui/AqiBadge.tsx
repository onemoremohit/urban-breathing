"use client";

import React from "react";
import type { DataFreshness } from "@/types/domain";

export function AqiStatusBadge({
  category,
  aqi,
  standard,
}: {
  category: string;
  aqi: number | null;
  standard: string;
}) {
  const style = getCategoryStyle(category);
  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold ${style}`}
    >
      <span className="h-2 w-2 rounded-full bg-current" aria-hidden="true" />
      <span>{aqi !== null ? `${aqi} (${standard})` : standard}</span>
      <span>•</span>
      <span>{category}</span>
    </span>
  );
}

export function FreshnessBadge({
  freshness,
  ageMinutes,
}: {
  freshness: DataFreshness;
  ageMinutes: number | null;
}) {
  const map: Record<DataFreshness, { label: string; cls: string }> = {
    fresh: {
      label: ageMinutes !== null ? `Fresh (${ageMinutes}m ago)` : "Fresh",
      cls: "bg-emerald-50 text-emerald-800 border-emerald-200",
    },
    aging: {
      label: ageMinutes !== null ? `Aging (${Math.round(ageMinutes / 60)}h ago)` : "Aging",
      cls: "bg-amber-50 text-amber-800 border-amber-200",
    },
    stale: {
      label: ageMinutes !== null ? `Stale (${Math.round(ageMinutes / 60)}h ago)` : "Stale",
      cls: "bg-rose-50 text-rose-800 border-rose-200",
    },
    unavailable: {
      label: "No Live Reading",
      cls: "bg-slate-100 text-slate-700 border-slate-300",
    },
  };

  const info = map[freshness];
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${info.cls}`}>
      {info.label}
    </span>
  );
}

function getCategoryStyle(category: string): string {
  const c = category.toLowerCase();
  if (c.includes("good")) return "bg-emerald-50 text-emerald-800 border-emerald-200";
  if (c.includes("satisfactory")) return "bg-teal-50 text-teal-800 border-teal-200";
  if (c.includes("moderate")) return "bg-amber-50 text-amber-900 border-amber-300";
  if (c.includes("very poor") || c.includes("very unhealthy"))
    return "bg-rose-100 text-rose-900 border-rose-300";
  if (c.includes("severe") || c.includes("hazardous"))
    return "bg-red-100 text-red-950 border-red-400";
  if (c.includes("poor") || c.includes("unhealthy"))
    return "bg-orange-100 text-orange-900 border-orange-300";
  return "bg-slate-100 text-slate-800 border-slate-300";
}
