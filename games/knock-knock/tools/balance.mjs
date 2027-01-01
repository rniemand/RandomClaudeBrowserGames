// Checks the rules and saves of Knock Knock, then smashes through the hotel with simulated players.
// Usage: node games/knock-knock/tools/balance.mjs [games per kind of player, 2 if left out]
import { check, loadRules, spread, worker } from '../../../shared/tools/rules.mjs';

const R = loadRules(import.meta.url, '../../../shared/basics.js', '../../../shared/random.js', '../sim.js');
const { Sim, UPS, WALLS, ROOMS, FINDS, JOKES, TOOLS, SIZE, WIDE, HIGH, DEEP, CELL, BITS, dice, at, across, up, into, spotX, spotY, spotZ } = R;
const DT = 1 / 30, EYE = [0, 1.6, 4.4];

// idle: share of the time doing nothing. aim: how far off they hit, in blocks. spot, sweep: how keen they are on weak spots and on tidying.
// stay: share of the wall they break before climbing on. shop: seconds between looks at the shop. swap: whether they pick the best tool.
const KIDS = {
  dreamy: { idle: 0.35, aim: 3.5, spot: 0.25, sweep: 18, stay: 0, shop: 60, swap: 0.2 },
  usual: { idle: 0.15, aim: 2, spot: 0.55, sweep: 11, stay: 0.1, shop: 25, swap: 0.6 },
  keen: { idle: 0.03, aim: 0.8, spot: 0.95, sweep: 8, stay: 0.25, shop: 10, swap: 1 },
};
const look = (sim, x, y, z) => sim.aim(EYE, [x - EYE[0], y - EYE[1], z - EYE[2]]);

function play({ kid, seed }) {
  const k = KIDS[kid], { fraction } = dice(seed), sim = new Sim({}, fraction), marks = [], count = {};
  let think = 0, lazy = false, shop = k.shop, sweep = 0, sweeping = 0, since = 0, longest = 0, longestAt = 0, aim = null, start = 0, buys = 0, hand = 0, machine = 0;
  while (sim.wall < WALLS.length + 3 && sim.time < 6 * 3600) {
    if ((think -= DT) <= 0) {
      think = 1.2;
      lazy = fraction() < k.idle;
      if (fraction() < k.swap) {
        // The liked tool if it is there, otherwise the newest.
        const liked = TOOLS.findIndex(t => t.id === sim.kind.likes);
        sim.take(liked < sim.tools ? liked : sim.tools - 1);
      }
      aim = null;
    }
    if (sim.open && 1 - sim.left / SIZE > 0.34 + k.stay) {
      marks.push([sim.time - start, sim.time / 60, 1 - sim.left / SIZE]);
      start = sim.time;
      sim.climb();
    }
    const resting = sim.bits.filter(b => b.rest);
    if ((sweep -= DT) <= 0 && resting.length > 12) { sweeping = 2.5; sweep = k.sweep; }
    sim.hold(!lazy);
    if (sweeping > 0) {
      sweeping -= DT;
      const b = resting[0];
      if (b) look(sim, b.x + (fraction() - 0.5) * 0.3, 0, b.z);
      else sweeping = 0;
    } else {
      if (sim.spot && fraction() < k.spot * DT * 2) aim = sim.spot;
      if (!aim || sim.blocks[aim.n] === 0) {
        // Widens a hole from the middle: the closest block to it, and a bit off.
        let best = -1, near = Infinity;
        for (let n = 0; n < SIZE; n++) {
          if (!sim.blocks[n]) continue;
          const d = Math.hypot(across(n) - WIDE / 2, up(n) - 7) + into(n) * 1.5 + fraction() * k.aim * 1.5;
          if (d < near) { near = d; best = n; }
        }
        if (best >= 0) aim = { n: best, x: spotX(best) + (fraction() - 0.5) * k.aim * CELL, y: Math.max(0.1, spotY(best) + (fraction() - 0.5) * k.aim * CELL), z: -into(best) * CELL };
      }
      if (aim) look(sim, aim.x, aim.y, aim.z);
      if (!lazy && sim.wallopReady && fraction() < 0.02 + k.spot * 0.05) sim.wallop();
    }
    sim.step(DT);
    for (const e of sim.events) {
      count[e.type] = (count[e.type] ?? 0) + 1;
      if (e.type === 'scoop') e.by === 'hand' ? hand += e.pay / sim.bitWorth : machine += e.pay / sim.bitWorth;
    }
    sim.events.length = 0;
    check(Number.isSafeInteger(sim.money) && sim.money >= 0 && sim.bits.length <= BITS + 40, 'Money or bits broke');
    if ((shop -= DT) <= 0) {
      shop = k.shop;
      for (;;) {
        const id = ['tool', ...Object.keys(UPS)].filter(u => sim.cost(u) !== null && sim.shown(u) && sim.canBuy(u)).sort((a, b) => sim.cost(a) - sim.cost(b))[0];
        if (!id || !sim.buy(id)) break;
        buys++;
        if (sim.time - since > longest) [longest, longestAt] = [sim.time - since, sim.wall];
        since = sim.time;
      }
    }
  }
  return { kid, marks, ups: sim.ups, tools: sim.tools, longest, longestAt, buys, count, hand, machine, money: sim.money, done: sim.wall >= WALLS.length };
}

