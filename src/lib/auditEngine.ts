import {
  AccountDataset,
  ActionPlanWeek,
  AuditCategory,
  AuditFinding,
  AuditInterpretation,
  CalculatedAuditResult,
  ContentPatternStats,
  DayTimeCell,
  FormatComparisonRow,
  MetricWithFormula,
  PeriodPerformance,
  PostFormat,
  PostRecord,
  RankedPostItem,
  SubScoreDetail,
} from "../types/instaplanner";

const IST_TIMEZONE = "Asia/Kolkata";
const DAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const TIME_SLOTS = [
  { label: "Morning (6–11 AM IST)", short: "6–11 AM", minHour: 6, maxHour: 11 },
  { label: "Afternoon (12–4 PM IST)", short: "12–4 PM", minHour: 12, maxHour: 16 },
  { label: "Evening (5–8 PM IST)", short: "5–8 PM", minHour: 17, maxHour: 20 },
  { label: "Night (9 PM–5 AM IST)", short: "9 PM–5 AM", minHour: 21, maxHour: 5 },
];

export function formatNumber(val: number | null, decimals = 0): string {
  if (val === null || Number.isNaN(val)) return "Not available";
  return val.toLocaleString("en-IN", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function formatPercent(val: number | null, decimals = 2): string {
  if (val === null || Number.isNaN(val)) return "Not available";
  return `${val.toFixed(decimals)}%`;
}

function getIstParts(iso: string): {
  dayIndex: number;
  hour: number;
  dateFormatted: string;
  timeFormatted: string;
} {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return { dayIndex: 0, hour: 12, dateFormatted: "Invalid date", timeFormatted: "Not available" };
  }

  const weekdayStr = new Intl.DateTimeFormat("en-US", {
    timeZone: IST_TIMEZONE,
    weekday: "short",
  }).format(date);
  const dayIndex = Math.max(0, DAY_LABELS.indexOf(weekdayStr));

  const hourStr = new Intl.DateTimeFormat("en-US", {
    timeZone: IST_TIMEZONE,
    hour: "numeric",
    hour12: false,
  }).format(date);
  const hour = Number.parseInt(hourStr, 10) % 24;

  const dateFormatted = new Intl.DateTimeFormat("en-IN", {
    timeZone: IST_TIMEZONE,
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);

  const timeFormatted = new Intl.DateTimeFormat("en-IN", {
    timeZone: IST_TIMEZONE,
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(date);

  return { dayIndex, hour, dateFormatted, timeFormatted };
}

function getSlotIndex(hour: number): number {
  if (hour >= 6 && hour <= 11) return 0;
  if (hour >= 12 && hour <= 16) return 1;
  if (hour >= 17 && hour <= 20) return 2;
  return 3;
}

function sumNullable(values: Array<number | null>): { sum: number | null; availableCount: number } {
  const valid = values.filter((v): v is number => typeof v === "number" && !Number.isNaN(v));
  if (valid.length === 0) return { sum: null, availableCount: 0 };
  return { sum: valid.reduce((a, b) => a + b, 0), availableCount: valid.length };
}

function postInteractions(p: PostRecord): number {
  return (p.likes ?? 0) + (p.comments ?? 0) + (p.saves ?? 0) + (p.shares ?? 0);
}

function hasAnyInteraction(p: PostRecord): boolean {
  return p.likes !== null || p.comments !== null || p.saves !== null || p.shares !== null;
}

function calcPostEngagementRate(p: PostRecord, followersCount: number | null): { rate: number | null; denom: "reach" | "followers" | null } {
  if (!hasAnyInteraction(p)) return { rate: null, denom: null };
  const interactions = postInteractions(p);
  if (p.reach !== null && p.reach > 0) {
    return { rate: (interactions / p.reach) * 100, denom: "reach" };
  }
  if (followersCount !== null && followersCount > 0) {
    return { rate: (interactions / followersCount) * 100, denom: "followers" };
  }
  return { rate: null, denom: null };
}

function computePeriodPerformance(
  posts: PostRecord[],
  days: 30 | 90,
  referenceDateIso: string,
  followersCurrent: number | null,
  followersBaseline: number | null
): PeriodPerformance {
  const refTime = new Date(referenceDateIso).getTime();
  const cutoff = refTime - days * 24 * 60 * 60 * 1000;
  const periodPosts = posts.filter((p) => {
    const t = new Date(p.publishedAtIso).getTime();
    return !Number.isNaN(t) && t >= cutoff && t <= refTime;
  });

  const postCount = periodPosts.length;
  const isLowConf = postCount < 10;

  const reachAgg = sumNullable(periodPosts.map((p) => p.reach));
  const viewsAgg = sumNullable(periodPosts.map((p) => p.views));
  const likesAgg = sumNullable(periodPosts.map((p) => p.likes));
  const commentsAgg = sumNullable(periodPosts.map((p) => p.comments));
  const savesAgg = sumNullable(periodPosts.map((p) => p.saves));
  const sharesAgg = sumNullable(periodPosts.map((p) => p.shares));

  const avgReach = reachAgg.sum !== null && reachAgg.availableCount > 0 ? reachAgg.sum / reachAgg.availableCount : null;
  const avgViews = viewsAgg.sum !== null && viewsAgg.availableCount > 0 ? viewsAgg.sum / viewsAgg.availableCount : null;

  // Follower growth %
  const followerGrowthVal =
    followersCurrent !== null && followersBaseline !== null && followersBaseline > 0
      ? ((followersCurrent - followersBaseline) / followersBaseline) * 100
      : null;

  // Engagement Rate over posts with reach or fallback followers
  const postsWithReachAndInteractions = periodPosts.filter((p) => p.reach !== null && p.reach > 0 && hasAnyInteraction(p));
  let erVal: number | null = null;
  let erFormula = "(Likes + Comments + Saves + Shares) ÷ Reach × 100";
  let erDenomNote = "Calculated per-post across posts with Reach data";

  if (postsWithReachAndInteractions.length > 0) {
    const totalInt = postsWithReachAndInteractions.reduce((acc, p) => acc + postInteractions(p), 0);
    const totalReach = postsWithReachAndInteractions.reduce((acc, p) => acc + (p.reach ?? 0), 0);
    erVal = totalReach > 0 ? (totalInt / totalReach) * 100 : null;
  } else if (followersCurrent !== null && followersCurrent > 0 && periodPosts.some(hasAnyInteraction)) {
    const validPosts = periodPosts.filter(hasAnyInteraction);
    const totalInt = validPosts.reduce((acc, p) => acc + postInteractions(p), 0);
    erVal = (totalInt / (validPosts.length * followersCurrent)) * 100;
    erFormula = "Avg(Likes + Comments + Saves + Shares) ÷ Followers × 100";
    erDenomNote = "Reach missing — fallback to Followers denominator";
  }

  // Save Rate & Share Rate
  const saveRateVal =
    savesAgg.sum !== null && reachAgg.sum !== null && reachAgg.sum > 0
      ? (savesAgg.sum / reachAgg.sum) * 100
      : null;
  const shareRateVal =
    sharesAgg.sum !== null && reachAgg.sum !== null && reachAgg.sum > 0
      ? (sharesAgg.sum / reachAgg.sum) * 100
      : null;

  const weeks = days / 7;
  const freqVal = postCount > 0 ? postCount / weeks : 0;

  return {
    days,
    postCount,
    followersCurrent: {
      label: "Followers",
      value: followersCurrent,
      formattedValue: formatNumber(followersCurrent),
      formula: "Current profile follower count",
      isAvailable: followersCurrent !== null,
    },
    followerGrowthPct: {
      label: `${days}d Follower Growth`,
      value: followerGrowthVal,
      formattedValue: followerGrowthVal !== null ? `${followerGrowthVal >= 0 ? "+" : ""}${followerGrowthVal.toFixed(2)}%` : "Not available",
      formula: `(Followers_now - Followers_${days}d_ago) ÷ Followers_${days}d_ago × 100`,
      isAvailable: followerGrowthVal !== null,
    },
    totalReach: {
      label: "Total Reach",
      value: reachAgg.sum,
      formattedValue: formatNumber(reachAgg.sum),
      formula: `Sum(Post Reach) across ${reachAgg.availableCount} posts with reach`,
      isAvailable: reachAgg.sum !== null,
      isLowConfidence: isLowConf || reachAgg.availableCount < postCount,
    },
    avgReachPerPost: {
      label: "Avg Reach / Post",
      value: avgReach,
      formattedValue: formatNumber(avgReach),
      formula: `Total Reach ÷ ${reachAgg.availableCount || 0} posts with reach`,
      isAvailable: avgReach !== null,
      isLowConfidence: isLowConf,
    },
    totalViews: {
      label: "Total Views / Plays",
      value: viewsAgg.sum,
      formattedValue: formatNumber(viewsAgg.sum),
      formula: `Sum(Views) across ${viewsAgg.availableCount} video/Reel posts`,
      isAvailable: viewsAgg.sum !== null,
      isLowConfidence: viewsAgg.availableCount < 5,
    },
    avgViewsPerPost: {
      label: "Avg Views / Video",
      value: avgViews,
      formattedValue: formatNumber(avgViews),
      formula: `Total Views ÷ ${viewsAgg.availableCount || 0} posts with view data`,
      isAvailable: avgViews !== null,
      isLowConfidence: viewsAgg.availableCount < 5,
    },
    engagementRate: {
      label: "Engagement Rate",
      value: erVal,
      formattedValue: formatPercent(erVal, 2),
      formula: erFormula,
      denominatorNote: erDenomNote,
      isAvailable: erVal !== null,
      isLowConfidence: isLowConf,
    },
    totalLikes: {
      label: "Likes",
      value: likesAgg.sum,
      formattedValue: formatNumber(likesAgg.sum),
      formula: `Sum(Likes) across ${likesAgg.availableCount} posts`,
      isAvailable: likesAgg.sum !== null,
    },
    totalComments: {
      label: "Comments",
      value: commentsAgg.sum,
      formattedValue: formatNumber(commentsAgg.sum),
      formula: `Sum(Comments) across ${commentsAgg.availableCount} posts`,
      isAvailable: commentsAgg.sum !== null,
    },
    totalSaves: {
      label: "Saves",
      value: savesAgg.sum,
      formattedValue: formatNumber(savesAgg.sum),
      formula: `Sum(Saves) across ${savesAgg.availableCount} posts`,
      isAvailable: savesAgg.sum !== null,
    },
    totalShares: {
      label: "Shares",
      value: sharesAgg.sum,
      formattedValue: formatNumber(sharesAgg.sum),
      formula: `Sum(Shares) across ${sharesAgg.availableCount} posts`,
      isAvailable: sharesAgg.sum !== null,
    },
    saveRate: {
      label: "Save Rate",
      value: saveRateVal,
      formattedValue: formatPercent(saveRateVal, 2),
      formula: "Sum(Saves) ÷ Sum(Reach) × 100",
      isAvailable: saveRateVal !== null,
      isLowConfidence: isLowConf,
    },
    shareRate: {
      label: "Share Rate",
      value: shareRateVal,
      formattedValue: formatPercent(shareRateVal, 2),
      formula: "Sum(Shares) ÷ Sum(Reach) × 100",
      isAvailable: shareRateVal !== null,
      isLowConfidence: isLowConf,
    },
    postingFrequencyPerWeek: {
      label: "Posting Frequency",
      value: postCount > 0 ? freqVal : 0,
      formattedValue: `${freqVal.toFixed(1)} posts/wk`,
      formula: `Posts in ${days}d (${postCount}) ÷ (${days} ÷ 7 weeks)`,
      isAvailable: true,
      isLowConfidence: postCount < 4,
    },
  };
}

function buildBaselineInterpretation(
  dataset: AccountDataset,
  totalScore: number,
  subScores: Record<AuditCategory, SubScoreDetail>,
  period30d: PeriodPerformance,
  period90d: PeriodPerformance,
  formatComparison: FormatComparisonRow[],
  contentPatterns: ContentPatternStats,
  dataQuality: { isLowConfidence: boolean; reasons: string[]; missingFields: string[] }
): AuditInterpretation {
  const findings: AuditFinding[] = [];
  const { profile, onboarding } = dataset;

  // Profile findings
  const hasKeywordsInName = profile.displayName.includes("|") || profile.displayName.split(" ").length >= 3;
  if (!hasKeywordsInName) {
    findings.push({
      id: "prof-name-keywords",
      category: "Profile",
      title: "Display name lacks searchable niche keywords",
      evidence: `Current display name is "${profile.displayName || "Empty"}" without niche or location modifiers.`,
      whyItMatters: "Instagram Search indexes the Name field heavily; adding 1–2 niche keywords increases discovery from non-followers searching in your category.",
      fix: `Update Display Name to include your primary niche and city/category (e.g., "${profile.displayName || profile.username} | ${onboarding.niche.split(" ")[0]}").`,
      priority: "High",
      effort: "Quick win",
    });
  }

  if (!profile.ctaText.trim() || profile.linkType === "None" || profile.highlightsCount < 3) {
    findings.push({
      id: "prof-conversion-funnel",
      category: "Profile",
      title: "Bio CTA, link, or Story Highlights leave profile visitors unguided",
      evidence: `CTA: "${profile.ctaText || "None"}", Link type: ${profile.linkType}, Highlights: ${profile.highlightsCount}.`,
      whyItMatters: "Profile visits convert to followers, leads, or sales only when visitors immediately see what you offer, proof, and a single clear next step.",
      fix: "Add a direct action CTA in line 3 of your bio, link to your top goal page, and maintain 4–5 Highlights (Start Here, Offers, Proof/Reviews, FAQ).",
      priority: "High",
      effort: "Quick win",
    });
  }

  // Format comparison finding
  const sortedFormats = [...formatComparison].filter((f) => f.count > 0).sort((a, b) => (b.avgReach ?? 0) - (a.avgReach ?? 0));
  if (sortedFormats.length >= 2 && sortedFormats[0].avgReach !== null && sortedFormats[1].avgReach !== null) {
    const topFmt = sortedFormats[0];
    const secondFmt = sortedFormats[1];
    findings.push({
      id: "content-format-leverage",
      category: "Content",
      title: `${topFmt.format}s drive ${topFmt.avgReach ? Math.round(topFmt.avgReach) : 0} avg reach vs ${secondFmt.avgReach ? Math.round(secondFmt.avgReach) : 0} for ${secondFmt.format}s`,
      evidence: `Across 90 days, ${topFmt.format}s (${topFmt.count} posts) averaged ${formatNumber(topFmt.avgReach)} reach and ${formatPercent(topFmt.avgEngagementRatePct)} ER.`,
      whyItMatters: "Aligning format mix with the formats that earn disproportionate non-follower reach and saves accelerates both discovery and retention.",
      fix: `Anchor ${Math.max(2, Math.round(onboarding.postingCapacityPerWeek * 0.5))} weekly slots to ${topFmt.format}s while testing Carousel save-baits once per week.`,
      priority: "High",
      effort: "Moderate",
    });
  } else if (sortedFormats.length === 1) {
    findings.push({
      id: "content-format-diversity",
      category: "Content",
      title: `Content mix relies exclusively on ${sortedFormats[0].format}s`,
      evidence: `100% of ${period90d.postCount} analyzed posts in 90 days used a single format (${sortedFormats[0].format}).`,
      whyItMatters: "Reels expand top-of-funnel reach while Carousels consistently earn higher saves per impression for deeper trust.",
      fix: "Introduce at least 1–2 educational Carousels per week alongside your primary Reel format.",
      priority: "Medium",
      effort: "Moderate",
    });
  }

  // CTA & Save Rate finding
  if ((contentPatterns.ctaRatePct ?? 0) < 60 || (period30d.saveRate.value ?? 0) < 1.2) {
    findings.push({
      id: "eng-cta-saves",
      category: "Engagement",
      title: "Caption CTAs and save-worthy takeaways are under-utilized",
      evidence: `CTA rate across 90d posts is ${formatPercent(contentPatterns.ctaRatePct, 0)}; 30d Save Rate is ${period30d.saveRate.formattedValue}.`,
      whyItMatters: "Saves and shares carry high algorithmic weight for Explore and Reels distribution, and explicit CTAs lift comment and save velocity in the first hour.",
      fix: `End every educational post with a specific ${onboarding.language} save/comment prompt (e.g., "Save this checklist before your next order" or keyword DM trigger).`,
      priority: "High",
      effort: "Quick win",
    });
  }

  // Consistency finding
  const targetCap = onboarding.postingCapacityPerWeek;
  const actual30dFreq = period30d.postingFrequencyPerWeek.value ?? 0;
  if (actual30dFreq < targetCap * 0.75) {
    findings.push({
      id: "consistency-cadence-gap",
      category: "Consistency",
      title: "Actual 30-day posting cadence trails target weekly capacity",
      evidence: `Posted ${actual30dFreq.toFixed(1)} posts/week in the last 30 days against your stated capacity of ${targetCap} posts/week (${period30d.postCount} posts total).`,
      whyItMatters: "Irregular posting breaks audience habit and reduces weekly surface area for non-follower discovery.",
      fix: `Batch-script 2 weeks of content on Sundays and commit to a sustainable floor of ${Math.max(2, Math.min(targetCap, Math.ceil(actual30dFreq + 1)))} posts/week on your top IST time slots.`,
      priority: "Medium",
      effort: "Moderate",
    });
  }

  // Growth / Low confidence finding
  if (dataQuality.isLowConfidence) {
    findings.push({
      id: "growth-sample-confidence",
      category: "Growth",
      title: "Small sample size or missing metrics limits statistical confidence",
      evidence: dataQuality.reasons.join("; "),
      whyItMatters: "Fewer than 10 posts or missing reach/follower history makes it risky to over-index on single-post spikes.",
      fix: "Log reach, saves, shares, and monthly follower snapshots consistently for the next 30 days to establish reliable benchmarks.",
      priority: "Medium",
      effort: "Quick win",
    });
  } else if ((period30d.shareRate.value ?? 0) < 0.8) {
    findings.push({
      id: "growth-share-velocity",
      category: "Growth",
      title: "Share rate is modest relative to reach",
      evidence: `30-day Share Rate is ${period30d.shareRate.formattedValue} (${period30d.totalShares.formattedValue} total shares).`,
      whyItMatters: "DM shares (Sends per Reach) are one of Instagram's strongest signals for pushing content to lookalike non-followers.",
      fix: "Create 1 relatable myth-buster or comparison Reel per week designed to be forwarded to a friend or partner.",
      priority: "Medium",
      effort: "Strategic",
    });
  }

  const actionPlan30Days: ActionPlanWeek[] = [
    {
      week: 1,
      theme: "Profile Funnel & Quick-Win Optimization",
      tasks: [
        {
          id: "bp-w1-1",
          title: `Update Display Name with searchable ${onboarding.niche} keywords`,
          linkedCategory: "Profile",
          priority: "High",
          effort: "Quick win",
          expectedOutcome: "Higher visibility in Instagram keyword search",
        },
        {
          id: "bp-w1-2",
          title: "Rewrite Bio line 3 with single clear CTA & verify bio link",
          linkedCategory: "Profile",
          priority: "High",
          effort: "Quick win",
          expectedOutcome: "Cleaner profile-visit to click/DM conversion",
        },
        {
          id: "bp-w1-3",
          title: "Organize 4 core Story Highlights (About, Best Sellers/Work, Proof, FAQ)",
          linkedCategory: "Profile",
          priority: "Medium",
          effort: "Quick win",
          expectedOutcome: "Faster trust-building for first-time profile visitors",
        },
      ],
    },
    {
      week: 2,
      theme: "Hook Upgrade & Best-Slot Scheduling (IST)",
      tasks: [
        {
          id: "bp-w2-1",
          title: `Publish ${Math.max(2, Math.min(onboarding.postingCapacityPerWeek, 4))} posts locked to top-performing IST evening/morning slots`,
          linkedCategory: "Consistency",
          priority: "High",
          effort: "Moderate",
          expectedOutcome: "Stronger first-hour engagement velocity",
        },
        {
          id: "bp-w2-2",
          title: "Test 3 numeric or curiosity-gap 2-second visual hooks on Reels",
          linkedCategory: "Content",
          priority: "High",
          effort: "Moderate",
          expectedOutcome: "Reduced 3-second scroll drop-off",
        },
      ],
    },
    {
      week: 3,
      theme: "Save & Share Loops",
      tasks: [
        {
          id: "bp-w3-1",
          title: `Ship 1 save-focused Carousel checklist in ${onboarding.language}`,
          linkedCategory: "Engagement",
          priority: "High",
          effort: "Moderate",
          expectedOutcome: "Lift 30d Save Rate above 1.5%",
        },
        {
          id: "bp-w3-2",
          title: "Launch 1 shareable myth-vs-fact Reel tailored to target audience pain points",
          linkedCategory: "Growth",
          priority: "Medium",
          effort: "Strategic",
          expectedOutcome: "Increase non-follower reach via DM shares",
        },
      ],
    },
    {
      week: 4,
      theme: "Conversion & 30-Day Review",
      tasks: [
        {
          id: "bp-w4-1",
          title: "Pair top-performing pillar with direct product/service proof post + DM CTA",
          linkedCategory: "Engagement",
          priority: "High",
          effort: "Moderate",
          expectedOutcome: `Measurable progress toward ${onboarding.goals.join(" & ")} goals`,
        },
        {
          id: "bp-w4-2",
          title: "Review 30-day reach, saves, and follower delta in InstaPlanner",
          linkedCategory: "Growth",
          priority: "Medium",
          effort: "Quick win",
          expectedOutcome: "Data-backed pillar weights for next month",
        },
      ],
    },
  ];

  const summaryConfidenceClause = dataQuality.isLowConfidence
    ? " Because the sample size is small or some insight fields are missing, treat format rankings as directional until 10+ posts are tracked."
    : "";

  const executiveSummary = `@${profile.username} scores ${totalScore}/100 (${subScores.Profile.score}/20 Profile, ${subScores.Content.score}/30 Content, ${subScores.Engagement.score}/25 Engagement, ${subScores.Consistency.score}/15 Consistency, ${subScores.Growth.score}/10 Growth). Over the past 30 days (${period30d.postCount} posts), engagement rate is ${period30d.engagementRate.formattedValue} at ${period30d.postingFrequencyPerWeek.formattedValue}.${summaryConfidenceClause}`;

  return {
    executiveSummary,
    findings,
    actionPlan30Days,
    source: "baseline",
    generatedAtIso: dataset.referenceDateIso,
  };
}

export function calculateAccountAudit(dataset: AccountDataset): CalculatedAuditResult {
  const { profile, posts, onboarding, referenceDateIso, audience } = dataset;

  const period30d = computePeriodPerformance(
    posts,
    30,
    referenceDateIso,
    profile.followersCount,
    profile.followers30dAgo
  );

  const period90d = computePeriodPerformance(
    posts,
    90,
    referenceDateIso,
    profile.followersCount,
    profile.followers90dAgo
  );

  const refTime = new Date(referenceDateIso).getTime();
  const cutoff90 = refTime - 90 * 24 * 60 * 60 * 1000;
  const posts90 = posts.filter((p) => {
    const t = new Date(p.publishedAtIso).getTime();
    return !Number.isNaN(t) && t >= cutoff90 && t <= refTime;
  });

  // Format comparison across 90d
  const formats: PostFormat[] = ["Reel", "Carousel", "Image"];
  const formatComparison: FormatComparisonRow[] = formats.map((fmt) => {
    const fmtPosts = posts90.filter((p) => p.format === fmt);
    const count = fmtPosts.length;
    const reachAgg = sumNullable(fmtPosts.map((p) => p.reach));
    const viewsAgg = sumNullable(fmtPosts.map((p) => p.views));
    const savesAgg = sumNullable(fmtPosts.map((p) => p.saves));
    const sharesAgg = sumNullable(fmtPosts.map((p) => p.shares));
    const commentsAgg = sumNullable(fmtPosts.map((p) => p.comments));

    const erList = fmtPosts
      .map((p) => calcPostEngagementRate(p, profile.followersCount).rate)
      .filter((r): r is number => r !== null);

    return {
      format: fmt,
      count,
      shareOfPostsPct: posts90.length > 0 ? (count / posts90.length) * 100 : 0,
      avgReach: reachAgg.sum !== null && reachAgg.availableCount > 0 ? reachAgg.sum / reachAgg.availableCount : null,
      avgViews: viewsAgg.sum !== null && viewsAgg.availableCount > 0 ? viewsAgg.sum / viewsAgg.availableCount : null,
      avgEngagementRatePct: erList.length > 0 ? erList.reduce((a, b) => a + b, 0) / erList.length : null,
      avgSaves: savesAgg.sum !== null && savesAgg.availableCount > 0 ? savesAgg.sum / savesAgg.availableCount : null,
      avgShares: sharesAgg.sum !== null && sharesAgg.availableCount > 0 ? sharesAgg.sum / sharesAgg.availableCount : null,
      avgComments: commentsAgg.sum !== null && commentsAgg.availableCount > 0 ? commentsAgg.sum / commentsAgg.availableCount : null,
    };
  });

  // Ranked posts (Top 5 & Bottom 5)
  const rankedPosts: RankedPostItem[] = posts90
    .map((post) => {
      const { rate } = calcPostEngagementRate(post, profile.followersCount);
      const { dateFormatted, timeFormatted } = getIstParts(post.publishedAtIso);
      return {
        post,
        engagementRatePct: rate,
        totalInteractions: postInteractions(post),
        istDateFormatted: dateFormatted,
        istTimeFormatted: timeFormatted,
      };
    })
    .sort((a, b) => {
      if (a.engagementRatePct !== null && b.engagementRatePct !== null) {
        return b.engagementRatePct - a.engagementRatePct;
      }
      return b.totalInteractions - a.totalInteractions;
    });

  const top5Posts = rankedPosts.slice(0, 5);
  const bottom5Posts = rankedPosts.length > 5 ? [...rankedPosts].reverse().slice(0, 5) : [...rankedPosts].reverse();

  // Best days & time slots (IST)
  const heatmapCells: DayTimeCell[] = [];
  for (let d = 0; d < 7; d++) {
    for (let s = 0; s < 4; s++) {
      const cellPosts = posts90.filter((p) => {
        const parts = getIstParts(p.publishedAtIso);
        return parts.dayIndex === d && getSlotIndex(parts.hour) === s;
      });
      const ers = cellPosts
        .map((p) => calcPostEngagementRate(p, profile.followersCount).rate)
        .filter((r): r is number => r !== null);
      const reachAgg = sumNullable(cellPosts.map((p) => p.reach));
      heatmapCells.push({
        dayIndex: d,
        dayLabel: DAY_LABELS[d],
        slotIndex: s,
        slotLabel: TIME_SLOTS[s].short,
        postCount: cellPosts.length,
        avgEngagementRatePct: ers.length > 0 ? ers.reduce((a, b) => a + b, 0) / ers.length : null,
        avgReach: reachAgg.sum !== null && reachAgg.availableCount > 0 ? reachAgg.sum / reachAgg.availableCount : null,
      });
    }
  }

  const bestDays = DAY_LABELS.map((dayLabel, dIdx) => {
    const dayPosts = posts90.filter((p) => getIstParts(p.publishedAtIso).dayIndex === dIdx);
    const ers = dayPosts
      .map((p) => calcPostEngagementRate(p, profile.followersCount).rate)
      .filter((r): r is number => r !== null);
    return {
      dayLabel,
      postCount: dayPosts.length,
      avgEngagementRatePct: ers.length > 0 ? ers.reduce((a, b) => a + b, 0) / ers.length : null,
    };
  }).sort((a, b) => (b.avgEngagementRatePct ?? -1) - (a.avgEngagementRatePct ?? -1));

  const bestTimeSlots = TIME_SLOTS.map((slot, sIdx) => {
    const slotPosts = posts90.filter((p) => getSlotIndex(getIstParts(p.publishedAtIso).hour) === sIdx);
    const ers = slotPosts
      .map((p) => calcPostEngagementRate(p, profile.followersCount).rate)
      .filter((r): r is number => r !== null);
    return {
      slotLabel: slot.label,
      postCount: slotPosts.length,
      avgEngagementRatePct: ers.length > 0 ? ers.reduce((a, b) => a + b, 0) / ers.length : null,
    };
  }).sort((a, b) => (b.avgEngagementRatePct ?? -1) - (a.avgEngagementRatePct ?? -1));

  // Hooks, Captions, Hashtags
  const contentPatterns: ContentPatternStats = {
    avgHookLengthChars:
      posts90.length > 0
        ? Math.round(posts90.reduce((sum, p) => sum + p.hook.trim().length, 0) / posts90.length)
        : null,
    questionHookPct:
      posts90.length > 0
        ? (posts90.filter((p) => p.hook.includes("?")).length / posts90.length) * 100
        : null,
    numberHookPct:
      posts90.length > 0
        ? (posts90.filter((p) => /\d/.test(p.hook)).length / posts90.length) * 100
        : null,
    avgCaptionLengthChars:
      posts90.length > 0
        ? Math.round(posts90.reduce((sum, p) => sum + p.caption.trim().length, 0) / posts90.length)
        : null,
    ctaRatePct:
      posts90.length > 0 ? (posts90.filter((p) => p.hasCta).length / posts90.length) * 100 : null,
    avgHashtagCount:
      posts90.length > 0
        ? Number((posts90.reduce((sum, p) => sum + p.hashtags.length, 0) / posts90.length).toFixed(1))
        : null,
    postsWithHighSavesTopicHint:
      [...posts90].sort((a, b) => (b.saves ?? 0) - (a.saves ?? 0))[0]?.hook || "Not available",
  };

  // Sub-Score Calculations (Total = 100)
  // 1. Profile (20 pts): Name keywords (4) + Bio clarity (4) + CTA (4) + Link (4) + Highlights (4)
  const nameHasKeywords =
    profile.displayName.includes("|") ||
    profile.displayName.includes("•") ||
    profile.displayName.trim().split(/\s+/).length >= 3;
  const namePts = nameHasKeywords ? 4 : profile.displayName.trim().length > 0 ? 2 : 0;

  const bioClarityPts =
    profile.bioClaritySelfRating === "Clear" && profile.bio.trim().length >= 35
      ? 4
      : profile.bio.trim().length >= 20
      ? 2
      : 0;

  const ctaPts = profile.ctaText.trim().length >= 6 ? 4 : profile.ctaText.trim().length > 0 ? 2 : 0;
  const linkPts =
    profile.linkType === "Direct store/landing" || profile.linkType === "WhatsApp / DM"
      ? 4
      : profile.linkType === "Link-in-bio aggregator" && profile.linkUrl.trim().length > 0
      ? 3
      : 0;
  const highlightsPts =
    profile.highlightsCount >= 4 ? 4 : profile.highlightsCount >= 2 ? 3 : profile.highlightsCount === 1 ? 1 : 0;

  const profileScore: SubScoreDetail = {
    category: "Profile",
    score: namePts + bioClarityPts + ctaPts + linkPts + highlightsPts,
    maxScore: 20,
    formula: "Name Keywords (4) + Bio Clarity (4) + Bio CTA (4) + Link (4) + Highlights ≥4 (4)",
    components: [
      { name: "Display Name Keywords", points: namePts, maxPoints: 4, note: nameHasKeywords ? "Includes searchable niche terms" : "Missing niche modifier" },
      { name: "Bio Clarity", points: bioClarityPts, maxPoints: 4, note: `${profile.bioClaritySelfRating} (${profile.bio.length} chars)` },
      { name: "Call to Action", points: ctaPts, maxPoints: 4, note: profile.ctaText || "Not set" },
      { name: "Profile Link", points: linkPts, maxPoints: 4, note: profile.linkType },
      { name: "Story Highlights", points: highlightsPts, maxPoints: 4, note: `${profile.highlightsCount} highlights` },
    ],
  };

  // 2. Content (30 pts): Format diversity (10) + Hook/CTA discipline (10) + Save/Share depth (10)
  const activeFormats = formatComparison.filter((f) => f.count > 0).length;
  const formatDiversityPts = activeFormats >= 3 ? 10 : activeFormats === 2 ? 7 : activeFormats === 1 ? 3 : 0;
  const ctaPtsContent = Math.round(((contentPatterns.ctaRatePct ?? 0) / 100) * 6);
  const hookVarietyPts =
    (contentPatterns.questionHookPct ?? 0) >= 20 || (contentPatterns.numberHookPct ?? 0) >= 20 ? 4 : posts90.length > 0 ? 2 : 0;
  const saveRateBenchmark = period90d.saveRate.value ?? 0;
  const contentValuePts =
    period90d.saveRate.isAvailable
      ? Math.min(10, Math.round((saveRateBenchmark / 2.5) * 10))
      : posts90.some((p) => (p.saves ?? 0) > 0)
      ? 5
      : 0;

  const contentScore: SubScoreDetail = {
    category: "Content",
    score: Math.min(30, formatDiversityPts + ctaPtsContent + hookVarietyPts + contentValuePts),
    maxScore: 30,
    formula: "Format Diversity (10) + CTA & Hook Craft (10) + Save-Value Depth (10)",
    components: [
      { name: "Format Diversity", points: formatDiversityPts, maxPoints: 10, note: `${activeFormats}/3 formats used in 90d` },
      { name: "Caption CTA & Hook Craft", points: ctaPtsContent + hookVarietyPts, maxPoints: 10, note: `${formatPercent(contentPatterns.ctaRatePct, 0)} CTA rate` },
      { name: "Save-Value Depth", points: contentValuePts, maxPoints: 10, note: `90d Save Rate: ${period90d.saveRate.formattedValue}` },
    ],
  };

  // 3. Engagement (25 pts): Engagement rate vs 6% benchmark (13) + Save rate vs 2% (6) + Share rate vs 1.2% (6)
  const erVal = period30d.engagementRate.value ?? period90d.engagementRate.value;
  const erPts = erVal !== null ? Math.min(13, Math.round((erVal / 6.0) * 13)) : 0;
  const srVal = period30d.saveRate.value ?? period90d.saveRate.value;
  const srPts = srVal !== null ? Math.min(6, Math.round((srVal / 2.0) * 6)) : 0;
  const shVal = period30d.shareRate.value ?? period90d.shareRate.value;
  const shPts = shVal !== null ? Math.min(6, Math.round((shVal / 1.2) * 6)) : 0;

  const engagementScore: SubScoreDetail = {
    category: "Engagement",
    score: erPts + srPts + shPts,
    maxScore: 25,
    formula: "min(13, ER ÷ 6% × 13) + min(6, SaveRate ÷ 2% × 6) + min(6, ShareRate ÷ 1.2% × 6)",
    components: [
      { name: "Engagement Rate", points: erPts, maxPoints: 13, note: period30d.engagementRate.formattedValue },
      { name: "Save Rate", points: srPts, maxPoints: 6, note: period30d.saveRate.formattedValue },
      { name: "Share Rate", points: shPts, maxPoints: 6, note: period30d.shareRate.formattedValue },
    ],
  };

  // 4. Consistency (15 pts): 30d frequency vs capacity (10) + max gap penalty check (5)
  const targetWeekly = Math.max(1, onboarding.postingCapacityPerWeek);
  const actualWeekly30 = period30d.postingFrequencyPerWeek.value ?? 0;
  const cadencePts = Math.min(10, Math.round((actualWeekly30 / targetWeekly) * 10));

  const sortedDatesDesc = [...posts90]
    .map((p) => new Date(p.publishedAtIso).getTime())
    .filter((t) => !Number.isNaN(t))
    .sort((a, b) => b - a);
  let maxGapDays = 0;
  for (let i = 0; i < sortedDatesDesc.length - 1; i++) {
    const gap = (sortedDatesDesc[i] - sortedDatesDesc[i + 1]) / (1000 * 60 * 60 * 24);
    if (gap > maxGapDays) maxGapDays = gap;
  }
  const gapPts = sortedDatesDesc.length < 2 ? 1 : maxGapDays <= 5 ? 5 : maxGapDays <= 9 ? 3 : 1;

  const consistencyScore: SubScoreDetail = {
    category: "Consistency",
    score: cadencePts + gapPts,
    maxScore: 15,
    formula: "min(10, Actual_30d_Weekly ÷ Target_Capacity × 10) + Cadence Gap Stability (5)",
    components: [
      { name: "Weekly Cadence vs Capacity", points: cadencePts, maxPoints: 10, note: `${actualWeekly30.toFixed(1)} / ${targetWeekly} posts/wk` },
      { name: "Posting Gap Stability", points: gapPts, maxPoints: 5, note: sortedDatesDesc.length >= 2 ? `Max gap ${Math.round(maxGapDays)} days` : "Insufficient post intervals" },
    ],
  };

  // 5. Growth (10 pts): Follower growth rate (6) + Share discovery potential (4)
  const growth30 = period30d.followerGrowthPct.value ?? period90d.followerGrowthPct.value;
  const growthPts = growth30 !== null ? Math.min(6, Math.max(0, Math.round((growth30 / 8.0) * 6))) : 0;
  const shareDiscoveryPts = shVal !== null ? Math.min(4, Math.round((shVal / 1.0) * 4)) : 0;

  const growthScore: SubScoreDetail = {
    category: "Growth",
    score: growthPts + shareDiscoveryPts,
    maxScore: 10,
    formula: "min(6, 30d_Follower_Growth% ÷ 8% × 6) + min(4, ShareRate ÷ 1% × 4)",
    components: [
      { name: "Follower Velocity", points: growthPts, maxPoints: 6, note: period30d.followerGrowthPct.formattedValue },
      { name: "Share Discovery Lift", points: shareDiscoveryPts, maxPoints: 4, note: period30d.shareRate.formattedValue },
    ],
  };

  const subScores: Record<AuditCategory, SubScoreDetail> = {
    Profile: profileScore,
    Content: contentScore,
    Engagement: engagementScore,
    Consistency: consistencyScore,
    Growth: growthScore,
  };

  const totalScore =
    profileScore.score +
    contentScore.score +
    engagementScore.score +
    consistencyScore.score +
    growthScore.score;

  // Data quality & confidence checks
  const reasons: string[] = [];
  const missingFields: string[] = [];

  if (posts90.length < 10) {
    reasons.push(`Only ${posts90.length} posts in the 90-day window (< 10 post minimum for high confidence)`);
  }
  if (period30d.postCount < 4) {
    reasons.push(`Only ${period30d.postCount} posts in the last 30 days`);
  }
  if (posts90.some((p) => p.reach === null)) {
    missingFields.push("Post Reach (missing on one or more posts)");
  }
  if (profile.followers30dAgo === null) {
    missingFields.push("30-day prior follower count");
  }
  if (!audience) {
    missingFields.push("Audience demographics & active hours");
  }

  const dataQuality = {
    isLowConfidence: reasons.length > 0,
    reasons,
    missingFields,
  };

  const baselineInterpretation = buildBaselineInterpretation(
    dataset,
    totalScore,
    subScores,
    period30d,
    period90d,
    formatComparison,
    contentPatterns,
    dataQuality
  );

  return {
    referenceDateIso,
    totalScore,
    subScores,
    period30d,
    period90d,
    formatComparison,
    top5Posts,
    bottom5Posts,
    bestDays,
    bestTimeSlots,
    heatmapCells,
    contentPatterns,
    dataQuality,
    baselineInterpretation,
  };
}
