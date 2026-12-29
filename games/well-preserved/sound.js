// Well Preserved: the sounds, on top of shared/sound.js.

class Sound extends Synth {
  play(name, extra) {
    const at = (gap, make) => { if (this.ready(name, gap)) make(); };
    const up = Math.random() * 0.12 + 0.94;
    if (name === 'sold') at(0.09, () => this.tone((extra > 8 ? 1175 : extra > 2 ? 988 : 740) * up, { length: 0.07, volume: 0.035, shape: 'sine' }));
    else if (name === 'belt') at(0.03, () => { this.hiss({ freq: 500, length: 0.06, volume: 0.14 }); this.tone(330, { to: 440, length: 0.09, volume: 0.1 }); });
    else if (name === 'cell') at(0.03, () => this.tone(420 + (extra % 12) * 22, { length: 0.03, volume: 0.05, shape: 'sine' }));
    else if (name === 'build') at(0.05, () => { this.hiss({ freq: 300, to: 120, length: 0.12, volume: 0.3, type: 'lowpass' }); this.chord([392, 523], 0.06, { length: 0.1, volume: 0.1 }); });
    else if (name === 'upgrade') at(0.05, () => this.chord([523, 659, 784], 0.06, { length: 0.14, volume: 0.1 }));
    else if (name === 'remove' || name === 'rub') at(0.05, () => this.tone(420, { to: 210, length: 0.1, volume: 0.09 }));
    else if (name === 'no') at(0.15, () => this.tone(190, { to: 150, length: 0.14, volume: 0.12 }));
    else if (name === 'tap') at(0.03, () => this.tone(620, { to: 700, length: 0.04, volume: 0.07, shape: 'sine' }));
    else if (name === 'light') at(0.2, () => { this.hiss({ freq: 500, to: 2600, length: 0.6, volume: 0.09 }); this.chord([440, 554, 659], 0.09, { length: 0.35, volume: 0.06, shape: 'sine' }); });
    else if (name === 'tin') at(0.2, () => this.chord([659, 784, 988, 1319], 0.08, { length: 0.25, volume: 0.09 }));
    else if (name === 'card') at(0.1, () => this.chord([523, 784, 1047], 0.07, { length: 0.22, volume: 0.09 }));
    else if (name === 'fire') {
      if (extra === 'ladle') { if (this.ready('ladle', 0.1)) this.tone(210, { to: 95, length: 0.16, volume: 0.13 }); }
      else if (extra === 'sprinkler') { if (this.ready('sprinkler', 0.12)) this.hiss({ freq: 3200, to: 1800, length: 0.12, volume: 0.035 }); }
      else if (this.ready('slinger', 0.07)) this.tone(560 * up, { to: 260, length: 0.06, volume: 0.05 });
    } else if (name === 'hit') at(0.06, () => this.hiss({ freq: 900 * up, to: 300, length: 0.09, volume: extra ? 0.16 : 0.07, type: 'lowpass' }));
    else if (name === 'dead') at(0.06, () => { this.tone(300 * up, { to: 90, length: 0.12, volume: 0.09 }); this.hiss({ freq: 700, to: 200, length: 0.1, volume: 0.09 }); });
    else if (name === 'bite') at(0.1, () => { this.hiss({ freq: 2500, to: 900, length: 0.2, volume: 0.25, q: 3 }); this.tone(220, { to: 110, length: 0.3, volume: 0.16 }); });
    else if (name === 'knock') at(0.12, () => this.tone(140 * up, { to: 80, length: 0.1, volume: 0.12 }));
    else if (name === 'stir') at(0.3, () => { this.tone(95, { to: 170, length: 0.6, volume: 0.13, shape: 'sawtooth' }); this.tone(99, { to: 180, length: 0.6, volume: 0.1, shape: 'sawtooth' }); });
    else if (name === 'dusk') at(0.5, () => this.chord([440, 349, 294], 0.22, { length: 0.6, volume: 0.09, shape: 'sine' }));
    else if (name === 'dawn') at(0.5, () => this.chord([294, 370, 440, 587], 0.14, { length: 0.45, volume: 0.09, shape: 'sine' }));
    else if (name === 'nestDown') at(0.5, () => { this.hiss({ freq: 1200, to: 80, length: 0.9, volume: 0.45, type: 'lowpass' }); this.chord([196, 262, 330, 392], 0.1, { at: 0.2, length: 0.4, volume: 0.11 }); });
    else if (name === 'boss') at(0.5, () => { this.tone(65, { to: 130, length: 1.1, volume: 0.26, shape: 'sawtooth' }); this.chord([196, 185, 196], 0.3, { length: 0.35, volume: 0.13 }); });
    else if (name === 'won') at(1, () => this.chord([523, 659, 784, 1047, 784, 1047, 1319], 0.13, { length: 0.4, volume: 0.13 }));
    else if (name === 'lost') at(1, () => this.chord([392, 349, 311, 262], 0.24, { length: 0.5, volume: 0.13 }));
  }
}
