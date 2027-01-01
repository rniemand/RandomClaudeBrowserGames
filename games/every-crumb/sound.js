// Every Crumb: every sound is made on the spot. Nothing plays until the first press, as browsers ask.

class Sound extends Synth {
  constructor() {
    super();
    this.level = 0.35;
  }
  mixer() {
    return this.ctx.destination;
  }
  play(name) {
    const tune = (notes, step, options) => this.chord(notes.map(n => 220 * 2 ** (n / 12)), step, options);
    const sounds = {
      munch: [0.09, () => this.hiss({ freq: 1400 + Math.random() * 1600, q: 2, volume: 0.1, length: 0.035 })],
      mark: [0.05, () => this.tone(520, { to: 900, length: 0.16, shape: 'sine', volume: 0.28 })],
      gone: [0.12, () => { this.hiss({ freq: 900, q: 2, length: 0.12, volume: 0.35 }); this.tone(330, { to: 495, length: 0.12, volume: 0.16 }); }],
      buy: [0.04, () => tune([12, 19], 0.06, { length: 0.12, volume: 0.2 })],
      no: [0.1, () => this.tone(170, { to: 120, length: 0.14, shape: 'square', volume: 0.08 })],
      dig: [0.1, () => [0, 0.07, 0.15].forEach(at => this.hiss({ freq: 420, at, length: 0.07, volume: 0.4, q: 1 }))],
      dug: [0.1, () => { this.hiss({ freq: 300, length: 0.2, volume: 0.5, q: 1 }); tune([7, 12], 0.09, { volume: 0.22, length: 0.2 }); }],
      hit: [0.03, () => { this.hiss({ freq: 700, length: 0.06, volume: 0.45, q: 1 }); this.tone(190, { to: 90, length: 0.08, volume: 0.25 }); }],
      fight: [0.3, () => [0, 0.11, 0.22].forEach(at => this.tone(130, { at, to: 80, length: 0.12, shape: 'sawtooth', volume: 0.16 }))],
      won: [0.3, () => tune([0, 4, 7, 12], 0.09, { length: 0.25, volume: 0.26 })],
      lost: [0.3, () => tune([7, 3, 0], 0.16, { length: 0.28, volume: 0.2 })],
      craving: [0.3, () => tune([12, 16], 0.13, { shape: 'sine', length: 0.3, volume: 0.2 })],
      pleased: [0.3, () => tune([12, 16, 19, 24], 0.07, { shape: 'sine', length: 0.25, volume: 0.24 })],
      goal: [0.3, () => tune([7, 12, 16], 0.1, { length: 0.35, volume: 0.22 })],
      cleared: [0.5, () => tune([0, 4, 7, 12, 16, 19, 24], 0.1, { length: 0.5, volume: 0.24 })],
      travel: [0.5, () => { this.tone(880, { to: 90, length: 2.6, shape: 'sine', volume: 0.25 }); this.hiss({ freq: 500, length: 2.2, volume: 0.14, q: 0.6 }); }],
      fly: [0.5, () => { for (let i = 0; i < 12; i++) this.hiss({ freq: 2400 + i * 160, q: 2, at: i * 0.06, length: 0.05, volume: 0.16 }); tune([0, 7, 12, 19], 0.18, { shape: 'sine', length: 0.5, volume: 0.2 }); }],
    };
    const [gap, run] = sounds[name];
    if (this.ready(name, gap)) run();
  }
}
