// The game's sounds, all synthesised.

class Sounds extends Synth {
  play(name) {
    if (!this.ready(name, 0.04)) return;
    if (name === 'pick') this.tone(520, { to: 660, length: 0.05, volume: 0.1 });
    else if (name === 'back') this.tone(520, { to: 300, length: 0.07, volume: 0.1 });
    else if (name === 'move') this.tone(180, { to: 230, length: 0.1, volume: 0.1 });
    else if (name === 'turn') this.tone(330, { to: 420, length: 0.07, volume: 0.07 });
    else if (name === 'act') this.chord([659, 988], 0.07, { length: 0.14, volume: 0.12, shape: 'sine' });
    else if (name === 'nothing') this.tone(260, { to: 240, length: 0.12, volume: 0.08 });
    else if (name === 'bonk') {
      this.tone(140, { to: 60, length: 0.25, volume: 0.25 });
      this.hiss({ freq: 500, length: 0.12, volume: 0.35 });
    } else if (name === 'woke') for (let i = 0; i < 3; i++) this.tone(600, { to: 900, at: i * 0.28, length: 0.24, volume: 0.1 });
    else if (name === 'no') this.chord([330, 294, 247], 0.13, { length: 0.18, volume: 0.1 });
    else if (name === 'room') this.chord([523, 784], 0.1, { length: 0.16, volume: 0.1 });
    else if (name === 'yes') this.chord([523, 659, 784, 1047, 784, 1047], 0.1, { length: 0.2, volume: 0.11 });
  }
}
