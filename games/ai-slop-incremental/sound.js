// Synthesised effects. See shared/sound.js.

class Sound extends Synth {
  play(name, n = 0) {
    if (name === 'post' && this.ready('post', 0.05)) {
      this.tone(330 * 1.122 ** n, { to: 495 * 1.122 ** n, length: 0.09, volume: 0.14 });
      this.hiss({ freq: 2600, length: 0.04, volume: 0.06 });
    } else if (name === 'fresh' && this.ready('fresh', 0.1)) this.chord([784, 1047], 0.06, { at: 0.07, length: 0.12, volume: 0.1 });
    else if (name === 'viral' && this.ready('viral', 0.5)) this.chord([392, 523, 659, 784, 1047, 1319], 0.06, { length: 0.25, volume: 0.15 });
    else if (name === 'buy' && this.ready('buy', 0.04)) {
      this.hiss({ freq: 900, to: 300, length: 0.05, volume: 0.18 });
      this.tone(140, { to: 90, length: 0.09, volume: 0.22, shape: 'square' });
    } else if (name === 'no' && this.ready('no', 0.15)) this.tone(150, { to: 120, length: 0.08, volume: 0.1 });
    else if (name === 'dial' && this.ready('dial', 0.04)) this.tone(500 + n * 3, { length: 0.04, volume: 0.1, shape: 'square' });
    else if (name === 'model' && this.ready('model', 0.5)) this.chord([262, 330, 392, 523, 494, 659], 0.11, { length: 0.35, volume: 0.15 });
    else if (name === 'brown' && this.ready('brown', 4)) this.tone(110, { to: 42, length: 0.9, volume: 0.22, shape: 'sawtooth' });
    else if (name === 'pop' && this.ready('pop', 0.5)) {
      this.hiss({ freq: 3000, to: 200, length: 0.35, volume: 0.4 });
      this.chord([523, 392, 330, 262], 0.12, { at: 0.2, length: 0.3, volume: 0.14 });
    }
  }
}
