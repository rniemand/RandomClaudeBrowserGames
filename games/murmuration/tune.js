// The music of Murmuration as notes: no page, drawing or sound. Needs basics.js and random.js.
//
// A Tune is what an evening's music is made of: key, chords, tempo and four phrases of melody. A Song is that tune as one
// flight plays it: who has joined, how high and how wildly the flock flies. It writes down what happened, so the same song
// can be played again later from a few kilobytes. Everything that sounds goes through fit() or a chord, which is why it
// cannot go wrong however somebody flies.

// A step is a sixteenth note. A bar has 3 or 4 beats of 4 steps.
const PER_BEAT = 4;
// Each mode: its scale, chords that go round (as steps of the scale, a bar each), and the five notes a melody is made of.
const MODES = {
  major: { scale: [0, 2, 4, 5, 7, 9, 11], loops: [[0, 4, 5, 3], [0, 5, 3, 4], [0, 3, 5, 4], [0, 2, 3, 4], [3, 0, 4, 5]], five: [0, 1, 2, 4, 5] },
  lydian: { scale: [0, 2, 4, 6, 7, 9, 11], loops: [[0, 1, 0, 4], [0, 1, 5, 4], [0, 4, 1, 5]], five: [0, 1, 2, 4, 5] },
  mixolydian: { scale: [0, 2, 4, 5, 7, 9, 10], loops: [[0, 6, 3, 0], [0, 3, 6, 3], [0, 4, 6, 3]], five: [0, 1, 2, 4, 5] },
  dorian: { scale: [0, 2, 3, 5, 7, 9, 10], loops: [[0, 3, 0, 6], [0, 6, 3, 0], [0, 2, 3, 6]], five: [0, 2, 3, 4, 6] },
  minor: { scale: [0, 2, 3, 5, 7, 8, 10], loops: [[0, 5, 2, 6], [0, 3, 5, 6], [0, 6, 5, 2], [0, 2, 6, 3]], five: [0, 2, 3, 4, 6] },
};

// Who can join, by the place where they roost. `role` decides what they play. Saves hold these ids: never rename one.
const PLAYERS = {
  bass: { name: 'Double bass', place: 'barn', at: 'the old barn', role: 'bass', color: 0xd9804a },
  tuba: { name: 'Tuba', place: 'castle', at: 'the castle', role: 'bass', color: 0xe0a83c },
  drum: { name: 'Big drum', place: 'tower', at: 'the water tower', role: 'beat', color: 0xe2604f },
  blocks: { name: 'Wood blocks', place: 'windmill', at: 'the windmill', role: 'beat', color: 0xf0bd7a },
  brushes: { name: 'Brushes', place: 'bandstand', at: 'the bandstand', role: 'beat', color: 0xf08a8a },
  cellos: { name: 'Cellos', place: 'oak', at: 'the great oak', role: 'pad', color: 0x9ccf62 },
  choir: { name: 'Choir', place: 'stones', at: 'the standing stones', role: 'pad', color: 0xb9a4f5 },
  horns: { name: 'Horns', place: 'lighthouse', at: 'the lighthouse', role: 'pad', color: 0xffd257 },
  harp: { name: 'Harp', place: 'pylon', at: 'the singing wires', role: 'run', color: 0x7fd4f2 },
  marimba: { name: 'Marimba', place: 'wood', at: 'the little wood', role: 'run', color: 0x62cf9a },
  piano: { name: 'Piano', place: 'cottage', at: 'the cottage', role: 'run', color: 0xf3e7d0 },
  flute: { name: 'Flute', place: 'reeds', at: 'the reed bed', role: 'lead', color: 0xa9e6cf },
  accordion: { name: 'Accordion', place: 'boat', at: 'the boat', role: 'lead', color: 0xf27fb2 },
  fiddle: { name: 'Fiddle', place: 'town', at: 'the village', role: 'lead', color: 0xffa04d },
  bells: { name: 'Bells', place: 'church', at: 'the church', role: 'shine', color: 0xfff0a8 },
  glass: { name: 'Glass bowls', place: 'greenhouse', at: 'the greenhouse', role: 'shine', color: 0xc4f4ff },
};
const ROLES = ['bass', 'beat', 'pad', 'run', 'lead', 'shine'];

