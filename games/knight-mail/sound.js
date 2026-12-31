// All sounds are synthesised. The tune is an original gallop that speeds up with the knight.
class Sound extends Synth {
  play(type, e = {}) {
    if (!this.ready(type, type === 'stamp' ? 0.03 : 0.05)) return;
    if (type === 'jump') this.tone(e.again ? 420 : 300, { to: e.again ? 840 : 600, length: 0.13, volume: 0.14 });
    else if (type === 'slide') this.hiss({ freq: 900, to: 400, length: 0.32, volume: 0.16 });
    else if (type === 'plunge') this.tone(700, { to: 180, length: 0.14, volume: 0.14 });
    else if (type === 'strike') this.hiss({ freq: 1800, to: 4200, length: 0.1, volume: 0.16 });
    else if (type === 'clang') this.chord([1240, 1870, 2650], 0.004, { length: 0.3, volume: 0.09, shape: 'square' });
    else if (type === 'stamp') this.tone(1050 + (this.run = ((this.run ?? 0) + 1) % 6) * 90, { length: 0.07, volume: 0.09 });
    else if (type === 'beat') {
      if (e.kind === 'barrels') this.hiss({ freq: 500, to: 160, length: 0.25, volume: 0.4, type: 'lowpass' });
      else if (THINGS[e.kind].letter) this.chord([784, 1175], 0.06, { length: 0.14, volume: 0.15 });
      else { this.tone(240, { to: 80, length: 0.14, volume: 0.32 }); this.hiss({ freq: 1100, to: 500, length: 0.08, volume: 0.25 }); }
      if (e.first) { this.tone(130, { to: 60, at: 0.06, length: 0.12, volume: 0.4 }); this.chord([988, 1319], 0.05, { at: 0.08, length: 0.16, volume: 0.13 }); }
    } else if (type === 'return') this.chord([1500, 900], 0.04, { length: 0.1, volume: 0.15, shape: 'square' });
    else if (type === 'shoot') this.tone(520, { to: 260, length: 0.1, volume: 0.13, shape: 'sawtooth' });
    else if (type === 'thump') this.hiss({ freq: 260, to: 60, length: 0.4, volume: 0.7, type: 'lowpass' });
    else if (type === 'hurt') { this.tone(330, { to: 90, length: 0.32, volume: 0.28, shape: 'sawtooth' }); this.hiss({ freq: 700, to: 200, length: 0.2, volume: 0.3 }); }
    else if (type === 'blocked') this.chord([620, 930], 0.02, { length: 0.3, volume: 0.16, shape: 'square' });
    else if (type === 'heal' || type === 'guard') this.chord([523, 659, 784], 0.07, { length: 0.2, volume: 0.15 });
    else if (type === 'road') this.chord([392, 523, 659], 0.08, { length: 0.18, volume: 0.14 });
    else if (type === 'challenge') this.chord([196, 196, 196, 262], 0.16, { length: 0.22, volume: 0.24, shape: 'sawtooth' });
    else if (type === 'wind') this.tone({ high: 880, low: 330, thrust: 587 }[e.stroke], { length: 0.12, volume: 0.17, shape: 'square' });
    else if (type === 'stroke') { if (e.right) this.chord([1100, 1650], 0.01, { length: 0.16, volume: 0.13, shape: 'square' }); }
    else if (type === 'open') this.chord([659, 988], 0.09, { length: 0.16, volume: 0.17 });
    else if (type === 'won') this.chord([523, 659, 784, 1047, 1319], 0.09, { length: 0.3, volume: 0.18 });
    else if (type === 'over') this.chord([392, 330, 262, 196], 0.17, { at: 0.2, length: 0.3, volume: 0.17 });
    else if (type === 'buy') this.chord([784, 988, 1319], 0.06, { length: 0.16, volume: 0.16 });
    else if (type === 'slow') this.tone(900, { to: 300, length: 0.5, volume: 0.1 });
  }
  tune(dt, speed, duel) {
    this.wait = (this.wait ?? 0) - dt;
    if (this.wait > 0 || !this.ready('tune')) return;
    this.wait = 0.98 / speed;
    const n = (this.beat = ((this.beat ?? -1) + 1) % 64), bar = n >> 3;
    const root = [147, 147, 175, 131, 147, 196, 131, 147][bar] * (duel ? 0.84 : 1);
    if (n % 4 !== 1) this.tone(root * (n % 4 === 0 ? 1 : 1.5), { length: 0.09, volume: 0.09 });
    if (n % 8 === 4) this.hiss({ freq: 2500, length: 0.04, volume: 0.06 });
    const note = [2, 0, 3, 4, 0, 3, 2, 0, 4, 0, 3, 2, 0, 0, 0, 0, 2, 0, 3, 4, 0, 6, 5, 0, 4, 3, 2, 0, 2, 0, 0, 0][n % 32];
    if (note) this.tone(root * 2 * [0, 1, 1.189, 1.335, 1.498, 1.782, 2][note], { length: 0.13, volume: 0.055, shape: 'square' });
  }
}
