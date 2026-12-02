class SoundEngine {
  private ctx: AudioContext | null = null;
  public muted = false;

  private getCtx(): AudioContext | null {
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

  private tone(freq: number, duration: number, type: OscillatorType = 'triangle', gainVal = 0.12, delay = 0) {
    const ctx = this.getCtx();
    if (!ctx) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime + delay);

    gain.gain.setValueAtTime(gainVal, ctx.currentTime + delay);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + delay + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(ctx.currentTime + delay);
    osc.stop(ctx.currentTime + delay + duration);
  }

  playCardFlip() {
    this.tone(420, 0.06, 'triangle', 0.09);
    this.tone(620, 0.05, 'sine', 0.07, 0.03);
  }

  playSpellCast() {
    this.tone(523.25, 0.12, 'triangle', 0.1);
    this.tone(659.25, 0.14, 'triangle', 0.1, 0.06);
    this.tone(783.99, 0.18, 'sine', 0.08, 0.12);
  }

  playPieceMove() {
    this.tone(160, 0.08, 'square', 0.08);
    this.tone(110, 0.09, 'triangle', 0.1, 0.02);
  }

  playCapture() {
    this.tone(190, 0.1, 'sawtooth', 0.12);
    this.tone(95, 0.16, 'square', 0.12, 0.03);
  }

  playFreeze() {
    this.tone(1200, 0.1, 'sine', 0.09);
    this.tone(1600, 0.14, 'sine', 0.08, 0.05);
  }

  playShield() {
    this.tone(440, 0.08, 'square', 0.08);
    this.tone(880, 0.15, 'triangle', 0.09, 0.04);
  }

  playVictory() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      this.tone(f, 0.22, 'triangle', 0.11, i * 0.09);
    });
  }

  playDefeat() {
    [392.0, 349.23, 311.13, 261.63].forEach((f, i) => {
      this.tone(f, 0.25, 'sawtooth', 0.08, i * 0.12);
    });
  }
}

export const sound = new SoundEngine();
