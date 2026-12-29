// Deadweight: its sounds. Uses shared/sound.js.

class Sound extends Synth {
  start() {
    const fresh = !this.ctx;
    super.start();
    if (!fresh || !this.ctx) return;
    // Wind and water: one long noise that only changes in loudness and pitch.
    const src = this.ctx.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    this.windTone = this.ctx.createBiquadFilter();
    this.windTone.type = 'lowpass';
    this.windTone.frequency.value = 300;
    this.windGain = this.ctx.createGain();
    this.windGain.gain.value = 0;
    src.connect(this.windTone).connect(this.windGain).connect(this.out);
    src.start();
  }
  // How hard it blows, from 0 to 1.
  wind(force) {
    if (!this.windGain) return;
    this.windGain.gain.setTargetAtTime(force * 0.5, this.ctx.currentTime, 0.4);
    this.windTone.frequency.setTargetAtTime(180 + force * 900, this.ctx.currentTime, 0.4);
  }
  play(name, force = 1) {
    if (name === 'knock') {
      const loud = Math.min(1, force / 7);
      if (loud < 0.08 || !this.ready('knock', 0.06)) return;
      this.tone(95 + Math.random() * 35, { to: 48, length: 0.1 + loud * 0.14, volume: 0.12 + loud * 0.4, shape: 'sine' });
      this.hiss({ freq: 650, to: 190, length: 0.06 + loud * 0.08, volume: loud * 0.3, type: 'lowpass' });
    } else if (name === 'splash' && this.ready('splash', 0.15)) {
      this.hiss({ freq: 1500, to: 350, length: 0.6, volume: 0.4, q: 0.5 });
      this.tone(210, { to: 70, length: 0.25, volume: 0.15, shape: 'sine' });
    } else if (name === 'drop' && this.ready('drop')) this.tone(620, { to: 410, length: 0.06, volume: 0.14, shape: 'square' });
    else if (name === 'turn' && this.ready('turn', 0.05)) this.hiss({ freq: 1900, to: 2600, length: 0.07, volume: 0.13, q: 4 });
    else if (name === 'swap' && this.ready('swap', 0.05)) this.chord([330, 440], 0.07, { length: 0.08, volume: 0.12 });
    else if (name === 'no' && this.ready('no', 0.2)) this.tone(170, { to: 130, length: 0.12, volume: 0.12, shape: 'square' });
    else if (name === 'honk' && this.ready('honk', 0.3)) for (const at of [0, 0.2]) this.tone(310, { to: 235, at, length: 0.15, volume: 0.13, shape: 'sawtooth' });
    else if (name === 'sail' && this.ready('sail')) for (const f of [98, 123, 147]) this.tone(f, { length: 1.3, volume: 0.13, shape: 'sawtooth' });
    else if (name === 'warn' && this.ready('warn', 0.5)) this.chord([880, 880], 0.16, { length: 0.3, volume: 0.15 });
    else if (name === 'thunder' && this.ready('thunder', 1)) this.hiss({ freq: 190, to: 45, length: 1.8, volume: 0.7, type: 'lowpass' });
    else if (name === 'mark' && this.ready('mark', 0.2)) this.chord([523, 784], 0.09, { length: 0.2, volume: 0.15 });
    else if (name === 'safe' && this.ready('safe')) this.chord([392, 523, 659, 784], 0.13, { length: 0.4, volume: 0.17 });
    else if (name === 'sunk' && this.ready('sunk')) this.chord([294, 247, 196, 131], 0.22, { length: 0.45, volume: 0.17 });
  }
}
