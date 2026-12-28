// Plays the game with simulated players and prints their pace. Use it after changing numbers in sim.js.
// Usage: node games/every-crumb/tools/balance.mjs [most hours of play]   (VERBOSE=1 lists every place cleared)
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';

const code = readFileSync(new URL('../sim.js', import.meta.url), 'utf8');
const { Sim, PLACES, CHAMBERS, BODIES, TRAITS, SPECIES, QUEEN, COLS } = vm.runInThisContext(
  `(() => {${code}; return { Sim, PLACES, CHAMBERS, BODIES, TRAITS, SPECIES, QUEEN, COLS }; })()`,
);

// care: seconds between looks at the game. hands: lays scent, taps guards and visitors.
// patience: seconds a place may take, time away included, before this player sends out a new queen.
// visit and away: seconds played, then seconds away. No visit means one long sitting.
const PLAYERS = {
  'active, one sitting': { care: 2, hands: true, patience: 1500 },
  'mostly idle, looks in every 3 minutes': { care: 180, hands: false, patience: 4500 },
  '10 minutes, twice a day': { care: 3, hands: true, patience: 1.1 * 86400, visit: 600, away: 11.8 * 3600 },
  '4 minutes, once a day': { care: 4, hands: true, patience: 2.1 * 86400, visit: 240, away: 23.9 * 3600 },
  'only ever black garden ants, never rearranges jobs': { care: 5, hands: true, patience: 1800, plain: true },
};

const clock = t => (t < 3600 ? `${Math.floor(t / 60)}m${String(Math.floor(t % 60)).padStart(2, '0')}` : `${(t / 3600).toFixed(1)}h`);

// A sensible but not perfect nest, in the order it is dug.
const NEST = [
  [QUEEN - 1, 'gallery'], [QUEEN + 1, 'nursery'], [QUEEN + 2, 'larder'], [2, 'barracks'], [QUEEN - 2, 'gallery'], [4, 'barracks'], [5, 'garden'], [6, 'garden'],
  [QUEEN + 3, 'garden'], [1, 'gland'], [0, 'gallery'], [QUEEN - 3, 'gallery'],
  [QUEEN + 7, 'nursery'], [QUEEN + 6, 'gallery'], [QUEEN + 8, 'larder'], [QUEEN + 5, 'gallery'], [QUEEN + 9, 'garden'], [QUEEN + 10, 'garden'], [QUEEN + 4, 'gallery'],
  [QUEEN + 14, 'gallery'], [QUEEN + 13, 'gallery'], [QUEEN + 15, 'gallery'], [QUEEN + 12, 'gallery'], [QUEEN + 16, 'gallery'], [QUEEN + 11, 'gallery'], [QUEEN + 17, 'gallery'],
];

