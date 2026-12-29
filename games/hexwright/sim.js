// Hexwright: rules and balance. No drawing, no browser features. Uses shared/random.js.
//
// A board is plain data and small enough to copy thousands of times, which is how the solver looks ahead.
// Chance is never stored: each use makes its dice from the run's seed, the night and the turn.

// ---------------------------------------------------------------- the hexes

const RADIUS = 3; // 37 hexes with a flat top. q goes right, r goes down.
const DIRS = [[0, -1], [1, -1], [1, 0], [0, 1], [-1, 1], [-1, 0]]; // clockwise, from straight up
const HEXES = [];
for (let q = -RADIUS; q <= RADIUS; q++) for (let r = -RADIUS; r <= RADIUS; r++) if (Math.abs(q + r) <= RADIUS) HEXES.push([q, r]);
const hexAt = (q, r) => HEXES.findIndex(h => h[0] === q && h[1] === r); // -1 is off the board
const NEXT = HEXES.map(([q, r]) => DIRS.map(d => hexAt(q + d[0], r + d[1])));
const FAR = HEXES.map(a => HEXES.map(b => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]), Math.abs(a[0] + a[1] - b[0] - b[1]))));
const MIDDLE = hexAt(0, 0);
// LINE[a][b] is the direction from a to b if they are in a straight line, or -1.
const LINE = HEXES.map(() => HEXES.map(() => -1));
NEXT.forEach((_, a) => DIRS.forEach((_, d) => { for (let b = NEXT[a][d]; b >= 0; b = NEXT[b][d]) LINE[a][b] = d; }));
const HOP = HEXES.map(a => HEXES.map(b => [b[0] - a[0], b[1] - a[1]]));

const GRASS = 0, WELL = 1, HEDGE = 2;
const WITCH = 0, FOE = 1, HOUSE = 2; // whose side a unit is on
const THORNS = 2; // the harm a hedge does

// ---------------------------------------------------------------- witches, spells and creatures

const WITCHES = {
  sorrel: { name: 'Sorrel', craft: 'Wind', spell: 'gust', hp: 3, move: 3, need: 0 },
  bryony: { name: 'Bryony', craft: 'Broomstick', spell: 'clout', hp: 4, move: 3, need: 0 },
  damson: { name: 'Damson', craft: 'Kettles', spell: 'thunder', hp: 3, move: 2, need: 0 },
  nettle: { name: 'Nettle', craft: 'Persuasion', spell: 'hither', hp: 3, move: 3, need: 3 },
  tansy: { name: 'Tansy', craft: 'Mischief', spell: 'swap', hp: 3, move: 4, need: 5 },
  yarrow: { name: 'Yarrow', craft: 'Frost', spell: 'frost', hp: 3, move: 2, need: 8 },
};

// `aim` is what can be chosen:
//   line    the first thing in a straight line
//   near    something next to the witch
//   reach   something within `far` hexes
//   lob     any hex from `from` to `far` away, even an empty one
//   ground  an empty hex within `far`
//   way     a direction, shown on the hex next to her
//   self    nothing to choose
// `uses` is how often a night, if limited. Numbers in pairs are before and after sharpening.
const SPELLS = {
  gust: { name: 'Gust', aim: 'line', push: [2, 3], text: s => `The first thing in a line is shoved ${s.push} hexes.` },
  clout: { name: 'Clout', aim: 'near', harm: [2, 3], text: s => `${s.harm} harm to something next to her, and a shove.` },
  thunder: { name: 'Thunderpot', aim: 'lob', from: 2, far: [4, 4], harm: [1, 2], text: s => `Lob it 2 to ${s.far} away: ${s.harm} harm there, and all around it are shoved outwards.` },
  hither: { name: 'Come Hither', aim: 'line', harm: [0, 1], text: s => `Drags the first thing in a line right up to her${s.harm ? ', with 1 harm' : ''}.` },
  swap: { name: 'Changing Places', aim: 'reach', far: [3, 6], text: s => `She trades places with anything ${s.far > 5 ? 'at all' : `within ${s.far}`}.` },
  frost: { name: 'Hoarfrost', aim: 'line', harm: [0, 1], text: s => `Freezes the first thing in a line: it misses its next blow${s.harm ? ' and takes 1 harm' : ''}.` },
  sparks: { name: 'Sparks', aim: 'way', harm: [1, 2], text: s => `${s.harm} harm to every creature in a line. Friends are spared.` },
  shoo: { name: 'Shoo!', aim: 'self', push: [1, 2], text: s => `Everything next to her is shoved ${s.push === 1 ? 'away' : `${s.push} hexes away`}.` },
  toss: { name: 'Over the Shoulder', aim: 'near', harm: [1, 2], text: s => `Throws something next to her to her other side, with ${s.harm} harm.` },
  face: { name: 'About Face', aim: 'reach', far: [3, 6], text: s => `A creature ${s.far > 5 ? 'anywhere' : `within ${s.far}`} aims the opposite way.` },
  ward: { name: 'Ward', aim: 'reach', far: [3, 6], text: s => `A house or witch ${s.far > 5 ? 'anywhere' : `within ${s.far}`} shrugs off the next harm.` },
  hedge: { name: 'Quickthorn', aim: 'ground', far: [3, 3], uses: [1, 2], text: s => `Grows a hedge on an empty hex within ${s.far}.` },
  well: { name: 'Sudden Well', aim: 'ground', far: [2, 2], uses: [1, 2], text: s => `Opens a well on an empty hex within ${s.far}.` },
  toad: { name: 'Toad', aim: 'reach', far: [3, 3], uses: [1, 2], text: s => `Turns a creature within ${s.far} into a harmless toad.` },
};
const LEARNT = ['sparks', 'shoo', 'toss', 'face', 'ward', 'hedge', 'well', 'toad', 'gust', 'clout', 'hither', 'frost'];
const SLOTS = 3;
const UP = ['push', 'harm', 'far', 'uses'];
// A spell with the numbers that count for this witch.
const FORMS = Object.fromEntries(Object.entries(SPELLS).map(([id, s]) => [id, [0, 1].map(up => {
  const form = { id, name: up ? `${s.name}+` : s.name, aim: s.aim, from: s.from ?? 0, up: !!up };
  for (const key of UP) form[key] = s[key] ? s[key][up] : key === 'far' ? 9 : 0;
  form.text = s.text(form) + (form.uses ? ` ${form.uses === 1 ? 'Once' : 'Twice'} a night.` : '');
  return form;
})]));
const formOf = spell => FORMS[spell.id][spell.up ? 1 : 0];

