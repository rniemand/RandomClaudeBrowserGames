// The game's sounds, all synthesised.

class Sounds extends Synth {
  play(name, size = 1) {
    if (!this.ready(name, 0.04)) return;
    if (name === 'pick') this.tone(520, { to: 660, length: 0.07, volume: 0.12 });
    else if (name === 'drop') this.tone(560, { to: 400, length: 0.07, volume: 0.1 });
    else if (name === 'hmm') this.chord([330, 294], 0.13, { length: 0.16, volume: 0.13, shape: 'sine' });
    else if (name === 'help') this.chord([660, 880], 0.09, { length: 0.14, volume: 0.1, shape: 'sine' });
    else if (name === 'coin') this.chord([784, 988, 1319], 0.06, { length: 0.14, volume: 0.12 });
    else if (name === 'munch') for (let i = 0; i < 4; i++) this.hiss({ freq: 900, to: 400, at: i * 0.12, length: 0.07, volume: 0.25, q: 2 });
    else if (name === 'fly') {
      this.hiss({ freq: 250, to: 1400, length: 1.1, volume: 0.16 });
      this.chord([392, 494, 587, 784], 0.12, { length: 0.22, volume: 0.1 });
    } else if (name === 'burp') {
      // A run of short low blips, slightly uneven, sounds like a burp.
      const blips = 8 + size * 9;
      const start = 125 - size * 14 + Math.random() * 20;
      for (let i = 0; i < blips; i++) this.tone(start * (1 - (0.4 * i) / blips) * (0.93 + Math.random() * 0.14), { to: 48, at: i * 0.028, length: 0.05, volume: 0.24, shape: 'sawtooth' });
      this.hiss({ freq: 420, to: 160, length: blips * 0.028, volume: 0.12, type: 'lowpass' });
    }
  }
}
