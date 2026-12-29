// The game's sounds, all synthesised.

class Sounds extends Synth {
  play(name, size = 0) {
    if (!this.ready(name, 0.05)) return;
    if (name === 'bop') this.tone(240 + Math.random() * 60, { to: 120, length: 0.07, volume: 0.13 });
    else if (name === 'pop') {
      this.hiss({ freq: 2200, to: 500, length: 0.16, volume: 0.2 });
      this.tone(700, { to: 1100, length: 0.09, volume: 0.09 });
    } else if (name === 'parcel') this.chord([523, 659, 784, 988, 1319].slice(0, size + 2), 0.06, { length: 0.13, volume: 0.11 });
    else if (name === 'wear') this.tone(480, { to: 640, length: 0.08, volume: 0.11 });
    else if (name === 'buy') this.chord([660, 990], 0.06, { length: 0.1, volume: 0.12 });
    else if (name === 'party') this.chord([523, 659, 784, 1047, 784, 1047], 0.08, { length: 0.14, volume: 0.13 });
    else if (name === 'upgrade') this.chord([392, 523, 659, 784, 1047, 1319, 1568].slice(0, size + 3), 0.08, { length: 0.24, volume: 0.13 });
    else if (name === 'photo') {
      this.hiss({ freq: 3500, length: 0.04, volume: 0.25 });
      this.hiss({ freq: 2500, at: 0.09, length: 0.05, volume: 0.25 });
    } else if (name === 'win') this.chord([523, 659, 784, 1047, 1319, 1568, 2093], 0.11, { length: 0.4, volume: 0.14 });
  }
}
