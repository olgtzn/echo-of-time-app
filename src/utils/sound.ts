class SoundEngine {
  private ctx: AudioContext | null = null;
  public muted = false;

  private ensureCtx(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AC = window.AudioContext || (window as any).webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public vibrate(pattern: number | number[]) {
    if (this.muted || typeof navigator === 'undefined') return;
    try {
      navigator.vibrate?.(pattern);
    } catch {
      // Ignore on unsupported devices
    }
  }

  private tone(freq: number, duration: number, type: OscillatorType = 'sine', gainVal = 0.08, delay = 0) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  playSelect() {
    this.vibrate(12);
    this.tone(520, 0.09, 'triangle', 0.05);
    this.tone(680, 0.11, 'sine', 0.04, 0.04);
  }

  playCorrect(combo = 1) {
    if (combo >= 3) {
      this.vibrate([20, 30, 35]);
      this.tone(587.33, 0.12, 'triangle', 0.09, 0);
      this.tone(783.99, 0.12, 'triangle', 0.09, 0.08);
      this.tone(987.77, 0.14, 'sine', 0.1, 0.16);
      this.tone(1174.66, 0.24, 'sine', 0.11, 0.24);
    } else {
      this.vibrate(24);
      this.tone(523.25, 0.14, 'triangle', 0.09, 0);
      this.tone(659.25, 0.14, 'triangle', 0.09, 0.09);
      this.tone(783.99, 0.24, 'sine', 0.11, 0.18);
    }
  }

  playWrong() {
    this.vibrate([45, 40, 55]);
    this.tone(240, 0.18, 'sawtooth', 0.06, 0);
    this.tone(180, 0.26, 'sawtooth', 0.06, 0.11);
  }

  playPin() {
    this.vibrate(18);
    this.tone(880, 0.08, 'sine', 0.07, 0);
    this.tone(440, 0.12, 'triangle', 0.06, 0.05);
  }

  playFanfare() {
    this.vibrate([25, 35, 25, 35, 55]);
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => this.tone(n, 0.22, 'triangle', 0.1, i * 0.09));
  }
}

export const sfx = new SoundEngine();
