// The sounds of Little Faith, and a village harmonium that plays a hymn of its own making. Needs shared/sound.js.
class Sound extends Synth {
  constructor() {
    super();
    this.music = true;
    this.beat = 0;
    this.next = 0;
  }
  wire() {
    const c = this.ctx, soft = c.createBiquadFilter();
    this.tune = c.createGain();
    this.tune.gain.value = 0.4;
    soft.type = 'lowpass';
    soft.frequency.value = 1500;
    this.tune.connect(soft).connect(this.out);
  }
  // Called every frame. Four beats in a bar: one long chord, and a tune over every other line of four bars.
  play(act, on) {
    if (!this.ctx || !this.on || !this.music || !on) return;
    const now = this.ctx.currentTime, { root, pace, chords } = HYMNS[act] ?? HYMNS[0], hz = k => root * 2 ** (k / 12);
    if (this.next < now) this.next = now + 0.1;
    while (this.next < now + 0.25) {
      const i = this.beat++, bar = Math.floor(i / 4), fourth = i % 4, at = Math.max(0, this.next - now), chord = chords[bar % chords.length];
      if (!fourth) for (const k of [chord[0] - 12, ...chord]) this.tone(hz(k), { at, length: pace * 4.2, volume: 0.07, shape: 'triangle', attack: 0.25, out: this.tune });
      const step = VERSES[Math.floor(bar / 4) % VERSES.length][(bar % 4) * 4 + fourth];
      if (step !== null) { const k = [...chord, chord[0] + 12][step] + 12; this.tone(hz(k), { at, length: pace * 1.500, volume: 0.1, shape: 'sine', attack: 0.04, out: this.tune }); this.tone(hz(k) * 2, { at, length: pace, volume: 0.025, shape: 'sine', attack: 0.04, out: this.tune }); }
      this.next += pace;
    }
  }
  happen(name, more = 0) {
    if (!this.ready(name, 0.04)) return;
    if (name === 'sway') this.chord([[587, 740], [587, 880], [587, 880, 1175]][clamp(more, 1, 3) - 1], 0.06, { length: 0.25, volume: 0.1, shape: 'sine' });
    else if (name === 'held') { this.tone(240, { length: 0.08, volume: 0.2 }); this.tone(900, { length: 0.12, volume: 0.07, shape: 'sine' }); }
    else if (name === 'pull') this.tone(330 - more * 30, { to: 170, length: 0.3, volume: 0.15 });
    else if (name === 'charm') this.chord([1047, 1397], 0.05, { length: 0.25, volume: 0.06, shape: 'sine' });
    else if (name === 'doubt') this.tone(392, { to: 560, length: 0.3, volume: 0.1, shape: 'sine', attack: 0.05 });
    else if (name === 'door') { this.tone(150, { length: 0.1, volume: 0.25 }); this.tone(620, { to: 900, at: 0.07, length: 0.16, volume: 0.05 }); }
    else if (name === 'slam') { this.hiss({ freq: 400, to: 120, length: 0.25, volume: 0.35, type: 'lowpass' }); this.tone(90, { length: 0.2, volume: 0.3 }); }
    else if (name === 'wet') { this.tone(500, { to: 1100, length: 0.1, volume: 0.1, shape: 'sine' }); this.hiss({ freq: 1400, to: 700, length: 0.15, volume: 0.08 }); }
    else if (name === 'card') this.hiss({ freq: 2600, to: 1700, length: 0.07, volume: 0.1 });
    else if (name === 'pick') this.tone(660, { length: 0.05, volume: 0.07 });
    else if (name === 'lose') this.tone(520, { to: 260, length: 0.18, volume: 0.07, shape: 'sine' });
    else if (name === 'swap') { this.tone(440, { to: 660, length: 0.18, volume: 0.07, shape: 'sine' }); this.tone(660, { to: 440, length: 0.18, volume: 0.07, shape: 'sine' }); }
    else if (name === 'blow') this.hiss({ freq: 500, to: 1600, length: 0.45, volume: 0.2, q: 2 });
    else if (name === 'pray') this.chord([784, 988, 1175], 0.05, { length: 0.3, volume: 0.07, shape: 'sine' });
    else if (name === 'gloom') this.chord([196, 185], 0.12, { length: 0.4, volume: 0.12 });
    else if (name === 'no') this.chord([262, 220], 0.07, { length: 0.1, volume: 0.1 });
    else if (name === 'dawn') this.chord([392, 523, 659], 0.09, { length: 0.5, volume: 0.07, shape: 'sine' });
    else if (name === 'dusk') this.chord([330, 262], 0.16, { length: 0.9, volume: 0.1, shape: 'sine' });
    else if (name === 'won') { for (const k of [0, 0.5, 1]) this.chord([523, 659, 784, 1047], 0.07, { at: k, length: 0.8, volume: 0.1 }); }
    else if (name === 'lost') this.chord([392, 349, 311, 262], 0.2, { length: 0.6, volume: 0.12 });
    else if (name === 'gift') this.chord([784, 988, 1319], 0.06, { length: 0.3, volume: 0.1 });
  }
}
const HYMNS = [
  { root: 196, pace: 0.62, chords: [[0, 4, 7], [5, 9, 12], [0, 4, 7], [7, 11, 14], [-3, 4, 9], [5, 9, 12], [7, 11, 14], [0, 4, 7]] },
  { root: 220, pace: 0.56, chords: [[0, 4, 7], [-3, 0, 4], [5, 9, 12], [7, 11, 14], [0, 4, 7], [2, 5, 9], [7, 11, 14], [0, 4, 7]] },
  { root: 185, pace: 0.66, chords: [[0, 3, 7], [-4, 3, 8], [3, 7, 10], [-2, 5, 10], [0, 3, 7], [5, 8, 12], [7, 11, 14], [0, 3, 7]] },
];
// Which note of the bar's chord the tune plays on each beat. null is a rest.
const VERSES = [[1, null, 2, 3, 2, null, 1, null, 1, 2, 3, 2, 1, null, null, null], Array(16).fill(null), [3, null, 2, 1, 2, null, null, 1, 3, 2, 1, null, 0, null, null, null], Array(16).fill(null)];