function manage(sim, state, t, { hands, plain }) {
  const bought = () => {
    state.waits.push([state.lastBuy, t]);
    state.lastBuy = t;
  };
  for (let k = 0; k < 80; k++) {
    const next = NEST.find(([cell]) => !sim.nest[cell] && sim.canDig(cell));
    const options = Object.keys(CHAMBERS).filter(c => sim.nest.includes(c)).map(c => [sim.levelCost(c) * (c === 'gallery' ? 0.6 : 1), () => sim.level(c)]);
    if (next && sim.queue.length < 3) options.push([sim.digCost * 0.7, () => sim.dig(...next)]);
    options.sort((a, b) => a[0] - b[0]);
    if (!options.length || !options[0][1]()) break;
    bought();
  }
  for (let k = 0; k < 80; k++) {
    const key = Object.keys(BODIES).sort((a, b) => sim.bodyCost(a) - sim.bodyCost(b))[0];
    // Keep enough by to raise the brood, unless the nest is full.
    if (sim.protein - sim.bodyCost(key) < (sim.ants < sim.fx.room * 0.9 ? sim.brood * sim.fx.antCost * 10 : 0) || !sim.grow(key)) break;
    bought();
  }
  const guards = sim.items.map((o, i) => [o, i]).filter(([o]) => o.guard && o.guard.hp > 0);
  if (plain) Object.assign(sim.want, { forage: 0.5, nurse: 0.15, dig: 0.1, guard: 0.25 });
  else {
    const full = sim.ants > sim.fx.room * 0.97;
    const want = { nurse: full ? 0.04 : 0.25, dig: sim.queue.length ? 0.15 : 0.02, guard: 0 };
    if (guards.length && sim.life > 90) {
      const need = guards[0][0].guard.full / (sim.ants * sim.fx.power);
      const free = sim.items.some(o => o.left > 0 && !o.guard);
      want.guard = need < 0.45 ? Math.min(0.62, need * 1.35 + 0.02) : free ? 0.08 : 0.6;
    }
    if (SPECIES[sim.species].soldierCarry) want.guard = 1 - want.nurse - want.dig;
    want.forage = 1 - want.nurse - want.dig - want.guard;
    Object.assign(sim.want, want);
  }
  if (!hands) return;
  if (sim.fight) for (let k = 0; k < 4; k++) sim.hit();
  else if (guards.length && sim.strength > guards[0][0].guard.full * 1.02) sim.attack(guards[0][1]);
  if (sim.guest && sim.guest.time < 16) while (sim.guest) sim.tapGuest();
  // Lay scent on what the queen craves, otherwise on whatever the stores are short of.
  const open = sim.items.map((o, i) => [o, i]).filter(([o]) => o.left > 0 && !(o.guard && o.guard.hp > 0));
  const need = sim.protein < sim.sugar ? 0 : 1;
  open.sort(([a], [b]) => score(b) - score(a));
  function score(o) {
    return (sim.craving?.kind === o.kind ? 5 : 0) + (1 - Math.abs(o.sugar - need)) - o.far * 0.05 + (o.scent > 0.3 ? 0.4 : 0);
  }
  for (const [o, i] of open.slice(0, sim.fx.marks)) if (o.scent < 0.3) sim.mark(i);
}

