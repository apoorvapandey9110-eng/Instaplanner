import React, { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  AccountDataset,
  AuditInterpretation,
  CalculatedAuditResult,
  FindingPriority,
  MetricWithFormula,
} from "../types/instaplanner";
import {
  AudienceCharts,
  FormatComparisonChart,
  IstHeatmapChart,
  ScoreGauge,
} from "./AuditCharts";
import {
  AccountSetupSection,
  ParsedInstagramInput,
} from "./AccountSetupSection";
import { formatNumber, formatPercent } from "../lib/auditEngine";
import { exportAuditActionPlanPdf } from "../lib/pdfExport";
import {
  AlertTriangle,
  Download,
  Calculator,
  Sparkles,
  ExternalLink,
  RefreshCw,
  Check,
} from "lucide-react";

interface AuditDashboardViewProps {
  dataset: AccountDataset;
  audit: CalculatedAuditResult;
  aiInterpretation: AuditInterpretation | null;
  aiLoading: boolean;
  aiError: string | null;
  onRunGeminiInterpretation: () => void;
  onRunAuditFromSetup: (parsed: ParsedInstagramInput) => void;
  onNavigateToOnboarding: () => void;
}

export const AuditDashboardView: React.FC<AuditDashboardViewProps> = ({
  dataset,
  audit,
  aiInterpretation,
  aiLoading,
  aiError,
  onRunGeminiInterpretation,
  onRunAuditFromSetup,
  onNavigateToOnboarding,
}) => {
  const [periodWindow, setPeriodWindow] = useState<30 | 90>(30);
  const [showFormulas, setShowFormulas] = useState<boolean>(false);
  const [focusedKpi, setFocusedKpi] = useState<string | null>(null);
  const [postRankTab, setPostRankTab] = useState<"top" | "bottom">("top");
  const [priorityFilter, setPriorityFilter] = useState<"All" | FindingPriority>("All");
  const [completedTaskIds, setCompletedTaskIds] = useState<Record<string, boolean>>({});
  const [imgFailed, setImgFailed] = useState(false);

  React.useEffect(() => {
    setImgFailed(false);
  }, [dataset.id, dataset.profile.avatarUrl]);

  const activePeriod = periodWindow === 30 ? audit.period30d : audit.period90d;
  const activeInterpretation = aiInterpretation ?? audit.baselineInterpretation;

  const kpiCards: MetricWithFormula[] = [
    activePeriod.followersCurrent,
    activePeriod.followerGrowthPct,
    activePeriod.totalReach,
    activePeriod.totalViews,
    activePeriod.engagementRate,
    activePeriod.totalSaves,
    activePeriod.saveRate,
    activePeriod.totalShares,
    activePeriod.shareRate,
    activePeriod.totalComments,
    activePeriod.postingFrequencyPerWeek,
    activePeriod.avgReachPerPost,
  ];

  const filteredFindings = activeInterpretation.findings.filter(
    (f) => priorityFilter === "All" || f.priority === priorityFilter
  );

  const rankedPosts = postRankTab === "top" ? audit.top5Posts : audit.bottom5Posts;

  const toggleTask = (taskId: string) => {
    setCompletedTaskIds((prev) => ({ ...prev, [taskId]: !prev[taskId] }));
  };

  return (
    <div className="space-y-8">
      {/* Header Row */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-50">
            Account Audit
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Deterministic metric calculation in <span className="font-mono">Asia/Kolkata</span> · Gemini interpretation on demand
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <motion.button
            type="button"
            whileHover={{ y: -1, scale: 1.01 }}
            whileTap={{ scale: 0.96 }}
            onClick={() =>
              exportAuditActionPlanPdf(dataset, audit, activeInterpretation)
            }
            className="px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export 30-Day Plan (PDF)
          </motion.button>

          <motion.button
            type="button"
            whileHover={{ y: -1, scale: 1.02 }}
            whileTap={{ scale: 0.96 }}
            onClick={onRunGeminiInterpretation}
            disabled={aiLoading}
            className="relative overflow-hidden px-4 py-2 text-xs font-medium text-white bg-gradient-to-r from-rose-600 to-orange-500 hover:from-rose-700 hover:to-orange-600 disabled:opacity-60 rounded-lg transition-all flex items-center gap-2 whitespace-nowrap shrink-0 shadow-sm cursor-pointer"
          >
            {aiLoading ? (
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Sparkles className="w-3.5 h-3.5" />
            )}
            {aiLoading
              ? "Interpreting..."
              : aiInterpretation
              ? "Refresh AI Interpretation"
              : "Interpret with Gemini AI"}
          </motion.button>
        </div>
      </div>

      {/* Inline Account Setup Section for immediate username/URL input */}
      <AccountSetupSection
        activeUsername={dataset.profile.username}
        onRunAudit={onRunAuditFromSetup}
      />

      {/* Low Confidence / Missing Data Notice */}
      {(audit.dataQuality.isLowConfidence || audit.dataQuality.missingFields.length > 0) && (
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/70 rounded-xl p-4 flex items-start gap-3"
        >
          <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <div className="text-xs text-amber-900 dark:text-amber-200 space-y-1">
            <p className="font-semibold">
              {audit.dataQuality.isLowConfidence
                ? "Low confidence sample — interpret rankings cautiously"
                : "Partial metrics unavailable"}
            </p>
            {audit.dataQuality.reasons.length > 0 && (
              <p>Sample note: {audit.dataQuality.reasons.join(" · ")}</p>
            )}
            {audit.dataQuality.missingFields.length > 0 && (
              <p>
                Marked &ldquo;Not available&rdquo;: {audit.dataQuality.missingFields.join(" · ")}
              </p>
            )}
          </div>
        </motion.div>
      )}

      {/* Score Gauge + Sub-scores */}
      <ScoreGauge totalScore={audit.totalScore} subScores={audit.subScores} />

      {/* Profile Audit Strip */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 mb-5">
          <div className="flex items-center gap-4">
            {dataset.profile.avatarUrl && !imgFailed ? (
              <img
                src={dataset.profile.avatarUrl}
                alt={`@${dataset.profile.username} profile avatar`}
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-14 h-14 rounded-full object-cover border border-slate-200 dark:border-slate-700 shrink-0"
              />
            ) : (
              <div className="w-14 h-14 rounded-full bg-gradient-to-tr from-rose-500 to-amber-400 flex items-center justify-center text-base font-bold text-white shrink-0">
                {dataset.profile.username.slice(0, 2).toUpperCase()}
              </div>
            )}
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  @{dataset.profile.username}
                </h2>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  · {dataset.profile.accountType} · {dataset.onboarding.language}
                </span>
              </div>
              <p className="text-sm text-slate-700 dark:text-slate-300 mt-0.5">
                {dataset.profile.displayName || "Not available"}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                {formatNumber(dataset.profile.followersCount)} followers ·{" "}
                {formatNumber(dataset.profile.followingCount)} following · Niche:{" "}
                {dataset.onboarding.niche}
              </p>
            </div>
          </div>

          <motion.button
            type="button"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.96 }}
            onClick={onNavigateToOnboarding}
            className="px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-rose-50 dark:hover:bg-rose-950/40 hover:text-rose-600 dark:hover:text-rose-400 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Edit Instagram Username / URL
          </motion.button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 pt-4 border-t border-slate-100 dark:border-slate-800 text-xs">
          <div>
            <p className="text-slate-500 dark:text-slate-400 font-medium">Bio & Clarity</p>
            <p className="text-slate-800 dark:text-slate-200 mt-1 whitespace-pre-line leading-relaxed">
              {dataset.profile.bio || "Not available"}
            </p>
            <p className="mt-1.5 font-medium text-slate-600 dark:text-slate-400">
              Clarity check: {dataset.profile.bioClaritySelfRating}
            </p>
          </div>

          <div>
            <p className="text-slate-500 dark:text-slate-400 font-medium">Call to Action</p>
            <p className="text-slate-800 dark:text-slate-200 mt-1">
              {dataset.profile.ctaText || "Not available (missing bio CTA)"}
            </p>
          </div>

          <div>
            <p className="text-slate-500 dark:text-slate-400 font-medium">Profile / Bio Link</p>
            <p className="text-slate-800 dark:text-slate-200 mt-1">
              {dataset.profile.linkType}
            </p>
            {dataset.profile.linkUrl ? (
              <p className="text-rose-600 dark:text-rose-400 mt-1 truncate flex items-center gap-1">
                <ExternalLink className="w-3 h-3 shrink-0" />
                <span className="truncate">{dataset.profile.linkUrl}</span>
              </p>
            ) : (
              <p className="text-slate-500 dark:text-slate-400 mt-1">No URL provided</p>
            )}
          </div>

          <div>
            <p className="text-slate-500 dark:text-slate-400 font-medium">Story Highlights</p>
            <p className="text-slate-800 dark:text-slate-200 mt-1 font-mono tabular-nums">
              {dataset.profile.highlightsCount} active highlights
            </p>
            <p className="text-slate-500 dark:text-slate-400 mt-1">
              {dataset.profile.highlightTopics.length > 0
                ? dataset.profile.highlightTopics.join(" · ")
                : "No topics listed"}
            </p>
          </div>
        </div>
      </section>

      {/* 30d / 90d Performance Grid */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Performance Metrics ({periodWindow} Days · {activePeriod.postCount} posts)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Click any metric card to inspect its exact formula. Missing fields show &ldquo;Not available&rdquo;.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <motion.button
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={() => setShowFormulas((v) => !v)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                showFormulas
                  ? "border-rose-600 text-rose-600 dark:text-rose-400 bg-rose-50/70 dark:bg-rose-950/30"
                  : "border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800"
              }`}
            >
              <Calculator className="w-3.5 h-3.5" />
              {showFormulas ? "Hide All Formulas" : "Show All Formulas"}
            </motion.button>

            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
              {([30, 90] as const).map((days) => {
                const active = periodWindow === days;
                return (
                  <button
                    key={days}
                    type="button"
                    onClick={() => setPeriodWindow(days)}
                    className={`relative px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? "text-rose-600 dark:text-rose-400"
                        : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="periodWindowPill"
                        transition={{ type: "spring", stiffness: 450, damping: 34 }}
                        className="absolute inset-0 bg-white dark:bg-slate-700 rounded-md shadow-xs"
                      />
                    )}
                    <span className="relative z-10">{days} Days</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5">
          {kpiCards.map((m, idx) => {
            const topAccents = [
              "border-t-indigo-500",
              "border-t-sky-500",
              "border-t-rose-500",
              "border-t-orange-500",
              "border-t-emerald-500",
              "border-t-teal-500",
              "border-t-emerald-500",
              "border-t-rose-500",
              "border-t-amber-500",
              "border-t-indigo-500",
              "border-t-amber-500",
              "border-t-sky-500",
            ];
            const isFormulaOpen = showFormulas || focusedKpi === m.label;
            return (
              <motion.button
                key={m.label}
                type="button"
                whileHover={{ y: -3, scale: 1.01 }}
                whileTap={{ scale: 0.97 }}
                transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                onClick={() => setFocusedKpi(focusedKpi === m.label ? null : m.label)}
                className={`text-left bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 border-t-2 ${
                  topAccents[idx % topAccents.length]
                } rounded-xl p-4 flex flex-col justify-between cursor-pointer hover:shadow-sm ${
                  focusedKpi === m.label ? "ring-1 ring-rose-500/60" : ""
                }`}
              >
                <div className="w-full">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                      {m.label}
                    </span>
                    {m.isLowConfidence && m.isAvailable && (
                      <span className="text-[11px] font-medium text-amber-600 dark:text-amber-400">
                        Low conf.
                      </span>
                    )}
                  </div>
                  <p
                    className={`text-xl font-bold font-mono tabular-nums mt-1.5 ${
                      m.isAvailable
                        ? "text-slate-900 dark:text-slate-50"
                        : "text-sm font-sans font-medium text-slate-400 dark:text-slate-500"
                    }`}
                  >
                    {m.formattedValue}
                  </p>
                </div>

                <AnimatePresence>
                  {isFormulaOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.16 }}
                      className="mt-3 pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400 font-mono leading-snug w-full"
                    >
                      <div>{m.formula}</div>
                      {m.denominatorNote && (
                        <div className="text-slate-400 dark:text-slate-500 mt-0.5 font-sans">
                          {m.denominatorNote}
                        </div>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.button>
            );
          })}
        </div>
      </section>

      {/* Format Comparison + Best Days/Times Heatmap */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        <FormatComparisonChart rows={audit.formatComparison} />
        <IstHeatmapChart
          cells={audit.heatmapCells}
          bestDays={audit.bestDays}
          bestTimeSlots={audit.bestTimeSlots}
        />
      </div>

      {/* Hooks, Captions, Hashtags + Top/Bottom 5 Posts */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Content Craft & Post Rankings (90 Days)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Hook patterns, caption structure, hashtags, and top/bottom 5 posts
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
            {(["top", "bottom"] as const).map((tab) => {
              const active = postRankTab === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setPostRankTab(tab)}
                  className={`relative px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? "text-rose-600 dark:text-rose-400"
                      : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="postRankPill"
                      transition={{ type: "spring", stiffness: 450, damping: 34 }}
                      className="absolute inset-0 bg-white dark:bg-slate-700 rounded-md shadow-xs"
                    />
                  )}
                  <span className="relative z-10">
                    {tab === "top" ? "Top 5 Posts" : "Bottom 5 Posts"}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Hooks / Captions / Hashtags Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 py-4 border-y border-slate-100 dark:border-slate-800 text-xs">
          <div>
            <p className="text-slate-500 dark:text-slate-400">Avg Hook Length</p>
            <p className="font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100 mt-1">
              {audit.contentPatterns.avgHookLengthChars !== null
                ? `${audit.contentPatterns.avgHookLengthChars} chars`
                : "Not available"}
            </p>
          </div>
          <div>
            <p className="text-slate-500 dark:text-slate-400">Question Hooks</p>
            <p className="font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100 mt-1">
              {formatPercent(audit.contentPatterns.questionHookPct, 0)}
            </p>
          </div>
          <div>
            <p className="text-slate-500 dark:text-slate-400">Numeric Hooks</p>
            <p className="font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100 mt-1">
              {formatPercent(audit.contentPatterns.numberHookPct, 0)}
            </p>
          </div>
          <div>
            <p className="text-slate-500 dark:text-slate-400">Avg Caption Length</p>
            <p className="font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100 mt-1">
              {audit.contentPatterns.avgCaptionLengthChars !== null
                ? `${audit.contentPatterns.avgCaptionLengthChars} chars`
                : "Not available"}
            </p>
          </div>
          <div>
            <p className="text-slate-500 dark:text-slate-400">Caption CTA Rate</p>
            <p className="font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100 mt-1">
              {formatPercent(audit.contentPatterns.ctaRatePct, 0)}
            </p>
          </div>
          <div>
            <p className="text-slate-500 dark:text-slate-400">Avg Hashtags / Post</p>
            <p className="font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100 mt-1">
              {audit.contentPatterns.avgHashtagCount !== null
                ? audit.contentPatterns.avgHashtagCount
                : "Not available"}
            </p>
          </div>
        </div>

        {/* Top / Bottom 5 Table */}
        {rankedPosts.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400 py-6 text-center">
            No posts available in the 90-day window.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 pr-4 font-medium">Post Hook & IST Time</th>
                  <th className="py-2.5 px-3 font-medium">Format</th>
                  <th className="py-2.5 px-3 font-medium text-right">Reach</th>
                  <th className="py-2.5 px-3 font-medium text-right">ER %</th>
                  <th className="py-2.5 px-3 font-medium text-right">Saves</th>
                  <th className="py-2.5 pl-3 font-medium text-right">Shares</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {rankedPosts.map((item) => (
                  <tr
                    key={item.post.id}
                    className="hover:bg-rose-50/40 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-3 pr-4 max-w-md">
                      <p className="font-medium text-slate-900 dark:text-slate-100 line-clamp-1">
                        {item.post.hook}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                        {item.istDateFormatted} · {item.istTimeFormatted} IST ·{" "}
                        {item.post.hashtags.length} hashtags
                      </p>
                    </td>
                    <td className="py-3 px-3 text-slate-700 dark:text-slate-300 whitespace-nowrap">
                      {item.post.format}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-800 dark:text-slate-200 whitespace-nowrap">
                      {formatNumber(item.post.reach)}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                      {formatPercent(item.engagementRatePct, 2)}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-800 dark:text-slate-200 whitespace-nowrap">
                      {formatNumber(item.post.saves)}
                    </td>
                    <td className="py-3 pl-3 text-right font-mono tabular-nums text-slate-800 dark:text-slate-200 whitespace-nowrap">
                      {formatNumber(item.post.shares)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Audience Demographics */}
      <AudienceCharts audience={dataset.audience} />

      {/* Findings & Interpretation */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Diagnostic Findings & Recommended Fixes
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {activeInterpretation.source === "gemini"
                ? `AI Interpretation (${activeInterpretation.modelName ?? "Gemini"}) grounded in exact calculated metrics`
                : "Deterministic baseline findings · Click \"Interpret with Gemini AI\" above for deep tailored analysis"}
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
            {(["All", "High", "Medium", "Low"] as const).map((p) => {
              const active = priorityFilter === p;
              return (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPriorityFilter(p)}
                  className={`relative px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? "text-rose-600 dark:text-rose-400"
                      : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="priorityFilterPill"
                      transition={{ type: "spring", stiffness: 450, damping: 34 }}
                      className="absolute inset-0 bg-white dark:bg-slate-700 rounded-md shadow-xs"
                    />
                  )}
                  <span className="relative z-10">{p}</span>
                </button>
              );
            })}
          </div>
        </div>

        {aiError && (
          <div className="p-3.5 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/80 text-xs text-red-700 dark:text-red-300 flex items-center justify-between gap-3">
            <span>{aiError}</span>
            <button
              type="button"
              onClick={onRunGeminiInterpretation}
              className="font-medium underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}

        {aiLoading ? (
          <div className="space-y-4 animate-pulse">
            <div className="h-14 bg-slate-100 dark:bg-slate-800 rounded-lg" />
            <div className="h-28 bg-slate-100 dark:bg-slate-800 rounded-lg" />
            <div className="h-28 bg-slate-100 dark:bg-slate-800 rounded-lg" />
          </div>
        ) : (
          <>
            <motion.div
              key={activeInterpretation.executiveSummary}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25 }}
              className="p-4 rounded-lg bg-gradient-to-br from-rose-50/70 via-amber-50/40 to-indigo-50/50 dark:from-rose-950/30 dark:via-slate-800/70 dark:to-indigo-950/30 border border-rose-100 dark:border-rose-900/40 text-sm text-slate-800 dark:text-slate-200 leading-relaxed"
            >
              {activeInterpretation.executiveSummary}
            </motion.div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredFindings.length === 0 ? (
                <p className="text-sm text-slate-500 dark:text-slate-400 py-6 text-center">
                  No findings match the selected priority filter.
                </p>
              ) : (
                filteredFindings.map((f, idx) => {
                  const priorityClass =
                    f.priority === "High"
                      ? "text-rose-600 dark:text-rose-400"
                      : f.priority === "Medium"
                      ? "text-amber-600 dark:text-amber-400"
                      : "text-emerald-600 dark:text-emerald-400";
                  const categoryClass =
                    f.category === "Profile"
                      ? "text-indigo-600 dark:text-indigo-400"
                      : f.category === "Content"
                      ? "text-rose-600 dark:text-rose-400"
                      : f.category === "Engagement"
                      ? "text-emerald-600 dark:text-emerald-400"
                      : f.category === "Consistency"
                      ? "text-amber-600 dark:text-amber-400"
                      : "text-sky-600 dark:text-sky-400";
                  return (
                    <motion.div
                      key={f.id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.22, delay: idx * 0.03 }}
                      className="py-5 first:pt-2 last:pb-0 space-y-2.5"
                    >
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                          {f.title}
                        </h3>
                        <div className="text-xs flex items-center gap-2 shrink-0">
                          <span className={`font-medium ${categoryClass}`}>{f.category}</span>
                          <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
                          <span className={`font-medium ${priorityClass}`}>{f.priority} priority</span>
                          <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
                          <span className="text-slate-600 dark:text-slate-400">{f.effort}</span>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs leading-relaxed">
                        <div>
                          <span className="font-semibold text-slate-700 dark:text-slate-300 block mb-0.5">
                            Evidence
                          </span>
                          <p className="text-slate-600 dark:text-slate-400">{f.evidence}</p>
                        </div>
                        <div>
                          <span className="font-semibold text-slate-700 dark:text-slate-300 block mb-0.5">
                            Why it matters
                          </span>
                          <p className="text-slate-600 dark:text-slate-400">{f.whyItMatters}</p>
                        </div>
                        <div>
                          <span className="font-semibold text-slate-700 dark:text-slate-300 block mb-0.5">
                            Recommended fix
                          </span>
                          <p className="text-slate-800 dark:text-slate-200 font-medium">{f.fix}</p>
                        </div>
                      </div>
                    </motion.div>
                  );
                })
              )}
            </div>
          </>
        )}
      </section>

      {/* 30-Day Action Plan (clickable task checklists) */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              30-Day Action Plan
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Click any action item to mark progress · Tailored to {dataset.onboarding.postingCapacityPerWeek} posts/week capacity
            </p>
          </div>
          <motion.button
            type="button"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.96 }}
            onClick={() =>
              exportAuditActionPlanPdf(dataset, audit, activeInterpretation)
            }
            className="px-3.5 py-2 text-xs font-medium text-white bg-slate-900 dark:bg-slate-100 dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-white rounded-lg transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Download PDF Report
          </motion.button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {activeInterpretation.actionPlan30Days.map((wk, wkIdx) => {
            const weekThemes = [
              {
                bg: "bg-indigo-50/60 dark:bg-indigo-950/25 border border-indigo-100 dark:border-indigo-900/40",
                label: "text-indigo-600 dark:text-indigo-400",
                check: "bg-indigo-600 border-indigo-600",
              },
              {
                bg: "bg-rose-50/60 dark:bg-rose-950/25 border border-rose-100 dark:border-rose-900/40",
                label: "text-rose-600 dark:text-rose-400",
                check: "bg-rose-600 border-rose-600",
              },
              {
                bg: "bg-emerald-50/60 dark:bg-emerald-950/25 border border-emerald-100 dark:border-emerald-900/40",
                label: "text-emerald-600 dark:text-emerald-400",
                check: "bg-emerald-600 border-emerald-600",
              },
              {
                bg: "bg-amber-50/60 dark:bg-amber-950/25 border border-amber-100 dark:border-amber-900/40",
                label: "text-amber-600 dark:text-amber-400",
                check: "bg-amber-600 border-amber-600",
              },
            ];
            const themeStyle = weekThemes[wkIdx % weekThemes.length];
            return (
              <motion.div
                key={wk.week}
                whileHover={{ y: -2 }}
                transition={{ duration: 0.16 }}
                className={`p-4 rounded-lg ${themeStyle.bg} space-y-3`}
              >
                <div>
                  <p className={`text-xs font-mono font-semibold ${themeStyle.label}`}>
                    Week {wk.week}
                  </p>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                    {wk.theme}
                  </h3>
                </div>

                <ul className="divide-y divide-slate-200/70 dark:divide-slate-700/70">
                  {wk.tasks.map((t) => {
                    const done = !!completedTaskIds[t.id];
                    return (
                      <li key={t.id} className="py-2.5 first:pt-0 last:pb-0 text-xs">
                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.98 }}
                          onClick={() => toggleTask(t.id)}
                          className="w-full text-left flex items-start gap-2.5 cursor-pointer group"
                        >
                          <span
                            className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors ${
                              done
                                ? `${themeStyle.check} text-white`
                                : "border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 group-hover:border-rose-500"
                            }`}
                          >
                            {done && <Check className="w-3 h-3" />}
                          </span>
                          <div className="space-y-1 min-w-0">
                            <p
                              className={`font-medium transition-opacity ${
                                done
                                  ? "line-through text-slate-400 dark:text-slate-500"
                                  : "text-slate-900 dark:text-slate-100"
                              }`}
                            >
                              {t.title}
                            </p>
                            <p className="text-slate-500 dark:text-slate-400">
                              {t.linkedCategory} · {t.priority} · {t.effort}
                            </p>
                            {t.expectedOutcome && (
                              <p className="text-slate-600 dark:text-slate-300">
                                Outcome: {t.expectedOutcome}
                              </p>
                            )}
                          </div>
                        </motion.button>
                      </li>
                    );
                  })}
                </ul>
              </motion.div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
