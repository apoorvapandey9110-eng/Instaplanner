import React, { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  AMBIENT_PRESETS,
  AmbientPresetId,
  ambientSynth,
} from "../lib/ambientSynth";
import {
  Music,
  Play,
  Pause,
  Volume2,
  VolumeX,
  Sparkles,
  X,
  RefreshCw,
} from "lucide-react";

interface BackgroundMusicPlayerProps {
  compact?: boolean;
}

export const BackgroundMusicPlayer: React.FC<BackgroundMusicPlayerProps> = ({
  compact = false,
}) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [presetId, setPresetId] = useState<AmbientPresetId>("midnight-focus");
  const [volume, setVolume] = useState(0.35);
  const [studioOpen, setStudioOpen] = useState(false);

  // Lyria generation state
  const [lyriaPrompt, setLyriaPrompt] = useState(
    "Atmospheric midnight lo-fi synth beat for deep social media strategy and dark mode focus"
  );
  const [lyriaMode, setLyriaMode] = useState<"clip" | "full">("clip");
  const [lyriaLoading, setLyriaLoading] = useState(false);
  const [lyriaError, setLyriaError] = useState<string | null>(null);
  const [generatedTrack, setGeneratedTrack] = useState<{
    audioDataUrl: string;
    lyrics: string;
    model: string;
    prompt: string;
  } | null>(null);
  const [useLyriaTrack, setUseLyriaTrack] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    return () => {
      ambientSynth.stop();
    };
  }, []);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume;
    }
    ambientSynth.setVolume(volume);
  }, [volume]);

  const togglePlay = () => {
    if (useLyriaTrack && generatedTrack && audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause();
        setIsPlaying(false);
      } else {
        ambientSynth.stop();
        audioRef.current.play().catch(() => {});
        setIsPlaying(true);
      }
      return;
    }

    if (isPlaying) {
      ambientSynth.stop();
      setIsPlaying(false);
    } else {
      if (audioRef.current) audioRef.current.pause();
      ambientSynth.start(presetId, volume);
      setIsPlaying(true);
    }
  };

  const handleSelectPreset = (id: AmbientPresetId) => {
    setPresetId(id);
    setUseLyriaTrack(false);
    if (audioRef.current) audioRef.current.pause();
    if (isPlaying) {
      ambientSynth.start(id, volume);
    } else {
      ambientSynth.setPreset(id);
    }
  };

  const handleGenerateLyria = async (e: React.FormEvent) => {
    e.preventDefault();
    setLyriaLoading(true);
    setLyriaError(null);

    try {
      const response = await fetch("/api/music/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: lyriaPrompt, mode: lyriaMode }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || `Music generation failed (${response.status})`);
      }

      ambientSynth.stop();
      setGeneratedTrack({
        audioDataUrl: data.audioDataUrl,
        lyrics: data.lyrics || "",
        model: data.model,
        prompt: lyriaPrompt,
      });
      setUseLyriaTrack(true);
      setIsPlaying(false);
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Failed to generate music track.";
      setLyriaError(msg);
    } finally {
      setLyriaLoading(false);
    }
  };

  const activePreset = AMBIENT_PRESETS.find((p) => p.id === presetId) ?? AMBIENT_PRESETS[0];

  const StudioModal = (
    <AnimatePresence>
      {studioOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-5 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                  <Music className="w-4 h-4 text-rose-500" />
                  Background Music Studio
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Play built-in ambient soundscapes instantly or generate custom tracks with Lyria.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setStudioOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 rounded-lg cursor-pointer"
                aria-label="Close music studio"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Built-in Ambient Soundscapes */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-700 dark:text-slate-300">
                  Built-in Ambient Soundscapes
                </span>
                <span className="text-slate-500 dark:text-slate-400">
                  {isPlaying && !useLyriaTrack ? "Playing" : "Ready"}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {AMBIENT_PRESETS.map((p) => {
                  const selected = !useLyriaTrack && presetId === p.id;
                  return (
                    <motion.button
                      key={p.id}
                      type="button"
                      whileTap={{ scale: 0.97 }}
                      onClick={() => handleSelectPreset(p.id)}
                      className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                        selected
                          ? "border-rose-500 bg-rose-50/70 dark:bg-rose-950/35"
                          : "border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700"
                      }`}
                    >
                      <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                        {p.label}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-2">
                        {p.description}
                      </div>
                    </motion.button>
                  );
                })}
              </div>
            </div>

            {/* Lyria AI Music Generator */}
            <form
              onSubmit={handleGenerateLyria}
              className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                  Generate Custom Track with Lyria
                </span>
                <div className="flex items-center gap-1 p-0.5 bg-slate-100 dark:bg-slate-800 rounded-lg text-[11px]">
                  <button
                    type="button"
                    onClick={() => setLyriaMode("clip")}
                    className={`px-2 py-1 rounded-md font-medium cursor-pointer ${
                      lyriaMode === "clip"
                        ? "bg-white dark:bg-slate-700 text-rose-600 dark:text-rose-400"
                        : "text-slate-500 dark:text-slate-400"
                    }`}
                  >
                    30s Clip
                  </button>
                  <button
                    type="button"
                    onClick={() => setLyriaMode("full")}
                    className={`px-2 py-1 rounded-md font-medium cursor-pointer ${
                      lyriaMode === "full"
                        ? "bg-white dark:bg-slate-700 text-rose-600 dark:text-rose-400"
                        : "text-slate-500 dark:text-slate-400"
                    }`}
                  >
                    Full Track
                  </button>
                </div>
              </div>

              <textarea
                rows={2}
                value={lyriaPrompt}
                onChange={(e) => setLyriaPrompt(e.target.value)}
                placeholder="Describe mood, tempo, and instruments..."
                className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-rose-500"
              />

              {lyriaError && (
                <div className="p-2.5 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/70 text-[11px] text-red-700 dark:text-red-300">
                  {lyriaError}
                </div>
              )}

              <div className="flex items-center justify-between gap-3">
                <span className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                  {lyriaMode === "full" ? "lyria-3-pro-preview" : "lyria-3-clip-preview"} (requires paid key)
                </span>
                <motion.button
                  type="submit"
                  whileTap={{ scale: 0.96 }}
                  disabled={lyriaLoading}
                  className="px-3.5 py-2 text-xs font-medium text-white bg-gradient-to-r from-rose-600 to-orange-500 hover:from-rose-700 hover:to-orange-600 disabled:opacity-60 rounded-lg flex items-center gap-1.5 cursor-pointer"
                >
                  {lyriaLoading ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5" />
                  )}
                  {lyriaLoading ? "Composing..." : "Generate Music"}
                </motion.button>
              </div>
            </form>

            {generatedTrack && (
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
                <p className="text-xs font-medium text-slate-800 dark:text-slate-200">
                  Generated Track ({generatedTrack.model})
                </p>
                <audio
                  controls
                  loop
                  src={generatedTrack.audioDataUrl}
                  className="w-full h-9"
                />
                {generatedTrack.lyrics && (
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 max-h-20 overflow-y-auto whitespace-pre-line">
                    {generatedTrack.lyrics}
                  </p>
                )}
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  return (
    <>
      {generatedTrack && (
        <audio
          ref={audioRef}
          loop
          src={generatedTrack.audioDataUrl}
          onEnded={() => setIsPlaying(false)}
          className="hidden"
        />
      )}

      {compact ? (
        <div className="flex items-center gap-1.5">
          <motion.button
            type="button"
            whileTap={{ scale: 0.92 }}
            onClick={togglePlay}
            className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium flex items-center gap-1.5 cursor-pointer transition-colors ${
              isPlaying
                ? "border-rose-500/60 bg-rose-500/15 text-rose-500 dark:text-rose-400"
                : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300"
            }`}
            title={isPlaying ? "Pause background music" : "Play background music"}
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline whitespace-nowrap">
              {isPlaying ? "Playing" : "Music"}
            </span>
          </motion.button>
          <motion.button
            type="button"
            whileTap={{ scale: 0.92 }}
            onClick={() => setStudioOpen(true)}
            className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-rose-500 cursor-pointer"
            aria-label="Open music studio"
            title="Open background music studio"
          >
            <Music className="w-4 h-4" />
          </motion.button>
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/70 p-3 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setStudioOpen(true)}
              className="text-left min-w-0 group cursor-pointer"
            >
              <p className="text-[11px] font-semibold text-rose-600 dark:text-rose-400 flex items-center gap-1.5">
                <Music className="w-3 h-3 shrink-0" />
                <span>Background Music</span>
              </p>
              <p className="text-xs font-medium text-slate-800 dark:text-slate-200 truncate group-hover:underline mt-0.5">
                {useLyriaTrack && generatedTrack ? "Lyria Custom Track" : activePreset.label}
              </p>
            </button>

            <motion.button
              type="button"
              whileHover={{ scale: 1.06 }}
              whileTap={{ scale: 0.9 }}
              onClick={togglePlay}
              className={`w-8 h-8 rounded-full flex items-center justify-center text-white shrink-0 cursor-pointer transition-colors ${
                isPlaying
                  ? "bg-gradient-to-tr from-rose-600 to-orange-500 shadow-sm"
                  : "bg-slate-800 dark:bg-slate-700 hover:bg-rose-600 dark:hover:bg-rose-500"
              }`}
              aria-label={isPlaying ? "Pause background music" : "Play background music"}
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 ml-0.5" />}
            </motion.button>
          </div>

          {/* Equalizer & Volume */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setVolume((v) => (v > 0 ? 0 : 0.35))}
              className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              aria-label={volume === 0 ? "Unmute" : "Mute"}
            >
              {volume === 0 ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={volume}
              onChange={(e) => setVolume(Number(e.target.value))}
              aria-label="Music volume"
              className="flex-1 h-1 accent-rose-500 cursor-pointer"
            />
            {isPlaying && (
              <div className="flex items-end gap-0.5 h-3 shrink-0" aria-hidden="true">
                {[0.5, 0.9, 0.65, 1].map((h, i) => (
                  <motion.span
                    key={i}
                    animate={{ scaleY: [0.35, h, 0.4] }}
                    transition={{
                      repeat: Infinity,
                      duration: 0.7 + i * 0.12,
                      ease: "easeInOut",
                    }}
                    style={{ transformOrigin: "bottom" }}
                    className="w-0.5 h-3 bg-rose-500 rounded-full"
                  />
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setStudioOpen(true)}
            className="w-full text-[11px] text-slate-500 dark:text-slate-400 hover:text-rose-500 dark:hover:text-rose-400 text-left transition-colors cursor-pointer"
          >
            Switch mood or generate with Lyria →
          </button>
        </div>
      )}

      {StudioModal}
    </>
  );
};
