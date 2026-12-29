// Branch Line: its sounds. Uses shared/sound.js.

class Sound extends Synth {
  play(name) {
    if (name === 'points' && this.ready('points', 0.05)) {
      this.hiss({ freq: 1700, to: 700, length: 0.05, volume: 0.4, q: 2 });
      this.tone(180, { to: 120, at: 0.05, length: 0.08, volume: 0.25, shape: 'square' });
    } else if (name === 'wait' && this.ready('wait', 0.1)) this.tone(300, { length: 0.06, volume: 0.12 });
    else if (name === 'stop' && this.ready('signal', 0.05)) this.chord([392, 294], 0.05, { length: 0.1, volume: 0.18 });
    else if (name === 'go' && this.ready('signal', 0.05)) this.chord([392, 587], 0.05, { length: 0.1, volume: 0.18 });
    else if (name === 'due' && this.ready('due', 0.3)) this.tone(1760, { length: 0.35, volume: 0.07, shape: 'sine' });
    else if (name === 'out' && this.ready('out', 0.4)) for (const f of [622, 740, 932]) this.tone(f, { to: f * 0.985, length: 0.3, volume: 0.05 });
    else if (name === 'home' && this.ready('home', 0.1)) this.chord([659, 880, 1047], 0.07, { length: 0.2, volume: 0.13 });
    else if (name === 'late' && this.ready('home', 0.1)) this.chord([523, 494], 0.1, { length: 0.18, volume: 0.11 });
    else if (name === 'warn' && this.ready('warn', 1.2)) for (const at of [0, 0.22]) for (const f of [932, 1175]) this.tone(f, { at, length: 0.16, volume: 0.08, shape: 'square' });
    else if (name === 'bump' && this.ready('bump', 0.2)) {
      this.hiss({ freq: 500, to: 90, length: 0.5, volume: 0.8, type: 'lowpass' });
      this.hiss({ freq: 3200, to: 900, at: 0.1, length: 1.3, volume: 0.16, q: 0.6 });
      this.tone(110, { to: 50, length: 0.3, volume: 0.35 });
    } else if (name === 'wrong' && this.ready('wrong', 0.2)) this.chord([330, 262, 208], 0.13, { length: 0.22, volume: 0.15, shape: 'square' });
    else if (name === 'done' && this.ready('done')) this.chord([523, 659, 784, 1047, 1319], 0.1, { length: 0.35, volume: 0.15 });
    else if (name === 'closed' && this.ready('closed')) this.chord([392, 330, 262, 196], 0.18, { length: 0.35, volume: 0.15 });
  }
}