// `hit` is how it strikes. All blows keep their direction when the creature is moved.
const FOES = {
  bogle: { name: 'Bogle', hp: 2, move: 3, hit: 'claw', harm: 1, text: 'Claws the hex in front of it.' },
  newt: { name: 'Spitting Newt', hp: 2, move: 2, hit: 'spit', harm: 1, text: 'Spits in a straight line and hits the first thing in the way.' },
  bat: { name: 'Flittermouse', hp: 1, move: 5, hit: 'claw', harm: 1, fly: true, text: 'Bites the hex in front of it. It flies, so wells cannot catch it.' },
  tusker: { name: 'Tusker', hp: 3, move: 2, hit: 'charge', harm: 1, text: 'Charges until it hits something. It does not look out for wells or hedges.' },
  puff: { name: 'Puffball', hp: 2, move: 2, hit: 'lob', harm: 1, text: 'Lobs spores over everything in between.' },
  stump: { name: 'Old Stump', hp: 4, move: 2, hit: 'sweep', harm: 1, text: 'Sweeps three hexes in front of it.' },
  moth: { name: 'Candlemoth', hp: 1, move: 3, hit: 'none', harm: 0, fly: true, text: 'Strikes nobody, but wards another creature every turn.' },
  stag: { name: 'The Stag', hp: 5, move: 3, hit: 'gallop', harm: 1, boss: true, fly: true, text: 'Gallops right across the board through everyone in its way. It leaps wells.' },
  oak: { name: 'The Hollow Oak', hp: 6, move: 2, hit: 'rays', harm: 1, boss: true, heavy: true, text: 'Cannot be moved. Throws acorns three ways at once, and each hits the first thing in its line.' },
  toad: { name: 'Toad', hp: 1, move: 1, hit: 'none', harm: 0, text: 'Was something worse a moment ago.' },
};

// Each night: how many creatures start, how many come up after each turn, the most at once, and who they can be.
const NIGHTS = [
  { start: 3, rise: 1, most: 4, pool: ['bogle', 'bogle', 'newt'] },
  { start: 3, rise: 1, most: 5, pool: ['bogle', 'newt', 'bat'] },
  { start: 4, rise: 2, most: 5, pool: ['bogle', 'newt', 'tusker', 'puff'] },
  { start: 3, rise: 2, most: 5, boss: 'stag', pool: ['bogle', 'newt', 'bat', 'tusker'] },
  { start: 5, rise: 2, most: 6, pool: ['newt', 'tusker', 'puff', 'stump', 'moth'] },
  { start: 5, rise: 3, most: 7, pool: ['bogle', 'tusker', 'puff', 'stump', 'moth', 'bat'] },
  { start: 5, rise: 3, most: 7, boss: 'oak', pool: ['newt', 'tusker', 'puff', 'stump', 'bat'] },
];
const TURNS = 4, CANDLES = 6, HOUSES = 5;

// Each adds to the ones before.
const MOONS = [
  { name: 'New Moon', text: 'The nights as they come.' },
  { name: 'Crescent', text: 'One more creature starts each night.' },
  { name: 'Half Moon', text: 'Five candles instead of six.' },
  { name: 'Gibbous', text: 'The first creatures come warded.' },
  { name: 'Full Moon', text: 'Dawn takes one turn longer.' },
  { name: 'Blood Moon', text: 'Every witch has 1 life less.' },
];

