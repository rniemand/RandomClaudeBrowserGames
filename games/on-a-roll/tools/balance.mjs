// Checks the rules and saves of On a Roll, then rolls up the planet with simulated children.
// Usage: node games/on-a-roll/tools/balance.mjs [games per kind of player, 3 if left out]
import { check, loadRules, spread, worker } from '../../../shared/tools/rules.mjs';

const R = loadRules(import.meta.url, '../../../shared/basics.js', '../../../shared/random.js', '../sim.js');
const { Sim, Layout, UPS, FINDS, PLACES, SQUARES, INSIDE, TOTAL, EDGE, N, at, dice, pack, unpack } = R;
const DT = 1 / 30;

// idle: share of the time doing nothing. shop: seconds between looks at the shop. wobble: how crooked. pause: seconds between strokes.
const KIDS = {
  dreamy: { idle: 0.4, shop: 70, wobble: 2.4, pause: 1.6, hares: 0.5, looks: 2 },
  usual: { idle: 0.15, shop: 30, wobble: 1.1, pause: 0.8, hares: 0.3, looks: 6 },
  keen: { idle: 0, shop: 10, wobble: 0.2, pause: 0.35, hares: 0, looks: 16 },
};

function play({ kid, seed, places }) {
  const { idle, shop, wobble, pause, hares, looks } = KIDS[kid], chance = dice(seed), { fraction } = chance;
  const sim = new Sim({}, fraction), log = [];
  let wait = 0, look = shop, held = 0, aim = null, me = [0, 0], since = 0, longest = 0, began = 0, trips = 0, buys = 0, hand = 0, sent = 0, stuck = 0;
  while (sim.place < places && sim.time < 8 * 3600) {
    const before = sim.money;
    if (sim.done) {
      log.push({ minutes: (sim.time - began) / 60, trips, buys, longest, ups: { ...sim.ups }, left: sim.money / sim.scale, pay: sim.pay });
      began = sim.time;
      trips = buys = longest = 0;
      sim.next();
      me = [0, 0];
      wait = 3;
    } else if (sim.stroke && sim.stroke.coast === undefined) {
      held -= DT;
      const [x, z, a] = aim;
      sim.drag(x + Math.cos(a) * wobble * Math.sin(sim.time * 1.7), z - Math.sin(a) * wobble * Math.sin(sim.time * 1.7));
      if (held <= 0 || Math.hypot(sim.stroke.x - x, sim.stroke.z - z) < 1 + wobble) { me = [sim.stroke.x, sim.stroke.z]; sim.lift(); wait = pause; }
    } else if ((wait -= DT) <= 0 && !sim.home) {
      if (fraction() < idle * 0.2) wait = 4;
      else if (sim.moon && sim.ups.hares && fraction() < hares * 0.3) sim.letHares();
      else if (!sim.moon && (sim.full || (!sim.left && sim.load.cells))) { check(sim.launch(), 'The rocket does not start'); trips++; wait = 1.5; }
      else {
        // Starts at the edge of what is there, and goes the way with the most to roll.
        const grid = sim.moon ? sim.site : sim.field, want = sim.moon ? 0 : 1;
        let best = null, most = -1;
        const start = sim.nearest(grid, want, me[0], me[1], 40);
        check(start >= 0, 'Nothing left to do, yet the place is not done');
        const long = sim.moon ? 14 : Math.min(18, sim.length * 1.6);
        for (let k = 0; k < looks; k++) {
          const c = k < 2 ? start : SQUARES[chance.upTo(TOTAL)];
          if (grid[c] !== want) continue;
          const x = at(c % N), z = at(Math.floor(c / N)), a = fraction() * Math.PI * 2;
          let n = 0;
          for (let d = 0; d < long; d += 0.5) for (const w of [-0.4, 0, 0.4]) {
            const px = x + Math.sin(a) * d + Math.cos(a) * w * sim.width, pz = z + Math.cos(a) * d - Math.sin(a) * w * sim.width, q = R.cellAt(px, pz);
            if (q >= 0 && INSIDE[q] && grid[q] === want) n++;
          }
          if (n > most) most = n, best = [x, z, a];
        }
        if (!best) continue;
        const [x, z, a] = best;
        const ok = sim.press(x, z);
        check(ok, 'A press on good ground did nothing');
        aim = [x + Math.sin(a) * long, z + Math.cos(a) * long, a];
        held = 5;
      }
    }
    sim.step(DT);
    for (const e of sim.events) if (e.type === 'laid') hand += e.pay;
    sim.events.length = 0;
    stuck = sim.money === before ? stuck + DT : 0;
    check(stuck < 240, `Nothing was earned for four minutes in place ${sim.place}`);
    check(sim.bare === sim.left + sim.load.cells + (sim.stroke && !sim.moon ? sim.stroke.cells : 0), 'Ground went missing');
    if ((look -= DT) <= 0) {
      look = shop;
      for (;;) {
        // The cheapest thing in the shop, as children do.
        const id = Object.keys(UPS).filter(u => sim.canBuy(u)).sort((a, b) => sim.cost(a) - sim.cost(b))[0];
        if (!id) break;
        sim.buy(id);
        buys++;
        longest = Math.max(longest, sim.time - since);
        since = sim.time;
      }
    }
  }
  return { kid, place: sim.place, minutes: sim.time / 60, log, rolls: sim.rolls, perfects: sim.perfects, finds: sim.found.filter(Boolean).length };
}

