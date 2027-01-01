// The sounds of Snow Problem.
class Sound extends Synth {
  // `size` from 0 to 1 makes bigger machines sound deeper.
  play(name, size = 0) {
    const wobble = 0.9 + Math.random() * 0.2;
    if (name === 'scrape' && this.ready(name, 0.13)) this.hiss({ freq: (2300 - size * 1400) * wobble, to: (1500 - size * 900) * wobble, length: 0.17, volume: 0.045 + size * 0.03, q: 0.7 });
    else if (name === 'chop' && this.ready(name, 0.09)) {
      this.hiss({ freq: 4200 * wobble, to: 2400, length: 0.05, volume: 0.1, q: 2 });
      this.tone(1900 * wobble, { to: 900, length: 0.05, volume: 0.035 });
    } else if (name === 'throw' && this.ready(name, 0.1)) {
      this.hiss({ freq: 500, to: 2200 - size * 900, length: 0.24 + size * 0.15, volume: 0.17, q: 0.8 });
      this.hiss({ freq: 700 - size * 350, to: 180, at: 0.42 + size * 0.3, length: 0.28, volume: 0.28, type: 'lowpass' });
      this.tone(120 - size * 50, { to: 45, at: 0.42 + size * 0.3, length: 0.2, volume: 0.2, shape: 'sine' });
    } else if (name === 'good' && this.ready(name, 0.1)) this.chord([0, 4, 7].map(n => 523 * 2 ** ((n + size * 2) / 12)), 0.05, { at: 0.12, length: 0.13, volume: 0.1 });
    else if (name === 'full' && this.ready(name, 0.6)) this.chord([392, 330], 0.09, { length: 0.11, volume: 0.1 });
    else if (name === 'toss' && this.ready(name, 0.4)) this.hiss({ freq: 500, to: 1300, length: 0.16, volume: 0.035 });
    else if (name === 'engine' && this.ready(name, 0.16)) this.tone((74 - size * 34) * wobble, { length: 0.2, volume: 0.05, shape: 'sawtooth' });
    else if (name === 'bump' && this.ready(name, 0.5)) {
      this.tone(140, { to: 60, length: 0.18, volume: 0.3, shape: 'sine' });
      this.hiss({ freq: 700, to: 200, length: 0.15, volume: 0.2, type: 'lowpass' });
    } else if (name === 'alarm' && this.ready(name, 2)) for (let i = 0; i < 6; i++) this.tone(i % 2 ? 620 : 820, { at: 0.15 + i * 0.16, length: 0.14, volume: 0.05, shape: 'square' });
    else if (name === 'beep' && this.ready(name, 0.7)) this.tone(1150, { length: 0.3, volume: 0.03, shape: 'square' });
    else if (name === 'flake' && this.ready(name, 1)) this.chord([1319, 1760, 2093], 0.09, { length: 0.25, volume: 0.06, shape: 'sine' });
    else if (name === 'gold' && this.ready(name, 0.1)) this.chord([784, 988, 1175, 1568, 1976], 0.06, { length: 0.25, volume: 0.13 });
    else if (name === 'cocoa' && this.ready(name, 0.5)) this.chord([392, 494, 587, 784, 988], 0.08, { length: 0.25, volume: 0.13 });
    else if (name === 'find' && this.ready(name, 0.5)) this.chord([659, 659, 988, 1319], 0.12, { length: 0.25, volume: 0.14 });
    else if (name === 'town' && this.ready(name, 2)) for (let i = 0; i < 8; i++) this.hiss({ freq: 180 + i * 20, to: 120, at: i * 0.3, length: 0.4, volume: 0.25 - Math.abs(i - 4) * 0.04, type: 'lowpass' });
    else if (name === 'buy' && this.ready(name, 0.05)) this.chord([523, 784, 1047], 0.05, { length: 0.14, volume: 0.13 });
    else if (name === 'no' && this.ready(name, 0.1)) this.tone(220, { to: 160, length: 0.14, volume: 0.12 });
    else if (name === 'done' && this.ready(name, 0.5)) this.chord([523, 523, 659, 784, 659, 784, 1047], 0.12, { length: 0.3, volume: 0.15 });
    else if (name === 'star' && this.ready(name, 0.05)) this.chord([880 * 2 ** (size * 4 / 12), 1319 * 2 ** (size * 4 / 12)], 0.05, { length: 0.25, volume: 0.13 });
  }
}
