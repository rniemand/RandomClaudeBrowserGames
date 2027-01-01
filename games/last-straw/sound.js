// The sounds of The Last Straw.
class Sound extends Synth {
  // `n` is the tool for 'dig', and how far along for others.
  play(name, n = 0) {
    const w = 0.88 + Math.random() * 0.24;
    if (name === 'dig') {
      if (n < 3) { if (this.ready('dig', 0.2)) { this.hiss({ freq: 2600 * w, to: 5200, length: 0.16, volume: 0.13, q: 0.6 }); this.hiss({ freq: 1500 * w, to: 700, at: 0.1, length: 0.16, volume: 0.09, q: 0.7 }); } }
      else if (this.ready('dig', 0.12)) {
        this.hiss({ freq: 3400 * w, length: 0.15, volume: 0.05, q: 0.6 });
        if (n === 3) this.tone(150 * w, { length: 0.16, volume: 0.045, shape: 'sawtooth' });
        if (n === 4) this.tone(310, { to: 318, length: 0.16, volume: 0.035, shape: 'sawtooth' });
        if (n === 5) this.hiss({ freq: 260, to: 420, length: 0.2, volume: 0.24, type: 'lowpass' });
        if (n === 6) this.hiss({ freq: 500 * w, to: 1100 * w, length: 0.22, volume: 0.14, q: 3 });
        if (n === 7) this.tone(520 + Math.sin(performance.now() / 90) * 160, { to: 700, length: 0.16, volume: 0.05, shape: 'sine' });
      }
    } else if (name === 'bale' && this.ready(name, 0.15)) { this.tone(110, { to: 55, length: 0.16, volume: 0.25, shape: 'sine' }); this.hiss({ freq: 900, to: 300, length: 0.1, volume: 0.1 }); this.tone(880, { at: 0.1, length: 0.1, volume: 0.05 }); }
    else if (name === 'itch' && this.ready(name, 1)) for (let i = 0; i < 3; i++) this.tone(300 + i * 70, { to: 430 + i * 110, at: i * 0.24, length: 0.17, volume: 0.13, shape: 'sawtooth' });
    else if (name === 'sneeze' && this.ready(name, 0.4)) { this.tone(260, { to: 620, length: 0.24, volume: 0.15, shape: 'sawtooth' }); this.hiss({ freq: 3200, to: 500, at: 0.24, length: 0.55, volume: 0.5, q: 0.5 }); this.tone(520, { to: 110, at: 0.24, length: 0.4, volume: 0.28, shape: 'sawtooth' }); }
    else if (name === 'sniff' && this.ready(name, 0.4)) { for (let i = 0; i < 3; i++) this.hiss({ freq: 700, to: 1500, at: i * 0.15, length: 0.09, volume: 0.14, q: 2 }); this.tone(170, { to: 120, at: 0.55, length: 0.22, volume: 0.2, shape: 'sawtooth' }); }
    else if (name === 'egg' && this.ready(name, 0.1)) this.chord([784, 988, 1175, 1568], 0.06, { length: 0.2, volume: 0.12 });
    else if (name === 'find' && this.ready(name, 0.3)) this.chord([659, 659, 988, 1319], 0.11, { length: 0.25, volume: 0.14 });
    else if (name === 'wake' && this.ready(name, 0.3)) this.chord([392, 523, 659, 523, 784], 0.12, { length: 0.2, volume: 0.15 });
    else if (name === 'glint' && this.ready(name, 0.5)) this.chord([1568, 2093, 2637, 3136], 0.08, { length: 0.5, volume: 0.08, shape: 'sine' });
    else if (name === 'needle' && this.ready(name, 0.5)) this.chord([523, 523, 523, 659, 784, 659, 784, 1047], 0.13, { length: 0.32, volume: 0.17 });
    else if (name === 'cleared' && this.ready(name, 0.5)) this.chord([392, 494, 587, 784, 988, 1175, 1568], 0.09, { length: 0.3, volume: 0.14 });
    else if (name === 'buy' && this.ready(name, 0.05)) this.chord([523, 784, 1047], 0.05, { length: 0.14, volume: 0.13 });
    else if (name === 'no' && this.ready(name, 0.1)) this.tone(220, { to: 160, length: 0.14, volume: 0.12 });
    else if (name === 'jump' && this.ready(name, 0.1)) this.tone(220, { to: 520, length: 0.18, volume: 0.1, shape: 'sine' });
    else if (name === 'land' && this.ready(name, 0.1)) this.hiss({ freq: 1400, to: 400, length: 0.2, volume: 0.16, q: 0.5 });
    else if (name === 'rocket' && this.ready(name, 2)) this.hiss({ freq: 90, to: 500, length: 5, volume: 0.6, type: 'lowpass' });
  }
}