// Something the village would like. Granting it means a second choice in the morning.
const WISHES = {
  houses: { text: 'Lose no house', done: t => t.lost === 0, keep: true },
  sink: { text: n => `Drop ${n} down a well`, count: 'sunk', goal: 2 },
  fell: { text: n => `Get rid of ${n} creatures`, count: 'felled', goal: 5 },
  unhurt: { text: 'Let witches be hurt three times at most', done: t => t.hurt <= 3, keep: true },
  feud: { text: () => 'Make creatures hit each other twice', count: 'feud', goal: 2 },
  stopper: { text: n => `Stand on ${n} burrows as they open`, count: 'stopped', goal: 2 },
};
const wishText = id => { const w = WISHES[id]; return w.count ? w.text(w.goal) : w.text; };
const wishDone = (id, tally) => { const w = WISHES[id]; return w.count ? tally[w.count] >= w.goal : w.done(tally); };

// ---------------------------------------------------------------- a board

const newTally = () => ({ lost: 0, sunk: 0, felled: 0, hurt: 0, feud: 0, stopped: 0 });
const makeUnit = (id, side, type, at, hp, more = {}) => ({
  id, side, type, at, hp, max: hp, move: 0, ward: false, ice: false, aim: null, flown: false, done: false, spells: null, used: null, ...more,
});
const copyBoard = b => ({
  turn: b.turn, last: b.last, next: b.next, ground: b.ground, mounds: b.mounds,
  tally: { lost: b.tally.lost, sunk: b.tally.sunk, felled: b.tally.felled, hurt: b.tally.hurt, feud: b.tally.feud, stopped: b.tally.stopped },
  units: b.units.map(u => ({
    id: u.id, side: u.side, type: u.type, at: u.at, hp: u.hp, max: u.max, move: u.move, ward: u.ward, ice: u.ice, aim: u.aim,
    flown: u.flown, done: u.done, spells: u.spells, used: u.used,
  })),
});
// Who is on a hex. A witch who is out has left it.
const unitAt = (b, at) => {
  for (const u of b.units) if (u.at === at && u.hp > 0) return u;
  return null;
};
const unitOf = (b, id) => b.units.find(u => u.id === id);
const standing = b => b.units.filter(u => u.side === WITCH && u.hp > 0);
const foesOf = b => b.units.filter(u => u.side === FOE);
const flies = u => u.side === WITCH || !!FOES[u.type]?.fly;
const fixed = u => u.side === HOUSE || !!FOES[u.type]?.heavy;

// `ev` collects what happened, for drawing. The solver leaves it out.
function remove(b, u, how, ev) {
  u.hp = 0;
  if (u.side === WITCH) { u.done = true; u.at = -1; }
  else b.units.splice(b.units.indexOf(u), 1);
  if (u.side === HOUSE) b.tally.lost++;
  if (u.side === FOE) { b.tally.felled++; if (how === 'sunk') b.tally.sunk++; }
  if (ev) ev.push({ t: 'gone', id: u.id, how });
}
function harm(b, u, n, ev, by) {
  if (n <= 0 || u.hp <= 0) return;
  if (by && by.side === FOE && u.side === FOE && by !== u) b.tally.feud++;
  if (u.ward) {
    u.ward = false;
    if (ev) ev.push({ t: 'warded', id: u.id });
    return;
  }
  u.hp -= n;
  if (u.side === WITCH) b.tally.hurt++;
  if (ev) ev.push({ t: 'harm', id: u.id, n, hp: Math.max(0, u.hp) });
  if (u.hp <= 0) remove(b, u, 'felled', ev);
}
// Puts a unit on a hex, where a well may be waiting. False if it is gone.
function land(b, u, at, how, ev) {
  u.at = at;
  if (ev) ev.push({ t: 'move', id: u.id, to: at, how });
  if (b.ground[at] === WELL && !flies(u)) { remove(b, u, 'sunk', ev); return false; }
  return true;
}
function shove(b, u, dir, steps, ev, how = 'shove') {
  if (fixed(u)) return;
  for (let i = 0; i < steps && u.hp > 0; i++) {
    const to = NEXT[u.at][dir];
    if (to < 0) return;
    if (b.ground[to] === HEDGE) {
      if (ev) ev.push({ t: 'bump', id: u.id, at: to });
      harm(b, u, THORNS, ev);
      return;
    }
    const other = unitAt(b, to);
    if (other) {
      if (ev) ev.push({ t: 'bump', id: u.id, at: to });
      harm(b, u, 1, ev);
      harm(b, other, 1, ev);
      return;
    }
    if (!land(b, u, to, how, ev)) return;
  }
}
// From a hex in a direction: the hexes passed, and the first unit met. Hedges stop everything.
function ray(b, from, dir) {
  const path = [];
  for (let at = NEXT[from][dir]; at >= 0 && b.ground[at] !== HEDGE; at = NEXT[at][dir]) {
    path.push(at);
    const u = unitAt(b, at);
    if (u) return { path, u };
  }
  return { path, u: null };
}

// ---------------------------------------------------------------- what witches do