function checks() {
  check(ROOMS.length === WALLS.length + 1 && FINDS.length === WALLS.length && JOKES.length >= WALLS.length, 'Rooms, finds or jokes are missing');
  check(WALLS.every(w => TOOLS.some(t => t.id === w.likes)), 'A wall likes a tool that does not exist');
  const s = new Sim({}, dice(1).fraction), same = new Sim();
  check(s.blocks.every((b, n) => b === same.blocks[n]), 'A wall differs from time to time');
  // Pointing meets the block that is there, the floor in front, and holes let through.
  for (const [i, j] of [[0, 0], [15, 9], [29, 17], [4, 12]]) {
    const n = at(i, j, 0);
    look(s, spotX(n), spotY(n), 0);
    check(s.cast(s.ray.from, s.ray.to).block === n, `Pointing at ${i}, ${j} misses`);
  }
  look(s, 0.5, 0, 1.5);
  check(s.cast(s.ray.from, s.ray.to).floor?.every((v, i) => Math.abs(v - [0.5, 1.5][i]) < 1e-6), 'The floor cannot be pointed at');
  // Holding hits until the block breaks, its bit falls to the floor and can be picked up.
  look(s, 0, 1.5, 0);
  s.hold(true);
  for (let i = 0; i < 400; i++) s.step(DT);
  s.hold(false);
  for (let i = 0; i < 200; i++) s.step(DT);
  check(s.bits.length > 3 && s.bits.every(b => b.rest && b.z > 0.1 && b.y < 0.2), 'Bits do not come to rest in front of the wall');
  check(s.money === 0, 'Money came without picking anything up');
  for (const b of [...s.bits]) s.scoop(b.x, b.z);
  check(s.money > 3 && !s.bits.length, 'Bits cannot be picked up');
  // A piece that is cut loose comes down, and nothing ever floats.
  const c = new Sim({}, dice(2).fraction);
  for (let n = 0; n < SIZE; n++) { const i = across(n), j = up(n); if ((i === 9 || i === 20) && j >= 4 && j <= 12 || (j === 4 || j === 12) && i >= 9 && i <= 20) c.blocks[n] = 0; }
  c.drop();
  check(c.blocks[at(15, 8, 2)] === 0 && c.blocks[at(2, 2, 2)] && c.events.some(e => e.type === 'fell' && e.n === 10 * 7 * DEEP), 'A loose piece hangs in the air');
  c.step(DT);
  check(c.through === 12 * 9 && c.bits.length <= BITS + 40, 'The hole was measured wrongly');
  // Every tool breaks something, and a full wallop a lot.
  TOOLS.forEach((t, tool) => {
    const q = new Sim({ tools: 5, tool, charge: 1, ups: { power: 8 } }, dice(3).fraction);
    look(q, 0, 1.5, 0);
    q.hold(true);
    for (let i = 0; i < 300; i++) q.step(DT);
    check(q.broken > 20, `${t.name} breaks nothing`);
  });
  const w = new Sim({ charge: 1 }, dice(4).fraction);
  check(w.wallop() && w.broken > 50 && !w.wallop(), 'The wallop fails');
  // Damage does not depend on how often a second the game is drawn.
  const broken = hz => {
    const f = new Sim({ ups: { power: 3 } }, dice(5).fraction);
    f.spotIn = 1e9;
    look(f, 0, 1.5, 0);
    f.hold(true);
    for (let i = 0; i < 20 * hz; i++) f.step(1 / hz);
    return f.broken;
  };
  check(Math.abs(broken(30) / broken(120) - 1) < 0.2, `Frame rate matters: ${broken(30)} and ${broken(120)}`);
  // Saves, with half a wall, and what lies on the floor is paid.
  const m = new Sim({ ups: { power: 12, reach: 3 }, money: 50, wall: 3 }, dice(6).fraction);
  look(m, 0, 1.5, 0);
  m.hold(true);
  for (let i = 0; i < 900; i++) m.step(DT);
  const data = JSON.parse(JSON.stringify(m.save())), back = new Sim(data);
  check(back.wall === 3 && back.left === m.left && back.through === m.through && back.money > m.money && m.bits.length, 'Half a wall is lost in a save');
  check(JSON.stringify(back.save()) === JSON.stringify(data), 'A save changes when it is loaded');
  for (const bad of [{ money: 'x', wall: -3, ups: 7, tools: 99, blocks: 'zz', found: 4 }, { money: NaN, wall: 1e9, tool: 4, charge: 'a', ups: { power: 1e9 }, blocks: 'g'.repeat(SIZE / 4) }]) {
    const t = new Sim(bad);
    look(t, 0, 1.5, 0);
    t.hold(true);
    for (let i = 0; i < 90; i++) t.step(DT);
    check(Number.isSafeInteger(t.money) && TOOLS[t.tool] && t.tool < t.tools, 'A damaged save got through');
  }
  // Climbing needs a hole, and leads to the next wall. The lost thing always comes along.
  const e = new Sim({}, dice(7).fraction);
  check(!e.climb(), 'Climbed through a whole wall');
  e.blocks.fill(0);
  e.moved = true;
  e.step(DT);
  check(e.events.some(v => v.type === 'whole' && v.pay > 0) && e.climb() && e.wall === 1 && e.found[0] && e.left === SIZE, 'Climbing through went wrong');
}

