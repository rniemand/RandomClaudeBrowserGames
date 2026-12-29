// Hexwright: sounds. Uses shared/sound.js.
class Sound extends Synth {
  play(name) {
    if (!SOUNDS[name] || !this.ready(name, 0.04)) return;
    SOUNDS[name](this);
  }
}
const SOUNDS = {
  pick: s => s.tone(520, { length: 0.07, volume: 0.1 }),
  fly: s => { s.hiss({ freq: 500, to: 1900, length: 0.3, volume: 0.13 }); s.tone(330, { to: 520, length: 0.22, volume: 0.07, shape: 'sine' }); },
  cast: s => s.chord([392, 587, 784, 1175], 0.045, { length: 0.22, volume: 0.1, shape: 'sine' }),
  move: s => s.hiss({ freq: 380, to: 200, length: 0.12, volume: 0.18, type: 'lowpass' }),
  bump: s => { s.tone(150, { to: 60, length: 0.16, volume: 0.35 }); s.hiss({ freq: 900, to: 300, length: 0.1, volume: 0.22 }); },
  harm: s => { s.hiss({ freq: 1500, to: 400, length: 0.13, volume: 0.24 }); s.tone(240, { to: 110, length: 0.14, volume: 0.18, shape: 'square' }); },
  felled: s => { s.tone(420, { to: 90, length: 0.32, volume: 0.18, shape: 'sawtooth' }); s.hiss({ freq: 2400, to: 700, length: 0.3, volume: 0.1 }); },
  sunk: s => { s.tone(700, { to: 110, length: 0.42, volume: 0.17, shape: 'sine' }); s.hiss({ freq: 600, to: 1400, at: 0.42, length: 0.3, volume: 0.25, type: 'lowpass' }); s.tone(180, { to: 420, at: 0.45, length: 0.12, volume: 0.16, shape: 'sine' }); },
  house: s => { s.hiss({ freq: 700, to: 120, length: 0.6, volume: 0.4, type: 'lowpass' }); s.chord([330, 262, 196], 0.14, { length: 0.4, volume: 0.13 }); },
  witch: s => s.chord([494, 392, 294, 220], 0.12, { length: 0.35, volume: 0.13 }),
  ward: s => s.chord([880, 1320], 0.05, { length: 0.35, volume: 0.08, shape: 'sine' }),
  ice: s => s.chord([1760, 2093, 2637], 0.04, { length: 0.25, volume: 0.06, shape: 'sine' }),
  ground: s => { s.hiss({ freq: 300, to: 900, length: 0.3, volume: 0.25, type: 'lowpass' }); s.tone(110, { to: 220, length: 0.28, volume: 0.15 }); },
  toad: s => { s.tone(150, { to: 95, length: 0.13, volume: 0.24, shape: 'square' }); s.tone(150, { to: 95, at: 0.18, length: 0.16, volume: 0.24, shape: 'square' }); },
  strike: s => s.hiss({ freq: 900, to: 2200, length: 0.1, volume: 0.13 }),
  rise: s => { s.hiss({ freq: 160, to: 420, length: 0.35, volume: 0.3, type: 'lowpass' }); s.tone(90, { to: 140, length: 0.3, volume: 0.2 }); },
  walk: s => s.hiss({ freq: 260, to: 180, length: 0.09, volume: 0.13, type: 'lowpass' }),
  back: s => s.chord([660, 440], 0.05, { length: 0.1, volume: 0.09 }),
  bell: s => { for (const [f, v] of [[196, 0.2], [392, 0.1], [588, 0.06]]) s.tone(f, { length: 1.2, volume: v, shape: 'sine' }); },
  crow: s => { for (const at of [0, 0.24]) s.tone(620, { to: 380, at, length: 0.17, volume: 0.13, shape: 'sawtooth' }); },
  dawn: s => s.chord([392, 494, 587, 784, 988], 0.11, { length: 0.7, volume: 0.12 }),
  won: s => s.chord([392, 494, 587, 784, 587, 784, 988, 1175], 0.13, { length: 0.7, volume: 0.13 }),
  lost: s => s.chord([392, 311, 262, 196, 147], 0.2, { length: 0.8, volume: 0.14 }),
};
