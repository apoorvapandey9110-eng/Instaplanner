export type AmbientPresetId = "midnight-focus" | "warm-lofi" | "creator-pulse";

export interface AmbientPreset {
  id: AmbientPresetId;
  label: string;
  description: string;
  frequencies: number[];
  cutoffHz: number;
  pulseIntervalMs: number;
}

export const AMBIENT_PRESETS: AmbientPreset[] = [
  {
    id: "midnight-focus",
    label: "Midnight Focus",
    description: "Deep warm ambient synth pad in D minor",
    frequencies: [146.83, 220.0, 261.63, 329.63], // D3, A3, C4, E4
    cutoffHz: 520,
    pulseIntervalMs: 3600,
  },
  {
    id: "warm-lofi",
    label: "Warm Lo-Fi",
    description: "Mellow late-night major 7th chord drone",
    frequencies: [130.81, 196.0, 246.94, 329.63], // C3, G3, B3, E4
    cutoffHz: 620,
    pulseIntervalMs: 2800,
  },
  {
    id: "creator-pulse",
    label: "Creator Pulse",
    description: "Atmospheric cinema shimmer for creative sprints",
    frequencies: [174.61, 261.63, 329.63, 392.0], // F3, C4, E4, G4
    cutoffHz: 780,
    pulseIntervalMs: 2200,
  },
];

class AmbientSynthEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private filter: BiquadFilterNode | null = null;
  private oscillators: OscillatorNode[] = [];
  private chimeTimer: number | null = null;
  private isPlaying = false;
  private volume = 0.25;
  private preset: AmbientPreset = AMBIENT_PRESETS[0];

  public start(presetId?: AmbientPresetId, volume?: number): void {
    if (presetId) {
      const found = AMBIENT_PRESETS.find((p) => p.id === presetId);
      if (found) this.preset = found;
    }
    if (typeof volume === "number") {
      this.volume = Math.max(0, Math.min(1, volume));
    }

    this.stopImmediate();

    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    this.ctx = ctx;

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = this.preset.cutoffHz;
    filter.Q.value = 0.9;
    this.filter = filter;

    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, ctx.currentTime);
    master.gain.linearRampToValueAtTime(this.volume * 0.28, ctx.currentTime + 1.1);
    this.masterGain = master;

    filter.connect(master);
    master.connect(ctx.destination);

    // Warm layered pad oscillators with slight detuning
    this.preset.frequencies.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx % 2 === 0 ? "sine" : "triangle";
      osc.frequency.value = freq;
      osc.detune.value = idx % 2 === 0 ? -5 : 6;

      const oscGain = ctx.createGain();
      oscGain.gain.value = idx === 0 ? 0.35 : 0.18;

      osc.connect(oscGain);
      oscGain.connect(filter);
      osc.start();
      this.oscillators.push(osc);
    });

    // Subtle slow breathing chime note every few seconds
    let step = 0;
    this.chimeTimer = window.setInterval(() => {
      if (!this.ctx || !this.filter || !this.isPlaying) return;
      const now = this.ctx.currentTime;
      const baseFreq = this.preset.frequencies[step % this.preset.frequencies.length] * 2;
      step += 1;

      const chime = this.ctx.createOscillator();
      const chimeGain = this.ctx.createGain();
      chime.type = "sine";
      chime.frequency.setValueAtTime(baseFreq, now);

      chimeGain.gain.setValueAtTime(0.0001, now);
      chimeGain.gain.linearRampToValueAtTime(0.08, now + 0.35);
      chimeGain.gain.exponentialRampToValueAtTime(0.0001, now + 2.4);

      chime.connect(chimeGain);
      chimeGain.connect(this.filter);
      chime.start(now);
      chime.stop(now + 2.5);
    }, this.preset.pulseIntervalMs);

    this.isPlaying = true;
  }

  public stop(): void {
    if (!this.ctx || !this.masterGain) {
      this.stopImmediate();
      return;
    }
    const ctx = this.ctx;
    const gain = this.masterGain;
    try {
      gain.gain.cancelScheduledValues(ctx.currentTime);
      gain.gain.setValueAtTime(gain.gain.value, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + 0.35);
    } catch {
      // ignore
    }
    window.setTimeout(() => {
      this.stopImmediate();
    }, 380);
  }

  private stopImmediate(): void {
    this.isPlaying = false;
    if (this.chimeTimer !== null) {
      window.clearInterval(this.chimeTimer);
      this.chimeTimer = null;
    }
    this.oscillators.forEach((osc) => {
      try {
        osc.stop();
        osc.disconnect();
      } catch {
        // ignore
      }
    });
    this.oscillators = [];
    if (this.ctx) {
      try {
        this.ctx.close();
      } catch {
        // ignore
      }
      this.ctx = null;
    }
    this.masterGain = null;
    this.filter = null;
  }

  public setVolume(vol: number): void {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.ctx && this.masterGain && this.isPlaying) {
      this.masterGain.gain.setTargetAtTime(this.volume * 0.28, this.ctx.currentTime, 0.08);
    }
  }

  public setPreset(presetId: AmbientPresetId): void {
    const found = AMBIENT_PRESETS.find((p) => p.id === presetId);
    if (!found) return;
    this.preset = found;
    if (this.isPlaying) {
      this.start(presetId, this.volume);
    }
  }
}

export const ambientSynth = new AmbientSynthEngine();
