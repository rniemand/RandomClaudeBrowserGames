// Checks the rules and saves of Dust Bunnies, then plays it with simulated children.
// Usage: node games/dust-bunnies/tools/balance.mjs [games per kind of player, 3 if left out]
import { check, loadRules, spread, worker } from '../../../shared/tools/rules.mjs';

const R = loadRules(import.meta.url, '../../../shared/basics.js', '../../../shared/random.js', '../sim.js');
const { Sim, Moon, MOONS, HATS, UPS, dice, along, blend, dot, cross } = R;
const DT = 1 / 30;

// skill: how straight they steer. idle: share of the time standing still. shop: seconds between looks at the shop.
const KIDS = {
  dreamy: { skill: 0.3, idle: 0.35, shop: 60, hops: 0.3 },
  usual: { skill: 0.6, idle: 0.15, shop: 25, hops: 0.1 },
  keen: { skill: 0.95, idle: 0.02, shop: 8, hops: 0 },
  pair: { skill: 0.6, idle: 0.15, shop: 25, hops: 0.1, players: 2 },
};

function play({ kid, seed, moons = 9 }) {
  const { skill, idle, shop, hops, players = 1 } = KIDS[kid];
  const { fraction } = dice(seed);
  const sim = new Sim({}, fraction);
  sim.setPlayers(players);
  const minutes = [], gaps = [], levels = [];
  const seen = { hat: 0, zoom: 0, fluff: 0, full: 0 };
  const minds = [0, 1].map(() => ({ think: 0, rest: 0, to: null }));
  let from = 0, look = shop, bought = 0, stuck = 0;
  while (sim.moon.index < moons && sim.time < 5 * 3600) {
    sim.players.forEach((p, i) => {
      const m = minds[i];
      m.think -= DT;
      if (m.think <= 0) {
        m.think = 0.3 + (1 - skill) * 0.7;
        m.rest = fraction() < idle;
        const g = sim.guide(i);
        m.to = g && (g.kind !== 'dust' || fraction() < skill) ? g.at : sim.moon.nextDust(p.at, p.f, 1 - skill > 0.1 ? 1 : 0, fraction);
        m.wobble = (fraction() - 0.5) * 3 * (1 - skill);
        if (fraction() < hops * m.think) sim.hop(i);
      }
      if (m.rest || !m.to) return sim.steer(i, 0, 0);
      const d = along(blend(m.to, 1, p.at, -1), p.at);
      const a = Math.atan2(dot(d, cross(p.cam, p.at)), dot(d, p.cam)) + m.wobble;
      sim.steer(i, Math.sin(a), Math.cos(a));
    });
    sim.step(DT);
    for (const e of sim.events) if (e.type in seen) seen[e.type]++;
    sim.events.length = 0;
    if ((look -= DT) <= 0) {
      look = shop;
      for (let more = true; more; ) {
        const id = Object.keys(UPS).filter(u => sim.canBuy(u)).sort((a, b) => sim.cost(a) - sim.cost(b))[0];
        more = !!id && sim.buy(id);
        if (more) {
          gaps.push(sim.time - bought);
          bought = sim.time;
        }
      }
    }
    if (Object.keys(UPS).some(u => sim.cost(u) !== null)) stuck = Math.max(stuck, sim.time - bought);
    if (sim.finished) {
      minutes.push((sim.time - from) / 60);
      from = sim.time;
      levels.push(Object.values(sim.ups).join(''));
      sim.fly();
    }
    check(sim.coins >= 0 && Number.isFinite(sim.coins), 'Coins broke');
  }
  return { kid, minutes, levels, stuck, hats: sim.hats.length, ups: gaps.length, ...{ ...seen, hat: undefined } };
}

