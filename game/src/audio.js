// Willow Creek Farm — all sound is synthesized with WebAudio: no audio files,
// no network, just oscillators and filtered noise. Muted until the player
// first interacts, as browsers require, and toggleable with M.
const NOTES = { C4: 261.63, D4: 293.66, E4: 329.63, G4: 392.0, A4: 440.0, C5: 523.25, E5: 659.25, G5: 783.99 };

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.musicTimer = null;
    this.musicStep = 0;
  }

  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
  }

  setMuted(muted) {
    this.muted = muted;
    if (muted) this.stopMusic();
    else this.startMusic();
  }

  tone(freq, dur, type, vol, when = 0, slideTo = null) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  noise(dur, vol, lowpass = 1200, when = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + when;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = this.ctx.createGain();
    gain.gain.value = vol;
    src.connect(filter).connect(gain).connect(this.ctx.destination);
    src.start(t0);
  }

  dig() { this.noise(0.12, 0.25, 500); this.tone(140, 0.1, 'triangle', 0.12, 0, 70); }
  plant() { this.tone(520, 0.09, 'sine', 0.14); this.tone(780, 0.12, 'sine', 0.1, 0.07); }
  water() { this.noise(0.35, 0.16, 2400); }
  harvest() {
    this.tone(NOTES.E5, 0.12, 'triangle', 0.16);
    this.tone(NOTES.G5, 0.14, 'triangle', 0.16, 0.09);
    this.tone(NOTES.C5, 0.2, 'triangle', 0.14, 0.18);
  }
  coin() { this.tone(988, 0.1, 'square', 0.07); this.tone(1319, 0.22, 'square', 0.07, 0.08); }
  error() { this.tone(160, 0.16, 'sawtooth', 0.1, 0, 110); }
  cluck() { this.tone(320, 0.07, 'square', 0.09, 0, 210); this.tone(280, 0.08, 'square', 0.08, 0.09, 190); }
  sleep() {
    [NOTES.C4, NOTES.E4, NOTES.G4, NOTES.C5].forEach((f, i) => this.tone(f, 0.5, 'sine', 0.1, i * 0.14));
  }
  rooster() {
    this.tone(660, 0.12, 'sawtooth', 0.08, 0, 880);
    this.tone(880, 0.18, 'sawtooth', 0.08, 0.12, 660);
  }

  // A slow pentatonic walk over a soft drone: the farm's background music.
  startMusic() {
    if (!this.ctx || this.muted || this.musicTimer) return;
    const melody = [NOTES.C4, NOTES.E4, NOTES.G4, NOTES.A4, NOTES.G4, NOTES.E4, NOTES.D4, NOTES.C4];
    this.musicTimer = window.setInterval(() => {
      if (this.muted || !this.ctx) return;
      const note = melody[this.musicStep % melody.length];
      this.musicStep += 1;
      this.tone(note, 1.4, 'sine', 0.045);
      if (this.musicStep % 4 === 1) this.tone(note / 2, 2.2, 'triangle', 0.03);
    }, 620);
  }

  stopMusic() {
    if (this.musicTimer) { window.clearInterval(this.musicTimer); this.musicTimer = null; }
  }
}
