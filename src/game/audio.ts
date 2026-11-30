// Procedural Web Audio API synthesizer for tropical underwater arcade feedback

const SONAR_ENABLED_STORAGE_KEY = 'recif_litteral_sonar_enabled_v1';

class ReefAudioEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private sonarEnabled = true;

  constructor() {
    this.sonarEnabled = this.loadSonarEnabled();
  }

  private loadSonarEnabled(): boolean {
    try {
      if (typeof window === 'undefined' || !window.localStorage) return true;
      const raw = window.localStorage.getItem(SONAR_ENABLED_STORAGE_KEY);
      if (raw === '0' || raw === 'false') return false;
      return true;
    } catch {
      return true;
    }
  }

  private saveSonarEnabled(enabled: boolean): void {
    try {
      if (typeof window === 'undefined' || !window.localStorage) return;
      window.localStorage.setItem(SONAR_ENABLED_STORAGE_KEY, enabled ? '1' : '0');
    } catch {
      // ignore storage restrictions
    }
  }

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      try {
        this.ctx = new AudioCtx();
      } catch {
        return null;
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    return this.muted;
  }

  public isSonarEnabled(): boolean {
    return this.sonarEnabled;
  }

  public setSonarEnabled(enabled: boolean): void {
    this.sonarEnabled = enabled;
    this.saveSonarEnabled(enabled);
  }

  public toggleSonar(): boolean {
    this.sonarEnabled = !this.sonarEnabled;
    this.saveSonarEnabled(this.sonarEnabled);
    if (this.sonarEnabled && !this.muted) {
      this.playAmbientSonarPing();
    }
    return this.sonarEnabled;
  }

  /** Resonant active submarine sonar ping fired when launching a sonar wave */
  public playSonarPing(): void {
    if (!this.sonarEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const pitchJitter = 0.96 + Math.random() * 0.08;
    const baseFreq = 1175 * pitchJitter;

    // Main underwater sonar ping tone
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.03, now + 0.04);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.985, now + 0.34);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.38);

    // Subtle underwater echo reflection
    const echo = ctx.createOscillator();
    const echoGain = ctx.createGain();
    const echoStart = now + 0.16;
    echo.type = 'sine';
    echo.frequency.setValueAtTime(baseFreq * 0.99, echoStart);

    echoGain.gain.setValueAtTime(0.001, echoStart);
    echoGain.gain.linearRampToValueAtTime(0.032, echoStart + 0.015);
    echoGain.gain.exponentialRampToValueAtTime(0.001, echoStart + 0.24);

    echo.connect(echoGain);
    echoGain.connect(ctx.destination);
    echo.start(echoStart);
    echo.stop(echoStart + 0.26);
  }

  /** Periodic atmospheric submarine radar ping with soft double underwater echo */
  public playAmbientSonarPing(): void {
    if (!this.sonarEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const baseFreq = 1318.5; // E6 classic naval sonar ping

    const echoes = [
      { delay: 0, peak: 0.055, decay: 0.52 },
      { delay: 0.3, peak: 0.022, decay: 0.34 },
      { delay: 0.62, peak: 0.009, decay: 0.24 },
    ];

    for (const e of echoes) {
      const t = now + e.delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(baseFreq, t);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.992, t + e.decay);

      gain.gain.setValueAtTime(0.0008, t);
      gain.gain.linearRampToValueAtTime(e.peak, t + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + e.decay);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + e.decay + 0.02);
    }
  }

  public playCorrect(combo: number): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const scaleBoost = Math.min(combo, 8) * 28;
    const notes = [523.25 + scaleBoost, 659.25 + scaleBoost, 783.99 + scaleBoost];

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t = now + idx * 0.055;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);

      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.12, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.24);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.25);
    });
  }

  public playWrong(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(210, now);
    osc.frequency.exponentialRampToValueAtTime(115, now + 0.24);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.09, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.27);
  }

  public playStageClear(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const fanfare = [523.25, 659.25, 783.99, 1046.5];
    fanfare.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t = now + idx * 0.075;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);

      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.14, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.36);
    });
  }

  public playHazardWarning(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.linearRampToValueAtTime(480, now + 0.14);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.05, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  public playBossIntro(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const tones = [146.83, 130.81, 110.0];
    tones.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t = now + idx * 0.16;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.92, t + 0.28);

      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.14, t + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.3);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.32);
    });
  }

  public playBossVictory(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const fanfare = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    fanfare.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t = now + idx * 0.085;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);

      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.16, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.42);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.44);
    });
  }
}

export const reefAudio = new ReefAudioEngine();
