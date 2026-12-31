// The sounds of Rubble and Squeak: clay on clay, small feet and squeaks.
const SCALE = [262, 294, 330, 392, 440, 523, 587, 659, 784, 880, 1047, 1175, 1319, 1568];
class Sound extends Synth {
  play(name, how = 0) {
    const r = 0.92 + Math.random() * 0.16;
    if (name === 'grab' && this.ready('grab', 0.045)) { this.hiss({ freq: 1500 * r, to: 700, length: 0.05, volume: 0.2, q: 1.6 }); this.tone(330 * r + how * 9, { to: 240, length: 0.05, volume: 0.09 }); }
    if (name === 'lay' && this.ready('lay', 0.045)) {
      // A knock, and over it a tune that climbs while nobody pauses.
      this.hiss({ freq: 950 * r, to: 420, length: 0.06, volume: 0.36, q: 2 });
      this.tone(185 * r, { to: 120, length: 0.07, volume: 0.24, shape: 'sine' });
      const n = Math.max(0, how - 1), up = n % 26;
      this.tone(SCALE[up < 14 ? up : 26 - up], { at: 0.01, length: 0.18, volume: 0.08 });
    }
    if (name === 'thud' && this.ready('thud', 0.09)) this.hiss({ freq: 700 * r, to: 300, length: 0.05, volume: 0.08, q: 2 });
    if (name === 'back' && this.ready('back', 0.2)) for (let i = 0; i < 5; i++) this.hiss({ freq: 600 + Math.random() * 700, at: i * 0.05, length: 0.05, volume: 0.17, q: 2 });
    if (name === 'full' && this.ready('full', 0.5)) this.chord([392, 330], 0.09, { length: 0.1, volume: 0.13 });
    if (name === 'no' && this.ready('no', 0.4)) this.tone(210, { to: 170, length: 0.1, volume: 0.1 });
    if (name === 'jump' && this.ready('jump')) this.tone(300, { to: 560, length: 0.12, volume: 0.09, shape: 'sine' });
    if (name === 'puff' && this.ready('puff')) this.hiss({ freq: 1200, to: 3200, length: 0.35, volume: 0.13, q: 0.6 });
    if (name === 'land' && this.ready('land', 0.2)) this.hiss({ freq: 320, to: 150, length: 0.1, volume: 0.24 });
    if (name === 'step' && this.ready('step', 0.2)) this.hiss({ freq: 850 * r, to: 500, length: 0.035, volume: 0.035 });
    if (name === 'squeak' && this.ready('squeak', 0.8)) { this.tone(1700 * r, { to: 2500, length: 0.07, volume: 0.045, shape: 'sine' }); this.tone(2100 * r, { to: 1500, at: 0.09, length: 0.09, volume: 0.045, shape: 'sine' }); }
    if (name === 'stage' && this.ready('stage')) this.chord([523, 659, 784], 0.07, { length: 0.2, volume: 0.13 });
    if (name === 'done' && this.ready('done')) { this.chord([392, 523, 659, 784, 1047], 0.12, { length: 0.45, volume: 0.17 }); this.chord([262, 330, 392], 0, { at: 0.6, length: 1.1, volume: 0.1 }); }
    if (name === 'lost' && this.ready('lost')) this.chord([784, 988, 1175, 1568], 0.08, { length: 0.3, volume: 0.13 });
    if (name === 'rosette' && this.ready('rosette', 0.3)) this.chord([659, 784, 988], 0.09, { at: 0.15, length: 0.25, volume: 0.12 });
    if (name === 'buy' && this.ready('buy')) { this.hiss({ freq: 2600, length: 0.04, volume: 0.13 }); this.chord([523, 784], 0.07, { length: 0.15, volume: 0.13 }); }
    if (name === 'whistle' && this.ready('whistle')) { this.tone(1900, { to: 2300, length: 0.16, volume: 0.13, shape: 'sine' }); this.tone(1900, { to: 2700, at: 0.2, length: 0.3, volume: 0.13, shape: 'sine' }); }
    if (name === 'chime' && this.ready('chime')) for (const [i, f] of [659, 523, 587, 392].entries()) { this.tone(f, { at: i * 0.42, length: 1.3, volume: 0.15, shape: 'sine' }); this.tone(f * 2.76, { at: i * 0.42, length: 0.5, volume: 0.04, shape: 'sine' }); }
  }
}
