// The game's sounds, all synthesised.

class Sounds extends Synth {
  play(name) {
    if (!this.ready(name, 0.05)) return;
    if (name === 'place') this.tone(420, { to: 620, length: 0.06, volume: 0.12 });
    else if (name === 'remove') this.tone(480, { to: 260, length: 0.08, volume: 0.1 });
    else if (name === 'click') this.hiss({ freq: 2600, length: 0.03, volume: 0.25 });
    else if (name === 'on') this.chord([392, 523, 659], 0.05, { length: 0.14, volume: 0.1 });
    else if (name === 'step') this.hiss({ freq: 300, length: 0.06, volume: 0.3, type: 'lowpass' });
    else if (name === 'ok') this.chord([587, 880], 0.08, { length: 0.15, volume: 0.12, shape: 'sine' });
    else if (name === 'no') this.chord([262, 233, 208], 0.13, { length: 0.2, volume: 0.13 });
    else if (name === 'zap') for (let i = 0; i < 5; i++) this.hiss({ freq: 3200 - i * 300, at: i * 0.05, length: 0.04, volume: 0.22 });
    else if (name === 'scream') {
      // A silly slide whistle rather than a real scream.
      this.tone(420, { to: 1500, length: 0.35, volume: 0.16, shape: 'sine' });
      this.tone(1500, { to: 500, at: 0.35, length: 0.6, volume: 0.14, shape: 'sine' });
      this.chord([523, 659, 784, 1047], 0.09, { at: 0.8, length: 0.2, volume: 0.1 });
    }
  }
}
