// Synthesised effects, built on shared/sound.js. Bells, wind and small change.
class Sound extends Synth {
  play(name) {
    if (!this.ready(name, 0.05)) return;
    if (name === 'buy') this.chord([523, 659], 0.05, { length: 0.08, volume: 0.12 });
    else if (name === 'sell') this.chord([784, 1047, 1319], 0.045, { length: 0.1, volume: 0.1, shape: 'sine' });
    else if (name === 'no') this.tone(180, { to: 140, length: 0.12, volume: 0.12 });
    else if (name === 'pick') this.tone(620, { length: 0.05, volume: 0.07 });
    else if (name === 'go') {
      this.chord([392, 587], 0.18, { length: 0.7, volume: 0.14, shape: 'sine' });
      this.hiss({ freq: 300, to: 900, length: 1.2, volume: 0.12 });
    } else if (name === 'day') this.hiss({ freq: 500, to: 350, length: 0.25, volume: 0.04 });
    else if (name === 'storm') this.hiss({ freq: 220, to: 50, length: 0.7, volume: 0.5, type: 'lowpass' });
    else if (name === 'dock') this.chord([587, 440], 0.16, { length: 0.6, volume: 0.13, shape: 'sine' });
    else if (name === 'fare') this.chord([659, 880, 1175], 0.07, { at: 0.2, length: 0.16, volume: 0.1 });
    else if (name === 'patch') for (let i = 0; i < 3; i++) this.hiss({ freq: 1500, at: i * 0.09, length: 0.05, volume: 0.2 });
    else if (name === 'won') this.chord([392, 494, 587, 784, 988, 1175], 0.12, { length: 0.5, volume: 0.13, shape: 'sine' });
    else if (name === 'lost') this.chord([392, 349, 294, 220], 0.22, { length: 0.5, volume: 0.11 });
  }
}
