// Proves that every pattern can be passed, then lets simulated players run. Usage: node games/knight-mail/tools/balance.mjs [runs]
import { check, loadRules, spread, worker } from '../../../shared/tools/rules.mjs';

const { Run, Pilot, PATTERNS, KIT, SHOP, THINGS, ROADS, OPENING, STROKES, DUEL, MIN_GAP, pocketsWith } = loadRules(import.meta.url, '../../../shared/random.js', '../sim.js');
const DT = 1 / 60;
const PLAYERS = {
  masher: { mash: true },
  beginner: { wobble: 0.2, slip: 0.07, bold: 0.3, eager: false },
  casual: { wobble: 0.13, slip: 0.035, bold: 0.5 },
  good: { wobble: 0.08, slip: 0.012, bold: 0.7 },
  expert: { wobble: 0.045, slip: 0.004, bold: 1 },
};
const median = list => [...list].sort((a, b) => a - b)[list.length >> 1];

// Looks for a way through without being hurt, pressing at most once every 0.1 s, and only in time with that beat.
// That is coarser than a person's fingers, so finding a way means there is a comfortable one.
function wayThrough(course, start, kit = []) {
  const first = new Run({ course, start, worn: kit });
  const end = Math.max(...first.things.map(t => t.x + t.w / 2)) + 1;
  const stack = [[first, 0]], seen = new Set();
  while (stack.length) {
    const [run, depth] = stack.pop();
    if (run.x > end && run.ground) return true;
    for (const move of ['strike', 'slide', 'jump', null]) {
      const next = run.copy();
      if (move) { next.press(move); if (next.want) continue; }
      for (let i = 0; i < 6 && !next.hurts; i++) next.step(DT);
      if (next.hurts) continue;
      const key = [depth, next.y.toFixed(2), next.vy.toFixed(1), next.sliding.toFixed(2), next.rest.toFixed(2), next.plunging, next.things.map(t => (t.gone ? 1 : t.back ? 2 : 0)).join('')].join();
      if (seen.has(key)) continue;
      seen.add(key);
      stack.push([next, depth + 1]);
    }
  }
  return false;
}

function play(player, seed, worn = [], owned = [], limit = 900) {
  const run = new Run({ seed, worn, owned }), pilot = new Pilot(run, { ...PLAYERS[player], seed: seed + 77 });
  const by = {};
  let mash = 0;
  while (!run.over && run.time < limit) {
    if (PLAYERS[player].mash) { if ((mash += DT) > 0.25) { mash = 0; run.press(pilot.chance.pick(['jump', 'slide', 'strike'])); } }
    else pilot.play();
    run.step(DT);
    for (const e of run.events) if (e.type === 'hurt') by[e.by] = (by[e.by] ?? 0) + 1;
    run.events.length = 0;
    if (!Number.isFinite(run.x + run.y + run.stamps)) throw new Error('Not a number');
  }
  return { distance: run.distance, time: run.time, stamps: run.stamps, first: run.firsts, duels: run.duels, by };
}

const jobs = {
  // Every pattern after `id`, at three speeds.
  ways: ({ id }) => {
    const bad = [];
    for (const start of [0, 600, 6000]) for (const { id: next } of PATTERNS) if (!wayThrough([id, next], start)) bad.push(`${id} + ${next} at ${start} m`);
    return bad;
  },
  runs: ({ player, seeds, worn, owned }) => seeds.map(s => play(player, s, worn, owned)),
  // Buys the cheapest thing it can afford after each run, and wears the newest.
  career: ({ player, seed }) => {
    const owned = [], when = [];
    let stamps = 0, runs = 0, time = 0;
    while (owned.length < SHOP.length && runs < 200) {
      const worn = owned.filter(id => KIT.some(k => k.id === id) && id !== 'cash').slice(-pocketsWith(owned));
      const r = play(player, seed * 1000 + runs, worn, owned);
      runs++; time += r.time + 8; stamps += r.stamps;
      for (const item of [...SHOP].sort((a, b) => a.cost - b.cost)) if (!owned.includes(item.id) && item.cost <= stamps) { stamps -= item.cost; owned.push(item.id); when.push(runs); }
    }
    return { runs, minutes: time / 60, when };
  },
};

