// Checks Murmuration without a browser: every evening's music and land, and how flights by several kinds of player go.
// Usage, from the repo root: node games/murmuration/tools/balance.mjs [evenings]
import { check, loadRules, mean, same, spread, worker } from '../../../shared/tools/rules.mjs';

const { Tune, Song, Replay, Evening, Flight, PLAYERS, ROLES, MODES, GUESTS, checkRecord, mod, PER_BEAT, AREA, Sound, STRUCK, HELD, CALLS, LEAD } =
  loadRules(import.meta.url, '../../../shared/basics.js', '../../../shared/random.js', '../../../shared/sound.js', '../tune.js', '../sim.js', '../sound.js');
let COUNT = Number(process.argv[2]) || 60;

const DRUMS = ['brushes', 'blocks', 'drum', 'roll', 'wave'];
const ids = Object.keys(PLAYERS), everybody = ids;

// ---- the music ----
function music() {
  let most = 0, grating = 0, sounding = 0;
  for (let seed = 1; seed <= COUNT * 5; seed++) {
    const tune = new Tune(seed), name = `Tune ${seed} (${tune.mode})`;
    check(tune.bars % 8 === 0 && tune.length > 240 && tune.length < 305, `${name} lasts ${tune.length.toFixed()} seconds`);
    const classes = tune.scale.map(s => mod(tune.root + s, 12));
    for (let n = 1; n < 200; n++) check(tune.time(n) > tune.time(n - 1) && tune.stepAt(tune.time(n)) === n && tune.stepAt(tune.time(n) + 0.001) === n + 1, `${name}: steps out of order at ${n}`);
    for (const { length } of tune.phrases) check(length >= 7 && length <= 10, `${name}: a phrase of ${length} notes`);
    for (const phrase of tune.phrases) {
      for (const n of phrase) check(n.degree >= 2 && n.degree <= 18 && n.length > 0, `${name}: a note out of reach, ${n.degree}`);
      check(new Set(phrase.map(n => n.degree)).size >= 3, `${name}: a phrase on fewer than three notes`);
    }
    // Every band and way to fly. With everybody at once it has to sound too.
    for (const band of [[], everybody, everybody.filter((_, i) => (i + seed) % 3 === 0)]) {
      const song = new Song(tune);
      for (const id of band) song.add(0, 'j', id);
      for (const id of Object.keys(GUESTS)) song.add(0, 'g', id);
      for (const slot of [0, 1, 2, 3]) song.add(0, 'k', slot);
      let held = [];
      for (let n = 0; n < tune.steps; n++) {
        if (n % PER_BEAT === 0) song.beat(mod(n * 0.013 + seed, 1), mod(n * 0.007, 1), n % 400 > 360 ? 1 : 0);
        if (n === 640) song.add(n, 'd', 1);
        if (n === 704) song.add(n, 'd', 0);
        const notes = song.notes(n);
        if (n % 7 === 0) notes.push(...song.add(n, 'p', 4 + (n % 11)));
        if (n % 160 === 80) notes.push(...song.add(n, 'b', 1));
        held = held.filter(h => h.until > n);
        for (const note of notes) {
          check(note.a > 0 && note.a <= 1 && note.l > 0 && Number.isFinite(note.p), `${name}: a note that is none: ${JSON.stringify(note)}`);
          if (DRUMS.includes(note.v)) continue;
          check(classes.includes(mod(note.p, 12)), `${name}: ${note.v} plays ${note.p}, out of key`);
          check(note.p >= 30 && note.p <= 100, `${name}: ${note.v} plays ${note.p}`);
          held.push({ until: n + note.l, p: note.p, v: note.v });
          sounding++;
          // A semitone apart, in the same octave, for both as long as they sound.
          if (n % PER_BEAT === 0 && held.some(h => Math.abs(h.p - note.p) === 1)) grating++;
        }
        most = Math.max(most, held.length);
      }
    }
  }
  console.log(`${COUNT * 5} tunes in ${Object.keys(MODES).length} modes, all in key. At most ${most} notes at once. ${(100 * grating / sounding).toFixed(2)}% of notes rub on a beat`);
  check(grating / sounding < 0.01, 'Too many notes grate against each other');
  check(most < 50, 'Too many notes at once for an iPad');
}

