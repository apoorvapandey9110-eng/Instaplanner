import React, { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  AudienceDemographics,
  AuditCategory,
  DayTimeCell,
  FormatComparisonRow,
  SubScoreDetail,
} from "../types/instaplanner";
import { formatNumber, formatPercent } from "../lib/auditEngine";
import { Info } from "lucide-react";

interface ScoreGaugeProps {
  totalScore: number;
  subScores: Record<AuditCategory, SubScoreDetail>;
}

const SUBSCORE_COLORS: Record<AuditCategory, { bar: string; label: string }> = {
  Profile: { bar: "bg-indigo-600 dark:bg-indigo-500", label: "text-indigo-600 dark:text-indigo-400" },
  Content: { bar: "bg-rose-600 dark:bg-rose-500", label: "text-rose-600 dark:text-rose-400" },
  Engagement: { bar: "bg-emerald-600 dark:bg-emerald-500", label: "text-emerald-600 dark:text-emerald-400" },
  Consistency: { bar: "bg-amber-500 dark:bg-amber-400", label: "text-amber-600 dark:text-amber-400" },
  Growth: { bar: "bg-sky-600 dark:bg-sky-500", label: "text-sky-600 dark:text-sky-400" },
};

export const ScoreGauge: React.FC<ScoreGaugeProps> = ({ totalScore, subScores }) => {
  const [expandedCategory, setExpandedCategory] = useState<AuditCategory | null>(null);

  const radius = 58;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, totalScore));
  const strokeDashoffset = circumference - (clamped / 100) * circumference;

  const tierLabel =
    clamped >= 80 ? "Strong foundation" : clamped >= 60 ? "Solid, with clear upside" : "Needs targeted fixes";
  const tierColor =
    clamped >= 80
      ? "text-emerald-600 dark:text-emerald-400"
      : clamped >= 60
      ? "text-rose-600 dark:text-rose-400"
      : "text-amber-600 dark:text-amber-400";

  const categories: AuditCategory[] = ["Profile", "Content", "Engagement", "Consistency", "Growth"];

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      className="relative overflow-hidden bg-gradient-to-br from-white via-white to-rose-50/50 dark:from-slate-900 dark:via-slate-900 dark:to-rose-950/25 border border-slate-200 dark:border-slate-800 rounded-xl p-6"
    >
      {/* Subtle cinematic ambient radial glow */}
      <div
        className="pointer-events-none absolute -top-20 -left-16 w-60 h-60 rounded-full bg-gradient-to-tr from-rose-500/15 via-amber-400/10 to-indigo-500/10 blur-3xl"
        aria-hidden="true"
      />

      <div className="relative flex flex-col lg:flex-row lg:items-center gap-8">
        {/* Radial Gauge */}
        <div className="flex items-center gap-6 shrink-0">
          <div className="relative w-36 h-36 flex items-center justify-center">
            <svg className="w-36 h-36 -rotate-90" viewBox="0 0 140 140" aria-label={`Account audit score ${totalScore} out of 100`}>
              <defs>
                <linearGradient id="scoreGaugeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor={clamped >= 80 ? "#10B981" : clamped >= 60 ? "#E11D48" : "#F59E0B"} />
                  <stop offset="100%" stopColor={clamped >= 80 ? "#0EA5E9" : clamped >= 60 ? "#F59E0B" : "#EA580C"} />
                </linearGradient>
              </defs>
              <circle
                cx="70"
                cy="70"
                r={radius}
                fill="none"
                stroke="currentColor"
                className="text-slate-100 dark:text-slate-800"
                strokeWidth="10"
              />
              <motion.circle
                cx="70"
                cy="70"
                r={radius}
                fill="none"
                stroke="url(#scoreGaugeGrad)"
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={circumference}
                initial={{ strokeDashoffset: circumference }}
                animate={{ strokeDashoffset }}
                transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
              />
            </svg>
            <motion.div
              key={totalScore}
              initial={{ scale: 0.85, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
              className="absolute inset-0 flex flex-col items-center justify-center text-center"
            >
              <span className="text-3xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-50">
                {totalScore}
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">/ 100</span>
            </motion.div>
          </div>

          <div className="space-y-1">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Overall Audit Score</p>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Account Health Index</h2>
            <p className={`text-sm font-medium ${tierColor}`}>{tierLabel}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-[210px]">
              Sum of 5 deterministic sub-scores. Click any category to inspect its formula.
            </p>
          </div>
        </div>

        {/* Sub-scores breakdown */}
        <div className="flex-1 divide-y divide-slate-100 dark:divide-slate-800">
          {categories.map((cat, idx) => {
            const sub = subScores[cat];
            const pct = Math.round((sub.score / sub.maxScore) * 100);
            const isOpen = expandedCategory === cat;
            const palette = SUBSCORE_COLORS[cat];
            return (
              <div key={cat} className="py-2.5 first:pt-0 last:pb-0">
                <motion.button
                  type="button"
                  whileHover={{ x: 2 }}
                  whileTap={{ scale: 0.99 }}
                  onClick={() => setExpandedCategory(isOpen ? null : cat)}
                  className="w-full text-left group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 rounded cursor-pointer"
                >
                  <div className="flex items-center justify-between text-sm mb-1.5">
                    <span className="font-medium text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                      <span className={`font-semibold ${palette.label}`}>{sub.category}</span>
                      <Info className="w-3.5 h-3.5 text-slate-400 group-hover:text-rose-600 dark:group-hover:text-rose-400 transition-colors" />
                    </span>
                    <span className="font-mono tabular-nums text-xs font-semibold text-slate-900 dark:text-slate-100">
                      {sub.score} / {sub.maxScore}
                    </span>
                  </div>
                  <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-sm overflow-hidden">
                    <motion.div
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: 1 }}
                      transition={{ duration: 0.55, delay: idx * 0.05, ease: [0.16, 1, 0.3, 1] }}
                      style={{ width: `${pct}%`, transformOrigin: "left" }}
                      className={`h-full ${palette.bar}`}
                    />
                  </div>
                </motion.button>
                <AnimatePresence>
                  {isOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.18 }}
                      className="mt-2 pt-2 border-t border-slate-100 dark:border-slate-800/80 text-xs text-slate-600 dark:text-slate-400 space-y-1.5"
                    >
                      <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                        Formula: {sub.formula}
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1">
                        {sub.components.map((c) => (
                          <div key={c.name} className="flex items-center justify-between gap-2">
                            <span className="truncate">{c.name}: {c.note}</span>
                            <span className="font-mono tabular-nums shrink-0 text-slate-800 dark:text-slate-200">
                              {c.points}/{c.maxPoints}
                            </span>
                          </div>
                        ))}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </div>
    </motion.div>
  );
};

interface FormatComparisonChartProps {
  rows: FormatComparisonRow[];
}

export const FormatComparisonChart: React.FC<FormatComparisonChartProps> = ({ rows }) => {
  const [metric, setMetric] = useState<"avgReach" | "avgEngagementRatePct" | "avgSaves" | "avgShares">("avgReach");

  const maxVal = Math.max(
    1,
    ...rows.map((r) => {
      const val = r[metric];
      return typeof val === "number" ? val : 0;
    })
  );

  const metricLabel: Record<typeof metric, string> = {
    avgReach: "Avg Reach",
    avgEngagementRatePct: "Avg ER %",
    avgSaves: "Avg Saves",
    avgShares: "Avg Shares",
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col justify-between">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Format Performance (90 Days)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Reels vs. Carousels vs. Images across tracked posts
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
            {(["avgReach", "avgEngagementRatePct", "avgSaves", "avgShares"] as const).map((key) => {
              const active = metric === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setMetric(key)}
                  className={`relative px-2.5 py-1 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? "text-rose-600 dark:text-rose-400"
                      : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="formatMetricPill"
                      transition={{ type: "spring", stiffness: 450, damping: 34 }}
                      className="absolute inset-0 bg-white dark:bg-slate-700 rounded-md shadow-xs"
                    />
                  )}
                  <span className="relative z-10">{metricLabel[key]}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-4">
          {rows.map((row) => {
            const val = row[metric];
            const widthPct = typeof val === "number" && maxVal > 0 ? Math.max(4, (val / maxVal) * 100) : 0;
            const displayVal =
              row.count === 0
                ? "No posts"
                : val === null
                ? "Not available"
                : metric === "avgEngagementRatePct"
                ? formatPercent(val, 2)
                : formatNumber(Math.round(val));

            const formatTextColor =
              row.format === "Reel"
                ? "text-rose-600 dark:text-rose-400"
                : row.format === "Carousel"
                ? "text-indigo-600 dark:text-indigo-400"
                : "text-teal-600 dark:text-teal-400";

            const formatBarColor =
              row.format === "Reel"
                ? "bg-gradient-to-r from-rose-500 to-orange-500"
                : row.format === "Carousel"
                ? "bg-gradient-to-r from-indigo-500 to-sky-500"
                : "bg-gradient-to-r from-teal-500 to-emerald-500";

            return (
              <div key={row.format} className="space-y-1.5">
                <div className="flex items-baseline justify-between text-sm">
                  <div className="flex items-center gap-2">
                    <span className={`font-semibold ${formatTextColor}`}>{row.format}s</span>
                    <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      {row.count} posts · {row.shareOfPostsPct.toFixed(0)}% share
                    </span>
                  </div>
                  <span className="font-mono tabular-nums text-xs font-semibold text-slate-800 dark:text-slate-200">
                    {displayVal}
                  </span>
                </div>
                <div className="w-full h-3 bg-slate-100 dark:bg-slate-800 rounded-sm overflow-hidden">
                  {row.count > 0 && val !== null && (
                    <motion.div
                      animate={{ width: `${widthPct}%` }}
                      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                      className={`h-full ${formatBarColor}`}
                    />
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800 grid grid-cols-3 gap-3 text-xs">
        {rows.map((r) => (
          <motion.div
            key={r.format}
            whileHover={{ y: -2 }}
            transition={{ duration: 0.15 }}
            className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/50"
          >
            <p className="text-slate-500 dark:text-slate-400">{r.format} Avg ER</p>
            <p
              className={`font-mono tabular-nums font-semibold mt-0.5 ${
                r.format === "Reel"
                  ? "text-rose-600 dark:text-rose-400"
                  : r.format === "Carousel"
                  ? "text-indigo-600 dark:text-indigo-400"
                  : "text-teal-600 dark:text-teal-400"
              }`}
            >
              {r.count === 0 ? "—" : formatPercent(r.avgEngagementRatePct, 2)}
            </p>
          </motion.div>
        ))}
      </div>
    </div>
  );
};

interface IstHeatmapChartProps {
  cells: DayTimeCell[];
  bestDays: Array<{ dayLabel: string; postCount: number; avgEngagementRatePct: number | null }>;
  bestTimeSlots: Array<{ slotLabel: string; postCount: number; avgEngagementRatePct: number | null }>;
}

export const IstHeatmapChart: React.FC<IstHeatmapChartProps> = ({
  cells,
  bestDays,
  bestTimeSlots,
}) => {
  const [selectedCell, setSelectedCell] = useState<DayTimeCell | null>(null);

  const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const slots = ["6–11 AM", "12–4 PM", "5–8 PM", "9 PM–5 AM"];

  const maxEr = Math.max(
    1,
    ...cells.map((c) => (c.avgEngagementRatePct !== null ? c.avgEngagementRatePct : 0))
  );

  const getCell = (dayLabel: string, slotLabel: string) =>
    cells.find((c) => c.dayLabel === dayLabel && c.slotLabel === slotLabel);

  const topDay = bestDays.find((d) => d.postCount > 0 && d.avgEngagementRatePct !== null);
  const topSlot = bestTimeSlots.find((s) => s.postCount > 0 && s.avgEngagementRatePct !== null);

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
      <div className="flex flex-wrap items-start justify-between gap-3 mb-5">
        <div>
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Best Days & Times (Asia/Kolkata IST)
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Average Engagement Rate by publish slot · Click any cell to inspect
          </p>
        </div>
        <div className="text-right text-xs">
          <p className="text-slate-500 dark:text-slate-400">
            Top day:{" "}
            <span className="font-semibold text-rose-600 dark:text-rose-400">
              {topDay ? `${topDay.dayLabel} (${formatPercent(topDay.avgEngagementRatePct, 2)})` : "Not available"}
            </span>
          </p>
          <p className="text-slate-500 dark:text-slate-400 mt-0.5">
            Top window:{" "}
            <span className="font-semibold text-amber-600 dark:text-amber-400">
              {topSlot ? topSlot.slotLabel : "Not available"}
            </span>
          </p>
        </div>
      </div>

      <div className="overflow-x-auto">
        <div className="min-w-[440px]">
          <div className="grid grid-cols-[88px_repeat(7,1fr)] gap-1.5 text-xs mb-1.5">
            <div className="text-slate-400 dark:text-slate-500 font-mono text-[11px]">IST Slot</div>
            {days.map((d) => (
              <div key={d} className="text-center font-medium text-slate-600 dark:text-slate-300">
                {d}
              </div>
            ))}
          </div>

          <div className="space-y-1.5">
            {slots.map((slot) => (
              <div key={slot} className="grid grid-cols-[88px_repeat(7,1fr)] gap-1.5 items-center">
                <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 whitespace-nowrap">
                  {slot}
                </div>
                {days.map((day) => {
                  const cell = getCell(day, slot);
                  const er = cell?.avgEngagementRatePct ?? null;
                  const count = cell?.postCount ?? 0;
                  const intensity = er !== null && maxEr > 0 ? er / maxEr : 0;

                  let bgClass = "bg-slate-50 dark:bg-slate-800/60 text-slate-400 dark:text-slate-500";
                  if (count > 0 && er !== null) {
                    if (intensity >= 0.78) {
                      bgClass = "bg-rose-600 text-white dark:bg-rose-500";
                    } else if (intensity >= 0.55) {
                      bgClass = "bg-orange-500 text-white dark:bg-orange-500/85";
                    } else if (intensity >= 0.35) {
                      bgClass = "bg-amber-200 text-amber-950 dark:bg-amber-900/70 dark:text-amber-100";
                    } else {
                      bgClass = "bg-emerald-100 text-emerald-900 dark:bg-emerald-950/80 dark:text-emerald-200";
                    }
                  } else if (count > 0) {
                    bgClass = "bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200";
                  }

                  const isSelected =
                    selectedCell?.dayLabel === cell?.dayLabel && selectedCell?.slotLabel === cell?.slotLabel;

                  return (
                    <motion.button
                      key={`${day}-${slot}`}
                      type="button"
                      whileHover={{ scale: 1.07 }}
                      whileTap={{ scale: 0.93 }}
                      onClick={() => cell && setSelectedCell(cell)}
                      className={`h-10 rounded-md text-[11px] font-mono tabular-nums flex flex-col items-center justify-center cursor-pointer ${bgClass} ${
                        isSelected ? "ring-2 ring-slate-900 dark:ring-white shadow-sm" : ""
                      }`}
                      title={`${day} ${slot}: ${count} posts`}
                    >
                      {count > 0 ? (
                        <>
                          <span className="font-semibold leading-none">
                            {er !== null ? `${er.toFixed(1)}%` : "N/A"}
                          </span>
                          <span className="text-[9px] opacity-80 leading-none mt-0.5">
                            {count}p
                          </span>
                        </>
                      ) : (
                        <span>—</span>
                      )}
                    </motion.button>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {selectedCell && (
          <motion.div
            key={`${selectedCell.dayLabel}-${selectedCell.slotLabel}`}
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16 }}
            className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300"
          >
            <span>
              Selected: <strong className="text-slate-900 dark:text-slate-100">{selectedCell.dayLabel} · {selectedCell.slotLabel} IST</strong>
            </span>
            <span className="font-mono tabular-nums">
              {selectedCell.postCount} posts · Avg ER {formatPercent(selectedCell.avgEngagementRatePct, 2)} · Avg Reach{" "}
              {formatNumber(selectedCell.avgReach !== null ? Math.round(selectedCell.avgReach) : null)}
            </span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

interface AudienceChartsProps {
  audience: AudienceDemographics | null;
}

export const AudienceCharts: React.FC<AudienceChartsProps> = ({ audience }) => {
  if (!audience) {
    return (
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
        <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          Audience Demographics & Activity
        </h3>
        <div className="mt-4 py-8 px-4 rounded-lg bg-slate-50 dark:bg-slate-800/50 text-center">
          <p className="text-sm font-medium text-slate-700 dark:text-slate-200">Not available</p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-md mx-auto">
            Audience demographics and follower active hours are unavailable for this account (either <span className="font-mono">&lt;100</span> followers, manual mode without demographic fields, or API permission omitted).
          </p>
        </div>
      </div>
    );
  }

  const maxHourVal = Math.max(1, ...audience.activeHoursIst.map((h) => h.activeFollowersPct));

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
      <div className="mb-5">
        <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          Audience Demographics & Active Hours (IST)
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Follower age/gender split, top Indian cities, and hourly online activity
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Age & Gender */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h4 className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Age & Gender Split
            </h4>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              <span className="text-rose-600 dark:text-rose-400 font-medium">Female</span> ·{" "}
              <span className="text-indigo-600 dark:text-indigo-400 font-medium">Male</span>
            </span>
          </div>
          <div className="space-y-3">
            {audience.ageGender.map((row) => {
              const total = row.femalePct + row.malePct + (row.otherPct ?? 0);
              return (
                <div key={row.ageRange} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-700 dark:text-slate-300 font-medium">{row.ageRange}</span>
                    <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                      {row.femalePct}% F · {row.malePct}% M
                    </span>
                  </div>
                  <div className="w-full h-2.5 bg-slate-100 dark:bg-slate-800 rounded-sm overflow-hidden flex">
                    <div className="bg-rose-500 dark:bg-rose-500 h-full" style={{ width: `${row.femalePct}%` }} />
                    <div className="bg-indigo-500 dark:bg-indigo-400 h-full" style={{ width: `${row.malePct}%` }} />
                    {(row.otherPct ?? 0) > 0 && (
                      <div className="bg-teal-500 h-full" style={{ width: `${row.otherPct}%` }} />
                    )}
                    <span className="sr-only">{total}%</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Top Cities */}
        <div>
          <h4 className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-3">
            Top Audience Cities
          </h4>
          <div className="space-y-2.5">
            {audience.topCities.map((c, idx) => {
              const cityColors = [
                "bg-teal-500",
                "bg-emerald-500",
                "bg-sky-500",
                "bg-indigo-500",
                "bg-amber-500",
              ];
              return (
                <div key={c.city} className="flex items-center justify-between gap-3 text-xs">
                  <span className="text-slate-700 dark:text-slate-300 w-28 truncate">{c.city}</span>
                  <div className="flex-1 h-2 bg-slate-100 dark:bg-slate-800 rounded-sm overflow-hidden">
                    <div
                      className={`h-full ${cityColors[idx % cityColors.length]}`}
                      style={{ width: `${Math.min(100, c.pct * 3)}%` }}
                    />
                  </div>
                  <span className="font-mono tabular-nums text-slate-900 dark:text-slate-100 w-9 text-right">
                    {c.pct}%
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Active Hours IST */}
        <div>
          <h4 className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-3">
            Follower Activity by Hour (IST)
          </h4>
          <div className="flex items-end gap-1.5 h-32 pt-2">
            {audience.activeHoursIst.map((h) => {
              const ratio = h.activeFollowersPct / maxHourVal;
              const heightPct = Math.max(8, Math.round(ratio * 100));
              const label = h.hour > 12 ? `${h.hour - 12}p` : h.hour === 12 ? "12p" : `${h.hour}a`;
              const barTone =
                ratio >= 0.75
                  ? "bg-gradient-to-t from-rose-600 to-amber-500"
                  : ratio >= 0.45
                  ? "bg-amber-500/80 dark:bg-amber-400/80"
                  : "bg-sky-400/75 dark:bg-sky-500/60";
              return (
                <div key={h.hour} className="flex-1 flex flex-col items-center justify-end h-full gap-1">
                  <div className="w-full flex items-end justify-center flex-1">
                    <motion.div
                      whileHover={{ scaleY: 1.08 }}
                      style={{ height: `${heightPct}%`, transformOrigin: "bottom" }}
                      className={`w-full max-w-[20px] ${barTone} rounded-t-sm transition-opacity`}
                      title={`${label} IST: ${h.activeFollowersPct}% active index`}
                    />
                  </div>
                  <span className="text-[10px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    {label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
