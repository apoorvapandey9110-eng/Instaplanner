import React, { useState } from "react";
import { ShieldCheck, Trash2, ArrowLeft } from "lucide-react";

interface PrivacyPolicyViewProps {
  onResetWorkspace: () => void;
  onNavigateToAudit: () => void;
}

export const PrivacyPolicyView: React.FC<PrivacyPolicyViewProps> = ({
  onResetWorkspace,
  onNavigateToAudit,
}) => {
  const [cleared, setCleared] = useState(false);

  const handleClear = () => {
    onResetWorkspace();
    setCleared(true);
    setTimeout(() => setCleared(false), 3000);
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-50">
          Privacy Policy & Data Controls
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          How InstaPlanner handles your account metrics, AI processing, and data deletion rights.
        </p>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            1. Data Scope & Minimal Permissions
          </h2>
          <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400">
            In Phase 1, InstaPlanner runs using Demo datasets or Manual entries stored only in your browser&apos;s local storage. When Instagram Login OAuth is enabled in Phase 4, InstaPlanner requests only{" "}
            <span className="font-mono">instagram_business_basic</span> and{" "}
            <span className="font-mono">instagram_business_manage_insights</span>—never publishing permissions, private messages, or personal contacts.
          </p>
        </div>

        <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            2. Server-Side AI Processing & Secrets
          </h2>
          <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400">
            All numeric calculations (scores, engagement rates, reach averages, and IST heatmaps) run deterministically in application code. When you click &ldquo;Interpret with Gemini AI&rdquo;, only the calculated summary metrics and onboarding text are sent to our Node.js server to call the Gemini API using server-side environment secrets. API keys and OAuth tokens are never exposed to the browser.
          </p>
        </div>

        <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            3. No Scraping Policy
          </h2>
          <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400">
            InstaPlanner does not scrape Instagram profiles or competitor accounts. Competitor benchmarks in Onboarding are strictly user-supplied notes.
          </p>
        </div>

        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Delete My Data & Reset Workspace
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Clears all local onboarding edits, manual posts, and cached AI interpretations.
            </p>
          </div>
          <button
            type="button"
            onClick={handleClear}
            className="px-3.5 py-2 text-xs font-medium text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/70 rounded-lg hover:bg-red-100 dark:hover:bg-red-950/60 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Trash2 className="w-3.5 h-3.5" />
            {cleared ? "Workspace Cleared" : "Delete My Data"}
          </button>
        </div>
      </div>

      <button
        type="button"
        onClick={onNavigateToAudit}
        className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1.5"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        Back to Account Audit
      </button>
    </div>
  );
};

interface UpcomingPhaseViewProps {
  title: string;
  phaseLabel: string;
  description: string;
  deliverables: string[];
  onNavigateToAudit: () => void;
}

export const UpcomingPhaseView: React.FC<UpcomingPhaseViewProps> = ({
  title,
  phaseLabel,
  description,
  deliverables,
  onNavigateToAudit,
}) => {
  return (
    <div className="max-w-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8 space-y-5">
      <div>
        <p className="text-xs font-mono text-blue-600 dark:text-blue-400 font-medium">
          {phaseLabel}
        </p>
        <h1 className="text-xl font-bold text-slate-900 dark:text-slate-50 mt-1">
          {title}
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-2">{description}</p>
      </div>

      <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
        <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2.5">
          Planned Deliverables
        </p>
        <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-400">
          {deliverables.map((d) => (
            <li key={d} className="flex items-start gap-2">
              <span className="text-slate-400" aria-hidden="true">•</span>
              <span>{d}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="pt-2">
        <button
          type="button"
          onClick={onNavigateToAudit}
          className="px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors"
        >
          Return to Phase 1 Audit
        </button>
      </div>
    </div>
  );
};
