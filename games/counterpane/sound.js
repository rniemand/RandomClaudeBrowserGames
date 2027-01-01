// Counterpane: sound effects, all synthesised. Nothing is loaded.

class Sound extends Synth {
  react(e) {
    const vary = 0.94 + Math.random() * 0.12;
    if (e.type === 'shot' && this.ready(FORMS[e.tower.form].attack, 0.07)) {
      const { attack } = FORMS[e.tower.form];
      if (attack === 'pin') this.hiss({ freq: 4200 * vary, to: 1800, length: 0.05, volume: 0.07, q: 3 });
      if (attack === 'lob') this.tone(260 * vary, { to: 420, length: 0.12, volume: 0.07, shape: 'sine' });
      if (attack === 'star') this.chord([1319 * vary, 1760 * vary], 0.04, { length: 0.18, volume: 0.03, shape: 'sine' });
    } else if (e.type === 'beam' && this.ready('beam', 0.09)) this.tone(880 * vary, { to: 620, length: 0.09, volume: 0.035, shape: 'sine' });
    else if (e.type === 'pulse' && this.ready('pulse', 0.12)) {
      // Music boxes play a slow tune of their own, one note a pulse.
      const tune = [784, 659, 523, 587, 659, 523, 440, 392];
      this.tone(tune[(this.bar = ((this.bar ?? -1) + 1) % tune.length)] * (e.nap ? 2 : 1), { length: 0.6, volume: 0.06, shape: 'sine' });
    } else if (e.type === 'splash' && this.ready('splash', 0.08)) this.hiss({ freq: 1100 * vary, to: 300, length: 0.18, volume: 0.14, q: 0.8 });
    else if (e.type === 'pop' && FOES[e.foe.type].boss) this.chord([262, 330, 392, 523, 659], 0.09, { length: 0.6, volume: 0.16 });
    else if (e.type === 'pop' && this.ready('pop', 0.05)) this.tone(420 * vary * (1.25 - FOES[e.foe.type].size), { to: 760 * vary, length: 0.07, volume: 0.09 });
    else if (e.type === 'leak' && this.ready('leak', 0.12)) this.tone(220, { to: 92, length: 0.35, volume: 0.24 });
    else if (e.type === 'place') this.chord([392, 523], 0.05, { length: 0.12, volume: 0.16 });
    else if (e.type === 'upgrade') this.chord([523, 659, 784], 0.06, { length: 0.18, volume: 0.14 });
    else if (e.type === 'sell') this.chord([523, 392], 0.06, { length: 0.12, volume: 0.14 });
    else if (e.type === 'wave') this.chord([196, 262], 0.14, { length: 0.4, volume: 0.15 });
    else if (e.type === 'boss' && this.ready('boss', 1)) this.chord([98, 104, 92], 0.25, { length: 0.8, volume: 0.24, shape: 'sawtooth' });
    else if (e.type === 'cleared' && this.ready('cleared', 0.4)) this.chord([523, 659, 784], 0.1, { length: 0.35, volume: 0.1 });
    else if (e.type === 'won') this.chord([392, 523, 659, 784, 1047, 1319], 0.16, { length: 0.9, volume: 0.16 });
    else if (e.type === 'lost') this.chord([392, 330, 262, 196], 0.24, { length: 0.7, volume: 0.16 });
    else if (e.type === 'no' && this.ready('no', 0.1)) this.tone(160, { to: 130, length: 0.1, volume: 0.12 });
  }
}
