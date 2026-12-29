// Nightshift: its sounds. Uses shared/sound.js.

class Sound extends Synth {
  play(name) {
    if (name === 'steps' && this.ready('steps', 0.1)) this.hiss({ freq: 420, to: 180, length: 0.07, volume: 0.35, type: 'lowpass' });
    else if (name === 'squeak' && this.ready('squeak', 0.1)) this.tone(520, { to: 910, length: 0.2, volume: 0.12, shape: 'sawtooth' });
    else if (name === 'swipe' && this.ready('swipe')) this.hiss({ freq: 900, to: 2600, length: 0.12, volume: 0.2, q: 2 });
    else if (name === 'crash' && this.ready('crash', 0.05)) {
      this.hiss({ freq: 3800, to: 1500, length: 0.35, volume: 0.5, q: 0.6 });
      for (const [f, at] of [[2100, 0], [2750, 0.05], [1650, 0.1], [3100, 0.17], [2300, 0.26]]) this.tone(f, { to: f * 0.9, at, length: 0.12, volume: 0.09 });
    } else if (name === 'huh' && this.ready('huh', 0.4)) this.chord([196, 262], 0.12, { length: 0.14, volume: 0.17 });
    else if (name === 'spotted' && this.ready('spotted', 0.4)) this.chord([392, 554, 784], 0.06, { length: 0.22, volume: 0.17, shape: 'square' });
    else if (name === 'alarm' && this.ready('alarm', 0.5)) for (const at of [0, 0.3, 0.6]) this.tone(740, { to: 988, at, length: 0.24, volume: 0.12, shape: 'square' });
    else if (name === 'bell' && this.ready('bell', 1)) for (let i = 0; i < 12; i++) this.tone(i % 2 ? 1568 : 1319, { at: i * 0.07, length: 0.1, volume: 0.12 });
    else if (name === 'calm' && this.ready('calm', 0.6)) this.chord([262, 196], 0.14, { length: 0.16, volume: 0.09 });
    else if (name === 'pose' && this.ready('pose', 0.3)) this.chord([659, 988], 0.06, { length: 0.14, volume: 0.09 });
    else if (name === 'grab' && this.ready('grab')) this.chord([659, 831, 988, 1319], 0.07, { length: 0.25, volume: 0.15 });
    else if (name === 'caught' && this.ready('caught')) this.chord([330, 311, 294, 220], 0.17, { length: 0.3, volume: 0.17, shape: 'square' });
    else if (name === 'away' && this.ready('away')) this.chord([392, 494, 587, 784, 988], 0.1, { length: 0.35, volume: 0.16 });
    else if (name === 'no' && this.ready('no', 0.2)) this.tone(220, { to: 180, length: 0.08, volume: 0.09 });
  }
}
