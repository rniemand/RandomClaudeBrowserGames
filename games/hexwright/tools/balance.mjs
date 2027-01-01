// Hexwright: checks the rules, that every turn can be saved, and how far players of different skill get.
// Usage, from the repo root: node games/hexwright/tools/balance.mjs [runs per player]     VERBOSE=1 shows more
import { readFileSync } from 'node:fs';
import { check, loadRules, spread, worker } from '../../../shared/tools/rules.mjs';

const rules = loadRules(import.meta.url, '../../../shared/basics.js', '../../../shared/random.js', '../sim.js', '../solver.js');
const { HEXES, NEXT, FAR, LINE, GRASS, WELL, HEDGE, WITCH, FOE, HOUSE, WITCHES, SPELLS, FORMS, FOES, NIGHTS, MOONS, WISHES, TURNS } = rules;
const { makeUnit, copyBoard, newTally, unitOf, standing, targets, cast, strikes, forecast, newRun, endTurn, takeOffer, describeOffer, loadRun, loadSave, newSave, settleRun, candlesLeft, deeds, perform, judge, solve, plan, finish, hexAt, dice, hash } = rules;

// How each player finds something to do. A person sees some of what is possible and takes what looks best.
const SKILLS = {
  careless: { look: 6 }, casual: { look: 25 }, steady: { look: 120 }, keen: { look: Infinity },
  solver: { solve: true },
};
function playTurn(run, skill, chance) {
  if (skill.solve) {
    const way = finish(solve(run.board, { best: true, width: 4 }));
    for (const d of way.deeds) perform(run.board, d);
    return;
  }
  // One witch after the other, never thinking about how two spells combine.
  for (let i = 0; i < 3; i++) {
    let best = null, score = judge(run.board).score;
    const all = standing(run.board).filter(u => !u.done).flatMap(u => deeds(run.board, u));
    if (!all.length) return;
    const seen = skill.look >= all.length ? all : Array.from({ length: skill.look }, () => chance.pick(all));
    for (const d of seen) {
      const b = copyBoard(run.board);
      perform(b, d);
      const s = judge(b).score;
      if (s > score) { best = d; score = s; }
    }
    if (!best) return;
    perform(run.board, best);
  }
}

function playRun({ seed, trio, moon, skill }) {
  const run = newRun({ seed, trio, moon }), chance = dice(hash(`player ${seed} ${skill}`));
  const out = { turns: 0, unsaved: 0, ease: [0, 0, 0, 0], nerve: 0, nights: [], granted: 0, slow: 0, foes: 0, wishes: [], took: [] };
  for (let guard = 0; guard < 100; guard++) {
    const t0 = performance.now();
    finish(plan(run));
    out.slow = Math.max(out.slow, performance.now() - t0);
    const { board } = run;
    out.turns++;
    out.foes += board.units.filter(u => u.side === FOE).length;
    if (board.units.some(u => u.side === FOE && !u.aim && FOES[u.type].hit !== 'none')) out.nerve++;
    if (guard % 5 === 0) {
      const again = loadRun(JSON.parse(JSON.stringify(run)));
      check(again && JSON.stringify(again) === JSON.stringify(run), `A run does not load again (seed ${seed}, night ${run.night})`);
    }
    const way = finish(solve(board));
    if (!way.saved) out.unsaved++;
    out.ease[way.deeds.length]++;
    playTurn(run, SKILLS[skill], chance);
    const spots = run.board.units.filter(u => u.hp > 0).map(u => u.at);
    check(new Set(spots).size === spots.length && spots.every(s => s >= 0 && run.board.ground[s] !== HEDGE), `Two units on one hex (seed ${seed})`);
    const { night, wish } = run, before = run.candles, { granted } = run;
    endTurn(run);
    if (run.phase === 'fight') continue;
    out.nights[night - 1] = before - run.candles;
    out.wishes.push([wish, run.granted > granted]);
    if (run.phase === 'lost') break;
    if (run.phase === 'won') { out.won = true; break; }
    while (run.phase === 'pick') {
      check(run.offers.every(c => { const d = describeOffer(run, c); return d.title && d.text && !/undefined|NaN/.test(d.title + d.text); }), 'An offer has no words');
      check(loadRun(run), 'A morning does not load again');
      const i = chance.upTo(run.offers.length), c = run.offers[i];
      out.took.push(c.kind === 'learn' ? c.spell : c.kind);
      takeOffer(run, i);
    }
  }
  check(run.phase === 'won' || run.phase === 'lost', `A run never ends (seed ${seed})`);
  out.reached = run.night;
  out.granted = run.granted;
  return out;
}

