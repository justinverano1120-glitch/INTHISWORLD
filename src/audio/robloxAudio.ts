import { BUILTIN_DOROBO_MP3_DATA_URI } from './doroboBuiltinMp3';
import { BUILTIN_MUNTIKAN_NA_MP3_DATA_URI } from './muntikanNaBuiltinMp3';

class RobloxAudioEngine {
  private ctx: AudioContext | null = null;
  private _muted = false;
  private doroboBuiltinEl: HTMLAudioElement | null = null;
  private doroboAudioEl: HTMLAudioElement | null = null;
  private doroboObjectUrl: string | null = null;
  private doroboFileName: string | null = null;
  private doroboPlaying = false;
  private doroboBeatTimer: number | null = null;
  private doroboBeatStep = 0;

  private hussVideoEl: HTMLVideoElement | null = null;
  private hussPlaying = false;
  private indeumAudioEl: HTMLAudioElement | null = null;
  private indeumPlaying = false;

  private wrongGuessBuiltinEl: HTMLAudioElement | null = null;
  private wrongGuessAudio: HTMLAudioElement | null = null;
  private wrongGuessObjectUrl: string | null = null;
  private wrongGuessFileName: string | null = null;

  private carEngineActive = false;
  private carEngineNodes: {
    osc1: OscillatorNode;
    osc2: OscillatorNode;
    filter: BiquadFilterNode;
    gain: GainNode;
  } | null = null;

