// The sounds of Loaf and Order. `up` is how many notes up the row of bakes goes, so that a busy tin sings.
const SCALE = [392, 440, 494, 587, 659, 784, 880, 988, 1175];
class Sound extends Synth {
  play(name, up = 0) {
    const r = 0.94 + Math.random() * 0.12;
    if (name === 'baked' && this.ready('baked', 0.055)) { this.tone(SCALE[up % SCALE.length], { length: 0.11, volume: 0.085 }); this.hiss({ freq: 1900 * r, length: 0.03, volume: 0.05 }); }
    if (name === 'gold' && this.ready('gold', 0.1)) this.chord([784, 988, 1175, 1568], 0.05, { length: 0.25, volume: 0.13 });
    if (name === 'toaster' && this.ready('toaster', 0.08)) { this.tone(310 * r, { to: 620, length: 0.05, volume: 0.07, shape: 'square' }); this.hiss({ freq: 2600, length: 0.025, volume: 0.06 }); }
    if (name === 'butter' && this.ready('butter', 0.12)) this.tone(180 * r, { to: 420, length: 0.16, volume: 0.12, shape: 'sine' });
    if (name === 'splat' && this.ready('splat', 0.1)) this.hiss({ freq: 620 * r, to: 180, length: 0.13, volume: 0.2, type: 'lowpass' });
    if (name === 'torch' && this.ready('torch', 0.14)) this.hiss({ freq: 820 * r, to: 540, length: 0.2, volume: 0.055, q: 0.6 });
    if (name === 'fridge' && this.ready('fridge', 0.3)) this.hiss({ freq: 3600, to: 1500, length: 0.35, volume: 0.06, q: 0.7 });
    if (name === 'popcorn' && this.ready('popcorn', 0.1)) for (let i = 0; i < 4; i++) this.tone(700 + Math.random() * 500, { to: 300, at: i * 0.05, length: 0.035, volume: 0.1 });
    if (name === 'pepper' && this.ready('pepper', 0.3)) for (let i = 0; i < 3; i++) this.hiss({ freq: 2400 * r, at: i * 0.07, length: 0.05, volume: 0.09 });
    if (name === 'pin' && this.ready('pin', 0.25)) { this.tone(95, { to: 70, length: 0.5, volume: 0.2 }); this.hiss({ freq: 240, to: 130, length: 0.6, volume: 0.12 }); }
    if (name === 'kettle' && this.ready('kettle', 0.4)) { this.hiss({ freq: 2800, to: 1200, length: 0.5, volume: 0.1, q: 0.5 }); this.tone(1250, { to: 1480, length: 0.35, volume: 0.035, shape: 'sine' }); }
    if (name === 'poke' && this.ready('poke', 0.05)) this.tone((up ? 250 : 170) * r, { to: up ? 120 : 130, length: 0.08, volume: up ? 0.17 : 0.07, shape: 'sine' });
    if (name === 'flour' && this.ready('flour')) { this.hiss({ freq: 800, to: 90, length: 0.6, volume: 0.5, type: 'lowpass' }); this.tone(120, { to: 42, length: 0.4, volume: 0.3, shape: 'sine' }); }
    if (name === 'rush' && this.ready('rush')) this.chord([523, 659, 784, 1047, 784, 1047], 0.06, { length: 0.12, volume: 0.12 });
    if (name === 'glaze' && this.ready('glaze')) this.chord([659, 831, 988, 1319, 1661], 0.06, { length: 0.3, volume: 0.1, shape: 'sine' });
    if (name === 'bigpin' && this.ready('bigpin')) { this.tone(70, { to: 48, length: 2.2, volume: 0.35 }); this.hiss({ freq: 200, to: 120, length: 2.2, volume: 0.3, type: 'lowpass' }); }
    if (name === 'out' && this.ready('out', 0.12)) this.tone(330 * r, { to: 165, length: 0.2, volume: 0.15 });
    if (name === 'saved' && this.ready('saved', 0.12)) this.tone(440, { to: 520, length: 0.1, volume: 0.1, shape: 'sine' });
    if (name === 'boss' && this.ready('boss')) this.chord([196, 185, 196, 131], 0.16, { length: 0.3, volume: 0.17 });
    if (name === 'trick' && this.ready('trick', 0.5)) this.chord([294, 370], 0.08, { length: 0.15, volume: 0.12 });
    if (name === 'bossDown' && this.ready('bossDown')) this.chord([523, 659, 784, 1047, 1319], 0.09, { length: 0.4, volume: 0.17 });
    if (name === 'find' && this.ready('find')) this.chord([880, 1109, 1319, 1760], 0.08, { length: 0.35, volume: 0.13, shape: 'sine' });
    if (name === 'place' && this.ready('place', 0.05)) { this.tone(240, { to: 180, length: 0.08, volume: 0.17 }); this.hiss({ freq: 900, length: 0.04, volume: 0.12 }); }
    if (name === 'pick' && this.ready('pick', 0.05)) this.tone(420, { to: 560, length: 0.07, volume: 0.1 });
    if (name === 'no' && this.ready('no', 0.15)) this.tone(200, { to: 170, length: 0.12, volume: 0.1 });
    if (name === 'buy' && this.ready('buy', 0.05)) this.chord([587, 880], 0.06, { length: 0.14, volume: 0.14 });
    if (name === 'start' && this.ready('start')) this.chord([392, 523, 659], 0.09, { length: 0.2, volume: 0.15 });
    if (name === 'won' && this.ready('won')) this.chord([523, 659, 784, 659, 784, 1047], 0.11, { length: 0.32, volume: 0.15 });
    if (name === 'lost' && this.ready('lost')) this.chord([392, 349, 311, 262], 0.17, { length: 0.35, volume: 0.13 });
  }
}
