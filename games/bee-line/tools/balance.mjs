// Checks the rules, then lets simulated players fly whole journeys. About 10 seconds.
// Usage, from the repo root: node games/bee-line/tools/balance.mjs [journeys for each kind of player, 8]
import { check, loadRules, spread, worker } from '../../../shared/tools/rules.mjs';

const { Flight, Pilot, PERKS, SEASONS, LAST, MAX_BEES, MAX_ANTS, EDGE, offer, dice } = loadRules(import.meta.url, '../../../shared/basics.js', '../../../shared/random.js', '../sim.js');
const DT = 1 / 60;
const PLAYERS = {
  keen: 0.12,       // the time between two decisions
  usual: 0.4,
  slow: 0.75,
  cloud: 0.4,       // never changes shape
  line: 0.4,
  still: 9e9,       // does nothing
};

function fly(flight, style) {
  const pilot = new Pilot(flight, PLAYERS[style]);
  if (style === 'line') flight.change();
  if (style === 'cloud' || style === 'line') flight.change = () => {};
  while (!flight.over && flight.time < 260) {
    if (style !== 'still') pilot.step(DT);
    flight.step(DT);
    flight.events.length = 0;
    if (!(flight.bees.length <= MAX_BEES && flight.ants.length <= MAX_ANTS && Math.abs(flight.x) <= EDGE + 0.01)) throw new Error('Something broke');
  }
  return flight;
}
function journey({ style, season, seeds, last = LAST }) {
  return seeds.map(seed => {
    const chance = dice(seed * 31 + 7), log = [];
    let state = { season, seed };
    for (;;) {
      const flight = fly(new Flight(state), style);
      log.push({ stage: flight.stage, bees: flight.bees.length, honey: Math.round(flight.honey), time: flight.time, over: flight.over });
      if (flight.over !== 'done' || flight.stage === last) return { won: flight.over === 'done', log, score: flight.score };
      state = flight.next();
      const [perk] = offer(state.perks, chance);
      if (perk) state.perks = { ...state.perks, [perk.id]: (state.perks[perk.id] ?? 0) + 1 };
    }
  });
}

if (worker) worker(journey);
else {
  const a = new Flight({ stage: 5, seed: 3 }), b = new Flight({ stage: 5, seed: 3 });
  check(JSON.stringify(a.plan) === JSON.stringify(b.plan), 'The same seed gives another garden');
  for (let stage = 1; stage < 40; stage++) for (let seed = 0; seed < 20; seed++) {
    const f = new Flight({ stage, seed });
    check(f.plan.every(p => Number.isFinite(p.x) && Math.abs(p.x) < 9 && p.at > 20), `Stage ${stage} is laid out wrong`);
    check(f.plan.every(p => !p.gaps || p.gaps.some(([x]) => Math.abs(x) <= EDGE)), `Stage ${stage} has a hedge without a way through`);
  }
  check(offer(Object.fromEntries(PERKS.map(p => [p.id, p.max])), dice(1)).length === 0, 'Full perks are offered again');

  const many = Number(process.argv[2]) || 8, jobs = [];
  for (const [style, season] of [['keen', 0], ['keen', 1], ['keen', 2], ['usual', 0], ['usual', 1], ['usual', 2], ['slow', 0], ['slow', 1], ['cloud', 0], ['line', 0], ['line', 1], ['line', 2], ['still', 0]]) {
    for (let from = 0; from < many; from += 4) jobs.push({ style, season, seeds: [1, 2, 3, 4].map(i => from + i) });
  }
  const results = await spread(import.meta.url, jobs);
  const groups = new Map();
  jobs.forEach((job, i) => {
    const key = `${job.style.padEnd(6)} ${SEASONS[job.season].name.padEnd(7)}`;
    groups.set(key, [...(groups.get(key) ?? []), ...results[i]]);
  });
  const middle = list => list.sort((x, y) => x - y)[list.length >> 1];
  console.log('player and season  won   minutes  still flying after stage 1..9        middle bees after it                 middle honey');
  const won = {};
  for (const [key, runs] of groups) {
    const share = runs.filter(r => r.won).length / runs.length;
    won[key.replace(/ +/g, ' ').trim()] = share;
    const alive = [], bees = [], honey = [];
    for (let s = 1; s <= LAST; s++) {
      const there = runs.map(r => r.log[s - 1]).filter(l => l?.over === 'done');
      alive.push(String(Math.round(there.length / runs.length * 100)).padStart(3));
      honey.push(String(there.length ? middle(there.map(l => l.honey)) : '-').padStart(3));
      bees.push(String(there.length ? middle(there.map(l => l.bees)) : '-').padStart(3));
    }
    const minutes = middle(runs.map(r => r.log.reduce((sum, l) => sum + l.time, 0))) / 60;
    console.log(`${key}    ${String(Math.round(share * 100)).padStart(3)}%  ${minutes.toFixed(1).padStart(5)}   ${alive.join(' ')}   ${bees.join(' ')}   ${honey.join(' ')}`);
  }
  check(won['still Spring'] === 0, 'Doing nothing wins');
  check(won['usual Spring'] >= 0.5, 'Spring is too hard');
  check(won['keen Autumn'] > 0, 'Autumn cannot be won');
  check(Math.max(won['cloud Spring'], won['line Spring']) < won['usual Spring'], 'One shape is enough');
}
