// The sounds of Mulch Ado, all made on the spot.
class Sound extends Synth {
  // The shredder hums, and louder in a rush. Called every frame.
  hum(heat, running) {
    if (!this.ctx) return;
    if (!this.motor) {
      this.motor = this.ctx.createOscillator();
      this.motorGain = this.ctx.createGain();
      const soft = this.ctx.createBiquadFilter();
      soft.type = 'lowpass';
      soft.frequency.value = 240;
      this.motor.type = 'sawtooth';
      this.motorGain.gain.value = 0;
      this.motor.connect(soft).connect(this.motorGain).connect(this.out);
      this.motor.start();
    }
    const now = this.ctx.currentTime;
    this.motor.frequency.setTargetAtTime(46 + heat * 26, now, 0.15);
    this.motorGain.gain.setTargetAtTime(running ? 0.035 + heat * 0.03 : 0, now, 0.15);
  }
  play(name, e = {}) {
    if (name === 'shred') {
      if (!this.ready('shred', 0.055)) return;
      this.hiss({ freq: 500 + Math.random() * 500, to: 180, length: 0.11, volume: e.boss ? 0.5 : 0.17, type: 'lowpass' });
      // The rush climbs a scale.
      if (e.fed && this.ready('note', 0.07)) this.tone(262 * 2 ** ([0, 2, 4, 7, 9, 12, 14, 16, 19, 21][Math.min(9, Math.floor(e.heat * 4.5))] / 12), { length: 0.13, volume: 0.1 });
      if (e.boss) this.chord([392, 523, 659, 784], 0.07, { length: 0.3, volume: 0.2 });
    } else if (name === 'thump') {
      if (this.ready('thump', 0.08)) this.tone(e.n ? 170 : 120, { to: 50, length: 0.12, volume: e.n ? 0.4 : 0.16, shape: 'sine' });
    } else if (name === 'squash') {
      if (this.ready('squash', 0.07)) this.tone(420 + Math.random() * 120, { to: 140, length: 0.09, volume: 0.1, shape: 'sine' });
    } else if (name === 'shoot') {
      if (e.kind === 'mortar') { if (this.ready('mortar', 0.25)) this.tone(210, { to: 90, length: 0.14, volume: 0.1 }); }
      else if (e.kind === 'hose') { if (this.ready('hose', 0.3)) this.hiss({ freq: 2600, to: 1800, length: 0.2, volume: 0.02 }); }
      else if (this.ready('shoot', 0.09)) this.tone(740 + Math.random() * 160, { to: 420, length: 0.04, volume: 0.025, shape: 'square' });
    } else if (name === 'boom' || name === 'pop') {
      if (this.ready('boom', 0.1)) this.hiss({ freq: 700, to: 90, length: 0.24, volume: 0.24, type: 'lowpass' });
    } else if (name === 'bite') {
      if (this.ready('bite', 0.13)) this.tone(150, { to: 95, length: 0.1, volume: 0.17, shape: 'square' });
    } else if (name === 'trick') {
      if (!this.ready('trick', 0.05)) return;
      if (e.id === 'muck') this.hiss({ freq: 900, to: 60, length: 0.5, volume: 0.6, type: 'lowpass' });
      else if (e.id === 'gust') this.hiss({ freq: 300, to: 2400, length: 0.6, volume: 0.3 });
      else if (e.id === 'cold') this.chord([1568, 1319, 1047, 880], 0.06, { length: 0.35, volume: 0.1, shape: 'sine' });
      else this.tone(80, { to: 420, length: 0.6, volume: 0.2, shape: 'sawtooth' });
    } else if (name === 'gold') {
      if (this.ready('gold')) this.chord([1047, 1319, 1568, 2093], 0.09, { length: 0.2, volume: 0.1, shape: 'sine' });
    } else if (name === 'found') {
      if (this.ready('found')) this.chord([659, 784, 988, 1319, 1568], 0.07, { length: 0.25, volume: 0.17 });
    } else if (name === 'seed') {
      if (this.ready('seed', 0.1)) this.tone(1320, { to: 1760, length: 0.1, volume: 0.08, shape: 'sine' });
    } else if (name === 'buy') {
      if (this.ready('buy', 0.04)) this.chord([523, 784], 0.045, { length: 0.1, volume: 0.13 });
    } else if (name === 'bell') {
      if (this.ready('bell')) for (const at of [0, 0.32, 0.64]) this.chord([880, 1108, 2217], 0, { at, length: 0.5, volume: 0.12, shape: 'sine' });
    } else if (name === 'boss') {
      if (this.ready('boss')) this.chord([147, 139, 110], 0.22, { length: 0.4, volume: 0.25, shape: 'sawtooth' });
    } else if (name === 'glow') {
      if (this.ready('glow')) this.chord([440, 554, 440, 554], 0.16, { length: 0.14, volume: 0.13, shape: 'square' });
    } else if (name === 'stopped') {
      if (this.ready('stopped')) this.tone(900, { to: 200, length: 0.25, volume: 0.2 });
    } else if (name === 'won') {
      if (this.ready('won')) this.chord([523, 659, 784, 1047, 1319], 0.1, { length: 0.35, volume: 0.18 });
    } else if (name === 'lost') {
      if (this.ready('lost')) this.chord([392, 349, 311, 262], 0.18, { length: 0.35, volume: 0.17 });
    }
  }
}
