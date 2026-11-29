import type { CleanAirWindow, ForecastHour } from "@/types/domain";

/**
 * Analyzes hourly forecast data (next 24 hours from current or first forecast hour)
 * to identify comparatively lower-pollution periods for:
 * - Natural ventilation
 * - Essential errands
 * - Gentle walk (only when conditions are not severe/very poor)
 * - Periods to avoid strenuous outdoor activity
 *
 * IMPORTANT: Never labels any window as "completely safe".
 */
export function analyzeCleanAirWindows(hours: ForecastHour[]): CleanAirWindow[] {
  if (!hours || hours.length === 0) {
    return [];
  }

  // Take up to next 24 hours that have pm25 or usAqi
  const usable = hours
    .filter((h) => h.pm25 !== null || h.usAqi !== null)
    .slice(0, 24);

  if (usable.length < 3) {
    return [];
  }

  const getScore = (h: ForecastHour): number => {
    if (h.pm25 !== null) return h.pm25;
    if (h.usAqi !== null) return h.usAqi;
    return 999;
  };

  const scores = usable.map(getScore);
  const minScore = Math.min(...scores);
  const maxScore = Math.max(...scores);
  const spread = maxScore - minScore;

  const windows: CleanAirWindow[] = [];

  // Build 2-hour sliding windows
  const candidates: Array<{
    startIdx: number;
    avgPm25: number | null;
    avgUsAqi: number | null;
    avgScore: number;
  }> = [];

  for (let i = 0; i <= usable.length - 2; i++) {
    const slice = usable.slice(i, i + 2);
    const pmVals = slice.map((s) => s.pm25).filter((v): v is number => v !== null);
    const aqiVals = slice.map((s) => s.usAqi).filter((v): v is number => v !== null);

    const avgPm25 = pmVals.length > 0 ? Math.round((pmVals.reduce((a, b) => a + b, 0) / pmVals.length) * 10) / 10 : null;
    const avgUsAqi = aqiVals.length > 0 ? Math.round(aqiVals.reduce((a, b) => a + b, 0) / aqiVals.length) : null;
    const avgScore = slice.reduce((acc, s) => acc + getScore(s), 0) / slice.length;

    candidates.push({ startIdx: i, avgPm25, avgUsAqi, avgScore });
  }

  if (candidates.length === 0) return [];

  // Best 2-hour window
  const sortedBest = [...candidates].sort((a, b) => a.avgScore - b.avgScore);
  const best = sortedBest[0];
  const bestStart = usable[best.startIdx];
  const bestEnd = usable[best.startIdx + 1];

  const isRelativelyDistinct = spread >= 8 || (best.avgPm25 !== null && best.avgPm25 <= 60);
  const veryHighBaseline = best.avgPm25 !== null && best.avgPm25 > 120;

  if (isRelativelyDistinct && !veryHighBaseline) {
    const canWalk = best.avgPm25 !== null ? best.avgPm25 <= 60 : (best.avgUsAqi ?? 999) <= 100;
    windows.push({
      startIso: bestStart.time,
      endIso: bestEnd.time,
      label: `${formatHourLabel(bestStart.time)} – ${formatHourLabel(bestEnd.time, true)}`,
      avgPm25: best.avgPm25,
      avgUsAqi: best.avgUsAqi,
      purpose: canWalk ? "gentle_walk" : "essential_errands",
      confidence: spread >= 20 ? "high" : "medium",
      reasoning:
        best.avgPm25 !== null
          ? `Forecast PM2.5 dips to its lowest 2-hour average (~${best.avgPm25} µg/m³) during this period compared to the 24-hour peak (~${Math.round(maxScore)} µg/m³).`
          : `Modelled forecast shows its lowest relative burden during this 2-hour block.`,
      cautionNote:
        "Forecast model guidance only — comparatively lower pollution does not mean completely safe or zero-risk air.",
    });
  } else if (veryHighBaseline) {
    windows.push({
      startIso: bestStart.time,
      endIso: bestEnd.time,
      label: `${formatHourLabel(bestStart.time)} – ${formatHourLabel(bestEnd.time, true)}`,
      avgPm25: best.avgPm25,
      avgUsAqi: best.avgUsAqi,
      purpose: "ventilation",
      confidence: "medium",
      reasoning: `Even the lowest forecast window remains elevated (~${best.avgPm25} µg/m³ PM2.5). Use only for brief, necessary indoor air exchange if indoor smoke/CO₂ has built up, or keep windows closed if running HEPA filtration.`,
      cautionNote:
        "All upcoming forecast hours show high particulate levels; avoid non-essential outdoor exertion.",
    });
  }

  // Ventilation-specific window during daytime (09:00 - 17:00) if different from best
  const daytimeCandidates = candidates.filter((c) => {
    const hr = new Date(usable[c.startIdx].time).getHours();
    return hr >= 9 && hr <= 16;
  });

  if (daytimeCandidates.length > 0) {
    const bestDay = [...daytimeCandidates].sort((a, b) => a.avgScore - b.avgScore)[0];
    if (bestDay.startIdx !== best.startIdx && (bestDay.avgPm25 === null || bestDay.avgPm25 <= 120)) {
      const s = usable[bestDay.startIdx];
      const e = usable[bestDay.startIdx + 1];
      windows.push({
        startIso: s.time,
        endIso: e.time,
        label: `${formatHourLabel(s.time)} – ${formatHourLabel(e.time, true)}`,
        avgPm25: bestDay.avgPm25,
        avgUsAqi: bestDay.avgUsAqi,
        purpose: "ventilation",
        confidence: spread >= 15 ? "medium" : "low",
        reasoning: `Daytime atmospheric mixing typically improves dispersion here (${bestDay.avgPm25 !== null ? `~${bestDay.avgPm25} µg/m³ PM2.5` : "lower modelled burden"}). Suitable for brief 10–15 min cross-ventilation if outdoor dust/traffic nearby is low.`,
        cautionNote:
          "Model forecast only. Check local street traffic or nearby burning before opening windows.",
      });
    }
  }

  // Worst 2-hour window to avoid strenuous activity
  const worst = sortedBest[sortedBest.length - 1];
  if (worst && (worst.avgPm25 === null || worst.avgPm25 >= 60)) {
    const ws = usable[worst.startIdx];
    const we = usable[worst.startIdx + 1];
    windows.push({
      startIso: ws.time,
      endIso: we.time,
      label: `${formatHourLabel(ws.time)} – ${formatHourLabel(we.time, true)}`,
      avgPm25: worst.avgPm25,
      avgUsAqi: worst.avgUsAqi,
      purpose: "avoid",
      confidence: spread >= 15 ? "high" : "medium",
      reasoning:
        worst.avgPm25 !== null
          ? `Forecast PM2.5 peaks around ~${worst.avgPm25} µg/m³ in this window. Minimize prolonged or vigorous outdoor activity, especially for children and seniors.`
          : `Model forecast indicates peak daily pollution accumulation during this window.`,
      cautionNote:
        "If commuting or essential travel is unavoidable during this window, reduce time spent beside heavy traffic.",
    });
  }

  return windows;
}

function formatHourLabel(iso: string, addOneHour = false): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  if (addOneHour) {
    d.setHours(d.getHours() + 1);
  }
  return d.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Kolkata",
  });
}
