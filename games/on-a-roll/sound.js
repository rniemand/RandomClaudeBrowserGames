// The sounds of On a Roll.
class Sound extends Synth {
  play(name, size = 0) {
    // `size` from 0 to 1. For the rustle it is how much comes off at once, for laying how far along the load is.
    if (name === 'peel' && this.ready(name, 0.055)) {
      const wobble = 0.75 + Math.random() * 0.5;
      this.hiss({ freq: 1500 * wobble, to: 700 * wobble, length: 0.09, volume: 0.1 + size * 0.13, q: 0.7 });
      if (Math.random() < 0.4) this.hiss({ freq: 3600 * wobble, to: 1800, length: 0.03, volume: 0.09, q: 2 });
    } else if (name === 'roll' && this.ready(name, 0.05)) {
      this.tone(150, { to: 62, length: 0.17, volume: 0.32, shape: 'sine' });
      this.hiss({ freq: 500, to: 200, length: 0.12, volume: 0.22, type: 'lowpass' });
    } else if (name === 'perfect' && this.ready(name, 0.05)) {
      this.tone(150, { to: 62, length: 0.17, volume: 0.32, shape: 'sine' });
      this.chord([659, 988, 1319], 0.055, { length: 0.2, volume: 0.12 });
    } else if (name === 'lay' && this.ready(name, 0.07)) {
      // Climbs as the load runs out.
      const scale = [523, 587, 659, 784, 880, 1047, 1175, 1319, 1568, 1760];
      this.tone(scale[Math.min(9, Math.floor(size * 10))], { length: 0.11, volume: 0.09 });
      this.hiss({ freq: 700, to: 380, length: 0.09, volume: 0.12, q: 0.6 });
    } else if (name === 'empty' && this.ready(name, 0.3)) this.chord([784, 1047, 1319, 1568], 0.07, { length: 0.25, volume: 0.13 });
    else if (name === 'thing' && this.ready(name, 0.06)) this.tone(300 + Math.random() * 120, { to: 640, length: 0.1, volume: 0.15, shape: 'sine' });
    else if (name === 'loaded' && this.ready(name, 0.3)) this.chord([523, 659, 784], 0.08, { length: 0.16, volume: 0.13 });
    else if (name === 'launch' && this.ready(name, 0.3)) {
      this.hiss({ freq: 300, to: 1500, length: 0.9, volume: 0.34, type: 'lowpass' });
      this.tone(80, { to: 330, length: 0.8, volume: 0.12, shape: 'sawtooth' });
    } else if (name === 'buy' && this.ready(name, 0.05)) this.chord([523, 784, 1047], 0.05, { length: 0.14, volume: 0.13 });
    else if (name === 'no' && this.ready(name, 0.15)) this.tone(220, { to: 160, length: 0.14, volume: 0.12 });
    else if (name === 'find' && this.ready(name, 0.3)) this.chord([659, 659, 988, 1319], 0.12, { length: 0.25, volume: 0.14 });
    else if (name === 'done' && this.ready(name, 0.5)) this.chord([523, 523, 659, 784, 659, 784, 1047], 0.13, { length: 0.3, volume: 0.15 });
    else if (name === 'zoom' && this.ready(name, 0.5)) this.chord([392, 523, 659, 784, 1047, 1319], 0.16, { length: 0.5, volume: 0.1, shape: 'sine' });
  }
}
