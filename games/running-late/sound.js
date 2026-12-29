// The sounds of Running Late, on top of the shared Synth. Under them runs the rumble of the train, louder with speed.
class Sound extends Synth {
  start() {
    super.start();
    if (!this.ctx || this.rumble) return;
    const src = this.ctx.createBufferSource(), low = this.ctx.createBiquadFilter();
    src.buffer = this.noise;
    src.loop = true;
    low.type = 'lowpass';
    low.frequency.value = 130;
    this.rumble = this.ctx.createGain();
    this.rumble.gain.value = 0;
    src.connect(low).connect(this.rumble).connect(this.out);
    src.start();
    this.clack = 0;
  }
  // Called every frame while the train runs. The clicks come where the rails join.
  roll(speed, dt) {
    if (!this.rumble) return;
    this.rumble.gain.setTargetAtTime(speed > 0.3 ? 0.1 + speed * 0.014 : 0, this.ctx.currentTime, 0.2);
    this.clack += speed * dt;
    if (this.clack > 13) {
      this.clack = 0;
      if (this.ready('clack', 0.15)) for (const at of [0, 0.11]) this.hiss({ freq: 420, to: 240, at, length: 0.05, volume: 0.09, q: 2 });
    }
  }
  play(name) {
    if (!this.ready(name, { chip: 0.05, tap: 0.03 }[name] ?? 0.06)) return;
    if (name === 'tap') this.tone(420, { to: 520, length: 0.05, volume: 0.06 });
    else if (name === 'mark') this.tone(660, { to: 880, length: 0.07, volume: 0.07, shape: 'sine' });
    else if (name === 'grab') { this.hiss({ freq: 900, to: 400, length: 0.09, volume: 0.13 }); this.tone(294, { to: 392, at: 0.03, length: 0.12, volume: 0.1 }); }
    else if (name === 'parts') { this.hiss({ freq: 1600, to: 900, length: 0.07, volume: 0.1 }); this.chord([587, 784], 0.06, { at: 0.03, length: 0.14, volume: 0.09 }); }
    else if (name === 'chip') { this.hiss({ freq: 500, to: 110, length: 0.3, volume: 0.35, type: 'lowpass' }); this.tone(120, { to: 50, length: 0.2, volume: 0.2, shape: 'sine' }); }
    else if (name === 'crash') { this.hiss({ freq: 1400, to: 90, length: 0.9, volume: 0.5, type: 'lowpass' }); this.tone(95, { to: 35, length: 0.6, volume: 0.35, shape: 'sine' }); }
    else if (name === 'built') { for (const at of [0, 0.13, 0.26]) this.hiss({ freq: 1500, to: 700, at, length: 0.05, volume: 0.14, q: 3 }); this.chord([392, 523], 0.08, { at: 0.3, length: 0.16, volume: 0.08 }); }
    else if (name === 'mended') this.chord([440, 587, 740], 0.06, { length: 0.13, volume: 0.08 });
    else if (name === 'no') this.tone(196, { to: 165, length: 0.16, volume: 0.1, shape: 'square' });
    else if (name === 'whistle') for (const f of [466, 554, 698]) this.tone(f, { to: f * 0.985, length: 1.1, volume: 0.05, shape: 'sawtooth' });
    else if (name === 'stop') { this.hiss({ freq: 2400, to: 500, length: 1.2, volume: 0.1 }); this.chord([523, 392], 0.24, { at: 0.2, length: 0.5, volume: 0.09, shape: 'sine' }); }
    else if (name === 'took') this.chord([392, 494, 587, 784], 0.08, { length: 0.25, volume: 0.1 });
    else if (name === 'warn') this.chord([330, 311, 330, 311], 0.17, { length: 0.16, volume: 0.09 });
    else if (name === 'cold') this.chord([988, 932, 784], 0.2, { length: 0.6, volume: 0.05, shape: 'sine' });
    else if (name === 'lost') this.chord([392, 349, 311, 262, 196], 0.32, { length: 0.7, volume: 0.11, shape: 'sine' });
    else if (name === 'home') this.chord([262, 330, 392, 523, 494, 587, 784, 1047], 0.22, { length: 0.9, volume: 0.1, shape: 'sine' });
  }
}
