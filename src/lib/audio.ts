"use client";

import { useSyncExternalStore } from "react";

/**
 * Moteur audio de VINO Game (Web Audio API, sans fichier externe).
 * Musique instrumentale douce générée en direct, effets sonores synthétisés.
 */

export type SfxName =
  | "start"
  | "countdown"
  | "go"
  | "question"
  | "tick"
  | "select"
  | "correct"
  | "wrong"
  | "timeout"
  | "reveal"
  | "victory"
  | "applause"
  | "gift";

export type AudioSettings = { volume: number; music: boolean; sfx: boolean };

const STORAGE_KEY = "vino:audio";
const DEFAULT_SETTINGS: AudioSettings = { volume: 0.6, music: true, sfx: true };

// Accords (fréquences en Hz) : Do, Sol, La mineur, Fa — progression douce.
const WORSHIP_CHORDS = [
  [261.63, 329.63, 392.0],
  [196.0, 293.66, 392.0],
  [220.0, 261.63, 329.63],
  [174.61, 261.63, 349.23],
];
// Accords lumineux pour la cérémonie.
const CELEBRATION_CHORDS = [
  [261.63, 329.63, 392.0],
  [392.0, 493.88, 587.33],
  [440.0, 523.25, 659.25],
  [349.23, 440.0, 523.25],
];

class VinoAudio {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private sfxBus: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private settings: AudioSettings = { ...DEFAULT_SETTINGS };
  private listeners = new Set<() => void>();
  private musicMode: "worship" | "celebration" | null = null;
  private musicTimer: ReturnType<typeof setInterval> | null = null;
  private nextTime = 0;
  private step = 0;