// Witches fly: over anything, to any hex where nobody stands and no hedge grows.
const canLand = (b, at) => b.ground[at] !== HEDGE && !unitAt(b, at);
const flights = (b, u) => (u.hp <= 0 || u.flown || u.done ? [] : HEXES.map((_, i) => i).filter(i => FAR[u.at][i] <= u.move && i !== u.at && canLand(b, i)));
function fly(b, u, to, ev) {
  const from = u.at;
  u.at = to;
  u.flown = true;
  if (ev) ev.push({ t: 'fly', id: u.id, from, to });
}

const usesLeft = (u, slot) => { const s = formOf(u.spells[slot]); return s.uses ? s.uses - u.used[slot] : Infinity; };
// Whether a spell does anything to a unit.
function minds(b, u, s, v) {
  if (v === u) return false;
  switch (s.id) {
    case 'ward': return v.side !== FOE && !v.ward;
    case 'frost': return v.side === FOE && !v.ice && (!!v.aim || s.harm > 0);
    case 'face': return v.side === FOE && !!v.aim;
    case 'toad': return v.side === FOE && !FOES[v.type].boss && v.type !== 'toad';
    case 'clout': return v.side === FOE;
    case 'toss': {
      if (fixed(v)) return false;
      const to = NEXT[u.at][(LINE[u.at][v.at] + 3) % 6];
      return to >= 0 && canLand(b, to);
    }
    default: return !fixed(v);
  }
}
// The hexes a spell can be cast at from where the witch is.
function targets(b, u, slot) {
  if (u.hp <= 0 || u.done || usesLeft(u, slot) <= 0) return [];
  const s = formOf(u.spells[slot]), from = u.at, found = [];
  switch (s.aim) {
    case 'line':
      for (let d = 0; d < 6; d++) {
        const { u: v } = ray(b, from, d);
        if (v && minds(b, u, s, v)) found.push(v.at);
      }
      break;
    case 'near':
      for (let d = 0; d < 6; d++) {
        const v = NEXT[from][d] >= 0 && unitAt(b, NEXT[from][d]);
        if (v && minds(b, u, s, v)) found.push(v.at);
      }
      break;
    case 'reach':
      for (const v of b.units) if (v.hp > 0 && FAR[from][v.at] <= s.far && minds(b, u, s, v)) found.push(v.at);
      break;
    case 'ground':
      for (let i = 0; i < HEXES.length; i++) if (FAR[from][i] <= s.far && b.ground[i] === GRASS && !unitAt(b, i) && !b.mounds.some(m => m.at === i)) found.push(i);
      break;
    case 'lob':
      for (let i = 0; i < HEXES.length; i++) {
        if (FAR[from][i] < s.from || FAR[from][i] > s.far) continue;
        const v = unitAt(b, i);
        if (v ? v.side === FOE : NEXT[i].some(n => { const w = n >= 0 && unitAt(b, n); return w && !fixed(w); })) found.push(i);
      }
      break;
    case 'way':
      for (let d = 0; d < 6; d++) {
        let at = NEXT[from][d];
        const first = at;
        while (at >= 0 && b.ground[at] !== HEDGE) {
          if (unitAt(b, at)?.side === FOE) { found.push(first); break; }
          at = NEXT[at][d];
        }
      }
      break;
    default:
      if (NEXT[from].some(n => { const v = n >= 0 && unitAt(b, n); return v && !fixed(v); })) found.push(from);
  }
  return found;
}
// Things all round a hex are shoved outwards at the same time, furthest effects first by going round once.
function burst(b, at, steps, ev) {
  const round = DIRS.map((_, d) => (NEXT[at][d] >= 0 ? unitAt(b, NEXT[at][d]) : null));
  round.forEach((v, d) => { if (v && v.hp > 0) shove(b, v, d, steps, ev); });
}
function cast(b, u, slot, at, ev) {
  const s = formOf(u.spells[slot]), from = u.at, dir = LINE[from][at], v = s.aim === 'self' ? null : unitAt(b, at);
  u.done = true;
  if (s.uses) { u.used = u.used.slice(); u.used[slot]++; }
  if (ev) ev.push({ t: 'cast', id: u.id, spell: s.id, from, at });
  switch (s.id) {
    case 'gust': shove(b, v, dir, s.push, ev); break;
    case 'clout':
      harm(b, v, s.harm, ev);
      if (v.hp > 0) shove(b, v, dir, 1, ev);
      break;
    case 'thunder':
      if (v) harm(b, v, s.harm, ev);
      burst(b, at, 1, ev);
      break;
    case 'hither':
      while (v.hp > 0 && FAR[from][v.at] > 1) if (!land(b, v, NEXT[v.at][(dir + 3) % 6], 'pull', ev)) break;
      if (s.harm && v.hp > 0) harm(b, v, s.harm, ev);
      break;
    case 'swap':
      u.at = at;
      if (ev) ev.push({ t: 'move', id: u.id, to: at, how: 'swap' });
      land(b, v, from, 'swap', ev);
      break;
    case 'frost':
      v.ice = true;
      if (ev) ev.push({ t: 'ice', id: v.id });
      harm(b, v, s.harm, ev);
      break;
    case 'sparks':
      for (let i = at; i >= 0 && b.ground[i] !== HEDGE; i = NEXT[i][dir]) {
        const w = unitAt(b, i);
        if (w && w.side === FOE) harm(b, w, s.harm, ev);
      }
      break;
    case 'shoo': burst(b, from, s.push, ev); break;
    case 'toss':
      if (land(b, v, NEXT[from][(dir + 3) % 6], 'toss', ev)) harm(b, v, s.harm, ev);
      break;
    case 'face':
      v.aim = v.aim.dir === undefined ? { q: -v.aim.q, r: -v.aim.r } : { dir: (v.aim.dir + 3) % 6 };
      if (ev) ev.push({ t: 'aim', id: v.id });
      break;
    case 'ward':
      v.ward = true;
      if (ev) ev.push({ t: 'ward', id: v.id });
      break;
    case 'hedge': case 'well':
      b.ground = b.ground.slice();
      b.ground[at] = s.id === 'well' ? WELL : HEDGE;
      if (ev) ev.push({ t: 'ground', at, to: b.ground[at] });
      break;
    case 'toad':
      Object.assign(v, { type: 'toad', hp: 1, max: 1, move: FOES.toad.move, aim: null, ice: false, ward: false });
      if (ev) ev.push({ t: 'toad', id: v.id });
      break;
  }
}