// ---- the land ----
function land() {
  const seen = {};
  for (let seed = 1; seed <= COUNT * 5; seed++) {
    const e = new Evening(seed), name = `Evening ${seed}`;
    check(e.places.length === 7 && new Set(e.places.map(p => p.id)).size === 7, `${name}: not seven roosts`);
    check(ROLES.every(r => e.places.some(p => PLAYERS[p.id].role === r)), `${name}: a role is missing`);
    for (const p of e.places) {
      seen[p.id] = (seen[p.id] ?? 0) + 1;
      check(Math.hypot(p.x, p.z) < AREA, `${name}: ${p.id} is too far out`);
      const h = e.land(p.x, p.z), wet = ['boat', 'reeds'].includes(p.place);
      check(wet ? h < -1 : h > 3, `${name}: ${p.place} at ${h.toFixed(1)}`);
      for (const q of e.places) check(p === q || Math.hypot(p.x - q.x, p.z - q.z) >= 290, `${name}: two roosts side by side`);
    }
    check(e.trails.length === 4 && e.trails.every(t => t.notes.every(n => n.y > e.land(n.x, n.z) + 15 && n.y < 112)), `${name}: a phrase in the ground or too high`);
    check(e.strays.length >= 13, `${name}: only ${e.strays.length} small flocks`);
    check(e.land(e.lake.x, e.lake.z) < -1, `${name}: no water at home`);
  }
  check(ids.every(id => seen[id]), 'Somebody never comes');
  check(same(new Evening(7).places, new Evening(7).places), 'The same evening differs');
}

// ---- flights ----
const fly = (seed, player, options = {}) => {
  const flight = new Flight(new Evening(seed), { guest: 'goose', ...options }), heard = [], tally = {};
  const firsts = [], joins = [];
  let steps = 0;
  while (!flight.over) {
    player(flight, steps++);
    flight.step(1 / 60);
    for (const e of flight.events.splice(0)) {
      tally[e.type] = (tally[e.type] ?? 0) + 1;
      if (['join', 'learn', 'guest', 'stray', 'burst', 'falcon'].includes(e.type)) firsts.push(flight.time);
      if (e.type === 'join' || e.type === 'learn') joins.push(flight.time);
      if (e.type === 'notes') heard.push(...e.notes);
    }
    check(flight.y > 2 && flight.y < 118 && Math.hypot(flight.x, flight.z) < AREA + 200, `Evening ${seed}: the flock is at ${[flight.x, flight.y, flight.z].map(Math.round)}`);
    check(steps < 60 * 400, `Evening ${seed} never ends`);
  }
  const { lake } = flight.evening;
  check(Math.hypot(flight.x - lake.x, flight.z - lake.z) < lake.r, `Evening ${seed}: not home in the end, ${Math.hypot(flight.x - lake.x, flight.z - lake.z).toFixed()} away`);
  check(flight.away === 0, `Evening ${seed}: some birds never came back`);
  return { flight, heard, tally, longest: Math.max(...firsts.map((t, i) => t - (firsts[i - 1] ?? 0))), first: firsts[0], done: flight.places.every(p => p.joined) ? joins.at(-1) / flight.tune.length : 1 };
};
const KINDS = {
  'nobody at all': () => {},
  'a small child': (f, n) => { if (n % 90 === 0) { f.turn = mod(Math.sin(n * 12.9898 + f.evening.seed) * 43758.5, 2) - 1; f.climb = f.turn * 0.4; f.hold = n % 720 < 90; } if (n % 360 > 200) f.turn = f.climb = 0; },
  'somebody': (f, n) => {
    if (n % 12) return;
    const g = f.goal(), to = f.aim(g.x, g.y, g.z);
    f.turn = Math.abs(to.turn) > 0.25 ? to.turn : 0.06;
    f.climb = to.climb;
    f.hold = f.hunter?.state === 'circling' && n % 1200 < 800;
  },
  'somebody keen': (f, n) => {
    const g = f.goal(), to = f.aim(g.x, g.y, g.z);
    f.turn = to.turn || 0.06;
    f.climb = to.climb;
    f.hold = f.hunter?.state === 'circling' || (n % 600 > 480 && !g.trail);
  },
};
const play = name => {
  const player = KINDS[name];
  const all = Array.from({ length: COUNT }, (_, i) => fly(i + 1, player)), by = f => mean(all.map(f));
  check(by(r => r.tally.join ?? 0) > 2.5, `${name} finds too few instruments`);
  check(by(r => (r.tally.join ? 1 : 0)) > 0.9, `${name} often finds nobody`);
  if (name === 'somebody keen') check(by(r => r.tally.join) > 6.5 && by(r => r.tally.learn ?? 0) > 3, 'A keen player cannot find it all');
  // A song that is written down has to be the same when it is read again.
  for (const { flight, heard } of all.slice(0, 8)) {
    const { beats, log } = flight.song, text = JSON.stringify({ beats, log }), record = checkRecord(flight.evening.seed, JSON.parse(text));
    check(record, `${name}: a song is not taken back`);
    check(text.length < 9000, `${name}: a song takes ${text.length} letters`);
    const replay = new Replay(flight.evening.seed, record), again = [];
    for (let n = 0; n < flight.tune.steps; n++) again.push(...replay.notes(n));
    const sorted = list => list.map(n => JSON.stringify(n)).sort();
    check(same(sorted(heard), sorted(again)), `${name}: a song is not the same again (${heard.length} and ${again.length} notes)`);
  }
  return [name.padEnd(18), by(r => r.tally.join ?? 0).toFixed(1).padStart(8), by(r => r.tally.learn ?? 0).toFixed(1).padStart(9), `${(100 * by(r => r.tally.guest ?? 0)).toFixed()}%`.padStart(7),
    by(r => r.tally.stray ?? 0).toFixed(1).padStart(11), by(r => r.flight.birds).toFixed().padStart(8), `${(100 * by(r => r.tally.dodge ?? 0)).toFixed()}%`.padStart(13), `${by(r => r.first).toFixed()} s`.padStart(12), `${by(r => r.longest).toFixed()} s`.padStart(12), `${(100 * by(r => r.done)).toFixed()}%`.padStart(16)].join(' ');
};