  constructor() {
    if (typeof window !== "undefined") {
      try {
        const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "null") as Partial<AudioSettings> | null;
        if (saved) this.settings = { ...DEFAULT_SETTINGS, ...saved };
      } catch {
        /* réglages par défaut */
      }
    }
  }

  getSettings(): AudioSettings {
    return this.settings;
  }

  subscribe(fn: () => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  update(partial: Partial<AudioSettings>): void {
    this.settings = { ...this.settings, ...partial };
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.settings));
    } catch {
      /* stockage indisponible */
    }
    this.applyGains();
    if (!this.settings.music) this.stopMusic();
    this.listeners.forEach((fn) => fn());
  }

  /** À appeler lors d'un geste utilisateur (exigence des navigateurs). */
  unlock(): void {
    this.ensure();
  }

  private ensure(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (!this.ctx) {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      const ctx = new AC();
      this.ctx = ctx;
      this.master = ctx.createGain();
      this.master.connect(ctx.destination);
      this.musicBus = ctx.createGain();
      this.musicBus.connect(this.master);
      this.sfxBus = ctx.createGain();
      this.sfxBus.connect(this.master);
      this.noise = this.makeNoise(ctx);
      this.applyGains();
    }
    if (this.ctx.state === "suspended") void this.ctx.resume();
    return this.ctx;
  }

  private applyGains(): void {
    if (!this.master || !this.musicBus || !this.sfxBus) return;
    this.master.gain.value = this.settings.volume;
    this.musicBus.gain.value = this.settings.music ? 0.32 : 0;
    this.sfxBus.gain.value = this.settings.sfx ? 0.85 : 0;
  }

  private makeNoise(ctx: AudioContext): AudioBuffer {
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    return buf;
  }

  /* ---------- Musique de fond ---------- */

  startMusic(mode: "worship" | "celebration"): void {
    if (!this.settings.music) return;
    if (this.musicMode === mode && this.musicTimer) return;
    const ctx = this.ensure();
    if (!ctx) return;
    this.stopMusic();
    this.musicMode = mode;
    this.step = 0;
    this.nextTime = ctx.currentTime + 0.15;
    this.scheduleMusic();
    this.musicTimer = setInterval(() => this.scheduleMusic(), 150);
  }

  stopMusic(): void {
    if (this.musicTimer) clearInterval(this.musicTimer);
    this.musicTimer = null;
    this.musicMode = null;
  }

  private scheduleMusic(): void {
    const ctx = this.ctx;
    const mode = this.musicMode;
    if (!ctx || !mode || !this.musicBus) return;
    const chords = mode === "worship" ? WORSHIP_CHORDS : CELEBRATION_CHORDS;
    const beat = 60 / (mode === "worship" ? 72 : 112);
    while (this.nextTime < ctx.currentTime + 0.6) {
      const beatIdx = this.step % 4;
      const bar = Math.floor(this.step / 4) % chords.length;
      const chord = chords[bar];
      const t = this.nextTime;
      if (beatIdx === 0) this.pad(chord, t, beat * 4, mode);
      if (beatIdx === 0 || beatIdx === 2) this.bass(chord[0] / 2, t, beat * 1.6);
      for (let k = 0; k < 2; k++) {
        const note = chord[(this.step * 2 + k) % chord.length] * 2;
        this.pluck(note, t + k * (beat / 2), mode);
      }
      this.nextTime += beat;
      this.step++;
    }
  }

  private pad(freqs: number[], t: number, dur: number, mode: "worship" | "celebration"): void {
    const ctx = this.ctx!;
    const bus = this.musicBus!;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = mode === "worship" ? 900 : 1500;
    filter.connect(bus);
    for (const f of freqs) {
      const o1 = ctx.createOscillator();
      const o2 = ctx.createOscillator();
      o1.type = "sawtooth";
      o2.type = "sawtooth";
      o1.frequency.value = f;
      o2.frequency.value = f;
      o2.detune.value = 7;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.035, t + 0.8);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o1.connect(g);
      o2.connect(g);
      g.connect(filter);
      o1.start(t);
      o2.start(t);
      o1.stop(t + dur + 0.1);
      o2.stop(t + dur + 0.1);
    }
  }

  private pluck(freq: number, t: number, mode: "worship" | "celebration"): void {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    o.type = "triangle";
    o.frequency.value = freq;
    const g = ctx.createGain();
    const peak = mode === "worship" ? 0.09 : 0.12;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.7);
    o.connect(g);
    g.connect(this.musicBus!);
    o.start(t);
    o.stop(t + 0.75);
  }

  private bass(freq: number, t: number, dur: number): void {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    o.type = "sine";
    o.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.16, t + 0.05);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(this.musicBus!);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  /* ---------- Effets sonores ---------- */

  private env(g: GainNode, t: number, dur: number, vol: number): void {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  }

  private tone(freq: number, t: number, dur: number, type: OscillatorType, vol: number): void {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.value = freq;
    const g = ctx.createGain();
    this.env(g, t, dur, vol);
    o.connect(g);
    g.connect(this.sfxBus!);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  private sweep(f0: number, f1: number, t: number, dur: number, type: OscillatorType, vol: number): void {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = ctx.createGain();
    this.env(g, t, dur, vol);
    o.connect(g);
    g.connect(this.sfxBus!);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  private burst(t: number, dur: number, vol: number, freq: number): void {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = this.noise!;
    const f = ctx.createBiquadFilter();
    f.type = "bandpass";
    f.frequency.value = freq;
    f.Q.value = 0.8;
    const g = ctx.createGain();
    this.env(g, t, dur, vol);
    src.connect(f);
    f.connect(g);
    g.connect(this.sfxBus!);
    src.start(t, Math.random());
    src.stop(t + dur + 0.05);
  }

  sfx(name: SfxName): void {
    if (!this.settings.sfx) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const t = ctx.currentTime + 0.01;
    switch (name) {
      case "tick":
        this.tone(1100, t, 0.06, "square", 0.04);
        break;
      case "countdown":
        this.tone(660, t, 0.22, "sine", 0.35);
        break;
      case "go":
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this.tone(f, t + i * 0.08, 0.6, "triangle", 0.25));
        this.burst(t, 1.1, 0.25, 900);
        break;
      case "start":
        this.sweep(180, 1400, t, 1.1, "sawtooth", 0.12);
        this.burst(t + 0.2, 1.0, 0.22, 1600);
        [392, 523.25, 659.25].forEach((f, i) => this.tone(f, t + 0.9 + i * 0.1, 0.8, "triangle", 0.2));
        break;
      case "question":
        this.tone(523.25, t, 0.14, "triangle", 0.22);
        this.tone(783.99, t + 0.1, 0.22, "triangle", 0.2);
        break;
      case "select":
        this.tone(740, t, 0.08, "sine", 0.22);
        this.tone(1110, t + 0.04, 0.1, "sine", 0.12);
        break;
      case "correct":
        [880, 1108.73, 1318.51].forEach((f, i) => this.tone(f, t + i * 0.09, 0.4, "triangle", 0.24));
        this.tone(2637, t + 0.28, 0.7, "sine", 0.08);
        break;
      case "wrong":
        this.sweep(230, 95, t, 0.5, "sawtooth", 0.16);
        break;
      case "timeout":
        [392, 330, 262].forEach((f, i) => this.tone(f, t + i * 0.2, 0.34, "sine", 0.2));
        break;
      case "reveal":
        [659.25, 783.99, 987.77].forEach((f, i) => this.tone(f, t + i * 0.12, 0.5, "triangle", 0.2));
        break;
      case "gift":
        [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => this.tone(f, t + i * 0.07, 0.35, "sine", 0.2));
        break;
      case "victory": {
        // Fanfare : notes martelées puis accord final.
        const seq = [523.25, 523.25, 523.25, 659.25, 523.25, 659.25, 783.99];
        seq.forEach((f, i) => this.tone(f, t + i * 0.16, 0.22, "square", 0.08));
        [523.25, 659.25, 783.99, 1046.5].forEach((f) => this.tone(f, t + 1.25, 1.8, "triangle", 0.18));
        this.burst(t + 1.25, 1.8, 0.12, 2400);
        break;
      }
      case "applause":
        for (let i = 0; i < 46; i++) {
          const dt = Math.random() * 2.6;
          this.burst(t + dt, 0.09 + Math.random() * 0.08, 0.12 + Math.random() * 0.08, 1800 + Math.random() * 2200);
        }
        break;
    }
  }
}

export const audio = new VinoAudio();

/** Hook React : réglages audio réactifs (volume, musique, effets). */
export function useAudioSettings(): AudioSettings {
  return useSyncExternalStore(
    (cb) => audio.subscribe(cb),
    () => audio.getSettings(),
    () => DEFAULT_SETTINGS,
  );
}