  private ensureBuiltinDoroboAudio(): HTMLAudioElement | null {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') {
      return null;
    }
    if (!this.doroboBuiltinEl) {
      const el = new Audio(BUILTIN_DOROBO_MP3_DATA_URI);
      el.loop = true;
      el.volume = 0.74;
      el.preload = 'auto';
      el.muted = this._muted;
      this.doroboBuiltinEl = el;
    }
    return this.doroboBuiltinEl;
  }

  private ensureHussAudioEl(): HTMLVideoElement | null {
    if (typeof window === 'undefined' || typeof document === 'undefined') {
      return null;
    }
    if (!this.hussVideoEl) {
      const el = document.createElement('video');
      el.src = '/assets/aistudio/Screen_Recording_2026-11-23_195246_3cf8010c.mp4';
      el.playsInline = true;
      el.loop = false;
      el.volume = 0.85;
      el.preload = 'auto';
      el.muted = this._muted;
      this.hussVideoEl = el;
    }
    return this.hussVideoEl;
  }

  private ensureInDeUmAudioEl(): HTMLAudioElement | null {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') {
      return null;
    }
    if (!this.indeumAudioEl) {
      const el = new Audio('/assets/aistudio/indeum_voice_dd48c3da.mp3');
      el.loop = true;
      el.volume = 0.85;
      el.preload = 'auto';
      el.muted = this._muted;
      this.indeumAudioEl = el;
    }
    return this.indeumAudioEl;
  }

  private ensureBuiltinWrongGuessAudio(): HTMLAudioElement | null {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') {
      return null;
    }
    if (!this.wrongGuessBuiltinEl) {
      const el = new Audio(BUILTIN_MUNTIKAN_NA_MP3_DATA_URI);
      el.loop = false;
      el.volume = 0.92;
      el.preload = 'auto';
      el.muted = this._muted;
      this.wrongGuessBuiltinEl = el;
    }
    return this.wrongGuessBuiltinEl;
  }

  private getActiveWrongGuessEl(): HTMLAudioElement | null {
    return this.wrongGuessAudio ?? this.ensureBuiltinWrongGuessAudio();
  }

  private getActiveDoroboEl(): HTMLAudioElement | null {
    return this.doroboAudioEl ?? this.ensureBuiltinDoroboAudio();
  }

  get muted(): boolean {
    return this._muted;
  }

  set muted(val: boolean) {
    this._muted = val;
    const activeEl = this.getActiveDoroboEl();
    if (activeEl) {
      activeEl.muted = val;
      if (val) {
        activeEl.pause();
      } else if (this.doroboPlaying) {
        activeEl.play().catch(() => {});
      }
    }
    if (this.hussVideoEl) {
      this.hussVideoEl.muted = val;
      if (val) {
        this.hussVideoEl.pause();
      } else if (this.hussPlaying) {
        this.hussVideoEl.play().catch(() => {});
      }
    }
    if (this.indeumAudioEl) {
      this.indeumAudioEl.muted = val;
      if (val) {
        this.indeumAudioEl.pause();
      } else if (this.indeumPlaying) {
        this.indeumAudioEl.play().catch(() => {});
      }
    }
    [this.wrongGuessAudio, this.wrongGuessBuiltinEl].forEach((el) => {
      if (!el) return;
      el.muted = val;
      if (val) el.pause();
    });
    if (val) {
      this.stopDoroboSynthLoop();
      this.stopCarEngineOscillators();
    } else {
      if (this.doroboPlaying && !activeEl) {
        this.startDoroboSynthLoop();
      }
      if (this.carEngineActive) {
        this.startCarEngineOscillators();
      }
    }
  }

  private ensureContext(): AudioContext | null {
    if (this._muted) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setDoroboCustomAudio(file: File): string {
    if (typeof window === 'undefined') return file.name;
    this.clearDoroboCustomAudio();
    if (this.doroboBuiltinEl) {
      try {
        this.doroboBuiltinEl.pause();
        this.doroboBuiltinEl.currentTime = 0;
      } catch {
        // Ignore cleanup failure
      }
    }
    const url = URL.createObjectURL(file);
    const el = new Audio(url);
    el.loop = true;
    el.volume = 0.74;
    el.muted = this._muted;
    this.doroboObjectUrl = url;
    this.doroboAudioEl = el;
    this.doroboFileName = file.name;
    if (this.doroboPlaying) {
      this.stopDoroboSynthLoop();
      if (!this._muted) {
        el.play().catch(() => {});
      }
    }
    return file.name;
  }

  clearDoroboCustomAudio() {
    if (this.doroboAudioEl) {
      try {
        this.doroboAudioEl.pause();
        this.doroboAudioEl.src = '';
      } catch {
        // Ignore cleanup failure
      }
      this.doroboAudioEl = null;
    }
    if (this.doroboObjectUrl) {
      URL.revokeObjectURL(this.doroboObjectUrl);
      this.doroboObjectUrl = null;
    }
    this.doroboFileName = null;
    if (this.doroboPlaying && !this._muted) {
      const builtin = this.ensureBuiltinDoroboAudio();
      if (builtin) {
        this.stopDoroboSynthLoop();
        builtin.currentTime = 0;
        builtin.muted = this._muted;
        builtin.play().catch(() => {
          if (this.doroboPlaying && !this._muted) {
            this.startDoroboSynthLoop();
          }
        });
      }
    }
  }

  getDoroboAudioName(): string | null {
    return this.doroboFileName;
  }

  isDoroboPlaying(): boolean {
    return this.doroboPlaying;
  }

  setWrongGuessCustomAudio(file: File): string {
    if (typeof window === 'undefined') return file.name;
    if (this.wrongGuessAudio) {
      try {
        this.wrongGuessAudio.pause();
        this.wrongGuessAudio.src = '';
      } catch {
        // Ignore cleanup failure
      }
      this.wrongGuessAudio = null;
    }
    if (this.wrongGuessObjectUrl) {
      URL.revokeObjectURL(this.wrongGuessObjectUrl);
      this.wrongGuessObjectUrl = null;
    }
    const url = URL.createObjectURL(file);
    const el = new Audio(url);
    el.loop = false;
    el.volume = 0.92;
    el.preload = 'auto';
    el.muted = this._muted;
    this.wrongGuessObjectUrl = url;
    this.wrongGuessAudio = el;
    this.wrongGuessFileName = file.name;
    return file.name;
  }

  getWrongGuessAudioName(): string | null {
    return this.wrongGuessFileName;
  }

  private playWrongGuessFallback() {
    this.playDescendingWrongBuzzer();
    if (this._muted || typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance('Ahh, muntikan na! Muntikan na!');
      utter.rate = 1.08;
      utter.pitch = 1.1;
      window.speechSynthesis.speak(utter);
    } catch {
      // Ignore speechSynthesis errors
    }
  }

  playDescendingWrongBuzzer() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [340, 250, 175].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      const t = now + idx * 0.095;
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.72, t + 0.11);
      gain.gain.setValueAtTime(0.11, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.13);
    });
  }

  playWrongGuessSound() {
    if (this._muted) return;
    const el = this.getActiveWrongGuessEl();
    if (el) {
      try {
        el.currentTime = 0;
        el.muted = this._muted;
        el.play().catch(() => {
          this.playWrongGuessFallback();
        });
        return;
      } catch {
        // Fall through to buzzer + voice fallback
      }
    }
    this.playWrongGuessFallback();
  }

  private startDoroboSynthLoop() {
    if (this.doroboBeatTimer !== null || typeof window === 'undefined') return;
    this.doroboBeatStep = 0;
    const bassNotes = [146.83, 146.83, 196.0, 174.61, 146.83, 220.0, 196.0, 164.81];
    const leadNotes = [587.33, 0, 783.99, 698.46, 587.33, 880.0, 783.99, 659.25];
    const playStep = () => {
      if (!this.doroboPlaying || this._muted) return;
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const idx = this.doroboBeatStep % bassNotes.length;
      this.doroboBeatStep += 1;

      const bass = ctx.createOscillator();
      const bGain = ctx.createGain();
      bass.type = 'triangle';
      bass.frequency.setValueAtTime(bassNotes[idx], now);
      bGain.gain.setValueAtTime(0.085, now);
      bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      bass.connect(bGain);
      bGain.connect(ctx.destination);
      bass.start(now);
      bass.stop(now + 0.17);

      const leadFreq = leadNotes[idx];
      if (leadFreq > 0) {
        const lead = ctx.createOscillator();
        const lGain = ctx.createGain();
        lead.type = 'square';
        lead.frequency.setValueAtTime(leadFreq, now);
        lGain.gain.setValueAtTime(0.032, now);
        lGain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
        lead.connect(lGain);
        lGain.connect(ctx.destination);
        lead.start(now);
        lead.stop(now + 0.13);
      }
    };
    playStep();
    this.doroboBeatTimer = window.setInterval(playStep, 190);
  }

  private stopDoroboSynthLoop() {
    if (this.doroboBeatTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.doroboBeatTimer);
      this.doroboBeatTimer = null;
    }
  }

  startDoroboMusic() {
    this.doroboPlaying = true;
    const activeEl = this.getActiveDoroboEl();
    if (activeEl) {
      this.stopDoroboSynthLoop();
      activeEl.currentTime = 0;
      activeEl.muted = this._muted;
      if (!this._muted) {
        activeEl.play().catch((err) => {
          // Keep synth beat strictly as silent/decode fallback if browser audio fails to load
          if (
            this.doroboPlaying &&
            !this._muted &&
            err &&
            err.name !== 'AbortError' &&
            activeEl.error
          ) {
            this.startDoroboSynthLoop();
          }
        });
      }
    } else if (!this._muted) {
      this.startDoroboSynthLoop();
    }
  }

  stopDoroboMusic() {
    this.doroboPlaying = false;
    this.stopDoroboSynthLoop();
    [this.doroboAudioEl, this.doroboBuiltinEl].forEach((el) => {
      if (!el) return;
      try {
        el.pause();
        el.currentTime = 0;
      } catch {
        // Ignore if audio unavailable
      }
    });
  }

  startHussAudio() {
    this.stopDoroboMusic();
    this.stopInDeUmAudio();
    this.hussPlaying = true;
    const el = this.ensureHussAudioEl();
    if (el) {
      el.currentTime = 0;
      el.muted = this._muted;
      if (!this._muted) {
        el.play().catch(() => {
          this.speakHussIntroFallback();
        });
      }
    } else if (!this._muted) {
      this.speakHussIntroFallback();
    }
  }

  private speakHussIntroFallback() {
    if (this._muted || typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(
        'In this town, everybody goes partying except me!'
      );
      utter.rate = 1.04;
      utter.pitch = 1.02;
      window.speechSynthesis.speak(utter);
    } catch {
      // Ignore if speechSynthesis unavailable
    }
  }

  stopHussAudio() {
    this.hussPlaying = false;
    if (this.hussVideoEl) {
      try {
        this.hussVideoEl.pause();
        this.hussVideoEl.currentTime = 0;
      } catch {
        // Ignore if unavailable
      }
    }
  }

  startInDeUmAudio() {
    this.stopDoroboMusic();
    this.stopHussAudio();
    this.indeumPlaying = true;
    const el = this.ensureInDeUmAudioEl();
    if (el) {
      el.currentTime = 0;
      el.muted = this._muted;
      if (!this._muted) {
        el.play().catch(() => {});
      }
    }
  }

  stopInDeUmAudio() {
    this.indeumPlaying = false;
    if (this.indeumAudioEl) {
      try {
        this.indeumAudioEl.pause();
        this.indeumAudioEl.currentTime = 0;
      } catch {
        // Ignore if unavailable
      }
    }
  }

  stopAllEmoteAudio() {
    this.stopDoroboMusic();
    this.stopHussAudio();
    this.stopInDeUmAudio();
  }

  playBasketballBounce() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(168, now);
    osc.frequency.exponentialRampToValueAtTime(56, now + 0.085);
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  playHussExplosion() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const sub = ctx.createOscillator();
    const sGain = ctx.createGain();
    sub.type = 'sawtooth';
    sub.frequency.setValueAtTime(150, now);
    sub.frequency.exponentialRampToValueAtTime(34, now + 0.42);
    sGain.gain.setValueAtTime(0.24, now);
    sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
    sub.connect(sGain);
    sGain.connect(ctx.destination);
    sub.start(now);
    sub.stop(now + 0.46);

    const zap = ctx.createOscillator();
    const zGain = ctx.createGain();
    zap.type = 'square';
    zap.frequency.setValueAtTime(880, now);
    zap.frequency.exponentialRampToValueAtTime(220, now + 0.24);
    zGain.gain.setValueAtTime(0.08, now);
    zGain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    zap.connect(zGain);
    zGain.connect(ctx.destination);
    zap.start(now);
    zap.stop(now + 0.26);
  }

  playPartyHorn() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [440, 554.37, 659.25, 880].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      const t = now + i * 0.06;
      osc.frequency.setValueAtTime(freq * 0.94, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.04, t + 0.14);
      gain.gain.setValueAtTime(0.09, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.36);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.38);
    });
  }

  playClick(pitchMul = 1) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520 * pitchMul, now);
    osc.frequency.exponentialRampToValueAtTime(240 * pitchMul, now + 0.06);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.07);
  }

  playJump() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(210, now);
    osc.frequency.exponentialRampToValueAtTime(490, now + 0.14);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  playPop() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(740, now + 0.08);
    gain.gain.setValueAtTime(0.1, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  playTeleport() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [440, 554.37, 659.25];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + idx * 0.05;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.09, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.17);
    });
  }

  playError() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.linearRampToValueAtTime(135, now + 0.16);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.19);
  }

  /**
   * Comedic classic Roblox "Oof!" / boing SFX when bumping a pedestrian NPC
   */
  playOof() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(245, now);
    osc.frequency.exponentialRampToValueAtTime(125, now + 0.18);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.21);

    const boing = ctx.createOscillator();
    const boingGain = ctx.createGain();
    boing.type = 'sine';
    boing.frequency.setValueAtTime(340, now + 0.04);
    boing.frequency.exponentialRampToValueAtTime(620, now + 0.22);
    boingGain.gain.setValueAtTime(0.09, now + 0.04);
    boingGain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);

    osc.connect(gain);
    gain.connect(ctx.destination);
    boing.connect(boingGain);
    boingGain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.22);
    boing.start(now + 0.04);
    boing.stop(now + 0.25);
  }

  playHoodPop() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(280, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.07);
    gain.gain.setValueAtTime(0.07, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  private startCarEngineOscillators() {
    if (this._muted || this.carEngineNodes) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc1.type = 'sawtooth';
    osc1.frequency.setValueAtTime(52, now);
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(26, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(170, now);
    filter.Q.setValueAtTime(1.5, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.036, now + 0.12);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc1.start(now);
    osc2.start(now);
    this.carEngineNodes = { osc1, osc2, filter, gain };
  }

  private stopCarEngineOscillators() {
    const nodes = this.carEngineNodes;
    this.carEngineNodes = null;
    if (!nodes) return;
    const ctx = this.ctx;
    if (!ctx) {
      try {
        nodes.osc1.stop();
        nodes.osc2.stop();
        nodes.osc1.disconnect();
        nodes.osc2.disconnect();
        nodes.filter.disconnect();
        nodes.gain.disconnect();
      } catch {
        // Ignore cleanup errors
      }
      return;
    }
    const now = ctx.currentTime;
    try {
      nodes.gain.gain.cancelScheduledValues(now);
      nodes.gain.gain.setValueAtTime(Math.max(0.0001, nodes.gain.gain.value), now);
      nodes.gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);
      nodes.osc1.stop(now + 0.08);
      nodes.osc2.stop(now + 0.08);
      window.setTimeout(() => {
        try {
          nodes.osc1.disconnect();
          nodes.osc2.disconnect();
          nodes.filter.disconnect();
          nodes.gain.disconnect();
        } catch {
          // Ignore disconnect errors
        }
      }, 120);
    } catch {
      // Ignore cleanup errors
    }
  }

  playCarIgnition() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(115, now);
    osc.frequency.exponentialRampToValueAtTime(56, now + 0.22);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(420, now);
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  startCarEngine() {
    this.carEngineActive = true;
    this.playCarIgnition();
    this.startCarEngineOscillators();
  }

  updateCarEngine(speed: number, throttle: number, isPaused = false) {
    if (!this.carEngineActive) return;
    if (this._muted || isPaused) {
      if (this.carEngineNodes && this.ctx) {
        this.carEngineNodes.gain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.05);
      }
      return;
    }
    if (!this.carEngineNodes) {
      this.startCarEngineOscillators();
    }
    if (!this.carEngineNodes || !this.ctx) return;

    const now = this.ctx.currentTime;
    const absSpeed = Math.abs(speed);
    const normSpeed = Math.min(1.6, absSpeed / 26);
    const load = Math.abs(throttle);
    const gearMod = absSpeed > 2 ? ((normSpeed * 2.6) % 1) * 14 : 0;
    const baseFreq = 50 + normSpeed * 74 + gearMod + load * 13;
    const cutoff = 165 + normSpeed * 380 + load * 95;
    const vol = 0.032 + Math.min(0.056, normSpeed * 0.032 + load * 0.014);

    this.carEngineNodes.osc1.frequency.setTargetAtTime(baseFreq, now, 0.05);
    this.carEngineNodes.osc2.frequency.setTargetAtTime(baseFreq * 0.5, now, 0.05);
    this.carEngineNodes.filter.frequency.setTargetAtTime(cutoff, now, 0.06);
    this.carEngineNodes.gain.gain.setTargetAtTime(vol, now, 0.06);
  }

  stopCarEngine() {
    this.carEngineActive = false;
    this.stopCarEngineOscillators();
  }

  playCarHorn() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [392, 493.88].forEach((freq) => {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1180, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.085, now + 0.015);
      gain.gain.setValueAtTime(0.085, now + 0.14);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.21);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.22);
    });
  }

  playMatchstickSound(type: 'pickup' | 'place' | 'wrong' | 'win') {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (type === 'pickup' || type === 'place') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(type === 'pickup' ? 360 : 280, now);
      osc.frequency.exponentialRampToValueAtTime(type === 'pickup' ? 540 : 180, now + 0.08);
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.095);
    } else if (type === 'wrong') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(190, now);
      osc.frequency.linearRampToValueAtTime(140, now + 0.24);
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.26);
    } else {
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        const t = now + idx * 0.08;
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.16, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.36);
      });
    }
  }

  playSniperShot() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Punchy low crack
    const osc = ctx.createOscillator();
    const oscGain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.16);
    oscGain.gain.setValueAtTime(0.22, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(oscGain);
    oscGain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.19);

    // Filtered noise snap
    const bufLen = Math.floor(ctx.sampleRate * 0.14);
    const buf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufLen; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufLen * 0.25));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1400, now);
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.18, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(ctx.destination);
    noise.start(now);
  }

  playHitMarker() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [980, 1380].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + idx * 0.035;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.11, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.065);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.07);
    });
  }

  playFuseTick() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(920, now);
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.045);
  }

  playExplosion(intensity = 1) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const vol = Math.min(0.28, 0.2 * intensity);

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(110, now);
    osc.frequency.exponentialRampToValueAtTime(28, now + 0.55);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.62);

    const bufLen = Math.floor(ctx.sampleRate * 0.5);
    const buf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufLen; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufLen * 0.35));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(640, now);
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(vol * 0.9, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(ctx.destination);
    noise.start(now);
  }

  playTahoBell() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [784, 1046.5, 1318.5].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t = now + idx * 0.07;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.11, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.26);
    });
  }

  playStoryChime() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [261.63, 329.63, 392.0, 523.25].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t = now + idx * 0.11;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.06, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.58);
    });
  }

  /**
   * Fast retro Animal Crossing / Undertale "bah-bah-bah" character voice blip
   */
  playBahVoiceBlip(basePitch = 300, charSeed = 0) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();

    const offset = ((charSeed % 7) - 3) * 18;
    const freq = Math.max(180, Math.min(540, basePitch + offset));

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.16, now + 0.025);

    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(freq * 1.5, now);

    gain.gain.setValueAtTime(0.065, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.042);

    osc.connect(gain);
    osc2.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc2.start(now);
    osc.stop(now + 0.045);
    osc2.stop(now + 0.045);
  }

  playWallUnlock() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + idx * 0.055;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.11, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.25);
    });
  }

  playVictoryFanfare() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [
      { f: 523.25, t: 0, d: 0.16 },
      { f: 659.25, t: 0.13, d: 0.16 },
      { f: 783.99, t: 0.26, d: 0.16 },
      { f: 1046.5, t: 0.4, d: 0.55 },
      { f: 783.99, t: 0.56, d: 0.22 },
      { f: 1046.5, t: 0.72, d: 0.75 },
    ];
    notes.forEach((n) => {
      const osc = ctx.createOscillator();
      const sub = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      sub.type = 'sine';
      osc.frequency.setValueAtTime(n.f, now + n.t);
      sub.frequency.setValueAtTime(n.f * 0.5, now + n.t);
      gain.gain.setValueAtTime(0.13, now + n.t);
      gain.gain.exponentialRampToValueAtTime(0.001, now + n.t + n.d);
      osc.connect(gain);
      sub.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + n.t);
      sub.start(now + n.t);
      osc.stop(now + n.t + n.d + 0.02);
      sub.stop(now + n.t + n.d + 0.02);
    });
  }

  /**
   * Plays AI SpeechSynthesis TTS ONLY for the "In this world..." title lines.
   * Never plays TTS for cutscenes, Tagalog narration hooks, or anywhere else.
   */
  playInThisWorldTitleVoice(
    line: string = 'In this world, the Philippines had proper flood control.',
    onEnd?: () => void
  ) {
    this.playStoryChime();

    if (this._muted || typeof window === 'undefined' || !('speechSynthesis' in window)) {
      onEnd?.();
      return;
    }

    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(line);
      const voices = window.speechSynthesis.getVoices();
      const preferred =
        voices.find((v) => /google/i.test(v.name) && /en/i.test(v.lang)) ||
        voices.find((v) => /en/i.test(v.lang));
      if (preferred) {
        utter.voice = preferred;
        utter.lang = preferred.lang;
      } else {
        utter.lang = 'en-US';
      }
      utter.rate = 0.96;
      utter.pitch = 1.0;
      utter.onend = () => onEnd?.();
      utter.onerror = () => onEnd?.();
      window.speechSynthesis.speak(utter);
    } catch {
      onEnd?.();
    }
  }

  stopIntroVoiceover() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore if unavailable
      }
    }
  }

  /**
   * AI SpeechSynthesis narration triggered when walking into Aralin 7 Buildings 1-4.
   * Stops cleanly when skipping cutscene, exiting building, or opening PowerPoint.
   */
  playBuildingEntryVoiceover(title: string, summary: string) {
    if (this._muted || typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const text = `${title}. ${summary}`.trim();
      const utter = new SpeechSynthesisUtterance(text);
      const voices = window.speechSynthesis.getVoices();
      const preferred =
        voices.find((v) => /fil|tl/i.test(v.lang)) ||
        voices.find((v) => /google/i.test(v.name) && /en/i.test(v.lang)) ||
        voices.find((v) => /en/i.test(v.lang));
      if (preferred) {
        utter.voice = preferred;
        utter.lang = preferred.lang;
      } else {
        utter.lang = 'fil-PH';
      }
      utter.rate = 0.96;
      utter.pitch = 1.02;
      window.speechSynthesis.speak(utter);
    } catch {
      // Safe fallback if speechSynthesis throws in headless browsers
    }
  }
}

export const robloxAudio = new RobloxAudioEngine();

