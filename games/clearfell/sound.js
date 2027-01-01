// Clearfell: sound effects, all synthesised. Nothing is loaded.

class Sound extends Synth {
  react(e) {
    const vary = 0.9 + Math.random() * 0.2;
    if (e.type === 'chop' && this.ready('chop', 0.05)) {
      this.tone(190 * vary, { to: 80, length: 0.09, volume: 0.4 });
      this.hiss({ freq: 1700 * vary, length: 0.05, volume: 0.35, q: 2 });
    } else if (e.type === 'fell' && this.ready('fell', e.by === 'crew' ? 0.16 : 0.07)) {
      const volume = e.by === 'crew' ? 0.07 : 0.22;
      this.hiss({ freq: 2600 * vary, to: 500, length: 0.28, volume: volume * 0.7 });
      this.tone(105 * vary, { to: 48, at: 0.3, length: 0.16, volume });
    } else if (e.type === 'pay' && this.ready('pay', 0.22)) this.tone(880 * vary, { to: 1170 * vary, length: 0.09, volume: 0.05, shape: 'sine' });
    else if (e.type === 'chain' && e.by !== 'crew' && this.ready('chain', 0.3)) this.chord([392, 494, 587, 784].slice(0, Math.min(4, e.n - 2)), 0.06, { length: 0.16, volume: 0.12 });
    else if (e.type === 'buy' && this.ready('buy', 0.04)) this.chord([523, 784], 0.05, { length: 0.1, volume: 0.14 });
    else if (e.type === 'mill' && this.ready('mill', 0.1)) this.hiss({ freq: 900, to: 2400, length: 0.5, volume: 0.25, q: 6 });
    else if (e.type === 'amber' && this.ready('amber', 0.1)) this.chord([659, 831, 988, 1319, 1661], 0.06, { length: 0.4, volume: 0.13, shape: 'sine' });
    else if (e.type === 'gale' && this.ready('gale', 0.1)) this.hiss({ freq: 300, to: 1400, length: 1.5, volume: 0.9, q: 0.7 });
    else if (e.type === 'goal' && this.ready('goal', 0.4)) this.chord([523, 659, 784], 0.09, { length: 0.3, volume: 0.12 });
    else if (e.type === 'cleared' && this.ready('cleared', 0.5)) this.chord([392, 523, 659, 784, 1047], 0.13, { length: 0.7, volume: 0.17 });
  }
}
