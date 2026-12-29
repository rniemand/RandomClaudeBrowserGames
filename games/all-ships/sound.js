// Synthesised effects, built on shared/sound.js: bells, wood, wind and a foghorn.
class Sound extends Synth {
  bell(freq, volume, at = 0) {
    this.tone(freq, { at, length: 0.7, volume, shape: 'sine' });
    this.tone(freq * 2.76, { at, length: 0.3, volume: volume * 0.4, shape: 'sine' });
  }
  horn(at = 0, length = 1.1) {
    this.tone(98, { at, length, volume: 0.22, shape: 'sawtooth' });
    this.tone(147, { at, length, volume: 0.13, shape: 'sawtooth' });
  }
  play(name, e = {}) {
    if (name === 'flip' && this.ready(name, 0.02)) this.hiss({ freq: 420, to: 180, length: 0.06, volume: 0.35 });
    else if (name === 'buoy' && this.ready(name, 0.04)) this.bell([523, 659, 784][e.i], 0.2);
    else if (name === 'sling' && this.ready(name, 0.05)) this.hiss({ freq: 900, to: 300, length: 0.09, volume: 0.4 });
    else if (name === 'wall' && this.ready(name, 0.05)) this.hiss({ freq: 1500, length: 0.03, volume: Math.min(0.2, e.hard / 5000) });
    else if (name === 'rock' && this.ready(name, 0.04)) this.hiss({ freq: 300, to: 90, length: 0.16, volume: 0.6, type: 'lowpass' });
    else if (name === 'horn' && this.ready(name, 0.05)) this.tone([262, 330, 392, 523][e.i], { length: 0.16, volume: 0.12, shape: 'square' });
    else if (name === 'spin' && this.ready(name, 0.03)) this.tone(1300, { to: 900, length: 0.03, volume: 0.07, shape: 'square' });
    else if (name === 'lane' && this.ready(name, 0.05)) this.tone(880, { to: 1175, length: 0.1, volume: 0.12 });
    else if (name === 'launch' && this.ready(name, 0.1)) this.hiss({ freq: 200, to: 1600, length: 0.25, volume: 0.35 });
    else if ((name === 'west' || name === 'east') && this.ready('round', 0.1)) this.hiss({ freq: 500, to: 2600, length: 0.4, volume: 0.22, q: 3 });
    else if ((name === 'stairs' || name === 'slipway') && this.ready('rail', 0.1)) this.chord([392, 440, 523, 587, 659, 784], 0.05, { length: 0.09, volume: 0.1 });
    else if (name === 'door' && this.ready(name, 0.1)) this.hiss({ freq: 160, to: 70, length: 0.2, volume: 0.7, type: 'lowpass' });
    else if (name === 'out' && this.ready(name, 0.1)) this.tone(200, { to: 500, length: 0.12, volume: 0.15 });
    else if (name === 'closer' && this.ready(name, 0.05)) this.chord([784, 1047], 0.05, { at: 0.05, length: 0.1, volume: 0.1 });
    else if (name === 'task' && this.ready(name, 0.3)) this.chord([440, 440, 587], 0.13, { length: 0.1, volume: 0.13, shape: 'square' });
    else if (name === 'home' && this.ready(name, 0.3)) {
      this.horn(0.05);
      this.chord([523, 659, 784, 1047, 1319], 0.09, { at: 0.1, length: 0.3, volume: 0.14 });
    } else if (name === 'lost' && this.ready(name, 0.3)) this.chord([392, 330, 262], 0.14, { length: 0.25, volume: 0.1 });
    else if ((name === 'rocks' || name === 'horns' || name === 'lanes' || name === 'skill' || name === 'extra') && this.ready('good', 0.1)) this.chord([659, 784, 988, 1319], 0.06, { length: 0.16, volume: 0.13 });
    else if (name === 'multi' && this.ready(name, 0.3)) for (let i = 0; i < 6; i++) this.bell(i % 2 ? 784 : 988, 0.16, i * 0.16);
    else if (name === 'jackpot' && this.ready(name, 0.1)) this.chord([523, 784, 1047, 1568], 0.05, { length: 0.25, volume: 0.15 });
    else if (name === 'wave' && this.ready(name, 0.1)) this.hiss({ freq: 300, to: 1500, length: 0.5, volume: 0.5 });
    else if (name === 'drain' && this.ready(name, 0.2)) this.hiss({ freq: 900, to: 150, length: 0.6, volume: 0.45, type: 'lowpass' });
    else if (name === 'nudge' && this.ready(name, 0.1)) this.hiss({ freq: 140, length: 0.1, volume: 0.8, type: 'lowpass' });
    else if (name === 'tilt' && this.ready(name, 0.5)) this.tone(220, { to: 55, length: 0.9, volume: 0.2, shape: 'sawtooth' });
    else if (name === 'over' && this.ready(name, 0.5)) this.horn(0, 1.8);
  }
}
