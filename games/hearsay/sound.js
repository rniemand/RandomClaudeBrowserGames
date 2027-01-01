// Hearsay: small synthesised sounds of pen, pencil, page and stamp.
class Sound extends Synth {
  constructor() {
    super();
    this.level = 0.3;
  }
  mixer() {
    return this.ctx.destination;
  }
  scratch(at, length, volume, freq) {
    this.hiss({ freq, at, length, volume });
  }
  thump() {
    this.tone(95, { length: 0.22, volume: 0.9, shape: 'sine' });
    this.scratch(0, 0.06, 0.5, 700);
  }
  play(what) {
    if (!this.ready(what)) return;
    ({
      pick: () => this.scratch(0, 0.04, 0.35, 1800),
      honest: () => { this.scratch(0, 0.05, 0.6, 2600); this.scratch(0.06, 0.1, 0.6, 3200); },
      liar: () => { this.scratch(0, 0.07, 0.7, 2200); this.scratch(0.1, 0.07, 0.7, 2000); },
      clear: () => this.scratch(0, 0.16, 0.35, 900),
      page: () => { this.scratch(0, 0.22, 0.5, 1400); this.scratch(0.12, 0.2, 0.3, 2600); },
      hint: () => { this.tone(523, { length: 0.25, volume: 0.3 }); this.tone(659, { at: 0.1, length: 0.35, volume: 0.3 }); },
      wrong: () => { this.tone(196, { length: 0.3, volume: 0.5 }); this.tone(156, { at: 0.18, length: 0.5, volume: 0.5 }); },
      right: () => { this.thump(); this.chord([392, 494, 587, 784], 0.12, { at: 0.25, length: 0.5, volume: 0.35 }); },
    })[what]?.();
  }
}