if (worker) worker(jobs => jobs.map(playRun));
else {
  rulesTests();
  const all = Number(process.argv[2]) || 40, t0 = performance.now();
  const first = ['sorrel', 'bryony', 'damson'];
  const groups = [
    ...['careless', 'casual', 'steady', 'keen', 'solver'].map(skill => ({ skill, trio: first, moon: 0 })),
    ...[1, 3, 4, 5].map(moon => ({ skill: 'keen', trio: first, moon })),
    { skill: 'solver', trio: first, moon: 5 },
    ...[['nettle', 'bryony', 'damson'], ['sorrel', 'tansy', 'damson'], ['sorrel', 'bryony', 'yarrow'], ['nettle', 'tansy', 'yarrow']].map(trio => ({ skill: 'keen', trio, moon: 0 })),
  ];
  const jobs = [], CHUNK = 6;
  // Perfect play is slow to work out and hardly varies, so it gets fewer runs.
  groups.forEach((g, i) => { const n = g.skill === 'solver' ? Math.ceil(all / 2) : all; for (let s = 0; s < n; s += CHUNK) jobs.push({ i, list: Array.from({ length: Math.min(CHUNK, n - s) }, (_, k) => ({ ...g, seed: s + k + 1 })) }); });
  const results = await spread(import.meta.url, jobs.map(j => j.list));
  const byGroup = groups.map((_, i) => jobs.flatMap((j, k) => (j.i === i ? results[k] : [])));
  const sum = (list, f) => list.reduce((a, r) => a + f(r), 0), pct = x => `${Math.round(x * 100)}%`;
  console.log('player    moon trio                     won  reached  candles lost by night          turns needing 0/1/2/3 witches  lost nerve');
  groups.forEach((g, i) => {
    const list = byGroup[i], turns = sum(list, r => r.turns);
    const lost = NIGHTS.map((_, k) => { const seen = list.filter(r => r.nights[k] !== undefined); return seen.length ? (sum(seen, r => r.nights[k]) / seen.length).toFixed(1) : '-'; });
    g.won = sum(list, r => (r.won ? 1 : 0)) / list.length;
    console.log(g.skill.padEnd(10), String(g.moon).padEnd(3), g.trio.join(' ').padEnd(24), pct(g.won).padStart(4), (sum(list, r => r.reached) / list.length).toFixed(1).padStart(6), '  ', lost.map(x => x.padStart(4)).join(''), '  ', [0, 1, 2, 3].map(k => pct(sum(list, r => r.ease[k]) / turns).padStart(5)).join(''), '      ', pct(sum(list, r => r.nerve) / turns).padStart(4), ' foes', (sum(list, r => r.foes) / turns).toFixed(1));
  });
  const every = byGroup.flat();
  if (process.env.VERBOSE) {
    for (const id of Object.keys(WISHES)) { const list = byGroup[3].flatMap(r => r.wishes).filter(w => w[0] === id); console.log('wish', id.padEnd(8), pct(list.filter(w => w[1]).length / list.length), 'granted for a keen player'); }
    for (const id of [...Object.keys(SPELLS), 'broom', 'shawl', 'sharpen', 'candles']) { const list = every.filter(r => r.took.includes(id)); console.log('took', id.padEnd(8), String(list.length).padStart(4), 'runs, won', pct(sum(list, r => (r.won ? 1 : 0)) / list.length)); }
  }
  console.log(`Slowest plan ${Math.max(...every.map(r => r.slow)).toFixed(0)} ms. Checked ${sum(every, r => r.turns)} turns in ${((performance.now() - t0) / 1000).toFixed(0)} s.`);
  const won = (skill, moon = 0) => groups.find(g => g.skill === skill && g.moon === moon && g.trio === first).won;
  check(!every.some(r => r.unsaved), `${sum(every, r => r.unsaved)} turns cannot be saved`);
  if (all >= 40) {
    check(won('careless') < 0.2, 'A careless player wins too often');
    check(won('casual') > 0.05 && won('casual') < 0.6, 'A casual player should win now and then');
    check(won('keen') > won('casual'), 'Looking harder does not help');
    check(won('solver') > 0.95, 'Perfect play should nearly always win');
    check(won('keen', 5) < won('keen'), 'The last moon is no harder than the first');
  }
  console.log('All checks passed.');
}

// ---------------------------------------------------------------- the rules one by one