// ---------------------------------------------------------------- what creatures do

// Where a creature's blow goes as things stand: the hexes it passes, and those it hits.
function blow(b, u) {
  const { aim } = u, { hit } = FOES[u.type];
  if (!aim) return { path: [], hits: [] };
  if (hit === 'lob') {
    const [q, r] = HEXES[u.at], to = hexAt(q + aim.q, r + aim.r);
    return { path: [], hits: to < 0 ? [] : [to] };
  }
  if (hit === 'claw') return { path: [], hits: [NEXT[u.at][aim.dir]].filter(i => i >= 0) };
  if (hit === 'sweep') return { path: [], hits: [5, 0, 1].map(d => NEXT[u.at][(aim.dir + d) % 6]).filter(i => i >= 0) };
  if (hit === 'gallop') {
    const path = [];
    for (let at = NEXT[u.at][aim.dir]; at >= 0 && b.ground[at] !== HEDGE; at = NEXT[at][aim.dir]) path.push(at);
    return { path, hits: path.filter(at => unitAt(b, at)) };
  }
  const rays = (hit === 'rays' ? [0, 2, 4] : [0]).map(d => ray(b, u.at, (aim.dir + d) % 6));
  return { path: rays.flatMap(r => r.path), hits: rays.filter(r => r.u).map(r => r.u.at) };
}
function strike(b, u, ev) {
  const f = FOES[u.type], { path, hits } = blow(b, u);
  if (ev) ev.push({ t: 'strike', id: u.id, from: u.at, path, hits, dir: u.aim.dir });
  if (f.hit === 'charge') {
    for (;;) {
      const to = NEXT[u.at][u.aim.dir];
      if (to < 0) return;
      if (b.ground[to] === HEDGE) {
        if (ev) ev.push({ t: 'bump', id: u.id, at: to });
        harm(b, u, THORNS, ev);
        return;
      }
      const v = unitAt(b, to);
      if (v) {
        if (ev) ev.push({ t: 'bump', id: u.id, at: to });
        harm(b, v, f.harm, ev, u);
        return;
      }
      if (!land(b, u, to, 'charge', ev)) return;
    }
  }
  for (const at of hits) {
    const v = unitAt(b, at);
    if (v) harm(b, v, f.harm, ev, u);
  }
  if (f.hit === 'gallop') {
    const end = path.filter(at => !unitAt(b, at)).pop();
    if (end !== undefined) land(b, u, end, 'gallop', ev);
    const after = path.length ? NEXT[path[path.length - 1]][u.aim.dir] : NEXT[u.at][u.aim.dir];
    if (after >= 0) { // only a hedge ends a gallop before the edge
      if (ev) ev.push({ t: 'bump', id: u.id, at: after });
      harm(b, u, THORNS, ev);
    }
  }
}
// All blows, in the order the creatures are numbered.
function strikes(b, ev) {
  for (const u of foesOf(b)) {
    if (u.hp <= 0) continue;
    if (u.ice) {
      u.ice = false;
      if (ev) ev.push({ t: 'thaw', id: u.id });
    } else if (u.aim) strike(b, u, ev);
    u.aim = null;
  }
}
// Burrows open. Whoever stands on one is hurt, but nothing comes out until next time.
function rise(b, ev) {
  const left = [];
  for (const m of b.mounds) {
    const u = unitAt(b, m.at);
    if (u) {
      b.tally.stopped++;
      if (ev) ev.push({ t: 'stopped', at: m.at });
      harm(b, u, 1, ev);
      left.push(m);
    } else {
      const f = FOES[m.type], v = makeUnit(b.next++, FOE, m.type, m.at, f.hp, { move: f.move });
      b.units.push(v);
      if (ev) ev.push({ t: 'rise', id: v.id, at: m.at, type: v.type, hp: v.hp });
    }
  }
  b.mounds = left;
}
// The board as it will be when every blow has landed, if the player does nothing more.
function forecast(b) {
  const c = copyBoard(b);
  strikes(c);
  for (const m of c.mounds) { const u = unitAt(c, m.at); if (u) harm(c, u, 1); }
  return c;
}

