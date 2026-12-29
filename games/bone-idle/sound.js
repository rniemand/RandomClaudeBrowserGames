// Synthesised effects. A beast is a xylophone. See shared/sound.js.

const SCALE = [294, 349, 392, 440, 523, 587, 698, 784, 880, 1047, 1175, 1397, 1568];
class Sound extends Synth {
  knock(note, at = 0, volume = 0.2) {
    this.tone(note, { at, length: 0.13, volume });
    this.tone(note * 3.9, { at, length: 0.05, volume: volume * 0.4, shape: 'sine' });
  }
  play(name, n = 0) {
    if (name === 'bone' && this.ready('bone', 0.05)) this.knock(SCALE[Math.min(n, 12)]);
    else if (name === 'plaster' && this.ready('plaster', 0.05)) this.hiss({ freq: 500, to: 250, length: 0.16, volume: 0.3, type: 'lowpass' });
    else if (name === 'wreck' && this.ready('wreck', 0.1)) {
      for (let i = 0; i < 9; i++) this.knock(SCALE[Math.floor(Math.random() * 9)] * 0.75, 0.02 + i * 0.06 * (1 + Math.random() * 0.5), 0.16);
      this.hiss({ freq: 900, to: 200, length: 0.3, volume: 0.2 });
    } else if (name === 'show' && this.ready('show', 0.1)) [0, 2, 4, 6].forEach((k, i) => this.knock(SCALE[k + 2], i * 0.07));
    else if (name === 'paper' && this.ready('paper', 0.1)) {
      this.hiss({ freq: 3200, to: 1800, length: 0.18, volume: 0.14 });
      this.knock(SCALE[3], 0.12);
    } else if (name === 'fresh' && this.ready('fresh', 0.2)) [7, 9, 11].forEach((k, i) => this.knock(SCALE[k], 0.3 + i * 0.08, 0.13));
    else if (name === 'buy' && this.ready('buy', 0.04)) {
      this.tone(1320, { length: 0.05, volume: 0.09, shape: 'square' });
      this.tone(1760, { at: 0.05, length: 0.09, volume: 0.08, shape: 'square' });
    } else if (name === 'no' && this.ready('no', 0.15)) this.tone(150, { to: 120, length: 0.08, volume: 0.1 });
    else if (name === 'sign' && this.ready('sign', 0.04)) this.hiss({ freq: 500 + n * 250, length: 0.06, volume: 0.25 });
    else if (name === 'steps' && this.ready('steps', 2)) this.chord([784, 622], 0.28, { length: 0.5, volume: 0.17, shape: 'sine' });
    else if (name === 'praise' && this.ready('praise', 1)) this.chord([523, 659, 784, 1047], 0.09, { length: 0.25, volume: 0.13 });
    else if (name === 'scandal' && this.ready('scandal', 1)) this.chord([311, 294, 277, 262], 0.24, { length: 0.3, volume: 0.15, shape: 'sawtooth' });
    else if (name === 'layer' && this.ready('layer', 0.5)) {
      this.hiss({ freq: 260, to: 80, length: 0.5, volume: 0.4, type: 'lowpass' });
      this.chord([196, 294, 392, 494, 587], 0.1, { at: 0.2, length: 0.35, volume: 0.14 });
    } else if (name === 'leave' && this.ready('leave', 0.5)) this.chord([392, 494, 587, 494, 659, 784], 0.13, { length: 0.25, volume: 0.14 });
  }
}
