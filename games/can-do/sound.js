// The sounds of Can Do.
class Sound extends Synth {
  play(name, size = 0) {
    // `size` from 0 to 1 makes bigger presses sound deeper.
    if (name === 'crush' && this.ready(name, 0.06)) {
      const wobble = 0.9 + Math.random() * 0.25;
      this.hiss({ freq: 3400 * wobble, to: 900, length: 0.11 + size * 0.12, volume: 0.34, q: 0.8 });
      this.hiss({ freq: 5200 * wobble, to: 2600, at: 0.04, length: 0.06, volume: 0.16 });
      this.tone((190 - size * 110) * wobble, { to: 45, length: 0.14 + size * 0.2, volume: 0.32, shape: 'sine' });
    } else if (name === 'grab' && this.ready(name, 0.05)) for (let i = 0; i < 3; i++) this.tone(1500 + Math.random() * 1500, { to: 1100, at: i * 0.035, length: 0.05, volume: 0.05 });
    else if (name === 'tip' && this.ready(name, 0.1)) for (let i = 0; i < 9; i++) this.tone(900 + Math.random() * 1700, { to: 700, at: i * 0.03 + Math.random() * 0.02, length: 0.05, volume: 0.05 });
    else if (name === 'sell' && this.ready(name, 0.1)) this.chord([784, 1047, 1319, 1568], 0.055, { length: 0.16, volume: 0.13 });
    else if (name === 'buy' && this.ready(name, 0.05)) this.chord([523, 784, 1047], 0.05, { length: 0.14, volume: 0.13 });
    else if (name === 'no' && this.ready(name, 0.1)) this.tone(220, { to: 160, length: 0.14, volume: 0.12 });
    else if (name === 'roll' && this.ready(name, 1)) this.chord([1319, 1760, 1319, 1760], 0.09, { length: 0.1, volume: 0.06, shape: 'sine' });
    else if (name === 'gold' && this.ready(name, 0.1)) this.chord([784, 988, 1175, 1568, 1976, 2349], 0.06, { length: 0.25, volume: 0.13 });
    else if (name === 'fizz' && this.ready(name, 0.5)) {
      this.hiss({ freq: 6000, to: 3000, length: 1.4, volume: 0.22, type: 'highpass' });
      this.chord([392, 494, 587, 784], 0.07, { length: 0.2, volume: 0.12 });
    } else if (name === 'find' && this.ready(name, 0.5)) this.chord([659, 659, 988, 1319], 0.12, { length: 0.25, volume: 0.14 });
    else if (name === 'party' && this.ready(name, 0.5)) this.chord([523, 523, 659, 784, 659, 784, 1047], 0.13, { length: 0.3, volume: 0.15 });
    else if (name === 'hush' && this.ready(name, 0.5)) this.chord([784, 659, 523, 392], 0.3, { length: 0.6, volume: 0.1, shape: 'sine' });
    else if (name === 'thud' && this.ready(name, 0.35)) this.tone(70, { to: 34, length: 0.3, volume: 0.05 + size * 0.07, shape: 'sine' });
  }
}