// ---------------------------------------------------------------- a run

const chanceFor = (run, what) => dice(hash(`hexwright ${run.seed} ${run.night} ${what}`));
const candlesLeft = run => Math.max(0, run.candles - (run.board ? run.board.tally.lost : 0));
const mostCandles = moon => CANDLES - (moon >= 2 ? 1 : 0);

function newRun({ seed, trio, moon = 0 }) {
  return {
    seed, moon, night: 1, phase: 'fight', candles: mostCandles(moon), crow: true, wish: 'houses', picks: 0, offers: [], felled: 0, granted: 0,
    coven: trio.map(id => ({ id, hp: WITCHES[id].hp, move: WITCHES[id].move, spells: [{ id: WITCHES[id].spell, up: false }] })),
    board: null, undo: [],
  };
}
// Lays out a night, without yet saying what the creatures will do. `attempt` gives another layout for the same night.
function layOut(run, attempt = 0) {
  const chance = chanceFor(run, `board ${attempt}`), night = NIGHTS[run.night - 1], { moon } = run;
  const b = { turn: 1, last: TURNS + (moon >= 4 ? 1 : 0), next: 1, ground: HEXES.map(() => GRASS), mounds: [], tally: newTally(), units: [] };
  const free = chance.shuffle(HEXES.map((_, i) => i));
  const take = fits => {
    const i = free.findIndex(fits);
    return free.splice(i < 0 ? 0 : i, 1)[0];
  };
  const wells = [];
  for (let i = 0; i < 2; i++) wells.push(take(at => FAR[at][MIDDLE] <= 2 && wells.every(w => FAR[w][at] > 2)));
  for (const at of wells) b.ground[at] = WELL;
  for (let i = chance.between(2, 3); i > 0; i--) b.ground[take(at => FAR[at][MIDDLE] >= 1)] = HEDGE;
  const homes = [];
  for (let i = 0; i < HOUSES; i++) homes.push(take(at => FAR[at][MIDDLE] <= 2 + (i > 1) && homes.filter(h => FAR[h][at] === 1).length < (i > 2 ? 2 : 1)));
  for (const w of run.coven) {
    b.units.push(makeUnit(b.next++, WITCH, w.id, take(at => FAR[at][MIDDLE] <= 2), w.hp - (moon >= 5 ? 1 : 0), { move: w.move, spells: w.spells.map(s => ({ ...s })), used: w.spells.map(() => 0) }));
  }
  for (const at of homes) b.units.push(makeUnit(b.next++, HOUSE, 'house', at, 1));
  const kinds = Array.from({ length: night.start + (moon >= 1 ? 1 : 0) }, () => chance.pick(night.pool));
  if (kinds.filter(k => k === 'moth').length > 1) kinds[kinds.indexOf('moth')] = 'newt';
  if (night.boss) kinds.unshift(night.boss);
  for (const type of kinds) {
    const f = FOES[type];
    b.units.push(makeUnit(b.next++, FOE, type, take(at => FAR[at][MIDDLE] === RADIUS), f.hp, { move: f.move, ward: moon >= 3 }));
  }
  return b;
}
// Marks where the next creatures will come up.
function dig(run, b, chance) {
  const night = NIGHTS[run.night - 1];
  if (b.turn >= b.last) { b.mounds = []; return; }
  const room = night.most + (run.moon >= 1 ? 1 : 0) - foesOf(b).length - b.mounds.length;
  const mounds = b.mounds.slice(), spots = chance.shuffle(HEXES.map((_, i) => i)).filter(i => FAR[i][MIDDLE] >= 2 && b.ground[i] === GRASS && !unitAt(b, i) && !mounds.some(m => m.at === i));
  for (let i = 0; i < Math.min(night.rise, room) && spots.length; i++) {
    let type = chance.pick(night.pool);
    if (type === 'moth' && foesOf(b).some(u => u.type === 'moth')) type = 'newt';
    mounds.push({ at: spots.pop(), type });
  }
  b.mounds = mounds;
}
const pickWish = run => (run.night === 1 ? 'houses' : chanceFor(run, 'wish').pick(Object.keys(WISHES)));

