import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";
import { GoogleGenAI, Type } from "@google/genai";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

interface AuditInterpretPayload {
  onboarding: {
    niche: string;
    targetAudience: string;
    location: string;
    language: string;
    goals: string[];
    brandVoice: string;
    products: string[];
    postingCapacityPerWeek: number;
    competitors: Array<{
      handle: string;
      positioning: string;
      strengths: string;
    }>;
  };
  profile: {
    username: string;
    accountType: string;
    displayName: string;
    bio: string;
    ctaText: string;
    linkUrl: string;
    linkType: string;
    highlightsCount: number;
    highlightTopics: string[];
    followersCount: number | null;
  };
  auditSummary: {
    totalScore: number;
    subScores: {
      profile: { score: number; max: number };
      content: { score: number; max: number };
      engagement: { score: number; max: number };
      consistency: { score: number; max: number };
      growth: { score: number; max: number };
    };
    window30d: Record<string, unknown>;
    window90d: Record<string, unknown>;
    formatBreakdown: Array<Record<string, unknown>>;
    bestTimes: Record<string, unknown>;
    captionAndHookStats: Record<string, unknown>;
    dataQuality: {
      isLowConfidence: boolean;
      reasons: string[];
      missingFields: string[];
    };
  };
}

const VALID_CATEGORIES = new Set(["Profile", "Content", "Engagement", "Consistency", "Growth"]);
const VALID_PRIORITIES = new Set(["High", "Medium", "Low"]);
const VALID_EFFORTS = new Set(["Quick win", "Moderate", "Strategic"]);

function validateInterpretation(raw: unknown) {
  if (!raw || typeof raw !== "object") {
    throw new Error("Model output was not a valid JSON object.");
  }
  const obj = raw as Record<string, unknown>;
  if (typeof obj.executiveSummary !== "string" || obj.executiveSummary.trim().length < 20) {
    throw new Error("Model output missing a valid executiveSummary.");
  }
  if (!Array.isArray(obj.findings) || obj.findings.length === 0) {
    throw new Error("Model output missing findings array.");
  }
  const findings = obj.findings.map((item, idx) => {
    const f = item as Record<string, unknown>;
    const category = VALID_CATEGORIES.has(String(f.category)) ? String(f.category) : "Content";
    const priority = VALID_PRIORITIES.has(String(f.priority)) ? String(f.priority) : "Medium";
    const effort = VALID_EFFORTS.has(String(f.effort)) ? String(f.effort) : "Moderate";
    return {
      id: typeof f.id === "string" && f.id.trim() ? f.id : `ai-finding-${idx + 1}`,
      category,
      title: String(f.title || "Audit observation"),
      evidence: String(f.evidence || ""),
      whyItMatters: String(f.whyItMatters || ""),
      fix: String(f.fix || ""),
      priority,
      effort,
    };
  });

  if (!Array.isArray(obj.actionPlan30Days) || obj.actionPlan30Days.length === 0) {
    throw new Error("Model output missing 30-day action plan.");
  }
  const actionPlan30Days = obj.actionPlan30Days.map((wk, idx) => {
    const w = wk as Record<string, unknown>;
    const tasksRaw = Array.isArray(w.tasks) ? w.tasks : [];
    return {
      week: typeof w.week === "number" ? w.week : idx + 1,
      theme: String(w.theme || `Week ${idx + 1}`),
      tasks: tasksRaw.map((t, tIdx) => {
        const task = t as Record<string, unknown>;
        return {
          id: `ai-w${idx + 1}-t${tIdx + 1}`,
          title: String(task.title || "Execute recommended action"),
          linkedCategory: VALID_CATEGORIES.has(String(task.linkedCategory))
            ? String(task.linkedCategory)
            : "Content",
          priority: VALID_PRIORITIES.has(String(task.priority)) ? String(task.priority) : "Medium",
          effort: VALID_EFFORTS.has(String(task.effort)) ? String(task.effort) : "Moderate",
          expectedOutcome: String(task.expectedOutcome || ""),
        };
      }),
    };
  });

  return {
    executiveSummary: obj.executiveSummary.trim(),
    findings,
    actionPlan30Days,
  };
}

