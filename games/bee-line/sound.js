// The sounds of Bee Line, all made on the spot, and a small tune.
const CHORDS = [[0, 4, 7, 11], [-3, 0, 4, 7], [5, 9, 12, 16], [7, 11, 14, 17]];
const PLUCKS = [0, 2, 1, 3, 2, 1, 3, 2];

class Sound extends Synth {
  constructor() {
    super();
    this.beat = 0;
    this.pause = 0;
  }
  // Called every frame while flying.
  tune(dt, fast) {
    this.pause -= dt;
    if (this.pause > 0) return;
    this.pause = fast ? 0.17 : 0.235;
    if (!this.ready('tune')) return;
    const n = this.beat++, chord = CHORDS[(n >> 4) % 4], base = fast ? 196 : 262;
    const pitch = step => base * 2 ** (step / 12);
    if (n % 8 !== 7) this.tone(pitch(chord[PLUCKS[n % 8]] + (n % 32 > 23 ? 12 : 0)), { length: 0.22, volume: 0.045 });
    if (n % 8 === 0) this.tone(pitch(chord[0] - 12), { length: 0.5, volume: 0.09, shape: 'sine' });
    if (n % 4 === 2) this.hiss({ freq: 6000, length: 0.03, volume: 0.02 });
  }
  play(name, e = {}) {
    if (name === 'join') {
      if (!this.ready('join', 0.045)) return;
      const now = this.ctx.currentTime;
      this.climb = now - (this.heard ?? 0) < 0.9 ? Math.min(14, (this.climb ?? -1) + 1) : 0;
      this.heard = now;
      const freq = 523 * 2 ** ([0, 2, 4, 7, 9][this.climb % 5] / 12 + Math.floor(this.climb / 5));
      this.tone(freq, { to: freq * 1.02, length: 0.12, volume: 0.15 });
    } else if (name === 'full' || name === 'open') {
      if (this.ready('full', 0.1)) this.chord([659, 784, 988, 1319], 0.055, { length: 0.2, volume: 0.16 });
    } else if (name === 'squash') {
      if (this.ready('squash', 0.04)) this.tone(e.kind === 'ant' ? 300 + Math.random() * 160 : 170, { to: e.kind === 'ant' ? 130 : 60, length: e.kind === 'ant' ? 0.05 : 0.2, volume: e.kind === 'ant' ? 0.08 : 0.24, shape: 'square' });
    } else if (name === 'fall') {
      if (this.ready('fall', 0.06)) this.tone(680, { to: 220, length: 0.16, volume: 0.16, shape: 'sawtooth' });
    } else if (name === 'clink') {
      if (this.ready('clink', 0.09)) this.tone(1900 + Math.random() * 300, { length: 0.04, volume: 0.05 });
    } else if (name === 'raid') {
      if (this.ready('raid', 0.12)) this.tone(150, { to: 95, length: 0.15, volume: 0.22, shape: 'square' });
    } else if (name === 'shape') {
      if (this.ready('shape')) this.tone(e.line ? 300 : 620, { to: e.line ? 760 : 330, length: 0.13, volume: 0.16, shape: 'sine' });
    } else if (name === 'lash') {
      if (this.ready('lash', 0.05)) this.hiss({ freq: 900, to: 110, length: 0.3, volume: 0.5, type: 'lowpass' });
    } else if (name === 'boss') {
      if (this.ready('boss')) this.chord([196, 185, 147], 0.2, { length: 0.4, volume: 0.28, shape: 'sawtooth' });
    } else if (name === 'done') {
      if (this.ready('done')) this.chord([523, 659, 784, 1047], 0.1, { length: 0.32, volume: 0.2 });
    } else if (name === 'lost') {
      if (this.ready('lost')) this.chord([392, 349, 311, 262], 0.2, { length: 0.35, volume: 0.2 });
    } else if (name === 'pick') {
      if (this.ready('pick')) this.chord([784, 1175], 0.07, { length: 0.18, volume: 0.18 });
    }
  }
}
