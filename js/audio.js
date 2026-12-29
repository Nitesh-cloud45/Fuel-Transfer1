/**
 * Synthesized Web Audio API manager for Fuel Transfer.
 * Requires no external audio assets, so it never triggers 404 or decoding errors.
 */
export class AudioManager {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.sfxEnabled = true;
    this.musicEnabled = true;
    this.volume = 0.5;

    this._musicOsc1 = null;
    this._musicOsc2 = null;
    this._musicGain = null;
    this._thrustOsc = null;
    this._thrustGain = null;
    this._transferTimer = 0;
  }

  /**
   * Unlocks/initializes AudioContext on the first user gesture.
   */
  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;

      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.volume;
      this.masterGain.connect(this.ctx.destination);

      this._initAmbientMusic();
      this._initThrustLoop();
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    this._updateMusicGain();
  }

  setVolume(v) {
    this.volume = Math.max(0, Math.min(1, v));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.05);
    }
  }

  setSfxEnabled(enabled) {
    this.sfxEnabled = Boolean(enabled);
    if (!this.sfxEnabled) {
      this.setThrustActive(false);
    }
  }

  setMusicEnabled(enabled) {
    this.musicEnabled = Boolean(enabled);
    this._updateMusicGain();
  }

  _initAmbientMusic() {
    if (!this.ctx || !this.masterGain) return;
    this._musicGain = this.ctx.createGain();
    this._musicGain.gain.value = 0;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 260;

    this._musicOsc1 = this.ctx.createOscillator();
    this._musicOsc1.type = 'sine';
    this._musicOsc1.frequency.value = 55; // Deep A1 drone

    this._musicOsc2 = this.ctx.createOscillator();
    this._musicOsc2.type = 'triangle';
    this._musicOsc2.frequency.value = 82.41; // Soft E2 fifth

    this._musicOsc1.connect(filter);
    this._musicOsc2.connect(filter);
    filter.connect(this._musicGain);
    this._musicGain.connect(this.masterGain);

    this._musicOsc1.start();
    this._musicOsc2.start();
  }

  _updateMusicGain() {
    if (!this._musicGain || !this.ctx) return;
    const target = this.musicEnabled ? 0.14 : 0;
    this._musicGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.25);
  }

  _initThrustLoop() {
    if (!this.ctx || !this.masterGain) return;
    this._thrustGain = this.ctx.createGain();
    this._thrustGain.gain.value = 0;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 180;

    this._thrustOsc = this.ctx.createOscillator();
    this._thrustOsc.type = 'sawtooth';
    this._thrustOsc.frequency.value = 48;

    this._thrustOsc.connect(filter);
    filter.connect(this._thrustGain);
    this._thrustGain.connect(this.masterGain);
    this._thrustOsc.start();
  }

  setThrustActive(active) {
    if (!this._thrustGain || !this.ctx) return;
    const target = active && this.sfxEnabled ? 0.16 : 0;
    this._thrustGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.06);
  }

  playCollision() {
    if (!this.sfxEnabled || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + 0.18);

    gain.gain.setValueAtTime(0.35, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.23);
  }

  playDockChime() {
    if (!this.sfxEnabled || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(523.25, now);
    osc.frequency.setValueAtTime(659.25, now + 0.08);

    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.3);
  }

  tickTransferSound(dt) {
    if (!this.sfxEnabled || !this.ctx || !this.masterGain) return;
    this._transferTimer -= dt;
    if (this._transferTimer > 0) return;
    this._transferTimer = 0.22;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.08);

    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  playVictory() {
    if (!this.sfxEnabled || !this.ctx || !this.masterGain) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    const now = this.ctx.currentTime;
    notes.forEach((freq, i) => {
      const t = now + i * 0.1;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.2, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.34);
    });
  }

  playFailure() {
    if (!this.sfxEnabled || !this.ctx || !this.masterGain) return;
    const notes = [261.63, 220, 174.61];
    const now = this.ctx.currentTime;
    notes.forEach((freq, i) => {
      const t = now + i * 0.14;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.16, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.3);
    });
  }

  destroy() {
    try {
      this._musicOsc1?.stop();
      this._musicOsc2?.stop();
      this._thrustOsc?.stop();
      this.ctx?.close();
    } catch {
      // Ignore cleanup errors
    }
    this.ctx = null;
  }
}
