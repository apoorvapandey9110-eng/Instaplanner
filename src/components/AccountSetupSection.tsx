import React, { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { ArrowRight, Check, Instagram, Sparkles, X } from "lucide-react";

export interface ParsedInstagramInput {
  username: string;
  url: string;
}

export function parseInstagramInput(input: string): ParsedInstagramInput | null {
  const raw = input.trim();
  if (!raw) return null;

  if (/^https?:\/\//i.test(raw) || raw.includes("instagram.com")) {
    const normalizedUrl = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
    try {
      const parsed = new URL(normalizedUrl);
      if (!parsed.hostname.toLowerCase().includes("instagram.com")) {
        return null;
      }
      const segments = parsed.pathname
        .split("/")
        .map((s) => s.trim())
        .filter(Boolean);
      if (segments.length > 0) {
        const handle = segments[0].replace(/^@/, "").replace(/[^a-zA-Z0-9._]/g, "");
        if (handle) {
          return {
            username: handle,
            url: `https://www.instagram.com/${handle}/`,
          };
        }
      }
      return null;
    } catch {
      return null;
    }
  }

  const cleaned = raw.replace(/^@/, "").replace(/[^a-zA-Z0-9._]/g, "");
  if (cleaned.length < 2) return null;
  return {
    username: cleaned,
    url: `https://www.instagram.com/${cleaned}/`,
  };
}

interface AccountSetupSectionProps {
  activeUsername: string;
  onRunAudit: (parsed: ParsedInstagramInput) => void;
  title?: string;
  subtitle?: string;
  focusInputOnMount?: boolean;
}

export const AccountSetupSection: React.FC<AccountSetupSectionProps> = ({
  activeUsername,
  onRunAudit,
  title = "Account Setup",
  subtitle = "Enter your Instagram username or profile URL to audit your account.",
  focusInputOnMount = false,
}) => {
  const [rawInput, setRawInput] = useState("");
  const [isScanning, setIsScanning] = useState(false);
  const [lastAuditedHandle, setLastAuditedHandle] = useState<string | null>(null);

  const parsed = parseInstagramInput(rawInput);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!parsed || isScanning) return;

    setIsScanning(true);
    setLastAuditedHandle(null);

    window.setTimeout(() => {
      onRunAudit(parsed);
      setIsScanning(false);
      setLastAuditedHandle(parsed.username);
    }, 420);
  };

  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
      className="relative overflow-hidden bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 shadow-xs"
    >
      {/* Subtle cinematic ambient glow */}
      <div
        className="pointer-events-none absolute -top-20 -right-20 w-56 h-56 rounded-full bg-gradient-to-br from-rose-500/15 via-amber-500/10 to-indigo-500/15 blur-3xl"
        aria-hidden="true"
      />

      {/* Shimmer sweep during Run Audit */}
      <AnimatePresence>
        {isScanning && (
          <motion.div
            initial={{ x: "-100%" }}
            animate={{ x: "130%" }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.45, ease: "easeInOut" }}
            className="pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-rose-500/15 to-transparent skew-x-12"
          />
        )}
      </AnimatePresence>

      <form onSubmit={handleSubmit} className="relative space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Instagram className="w-4 h-4 text-rose-500" />
              <span>{title}</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {subtitle}
            </p>
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400 font-mono">
            Active: @{activeUsername}
          </span>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="relative flex-1">
            <label htmlFor="account-setup-input" className="sr-only">
              Instagram username or profile URL
            </label>
            <input
              id="account-setup-input"
              type="text"
              autoFocus={focusInputOnMount}
              value={rawInput}
              onChange={(e) => {
                setRawInput(e.target.value);
                if (lastAuditedHandle) setLastAuditedHandle(null);
              }}
              placeholder="Paste Instagram URL or @username (e.g. https://instagram.com/kaya.botanicals)"
              className="w-full pl-4 pr-9 py-2.5 text-sm font-mono bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-rose-500 focus:border-transparent transition-shadow"
            />
            {rawInput && (
              <button
                type="button"
                onClick={() => {
                  setRawInput("");
                  setLastAuditedHandle(null);
                }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                aria-label="Clear input"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <AnimatePresence>
            {parsed && (
              <motion.button
                key="run-audit-btn"
                type="submit"
                initial={{ opacity: 0, scale: 0.9, x: 10 }}
                animate={{ opacity: 1, scale: 1, x: 0 }}
                exit={{ opacity: 0, scale: 0.9, x: 10 }}
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.96 }}
                transition={{ type: "spring", stiffness: 420, damping: 28 }}
                disabled={isScanning}
                className="px-5 py-2.5 text-sm font-medium text-white bg-gradient-to-r from-rose-600 to-orange-500 hover:from-rose-700 hover:to-orange-600 disabled:opacity-70 rounded-xl shadow-sm flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isScanning ? (
                  <>
                    <Sparkles className="w-4 h-4 animate-spin" />
                    Running Audit...
                  </>
                ) : (
                  <>
                    Run Audit
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </motion.button>
            )}
          </AnimatePresence>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
          <div className="flex flex-wrap items-center gap-2">
            {parsed ? (
              <span className="text-slate-600 dark:text-slate-300">
                Ready to audit{" "}
                <strong className="font-mono text-rose-600 dark:text-rose-400">
                  @{parsed.username}
                </strong>
              </span>
            ) : (
              <>
                <span>Examples:</span>
                {["@kaya.botanicals", "https://instagram.com/aarav.cooks"].map((ex) => (
                  <motion.button
                    key={ex}
                    type="button"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.96 }}
                    onClick={() => {
                      setRawInput(ex);
                      setLastAuditedHandle(null);
                    }}
                    className="font-mono text-[11px] text-slate-600 dark:text-slate-300 hover:text-rose-500 dark:hover:text-rose-400 underline underline-offset-2 cursor-pointer"
                  >
                    {ex}
                  </motion.button>
                ))}
              </>
            )}
          </div>

          <AnimatePresence>
            {lastAuditedHandle && (
              <motion.span
                initial={{ opacity: 0, y: -2 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium"
              >
                <Check className="w-3.5 h-3.5" />
                Audit updated for @{lastAuditedHandle}
              </motion.span>
            )}
          </AnimatePresence>
        </div>
      </form>
    </motion.section>
  );
};
