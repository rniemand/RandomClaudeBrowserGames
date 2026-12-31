// The sounds of Rest in Paint. Nothing frightening: pops, splats, yawns and snores.
class Sound extends Synth {
  play(name, how = 0) {
    const r = 0.92 + Math.random() * 0.16;
    if (name === 'fire') {
      const [gap, low, long, loud] = { dabber: [0.05, 900, 0.07, 0.3], rattler: [0.04, 1200, 0.05, 0.22], spreader: [0.1, 480, 0.16, 0.45], longshot: [0.1, 1700, 0.2, 0.34], lobber: [0.1, 300, 0.2, 0.42], rainbow: [0.05, 1500, 0.045, 0.17] }[how];
      if (!this.ready('fire', gap)) return;
      this.hiss({ freq: low * r * 1.6, to: low * 0.5, length: long, volume: loud, q: 0.8 });
      this.tone(low * 0.32 * r, { to: low * 0.12, length: long * 0.9, volume: loud * 0.6 });
    }
    if (name === 'hit' && this.ready('hit', 0.04)) { this.hiss({ freq: 700 * r, to: 260, length: 0.07, volume: 0.26, q: 1.4 }); this.tone(230 * r, { to: 110, length: 0.06, volume: 0.13, shape: 'sine' }); }
    if (name === 'head' && this.ready('head', 0.05)) { this.hiss({ freq: 900 * r, to: 300, length: 0.08, volume: 0.26 }); this.tone(1250, { to: 1500, length: 0.07, volume: 0.12, shape: 'sine' }); }
    if (name === 'clang' && this.ready('clang', 0.05)) { this.tone(820 * r, { length: 0.22, volume: 0.12, shape: 'square' }); this.tone(1310 * r, { length: 0.3, volume: 0.08 }); }
    if (name === 'splat' && this.ready('splat', 0.06)) this.hiss({ freq: 500 * r, to: 220, length: 0.06, volume: 0.1 });
    if (name === 'rest' && this.ready('rest', 0.07)) { this.tone(260 * r, { to: 120, length: 0.4, volume: 0.13, shape: 'sine' }); this.tone([523, 587, 659, 784, 880, 988, 1047][Math.min(6, how)], { at: 0.03, length: 0.13, volume: 0.13 }); }
    if (name === 'splosh' && this.ready('splosh', 0.08)) { this.hiss({ freq: 900, to: 90, length: 0.55, volume: how ? 0.6 : 0.35, type: 'lowpass' }); this.tone(130, { to: 45, length: 0.35, volume: how ? 0.4 : 0.22, shape: 'sine' }); }
    if (name === 'throw' && this.ready('throw')) this.hiss({ freq: 400, to: 1300, length: 0.2, volume: 0.15 });
    if (name === 'reload' && this.ready('reload')) { for (let i = 0; i < 9; i++) this.tone(1500 + Math.random() * 900, { at: 0.12 + i * how / 13, length: 0.03, volume: 0.05 }); this.hiss({ freq: 1800, at: 0.02, length: 0.05, volume: 0.13 }); }
    if (name === 'loaded' && this.ready('loaded')) { this.hiss({ freq: 2400, length: 0.04, volume: 0.2 }); this.tone(420, { to: 620, length: 0.07, volume: 0.1 }); }
    if (name === 'swap' && this.ready('swap', 0.05)) this.hiss({ freq: 1500, to: 2400, length: 0.07, volume: 0.13 });
    if (name === 'hug' && this.ready('hug')) { this.tone(220, { to: 90, length: 0.3, volume: 0.3, shape: 'sine' }); this.hiss({ freq: 350, to: 150, length: 0.2, volume: 0.3 }); }
    if (name === 'bubble' && this.ready('bubble')) this.chord([700, 1100, 900, 1400], 0.03, { length: 0.05, volume: 0.15 });
    if (name === 'lost' && this.ready('lost')) this.chord([392, 330, 294, 220], 0.2, { length: 0.4, volume: 0.16 });
    if (name === 'groan' && this.ready('groan', 1.6)) {
      // A yawn more than a groan.
      const f = 95 + Math.random() * 60;
      this.tone(f, { to: f * 1.35, length: 0.45, volume: 0.06, shape: 'sawtooth' });
      this.tone(f * 1.35, { to: f * 0.7, at: 0.4, length: 0.8, volume: 0.06, shape: 'sawtooth' });
    }
    if (name === 'warn' && this.ready('warn', 0.3)) this.chord([330, 415], 0.09, { length: 0.14, volume: 0.13 });
    if (name === 'heal' && this.ready('heal')) this.chord([523, 659, 784], 0.07, { length: 0.16, volume: 0.15 });
    if (name === 'coin' && this.ready('coin')) this.chord([988, 1319], 0.06, { length: 0.14, volume: 0.13 });
    if (name === 'rainbow' && this.ready('rainbow')) this.chord([523, 587, 659, 784, 880, 1047, 1319], 0.055, { length: 0.2, volume: 0.14 });
    if (name === 'wave' && this.ready('wave')) this.chord([196, 262, 330], 0.13, { length: 0.35, volume: 0.17 });
    if (name === 'boss' && this.ready('boss')) this.chord([147, 139, 147, 196], 0.2, { length: 0.4, volume: 0.24, shape: 'sawtooth' });
    if (name === 'clear' && this.ready('clear')) this.chord([523, 659, 784, 1047, 784, 1047], 0.1, { length: 0.28, volume: 0.17 });
    if (name === 'medal' && this.ready('medal')) this.chord([784, 988, 1175, 1568], 0.08, { length: 0.3, volume: 0.13 });
    if (name === 'buy' && this.ready('buy', 0.04)) this.chord([660, 990], 0.05, { length: 0.1, volume: 0.14 });
    if (name === 'dawn' && this.ready('dawn')) [262, 330, 392, 523, 659, 784, 1047].forEach((f, i) => this.tone(f, { at: i * 0.22, length: 1.6, volume: 0.13, shape: 'sine' }));
  }
}
