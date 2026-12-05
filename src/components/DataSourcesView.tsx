import React, { useState } from "react";
import { AccountDataset, PostFormat, PostRecord } from "../types/instaplanner";
import { DEMO_ACCOUNTS } from "../data/demoAccounts";
import { formatNumber } from "../lib/auditEngine";
import { Plus, Trash2, Check, FileSpreadsheet, KeyRound } from "lucide-react";

interface DataSourcesViewProps {
  activeDataset: AccountDataset;
  onSelectDemoAccount: (demoId: string) => void;
  onSwitchToManual: () => void;
  onUpdateManualDataset: (updated: AccountDataset) => void;
  onNavigateToAudit: () => void;
}

export const DataSourcesView: React.FC<DataSourcesViewProps> = ({
  activeDataset,
  onSelectDemoAccount,
  onSwitchToManual,
  onUpdateManualDataset,
  onNavigateToAudit,
}) => {
  const [newPost, setNewPost] = useState({
    dateIst: "2026-12-03",
    timeIst: "19:30",
    format: "Reel" as PostFormat,
    hook: "",
    caption: "",
    hashtagsText: "#NicheTag #India",
    hasCta: true,
    reach: "",
    views: "",
    likes: "",
    comments: "",
    saves: "",
    shares: "",
  });

  const parseNullableInt = (s: string): number | null => {
    const trimmed = s.trim();
    if (!trimmed) return null;
    const n = Number.parseInt(trimmed, 10);
    return Number.isNaN(n) ? null : Math.max(0, n);
  };

  const handleFollowersUpdate = (
    field: "followersCount" | "followers30dAgo" | "followers90dAgo",
    raw: string
  ) => {
    const val = parseNullableInt(raw);
    onUpdateManualDataset({
      ...activeDataset,
      source: "manual",
      profile: {
        ...activeDataset.profile,
        [field]: val,
      },
    });
  };

  const handleAddPost = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPost.hook.trim()) return;
    const publishedAtIso = `${newPost.dateIst}T${newPost.timeIst}:00+05:30`;
    const hashtags = newPost.hashtagsText
      .split(/\s+/)
      .map((h) => h.trim())
      .filter(Boolean);

    const record: PostRecord = {
      id: `manual-${Date.now()}`,
      publishedAtIso,
      format: newPost.format,
      hook: newPost.hook.trim(),
      caption: newPost.caption.trim() || newPost.hook.trim(),
      hashtags,
      hasCta: newPost.hasCta,
      reach: parseNullableInt(newPost.reach),
      views: parseNullableInt(newPost.views),
      likes: parseNullableInt(newPost.likes),
      comments: parseNullableInt(newPost.comments),
      saves: parseNullableInt(newPost.saves),
      shares: parseNullableInt(newPost.shares),
    };

    onUpdateManualDataset({
      ...activeDataset,
      source: "manual",
      posts: [record, ...activeDataset.posts],
    });

    setNewPost((prev) => ({
      ...prev,
      hook: "",
      caption: "",
      reach: "",
      views: "",
      likes: "",
      comments: "",
      saves: "",
      shares: "",
    }));
  };

  const handleDeletePost = (postId: string) => {
    onUpdateManualDataset({
      ...activeDataset,
      source: "manual",
      posts: activeDataset.posts.filter((p) => p.id !== postId),
    });
  };

  return (
    <div className="space-y-8 max-w-5xl">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-50">
            Data Sources & Manual Entry
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Switch between realistic Demo accounts or enter your own metrics and posts manually.
          </p>
        </div>

        <button
          type="button"
          onClick={onNavigateToAudit}
          className="px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          View Updated Audit
        </button>
      </div>

      {/* Source 1: Demo Mode */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            01. Demo Mode Datasets (Default)
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Explore a full 90-day D2C brand account or a small-sample Creator account with missing insights
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {DEMO_ACCOUNTS.map((demo) => {
            const isSelected = activeDataset.id === demo.id && activeDataset.source === "demo";
            return (
              <button
                key={demo.id}
                type="button"
                onClick={() => onSelectDemoAccount(demo.id)}
                className={`p-4 rounded-lg border text-left transition-colors ${
                  isSelected
                    ? "border-blue-600 bg-blue-50/70 dark:bg-blue-950/30 dark:border-blue-500"
                    : "border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    @{demo.profile.username}
                  </span>
                  {isSelected && <Check className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />}
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                  {demo.onboarding.niche} · {demo.profile.accountType}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 font-mono tabular-nums">
                  {formatNumber(demo.profile.followersCount)} followers · {demo.posts.length} posts ·{" "}
                  {demo.audience ? "Full demographics" : "Demographics Not available"}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Source 2: Manual Entry */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              02. Manual Account & Post Entry
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Leave any insight field blank to mark it &ldquo;Not available&rdquo; (never guessed or invented)
            </p>
          </div>
          {activeDataset.source !== "manual" && (
            <button
              type="button"
              onClick={onSwitchToManual}
              className="px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg whitespace-nowrap shrink-0"
            >
              Start Fresh Manual Workspace
            </button>
          )}
        </div>

        {/* Follower Snapshots */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pb-5 border-b border-slate-100 dark:border-slate-800">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Current Followers
            </label>
            <input
              type="number"
              min={0}
              value={activeDataset.profile.followersCount ?? ""}
              onChange={(e) => handleFollowersUpdate("followersCount", e.target.value)}
              placeholder="Not available"
              className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Followers 30 Days Ago (optional)
            </label>
            <input
              type="number"
              min={0}
              value={activeDataset.profile.followers30dAgo ?? ""}
              onChange={(e) => handleFollowersUpdate("followers30dAgo", e.target.value)}
              placeholder="Leave blank if unknown"
              className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Followers 90 Days Ago (optional)
            </label>
            <input
              type="number"
              min={0}
              value={activeDataset.profile.followers90dAgo ?? ""}
              onChange={(e) => handleFollowersUpdate("followers90dAgo", e.target.value)}
              placeholder="Leave blank if unknown"
              className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
            />
          </div>
        </div>

        {/* Add Post Form */}
        <form onSubmit={handleAddPost} className="space-y-4">
          <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            Log a Post (Timestamps in Asia/Kolkata IST)
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                Publish Date
              </label>
              <input
                type="date"
                required
                value={newPost.dateIst}
                onChange={(e) => setNewPost({ ...newPost, dateIst: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs font-mono bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                Publish Time (IST)
              </label>
              <input
                type="time"
                required
                value={newPost.timeIst}
                onChange={(e) => setNewPost({ ...newPost, timeIst: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs font-mono bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                Format
              </label>
              <select
                value={newPost.format}
                onChange={(e) => setNewPost({ ...newPost, format: e.target.value as PostFormat })}
                className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100"
              >
                <option value="Reel">Reel</option>
                <option value="Carousel">Carousel</option>
                <option value="Image">Image</option>
              </select>
            </div>
            <div className="flex items-end pb-1.5">
              <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={newPost.hasCta}
                  onChange={(e) => setNewPost({ ...newPost, hasCta: e.target.checked })}
                  className="rounded accent-blue-600"
                />
                Caption includes CTA
              </label>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                Opening Hook / First Line
              </label>
              <input
                type="text"
                required
                value={newPost.hook}
                onChange={(e) => setNewPost({ ...newPost, hook: e.target.value })}
                placeholder="e.g., 3 mistakes slowing your skincare progress"
                className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                Hashtags (space-separated)
              </label>
              <input
                type="text"
                value={newPost.hashtagsText}
                onChange={(e) => setNewPost({ ...newPost, hashtagsText: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs font-mono bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-6 gap-2.5">
            {(
              [
                ["reach", "Reach"],
                ["views", "Views/Plays"],
                ["likes", "Likes"],
                ["comments", "Comments"],
                ["saves", "Saves"],
                ["shares", "Shares"],
              ] as const
            ).map(([key, label]) => (
              <div key={key}>
                <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                  {label}
                </label>
                <input
                  type="number"
                  min={0}
                  value={newPost[key]}
                  onChange={(e) => setNewPost({ ...newPost, [key]: e.target.value })}
                  placeholder="Optional"
                  className="w-full px-2 py-1.5 text-xs font-mono tabular-nums bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100"
                />
              </div>
            ))}
          </div>

          <button
            type="submit"
            className="px-3.5 py-2 text-xs font-medium text-white bg-slate-900 dark:bg-slate-100 dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-white rounded-lg flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Post to Audit
          </button>
        </form>

        {/* Current Posts List */}
        <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
          <p className="text-xs font-medium text-slate-700 dark:text-slate-300 mb-3">
            Tracked Posts ({activeDataset.posts.length})
          </p>
          <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
            {activeDataset.posts.map((p) => (
              <div key={p.id} className="py-2.5 flex items-center justify-between gap-4 text-xs">
                <div className="min-w-0">
                  <p className="font-medium text-slate-900 dark:text-slate-100 truncate">{p.hook}</p>
                  <p className="text-slate-500 dark:text-slate-400 font-mono tabular-nums mt-0.5">
                    {p.format} · {p.publishedAtIso.slice(0, 10)} · Reach {formatNumber(p.reach)} · Likes{" "}
                    {formatNumber(p.likes)} · Saves {formatNumber(p.saves)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeletePost(p.id)}
                  className="p-1.5 text-slate-400 hover:text-red-600 dark:hover:text-red-400 shrink-0"
                  aria-label="Delete post"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Upcoming Phases 3 & 4 Connectors */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
            <FileSpreadsheet className="w-4 h-4 text-slate-500" />
            CSV Upload & Template
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Scheduled for Phase 3 alongside Firebase Authentication & Firestore persistence. Includes a downloadable CSV template for bulk post imports.
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
            <KeyRound className="w-4 h-4 text-slate-500" />
            Instagram API with Instagram Login
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Scheduled for Phase 4 using strictly <span className="font-mono">instagram_business_basic</span> and{" "}
            <span className="font-mono">instagram_business_manage_insights</span> with server-side long-lived token exchange.
          </p>
        </div>
      </div>
    </div>
  );
};
