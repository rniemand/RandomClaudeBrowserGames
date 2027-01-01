// Checks the rules and saves of A Million Candles, then plays it with simulated children.
// Usage: node games/a-million-candles/tools/balance.mjs [games per kind of player, 2 if left out]
import { check, loadRules, spread, worker } from '../../../shared/tools/rules.mjs';

const R = loadRules(import.meta.url, '../../../shared/basics.js', '../../../shared/random.js', '../sim.js');
const { Sim, Cake, CAKES, MILLION, UPS, GIFTS, GUESTS, TOOLS, dice } = R;
const DT = 1 / 30;

// skill: how straight they steer. idle: share of the time standing still. shop: seconds between looks at the shop.
const KIDS = {
  dreamy: { skill: 0.3, idle: 0.35, shop: 60, pies: 0.2 },
  usual: { skill: 0.6, idle: 0.15, shop: 25, pies: 0.6 },
  keen: { skill: 0.95, idle: 0.02, shop: 8, pies: 1 },
  pair: { skill: 0.6, idle: 0.15, shop: 25, pies: 0.6, players: 2 },
};
const LAST = 13; // Plays up to this cake: the million, next year's, and two of the friends'.

function play({ kid, seed }) {
  const { skill, idle, shop, pies, players = 1 } = KIDS[kid];
  const { fraction, pick } = dice(seed);
  const sim = new Sim({}, fraction);
  sim.setPlayers(players);
  const minutes = [], levels = [], waits = [];
  const seen = { full: 0, splat: 0, bang: 0, sneezed: 0, number: 0, sold: 0 }, by = { pull: 0, splat: 0, bang: 0, plop: 0, sneezed: 0, blown: 0 };
  const minds = [0, 1].map(() => ({ think: 0, rest: 0, to: null, wobble: 0 }));
  let from = 0, look = shop, bought = 0, most = 0, bare = 0, dry = 0, lastPull = 0, million = 0;
  while (sim.cake.index < LAST && sim.time < 8 * 3600) {
    sim.players.forEach((p, i) => {
      const m = minds[i];
      if ((m.think -= DT) <= 0) {
        m.think = 0.3 + (1 - skill) * 0.7;
        m.rest = fraction() < idle;
        const g = sim.guide(i);
        m.to = g && (p.full || fraction() < skill) ? g : sim.cake.near(p.x, p.z, p.fx, p.fz);
        m.wobble = (fraction() - 0.5) * 3 * (1 - skill);
        if (fraction() < pies * m.think) sim.throwPie(i);
      }
      if (m.rest || !m.to) return sim.steer(i, 0, 0);
      const a = Math.atan2(m.to.x - p.x, -(m.to.z - p.z)) + m.wobble;
      sim.steer(i, Math.sin(a), Math.cos(a));
    });
    sim.step(DT);
    for (const e of sim.events) {
      if (e.type in seen) seen[e.type]++;
      if (e.type in by) by[e.type] += e.n ?? e.cells.length;
      if (e.type === 'pull') lastPull = sim.time;
    }
    dry = Math.max(dry, sim.time - lastPull);
    sim.events.length = 0;
    if ((look -= DT) <= 0) {
      look = shop;
      for (let more = true; more; ) {
        const id = Object.keys(UPS).filter(u => sim.canBuy(u)).sort((a, b) => sim.cost(a) - sim.cost(b))[0];
        more = !!id && sim.buy(id);
        if (more) {
          waits.push([Math.round(sim.time - bought), sim.cake.index + 1]);
          bought = sim.time;
        }
      }
    }
    if (Object.keys(UPS).some(u => sim.cost(u) !== null)) most = Math.max(most, sim.time - bought);
    else if (!bare) bare = sim.cake.index + 1;
    if (sim.finished) {
      check(sim.cake.left === 0, 'A finished cake still has candles');
      minutes.push((sim.time - from) / 60);
      from = lastPull = sim.time;
      levels.push(Object.values(sim.ups).join('.'));
      if (sim.cake.index === MILLION - 1) {
        million = sim.time / 60;
        check(sim.pulled === 1e6, `Not a million candles but ${sim.pulled}`);
      }
      check(sim.next(sim.offer.length ? pick(sim.offer) : undefined), 'Cannot go on to the next cake');
    }
    check(sim.coins >= 0 && Number.isFinite(sim.coins), 'Coins broke');
  }
  return { kid, minutes, levels, most, dry, bare, million, seen, by, guests: sim.guests.length, waits: waits.sort((a, b) => b[0] - a[0]).slice(0, 4) };
}

