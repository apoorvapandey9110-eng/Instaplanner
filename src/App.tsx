import React, { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence, MotionConfig } from "motion/react";
import {
  AccountDataset,
  AuditInterpretation,
  OnboardingData,
  ProfileSnapshot,
} from "./types/instaplanner";
import { DEMO_ACCOUNTS, createBlankManualDataset } from "./data/demoAccounts";
import { calculateAccountAudit } from "./lib/auditEngine";
import { AuditDashboardView } from "./components/AuditDashboardView";
import { OnboardingView } from "./components/OnboardingView";
import { DataSourcesView } from "./components/DataSourcesView";
import { ParsedInstagramInput } from "./components/AccountSetupSection";
import {
  PrivacyPolicyView,
  UpcomingPhaseView,
} from "./components/PrivacyAndUpcomingViews";
import { BackgroundMusicPlayer } from "./components/BackgroundMusicPlayer";
import {
  BarChart3,
  ClipboardList,
  Database,
  Layers,
  CalendarDays,
  Kanban,
  TrendingUp,
  Shield,
  Sun,
  Moon,
  Menu,
  X,
} from "lucide-react";

type NavRoute =
  | "audit"
  | "onboarding"
  | "data"
  | "strategy"
  | "calendar"
  | "planner"
  | "results"
  | "privacy";

const STORAGE_KEY_DATA = "instaplanner_active_dataset_v1";
const STORAGE_KEY_THEME = "instaplanner_theme_v2";

