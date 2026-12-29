// The sounds of A Million Candles, on top of the shared Synth.
const LADDER = [0, 2, 4, 7, 9]; // Pulling candles climbs these steps, so it always sounds like a tune.
class Sound extends Synth {
  // One pop. `combo` counts up while somebody keeps pulling, `many` is how many came out at once.
  pull(combo, many) {
    if (!this.ready('pull', 0.055)) return;
    const k = Math.floor(combo) % 20, n = k > 10 ? 20 - k : k, f = 330 * 2 ** ((LADDER[n % 5] + 12 * Math.floor(n / 5)) / 12);
    this.tone(f * 0.7, { to: f * 1.5, length: 0.07, volume: 0.15, shape: 'sine' });
    if (many > 4) this.hiss({ freq: 1800, to: 700, length: 0.06, volume: Math.min(0.1, 0.02 + many * 0.0015) });
  }
  play(name) {
    const gap = { plop: 0.09, bang: 0.08, fuse: 0.15, sold: 0.25, post: 0.3, gold: 0.08 }[name] ?? 0.02;
    if (!this.ready(name, gap)) return;
    if (name === 'plop') this.tone(180 + Math.random() * 60, { to: 90, length: 0.12, volume: 0.07, shape: 'sine' });
    else if (name === 'fuse') this.hiss({ freq: 3000, to: 5200, length: 0.4, volume: 0.05 });
    else if (name === 'bang') { this.tone(160, { to: 45, length: 0.25, volume: 0.28, shape: 'sine' }); this.hiss({ freq: 1400, to: 200, length: 0.3, volume: 0.2, type: 'lowpass' }); this.chord([1319, 1568, 2093], 0.04, { at: 0.12, length: 0.1, volume: 0.06 }); }
    else if (name === 'throw') this.tone(300, { to: 800, length: 0.25, volume: 0.1, shape: 'sine' });
    else if (name === 'splat') { this.hiss({ freq: 900, to: 180, length: 0.28, volume: 0.32, type: 'lowpass' }); this.tone(220, { to: 60, length: 0.18, volume: 0.25, shape: 'sine' }); }
    else if (name === 'full') this.chord([440, 370, 294], 0.11, { length: 0.16, volume: 0.13 });
    else if (name === 'sold') { this.chord([523, 659, 784, 1047, 1319, 1568], 0.05, { length: 0.14, volume: 0.14 }); this.tone(2093, { at: 0.3, length: 0.35, volume: 0.1, shape: 'sine' }); }
    else if (name === 'post') this.hiss({ freq: 500, to: 2600, length: 0.4, volume: 0.07 });
    else if (name === 'gold') this.chord([1568, 2093], 0.05, { length: 0.16, volume: 0.1 });
    else if (name === 'tug') this.tone(110, { to: 220, length: 1.1, volume: 0.12, shape: 'sawtooth' });
    else if (name === 'number') { this.tone(200, { to: 1200, length: 0.12, volume: 0.28, shape: 'sine' }); this.chord([784, 988, 1175, 1568], 0.06, { at: 0.12, length: 0.2, volume: 0.14 }); }
    else if (name === 'guest') this.chord([523, 659, 784, 1047, 784, 1047, 1319], 0.09, { length: 0.26, volume: 0.17 });
    else if (name === 'tickle') { this.tone(200, { to: 300, length: 0.4, volume: 0.16, shape: 'sawtooth' }); this.tone(260, { to: 420, at: 0.7, length: 0.7, volume: 0.18, shape: 'sawtooth' }); }
    else if (name === 'sneeze') { this.hiss({ freq: 2400, to: 300, length: 0.8, volume: 0.4, q: 0.5 }); this.tone(500, { to: 90, length: 0.5, volume: 0.2, shape: 'sawtooth' }); }
    else if (name === 'blow') this.hiss({ freq: 300, to: 2600, length: 2, volume: 0.24, q: 0.6 });
    else if (name === 'bite') { this.hiss({ freq: 700, to: 200, length: 0.22, volume: 0.36, type: 'lowpass' }); this.tone(120, { to: 60, length: 0.2, volume: 0.3, shape: 'square' }); }
    else if (name === 'burp') this.tone(130, { to: 62, length: 0.7, volume: 0.3, shape: 'sawtooth' });
    else if (name === 'buy') this.chord([659, 880, 1319], 0.07, { length: 0.2, volume: 0.17 });
    else if (name === 'done') this.chord([523, 523, 587, 523, 698, 659], 0.2, { length: 0.34, volume: 0.17 });
    else if (name === 'no') this.tone(300, { to: 220, length: 0.12, volume: 0.09 });
    else if (name === 'tap') this.tone(520, { to: 660, length: 0.06, volume: 0.08 });
  }
}
