// Checks the rules, land and saves of Well Preserved, then plays it with simulated players.
// Usage: node games/well-preserved/tools/balance.mjs [seasons per player and garden, 12 if left out]    VERBOSE=1 shows every season
import { check, spread, worker } from '../../../shared/tools/rules.mjs';
import { play, Player, R } from './player.mjs';

const { Sim, GARDENS, ITEMS, dice } = R;
const run = (sim, seconds) => { for (let t = 0; t < seconds; t += 1 / 60) { sim.step(1 / 60); sim.events.length = 0; } };

// ---- belts and machines, on a cleared garden ----
function rules() {
  const bare = () => {
    const s = new Sim({ garden: 1, seed: 1 });
    s.ground.fill('grass');
    s.hidden.fill(false);
    s.bush.fill(null);
    s.roads.forEach(r => r.forEach(c => { c[1] = 0; }));
    s.coins = 1e5;
    s.at.fill(null);
    Object.assign(s.home, { x: 16, y: 8 });
    for (const i of s.square(s.home)) s.at[i] = s.home;
    s.rewire();
    return s;
  };
  const cell = (s, x, y) => x + y * s.w;
  const bush = (s, kind, x, y) => { s.bush[cell(s, x, y)] = kind; return s.place('picker', cell(s, x, y)); };
  const draw = (s, ...points) => {
    let trail = [cell(s, ...points[0])];
    for (const p of points.slice(1)) trail = s.extend(trail, cell(s, ...p));
    return s.lay(trail);
  };
  let s = bare();
  bush(s, 'r', 4, 8);
  check(draw(s, [4, 8], [16, 8]), 'A belt cannot be laid');
  check(s.coins === 1e5 - 14 - 11, `The belt cost ${1e5 - 14 - s.coins}`);
  run(s, 30);
  check(s.tally.sold > 8, 'Fruit does not reach the stall');
  check(s.place('pan', cell(s, 8, 8)), 'A pan cannot be dropped on a belt');
  run(s, 20);
  check(s.known.has('R'), 'The pan makes no jam');
  check(s.undo() && s.belts[cell(s, 8, 8)], 'Undo does not put the belt back under the pan');
  run(s, 10);

  // A branch shares, a bridge does not, and a loop does not stop anything.
  s = bare();
  bush(s, 'r', 4, 8);
  bush(s, 'c', 10, 2);
  draw(s, [4, 8], [16, 8]);
  check(draw(s, [10, 2], [10, 12]), 'A belt cannot cross another');
  check(s.belts[cell(s, 10, 8)].length === 2, 'No bridge where belts cross');
  run(s, 40);
  check(!s.belts[cell(s, 13, 8)][0].items.some(t => t.k === 'c') && s.belts[cell(s, 10, 12)][0].items.every(t => t.k === 'c'), 'Things change belts on a bridge');
  check(draw(s, [6, 8], [6, 11]) && s.belts[cell(s, 6, 8)][0].outs.length === 2, 'A belt cannot branch');
  run(s, 30);
  check(s.belts[cell(s, 6, 11)][0].items.length > 1, 'Nothing takes the branch');
  const sold = s.tally.sold;
  run(s, 20);
  check(s.tally.sold > sold, 'A full branch stops the main line');
  check(s.extend([cell(s, 4, 8), cell(s, 5, 8), cell(s, 6, 8)], cell(s, 5, 8)).length === 2, 'Dragging back does not shorten a belt');

  // Blends, and what a blender has no use for.
  s = bare();
  for (const [k, y] of [['r', 6], ['r', 7], ['l', 9], ['l', 10]]) bush(s, k, 3, y);
  draw(s, [3, 6], [5, 6], [5, 8], [16, 8]);
  draw(s, [3, 7], [5, 7]);
  draw(s, [3, 9], [6, 9], [6, 8]);
  draw(s, [3, 10], [4, 10], [4, 9]);
  s.place('pan', cell(s, 5, 7));
  s.place('pan', cell(s, 6, 9));
  s.place('blender', cell(s, 9, 8));
  run(s, 60);
  check(s.known.has('RL'), 'The blender makes nothing');
  check(s.tally.sold > 5, 'A blender stops the line');

  // Towers beside a belt fill up, and leave the rest alone.
  s = bare();
  bush(s, 'r', 4, 8);
  draw(s, [4, 8], [16, 8]);
  const tower = s.place('slinger', cell(s, 8, 7));
  run(s, 40);
  check(s.loaded(tower) > s.cap(tower) - 3 && s.loaded(tower) <= s.cap(tower), `A tower holds ${s.loaded(tower)}`);
  check(s.tally.sold > 5, 'A tower takes everything');
  tower.only = 'R';
  tower.load = [];
  run(s, 20);
  check(!tower.load.length, 'A tower takes what it should not');
  for (const k of Object.keys(ITEMS)) check(ITEMS[k].of.length === (ITEMS[k].step === 2 ? 2 : 1), `Bad item ${k}`);
}

// ---- the land ----
function lands() {
  for (const [garden, g] of GARDENS.entries()) {
    for (let seed = 1; seed <= 60; seed++) {
      const s = new Sim({ garden, seed }), same = new Sim({ garden, seed });
      check(JSON.stringify([s.ground, s.bush, s.roads, s.tins]) === JSON.stringify([same.ground, same.bush, same.roads, same.tins]), `${g.id} ${seed} is not the same twice`);
      for (const road of s.roads) {
        for (let n = 1; n < road.length; n++) check(Math.abs(road[n][0] - road[n - 1][0]) + Math.abs(road[n][1] - road[n - 1][1]) === 1, `${g.id} ${seed}: a gap in the path`);
        check(road.length > 18, `${g.id} ${seed}: a short path`);
      }
      // The first patch must be in sight and within reach of the starting coins.
      const near = s.bush.filter((b, i) => b === g.fruit[0][0] && !s.hidden[i]).length;
      check(near >= 4, `${g.id} ${seed}: only ${near} bushes in sight`);
      for (const n of s.hives) check(s.hidden[n.x + n.y * s.w], `${g.id} ${seed}: the nest is in plain sight`);
      check(JSON.stringify(s.wave(7)) === JSON.stringify(same.wave(7)), 'A night is not the same twice');
    }
  }
}

