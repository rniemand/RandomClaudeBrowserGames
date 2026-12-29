// Hexwright: looking ahead. solve() finds a way through a turn, and plan() uses it to make sure that there is one.
// Both are generators, so the page can spread the work over many frames: they yield every few hundred tries.
// They count tries, never time, so the same turn comes out the same everywhere.

const REST = 200; // tries between yields

// How good a board is once every blow has landed. Higher is better.
function judge(b) {
  const c = forecast(b);
  let score = c.tally.lost * -100, out = 0;
  for (const u of c.units) {
    if (u.side === WITCH) { if (u.hp > 0) score += u.hp * 5; else { score -= 50; out++; } }
    else if (u.side === FOE) score -= 6 + u.hp * 3;
  }
  for (const m of b.mounds) if (unitAt(c, m.at)) score += 6;
  // A spell that can only be cast once or twice a night should earn its keep.
  for (const u of c.units) if (u.used) for (const n of u.used) score -= n * 4;
  return { score, lost: c.tally.lost, out };
}
const signature = b => b.units.map(u => `${u.type}${u.at}.${u.hp}${u.ward ? 'w' : ''}${u.ice ? 'i' : ''}${u.done ? 'd' : ''}${u.aim ? `${u.aim.dir}${u.aim.q}${u.aim.r}` : ''}`).join();

// Everything one witch can do: { id, to, slot, at }. `to` is where she flies first, `slot` is -1 for no spell.
function deeds(b, u) {
  const found = [], home = u.at, places = [home, ...flights(b, u)];
  for (const to of places) {
    u.at = to;
    if (to !== home) found.push({ id: u.id, to, slot: -1, at: -1 });
    for (let slot = 0; slot < u.spells.length; slot++) for (const at of targets(b, u, slot)) found.push({ id: u.id, to, slot, at });
  }
  u.at = home;
  return found;
}
function perform(b, deed, ev) {
  const u = unitOf(b, deed.id);
  if (deed.to !== u.at) fly(b, u, deed.to, ev);
  if (deed.slot >= 0) cast(b, u, deed.slot, deed.at, ev); else u.done = true;
}

// Looks for a way to lose no house and no witch this turn. Returns { saved, deeds, board, lost }.
// It keeps the `width` best boards after each witch. With `best` it does not stop at the first way it finds.
function* solve(b, { width = 10, best = false } = {}) {
  const outs = b.units.filter(u => u.side === WITCH && u.hp <= 0).length, { lost } = b.tally;
  const start = { board: b, deeds: [], ...judge(b) };
  const safe = s => s.lost === lost && s.out === outs;
  let beam = [start], top = start, tries = 0;
  if (!best && safe(start)) return { saved: true, ...start };
  for (let depth = 0; depth < 3; depth++) {
    const next = [];
    for (const s of beam) {
      for (const u of s.board.units) {
        if (u.side !== WITCH || u.done || u.hp <= 0) continue;
        for (const deed of deeds(s.board, u)) {
          const board = copyBoard(s.board);
          perform(board, deed);
          next.push({ from: s, deed, ...judge(board) });
          if (++tries % REST === 0) yield;
        }
      }
    }
    if (!next.length) break;
    next.sort((x, y) => y.score - x.score);
    // Boards are made again for the few that are kept: holding on to thousands of them is slow.
    const whole = ({ from, deed, score, lost: l, out }) => {
      const board = copyBoard(from.board);
      perform(board, deed);
      return { board, deeds: [...from.deeds, deed], score, lost: l, out };
    };
    if (!best) {
      const way = next.find(safe);
      if (way) return { saved: true, ...whole(way) };
    }
    if (next[0].score > top.score) top = whole(next[0]);
    const seen = new Set();
    beam = [];
    for (const n of next) {
      const s = whole(n), key = signature(s.board);
      if (seen.has(key)) continue;
      seen.add(key);
      beam.push(s);
      if (beam.length >= width) break;
    }
  }
  return { saved: safe(top), ...top };
}

// ---------------------------------------------------------------- what the creatures want