export default function App() {
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_THEME);
      if (saved === "light") return false;
      if (saved === "dark") return true;
    } catch {
      // ignore storage access issues
    }
    return true;
  });

  const [activeDataset, setActiveDataset] = useState<AccountDataset>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_DATA);
      if (saved) {
        return JSON.parse(saved) as AccountDataset;
      }
    } catch {
      // ignore parse errors
    }
    return DEMO_ACCOUNTS[0];
  });

  const [route, setRoute] = useState<NavRoute>("audit");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [aiInterpretation, setAiInterpretation] = useState<AuditInterpretation | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
    try {
      localStorage.setItem(STORAGE_KEY_THEME, darkMode ? "dark" : "light");
    } catch {
      // ignore
    }
  }, [darkMode]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_DATA, JSON.stringify(activeDataset));
    } catch {
      // ignore
    }
  }, [activeDataset]);

  const audit = useMemo(() => calculateAccountAudit(activeDataset), [activeDataset]);

  const handleSelectAccount = (value: string) => {
    setAiInterpretation(null);
    setAiError(null);
    if (value === "manual-new") {
      setActiveDataset(createBlankManualDataset());
      return;
    }
    const demo = DEMO_ACCOUNTS.find((d) => d.id === value);
    if (demo) {
      setActiveDataset(demo);
    }
  };

  const handleSaveOnboarding = (onboarding: OnboardingData, profile: ProfileSnapshot) => {
    setAiInterpretation(null);
    setAiError(null);
    setActiveDataset((prev) => ({
      ...prev,
      onboarding,
      profile,
    }));
  };

  const handleUpdateManualDataset = (updated: AccountDataset) => {
    setAiInterpretation(null);
    setAiError(null);
    setActiveDataset(updated);
  };

  const handleRunAuditFromSetup = (parsed: ParsedInstagramInput) => {
    setAiInterpretation(null);
    setAiError(null);
    const matchingDemo = DEMO_ACCOUNTS.find(
      (d) => d.profile.username.toLowerCase() === parsed.username.toLowerCase()
    );
    if (matchingDemo) {
      setActiveDataset({
        ...matchingDemo,
        profile: {
          ...matchingDemo.profile,
          linkUrl: parsed.url,
        },
      });
      return;
    }

    setActiveDataset((prev) => {
      const base = prev.source === "manual" ? prev : createBlankManualDataset();
      return {
        ...base,
        source: "manual",
        label: `@${parsed.username}`,
        profile: {
          ...base.profile,
          username: parsed.username,
          displayName: parsed.username,
          linkUrl: parsed.url,
        },
      };
    });
  };

  const handleResetWorkspace = () => {
    try {
      localStorage.removeItem(STORAGE_KEY_DATA);
    } catch {
      // ignore
    }
    setAiInterpretation(null);
    setAiError(null);
    setActiveDataset(DEMO_ACCOUNTS[0]);
  };

  const handleRunGeminiInterpretation = async () => {
    setAiLoading(true);
    setAiError(null);
    try {
      const response = await fetch("/api/audit/interpret", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          onboarding: activeDataset.onboarding,
          profile: {
            username: activeDataset.profile.username,
            accountType: activeDataset.profile.accountType,
            displayName: activeDataset.profile.displayName,
            bio: activeDataset.profile.bio,
            ctaText: activeDataset.profile.ctaText,
            linkUrl: activeDataset.profile.linkUrl,
            linkType: activeDataset.profile.linkType,
            highlightsCount: activeDataset.profile.highlightsCount,
            highlightTopics: activeDataset.profile.highlightTopics,
            followersCount: activeDataset.profile.followersCount,
          },
          auditSummary: {
            totalScore: audit.totalScore,
            subScores: {
              profile: { score: audit.subScores.Profile.score, max: 20 },
              content: { score: audit.subScores.Content.score, max: 30 },
              engagement: { score: audit.subScores.Engagement.score, max: 25 },
              consistency: { score: audit.subScores.Consistency.score, max: 15 },
              growth: { score: audit.subScores.Growth.score, max: 10 },
            },
            window30d: {
              postCount: audit.period30d.postCount,
              followerGrowthPct: audit.period30d.followerGrowthPct.formattedValue,
              totalReach: audit.period30d.totalReach.formattedValue,
              engagementRate: audit.period30d.engagementRate.formattedValue,
              saveRate: audit.period30d.saveRate.formattedValue,
              shareRate: audit.period30d.shareRate.formattedValue,
              postingFrequencyPerWeek: audit.period30d.postingFrequencyPerWeek.formattedValue,
            },
            window90d: {
              postCount: audit.period90d.postCount,
              followerGrowthPct: audit.period90d.followerGrowthPct.formattedValue,
              totalReach: audit.period90d.totalReach.formattedValue,
              engagementRate: audit.period90d.engagementRate.formattedValue,
              saveRate: audit.period90d.saveRate.formattedValue,
              shareRate: audit.period90d.shareRate.formattedValue,
              postingFrequencyPerWeek: audit.period90d.postingFrequencyPerWeek.formattedValue,
            },
            formatBreakdown: audit.formatComparison.map((f) => ({
              format: f.format,
              count: f.count,
              avgReach: f.avgReach !== null ? Math.round(f.avgReach) : null,
              avgEngagementRatePct:
                f.avgEngagementRatePct !== null ? Number(f.avgEngagementRatePct.toFixed(2)) : null,
              avgSaves: f.avgSaves !== null ? Math.round(f.avgSaves) : null,
              avgShares: f.avgShares !== null ? Math.round(f.avgShares) : null,
            })),
            bestTimes: {
              topDay: audit.bestDays[0]?.dayLabel ?? null,
              topTimeSlotIst: audit.bestTimeSlots[0]?.slotLabel ?? null,
            },
            captionAndHookStats: audit.contentPatterns,
            dataQuality: audit.dataQuality,
          },
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || `Request failed with status ${response.status}`);
      }

      setAiInterpretation({
        ...data.interpretation,
        source: "gemini",
        generatedAtIso: data.generatedAt || new Date().toISOString(),
        modelName: data.model || "Gemini 4 Hydrogen",
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to connect to AI interpretation service.";
      setAiError(msg);
    } finally {
      setAiLoading(false);
    }
  };

  const navItems: Array<{
    id: NavRoute;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    phaseNote?: string;
  }> = [
    { id: "audit", label: "Account Audit", icon: BarChart3 },
    { id: "onboarding", label: "Account Setup", icon: ClipboardList },
    { id: "data", label: "Data Sources", icon: Database },
    { id: "strategy", label: "Content Strategy", icon: Layers, phaseNote: "Phase 2" },
    { id: "calendar", label: "Content Calendar", icon: CalendarDays, phaseNote: "Phase 2" },
    { id: "planner", label: "Kanban Planner", icon: Kanban, phaseNote: "Phase 2" },
    { id: "results", label: "Results Tracker", icon: TrendingUp, phaseNote: "Phase 4" },
    { id: "privacy", label: "Privacy & Data", icon: Shield },
  ];

  const routeTitles: Record<NavRoute, string> = {
    audit: "Account Audit",
    onboarding: "Account Setup",
    data: "Data Sources",
    strategy: "Content Strategy",
    calendar: "Content Calendar",
    planner: "Kanban Planner",
    results: "Results Tracker",
    privacy: "Privacy & Data",
  };

  const navigate = (next: NavRoute) => {
    setRoute(next);
    setMobileNavOpen(false);
  };

  const SidebarContent = (
    <div className="flex flex-col h-full justify-between p-4">
      <div className="space-y-6">
        <div className="px-2 pt-1 flex items-center gap-2.5">
          <span
            className="w-7 h-7 rounded-lg bg-gradient-to-tr from-rose-600 via-orange-500 to-amber-400 flex items-center justify-center text-white text-xs font-bold shrink-0"
            aria-hidden="true"
          >
            IP
          </span>
          <span className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-slate-50 whitespace-nowrap">
            InstaPlanner
          </span>
        </div>

        <nav className="space-y-1" aria-label="Primary navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = route === item.id;
            return (
              <motion.button
                key={item.id}
                type="button"
                whileHover={{ x: 2 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => navigate(item.id)}
                className={`relative w-full flex items-center justify-between px-3 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? "text-white"
                    : "text-slate-600 dark:text-slate-400 hover:bg-rose-50/60 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-slate-100"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="sidebarActivePill"
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                    className="absolute inset-0 bg-gradient-to-r from-rose-600 to-orange-500 rounded-lg shadow-xs"
                  />
                )}
                <span className="relative z-10 flex items-center gap-2.5 truncate">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.phaseNote && (
                  <span
                    className={`relative z-10 text-[11px] font-mono shrink-0 ${
                      active ? "text-rose-100" : "text-slate-400 dark:text-slate-500"
                    }`}
                  >
                    {item.phaseNote}
                  </span>
                )}
              </motion.button>
            );
          })}
        </nav>
      </div>

      <div className="space-y-3">
        <BackgroundMusicPlayer />
        <div className="pt-3 border-t border-slate-200 dark:border-slate-800 px-2 space-y-1 text-xs text-slate-500 dark:text-slate-400">
          <p className="font-medium text-slate-700 dark:text-slate-300 truncate">
            @{activeDataset.profile.username}
          </p>
          <p className="truncate">
            {activeDataset.source === "demo" ? "Demo Mode" : "Manual Workspace"} · IST
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block w-64 shrink-0 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 sticky top-0 h-screen">
          {SidebarContent}
        </aside>

        {/* Mobile Sidebar Drawer */}
        <AnimatePresence>
          {mobileNavOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 lg:hidden flex"
            >
              <div
                className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
                onClick={() => setMobileNavOpen(false)}
              />
              <motion.aside
                initial={{ x: "-100%" }}
                animate={{ x: 0 }}
                exit={{ x: "-100%" }}
                transition={{ type: "spring", stiffness: 360, damping: 34 }}
                className="relative w-64 max-w-[80vw] bg-white dark:bg-slate-900 h-full border-r border-slate-200 dark:border-slate-800 z-10"
              >
                <div className="flex justify-end p-2 lg:hidden">
                  <button
                    type="button"
                    onClick={() => setMobileNavOpen(false)}
                    className="p-2 text-slate-500 hover:text-slate-900 dark:hover:text-slate-100"
                    aria-label="Close menu"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
                {SidebarContent}
              </motion.aside>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Main Content Area */}
        <div className="flex-1 min-w-0 flex flex-col">
          {/* Subtle brand accent bar */}
          <div className="h-0.5 w-full bg-gradient-to-r from-rose-500 via-amber-500 to-indigo-500" />
          {/* Workspace Header */}
          <header className="sticky top-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileNavOpen(true)}
                className="lg:hidden p-2 -ml-2 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                aria-label="Open navigation"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 truncate">
                <span>InstaPlanner</span>
                <span className="mx-2 text-slate-300 dark:text-slate-700">/</span>
                <span className="font-medium text-slate-900 dark:text-slate-100">
                  {routeTitles[route]}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <div className="lg:hidden">
                <BackgroundMusicPlayer compact />
              </div>

              <label htmlFor="account-switcher" className="sr-only">
                Active account dataset
              </label>
              <select
                id="account-switcher"
                value={activeDataset.source === "demo" ? activeDataset.id : "manual-current"}
                onChange={(e) => {
                  if (e.target.value !== "manual-current") {
                    handleSelectAccount(e.target.value);
                  }
                }}
                className="max-w-[180px] sm:max-w-[240px] px-2.5 py-1.5 text-xs font-medium bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200 truncate"
              >
                {DEMO_ACCOUNTS.map((d) => (
                  <option key={d.id} value={d.id}>
                    Demo: @{d.profile.username}
                  </option>
                ))}
                {activeDataset.source === "manual" && (
                  <option value="manual-current">
                    Manual: @{activeDataset.profile.username}
                  </option>
                )}
                <option value="manual-new">+ New Manual Entry</option>
              </select>

              <motion.button
                type="button"
                whileHover={{ rotate: 12, scale: 1.05 }}
                whileTap={{ scale: 0.9 }}
                onClick={() => setDarkMode((d) => !d)}
                className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
                aria-label={darkMode ? "Switch to light mode" : "Switch to dark mode"}
                title={darkMode ? "Switch to light mode" : "Switch to dark mode"}
              >
                {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </motion.button>
            </div>
          </header>

          {/* Viewport with cinematic page transition */}
          <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1280px] w-full mx-auto">
            <AnimatePresence mode="wait">
              <motion.div
                key={route}
                initial={{ opacity: 0, y: 10, filter: "blur(3px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                exit={{ opacity: 0, y: -8, filter: "blur(2px)" }}
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              >
                {route === "audit" && (
                  <AuditDashboardView
                    dataset={activeDataset}
                    audit={audit}
                    aiInterpretation={aiInterpretation}
                    aiLoading={aiLoading}
                    aiError={aiError}
                    onRunGeminiInterpretation={handleRunGeminiInterpretation}
                    onRunAuditFromSetup={handleRunAuditFromSetup}
                    onNavigateToOnboarding={() => navigate("onboarding")}
                  />
                )}

                {route === "onboarding" && (
                  <OnboardingView
                    dataset={activeDataset}
                    onRunAuditFromSetup={handleRunAuditFromSetup}
                    onNavigateToAudit={() => navigate("audit")}
                  />
                )}

                {route === "data" && (
                  <DataSourcesView
                    activeDataset={activeDataset}
                    onSelectDemoAccount={(id) => {
                      handleSelectAccount(id);
                    }}
                    onSwitchToManual={() => {
                      handleSelectAccount("manual-new");
                    }}
                    onUpdateManualDataset={handleUpdateManualDataset}
                    onNavigateToAudit={() => navigate("audit")}
                  />
                )}

                {route === "strategy" && (
                  <UpcomingPhaseView
                    title="Content Strategy & Pillars"
                    phaseLabel="Phase 2 Module"
                    description="Turns your Phase 1 audit findings into 4–5 balanced content pillars with format mix, weekly posting cadence, and monthly themes."
                    deliverables={[
                      "4–5 content pillars with percentage mix & format allocation",
                      "Weekly posting cadence aligned to onboarding capacity",
                      "Monthly themes directly linked to audit findings",
                    ]}
                    onNavigateToAudit={() => navigate("audit")}
                  />
                )}

                {route === "calendar" && (
                  <UpcomingPhaseView
                    title="30-Day Content Calendar"
                    phaseLabel="Phase 2 Module"
                    description="Generates a 30-day schedule anchored to your pillars, best IST posting slots, and Indian festivals/niche events."
                    deliverables={[
                      "Month, week, and list views with drag-and-drop rescheduling",
                      "Full post briefs: hook, caption, CTA, hashtags, visual brief, Reel script / slide outline",
                      "Single-item regeneration plus CSV, PDF, and .ics calendar exports",
                    ]}
                    onNavigateToAudit={() => navigate("audit")}
                  />
                )}

                {route === "planner" && (
                  <UpcomingPhaseView
                    title="Production Kanban Planner"
                    phaseLabel="Phase 2 Module"
                    description="Track every post from Idea through Published with checklists, due dates, assignees, and reference links (planning only, no auto-publishing)."
                    deliverables={[
                      "6-stage Kanban board: Idea > Script > Design > Review > Scheduled > Published",
                      "Idea bank, task checklist, assignees, notes, and reference links",
                    ]}
                    onNavigateToAudit={() => navigate("audit")}
                  />
                )}

                {route === "results" && (
                  <UpcomingPhaseView
                    title="Post-Publish Results Tracker"
                    phaseLabel="Phase 4 Module"
                    description="Record actual performance after publishing, benchmark against your account average, and feed learnings into next month's calendar."
                    deliverables={[
                      "Post-level actuals vs. account average comparison",
                      "Learnings feedback loop into next month's strategy and calendar",
                      "Instagram Login OAuth & CSV bulk import integration",
                    ]}
                    onNavigateToAudit={() => navigate("audit")}
                  />
                )}

                {route === "privacy" && (
                  <PrivacyPolicyView
                    onResetWorkspace={handleResetWorkspace}
                    onNavigateToAudit={() => navigate("audit")}
                  />
                )}
              </motion.div>
            </AnimatePresence>
          </main>
        </div>
      </div>
    </MotionConfig>
  );
}
