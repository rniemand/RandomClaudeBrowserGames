// The sounds of As Advertised, all made on the spot.
class Sound extends Synth {
  play(name, e = {}) {
    if (name === 'shot') {
      if (this.ready('shot', 0.075)) this.hiss({ freq: 1500 + e.gun * 260, to: 380, length: 0.06, volume: 0.09 + Math.min(0.07, e.count / 4000), q: 0.8 });
    } else if (name === 'dead') {
      if (this.ready('dead', 0.045)) this.tone(500 + Math.random() * 500, { to: 210, length: 0.06, volume: 0.07, shape: 'square' });
    } else if (name === 'clang') {
      if (this.ready('clang', 0.07)) this.tone(900 + Math.random() * 200, { to: 640, length: 0.05, volume: 0.06, shape: 'square' });
    } else if (name === 'sign') {
      if (!e.good) {
        if (this.ready('bad', 0.1)) this.chord([220, 165], 0.09, { length: 0.22, volume: 0.22, shape: 'sawtooth' });
      } else if (e.op === 'gun') this.ready('gun') && this.chord([330, 440, 660, 880], 0.06, { length: 0.16, volume: 0.2, shape: 'square' });
      else if (this.ready('good', 0.05)) {
        // Climbs while signs come quickly one after another.
        const now = this.ctx.currentTime;
        this.run = now - (this.heard ?? 0) < 1.6 ? Math.min(14, (this.run ?? -1) + 1) : 0;
        this.heard = now;
        const freq = 440 * 2 ** ([0, 2, 4, 7, 9][this.run % 5] / 12 + Math.floor(this.run / 5));
        this.chord(e.change >= 50 ? [freq, freq * 1.25, freq * 1.5] : [freq, freq * 1.5], 0.05, { length: 0.14, volume: 0.17 });
      }
    } else if (name === 'bite') {
      if (this.ready('bite', 0.09)) this.tone(190, { to: 90, length: 0.12, volume: 0.2, shape: 'sawtooth' });
    } else if (name === 'door') {
      if (this.ready('door')) {
        this.hiss({ freq: 900, to: 90, length: 0.6, volume: 0.6, type: 'lowpass' });
        this.chord([392, 523, 659, 784], 0.07, { at: 0.12, length: 0.24, volume: 0.2 });
      }
    } else if (name === 'boss') {
      if (this.ready('boss')) this.chord([110, 104, 98], 0.24, { length: 0.5, volume: 0.34, shape: 'sawtooth' });
    } else if (name === 'slam') {
      if (this.ready('slam', 0.05)) this.hiss({ freq: 420, to: 50, length: 0.45, volume: 0.7, type: 'lowpass' });
    } else if (name === 'won') {
      if (this.ready('won')) {
        this.hiss({ freq: 1200, to: 60, length: 1, volume: 0.6, type: 'lowpass' });
        this.chord([523, 659, 784, 1047, 1319], 0.11, { at: 0.3, length: 0.35, volume: 0.24 });
      }
    } else if (name === 'lost') {
      if (this.ready('lost')) this.chord([311, 294, 277, 233], 0.24, { length: 0.34, volume: 0.24, shape: 'sawtooth' });
    } else if (name === 'buy') {
      if (this.ready('buy', 0.04)) this.chord([659, 988], 0.06, { length: 0.14, volume: 0.18 });
    }
  }
}