// Hexes a creature can walk or fly to.
function walks(b, u, steps) {
  if (flies(u)) return HEXES.map((_, i) => i).filter(i => i === u.at || (FAR[u.at][i] <= steps && b.ground[i] === GRASS && !unitAt(b, i)));
  const seen = new Set([u.at]);
  let edge = [u.at];
  for (let i = 0; i < steps; i++) {
    const next = [];
    for (const at of edge) for (const n of NEXT[at]) if (n >= 0 && !seen.has(n) && b.ground[n] === GRASS && !unitAt(b, n)) { seen.add(n); next.push(n); }
    edge = next;
  }
  return [...seen];
}
const CREEP = 2; // how much further creatures come in the dusk before a night starts
const LOBS = HEXES.filter((_, i) => FAR[MIDDLE][i] >= 2).map(([q, r]) => ({ q, r }));
const AIMS = DIRS.map((_, dir) => ({ dir }));
// Moves one creature and gives it something to aim at. `marked` counts the blows already meant for each hex.
function decide(b, u, chance, marked, extra) {
  const f = FOES[u.type], options = [], homes = b.units.filter(v => v.side === HOUSE).map(v => v.at);
  if (!homes.length) homes.push(MIDDLE);
  let best = -Infinity;
  for (const at of walks(b, u, u.move + extra)) {
    u.at = at;
    let place = (marked[at] ? -3 : 0) + (b.mounds.some(m => m.at === at) ? -3 : 0);
    // It likes to end up near houses, which matters most when it cannot reach one yet.
    if (f.hit !== 'none') place -= Math.min(...homes.map(h => FAR[at][h])) * 0.5;
    if (f.hit === 'none') {
      // Keeps away from witches.
      for (const v of b.units) if (v.side === WITCH && v.hp > 0) place += Math.min(3, FAR[at][v.at]);
      options.push({ at, aim: null, value: place });
      best = Math.max(best, place);
      continue;
    }
    for (const aim of f.hit === 'lob' ? LOBS : AIMS) {
      u.aim = aim;
      const { hits, path } = blow(b, u);
      let value = place;
      for (const h of hits) {
        const v = unitAt(b, h);
        if (v) value += v.side === HOUSE ? (marked[h] ? 2 : 6) : v.side === WITCH ? 3.5 : -4;
      }
      // It minds a well or a hedge in its way now. It will not once the turn has started.
      if (f.hit === 'charge' && (!hits.length || path.some(p => b.ground[p] === WELL))) value -= 9;
      if (value > best) best = value;
      options.push({ at, aim, value });
    }
  }
  const slack = best > 0 ? 2.6 : 0.6, pick = chance.pick(options.filter(o => o.value >= best - slack));
  u.at = pick.at;
  u.aim = best > 0 || f.hit === 'none' ? pick.aim : null;
  if (u.aim) for (const h of blow(b, u).hits) marked[h] = (marked[h] ?? 0) + 1;
}

// Every Candlemoth wards the nearest creature that has no ward.
function mothlight(b) {
  for (const u of foesOf(b)) {
    if (u.type !== 'moth') continue;
    const near = foesOf(b).filter(v => v.type !== 'moth' && v.type !== 'toad' && !v.ward).sort((x, y) => FAR[u.at][x.at] - FAR[u.at][y.at])[0];
    if (near) near.ward = true;
  }
}
// The creatures of a fresh turn move and take aim. Tries several ways and takes one that can be saved, but not with a
// single spell if that can be helped. If none can be saved, creatures lose their nerve one by one until it can.
function* plan(run, ev) {
  const first = !run.board, enough = run.night === 1 && first ? 1 : 2;
  let before = run.board, chosen = null, last = null, ease = -1;
  if (!first) dig(run, before, chanceFor(run, `dig ${before.turn}`));
  for (let i = 0; i < 12 && ease < enough; i++) {
    if (first && i % 3 === 0) { // a night can also be laid out in another way
      before = layOut(run, i / 3);
      dig(run, before, chanceFor(run, 'dig 0'));
    }
    const b = copyBoard(before), chance = chanceFor(run, `plan ${b.turn} ${i}`), marked = {};
    for (const u of foesOf(b)) decide(b, u, chance, marked, first ? CREEP : 0);
    mothlight(b);
    const way = yield* solve(b);
    last = b;
    if (way.saved && way.deeds.length > ease) { chosen = b; ease = way.deeds.length; }
  }
  if (!chosen) {
    chosen = last;
    // First tries to calm just one of them.
    const chance = chanceFor(run, `nerve ${chosen.turn}`);
    for (let aiming = foesOf(chosen).filter(u => u.aim), calm = false; aiming.length && !calm; aiming = aiming.filter(u => u.aim)) {
      let most = -1, who = null;
      for (const u of chance.shuffle(aiming)) {
        const { aim } = u;
        u.aim = null;
        const way = yield* solve(chosen);
        u.aim = aim;
        if (way.saved && way.deeds.length > most) { most = way.deeds.length; who = u; }
        if (most >= enough) break;
      }
      calm = !!who;
      (who ?? aiming[0]).aim = null;
    }
  }
  if (ev) {
    for (const u of foesOf(chosen)) {
      const from = unitOf(before, u.id).at;
      if (from !== u.at) ev.push({ t: 'walk', id: u.id, from, to: u.at });
    }
    ev.push({ t: 'aims' });
  }
  run.board = chosen;
}
const finish = work => { // runs a generator to its end at once
  for (;;) { const { done, value } = work.next(); if (done) return value; }
};
