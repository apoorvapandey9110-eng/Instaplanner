export type DataSourceMode = "demo" | "manual" | "csv" | "instagram_oauth";

export type AccountLanguage = "English" | "Hindi" | "Hinglish";

export type AccountGoal = "reach" | "followers" | "leads" | "sales";

export type PostFormat = "Reel" | "Carousel" | "Image";

export type AuditCategory = "Profile" | "Content" | "Engagement" | "Consistency" | "Growth";

export type FindingPriority = "High" | "Medium" | "Low";

export type FindingEffort = "Quick win" | "Moderate" | "Strategic";

export interface CompetitorEntry {
  id: string;
  handle: string;
  positioning: string;
  strengths: string;
  postingCadence: string;
}

export interface OnboardingData {
  niche: string;
  targetAudience: string;
  location: string;
  language: AccountLanguage;
  goals: AccountGoal[];
  brandVoice: string;
  products: string[];
  postingCapacityPerWeek: number;
  competitors: CompetitorEntry[];
}

export interface ProfileSnapshot {
  username: string;
  accountType: "Business" | "Creator";
  displayName: string;
  avatarUrl?: string;
  bio: string;
  bioClaritySelfRating: "Clear" | "Needs work" | "Unclear";
  ctaText: string;
  linkUrl: string;
  linkType: "Direct store/landing" | "Link-in-bio aggregator" | "WhatsApp / DM" | "None";
  highlightsCount: number;
  highlightTopics: string[];
  followersCount: number | null;
  followers30dAgo: number | null;
  followers90dAgo: number | null;
  followingCount: number | null;
}

export interface PostRecord {
  id: string;
  publishedAtIso: string; // ISO timestamp, evaluated in Asia/Kolkata
  format: PostFormat;
  hook: string;
  caption: string;
  hashtags: string[];
  hasCta: boolean;
  reach: number | null;
  views: number | null; // Plays/views (primarily Reels/video)
  likes: number | null;
  comments: number | null;
  saves: number | null;
  shares: number | null;
  permalink?: string;
}

export interface AudienceDemographics {
  ageGender: Array<{
    ageRange: string;
    femalePct: number;
    malePct: number;
    otherPct?: number;
  }>;
  topCities: Array<{
    city: string;
    pct: number;
  }>;
  activeHoursIst: Array<{
    hour: number; // 0..23 in Asia/Kolkata
    activeFollowersPct: number;
  }>;
}

export interface AccountDataset {
  id: string;
  label: string;
  source: DataSourceMode;
  timezone: "Asia/Kolkata";
  referenceDateIso: string; // Anchor date for deterministic 30d/90d windows
  onboarding: OnboardingData;
  profile: ProfileSnapshot;
  posts: PostRecord[];
  audience: AudienceDemographics | null;
}

export interface MetricWithFormula {
  label: string;
  value: number | null;
  formattedValue: string;
  formula: string;
  denominatorNote?: string;
  isAvailable: boolean;
  isLowConfidence?: boolean;
}

export interface PeriodPerformance {
  days: 30 | 90;
  postCount: number;
  followersCurrent: MetricWithFormula;
  followerGrowthPct: MetricWithFormula;
  totalReach: MetricWithFormula;
  avgReachPerPost: MetricWithFormula;
  totalViews: MetricWithFormula;
  avgViewsPerPost: MetricWithFormula;
  engagementRate: MetricWithFormula;
  totalLikes: MetricWithFormula;
  totalComments: MetricWithFormula;
  totalSaves: MetricWithFormula;
  totalShares: MetricWithFormula;
  saveRate: MetricWithFormula;
  shareRate: MetricWithFormula;
  postingFrequencyPerWeek: MetricWithFormula;
}

export interface FormatComparisonRow {
  format: PostFormat;
  count: number;
  shareOfPostsPct: number;
  avgReach: number | null;
  avgViews: number | null;
  avgEngagementRatePct: number | null;
  avgSaves: number | null;
  avgShares: number | null;
  avgComments: number | null;
}

