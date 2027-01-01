// Lamplighter: sound effects, all synthesised. Nothing is loaded.

class Sound extends Synth {
  play(name, n = 0) {
    if (!this.ctx || !this.on) return;
    const vary = 0.97 + Math.random() * 0.06;
    if (name === 'put') { this.tone(1500 * vary, { to: 1420, length: 0.16, volume: 0.09, shape: 'sine' }); this.hiss({ freq: 2400, length: 0.04, volume: 0.12, q: 3 }); }
    else if (name === 'turned') { this.hiss({ freq: 1800, to: 2600, length: 0.06, volume: 0.12, q: 5 }); this.tone(980 * vary, { length: 0.07, volume: 0.06, shape: 'sine' }); }
    else if (name === 'took') this.tone(760 * vary, { to: 420, length: 0.12, volume: 0.09, shape: 'sine' });
    else if (name === 'lit') {
      // Each lantern in a row rings a step higher.
      const note = 392 * [1, 1.125, 1.25, 1.5, 1.6667, 2][Math.min(n, 6) - 1 || 0];
      this.tone(note, { length: 0.9, volume: 0.15, shape: 'sine' });
      this.tone(note * 2.01, { length: 0.5, volume: 0.05, shape: 'sine' });
      this.hiss({ freq: 700, to: 2600, length: 0.18, volume: 0.06, q: 0.8 });
    } else if (name === 'woke') { this.tone(430 * vary, { to: 760, length: 0.13, volume: 0.09, shape: 'sawtooth' }); this.tone(760 * vary, { to: 370, at: 0.13, length: 0.28, volume: 0.09, shape: 'sawtooth' }); }
    else if (name === 'solved') [392, 494, 587, 784, 988, 1175].forEach((f, i) => this.tone(f, { at: 0.12 + i * 0.13, length: 1.6, volume: 0.12, shape: 'sine' }));
    else if (name === 'no') this.tone(190, { to: 150, length: 0.09, volume: 0.13, shape: 'triangle' });
  }
}
