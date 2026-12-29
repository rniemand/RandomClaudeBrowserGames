// Synthesised effects, built on shared/sound.js. Tin on tin, mostly.
class Sound extends Synth {
  play(name, data) {
    if (name === 'hit' && this.ready(name, 0.04)) {
      const base = data.hard ? 760 : 1150 + Math.random() * 500;
      this.tone(base, { to: base * 0.94, length: data.hard ? 0.3 : 0.12, volume: data.hard ? 0.18 : 0.09 });
      this.tone(base * 2.76, { length: data.hard ? 0.16 : 0.06, volume: 0.06, shape: 'sine' });
      this.hiss({ freq: data.hard ? 900 : 3200, to: 500, length: 0.07, volume: data.hard ? 0.35 : 0.1 });
    } else if (name === 'launch' && this.ready(name, 0.1)) {
      this.hiss({ freq: 500, to: 3800, length: 0.28, volume: 0.25, q: 2 });
      this.tone(160, { to: 620, length: 0.3, volume: 0.09, shape: 'sawtooth' });
      if (data.perfect) this.chord([784, 988, 1319], 0.06, { at: 0.12, length: 0.18, volume: 0.13 });
    } else if (name === 'lunge' && this.ready(name, 0.08)) this.hiss({ freq: 700, to: 2400, length: 0.16, volume: data ? 0.18 : 0.08 });
    else if (name === 'wind' && this.ready(name, 0.2)) this.tone(420, { to: 560, length: 0.12, volume: 0.05, shape: 'square' });
    else if (name === 'rim' && this.ready(name, 0.08)) this.tone(1900, { length: 0.07, volume: 0.05, shape: 'sine' });
    else if (name === 'zap' && this.ready(name, 0.1)) this.tone(1600, { to: 200, length: 0.14, volume: 0.09, shape: 'sawtooth' });
    else if (name === 'marble' && this.ready(name, 0.05)) this.chord([1175, 1568], 0.05, { length: 0.09, volume: 0.12, shape: 'sine' });
    else if (name === 'fall' && this.ready(name, 0.1)) for (let i = 0; i < 6; i++) this.tone(900 - i * 40, { at: i * 0.07 - i * i * 0.004, length: 0.05, volume: 0.1 - i * 0.012 });
    else if (name === 'revive' && this.ready(name, 0.3)) this.chord([392, 523, 659], 0.06, { length: 0.16, volume: 0.12 });
    else if (name === 'wave' && this.ready(name, 0.5)) this.hiss({ freq: 300, to: 900, length: 0.7, volume: 0.16 });
    else if (name === 'blast' && this.ready(name, 0.5)) this.hiss({ freq: 400, to: 60, length: 0.6, volume: 0.5, type: 'lowpass' });
    else if (name === 'won' && this.ready(name, 0.3)) this.chord(data ? [523, 659, 784, 1047, 1319] : [659, 784, 1047], 0.08, { at: 0.15, length: 0.2, volume: 0.12 });
    else if (name === 'lost' && this.ready(name, 0.3)) this.chord([392, 330, 262], 0.13, { at: 0.15, length: 0.22, volume: 0.1 });
    else if (name === 'buy' && this.ready(name, 0.04)) this.chord([523, 784], 0.04, { length: 0.07, volume: 0.1 });
    else if (name === 'handed' && this.ready(name, 0.5)) this.chord([392, 494, 587, 784, 988], 0.14, { length: 0.5, volume: 0.12, shape: 'sine' });
  }
}