function mulberry(seed) { return () => (seed = (seed * 16807) % 2147483647) / 2147483647; }
// ---- in time ---- The rules' clock goes by uneven frames, and the sound card by its own. Notes must still come evenly.
function timing() {
  check(ids.every(id => PLAYERS[id].role === 'beat' || STRUCK[id] || HELD[id]) && Object.keys(GUESTS).every(id => CALLS[id]), 'Somebody has no sound');
  {
    const sound = new Sound(), tune = new Tune(3), chance = mulberry(4);
    let card = 5, clock = 0, spare = 0, next = 0, worst = 0, late = 0;
    const errors = [];
    check(sound.when(0, 0) === 0, 'Without sound it should not matter when a note comes');
    sound.ctx = { get currentTime() { return Math.floor(card * 44100 / 512) * 512 / 44100; } };
    for (let frame = 0; frame < 60 * 60; frame++) {
      // Sixty frames a second, give or take, with one that hangs every ten seconds.
      const dt = frame % 600 === 599 ? 0.14 : 1 / 60 + (chance() - 0.5) * 0.008;
      card += dt;
      spare += Math.min(0.1, dt);
      while (spare >= 1 / 60) { spare -= 1 / 60; clock += 1 / 60; }
      while (tune.time(next) < clock + LEAD) {
        const at = sound.when(tune.time(next), clock);
        // The very first is for now.
      if (next && at <= sound.ctx.currentTime + 0.001) late++;
        errors.push(at - tune.time(next));
        next++;
      }
    }
    for (let i = 1; i < errors.length; i++) worst = Math.max(worst, Math.abs(errors[i] - errors[i - 1]));
    console.log(`\nNotes are at most ${(worst * 1000).toFixed(1)} ms uneven, and ${late} of ${errors.length} came too late`);
    check(worst < 0.006 && late === 0, 'The music stumbles');
  }
}

// ---- broken saves ----
function saves() {
  const good = { beats: '0000', log: [[0, 'j', 'harp']] };
  check(checkRecord(5, good), 'A good song is refused');
  for (const bad of [null, 5, [], {}, { beats: 5, log: [] }, { beats: 'zz', log: [] }, { beats: '0', log: [] }, { beats: '00', log: [[0, 'j', 'constructor']] }, { beats: '00', log: [[0, 'x', 1]] }, { beats: '00', log: [[5, 'k', 1], [4, 'k', 2]] }, { beats: '00', log: [[0, 'p', NaN]] }, { beats: '00', log: [[0, 'b', 9]] }, { beats: '00', log: [7] }])
    check(!checkRecord(5, bad), `A broken song is taken: ${JSON.stringify(bad)}`);
  check(!checkRecord(-1, good) && !checkRecord('x', good), 'A song without an evening is taken');
}

// Each part has a thread of its own, and each kind of player.
const PARTS = { music, land };
const run = ([part, count]) => {
  COUNT = count;
  return PARTS[part] ? PARTS[part]() ?? '' : play(part);
};
if (worker) worker(run);
else {
  timing();
  saves();
  const [, , ...rows] = await spread(import.meta.url, [...Object.keys(PARTS), ...Object.keys(KINDS)].map(part => [part, COUNT]));
  console.log('\n                 instruments  phrases  guest  small flocks  birds  falcon fooled  first find  longest wait  band and tune whole at');
  console.log(`${rows.join('\n')}\n\nAll fine.`);
}
