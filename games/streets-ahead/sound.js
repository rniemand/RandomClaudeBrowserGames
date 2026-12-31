// The sounds, and a march of its own that gains instruments as the parade gets longer. Needs shared/sound.js.

// Half tones above G, one for each eighth note. Eight bars.
const TUNE = [
  0, , 0, 2, 4, , 4, , 7, , 4, , 0, , , ,
  2, , 2, 4, 5, , 4, , 2, , -1, , -5, , , ,
  0, , 4, , 7, , 7, 9, 12, , 9, , 7, , 4, ,
  5, , 4, , 2, , -1, , 0, , -5, , 0, , , ,
];
const BASS = [0, 0, -5, -5, 0, 5, -5, 0];
const pitch = half => 392 * 2 ** (half / 12);

class Band extends Synth {
  music = true;
  note = 0;
  wait = 0;

  play(name, much = 0) {
    if (!this.ready(name, 0.05)) return;
    if (name === 'lay') { this.hiss({ freq: 900, to: 300, length: 0.07, volume: 0.35 }); this.tone(190, { to: 120, length: 0.09, volume: 0.25 }); }
    else if (name === 'dig') { for (const at of [0, 0.13, 0.26]) this.hiss({ freq: 1800, to: 500, length: 0.1, volume: 0.3, at }); }
    else if (name === 'no') this.tone(170, { to: 120, length: 0.12, volume: 0.15, shape: 'square' });
    else if (name === 'step') this.tone(pitch([0, 2, 4, 7, 9][much % 5]), { length: 0.12, volume: 0.1 });
    else if (name === 'crowd') { this.hiss({ freq: 900, to: 1700, length: 0.6, volume: 0.25, q: 0.6 }); this.chord([784, 988, 1175], 0.06, { length: 0.2, volume: 0.1 }); }
    else if (name === 'crossing') { this.hiss({ freq: 6000, length: 0.5, volume: 0.25, type: 'highpass' }); this.chord([587, 784, 988, 1175], 0.07, { length: 0.25, volume: 0.15 }); }
    else if (name === 'goal') this.chord([392, 494, 587, 784], 0.1, { length: 0.35, volume: 0.17, shape: 'sawtooth' });
    else if (name === 'low') this.chord([880, 880], 0.12, { length: 0.07, volume: 0.13 });
    else if (name === 'quick') { this.tone(1900, { to: 2100, length: 0.16, volume: 0.13 }); this.tone(1900, { to: 2200, length: 0.4, volume: 0.13, at: 0.22 }); }
    else if (name === 'won') { this.chord([392, 494, 587, 784, 988], 0.12, { length: 0.5, volume: 0.17, shape: 'sawtooth' }); this.hiss({ freq: 1000, to: 1600, length: 1.6, volume: 0.25, q: 0.5, at: 0.4 }); }
    else if (name === 'lost') { this.chord([294, 277, 262], 0.22, { length: 0.25, volume: 0.15, shape: 'sawtooth' }); this.tone(247, { to: 175, length: 0.8, volume: 0.15, shape: 'sawtooth', at: 0.66 }); }
  }

  // Call every frame while the parade walks.
  march(dt, { quick, length, goal }) {
    if (!this.ctx || !this.on || !this.music) return;
    this.wait -= dt;
    if (this.wait > 0) return;
    this.wait = Math.max(0, this.wait + (quick ? 0.15 : 0.25));
    const i = this.note++ % TUNE.length, beat = i % 8;
    if (beat % 2 === 0) this.tone(beat % 4 ? 120 : 85, { to: 50, length: 0.1, volume: beat % 4 ? 0.12 : 0.22 });
    if (beat % 4 === 2 || beat === 7) this.hiss({ freq: 3200, length: 0.05, volume: 0.07, type: 'highpass' });
    if (length >= 3 && beat % 4 === 0) this.tone(pitch(BASS[i >> 3] - 24 + (beat ? 7 : 0)), { length: 0.22, volume: 0.13 });
    if (length >= 5 && TUNE[i] !== undefined) {
      this.tone(pitch(TUNE[i]), { length: 0.22, volume: 0.055, shape: 'square' });
      if (length >= goal) this.tone(pitch(TUNE[i] + 12), { length: 0.18, volume: 0.06 });
    }
  }
}
