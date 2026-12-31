// The sounds of Fare Fight, and a small tune that plays while driving out.

const THROWS = {
  planes: s => s.hiss({ freq: 2600, to: 4200, length: 0.1, volume: 0.05 }), bands: s => s.tone(620, { to: 260, length: 0.05, volume: 0.05, shape: 'triangle' }), crayons: s => s.hiss({ freq: 1500, to: 2600, length: 0.07, volume: 0.07 }),
  glue: s => s.tone(210, { to: 420, length: 0.12, volume: 0.07, shape: 'sine' }), apple: s => s.tone(300, { to: 150, length: 0.08, volume: 0.08 }), peas: s => s.hiss({ freq: 900, to: 1900, length: 0.09, volume: 0.09 }),
  custard: s => s.tone(260, { to: 520, length: 0.13, volume: 0.06, shape: 'sine' }), banana: s => s.tone(480, { to: 360, length: 0.07, volume: 0.05, shape: 'sine' }), dodgeball: s => s.tone(190, { to: 95, length: 0.11, volume: 0.13, shape: 'sine' }),
  disc: s => s.hiss({ freq: 1100, to: 2300, length: 0.2, volume: 0.05 }), rope: s => s.hiss({ freq: 700, to: 1700, length: 0.13, volume: 0.08 }), yoyo: s => s.tone(420, { to: 760, length: 0.1, volume: 0.05 }),
  sign: s => s.tone(170, { to: 120, length: 0.12, volume: 0.13, shape: 'square' }), horn: s => { s.tone(392, { length: 0.22, volume: 0.05, shape: 'sawtooth' }); s.tone(494, { length: 0.22, volume: 0.05, shape: 'sawtooth' }); },
  tyre: s => s.tone(110, { to: 70, length: 0.22, volume: 0.14 }), recorder: s => s.tone([784, 880, 988, 1175][Math.floor(Math.random() * 4)], { length: 0.13, volume: 0.045, shape: 'sine' }), triangle: s => { s.tone(2093, { length: 0.4, volume: 0.04, shape: 'sine' }); s.tone(3140, { length: 0.3, volume: 0.02, shape: 'sine' }); },
  drum: s => { s.tone(130, { to: 55, length: 0.2, volume: 0.22, shape: 'sine' }); s.hiss({ freq: 1800, length: 0.05, volume: 0.06 }); }, tuba: s => s.tone(87, { to: 82, length: 0.32, volume: 0.13, shape: 'sawtooth' }),
};
class Sound extends Synth {
  play(name, n = 0) {
    // Before the first press there is no sound yet.
    if (!this.ctx || !this.on) return;
    const go = gap => this.ready(name, gap);
    if (name === 'throw') { if (this.ready(`throw ${n}`, 0.09)) THROWS[n]?.(this); }
    else if (name === 'hit') { if (go(0.05)) this.hiss({ freq: 1000 + Math.random() * 500, to: 500, length: 0.04, volume: 0.05 }); }
    else if (name === 'crit') { if (go(0.08)) this.tone(980, { to: 1400, length: 0.07, volume: 0.05 }); }
    else if (name === 'beat') { if (go(0.045)) this.tone(340 + Math.random() * 160, { to: 760, length: 0.08, volume: 0.07, shape: 'sine' }); }
    else if (name === 'splat') { if (go(0.08)) this.hiss({ freq: 700, to: 200, length: 0.16, volume: 0.16, type: 'lowpass' }); }
    else if (name === 'ticket') { if (go(0.04)) { this.pitch = this.ctx.currentTime - (this.ticketAt ?? 0) < 0.5 ? Math.min(12, (this.pitch ?? 0) + 1) : 0; this.ticketAt = this.ctx.currentTime; this.tone(660 * 2 ** (this.pitch / 12), { length: 0.07, volume: 0.06 }); } }
    else if (name === 'take') this.chord([523, 659, 784], 0.05, { length: 0.12, volume: 0.1 });
    else if (name === 'bang') { if (go(0.13)) { this.tone(125, { to: 70, length: 0.12, volume: 0.2, shape: 'square' }); this.hiss({ freq: 420, to: 200, length: 0.08, volume: 0.13 }); } }
    else if (name === 'ouch') { if (go(0.1)) this.tone(300, { to: 130, length: 0.18, volume: 0.17, shape: 'sawtooth' }); }
    else if (name === 'dodge') { if (go(0.1)) this.hiss({ freq: 900, to: 3000, length: 0.12, volume: 0.09 }); }
    else if (name === 'down') this.chord([392, 330, 262, 196], 0.12, { length: 0.18, volume: 0.15 });
    else if (name === 'up') this.chord([262, 392, 523], 0.07, { length: 0.12, volume: 0.12 });
    else if (name === 'child') this.chord([784, 988], 0.13, { length: 0.14, volume: 0.09, shape: 'sine' });
    else if (name === 'fetch') this.chord([659, 880], 0.07, { length: 0.1, volume: 0.1 });
    else if (name === 'board') this.chord([523, 659, 784, 1047], 0.07, { length: 0.16, volume: 0.12 });
    else if (name === 'level') this.chord([440, 554, 659, 880], 0.06, { length: 0.2, volume: 0.1, shape: 'sine' });
    else if (name === 'fuse') for (let i = 0; i < 6; i++) this.tone(1500, { at: i * 0.5, length: 0.05, volume: 0.07, shape: 'square' });
    else if (name === 'alarm') for (let i = 0; i < 8; i++) this.tone(i % 2 ? 1900 : 1500, { at: i * 0.05, length: 0.05, volume: 0.13, shape: 'square' });
    else if (name === 'honk') for (const at of [0, 0.22]) for (const f of [349, 440]) this.tone(f, { at, length: at ? 0.35 : 0.16, volume: 0.1, shape: 'sawtooth' });
    else if (name === 'boss') this.chord([98, 98, 98, 78], 0.24, { length: 0.3, volume: 0.24, shape: 'sawtooth' });
    else if (name === 'trick') { if (go(0.3)) this.tone(180, { to: 420, length: 0.4, volume: 0.09, shape: 'sawtooth' }); }
    else if (name === 'slam') { this.tone(90, { to: 36, length: 0.4, volume: 0.35, shape: 'sine' }); this.hiss({ freq: 500, to: 90, length: 0.35, volume: 0.25, type: 'lowpass' }); }
    else if (name === 'note') { if (go(0.1)) this.chord([233, 277, 370], 0, { length: 0.3, volume: 0.07, shape: 'sawtooth' }); }
    else if (name === 'spit') { if (go(0.1)) this.tone(700, { to: 300, length: 0.1, volume: 0.05, shape: 'sine' }); }
    else if (name === 'bell') { for (let i = 0; i < 9; i++) this.tone(i % 2 ? 1568 : 1319, { at: i * 0.07, length: 0.12, volume: 0.09 }); }
    else if (name === 'start') { this.play('honk'); this.chord([392, 392, 440, 494, 392], 0.13, { at: 0.55, length: 0.13, volume: 0.09 }); }
    else if (name === 'buy') this.chord([880, 1175], 0.06, { length: 0.1, volume: 0.1 });
    else if (name === 'combine') this.chord([523, 784, 1047, 1568], 0.06, { length: 0.18, volume: 0.11 });
    else if (name === 'roll') { for (let i = 0; i < 4; i++) this.hiss({ freq: 1400 + i * 300, at: i * 0.035, length: 0.03, volume: 0.09 }); }
    else if (name === 'no') this.tone(200, { to: 150, length: 0.12, volume: 0.1, shape: 'square' });
    else if (name === 'tap') this.tone(520, { length: 0.05, volume: 0.06 });
    else if (name === 'over') this.chord([392, 349, 311, 262, 196], 0.2, { length: 0.3, volume: 0.17 });
    else if (name === 'won') { this.chord([523, 523, 523, 698, 880, 784, 698, 880, 1047], 0.14, { length: 0.24, volume: 0.15 }); }
    else if (name === 'badge') this.chord([784, 988, 1175, 1568], 0.08, { length: 0.25, volume: 0.1, shape: 'sine' });
  }
}