if (worker) worker(job => (job.checks ? checks() : play(job)) ?? null);
else {
  const each = Number(process.argv[2]) || 2;
  const [, ...results] = await spread(import.meta.url, [{ checks: true }, ...Object.keys(KIDS).flatMap(kid => Array.from({ length: each }, (_, seed) => ({ kid, seed: seed + 1 })))]);
  for (const kid of Object.keys(KIDS)) {
    const all = results.filter(x => x.kid === kid), r = all[0];
    console.log(`\n${kid}: party after ${all.map(x => x.marks[WALLS.length - 1]?.[1].toFixed(0) ?? 'never').join(', ')} min. ${r.buys} buys, longest wait ${(r.longest / 60).toFixed(1)} min at wall ${r.longestAt}. By vacuum ${(r.machine / (r.machine + r.hand) * 100).toFixed(0)}%. Left $${r.money.toExponential(1)}`);
    console.log(`  minutes a wall: ${r.marks.map(m => `${(m[0] / 60).toFixed(1)}${m[2] > 0.99 ? '!' : ''}`).join('  ')}`);
    console.log(`  tools ${r.tools}, levels: ${JSON.stringify(r.ups)}`);
    console.log(`  ${JSON.stringify(r.count)}`);
  }
  check(results.every(r => r.done), 'Somebody never got out');
}