if (worker) worker(job => jobs[job.what](job));
else {
  const n = Number(process.argv[2]) || 40, began = Date.now();
  check(new Set(PATTERNS.map(p => p.id)).size === PATTERNS.length, 'Two patterns share a name');
  for (const p of PATTERNS) for (const [, kind] of p.parts) check(THINGS[kind], `${p.id}: no such thing as ${kind}`);
  for (const r of ROADS) if (r.id !== 'row') check(PATTERNS.some(p => p.roads.split(' ').includes(r.id)), `${r.id} has no patterns`);
  for (const id of OPENING) check(PATTERNS.some(p => p.id === id && p.from === 0), `The opening names ${id}`);
  check(new Set(SHOP.map(s => s.id)).size === SHOP.length, 'Two things in the shop share an id');
  check(Object.values(STROKES).length === 3 && DUEL.wind(99) > 0.5, 'Strokes come too fast');

  // Two presses within one step, as a quick swipe up and down gives.
  const quick = new Run({ course: ['letter'] });
  quick.press('jump'); quick.press('slide'); quick.step(DT); quick.step(DT);
  check(!quick.plunging && quick.ground, 'A jump and dive in one step never lands');
  // Every kind of kit does what it says.
  const kitted = (id, course) => { const run = new Run({ course, worn: [id] }); return run; };
  const until = (run, test) => { for (let i = 0; i < 600 && !test(run); i++) run.step(DT); return run; };
  const front = run => { const t = run.things.find(o => !o.gone && o.kind !== 'stamp'); return t.x - t.w / 2 - run.x; };
  let run = kitted('heels', ['brazier']);
  run.press('jump'); until(run, r => r.vy < 0); run.press('jump');
  check(run.vy > 0, 'Spring heels do not jump twice');
  run = until(kitted('greaves', ['footpad']), r => front(r) < 0.8);
  run.press('slide'); until(run, r => r.beaten || r.hurts);
  check(run.beaten === 1, 'Greaves do not bowl over a footpad');
  run = until(kitted('sender', ['footpad', 'ogre']), r => front(r) < 0.8);
  run.press('strike'); until(run, r => r.beaten === 2 || r.hurts);
  check(run.beaten === 2, 'Return to sender does not bowl over an ogre');
  run = until(kitted('buckler', ['brazier']), r => r.hurts || !r.guard);
  check(run.hearts === run.maxHearts && !run.guard, 'The buckler does not take a blow');
  run = kitted('feather', ['brazier']);
  run.press('jump'); until(run, r => r.vy < 0); run.press('strike'); run.step(DT);
  check(run.vy === 0 && run.floating > 0, 'The feather does not hold');
  run = until(kitted('boots', ['brazier']), r => front(r) < 3.5);
  run.press('jump'); until(run, r => r.y > 1); run.press('slide'); until(run, r => r.ground);
  check(run.things.find(t => t.kind === 'brazier').gone, 'Lead boots do not put out a fire');
  run = until(kitted('glass', ['footpad']), r => front(r) < 0.8);
  run.press('strike');  run.step(DT);
  check(run.firsts === 1 && run.slow > 0, 'The hourglass does not slow time');
  check(kitted('cash', ['footpad']).hearts === 1, 'Cash on delivery leaves more than one heart');

  // The same seed gives the same run.
  check(JSON.stringify(play('casual', 5)) === JSON.stringify(play('casual', 5)), 'The same seed gave two different runs');

  const seeds = Array.from({ length: n }, (_, i) => i + 1);
  const list = [
    ...PATTERNS.map(p => ({ what: 'ways', id: p.id })),
    ...Object.keys(PLAYERS).map(player => ({ what: 'runs', player, seeds })),
    ...KIT.map(k => ({ what: 'runs', player: 'casual', seeds, worn: [k.id], owned: [k.id], kit: k.id })),
    { what: 'runs', player: 'casual', seeds, worn: ['heels', 'buckler', 'greaves'], owned: ['pocket', 'heart'], kit: 'full' },
    ...[1, 2, 3, 4].map(seed => ({ what: 'career', player: 'casual', seed })),
    { what: 'runs', player: 'perfect', seeds: [] },
  ];
  const results = await spread(import.meta.url, list);
  const of = what => list.map((job, i) => ({ job, result: results[i] })).filter(r => r.job.what === what);

  const bad = of('ways').flatMap(r => r.result);
  check(!bad.length, `No way through:\n${bad.join('\n')}`);
  console.log(`All ${PATTERNS.length ** 2} pairs of patterns can be passed unhurt at three speeds, ${MIN_GAP} s apart.\n`);

  const row = (name, rs) => {
    const by = {};
    for (const r of rs) for (const [k, v] of Object.entries(r.by)) by[k] = (by[k] ?? 0) + v;
    console.log(name.padEnd(10), String(median(rs.map(r => r.distance))).padStart(6), 'm', String(Math.round(median(rs.map(r => r.time)))).padStart(5), 's', String(median(rs.map(r => r.stamps))).padStart(6), 'stamps', String(median(rs.map(r => r.first))).padStart(4), 'first', String(median(rs.map(r => r.duels))).padStart(3), 'duels  ',
      Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k, v]) => `${k} ${v}`).join(', '));
    return median(rs.map(r => r.distance));
  };
  const far = {};
  console.log('Median run');
  for (const { job, result } of of('runs')) if (result.length) far[job.kit ?? job.player] = row(job.kit ?? job.player, result);
  console.log('\nBuying everything as a casual player');
  for (const { result: r } of of('career')) console.log(`${r.runs} runs, ${Math.round(r.minutes)} minutes. Bought after run ${r.when.join(', ')}`);
  check(far.masher < far.beginner && far.beginner < far.casual && far.casual < far.good && far.good < far.expert, 'Better players do not get further');
  console.log(`\nDone in ${((Date.now() - began) / 1000).toFixed(1)} s`);
}