// ---- saves ----
function saves() {
  for (const garden of [0, 1, 3]) {
    const s = new Sim({ garden, seed: 5 }), p = new Player(s, 'keen');
    let next = 60;
    for (let t = 0; t < 500 && !s.over; t += 1 / 30) {
      p.step(1 / 30);
      s.step(1 / 30);
      s.events.length = 0;
      if (t < next) continue;
      next += 47;
      const text = JSON.stringify(s.save()), copy = Sim.load(JSON.parse(text));
      check(copy, `A save of ${GARDENS[garden].id} does not load`);
      check(JSON.stringify(copy.save()) === text, `A save of ${GARDENS[garden].id} changes when loaded`);
      run(copy, 5);
    }
    // Damaged ones must give null or a playable season, never an error.
    const good = JSON.stringify(s.save()), chance = dice(9);
    for (let n = 0; n < 400; n++) {
      const data = JSON.parse(good), keys = Object.keys(data), k = chance.pick(keys);
      let at = data, key = k;
      for (let deep = chance.upTo(4); deep && at[key] && typeof at[key] === 'object' && Object.keys(at[key]).length; deep--) { at = at[key]; key = chance.pick(Object.keys(at)); }
      at[key] = chance.pick([null, -1, 1e12, 'x', [], {}, 0.5, undefined]);
      const copy = Sim.load(JSON.parse(JSON.stringify(data)));
      if (copy && !copy.over) {
        run(copy, 0.5);
        check(Number.isFinite(copy.coins) && copy.pests.every(q => Number.isFinite(q.x)), `Bad numbers after damaging ${k}`);
      }
    }
  }
}

const jobs = {
  rules: () => rules(),
  lands: () => lands(),
  saves: () => saves(),
  play: ({ seeds, ...job }) => seeds.map(seed => play({ ...job, seed })),
};
if (worker) worker(job => jobs[job.what](job) ?? null);
else {
  const n = Number(process.argv[2]) || 12, list = [];
  const seeds = Array.from({ length: n }, (_, i) => i + 1);
  for (const player of ['dabbler', 'casual', 'keen', 'rawOnly', 'noBlends', 'sitter']) for (const garden of GARDENS.keys()) list.push({ what: 'play', player, garden, spice: 0, seeds });
  for (const garden of GARDENS.keys()) list.push({ what: 'play', player: 'keen', garden, spice: 2, seeds });
  list.push({ what: 'play', player: 'sleeper', garden: 0, spice: 0, seeds: seeds.slice(0, 3) });
  const [, , , ...played] = await spread(import.meta.url, [{ what: 'rules' }, { what: 'lands' }, { what: 'saves' }, ...list]);
  const middle = a => a.sort((x, y) => x - y)[a.length >> 1];
  const share = {};
  console.log(`Seasons won of ${n}, with the usual night of winning\n`);
  console.log(`${''.padEnd(16)}${GARDENS.map(g => g.id.padEnd(12)).join('')}`);
  const rows = new Map();
  played.forEach((results, i) => {
    const { player, garden, spice } = list[i], won = results.filter(r => r.over === 'won'), row = `${player}${spice ? ` ${R.SPICE[spice].name.toLowerCase()}` : ''}`;
    share[`${row} ${garden}`] = won.length / results.length;
    if (!rows.has(row)) rows.set(row, []);
    rows.get(row).push(`${won.length}${won.length ? ` (n${middle(won.map(r => r.night))})` : ''}`.padEnd(12));
    if (process.env.VERBOSE) for (const r of results) console.log(player, GARDENS[garden].id, r.seed, r.over, 'night', r.night, 'shelf', r.shelf, `${r.minutes.toFixed(1)} min`);
  });
  for (const [row, cells] of rows) console.log(`${row.padEnd(16)}${cells.join('')}`);
  const all = played.flat(), won = all.filter(r => r.over === 'won');
  console.log(`\nMinutes of game time in a won season: ${Math.min(...won.map(r => r.minutes)).toFixed(0)} to ${Math.max(...won.map(r => r.minutes)).toFixed(0)}, usually ${middle(won.map(r => r.minutes)).toFixed(0)}`);
  console.log(`Most at once: ${Math.max(...won.map(r => r.most.pests))} pests, ${Math.max(...won.map(r => r.most.items))} things on belts`);
  const mean = (row, gardens = [0, 1, 2, 3, 4]) => gardens.reduce((a, g) => a + share[`${row} ${g}`], 0) / gardens.length;
  check(share['sleeper 0'] === 0, 'Doing nothing wins');
  check(share['casual 0'] >= 0.75 && share['dabbler 0'] >= 0.6, 'The first garden is too hard');
  check(mean('keen') > 0.5, 'Too hard for a keen player');
  check(mean('keen', [3, 4]) < 0.95, 'The last gardens are too easy');
  check(mean('rawOnly', [2, 3, 4]) < mean('keen', [2, 3, 4]) - 0.15, 'Pans make no difference');
  check(mean('sitter') < mean('keen') - 0.15, 'Going for the nest makes no difference');
  check(mean('keen hot') < mean('keen'), 'Spice makes no difference');
  console.log('\nAll checks passed.');
}
