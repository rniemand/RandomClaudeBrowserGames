// The sounds of Knock Knock.
const HITS = {
  boxes: [150, 900], plaster: [170, 2400], brick: [150, 1800], cheese: [110, 420], wood: [230, 1100], toys: [520, 2600], tiles: [640, 4200], ice: [900, 5200], stone: [105, 1100], chocolate: [180, 1500], steel: [330, 3600], gold: [440, 3000],
};
class Sound extends Synth {
  // `kind` is what the wall is made of, `size` from 0 to 1 how big it was.
  play(name, kind = 'boxes', size = 0) {
    const w = 0.88 + Math.random() * 0.24, [low, high] = HITS[kind] ?? HITS.boxes;
    if (name === 'hit' && this.ready(name, 0.05)) {
      this.tone(low * w, { to: low * 0.4, length: 0.1 + size * 0.1, volume: 0.24 + size * 0.1, shape: 'sine' });
      this.hiss({ freq: high * w, to: high * 0.35, length: 0.07 + size * 0.12, volume: 0.2 + size * 0.12, q: 0.8 });
      if (kind === 'steel' || kind === 'gold') this.tone(low * 3.1 * w, { length: 0.5, volume: 0.05, shape: 'sine' });
      if (kind === 'ice' || kind === 'tiles') this.tone(2100 * w, { to: 1700, length: 0.14, volume: 0.05 });
    } else if (name === 'crumble' && this.ready(name, 0.09)) for (let i = 0; i < 4; i++) this.hiss({ freq: high * (0.4 + Math.random() * 0.8), at: i * 0.05 + Math.random() * 0.03, length: 0.05, volume: 0.08 });
    else if (name === 'drill' && this.ready(name, 0.1)) { this.tone(118 * w, { to: 126, length: 0.13, volume: 0.07, shape: 'sawtooth' }); this.hiss({ freq: high, length: 0.1, volume: 0.07 }); }
    else if (name === 'horn' && this.ready(name, 0.2)) { this.tone(174 * w, { to: 233 * w, length: 0.42, volume: 0.13, shape: 'sawtooth' }); this.tone(175 * w, { to: 234 * w, length: 0.42, volume: 0.1, shape: 'square' }); }
    else if (name === 'throw' && this.ready(name, 0.1)) this.hiss({ freq: 400, to: 1100, length: 0.25, volume: 0.1 });
    else if (name === 'burst' && this.ready(name, 0.05)) { this.chord([523, 659, 784, 1047].map(f => f * (1 + size * 0.5)), 0.045, { length: 0.2, volume: 0.13 }); this.hiss({ freq: 1600, to: 200, length: 0.35, volume: 0.3, type: 'lowpass' }); }
    else if (name === 'wallop' && this.ready(name, 0.3)) { this.tone(130, { to: 28, length: 0.8, volume: 0.5, shape: 'sine' }); this.hiss({ freq: 2600, to: 120, length: 0.9, volume: 0.45, type: 'lowpass' }); }
    else if (name === 'fell' && this.ready(name, 0.2)) { this.tone(80, { to: 36, length: 0.4, volume: 0.35, shape: 'sine' }); for (let i = 0; i < 8; i++) this.hiss({ freq: 300 + Math.random() * 900, at: i * 0.06, length: 0.09, volume: 0.15 }); }
    else if (name === 'scoop' && this.ready(name, 0.05)) { this.tone(880 * (1 + size) * w, { to: 1320 * (1 + size), length: 0.07, volume: 0.06 }); }
    else if (name === 'gold' && this.ready(name, 0.05)) this.chord([1319, 1760, 2093], 0.05, { length: 0.14, volume: 0.09 });
    else if (name === 'peck' && this.ready(name, 0.2)) for (let i = 0; i < 4; i++) this.tone(1050, { to: 700, at: i * 0.055, length: 0.03, volume: 0.05 });
    else if (name === 'buy' && this.ready(name, 0.05)) this.chord([523, 784, 1047], 0.05, { length: 0.14, volume: 0.13 });
    else if (name === 'no' && this.ready(name, 0.1)) this.tone(220, { to: 160, length: 0.14, volume: 0.12 });
    else if (name === 'ready' && this.ready(name, 0.3)) this.chord([392, 523, 659], 0.07, { length: 0.18, volume: 0.1 });
    else if (name === 'find' && this.ready(name, 0.3)) this.chord([659, 659, 988, 1319], 0.12, { length: 0.25, volume: 0.14 });
    else if (name === 'open' && this.ready(name, 0.3)) this.chord([523, 659, 784, 1047, 1319], 0.1, { length: 0.3, volume: 0.14 });
    else if (name === 'knock' && this.ready(name, 0.3)) for (const at of [0, 0.22]) { this.tone(190, { to: 90, at, length: 0.09, volume: 0.35, shape: 'sine' }); this.hiss({ freq: 900, at, length: 0.04, volume: 0.16 }); }
    // Two drums and a cymbal, as after any bad joke.
    else if (name === 'joke' && this.ready(name, 0.3)) { for (const [at, f] of [[0, 190], [0.16, 130]]) this.tone(f, { to: f * 0.5, at, length: 0.14, volume: 0.32, shape: 'sine' }); this.hiss({ freq: 7000, to: 5000, at: 0.36, length: 0.7, volume: 0.17, type: 'highpass' }); }
    else if (name === 'party' && this.ready(name, 0.5)) this.chord([523, 523, 659, 784, 659, 784, 1047, 1319], 0.14, { length: 0.34, volume: 0.15 });
  }
}