// The blows land and burrows open. What follows is in run.phase. If it is still 'fight', the creatures must then plan.
function endTurn(run, ev) {
  const b = run.board;
  run.undo = [];
  strikes(b, ev);
  if (candlesLeft(run) <= 0) { run.phase = 'lost'; settleNight(run); return; }
  if (b.turn >= b.last) {
    if (ev) ev.push({ t: 'dawn' });
    const granted = wishDone(run.wish, b.tally);
    settleNight(run);
    if (granted) run.granted++;
    if (run.night >= NIGHTS.length) { run.phase = 'won'; return; }
    run.phase = 'pick';
    run.picks = granted ? 2 : 1;
    run.offers = makeOffers(run);
    return;
  }
  rise(b, ev);
  b.turn++;
  for (const u of standing(b)) u.flown = u.done = false;
}
function settleNight(run) {
  run.candles = candlesLeft(run);
  run.felled += run.board.tally.felled;
  run.board = null;
}

// ---------------------------------------------------------------- mornings

function makeOffers(run) {
  const chance = chanceFor(run, 'offers'), learn = [], grow = [];
  run.coven.forEach((w, who) => {
    if (w.spells.length < SLOTS) for (const spell of LEARNT) if (!w.spells.some(s => s.id === spell)) learn.push({ kind: 'learn', who, spell });
    w.spells.forEach((s, slot) => { if (!s.up) grow.push({ kind: 'sharpen', who, slot }); });
    if (w.move < WITCHES[w.id].move + 2) grow.push({ kind: 'broom', who });
    if (w.hp < WITCHES[w.id].hp + 2) grow.push({ kind: 'shawl', who });
  });
  chance.shuffle(learn);
  chance.shuffle(grow);
  const offers = [];
  const add = card => { if (card) offers.push(card); };
  add(learn.pop());
  // Two different spells, for two different witches if possible.
  const other = learn.findIndex(c => c.spell !== offers[0]?.spell && c.who !== offers[0]?.who);
  add(other < 0 ? grow.pop() : learn[other]);
  add(run.candles <= mostCandles(run.moon) - 2 && chance.upTo(3) ? { kind: 'candles' } : grow.pop());
  add(grow.pop());
  return offers;
}
function takeOffer(run, i) {
  const card = run.offers[i], w = run.coven[card.who];
  if (card.kind === 'learn') w.spells.push({ id: card.spell, up: false });
  else if (card.kind === 'sharpen') w.spells[card.slot].up = true;
  else if (card.kind === 'broom') w.move++;
  else if (card.kind === 'shawl') w.hp++;
  else run.candles = Math.min(mostCandles(run.moon), run.candles + 2);
  // Two spells at once must still fit.
  run.offers = run.offers.filter((c, j) => j !== i && !(c.kind === 'learn' && run.coven[c.who].spells.length >= SLOTS));
  run.picks--;
  if (run.picks > 0 && run.offers.length) return;
  run.night++;
  run.phase = 'fight';
  run.crow = true;
  run.picks = 0;
  run.offers = [];
  run.wish = pickWish(run);
}
function describeOffer(run, card) {
  if (card.kind === 'candles') return { who: null, title: 'Relight the candles', text: 'Two of the village’s candles burn again.' };
  const w = run.coven[card.who], { name } = WITCHES[w.id];
  if (card.kind === 'learn') return { who: w.id, tag: `${name} learns`, title: SPELLS[card.spell].name, text: FORMS[card.spell][0].text };
  if (card.kind === 'sharpen') return { who: w.id, tag: `${name} sharpens`, title: FORMS[w.spells[card.slot].id][1].name, text: FORMS[w.spells[card.slot].id][1].text };
  if (card.kind === 'broom') return { who: w.id, tag: `For ${name}`, title: 'Quicker broom', text: `She flies ${w.move + 1} hexes instead of ${w.move}.` };
  return { who: w.id, tag: `For ${name}`, title: 'Thicker shawl', text: `She has ${w.hp + 1} life instead of ${w.hp}.` };
}

// ---------------------------------------------------------------- saving

const newSave = () => ({ version: 1, sound: true, helped: false, moon: 0, trio: ['sorrel', 'bryony', 'damson'], reached: 1, moons: 0, runs: 0, wins: 0, felled: 0, best: [], run: null });
const whole = (n, low, high) => Number.isInteger(n) && n >= low && n <= high;
const opened = (save, id) => WITCHES[id].need <= save.reached; // `reached` is the furthest night begun, or 8 after a win

// Takes lasting results from stored data, keeping the better of each.
function takeResults(save, data) {
  if (whole(data.reached, 1, 8)) save.reached = Math.max(save.reached, data.reached);
  if (whole(data.moons, 0, MOONS.length - 1)) save.moons = Math.max(save.moons, data.moons);
  for (const key of ['runs', 'wins', 'felled']) if (whole(data[key], 0, 1e9)) save[key] = Math.max(save[key], data[key]);
  if (Array.isArray(data.best)) MOONS.forEach((_, i) => { if (whole(data.best[i], 0, 8)) save.best[i] = Math.max(save.best[i] ?? 0, data.best[i]); });
}
// Returns the save, and whether a run in it had to be dropped.
function loadSave(data) {
  const save = newSave();
  if (!data) return { save, dropped: false };
  save.sound = data.sound !== false;
  save.helped = data.helped === true;
  takeResults(save, data);
  if (whole(data.moon, 0, save.moons)) save.moon = data.moon;
  if (goodTrio(data.trio) && data.trio.every(id => opened(save, id))) save.trio = data.trio.slice();
  save.run = data.run ? loadRun(data.run) : null;
  return { save, dropped: !!data.run && !save.run };
}
const own = (list, key) => typeof key === 'string' && Object.hasOwn(list, key);
const goodTrio = t => Array.isArray(t) && t.length === 3 && new Set(t).size === 3 && t.every(id => own(WITCHES, id));

