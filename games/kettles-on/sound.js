// The sounds of Kettle's On, and a slow waltz that changes with the room. Needs shared/sound.js.
class Sound extends Synth {
  constructor() {
    super();
    this.music = true;
    this.beat = 0;
    this.next = 0;
  }
  wire() {
    // The waltz goes through a soft echo.
    const c = this.ctx, echo = c.createDelay(1), back = c.createGain(), soft = c.createBiquadFilter();
    this.tune = c.createGain();
    this.tune.gain.value = 0.5;
    echo.delayTime.value = 0.36;
    back.gain.value = 0.3;
    soft.type = 'lowpass';
    soft.frequency.value = 1900;
    this.tune.connect(soft).connect(this.out);
    soft.connect(echo).connect(back).connect(echo);
    back.connect(this.out);
  }
  // Called every frame. Three beats in a bar: a low note, then two soft chords, and a tune above them now and then.
  play(room, on) {
    if (!this.ctx || !this.on || !this.music || !on) return;
    const now = this.ctx.currentTime, { root, chords, pace } = WALTZ[room] ?? WALTZ.front;
    if (this.next < now) this.next = now + 0.1;
    while (this.next < now + 0.25) {
      const i = this.beat++, bar = Math.floor(i / 3), third = i % 3, at = Math.max(0, this.next - now), [low, ...high] = chords[bar % chords.length], hz = k => root * 2 ** (k / 12);
      if (!third) this.tone(hz(low - 12), { at, length: pace * 2.6, volume: 0.2, shape: 'sine', attack: 0.02, out: this.tune });
      else for (const k of high) this.tone(hz(k), { at, length: pace * 0.9, volume: 0.05, shape: 'sine', attack: 0.02, out: this.tune });
      const line = LINES[Math.floor(bar / 8) % LINES.length], step = line[(bar % 8) * 3 + third];
      if (step !== null && step !== undefined) { const k = [low, ...high, low + 12][step] + 12; this.tone(hz(k), { at, length: pace * 1.9, volume: 0.13, shape: 'sine', attack: 0.006, out: this.tune }); this.tone(hz(k) * 2.01, { at, length: 0.3, volume: 0.03, shape: 'sine', out: this.tune }); }
      this.next += pace;
    }
  }
  happen(name, more = 0) {
    if (!this.ready(name, 0.05)) return;
    const say = (f, n, v = 0.05) => { for (let i = 0; i < n; i++) this.tone(f * (0.85 + Math.random() * 0.4), { at: i * 0.09, length: 0.09, volume: v, shape: 'sine', attack: 0.02 }); };
    if (name === 'leaf') { this.hiss({ freq: 3800, to: 2600, length: 0.14, volume: 0.13 }); this.tone(1300, { length: 0.04, volume: 0.05 }); }
    else if (name === 'fill') { this.hiss({ freq: 500, to: 1500, length: 0.5, volume: 0.2, q: 3 }); this.tone(300, { to: 620, length: 0.5, volume: 0.06, shape: 'sine' }); }
    else if (name === 'boil') { this.hiss({ freq: 300, to: 700, length: 0.7, volume: 0.16, type: 'lowpass' }); this.tone(180, { length: 0.08, volume: 0.15 }); }
    else if (name === 'boiled') { this.tone(1150, { to: 1560, length: 0.55, volume: 0.07, shape: 'sine', attack: 0.15 }); this.tone(1162, { to: 1580, length: 0.55, volume: 0.05, shape: 'sine', attack: 0.15 }); }
    else if (name === 'light') this.tone([523, 659, 784][more - 1] ?? 523, { length: 0.35, volume: 0.1, shape: 'sine' });
    else if (name === 'pour') { this.hiss({ freq: 900, to: 2000, length: 0.35, volume: 0.15, q: 4 }); this.tone(2100, { at: 0.32, length: 0.12, volume: 0.06, shape: 'sine' }); }
    else if (name === 'extra') { this.tone(880, { to: 440, length: 0.1, volume: 0.1, shape: 'sine' }); this.tone(1760, { at: 0.08, length: 0.1, volume: 0.05, shape: 'sine' }); }
    else if (name === 'toast') this.hiss({ freq: 2400, length: 0.3, volume: 0.08 });
    else if (name === 'toasted') this.chord([988, 1319], 0.08, { length: 0.2, volume: 0.09 });
    else if (name === 'bun' || name === 'hold') this.tone(700, { length: 0.05, volume: 0.08 });
    else if (name === 'sink') { this.hiss({ freq: 1400, to: 300, length: 0.4, volume: 0.16 }); this.tone(400, { to: 140, at: 0.15, length: 0.2, volume: 0.08, shape: 'sine' }); }
    else if (name === 'tipped') this.hiss({ freq: 2600, to: 1500, length: 0.12, volume: 0.1 });
    else if (name === 'arrive') { this.tone(1568, { length: 0.5, volume: 0.07, shape: 'sine' }); this.tone(2093, { at: 0.12, length: 0.6, volume: 0.05, shape: 'sine' }); }
    else if (name === 'order') say(330, 2);
    else if (name === 'hello') say(420, 3, 0.07);
    else if (name === 'give') this.tone(1850, { length: 0.14, volume: 0.07, shape: 'sine' });
    else if (name === 'served') this.chord(more === 3 ? [659, 784, 1047, 1319] : more === 2 ? [587, 784] : [523], 0.07, { length: 0.3, volume: 0.12 });
    else if (name === 'fade') this.tone(440, { to: 330, length: 0.35, volume: 0.06, shape: 'sine' });
    else if (name === 'no') this.chord([262, 220], 0.07, { length: 0.1, volume: 0.1 });
    else if (name === 'closed') this.chord([392, 494, 587, 784, 988], 0.14, { length: 0.9, volume: 0.11 });
    else if (name === 'page') this.hiss({ freq: 1800, to: 3000, length: 0.1, volume: 0.07 });
    else if (name === 'gone') { this.chord([523, 659, 784, 988, 1175, 1568, 2093], 0.17, { length: 1.7, volume: 0.09, shape: 'sine' }); this.chord([131, 196], 0, { length: 3, volume: 0.1, attack: 0.4, shape: 'sine' }); }
    else if (name === 'buy') this.chord([784, 988, 1319], 0.06, { length: 0.25, volume: 0.11 });
    else if (name === 'purr') for (let i = 0; i < 12; i++) this.hiss({ freq: 130, at: i * 0.09, length: 0.07, volume: 0.3, type: 'lowpass' });
  }
}
// The root, a low note with a chord for each bar, in half tones above it, and seconds a beat.
const WALTZ = {
  front: { root: 262, pace: 0.4, chords: [[0, 4, 7], [-3, 4, 9], [5, 9, 12], [7, 11, 14], [0, 4, 7], [-3, 0, 4], [2, 5, 9], [7, 11, 14]] },
  glass: { root: 233, pace: 0.38, chords: [[0, 4, 11], [5, 9, 12], [0, 4, 7], [-3, 4, 7], [5, 9, 16], [4, 7, 11], [2, 5, 9], [7, 11, 14]] },
  attic: { root: 220, pace: 0.43, chords: [[0, 3, 7], [5, 8, 12], [0, 3, 7], [-5, 2, 7], [-4, 3, 8], [5, 8, 12], [-5, 2, 11], [0, 3, 7]] },
  roof: { root: 247, pace: 0.41, chords: [[0, 7, 14], [-3, 4, 12], [5, 12, 16], [0, 7, 11], [5, 9, 16], [4, 7, 14], [2, 9, 12], [7, 14, 17]] },
};
// Which note of the bar's chord the tune plays, beat by beat. null is a rest.
const LINES = [
  [1, null, 2, 3, null, null, 2, null, 1, 2, null, null, 1, null, 2, 3, null, 2, 1, null, null, 2, null, null],
  Array(24).fill(null),
  [3, null, null, 2, null, 1, 2, null, null, 1, null, null, 3, 2, 1, 2, null, null, 1, null, 2, 1, null, null],
  [1, 2, 3, null, null, null, 1, 2, 3, null, null, null, 2, null, 1, 3, null, null, 2, null, null, null, null, null],
];