const mod = (a, n) => ((a % n) + n) % n;
// The place in `list` whose turn it is.
const turnOf = (list, turn) => list[mod(turn, list.length)];

class Tune {
  constructor(seed) {
    const chance = dice(hash(`murmuration tune ${seed}`));
    this.mode = chance.pick(Object.keys(MODES));
    const { scale, loops, five } = MODES[this.mode];
    this.scale = scale;
    this.five = five;
    this.loop = chance.pick(loops);
    // The keynote, as a MIDI number: G2 to E3.
    this.root = chance.between(43, 52);
    this.beats = chance.upTo(3) ? 4 : 3;
    this.tempo = this.beats === 3 ? chance.between(88, 116) : chance.between(74, 98);
    this.swing = chance.pick([0, 0, 0.4]);
    this.perBar = this.beats * PER_BEAT;
    this.stepTime = 60 / this.tempo / PER_BEAT;
    this.barTime = this.stepTime * this.perBar;
    // About four and a half minutes, in whole rounds of eight bars.
    this.bars = Math.round(270 / this.barTime / 8) * 8;
    this.steps = this.bars * this.perBar;
    this.length = this.bars * this.barTime;
    this.phrases = [0, 1, 2, 3].map(slot => this.phrase(slot, chance));
  }
  time(step) {
    return (step + [0, 0.5, 1, 0.5][mod(step, 4)] * this.swing) * this.stepTime;
  }
  // The first step that sounds at `time` or later.
  stepAt(time) {
    let n = Math.max(0, Math.floor(time / this.stepTime) - 1);
    while (this.time(n) < time - 1e-9) n++;
    return n;
  }
  chordAt(bar) {
    // It comes to rest at home.
    return bar >= this.bars - 2 ? 0 : this.loop[mod(bar, 4)];
  }
  // A step of the scale as a MIDI number. 0 is the keynote, 7 the one above.
  pitch(degree) {
    return this.root + 12 * Math.floor(degree / 7) + this.scale[mod(degree, 7)];
  }
  inChord(degree, chord) {
    const d = mod(degree - chord, 7);
    return d === 0 || d === 2 || d === 4;
  }
  // The note nearest to the one wanted that sounds well now: one of the chord on a beat, or if it would grate against it.
  fit(degree, chord, strong) {
    const grates = d => [0, 2, 4].some(k => [1, 11].includes(mod(this.pitch(d) - this.pitch(chord + k), 12)));
    const good = d => this.inChord(d, chord) || (!strong && this.five.includes(mod(d, 7)) && !grates(d));
    for (let far = 0; far < 7; far++) for (const d of [degree - far, degree + far]) if (good(d)) return d;
    return degree;
  }
  // `count` notes of the chord from `low` upwards, as MIDI numbers.
  ladder(chord, low, count) {
    const classes = [0, 2, 4].map(k => mod(this.pitch(chord + k), 12)), out = [];
    for (let p = Math.ceil(low); out.length < count; p++) if (classes.includes(mod(p, 12))) out.push(p);
    return out;
  }
  // The note of this name, 0 for the chord's lowest, 1 and 2 for the others, from `low` upwards.
  from(chord, part, low) {
    const p = this.pitch(chord + part * 2);
    return low + mod(p - low, 12);
  }
  // Two bars of melody: [{ at: step, degree, length }]. It fits the chords of its place in the round.
  phrase(slot, chance) {
    for (;;) {
      const notes = this.line(slot, chance);
      // Not a tune if it stays on a few notes.
      if (new Set(notes.map(n => n.degree)).size >= 4) return notes;
    }
  }
  line(slot, chance) {
    const beats = this.beats * 2, CELLS = [[0], [0], [0, 2], [0, 2], [0, 3], [2], [0, 2, 3]];
    let at;
    do {
      at = [];
      // The last beats are for taking breath.
      for (let b = 0; b < beats - 1; b++) {
        const cell = b === 0 ? [0] : b === beats - 2 ? (chance.upTo(2) ? [0] : []) : chance.pick(CELLS);
        for (const s of cell) at.push(b * PER_BEAT + s);
      }
    } while (at.length < 7 || at.length > 10);
    let want = chance.pick([7, 9, 11]), before = 99, again = 0;
    const notes = at.map((step, i) => {
      const chord = this.loop[mod(slot * 2 + Math.floor(step / this.perBar), 4)], last = i === at.length - 1;
      if (i) want += chance.pick([-2, -1, -1, 1, 1, 2, 3, -3]);
      // Back towards the middle.
      if (want > 14) want -= 3;
      if (want < 5) want += 3;
      if (last && slot % 2) want = 7;
      let degree = this.fit(want, chord, last || step % PER_BEAT === 0);
      again = degree === before ? again + 1 : 0;
      if (again > 1) degree = this.fit(degree + (degree > 9 ? -2 : 2), chord, last || step % PER_BEAT === 0);
      before = want = degree;
      return { at: step, degree };
    });
    notes.forEach((n, i) => { n.length = Math.min(8, (notes[i + 1]?.at ?? n.at + 6) - n.at); });
    return notes;
  }
}