// A stored run, or null if anything in it is impossible.
function loadRun(data) {
  try {
    const run = JSON.parse(JSON.stringify(data));
    const need = ok => { if (!ok) throw new Error('Impossible run'); };
    const goodSpells = list => Array.isArray(list) && list.length >= 1 && list.length <= SLOTS && list.every(s => own(SPELLS, s.id) && typeof s.up === 'boolean');
    need(whole(run.seed, 0, 2 ** 32) && whole(run.moon, 0, MOONS.length - 1) && whole(run.night, 1, NIGHTS.length));
    need(['fight', 'pick'].includes(run.phase) && whole(run.candles, 1, CANDLES) && typeof run.crow === 'boolean' && own(WISHES, run.wish));
    need(whole(run.picks, 0, 2) && whole(run.felled, 0, 1e6) && whole(run.granted, 0, NIGHTS.length));
    need(goodTrio(run.coven.map(w => w.id)) && run.coven.every(w => whole(w.hp, 1, 9) && whole(w.move, 1, 9) && goodSpells(w.spells)));
    const checkBoard = b => {
      need(whole(b.turn, 1, b.last) && whole(b.last, 1, 9) && whole(b.next, 1, 1e6));
      need(b.ground.length === HEXES.length && b.ground.every(g => whole(g, 0, 2)));
      need(b.mounds.every(m => whole(m.at, 0, HEXES.length - 1) && own(FOES, m.type)));
      need(Object.keys(newTally()).every(k => whole(b.tally[k], 0, 1000)));
      const taken = new Set(), ids = new Set();
      for (const u of b.units) {
        need(whole(u.id, 1, b.next - 1) && !ids.has(u.id) && whole(u.side, 0, 2) && whole(u.max, 1, 20) && whole(u.hp, 0, u.max));
        ids.add(u.id);
        if (u.hp > 0) { need(whole(u.at, 0, HEXES.length - 1) && !taken.has(u.at) && b.ground[u.at] !== HEDGE); taken.add(u.at); } else need(u.side === WITCH);
        need(whole(u.move, 0, 9) && ['ward', 'ice', 'flown', 'done'].every(k => typeof u[k] === 'boolean'));
        if (u.side === WITCH) need(own(WITCHES, u.type) && goodSpells(u.spells) && u.used.length === u.spells.length && u.used.every(n => whole(n, 0, 9)));
        if (u.side === FOE) need(own(FOES, u.type));
        if (u.aim) need(u.side === FOE && (FOES[u.type].hit === 'lob' ? whole(u.aim.q, -6, 6) && whole(u.aim.r, -6, 6) : whole(u.aim.dir, 0, 5)));
      }
      need(b.units.filter(u => u.side === WITCH).length === 3);
    };
    if (run.phase === 'fight') {
      // A night that was not laid out yet has no board: it is made again from the seed.
      if (run.board) { checkBoard(run.board); need(Array.isArray(run.undo) && run.undo.length <= 12); run.undo.forEach(checkBoard); need(candlesLeft(run) > 0); }
      run.offers = [];
    } else {
      need(run.picks > 0 && Array.isArray(run.offers) && run.offers.length);
      for (const c of run.offers) {
        need(['learn', 'sharpen', 'broom', 'shawl', 'candles'].includes(c.kind) && (c.kind === 'candles' || whole(c.who, 0, 2)));
        if (c.kind === 'learn') need(own(SPELLS, c.spell) && run.coven[c.who].spells.length < SLOTS);
        if (c.kind === 'sharpen') need(whole(c.slot, 0, run.coven[c.who].spells.length - 1));
      }
      run.board = null;
      run.undo = [];
    }
    return run;
  } catch {
    return null;
  }
}
// Lasting results of a run that has ended.
function settleRun(save, run) {
  const won = run.phase === 'won', before = { reached: save.reached, moons: save.moons };
  save.runs++;
  save.felled += run.felled;
  if (won) {
    save.wins++;
    save.reached = 8;
    save.moons = Math.max(save.moons, Math.min(MOONS.length - 1, run.moon + 1));
  }
  // Nights seen through at this moon.
  save.best[run.moon] = Math.max(save.best[run.moon] ?? 0, won ? NIGHTS.length : run.night - 1);
  MOONS.forEach((_, i) => { save.best[i] ??= 0; });
  save.run = null;
  return { moon: save.moons > before.moons ? save.moons : null };
}
