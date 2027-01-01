// Undertow: sound effects, all synthesised. Nothing is loaded.

class Sound extends Synth {
  react(e) {
    if (!this.ctx || !this.on) return;
    const vary = 0.94 + Math.random() * 0.12;
    if (e.type === 'turn' || e.type === 'reroll') { if (this.ready('dice', 0.1)) for (let i = 0; i < 6; i++) this.hiss({ freq: 1500 + Math.random() * 1800, at: i * 0.055 + Math.random() * 0.03, length: 0.03, volume: 0.13, q: 4 }); }
    else if (e.type === 'station' || e.type === 'held') { if (this.ready('clunk', 0.04)) { this.tone(150 * vary, { to: 80, length: 0.09, volume: 0.2, shape: 'square' }); this.hiss({ freq: 2600, length: 0.03, volume: 0.08, q: 5 }); } }
    else if (e.type === 'hit' && this.ready('hit', 0.05)) {
      const heavy = Math.min(1, e.n / 25);
      this.tone(170 * vary, { to: 42, length: 0.2 + heavy * 0.35, volume: 0.2 + heavy * 0.2, shape: 'sine' });
      this.hiss({ freq: 700, to: 140, length: 0.16 + heavy * 0.3, volume: 0.12 + heavy * 0.12, type: 'lowpass' });
    } else if (e.type === 'brace' && this.ready('brace', 0.06)) this.chord([220 * vary, 331 * vary], 0.03, { length: 0.25, volume: 0.09 });
    else if (e.type === 'air' && e.n > 0 && this.ready('air', 0.1)) this.hiss({ freq: 900, to: 3200, length: 0.35, volume: 0.09, q: 0.7 });
    else if (e.type === 'mend' && e.n > 0 && this.ready('mend', 0.1)) this.chord([392, 494, 587], 0.05, { length: 0.2, volume: 0.1 });
    else if (e.type === 'bleed' && this.ready('bleed', 0.05)) this.hiss({ freq: 3400, to: 900, length: 0.14, volume: 0.12, q: 2 });
    else if (e.type === 'hurt' && this.ready('hurt', 0.05)) {
      if (e.n > 0) { this.tone(105 * vary, { to: 36, length: 0.4, volume: 0.36, shape: 'sawtooth' }); this.hiss({ freq: 420, to: 90, length: 0.35, volume: 0.2, type: 'lowpass' }); }
      else this.tone(320 * vary, { to: 270, length: 0.18, volume: 0.13, shape: 'square' });
    } else if (e.type === 'miss' && this.ready('miss', 0.05)) this.hiss({ freq: 500, to: 2200, length: 0.2, volume: 0.1 });
    else if (['foul', 'ink', 'leak', 'rage', 'guard', 'heal'].includes(e.type) && this.ready('odd', 0.08)) this.tone(130 * vary, { to: e.type === 'rage' ? 210 : 98, length: 0.3, volume: 0.13, shape: 'sawtooth' });
    else if (e.type === 'dead' && this.ready('dead', 0.08)) { this.tone(240, { to: 48, length: 0.7, volume: 0.18, shape: 'triangle' }); this.hiss({ freq: 1800, to: 300, length: 0.6, volume: 0.1 }); }
    else if (e.type === 'fight') this.chord([98, 92.5], 0.22, { length: 0.6, volume: 0.2, shape: 'triangle' });
    else if (e.type === 'took') this.chord([330, 440, 554], 0.07, { length: 0.25, volume: 0.12 });
    else if (e.type === 'dive') { this.tone(1180, { length: 1.4, volume: 0.07, shape: 'sine' }); this.tone(1180, { at: 0.5, length: 1.2, volume: 0.025, shape: 'sine' }); }
    else if (e.type === 'cork') this.chord([523, 784], 0.08, { length: 0.4, volume: 0.16 });
    else if (e.type === 'home') this.chord([262, 330, 392, 523, 659, 784], 0.2, { length: 1.2, volume: 0.15 });
    else if (e.type === 'lost') this.chord([196, 185, 147, 98], 0.3, { length: 1.1, volume: 0.2 });
    else if (e.type === 'no' && this.ready('no', 0.1)) this.tone(120, { to: 100, length: 0.1, volume: 0.12, shape: 'square' });
  }
}
