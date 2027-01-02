// The sounds of Undergrowth, and a quiet tune that changes with the place. Needs shared/sound.js.
class Sound extends Synth {
  constructor() {
    super();
    this.music = true;
    this.chain = 0;
    this.beat = 0;
    this.next = 0;
  }
  wire() {
    // The tune goes through a soft echo.
    const c = this.ctx, echo = c.createDelay(1), back = c.createGain(), soft = c.createBiquadFilter();
    this.tune = c.createGain();
    this.tune.gain.value = 0.55;
    echo.delayTime.value = 0.42;
    back.gain.value = 0.38;
    soft.type = 'lowpass';
    soft.frequency.value = 2200;
    this.tune.connect(soft).connect(this.out);
    soft.connect(echo).connect(back).connect(echo);
    back.connect(this.out);
  }
  // Called every frame. Notes of a scale without clashes, a few at a time, with rests between.
  play(area, sun, on) {
    if (!this.ctx || !this.on || !this.music || !on) return;
    const now = this.ctx.currentTime, { root, scale, pace, low } = TUNES[area] ?? TUNES.bed;
    if (this.next < now) this.next = now + 0.1;
    while (this.next < now + 0.25) {
      const i = this.beat++, bar = Math.floor(i / 8), at = Math.max(0, this.next - now), step = (sun ? 0.92 : 1) * pace;
      const chord = [0, 3, 1, 4][bar % 4], note = k => root * 2 ** ((scale[((k % 5) + 5) % 5] + 12 * Math.floor(k / 5)) / 12);
      if (i % 8 === 0) { this.tone(note(chord) / 2, { at, length: step * 7, volume: 0.16, shape: 'sine', attack: 0.5, out: this.tune }); this.tone(note(chord + 2) / 2, { at, length: step * 7, volume: 0.08, shape: 'sine', attack: 0.8, out: this.tune }); }
      const shape = PHRASES[(bar >> 1) % PHRASES.length][(i % 16)];
      if (shape !== null && bar % 6 !== 5) this.pluck(note(chord + shape) * (low ? 1 : 2), at, sun ? 0.17 : 0.13);
      this.next += step;
    }
  }
  pluck(f, at, volume) {
    this.tone(f, { at, length: 1.1, volume, shape: 'sine', attack: 0.004, out: this.tune });
    this.tone(f * 3.01, { at, length: 0.16, volume: volume * 0.3, shape: 'sine', attack: 0.002, out: this.tune });
  }
  happen(name) {
    if (!this.ready(name, { dew: 0.03, step: 0.1, dig: 0.1 }[name] ?? 0.06)) return;
    const now = this.ctx.currentTime;
    if (name === 'jump') this.tone(300, { to: 560, length: 0.13, volume: 0.1 });
    else if (name === 'land') this.hiss({ freq: 420, to: 160, length: 0.09, volume: 0.16, type: 'lowpass' });
    else if (name === 'step') this.hiss({ freq: 1900 + Math.random() * 900, length: 0.025, volume: 0.05, q: 2 });
    else if (name === 'spring') { this.tone(180, { to: 640, length: 0.32, volume: 0.2, shape: 'sine' }); this.tone(360, { to: 1280, length: 0.26, volume: 0.07 }); }
    else if (name === 'dig') this.hiss({ freq: 500 + Math.random() * 300, to: 240, length: 0.14, volume: 0.22, type: 'lowpass' });
    else if (name === 'out') this.hiss({ freq: 900, to: 300, length: 0.2, volume: 0.24 });
    else if (name === 'open') this.hiss({ freq: 1500, to: 2600, length: 0.14, volume: 0.1 });
    else if (name === 'dew') {
      // Drops in a row climb a scale.
      this.chain = now - (this.drop ?? -9) < 1.2 ? Math.min(this.chain + 1, 12) : 0;
      this.drop = now;
      const f = 1046 * 2 ** (([0, 2, 4, 7, 9][this.chain % 5] + 12 * Math.floor(this.chain / 5)) / 12);
      this.tone(f, { length: 0.22, volume: 0.1, shape: 'sine' });
      this.tone(f * 1.5, { at: 0.03, length: 0.16, volume: 0.04, shape: 'sine' });
    } else if (name === 'lost') this.chord([784, 988, 1175, 1568, 1976], 0.08, { length: 0.34, volume: 0.15 });
    else if (name === 'call') this.chord([2093, 2637, 2093], 0.09, { length: 0.08, volume: 0.035, shape: 'sine' });
    else if (name === 'lamp') this.chord([523, 784, 1047], 0.12, { length: 0.7, volume: 0.13, shape: 'sine' });
    else if (name === 'thing') this.chord([659, 880], 0.1, { length: 0.3, volume: 0.15 });
    else if (name === 'skill') { this.chord([392, 523, 659, 784, 1047], 0.13, { length: 0.6, volume: 0.17 }); this.chord([262, 330, 392], 0, { at: 0.65, length: 1.4, volume: 0.09 }); }
    else if (name === 'given') this.chord([523, 659, 784, 1047, 784, 1047], 0.1, { length: 0.3, volume: 0.15 });
    else if (name === 'sun') { this.chord([262, 330, 392, 523, 659, 784, 1047, 1319, 1568], 0.16, { length: 1.8, volume: 0.13 }); this.chord([131, 196, 262], 0, { at: 1.3, length: 3.5, volume: 0.13, attack: 0.5 }); }
    else if (name === 'splash') { this.hiss({ freq: 900, to: 250, length: 0.4, volume: 0.3 }); this.tone(520, { to: 130, length: 0.3, volume: 0.1, shape: 'sine' }); }
    else if (name === 'ouch') this.chord([466, 311], 0.1, { length: 0.16, volume: 0.15, shape: 'square' });
    else if (name === 'back') this.tone(330, { to: 660, length: 0.2, volume: 0.1, shape: 'sine' });
    else if (name === 'talk') for (let i = 0; i < 4; i++) this.tone(260 + Math.random() * 260, { at: i * 0.075, length: 0.06, volume: 0.06 });
  }
}
// The lowest note, five steps that go together, seconds a note, and whether it stays low.
const TUNES = {
  bed: { root: 262, scale: [0, 2, 4, 7, 9], pace: 0.3 }, stump: { root: 220, scale: [0, 3, 5, 7, 10], pace: 0.34 }, roots: { root: 196, scale: [0, 3, 5, 7, 10], pace: 0.42, low: true },
  pond: { root: 233, scale: [0, 2, 4, 7, 11], pace: 0.38 }, glass: { root: 294, scale: [0, 2, 4, 7, 9], pace: 0.27 }, halls: { root: 175, scale: [0, 2, 3, 7, 10], pace: 0.44, low: true }, flower: { root: 262, scale: [0, 2, 4, 7, 9], pace: 0.25 },
};
// Steps above the chord, a note at a time. null is a rest.
const PHRASES = [
  [0, null, 2, null, 4, null, 3, 2, null, null, 1, null, 2, null, null, null],
  [4, null, null, 3, 2, null, 0, null, 1, null, 2, null, null, null, null, null],
  [0, 2, 4, null, 5, null, 4, null, 3, null, null, 2, null, null, 0, null],
];