export interface RankedPostItem {
  post: PostRecord;
  engagementRatePct: number | null;
  totalInteractions: number;
  istDateFormatted: string;
  istTimeFormatted: string;
}

export interface DayTimeCell {
  dayIndex: number; // 0 = Sun .. 6 = Sat
  dayLabel: string;
  slotIndex: number; // 0..3 (Morning, Afternoon, Evening, Night)
  slotLabel: string;
  postCount: number;
  avgEngagementRatePct: number | null;
  avgReach: number | null;
}

export interface ContentPatternStats {
  avgHookLengthChars: number | null;
  questionHookPct: number | null;
  numberHookPct: number | null;
  avgCaptionLengthChars: number | null;
  ctaRatePct: number | null;
  avgHashtagCount: number | null;
  postsWithHighSavesTopicHint: string;
}

export interface SubScoreDetail {
  category: AuditCategory;
  score: number;
  maxScore: number;
  formula: string;
  components: Array<{
    name: string;
    points: number;
    maxPoints: number;
    note: string;
  }>;
}

export interface AuditFinding {
  id: string;
  category: AuditCategory;
  title: string;
  evidence: string;
  whyItMatters: string;
  fix: string;
  priority: FindingPriority;
  effort: FindingEffort;
}

export interface ActionPlanTask {
  id: string;
  title: string;
  linkedCategory: AuditCategory;
  priority: FindingPriority;
  effort: FindingEffort;
  expectedOutcome: string;
}

export interface ActionPlanWeek {
  week: number;
  theme: string;
  tasks: ActionPlanTask[];
}

export interface AuditInterpretation {
  executiveSummary: string;
  findings: AuditFinding[];
  actionPlan30Days: ActionPlanWeek[];
  source: "baseline" | "gemini";
  generatedAtIso: string;
  modelName?: string;
}

export interface CalculatedAuditResult {
  referenceDateIso: string;
  totalScore: number;
  subScores: Record<AuditCategory, SubScoreDetail>;
  period30d: PeriodPerformance;
  period90d: PeriodPerformance;
  formatComparison: FormatComparisonRow[];
  top5Posts: RankedPostItem[];
  bottom5Posts: RankedPostItem[];
  bestDays: Array<{ dayLabel: string; postCount: number; avgEngagementRatePct: number | null }>;
  bestTimeSlots: Array<{ slotLabel: string; postCount: number; avgEngagementRatePct: number | null }>;
  heatmapCells: DayTimeCell[];
  contentPatterns: ContentPatternStats;
  dataQuality: {
    isLowConfidence: boolean;
    reasons: string[];
    missingFields: string[];
  };
  baselineInterpretation: AuditInterpretation;
}

// Phase 2-4 schema definitions (data model preview for multi-phase build)
export interface ContentPillar {
  id: string;
  name: string;
  mixPercent: number;
  preferredFormats: PostFormat[];
  weeklyFrequency: number;
  monthlyTheme: string;
  linkedFindingId: string;
}

export interface CalendarItem {
  id: string;
  dateIst: string;
  timeIst: string;
  pillarId: string;
  format: PostFormat;
  goal: AccountGoal;
  hook: string;
  caption: string;
  cta: string;
  hashtags: string[];
  visualBrief: string;
  scriptOrSlides: string[];
  status: "Idea" | "Script" | "Design" | "Review" | "Scheduled" | "Published";
  festivalFlag?: { name: string; verifyDate: boolean };
}

export interface PlannerTask {
  id: string;
  calendarItemId?: string;
  title: string;
  stage: "Idea" | "Script" | "Design" | "Review" | "Scheduled" | "Published";
  dueDateIst: string;
  assignee: string;
  checklist: Array<{ id: string; text: string; done: boolean }>;
  notes: string;
  referenceLinks: string[];
}

export interface PublishedResult {
  calendarItemId: string;
  postId?: string;
  recordedAtIso: string;
  reach: number | null;
  views: number | null;
  likes: number | null;
  comments: number | null;
  saves: number | null;
  shares: number | null;
  learningNote: string;
}