// One evening's performance. A note is { v: voice, p: MIDI number, l: length in steps, a: how loud, 0 to 1 }.
class Song {
  constructor(tune) {
    this.tune = tune;
    this.band = [];
    this.known = [];
    this.guests = [];
    this.solo = null;
    this.danger = false;
    this.high = this.wild = this.close = 0;
    this.octave = 0;
    this.beats = '';
    this.log = [];
  }
  // How the flock flies on this beat, each from 0 to 1. Kept as coarsely as it is written down, so that a repeat is the same.
  beat(high, wild, close) {
    const k = Math.round(clamp(high) * 5) + Math.round(clamp(wild) * 5) * 6;
    this.take(k.toString(36) + Math.round(clamp(close) * 5));
  }
  take(text) {
    const k = parseInt(text[0], 36);
    this.beats += text;
    this.high = (k % 6) / 5;
    this.wild = Math.floor(k / 6) / 5;
    this.close = Number(text[1]) / 5;
  }
  // Something that happens from a step on: j joins, k a phrase is known, d danger on or off, g a guest joins,
  // p a note is caught, b a burst.
  add(step, kind, value) {
    // In the order of the steps: a note that is caught may come a step before somebody who joins.
    let i = this.log.length;
    while (i && this.log[i - 1][0] > step) i--;
    this.log.splice(i, 0, [step, kind, value]);
    return this.apply(step, kind, value);
  }
  apply(step, kind, value) {
    const { tune } = this;
    if (kind === 'j') {
      if (!this.band.includes(value)) this.band.push(value);
      if (step) this.solo = { id: value, until: step + tune.perBar * 4 };
    } else if (kind === 'k' && !this.known.includes(value)) this.known.push(value);
    else if (kind === 'd') this.danger = !!value;
    else if (kind === 'g') this.guests.push(value);
    else if (kind === 'p') return [this.caught(step, value)];
    else if (kind === 'b') return this.burst(step, value);
    return [];
  }
  caught(step, degree) {
    const d = this.tune.fit(degree, this.tune.chordAt(Math.floor(step / this.tune.perBar)), step % PER_BEAT === 0);
    return { v: 'mote', p: this.tune.pitch(d) + 12, l: Math.min(4, this.tune.perBar - (step % this.tune.perBar)), a: 0.8 };
  }
  // The flock bursts open: the chord runs up, and a wave of wings.
  burst(step, strength) {
    const chord = this.tune.chordAt(Math.floor(step / this.tune.perBar));
    const run = this.tune.ladder(chord, this.tune.root + 12, Math.round(3 + strength * 5));
    return [{ v: 'wave', p: 60, l: 12, a: strength }, ...run.map((p, i) => ({ v: 'mote', p, l: 6, a: 0.35 + 0.35 * strength, late: i * 0.45 })),
      { v: 'boom', p: this.tune.from(chord, 0, 31), l: 8, a: strength }];
  }
  // All that starts on this step.
  notes(step) {
    const { tune, band } = this, { perBar, beats } = tune;
    const bar = Math.floor(step / perBar), st = step % perBar, beat = Math.floor(st / PER_BEAT), sub = st % PER_BEAT;
    const chord = tune.chordAt(bar), round = Math.floor(bar / 8), { high, wild, close } = this;
    if (bar >= tune.bars) return [];
    const ending = bar >= tune.bars - 2, out = [];
    // Close together they hush: only the long notes go on.
    const hush = 1 - 0.85 * close;
    const solo = this.solo && step < this.solo.until && !ending ? this.solo.id : null;
    const say = (v, p, l, a) => {
      const loud = a * (v === solo ? 1.3 : solo ? 0.72 : 1) * (v in PLAYERS && PLAYERS[v].role !== 'pad' ? hush : 1);
      if (loud > 0.04) out.push({ v, p, l, a: Math.min(1, loud) });
    };
    // Who of a role plays: one at a time, so that a full band does not become mud. Whoever has just joined comes first.
    const who = role => {
      const all = band.filter(id => PLAYERS[id].role === role);
      return all.includes(solo) ? solo : turnOf(all, round);
    };

    // The air itself: two notes of the chord, so that it is never silent.
    if (st === 0) {
      say('air', tune.from(chord, 0, 43), perBar, 0.55);
      say('air', tune.from(chord, 2, 50), perBar, 0.4);
    }
    if (ending) {
      this.last(bar, st, say);
      return out;
    }
    if (this.danger) {
      // A low roll that grows with the bar, and nothing that dances.
      if (sub % 2 === 0 || wild > 0.5) say('roll', 36, 1, 0.3 + 0.5 * st / perBar);
      if (st === 0) for (const p of tune.ladder(chord, tune.root + 12, 3)) say('air', p, perBar, 0.3);
      return out;
    }

    // ---- bass ----
    const bass = who('bass');
    if (bass) {
      const low = tune.from(chord, 0, 33), fifth = tune.from(chord, 2, 33);
      if (bass === 'bass') {
        if (st === 0) say('bass', low, 6, 0.9);
        else if (beats === 4 ? st === 6 : st === 8) say('bass', low, 2, 0.55);
        else if (beats === 4 && st === 8) say('bass', fifth, 5, 0.75);
        else if (st === perBar - 2 && wild > 0.35) say('bass', tune.from(tune.chordAt(bar + 1), 2, 33), 2, 0.6);
        else if (sub === 0 && wild > 0.7) say('bass', tune.from(chord, 1, 33), 3, 0.6);
      } else if (st === 0) say('tuba', low, 3, 0.85);
      else if (beats === 4 ? st === 8 : st === 8 && bar % 2) say('tuba', fifth, 3, 0.7);
      else if (sub === 2 && wild > 0.7) say('tuba', low, 1, 0.45);
    }

    // ---- beat ---- It rests for half a round now and then.
    const drum = who('beat'), rest = round % 3 === 2 && bar % 8 < 4 && drum !== solo;
    const fill = bar % 8 === 7 && beat === beats - 1;
    if (drum && !rest) {
      if (drum === 'brushes') {
        if (st === 0 || (beats === 4 && st === 10)) say('brushes', 1, 1, 0.75);
        if (beats === 4 ? beat % 2 && sub === 0 : beat && sub === 0) say('brushes', 2, 1, beats === 4 ? 0.7 : 0.45);
        if (sub % 2 === 0 || wild > 0.5) say('brushes', 3, 1, sub === 2 ? 0.5 : 0.3);
        if (fill && sub) say('brushes', 2, 1, 0.3 + sub * 0.12);
      } else if (drum === 'blocks') {
        const PATTERN = beats === 4 ? [0, 3, 6, 10, 12] : [0, 4, 6, 10];
        if (PATTERN.includes(st)) say('blocks', st % 8 === 0 ? 1 : 2, 1, st ? 0.55 : 0.75);
        if (sub === 2 || (wild > 0.5 && sub % 2)) say('blocks', 3, 1, 0.4);
        if (fill) say('blocks', 2 - sub % 2, 1, 0.5);
      } else {
        if (st === 0) say('drum', 1, 1, 0.9);
        else if (beats === 4 ? st === 7 || st === 10 : st === 8) say('drum', 2, 1, 0.45);
        else if (fill || (wild > 0.65 && sub === 2)) say('drum', 2, 1, 0.35 + sub * 0.1);
      }
    }

    // ---- long notes ---- Higher flight moves the chord up, one note at a time.
    const pad = who('pad'), up = Math.round(high * 9);
    if (pad === 'cellos' && st === 0) for (const p of tune.ladder(chord, 50 + up, 3)) say('cellos', p, perBar, 0.6);
    if (pad === 'choir' && st === 0) for (const p of tune.ladder(chord, 57 + up, 3)) say('choir', p, perBar, 0.55);
    if (pad === 'horns') {
      if (st === 0) for (const p of tune.ladder(chord, 52 + up, 2)) say('horns', p, perBar, 0.5);
      if (bar % 4 === 3 && st === PER_BEAT * (beats - 2)) say('horns', tune.from(chord, 0, 64), 6, 0.65);
    }

    // ---- running notes ---- Wild flight doubles them.
    const run = who('run');
    if (run === 'harp' && (sub % 2 === 0 || wild > 0.55)) {
      const steps = tune.ladder(chord, 53 + up, 7), every = wild > 0.55 ? 1 : 2, k = Math.floor(st / every) + (bar % 2) * 3;
      say('harp', steps[6 - Math.abs(6 - (k % 12))], Math.min(6, perBar - st), st === 0 ? 0.75 : 0.52);
    } else if (run === 'marimba') {
      const HITS = beats === 4 ? [0, 3, 6, 8, 11, 14] : [0, 3, 6, 9], k = HITS.indexOf(st);
      if (k >= 0) say('marimba', tune.ladder(chord, 55 + up, 5)[[0, 2, 1, 3, 2, 4][k]], 2, k ? 0.6 : 0.8);
      else if (wild > 0.5 && sub % 2) say('marimba', tune.ladder(chord, 67 + up, 3)[st % 3], 2, 0.4);
    } else if (run === 'piano') {
      if (st === 0) say('piano', tune.from(chord, 0, 48), 8, 0.6);
      else if (sub === 0) for (const p of tune.ladder(chord, 57 + up, 3)) say('piano', p, 3, 0.4);
      else if (sub === 2 && wild > 0.45) say('piano', tune.ladder(chord, 69 + up, 3)[beat % 3], 3, 0.45);
    }

    // ---- melody ---- The phrases that are known, in their places. A bird whistles them until somebody with a tune joins.
    const slot = Math.floor((bar % 8) / 2), at = (bar % 2) * perBar + st;
    const leads = band.filter(id => PLAYERS[id].role === 'lead');
    const lead = leads.includes(solo) ? solo : leads.length ? turnOf(leads, slot + round) : 'whistle';
    // An octave is for a whole phrase, or it would jump in the middle.
    if (at === 0) this.octave = high > 0.62 ? 12 : 0;
    if (this.known.includes(slot)) {
      const n = tune.phrases[slot].find(m => m.at === at);
      if (n) say(lead, tune.pitch(n.degree) + 12 + this.octave, n.length, at % perBar === 0 ? 0.8 : 0.68);
    } else if (lead !== 'whistle' && at === 0) say(lead, tune.from(chord, slot % 2 ? 1 : 2, 64), perBar * 2 - 4, 0.45);

    // ---- what shines on top ----
    const shine = who('shine');
    if (shine === 'bells') {
      if (st === 0 && bar % 2 === 0) say('bells', tune.from(chord, 0, 72), 12, 0.6);
      if (bar % 8 === 7 && sub === 0) say('bells', tune.ladder(chord, 72, 5)[4 - beat], 8, 0.5);
      if (wild > 0.6 && sub === 0 && beat === 1) say('bells', tune.from(chord, 2, 72), 8, 0.4);
    } else if (shine === 'glass') {
      if (st === 6 || (bar % 2 && st === 2)) say('glass', tune.ladder(chord, 77 + up, 3)[(bar + st) % 3], 10, 0.5);
      if (wild > 0.6 && sub === 3) say('glass', tune.ladder(chord, 84, 4)[beat], 4, 0.3);
    }

    // A guest calls once in four bars, each in its own place. It knows the chord too.
    this.guests.forEach((id, i) => {
      if (bar % 4 !== (i * 3 + 1) % 4 || Math.floor(bar / 4) % Math.ceil(this.guests.length / 4) !== Math.floor(i / 4)) return;
      const first = ((i % beats) * PER_BEAT + 2) % perBar;
      if (st === first || st === first + 2) say(`call-${id}`, tune.from(chord, st === first ? 2 : 0, 60), 2, 0.6);
    });
    return out;
  }
  // The last two bars: everybody comes home on one long chord, and then a bell for the night.
  last(bar, st, say) {
    const { tune, band } = this, { perBar } = tune;
    if (bar === tune.bars - 2 && st % 2 === 0) {
      const id = band[st / 2], role = PLAYERS[id]?.role, low = { pad: 52, run: 60, lead: 67, shine: 76 }[role];
      if (role === 'beat') say(id, 1, 1, 0.7);
      else if (id) say(id, low ? tune.ladder(0, low, 3)[(st / 2) % 3] : tune.from(0, 0, 33), perBar * 2 - st, 0.7);
    }
    if (bar === tune.bars - 1 && st === PER_BEAT) say('mote', tune.pitch(14), 8, 0.6);
    if (bar === tune.bars - 1 && st === PER_BEAT * 2) say('mote', tune.pitch(7), 8, 0.5);
  }
}

