// The sounds of Dust Bunnies, on top of the shared Synth.
class Sound extends Synth {
  // Soft brushing, called often while somebody sweeps. `amount` is how much dust comes off.
  brush(amount) {
    if (this.ready('brush', 0.13)) this.hiss({ freq: 1500 + Math.random() * 900, to: 900, length: 0.16, volume: Math.min(0.09, 0.03 + amount * 0.004), q: 0.8 });
  }
  play(name) {
    const gap = { fluff: 0.05, stomp: 0.1, drop: 0.3 }[name] ?? 0.02;
    if (!this.ready(name, gap)) return;
    if (name === 'hop') this.tone(260, { to: 620, length: 0.16, volume: 0.13, shape: 'sine' });
    else if (name === 'stomp') { this.tone(130, { to: 50, length: 0.2, volume: 0.32, shape: 'sine' }); this.hiss({ freq: 500, to: 160, length: 0.22, volume: 0.2, type: 'lowpass' }); }
    else if (name === 'full') this.chord([440, 370, 294], 0.11, { length: 0.16, volume: 0.13 });
    else if (name === 'drop') { this.chord([523, 659, 784, 1047, 1319], 0.06, { length: 0.16, volume: 0.15 }); this.hiss({ freq: 400, to: 2400, length: 0.4, volume: 0.1 }); }
    else if (name === 'squeak') this.tone(900, { to: 1500, length: 0.1, volume: 0.09, shape: 'sine' });
    else if (name === 'fluff') { this.tone(1300, { to: 500, length: 0.15, volume: 0.15, shape: 'square' }); this.chord([784, 988, 1175], 0.05, { at: 0.1, length: 0.12, volume: 0.13 }); }
    else if (name === 'star') this.tone(1900, { to: 500, length: 1.3, volume: 0.08, shape: 'sine' });
    else if (name === 'landed') this.chord([1047, 1568], 0.08, { length: 0.3, volume: 0.13 });
    else if (name === 'zoom') this.chord([392, 523, 659, 784, 1047, 1319], 0.055, { length: 0.18, volume: 0.17 });
    else if (name === 'chest') this.chord([659, 831, 988], 0.09, { length: 0.25, volume: 0.13 });
    else if (name === 'hat' || name === 'gold') this.chord([523, 659, 784, 1047, 784, 1047, 1319], 0.09, { length: 0.26, volume: 0.17 });
    else if (name === 'buy') this.chord([659, 880, 1319], 0.07, { length: 0.2, volume: 0.17 });
    else if (name === 'blow') this.hiss({ freq: 300, to: 3000, length: 2.6, volume: 0.22, q: 0.6 });
    else if (name === 'done') this.chord([523, 523, 523, 698, 880, 784, 698, 880, 1047], 0.14, { length: 0.36, volume: 0.17 });
    else if (name === 'tap') this.tone(520, { to: 660, length: 0.06, volume: 0.08 });
  }
}