function checks() {
  const run = (s, seconds, dt = DT) => { for (let i = 0; i < seconds / dt; i++) s.step(dt); };
  const calm = data => new Sim(data, dice(1).fraction);
  // One straight strip by hand, to the Moon and back.
  const s = calm();
  check(!s.launch() && !s.press(0, 0), 'An empty rocket starts, or bare ground rolls up');
  check(s.press(0, 3), 'The first press does nothing');
  s.drag(0, 14);
  run(s, 1.4);
  s.lift(true);
  check(s.events.some(e => e.type === 'roll' && e.perfect), 'A straight roll is not perfect');
  check(s.load.cells > 0 && s.left === TOTAL - s.load.cells, 'Ground went missing');
  // Holding on makes one roll after another until the rocket is full.
  s.press(4, 0);
  for (let i = 0; i < 400 && s.stroke; i++) { s.drag(Math.sin(i / 60) * 11, Math.cos(i / 60) * 11); s.step(DT); }
  check(s.full && !s.press(0, -4) && s.events.some(e => e.type === 'full'), 'The rocket never fills');
  check(s.launch() && s.moon, 'The rocket does not start');
  const worth = s.load.value;
  s.press(3, 0);
  for (let i = 0; i < 900 && s.load.cells; i++) { s.drag(Math.sin(i / 50) * (3 + i / 60), Math.cos(i / 50) * (3 + i / 60)); s.step(DT); }
  check(!s.load.cells && Math.abs(s.money - worth * 1.25 * s.pay) < worth * 0.06, `Paid ${s.money} for ${worth}`);
  run(s, 2);
  check(!s.moon && s.bare === s.left, 'The rocket does not come home');
  // A flick: the finger is gone long before the roll arrives.
  const f = calm();
  f.press(3, 0);
  f.drag(9, 0);
  f.lift();
  run(f, 0.3);
  check(f.stroke && f.left < TOTAL, 'A flick does nothing');
  run(f, 2);
  check(!f.stroke && f.load.cells > 10 && f.bare === f.left + f.load.cells, 'A flick never ends');
  // The same finger does the same at any frame rate.
  const got = [20, 60, 120].map(hz => {
    const r = calm();
    r.press(3, 0);
    for (let i = 0; i < hz; i++) { r.drag(3 + i / hz * 9, i / hz * 3); r.step(1 / hz); }
    return TOTAL - r.left;
  });
  check(Math.max(...got) - Math.min(...got) <= got[0] * 0.12, `Frame rate matters: ${got}`);
  // Every place: the same each time, everything within reach, and it can be finished.
  for (let p = 0; p < 20; p++) {
    const a = new Layout(p), b = new Layout(p);
    check(String(a.type) === String(b.type) && JSON.stringify(a.things) === JSON.stringify(b.things), 'A place changes');
    check(a.thingAt.size === 44 && a.things.every(t => INSIDE[t.c] && Math.hypot(t.x, t.z) < EDGE), `Things are missing in place ${p}`);
    check(a.finds.length === (p < 8 ? 2 : 0) && a.findAt.size === a.finds.length, 'Finds are missing');
    const n = [0, 0, 0];
    for (const c of SQUARES) n[a.type[c]]++;
    check(n.every(v => v > TOTAL * 0.02) && n[0] > TOTAL * 0.25, `Place ${p} has too little of something: ${n}`);
  }
  // Moles do nearly all of it alone, the last crumbs come along, and hares lay them.
  const m = calm({ ups: { moles: 8, boots: 7, hares: 1 }, place: 1 });
  run(m, 9000);
  check(!m.left && m.load.cells > 0 && m.bare === m.load.cells, 'Moles do not finish');
  check(m.launch() && m.letHares() && m.done && m.events.some(e => e.type === 'done'), 'The last load does not finish the place');
  const back = calm(JSON.parse(JSON.stringify(m.save())));
  check(back.done && back.next() && back.place === 2 && back.ups.moles === 8 && !back.ups.wide && back.left === TOTAL, 'The next place is wrong');
  // Saves.
  const h = calm();
  h.money = 1e6;
  for (const id of ['moles', 'cart', 'wide']) h.buy(id);
  h.press(5, 0);
  h.drag(12, 5);
  run(h, 1);
  h.lift(true);
  const data = JSON.parse(JSON.stringify(h.save())), again = calm(data);
  check(JSON.stringify(again.save()) === JSON.stringify(data) && again.load.cells === h.load.cells, 'A save changes when it is loaded');
  check(String(unpack(pack(h.field))) === String(h.field), 'Squares change when they are stored');
  for (const bad of [
    { place: 'x', money: -4, ups: 7, found: 3, field: 'zz', site: 5, load: {} }, { place: 1e99, money: Infinity, ups: { wide: 99, moles: -3, cart: 'a' }, time: NaN },
    { ...data, site: 'f'.repeat(N * N / 4) }, { ...data, field: '0'.repeat(N * N / 4), site: '0'.repeat(N * N / 4), load: 1e90 }, { ...data, field: undefined }, { ...data, load: 'much' }, { field: null, found: [1, true, 'x'] },
  ]) {
    const t = calm(bad);
    check(Number.isFinite(t.money) && t.money >= 0 && t.bare === t.left + t.load.cells && Number.isFinite(t.load.value), 'A damaged save got through');
    for (const id in UPS) check(t.ups[id] >= 0 && t.ups[id] <= UPS[id].most, 'Too many upgrades got through');
    t.press(6, 0); t.drag(9, 9); run(t, 1); t.lift(true);
    if (t.load.cells) check(t.launch(), 'A repaired save is stuck');
  }
  // Coming back later.
  check(calm().away(1e6) === null, 'Earned without moles');
  const w = calm({ ups: { moles: 3 } }), gone = w.away(1e9);
  check(gone.money > 0 && w.left >= TOTAL * 0.099 && w.bare === w.left, 'Being away went wrong');
  check(FINDS.length === PLACES.length * 2, 'There must be two finds in each place');
}

if (worker) worker(play);
else {
  checks();
  const each = Number(process.argv[2]) || 3;
  const results = await spread(import.meta.url, Object.keys(KIDS).flatMap(kid => Array.from({ length: each }, (_, i) => ({ kid, seed: i + 1, places: kid === 'keen' ? 10 : 8 }))));
  for (const kid of Object.keys(KIDS)) {
    const r = results.filter(x => x.kid === kid).sort((a, b) => a.minutes - b.minutes)[Math.floor(each / 2)];
    console.log(`\n${kid}: ${r.place} places in ${r.minutes.toFixed(0)} min. ${r.rolls} rolls, ${Math.round(r.perfects / r.rolls * 100)}% perfect, ${r.finds} finds`);
    for (const [i, p] of r.log.entries()) console.log(`  ${i + 1}. ${p.minutes.toFixed(1)} min, ${p.trips} trips, ${p.buys} buys, longest wait ${(p.longest / 60).toFixed(1)}, left ${p.left.toFixed(0)}, pay ×${p.pay.toFixed(2)}, ${Object.values(p.ups).join(' ')}`);
  }
  if (results.some(r => r.place < 8)) throw new Error('Somebody never finished');
}
