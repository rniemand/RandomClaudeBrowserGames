// The sounds. The music is played by whoever is in the band: every musician hired adds a part.

const BAR = [[0, 4, 7], [5, 9, 12], [7, 11, 14], [0, 4, 7], [9, 12, 16], [5, 9, 12], [7, 11, 14], [0, 7, 12]]; // Chords, in half notes above the key.
const KEYS = [0, 5, -2, 3, 7, 1, -4, 2]; // For each place.
const TUNE = [12, null, 16, 14, 12, null, 7, null, 9, 12, null, 9, 17, null, 16, 14, 11, null, 14, 16, 14, null, 11, 7, 12, 14, 16, null, 19, null, 16, null];

class Sounds extends Synth {
  constructor() {
    super();
    this.music = true;
  }
  // Every half beat. sim says who plays, and who has been shushed.
  half(n, sim) {
    if (!this.music || !this.ready('music', 0.15)) return;
    if (sim.on.stop > 4 * sim.longer) return; // Dead stop.
    const h = n % 8;
    const bar = BAR[Math.floor(n / 8) % 8];
    const key = 220 * 2 ** (KEYS[placeOf(sim.street) % KEYS.length] / 12);
    const note = (half, octave = 0) => key * 2 ** (half / 12 + octave);
    const quiet = sim.monster.hushed;
    const plays = id => sim.levels[id] > 0 && PLAYER[id].section !== quiet;
    const v = (id, volume) => volume * (sim.has(id) ? 1.5 : 1) * (sim.on.swell > 0 ? 1.4 : 1);
    if (plays('olga') && h % 4 === 0) this.tone(note(h ? bar[2] : bar[0], -2), { length: 0.26, volume: v('olga', 0.13) });
    if (plays('pip') && h % 4 === 3) this.tone(note(bar[2], 3), { length: 0.3, volume: v('pip', 0.018), shape: 'sine' });
    if (plays('fenn')) {
      const t = TUNE[n % 32];
      if (t !== null) this.tone(note(t, 1), { length: 0.26, volume: v('fenn', 0.022), shape: 'sawtooth' });
    }
    if (plays('wim') && h % 4 === 2) this.tone(note(bar[h === 2 ? 1 : 2], 2) * 1.012, { length: 0.2, volume: v('wim', 0.03), shape: 'sine' });
    if (plays('baz') && h % 4 === 2) this.hiss({ freq: 2600, to: 1500, length: 0.12, volume: v('baz', 0.06) });
    if (plays('nell') && (h === 0 || h === 3)) for (const b of bar.slice(1)) this.tone(note(b, 1), { length: 0.12, volume: v('nell', 0.016), shape: 'sawtooth' });
    if (plays('otto') && h === 0) this.tone(note(bar[0], -1), { length: 2.1, volume: v('otto', 0.06) });
    if (plays('idris') && h === 0) for (const d of [0, 7]) this.tone(note(d, -1), { length: 2.4, volume: v('idris', 0.012), shape: 'sawtooth' });
    if (plays('rosa') && h === 6) this.tone(note(bar[0], -1) * 0.8, { to: note(bar[0], -1), length: 0.4, volume: v('rosa', 0.03), shape: 'sawtooth' });
    if (plays('kit')) this.tone(note(bar[[0, 2, 1, 2][h % 4]], 1), { length: 0.09, volume: v('kit', 0.035) });
    if (plays('mo') && n % 32 >= 16 && TUNE[(n + 4) % 32] !== null) this.tone(note(TUNE[(n + 4) % 32], 0), { length: 0.3, volume: v('mo', 0.022), shape: 'square' });
  }
  play(name, more) {
    if (!this.ready(name, { thump: 0.04, tap: 0.04, down: 0.08, buy: 0.05 }[name] ?? 0.1)) return;
    if (name === 'thump') this.tone(120, { to: 48, length: 0.2, volume: 0.34, shape: 'sine' });
    else if (name === 'tap') this.tone(170, { to: 90, length: 0.07, volume: 0.13 });
    else if (name === 'down') {
      this.hiss({ freq: 500, to: 1600, length: 0.12, volume: 0.1 });
      this.tone(1175, { at: 0.03, length: 0.06, volume: 0.05 });
    } else if (name === 'gold') this.chord([1047, 1319, 1568, 2093], 0.05, { length: 0.12, volume: 0.09 });
    else if (name === 'gong') {
      this.tone(98, { to: 92, length: 1.6, volume: 0.24, shape: 'sine' });
      this.tone(247, { to: 240, length: 1, volume: 0.07, shape: 'sine' });
      this.hiss({ freq: 3200, to: 700, length: 0.7, volume: 0.06 });
    } else if (name === 'buy') this.tone(520, { to: 700, length: 0.07, volume: 0.09 });
    else if (name === 'star') this.chord([523, 784, 1047], 0.05, { length: 0.14, volume: 0.1 });
    else if (name === 'learn') this.chord([523, 659, 784, 1047], 0.08, { length: 0.22, volume: 0.12 });
    else if (name === 'skill') this.tone(330, { to: 990, length: 0.24, volume: 0.13, shape: 'sawtooth' });
    else if (name === 'boss') this.chord([165, 156, 147], 0.16, { length: 0.3, volume: 0.17, shape: 'sawtooth' });
    else if (name === 'won') this.chord([392, 523, 659, 784, 659, 1047], 0.09, { length: 0.26, volume: 0.14 });
    else if (name === 'lost') this.chord([392, 370, 349, 330], 0.2, { length: 0.34, volume: 0.13, shape: 'sawtooth' });
    else if (name === 'shush') this.hiss({ freq: 5200, length: 0.5, volume: 0.13, q: 0.6 });
    else if (name === 'tour') this.chord([523, 659, 784, 1047, 1319, 1568], 0.12, { length: 0.4, volume: 0.13 });
  }
}
