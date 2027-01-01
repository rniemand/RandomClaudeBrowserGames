// The sounds of Marginalia: a quill, a bell, and what happens in the margin.
const DEED_SOUNDS = {
  eats: 'munch', drinks: 'munch', burns: 'burn', 'puts out': 'splash', waters: 'splash', melts: 'splash', sinks: 'splash', rusts: 'splash', 'blows out': 'wind', 'blows away': 'wind', squeezes: 'wind',
  slays: 'clash', forges: 'clash', smashes: 'clash', opens: 'clash', 'cuts down': 'knock', 'builds with': 'knock', 'digs in': 'knock', tramples: 'knock', 'shines on': 'magic', 'shines through': 'magic', enchants: 'magic', kisses: 'magic', hatches: 'magic', 'sends off': 'magic',
  wakes: 'bell', lulls: 'harp',
};
class Sound extends Synth {
  deed(verb) { this.play(DEED_SOUNDS[verb] ?? 'pop'); }
  play(name) {
    if (!this.ready(name, 0.04)) return;
    if (name === 'letter') this.hiss({ freq: 3200, to: 2400, length: 0.07, volume: 0.1, q: 2 });
    else if (name === 'back') this.hiss({ freq: 2000, to: 3000, length: 0.06, volume: 0.07, q: 2 });
    else if (name === 'write') { for (let i = 0; i < 4; i++) this.hiss({ freq: 2600 + i * 300, length: 0.06, volume: 0.11, q: 2, at: i * 0.07 }); this.tone(392, { length: 0.25, volume: 0.12, at: 0.25 }); }
    else if (name === 'no') this.chord([196, 175], 0.1, { length: 0.16, volume: 0.14 });
    else if (name === 'pop') this.tone(300, { to: 620, length: 0.12, volume: 0.16 });
    else if (name === 'munch') for (let i = 0; i < 3; i++) this.hiss({ freq: 900, to: 400, length: 0.07, volume: 0.25, type: 'lowpass', at: i * 0.11 });
    else if (name === 'burn') this.hiss({ freq: 500, to: 1800, length: 0.5, volume: 0.2 });
    else if (name === 'splash') { this.hiss({ freq: 1600, to: 500, length: 0.35, volume: 0.22 }); this.tone(500, { to: 900, length: 0.1, volume: 0.08, at: 0.1 }); }
    else if (name === 'wind') this.hiss({ freq: 400, to: 1100, length: 0.6, volume: 0.25, q: 3 });
    else if (name === 'clash') this.chord([1240, 1660, 2100], 0.02, { length: 0.3, volume: 0.08, shape: 'square' });
    else if (name === 'knock') for (let i = 0; i < 2; i++) this.tone(190, { to: 110, length: 0.09, volume: 0.3, at: i * 0.14 });
    else if (name === 'magic') this.chord([659, 831, 988, 1319], 0.06, { length: 0.3, volume: 0.1, shape: 'sine' });
    else if (name === 'bell') this.chord([880, 1760, 2350], 0.01, { length: 0.9, volume: 0.1, shape: 'sine' });
    else if (name === 'harp') this.chord([392, 494, 587, 784], 0.1, { length: 0.5, volume: 0.12 });
    else if (name === 'seal') { this.tone(110, { to: 70, length: 0.15, volume: 0.35 }); this.chord([392, 494, 587, 784, 988], 0.09, { length: 0.6, volume: 0.12, at: 0.15 }); }
  }
}