async function callGeminiWithRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err: unknown) {
      lastError = err;
      const status = (err as { status?: number })?.status;
      const retryable = status === 429 || status === 503 || status === 500;
      if (!retryable || attempt === maxRetries) {
        throw err;
      }
      const delayMs = 800 * Math.pow(2, attempt);
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
  throw lastError;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "2mb" }));

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true, timezone: "Asia/Kolkata" });
  });

  app.post("/api/audit/interpret", async (req, res) => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
      res.status(503).json({
        error: "Gemini API key is not configured. Add GEMINI_API_KEY in Settings > Secrets to run live AI interpretation.",
        code: "MISSING_API_KEY",
      });
      return;
    }

    const payload = req.body as AuditInterpretPayload | undefined;
    if (!payload || !payload.auditSummary || !payload.profile || !payload.onboarding) {
      res.status(400).json({
        error: "Invalid request payload. Required: onboarding, profile, and auditSummary.",
        code: "INVALID_PAYLOAD",
      });
      return;
    }

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });

    const systemInstruction = `You are a senior Instagram growth strategist and social media auditor specializing in Indian creators and SMBs (timezone: Asia/Kolkata, languages: English, Hindi, Hinglish).
CRITICAL RULES:
1. You ONLY interpret the exact deterministic numbers provided to you in the JSON input.
2. NEVER invent, estimate, or hallucinate metrics, follower counts, reach, or percentages that are not present in the input.
3. If a metric is null or marked "Not available", acknowledge it honestly as missing data and recommend how to supply or track it.
4. If dataQuality.isLowConfidence is true, explicitly note the small sample size caveat in your summary and relevant findings.
5. Respect the user's selected language (${payload.onboarding.language}), brand voice, posting capacity (${payload.onboarding.postingCapacityPerWeek}/week), and goals (${payload.onboarding.goals.join(", ")}).
6. Produce specific, actionable fixes tied directly to evidence from the numbers and profile fields.
7. Output concise, practical 4-week action plan items realistic for the user's weekly capacity.`;

    const promptContent = `Analyze this calculated Instagram account audit and onboarding context, then return structured findings and a 30-day action plan.

ACCOUNT & ONBOARDING CONTEXT:
${JSON.stringify(
  {
    onboarding: payload.onboarding,
    profile: payload.profile,
  },
  null,
  2
)}

CALCULATED AUDIT METRICS (ALL NUMBERS COMPUTED DETERMINISTICALLY):
${JSON.stringify(payload.auditSummary, null, 2)}`;

    try {
      const response = await callGeminiWithRetry(() =>
        ai.models.generateContent({
          model: "gemini-4-hydrogen",
          contents: promptContent,
          config: {
            systemInstruction,
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                executiveSummary: {
                  type: Type.STRING,
                  description: "2-3 sentence executive interpretation citing the exact calculated score and primary growth lever.",
                },
                findings: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      id: { type: Type.STRING },
                      category: {
                        type: Type.STRING,
                        description: "One of: Profile, Content, Engagement, Consistency, Growth",
                      },
                      title: { type: Type.STRING },
                      evidence: {
                        type: Type.STRING,
                        description: "Exact metric values or profile observations from the input.",
                      },
                      whyItMatters: { type: Type.STRING },
                      fix: { type: Type.STRING },
                      priority: {
                        type: Type.STRING,
                        description: "One of: High, Medium, Low",
                      },
                      effort: {
                        type: Type.STRING,
                        description: "One of: Quick win, Moderate, Strategic",
                      },
                    },
                    required: ["id", "category", "title", "evidence", "whyItMatters", "fix", "priority", "effort"],
                  },
                },
                actionPlan30Days: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      week: { type: Type.INTEGER },
                      theme: { type: Type.STRING },
                      tasks: {
                        type: Type.ARRAY,
                        items: {
                          type: Type.OBJECT,
                          properties: {
                            title: { type: Type.STRING },
                            linkedCategory: { type: Type.STRING },
                            priority: { type: Type.STRING },
                            effort: { type: Type.STRING },
                            expectedOutcome: { type: Type.STRING },
                          },
                          required: ["title", "linkedCategory", "priority", "effort", "expectedOutcome"],
                        },
                      },
                    },
                    required: ["week", "theme", "tasks"],
                  },
                },
              },
              required: ["executiveSummary", "findings", "actionPlan30Days"],
            },
          },
        })
      );

      const rawText = (response.text ?? "").trim();
      if (!rawText) {
        throw new Error("Gemini returned an empty response.");
      }

      const parsed = JSON.parse(rawText);
      const validated = validateInterpretation(parsed);

      res.json({
        interpretation: validated,
        generatedAt: new Date().toISOString(),
        model: "Gemini 4 Hydrogen",
      });
    } catch (err: unknown) {
      const errorObj = err as { status?: number; message?: string };
      const status = errorObj?.status;
      const message = errorObj?.message || "Failed to generate AI audit interpretation.";

      if (status === 400 || status === 403 || message.includes("API_KEY_INVALID") || message.includes("PERMISSION_DENIED")) {
        res.status(status === 403 ? 403 : 400).json({
          error: "Gemini API key was rejected or lacks permission. Please verify GEMINI_API_KEY in Settings > Secrets.",
          code: "API_KEY_ERROR",
        });
        return;
      }

      if (status === 429 || message.includes("RESOURCE_EXHAUSTED")) {
        res.status(429).json({
          error: "Gemini API rate limit reached. Please wait a moment and try again.",
          code: "RATE_LIMITED",
        });
        return;
      }

      res.status(502).json({
        error: message,
        code: "UPSTREAM_ERROR",
      });
    }
  });

  app.post("/api/music/generate", async (req, res) => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
      res.status(503).json({
        error: "Gemini API key is not configured. Select a billing-enabled key in Settings > Secrets to generate music with Lyria.",
        code: "MISSING_API_KEY",
      });
      return;
    }

    const { prompt, mode } = (req.body || {}) as {
      prompt?: string;
      mode?: "clip" | "full";
    };

    const cleanPrompt = (prompt || "").trim();
    if (!cleanPrompt) {
      res.status(400).json({
        error: "Please provide a music prompt.",
        code: "INVALID_PAYLOAD",
      });
      return;
    }

    const model = mode === "full" ? "lyria-3-pro-preview" : "lyria-3-clip-preview";

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });

    try {
      const response = await callGeminiWithRetry(() =>
        ai.models.generateContentStream({
          model,
          contents: cleanPrompt,
        })
      );

      const audioChunks: Buffer[] = [];
      let lyrics = "";
      let mimeType = "audio/mpeg";

      for await (const chunk of response) {
        const parts = chunk.candidates?.[0]?.content?.parts;
        if (!parts) continue;
        for (const part of parts) {
          if (part.inlineData?.data) {
            if (audioChunks.length === 0 && part.inlineData.mimeType) {
              mimeType = part.inlineData.mimeType;
            }
            audioChunks.push(Buffer.from(part.inlineData.data, "base64"));
          }
          if (part.text) {
            lyrics += part.text;
          }
        }
      }

      if (audioChunks.length === 0) {
        res.status(502).json({
          error: "Lyria did not return any audio chunks. Try refining your prompt.",
          code: "EMPTY_AUDIO",
        });
        return;
      }

      const audioBase64 = Buffer.concat(audioChunks).toString("base64");
      const audioDataUrl = `data:${mimeType};base64,${audioBase64}`;

      res.json({
        audioDataUrl,
        lyrics: lyrics.trim(),
        model,
      });
    } catch (err: unknown) {
      const errorObj = err as { status?: number; message?: string };
      const status = errorObj?.status;
      const message = errorObj?.message || "Failed to generate music with Lyria.";

      if (status === 429 || message.includes("RESOURCE_EXHAUSTED")) {
        res.status(429).json({
          error: "Lyria requires a billing-enabled Gemini API key or your quota is exhausted. Select a paid API key in Settings > Secrets.",
          code: "PAID_KEY_OR_QUOTA",
        });
        return;
      }

      if (status === 400 || status === 403 || message.includes("API_KEY_INVALID") || message.includes("PERMISSION_DENIED")) {
        res.status(status === 403 ? 403 : 400).json({
          error: "Your Gemini API key lacks permission for Lyria music generation. Please select a billing-enabled key in Settings > Secrets.",
          code: "API_KEY_ERROR",
        });
        return;
      }

      res.status(502).json({
        error: message,
        code: "UPSTREAM_ERROR",
      });
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`InstaPlanner server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