// Plays a song that was written down. Ask for every step in order.
class Replay {
  constructor(seed, { beats, log }) {
    this.tune = new Tune(seed);
    this.song = new Song(this.tune);
    this.text = beats;
    this.log = log;
    this.at = 0;
  }
  notes(step) {
    const { song, text } = this, extra = [];
    for (; this.at < this.log.length && this.log[this.at][0] <= step; this.at++) extra.push(...song.apply(...this.log[this.at]));
    const k = (step / PER_BEAT) * 2;
    if (step % PER_BEAT === 0 && k + 1 < text.length) song.take(text.slice(k, k + 2));
    return [...song.notes(step), ...extra];
  }
}

// A song from a save, or null if any of it makes no sense.
const KINDS = { j: v => own(PLAYERS, v), k: v => isWhole(v, 0, 3), d: v => v === 0 || v === 1, g: v => own(GUESTS, v), p: v => isWhole(v, 0, 30), b: v => v >= 0 && v <= 1 };
function checkRecord(seed, record) {
  if (!isWhole(seed, 0, 4294967295) || !isObject(record) || typeof record.beats !== 'string' || !Array.isArray(record.log)) return null;
  const { beats, log } = record;
  if (beats.length > 4000 || !/^([0-9a-z][0-5])*$/.test(beats) || log.length > 4000) return null;
  let before = 0;
  for (const entry of log) {
    if (!Array.isArray(entry) || entry.length !== 3) return null;
    const [step, kind, value] = entry;
    if (!isWhole(step, before, 1e5) || !own(KINDS, kind) || !KINDS[kind](value)) return null;
    before = step;
  }
  return { beats, log };
}
