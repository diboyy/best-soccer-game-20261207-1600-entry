// Riverside Derby — audio.js
// All sound is synthesised with WebAudio: no audio files, no network.
// Kick thump, pass tick, full-time whistle and a crowd cheer made of noise.
// One clear job: sound.

export class SoundFX {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.cheerGain = null;
  }

  // Browsers only let audio start after a user gesture; call from the first
  // key press or click so the first kick already has sound.
  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  _tone(freq, dur, type, vol, slideTo) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  _noise(dur, vol, filterFreq) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    filter.Q.value = 0.7;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter).connect(gain).connect(this.ctx.destination);
    src.start(t0);
  }

  kick() {
    this._tone(150, 0.12, 'sine', 0.5, 55);
    this._noise(0.06, 0.25, 900);
  }

  pass() {
    this._tone(320, 0.07, 'triangle', 0.22, 210);
  }

  bounce() {
    this._tone(95, 0.08, 'sine', 0.22, 60);
  }

  whistle(long) {
    // A pea whistle: two quick blasts, or one long blast for full time.
    this._tone(2350, long ? 0.9 : 0.28, 'square', 0.12);
    if (!long) setTimeout(() => this._tone(2350, 0.28, 'square', 0.12), 320);
  }

  cheer() {
    // The riverside crowd: a swell of filtered noise, twice over.
    this._noise(1.4, 0.5, 1100);
    setTimeout(() => this._noise(1.1, 0.35, 1400), 350);
  }
}