function play(player, hours) {
  const sim = new Sim();
  const { care, visit, away, plain } = player;
  const log = [];
  const state = { lastBuy: 0, waits: [] };
  const firsts = {};
  const dt = 0.25;
  let t = 0;
  let days = 0;
  let next = 0;
  let bad = '';
  let stuck = 0; // seconds with nothing left to eat but guarded food
  let wall = 0; // time on the clock, away or not
  let landed = 0;
  let arrived = 0;
  const began = Date.now();
  while (t < hours * 3600 && Date.now() - began < 45000 && sim.worlds < 2) {
    t += dt;
    wall += dt;
    sim.step(dt);
    if (!sim.placeDone && !sim.items.some(o => o.left > 0 && !(o.guard && o.guard.hp > 0))) stuck += dt;
    if (sim.placeDone && !firsts[sim.best]) firsts[sim.best] = `${PLACES[sim.best - 1].short} ${clock(t)}${visit ? ` (day ${(wall / 86400).toFixed(1)})` : ''}, life ${sim.flights + 1}`;
    if (t >= next) {
      next = t + care;
      if (process.env.VERBOSE && sim.placeDone) log.push(`  ${clock(t)} life ${sim.flights + 1} ate ${PLACES[sim.place].short} in ${clock(sim.placeTime)}: ${sim.ants.toExponential(1)} ants, ${sim.dug} chambers, strength ${sim.strength.toExponential(1)}`);
      manage(sim, state, t, player);
      sim.events.length = 0;
      for (const [k, v] of Object.entries({ sugar: sim.sugar, protein: sim.protein, ants: sim.ants, wings: sim.wings, left: sim.left + 1e-3 * sim.total0, room: sim.fx.room, strength: sim.strength, share: sim.share.forage }))
        if (!Number.isFinite(v) || v < 0) bad = `${k} is ${v} at ${clock(t)}`;
      const ended = sim.placeDone && sim.lastPlace;
      if (sim.canFly && (ended || (wall - arrived > player.patience && sim.wingsNow >= sim.total.wings * 0.35))) {
        const gain = sim.wingsNow;
        const at = `${PLACES[sim.place].short} ${Math.round(100 - (100 * sim.left) / sim.total0)}%`;
        const length = clock(wall - landed);
        const was = SPECIES[sim.species].name;
        const kinds = Object.keys(SPECIES).filter(k => sim.unlocked(k));
        const kind = plain ? 'garden' : kinds.sort((a, b) => sim.mastery[a] - sim.mastery[b])[0];
        sim.fly(kind);
        log.push(`  ${clock(t)} life ${sim.flights} (${was}) ended after ${length} at ${at}, +${gain} wings`);
        for (let k = 0; k < 200; k++) {
          const open = Object.keys(TRAITS).filter(k => sim.traits[k] < TRAITS[k].max);
          const key = open.sort((a, b) => sim.traitCost(a) - sim.traitCost(b))[0];
          if (!key || !sim.learn(key)) break;
        }
        state.lastBuy = t;
        arrived = landed = wall;
      }
      if (sim.placeDone && !sim.lastPlace && sim.move()) arrived = wall;
    }
    if (visit && t % visit < dt) {
      const start = Date.now();
      const r = sim.catchUp(away);
      wall += away;
      if (sim.place !== r.from) arrived = wall;
      days++;
      state.lastBuy = t;
      next = 0;
      if (days <= 6 || days % 10 === 0) log.push(`  visit ${days + 1}: away +${r.ants.toExponential(1)} ants, +${r.sugar.toExponential(1)} sugar, ${r.guards} guards, now ${PLACES[sim.place].short} ${Math.round(100 - (100 * sim.left) / sim.total0)}% (${Date.now() - start} ms)`);
      if (sim.placeDone && !firsts[sim.best]) firsts[sim.best] = `${PLACES[sim.best - 1].short} away, day ${(wall / 86400).toFixed(1)}, life ${sim.flights + 1}`;
    }
  }
  const gap = w => w[1] - w[0];
  const first = state.waits.filter(w => w[1] < 900);
  const longest = state.waits.reduce((m, w) => (gap(w) > gap(m) ? w : m), [0, 0]);
  return {
    log,
    bad,
    firsts: Object.values(firsts),
    buys: first.slice(0, 8).map(w => clock(w[1])).join(' '),
    early: Math.max(...first.map(gap)),
    longest: `${clock(gap(longest))} at ${clock(longest[0])}`,
    end: `life ${sim.flights + 1}, ${sim.worlds} worlds eaten, ${sim.goals.length} goals, ${sim.total.wings} wings, up to ${sim.total.ants.toExponential(1)} ants, ${clock(stuck)} with only guarded food left`,
    ms: Date.now() - began,
    hours: (t / 3600).toFixed(1),
  };
}

if (isMainThread) {
  const hours = Number(process.argv[2]) || 60;
  for (const name in PLAYERS) {
    const worker = new Worker(new URL(import.meta.url), { workerData: { name, hours } });
    worker.on('message', r => {
      console.log(`\n${name} (${r.hours} h of play, simulated in ${(r.ms / 1000).toFixed(1)} s)`);
      console.log(`  first purchases at ${r.buys}; longest wait in first 15 min ${r.early.toFixed(0)} s; longest at all ${r.longest}`);
      console.log(`  first eaten: ${r.firsts.join('; ')}`);
      console.log(r.log.join('\n'));
      console.log(`  end: ${r.end}${r.bad ? `  BAD NUMBER: ${r.bad}` : ''}`);
      if (r.bad) process.exitCode = 1;
    });
  }
} else {
  parentPort.postMessage(play(PLAYERS[workerData.name], workerData.hours));
}
