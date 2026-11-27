import { WorldId } from '../types/game';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private bgmTimer: number | null = null;
  private bgmStep = 0;
  private currentWorld: WorldId | 'menu' = 'menu';

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setMuted(m: boolean) {
    this.muted = m;
    if (m) {
      this.stopMusic();
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.14,
    slideTo?: number,
    delay = 0
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playJump(superJump = false) {
    this.playTone(superJump ? 340 : 280, 0.18, 'triangle', 0.16, superJump ? 760 : 580);
  }

  public playBounce() {
    this.playTone(220, 0.24, 'sine', 0.18, 690);
    this.playTone(440, 0.16, 'triangle', 0.1, 880, 0.05);
  }

  public playCoin() {
    this.playTone(987.77, 0.08, 'sine', 0.13);
    this.playTone(1318.51, 0.18, 'sine', 0.13, undefined, 0.065);
  }

  public playStar() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      this.playTone(n, 0.22, 'triangle', 0.15, undefined, i * 0.07);
    });
  }

  public playMysteryBox() {
    this.playTone(440, 0.09, 'square', 0.08);
    this.playTone(660, 0.12, 'triangle', 0.12, undefined, 0.06);
    this.playTone(880, 0.16, 'sine', 0.12, undefined, 0.12);
  }

  public playPowerUp() {
    const notes = [440, 554.37, 659.25, 880, 1108.73];
    notes.forEach((n, i) => {
      this.playTone(n, 0.18, 'triangle', 0.14, undefined, i * 0.055);
    });
  }

  public playStomp() {
    this.playTone(320, 0.12, 'square', 0.1, 140);
    this.playTone(540, 0.14, 'triangle', 0.12, 720, 0.05);
  }

  public playBossHit() {
    this.playTone(190, 0.22, 'sawtooth', 0.14, 90);
    this.playTone(620, 0.18, 'triangle', 0.13, 880, 0.06);
  }

  public playDamage() {
    this.playTone(260, 0.24, 'sawtooth', 0.14, 95);
    this.playTone(180, 0.22, 'square', 0.09, 75, 0.08);
  }

  public playCheckpoint() {
    this.playTone(587.33, 0.14, 'triangle', 0.14);
    this.playTone(739.99, 0.14, 'triangle', 0.14, undefined, 0.09);
    this.playTone(880, 0.28, 'sine', 0.15, undefined, 0.18);
  }

  public playChest() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((n, i) => {
      this.playTone(n, 0.2, 'sine', 0.13, undefined, i * 0.06);
    });
  }

  public playVictory() {
    const melody = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
    const times = [0, 0.12, 0.24, 0.36, 0.54, 0.68];
    melody.forEach((n, i) => {
      this.playTone(n, i === melody.length - 1 ? 0.5 : 0.18, 'triangle', 0.16, undefined, times[i]);
    });
  }

  public playClick() {
    this.playTone(660, 0.06, 'sine', 0.09, 780);
  }

  public startMusic(theme: WorldId | 'menu') {
    this.currentWorld = theme;
    if (this.muted) return;
    if (this.bgmTimer !== null) {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }

    const scales: Record<WorldId | 'menu', number[]> = {
      menu: [523.25, 659.25, 783.99, 659.25, 587.33, 698.46, 880, 783.99],
      flowers: [523.25, 587.33, 659.25, 783.99, 880, 783.99, 659.25, 587.33],
      volcano: [329.63, 392.0, 440.0, 493.88, 440.0, 392.0, 349.23, 329.63],
      ice: [659.25, 783.99, 987.77, 880.0, 783.99, 659.25, 587.33, 783.99],
      enchanted: [440.0, 523.25, 659.25, 783.99, 739.99, 659.25, 523.25, 493.88],
      castle: [392.0, 493.88, 587.33, 783.99, 659.25, 587.33, 493.88, 440.0],
    };

    const pattern = scales[this.currentWorld];
    const intervalMs = this.currentWorld === 'volcano' || this.currentWorld === 'castle' ? 320 : 360;

    this.bgmTimer = window.setInterval(() => {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
      const note = pattern[this.bgmStep % pattern.length];
      this.playTone(note * 0.5, 0.28, 'sine', 0.032);
      if (this.bgmStep % 2 === 0) {
        this.playTone(note * 0.25, 0.34, 'triangle', 0.025);
      }
      this.bgmStep++;
    }, intervalMs);
  }

  public stopMusic() {
    if (this.bgmTimer !== null) {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }
}

export const soundEngine = new SoundEngine();
