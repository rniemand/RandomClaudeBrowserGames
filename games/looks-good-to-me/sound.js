// Synthesised effects, built on shared/sound.js. A printer, a pencil and a stamp.
class Sound extends Synth {
  play(name, data) {
    if (name === 'strike' && this.ready(name, 0.03)) this.hiss({ freq: 3200, to: 1800, length: 0.09, volume: 0.16, q: 0.8 });
    else if (name === 'keep' && this.ready(name, 0.03)) this.tone(520, { to: 640, length: 0.06, volume: 0.1 });
    else if (name === 'clean' && this.ready(name, 0.05)) {
      // The stamp, then a note that climbs with the streak.
      this.hiss({ freq: 260, to: 90, length: 0.09, volume: 0.5, type: 'lowpass' });
      const step = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21][Math.min(9, Math.floor(data / 2))];
      this.tone(392 * 2 ** (step / 12), { at: 0.04, length: 0.16, volume: 0.13 });
    } else if (name === 'slip' && this.ready(name, 0.05)) this.chord([196, 165], 0.09, { length: 0.16, volume: 0.16, shape: 'square' });
    else if (name === 'print' && this.ready(name, 0.1)) for (let i = 0; i < 4; i++) this.hiss({ freq: 2100, at: 0.05 + i * 0.035, length: 0.02, volume: 0.05, q: 4 });
    else if (name === 'buy' && this.ready(name, 0.04)) this.chord([440, 660], 0.04, { length: 0.07, volume: 0.1 });
    else if (name === 'double' && this.ready(name, 0.1)) this.chord([523, 659, 784], 0.05, { length: 0.14, volume: 0.12 });
    else if (name === 'release' && this.ready(name, 0.3)) this.chord(data === 'bumpy' ? [392, 370, 349] : [392, 494, 587, 784], 0.09, { length: 0.3, volume: 0.17 });
    else if (name === 'broken' && this.ready(name, 0.5)) {
      this.tone(320, { to: 60, length: 0.6, volume: 0.25, shape: 'sawtooth' });
      this.hiss({ freq: 900, to: 120, length: 0.5, volume: 0.25, type: 'lowpass' });
    } else if (name === 'tested' && this.ready(name, 0.05)) this.tone(data ? 659 : 220, { length: 0.12, volume: 0.15 });
    else if (name === 'mended' && this.ready(name, 0.2)) this.chord([330, 440, 554, 659], 0.06, { length: 0.2, volume: 0.15 });
    else if (name === 'message' && this.ready(name, 1)) this.chord([784, 988], 0.1, { length: 0.14, volume: 0.09, shape: 'sine' });
    else if (name === 'whim' && this.ready(name, 0.5)) this.tone(600, { to: 420, length: 0.2, volume: 0.1, shape: 'sine' });
    else if (name === 'star' && this.ready(name, 0.3)) this.chord([659, 831, 988, 1319], 0.07, { at: 0.3, length: 0.22, volume: 0.12 });
    else if (name === 'retrain' && this.ready(name, 0.5)) this.chord([262, 330, 392, 523, 659, 784], 0.08, { length: 0.4, volume: 0.13 });
  }
}