function checks() {
  check(CAKES.slice(0, MILLION).reduce((n, c) => n + c.count, 0) === 1e6, 'The first ten cakes do not hold a million candles');
  check(GUESTS.length === 2 + 2 * MILLION, 'Not every guest is lost somewhere');
  for (let i = 0; i < 16; i++) {
    const c = new Cake(i), again = new Cake(i);
    const n = c.cells.reduce((a, v) => a + (v > 0), 0);
    check(n === c.count && c.left === n && c.order.length === n, `Cake ${i} has ${n} candles, not ${c.count}`);
    check(c.r === again.r && c.cells.every((v, k) => v === again.cells[k]), `Cake ${i} is not always the same`);
    check([...c.carts, ...c.numbers, ...c.guests].every(t => c.inside(t.x, t.z, 0.4)), `Something on cake ${i} is over the edge`);
    check(c.inside(c.start[0], c.start[1], 0.4), `Cake ${i} starts off the cake`);
    const things = [...c.numbers, ...c.guests];
    check(things.every((t, k) => things.every((o, l) => k === l || Math.hypot(t.x - o.x, t.z - o.z) > 1.4)), `Things on cake ${i} overlap`);
    console.log(`Cake ${String(i + 1).padStart(2)} ${c.def.name.padEnd(24)} ${c.count.toLocaleString().padStart(8)} candles, ${(c.r * 2).toFixed(0).padStart(3)} wide, ${c.carts.length} carts, ${c.numbers.length} numbers`);
  }
  // A save keeps everything that matters.
  const s = new Sim({}, dice(3).fraction);
  s.coins = 1e5;
  s.setCake(3);
  s.ups.jelly = 3;
  s.ups.pie = 2;
  s.gifts.push('arms');
  s.steer(0, 0.4, 1);
  for (let i = 0; i < 1500; i++) { s.step(DT); if (i % 90 === 0) s.throwPie(0); }
  s.meet(s.cake.guests[0], 0);
  const data = JSON.parse(JSON.stringify(s.save())), back = new Sim(data, dice(3).fraction);
  check(back.cake.left === s.cake.left && s.cake.left < 9000 && back.cake.cells.every((v, i) => v === s.cake.cells[i]), 'A save lost candles');
  check(back.cake.guests[0].found && back.guests.length === s.guests.length && back.gifts[0] === 'arms' && back.ups.jelly === 3, 'A save lost something');
  check(Math.abs(back.coins - data.coins - data.load) < 1e-9, 'A save lost what was on the train');
  check(JSON.stringify({ ...back.save(), load: 0, coins: 0 }) === JSON.stringify({ ...data, load: 0, coins: 0 }), 'A save changes when it is loaded again');
  for (const bad of [{ cake: -1, coins: 'x', ups: 7, guests: {}, looks: [99, 'a'], cells: 'zz', numbers: 3 }, { coins: -5, cake: 2.5, ups: { tool: 99 }, gifts: ['x', 4] }, { looks: [5], ups: null, cells: '\u0001'.repeat(42) }, null]) {
    const t = new Sim(bad);
    t.step(DT);
    check(t.coins >= 0 && t.cake.index === 0 && t.ups.tool === 0 && t.looks[0] === 0 && t.looks[1] === GUESTS.length - 1 && !t.gifts.length && t.cake.left > 240, 'A damaged save got through');
  }
  // Nobody can leave a cake, whichever way they go.
  for (const i of [1, 2, 3, 5]) {
    const w = new Sim({ cake: i, ups: { skates: 8 } }, dice(5).fraction);
    for (let k = 0; k < 4000; k++) {
      w.steer(0, Math.sin(k / 170), Math.cos(k / 170));
      w.step(DT);
      const [p] = w.players;
      check(w.cake.inside(p.x, p.z, 0.4) && Math.abs(Math.hypot(p.fx, p.fz) - 1) < 1e-6, `Somebody fell off cake ${i}`);
    }
  }
  // A full train stops pulling, and a cart empties it into coins.
  const b = new Sim({}, dice(6).fraction), [p] = b.players;
  Object.assign(p, { x: 0, z: -3, load: b.room, worth: b.room, full: true });
  const { left } = b.cake;
  b.step(DT);
  check(b.cake.left === left && b.guide(0).kind === 'cart', 'A full train still pulls');
  Object.assign(p, { x: b.cake.carts[0].x, z: b.cake.carts[0].z });
  b.step(DT);
  check(b.coins >= 40 && !p.full, 'A cart does not empty a train');
  // Next year's cake: one candle, and that is all.
  const y = new Sim({ cake: MILLION }, dice(7).fraction);
  for (let k = 0; k < 900 && !y.finished; k++) { const g = y.guide(0), [q] = y.players; y.steer(0, g.x - q.x, q.z - g.z); y.step(DT); }
  check(y.finished && y.pulled === 1000001 && y.next(), 'The cake with one candle does not work');
}

if (worker) worker(play);
else {
  checks();
  const each = Number(process.argv[2]) || 2;
  const results = await spread(import.meta.url, Object.keys(KIDS).flatMap(kid => Array.from({ length: each }, (_, seed) => ({ kid, seed: seed + 1 }))));
  const mid = list => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)];
  for (const kid of Object.keys(KIDS)) {
    const all = results.filter(r => r.kid === kid), one = all[0], sum = Object.values(one.by).reduce((a, b) => a + b, 0);
    const per = Array.from({ length: LAST }, (_, i) => mid(all.map(r => r.minutes[i] ?? NaN)));
    console.log(`${kid.padEnd(7)} minutes a cake ${per.map(v => v.toFixed(1)).join(' ')} | the million ${mid(all.map(r => r.million)).toFixed(0)} min`);
    console.log(`        longest wait for an upgrade ${(mid(all.map(r => r.most)) / 60).toFixed(1)} min, longest waits (seconds, cake) ${one.waits.map(w => w.join('@')).join(' ')}, longest without pulling ${mid(all.map(r => r.dry)).toFixed(0)} s, all bought on cake ${one.bare || '-'}`);
    console.log(`        ${Object.entries(one.seen).map(([k, v]) => `${k} ${v}`).join(', ')} | candles by ${Object.entries(one.by).map(([k, v]) => `${k} ${Math.round((v / sum) * 100)}%`).join(' ')}`);
    console.log(`        ${Object.keys(UPS).join('.')}: ${one.levels.join(' ')}`);
    check(all.every(r => r.minutes.length === LAST), `${kid}: some cakes were never finished`);
    check(all.every(r => r.guests === GUESTS.length), `${kid}: guests are missing`);
  }
  console.log(`All checks passed. ${GUESTS.length} characters, ${GIFTS.length} presents, ${TOOLS.length} tools.`);
}
