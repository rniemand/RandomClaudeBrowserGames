// Synthesised effects, built on shared/sound.js. Mostly things hitting other things.
class Sound extends Synth {
  play(name, data) {
    if (name === 'stick' && this.ready(name, 0.025)) {
      // A clink that climbs as the clump grows, lower for heavy things.
      const note = [0, 2, 4, 7, 9][data.count % 5] + 12 * Math.min(2, Math.floor(data.count / 5));
      const base = 620 * 0.84 ** data.tier;
      this.tone(base * 2 ** (note / 12), { length: 0.09 + data.tier * 0.02, volume: 0.13, shape: 'triangle' });
      this.tone(base * 2.76 * 2 ** (note / 12), { length: 0.05, volume: 0.05, shape: 'sine' });
      if (data.tier > 3) this.hiss({ freq: 300, to: 90, length: 0.12, volume: 0.3, type: 'lowpass' });
    } else if (name === 'coin' && this.ready(name, 0.03)) this.tone(880 + 60 * (data % 12), { length: 0.06, volume: 0.07, shape: 'square' });
    else if (name === 'splash' && this.ready(name, 0.12)) this.hiss({ freq: 900, to: 300, length: 0.16, volume: 0.1 });
    else if (name === 'land' && this.ready(name, 0.1)) this.hiss({ freq: 1400, to: 400, length: 0.28, volume: 0.2 });
    else if (name === 'loose' && this.ready(name, 0.06)) this.hiss({ freq: 220, to: 120, length: 0.07, volume: 0.22, type: 'lowpass' });
    else if (name === 'creak' && this.ready(name, 0.32)) this.tone(150 + 130 * data, { to: 190 + 170 * data, length: 0.16, volume: 0.07, shape: 'sawtooth' });
    else if (name === 'snap' && this.ready(name, 0.2)) {
      this.tone(720, { to: 90, length: 0.25, volume: 0.2, shape: 'sawtooth' });
      this.hiss({ freq: 2400, to: 600, length: 0.1, volume: 0.2 });
    } else if (name === 'heavy' && this.ready(name, 0.4)) this.chord([140, 118], 0.09, { length: 0.12, volume: 0.16 });
    else if (name === 'buy' && this.ready(name, 0.04)) this.chord([392, 587], 0.045, { length: 0.08, volume: 0.1 });
    else if (name === 'reunion' && this.ready(name, 0.3)) this.chord(data ? [523, 659, 784, 1047, 1319] : [659, 784, 1047], 0.075, { at: 0.12, length: 0.24, volume: 0.12 });
    else if (name === 'notice' && this.ready(name, 1)) this.chord([988, 740], 0.12, { length: 0.2, volume: 0.07, shape: 'sine' });
    else if (name === 'answered' && this.ready(name, 0.3)) this.chord([587, 740, 880, 1175], 0.07, { at: 0.2, length: 0.2, volume: 0.12 });
    else if (name === 'boat' && this.ready(name, 1)) this.chord([196, 233], 0.02, { length: 0.6, volume: 0.09, shape: 'sawtooth' });
    else if (name === 'train' && this.ready(name, 1)) for (let i = 0; i < 9; i++) this.hiss({ freq: 500, to: 200, at: i * 0.24 + (i % 2) * 0.07, length: 0.09, volume: 0.13 });
    else if (name === 'current' && this.ready(name, 1)) this.hiss({ freq: 250, to: 700, length: 1.6, volume: 0.13 });
    else if (name === 'pulse' && this.ready(name, 0.3)) {
      this.tone(70, { to: 420, length: 0.7, volume: 0.22, shape: 'sawtooth' });
      this.tone(140, { to: 840, length: 0.7, volume: 0.1, shape: 'square' });
    } else if (name === 'charged' && this.ready(name, 0.5)) this.chord([660, 990], 0.08, { length: 0.16, volume: 0.09, shape: 'sine' });
    else if (name === 'tick' && this.ready(name, 0.1)) this.tone(1500, { length: 0.03, volume: 0.11, shape: 'square' });
    else if (name === 'blast' && this.ready(name, 0.3)) {
      this.hiss({ freq: 900, to: 50, length: 1.1, volume: 0.8, type: 'lowpass' });
      this.tone(110, { to: 32, length: 0.9, volume: 0.4, shape: 'sine' });
    } else if (name === 'grab' && this.ready(name, 0.3)) this.tone(95, { to: 130, length: 0.5, volume: 0.3, shape: 'sawtooth' });
    else if (name === 'unplug' && this.ready(name, 1)) {
      this.tone(160, { to: 900, length: 0.12, volume: 0.4, shape: 'sine' });
      this.hiss({ freq: 1200, to: 160, at: 0.1, length: 3.2, volume: 0.35, q: 0.7 });
      for (let i = 0; i < 9; i++) this.tone(240 - i * 12, { to: 420 - i * 20, at: 1.7 + i * 0.2, length: 0.12, volume: 0.13, shape: 'sine' });
    } else if (name === 'mud' && this.ready(name, 1)) this.chord([392, 494, 587, 784], 0.08, { length: 0.3, volume: 0.13 });
    else if (name === 'magnet' && this.ready(name, 0.05)) {
      this.hiss({ freq: 700, to: 200, length: 0.05, volume: 0.35, type: 'lowpass' });
      this.tone(520, { length: 0.07, volume: 0.09 });
    } else if (name === 'woof' && this.ready(name, 0.6)) for (const at of [0, 0.16]) this.tone(330, { to: 170, at, length: 0.09, volume: 0.13, shape: 'sawtooth' });
  }
}