function rulesTests() {
  // The page's scripts share globals, and a function declared twice silently replaces the first.
  const seen = new Map();
  for (const file of [...['random', 'save', 'sound', 'page', 'scene'].map(f => `../../../shared/${f}.js`), ...['sim', 'solver', 'models', 'world', 'sound', 'main'].map(f => `../${f}.js`)]) {
    const code = readFileSync(new URL(file, import.meta.url), 'utf8');
    for (const [, name] of code.matchAll(/^(?:const|let|class|function\*?) (\w+)/gm)) { check(!seen.has(name), `${name} is declared in both ${seen.get(name)} and ${file}`); seen.set(name, file); }
  }
  check(HEXES.length === 37 && NEXT.every((row, a) => row.every((b, d) => b < 0 || (NEXT[b][(d + 3) % 6] === a && FAR[a][b] === 1 && LINE[a][b] === d))), 'The hexes do not fit together');
  const board = (...units) => ({ turn: 1, last: TURNS, next: 50, ground: HEXES.map(() => GRASS), mounds: [], tally: newTally(), units });
  const foe = (id, type, q, r, aim = null) => makeUnit(id, FOE, type, hexAt(q, r), FOES[type].hp, { aim, move: FOES[type].move });
  const house = (id, q, r) => makeUnit(id, HOUSE, 'house', hexAt(q, r), 1);
  const witch = (id, q, r, spell, up = false) => makeUnit(id, WITCH, 'sorrel', hexAt(q, r), 3, { move: 3, spells: [{ id: spell, up }], used: [0] });
  const use = (b, q, r) => { const u = b.units[0]; check(targets(b, u, 0).includes(hexAt(q, r)), `${u.spells[0].id} cannot be aimed at ${q},${r}`); cast(b, u, 0, hexAt(q, r)); };
  const at = (b, id) => { const u = unitOf(b, id); return u ? HEXES[u.at].join() : 'gone'; };

  let b = board(witch(1, 0, 3, 'gust'), foe(2, 'bogle', 0, 1));
  use(b, 0, 1);
  check(at(b, 2) === '0,-1', 'Gust should shove two hexes');
  b = board(witch(1, 0, 3, 'gust'), foe(2, 'bogle', 0, 1));
  b.ground[hexAt(0, 0)] = WELL;
  use(b, 0, 1);
  check(at(b, 2) === 'gone' && b.tally.sunk === 1 && b.tally.felled === 1, 'A well should swallow what is shoved in');
  b = board(witch(1, 0, 3, 'gust'), foe(2, 'bogle', 0, 1), house(3, 0, 0));
  use(b, 0, 1);
  check(at(b, 3) === 'gone' && b.tally.lost === 1 && unitOf(b, 2).hp === 1, 'Shoving something into a house should hurt both');
  b = board(witch(1, 0, 3, 'gust'), foe(2, 'bogle', 0, 1));
  b.ground[hexAt(0, 0)] = HEDGE;
  use(b, 0, 1);
  check(at(b, 2) === 'gone', 'A hedge does two harm');
  b = board(witch(1, 0, 2, 'clout'), foe(2, 'tusker', 0, 1, { dir: 0 }), house(3, 0, -2));
  use(b, 0, 1);
  check(at(b, 2) === '0,0' && unitOf(b, 2).hp === 1, 'Clout should harm and shove');
  strikes(b);
  check(at(b, 2) === '0,-1' && b.tally.lost === 1, 'A tusker should charge up to what it hits');
  b = board(witch(1, 0, 3, 'thunder'), foe(2, 'bogle', 0, 0), foe(3, 'newt', 1, 0));
  use(b, 0, 0);
  check(unitOf(b, 2).hp === 1 && at(b, 3) === '2,0', 'Thunderpot should shove outwards');
  b = board(witch(1, 0, 3, 'hither'), foe(2, 'bogle', 0, -2));
  use(b, 0, -2);
  check(at(b, 2) === '0,2', 'Come Hither should drag all the way');
  b = board(witch(1, 0, 0, 'swap'), foe(2, 'bogle', 1, 1));
  b.ground[hexAt(0, 0)] = WELL;
  use(b, 1, 1);
  check(at(b, 1) === '1,1' && at(b, 2) === 'gone', 'Changing places over a well should drop the other');
  b = board(witch(1, 0, 2, 'frost'), foe(2, 'bogle', 0, 0, { dir: 0 }), house(3, 0, -1));
  use(b, 0, 0);
  strikes(b);
  check(b.tally.lost === 0 && !unitOf(b, 2).ice, 'Frost should stop one blow');
  b = board(witch(1, 0, 3, 'sparks'), foe(2, 'bogle', 0, 1), house(3, 0, 0), foe(4, 'bogle', 0, -2));
  use(b, 0, 2);
  check(unitOf(b, 2).hp === 1 && unitOf(b, 4).hp === 1 && at(b, 3) !== 'gone', 'Sparks should pass through everything and spare houses');
  b = board(witch(1, 0, 0, 'toss'), foe(2, 'tusker', 0, 1));
  use(b, 0, 1);
  check(at(b, 2) === '0,-1' && unitOf(b, 2).hp === 2, 'Over the Shoulder should land it on the other side');
  b = board(witch(1, 0, 3, 'face'), foe(2, 'bogle', 0, 1, { dir: 0 }), foe(3, 'puff', 1, 1, { q: -1, r: -3 }), house(4, 0, 0));
  use(b, 0, 1);
  check(unitOf(b, 2).aim.dir === 3, 'About Face should turn an aim round');
  b = board(witch(1, 0, 3, 'ward'), house(2, 0, 1), foe(3, 'bogle', 0, 0, { dir: 3 }));
  use(b, 0, 1);
  strikes(b);
  check(b.tally.lost === 0 && !unitOf(b, 2).ward, 'A ward should stop one harm');
  b = board(witch(1, 0, 3, 'toad'), foe(2, 'tusker', 0, 1, { dir: 0 }));
  use(b, 0, 1);
  check(unitOf(b, 2).type === 'toad' && !unitOf(b, 2).aim && unitOf(b, 2).hp === 1, 'Toad');
  b.units[0].done = false;
  check(!targets(b, b.units[0], 0).length, 'Toad should work once a night');
  b = board(witch(1, 0, 3, 'shoo'), foe(2, 'oak', 0, 2, { dir: 0 }), foe(3, 'newt', 0, 0), house(4, 2, 0));
  check(!targets(b, b.units[0], 0).length, 'The Hollow Oak cannot be shoved');
  strikes(b);
  check(unitOf(b, 3).hp === 1 && b.tally.feud === 1, 'The Oak should hit the first thing in its line');
  b = board(foe(1, 'stag', -3, 0, { dir: 2 }), house(2, -1, 0), house(3, 1, 0));
  strikes(b);
  check(b.tally.lost === 2 && at(b, 1) === '3,0', 'The Stag should gallop through everything');
  check(copyBoard(b).units.length === b.units.length && Object.keys(copyBoard(b)).length === Object.keys(b).length && Object.keys(copyBoard(b).units[0]).join() === Object.keys(b.units[0]).join(), 'A copied board is not the same');

  for (const id of Object.keys(SPELLS)) for (const f of FORMS[id]) check(f.text.length <= 100 && !/undefined|NaN/.test(f.text), `${id}: "${f.text}" is ${f.text.length} letters`);
  // The same seed gives the same night.
  const twice = [0, 1].map(() => { const run = newRun({ seed: 7, trio: Object.keys(WITCHES).slice(0, 3) }); finish(plan(run)); return JSON.stringify(run); });
  check(twice[0] === twice[1], 'The same seed gives two different nights');

  // Saves
  for (const bad of [null, {}, { reached: 'x', best: 5, moon: 9, trio: ['sorrel', 'sorrel', 'x'], run: 4 }, { trio: ['constructor', 'toString', 'sorrel'], run: { coven: 3 } }]) check(loadSave(bad).save.trio.length === 3 && loadSave(bad).save.run === null, 'A bad save is not handled');
  const run = JSON.parse(twice[0]);
  check(loadRun(run), 'A fresh run does not load');
  for (const spoil of [r => { r.board.units[0].at = 99; }, r => { r.board.units[0].at = r.board.units[1].at; }, r => { r.coven[0].spells[0].id = 'x'; }, r => { r.candles = 0; }, r => { r.night = 9; }, r => { r.board.units.at(-1).aim = { dir: 7 }; }, r => { delete r.board.tally.hurt; }]) {
    const r = JSON.parse(twice[0]);
    spoil(r);
    check(!loadRun(r), `An impossible run is accepted: ${spoil}`);
  }
  const save = newSave();
  run.phase = 'won';
  check(settleRun(save, run).moon === 1 && save.reached === 8 && save.best[0] === 7, 'Winning should open the next moon');
}