function checks() {
  for (let i = 0; i < 15; i++) {
    const m = new Moon(i), again = new Moon(i);
    check(m.count === again.count && m.dust.every((d, k) => d === again.dust[k]), 'A moon is not always the same');
    check(m.dust.every(d => d >= 0 && d < 15 / 9), 'Dust too deep to store');
    check(m.chests.every(c => m.depth(c) > 0.45), 'A chest is not buried');
    let shut = 0;
    const { index3, points } = m;
    for (let t = 0; t < index3.length; t += 3) {
      const [a, b, c] = [0, 1, 2].map(k => m.cell(index3[t + k]));
      if (dot(cross(blend(b, 1, a, -1), blend(c, 1, a, -1)), a) <= 0) shut++;
    }
    check(!shut && index3.length / 3 === points.length / 3 * 2 - 4, 'The ball of triangles has holes or faces inwards');
  }
  // A save keeps everything that matters.
  const s = new Sim({}, dice(3).fraction);
  s.coins = 1e4;
  s.buy('kits');
  s.steer(0, 0.4, 1);
  for (let i = 0; i < 2400; i++) s.step(DT);
  s.open(s.chests[1], 0);
  const data = JSON.parse(JSON.stringify(s.save())), back = new Sim(data, dice(3).fraction);
  check(back.coins === s.coins && back.hats.length === s.hats.length && back.chests[1].found && Math.abs(back.moon.swept - s.moon.swept) < 0.05, 'A save lost something');
  check(JSON.stringify(back.save()) === JSON.stringify(data), 'A save changes when it is loaded again');
  for (const bad of [{ moon: -1, coins: 'x', ups: 7, hats: {}, looks: [null, { hat: 'chef', fur: 99 }], dust: 'zz', chests: 3 }, { coins: -5, moon: 2.5, ups: { tool: 99 } }, { looks: null, ups: null, dust: 5 }]) {
    const t = new Sim(bad);
    t.step(DT);
    check(t.coins >= 0 && t.moon.index === 0 && t.ups.tool === 0 && t.looks[1].hat === null, 'A damaged save got through');
  }
  // Any direction works at the poles and all the way round.
  const w = new Sim({}, dice(5).fraction);
  for (let i = 0; i < 9000; i++) {
    const a = i / 700;
    w.steer(0, Math.sin(a), Math.cos(a));
    w.step(DT);
    const [p] = w.players;
    check(Math.abs(dot(p.at, p.f)) < 1e-6 && Math.abs(dot(p.at, p.cam)) < 1e-6 && Math.abs(dot(p.cam, p.cam) - 1) < 1e-6, 'A bunny lost its way');
  }
  // A full bag stops sweeping, and a bin empties it into coins.
  const b = new Sim({}, dice(6).fraction);
  b.players[0].bag = b.room;
  b.players[0].at = b.moon.binAt[0];
  b.step(DT);
  check(b.coins > 0 && b.players[0].bag < b.room, 'A bin does not empty a bag');
}

if (worker) worker(play);
else {
  checks();
  const each = Number(process.argv[2]) || 3;
  const results = await spread(import.meta.url, Object.keys(KIDS).flatMap(kid => Array.from({ length: each }, (_, seed) => ({ kid, seed: seed + 1 }))));
  const mid = list => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)];
  for (const kid of Object.keys(KIDS)) {
    const all = results.filter(r => r.kid === kid);
    const per = Array.from({ length: 9 }, (_, i) => mid(all.map(r => r.minutes[i] ?? NaN)));
    console.log(`${kid.padEnd(7)} minutes a moon ${per.map(v => v.toFixed(1)).join(' ')} | seven moons ${mid(all.map(r => r.minutes.slice(0, 7).reduce((a, b) => a + b, 0))).toFixed(0)} min`);
    console.log(`        longest wait for an upgrade ${(mid(all.map(r => r.stuck)) / 60).toFixed(1)} min, bought ${mid(all.map(r => r.ups))}, full bags ${mid(all.map(r => r.full))}, zoomies ${mid(all.map(r => r.zoom))}, fluffballs ${mid(all.map(r => r.fluff))}`);
    console.log(`        levels after each moon ${all[0].levels.join(' ')}`);
    check(all.every(r => r.minutes.length === 9), `${kid}: some moons were never finished`);
    check(all.every(r => r.hats === HATS.length), `${kid}: hats are missing`);
  }
  console.log(`All checks passed. ${MOONS.length} moons, ${HATS.length} hats.`);
}
