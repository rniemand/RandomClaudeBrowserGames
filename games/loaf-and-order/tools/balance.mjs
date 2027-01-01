// Checks the rules of Loaf and Order, saves and damaged saves, then lets simulated players play the whole game.
// Usage, from the root: node games/loaf-and-order/tools/balance.mjs [x]      x prints every stage of every player
import { check, loadRules, spread, worker } from '../../../shared/tools/rules.mjs';

const R = loadRules(import.meta.url, '../../../shared/basics.js', '../../../shared/random.js', '../data.js', '../sim.js', 'pilot.js');
const { TINS, BUNS, BUN, TOOLS, MASTERS, RECIPES, FINDS, MEDALS, MOODS, SPECIALS, MIX, Bakery, Shift, trayOf, LAST_STAGE, ROOM, PLAYERS } = R;

const play = job => {
  if (job.tin !== undefined) return emptyTin(job.tin);
  const r = R.playGame(job.id, job.seed, 3, job.mood, 15000);
  return { ...r, log: undefined };
};
// Nobody guards the tin: every bun must find its way out, by itself and pushed about by all tools at once.
function emptyTin(tin) {
  const slowest = [];
  for (const armed of [false, true]) for (const at of [0, 4]) {
    const b = new Bakery(), s = new Shift(b, tin * 5 + at, { seed: 7 });
    s.tools = [];
    s.order = s.maxOrder = 1e9;
    s.total = 400;
    s.facts.hp = 1e7;
    if (armed) { for (const id in TOOLS) s.sums.tools[id].n = 3; s.setUp(); }
    s.start();
    // Some start in places where they should never be: the corners beside the boards and the walls.
    if (armed) for (const b of s.tray.boards) for (const k of [-2, -1.5, 1.5, 2]) for (const a of [0.5, 2, 4, 4.6]) s.spawn(BUN.dough, b.x - b.nx * a + b.nz * k, b.z - b.nz * a - b.nx * k);
    while (s.phase === 'bake' && s.time < 400) { s.step(1 / 15); s.events.length = 0; }
    check(s.phase === 'won', `${TINS[tin].name}: ${s.alive} buns never got out${armed ? ' past the tools' : ''}`);
    slowest.push(Math.round(s.time));
  }
  return slowest;
}

if (worker) worker(play);
else {
  const began = Date.now();
  // ---- tins ----
  TINS.forEach((t, i) => {
    const y = trayOf(i);
    check(y.boards.length === t.boards.length && y.spots.length > 120, `${t.name} has too little rim`);
    for (const [x, z] of t.bubbles) check(y.isOpen(x, z) && y.left[y.cell(x, z)] > 5, `A bubble in the ${t.name} is in a bad place`);
    for (const l of y.loops) for (const p of l) check(t.shape(p.x + p.nx * 0.3, p.z + p.nz * 0.3) > 0 && Math.abs(p.x) <= t.w && Math.abs(p.z) <= t.h, `The rim of the ${t.name} is wrong near ${p.x}, ${p.z}`);
    for (let c = 0; c < y.open.length; c++) check(!y.open[c] || y.left[c] < 100, `${t.name} has floor without a way out`);
  });
  check(trayOf(2).loops.length === 2 && trayOf(4).loops.length === 2, 'A tin lost its island');

  // ---- recipes ----
  const places = new Set();
  for (const [id, r] of Object.entries(RECIPES)) {
    check(id === 'toaster' || RECIPES[r.from], `${id} grows out of nothing`);
    check(!places.has(r.at.join()), `Two recipes at ${r.at}`);
    places.add(r.at.join());
    check(r.name && r.text && r.icon && (r.max === 1 || r.grow > 1), `${id} is not complete`);
  }
  const full = new Bakery();
  full.coins = 1e300;
  for (let more = true; more;) { more = false; for (const id in RECIPES) if (full.canBuy(id)) { const was = JSON.stringify(full.sums); check(full.buy(id), id); check(JSON.stringify(full.sums) !== was, `${id} does nothing`); full.coins = 1e300; more = true; } }
  check(Object.keys(RECIPES).every(id => full.recipes[id] === RECIPES[id].max), 'Some recipe cannot be bought');
  for (const f of FINDS) { const a = new Bakery(full.save()), was = JSON.stringify(a.sums); a.finds.push(f.id); a.sum(); check(JSON.stringify(a.sums) !== was, `${f.id} does nothing`); }
  check(FINDS.length === TINS.length * 4 && TINS.every((_, i) => FINDS.filter(f => f.tin === i && f.rare).length === 1), 'Each tin needs four finds, one of them rare');

  // A full rim is a choice in the small tins, but most of it fits everywhere.
  full.finds = FINDS.map(f => f.id);
  full.sum();
  TINS.forEach((t, i) => { const s = new Shift(full, i * 5, { seed: 1 }); check(s.tools.length >= 26 && Object.keys(TOOLS).every(id => s.count(id) >= 2), `Only ${s.tools.length} tools fit in the ${t.name}`); });

  // ---- tools, masters and specials ----
  const range = (type, master, kind = 'dough') => {
    const b = new Bakery(), s = new Shift(b, 0, { seed: 3 });
    s.tools = [];
    const t = s.sums.tools[type];
    t.n = 1;
    t.range = Math.max(t.range, 6);
    if (master) MASTERS[type].find(m => m.id === master).give(t);
    s.total = 0; s.start(); s.phase = 'bake';
    s.place(type, s.spotNear(0, 8));
    const ids = [];
    for (let k = 0; k < 24; k++) { const i = s.spawn(BUN[kind], (k % 6) * 0.9 - 2.2, 3 + Math.floor(k / 6) * 0.9); s.hp[i] = s.top[i] = 1e6; ids.push(i); }
    s.total = 1;
    let fired = false;
    const from = ids.map(i => s.togo(i));
    for (let n = 0; n < 90; n++) { s.sent = 0; s.owed = -9; s.step(1 / 30); fired ||= s.events.some(e => e.type === 'fire') || s.tools[0].on; s.events.length = 0; }
    return { fired, dealt: ids.reduce((n, i) => n + 1e6 - s.hp[i], 0), moved: ids.reduce((n, i, k) => n + from[k] - s.togo(i), 0) / ids.length };
  };
  for (const id in TOOLS) {
    const plain = range(id);
    check(plain.fired && plain.dealt > 0, `${TOOLS[id].name} does nothing`);
    check(MASTERS[id].length === 2, `${id} needs two master recipes`);
    for (const m of MASTERS[id]) { const r = range(id, m.id); check(r.dealt !== plain.dealt || r.moved !== plain.moved, `${m.name} changes nothing`); }
  }
  check(range('fridge').moved < range('toaster').moved * 0.9, 'The fridge does not slow buns');
  check(range('kettle').moved < range('toaster').moved * 0.9, 'The kettle does not blow buns back');
  check(range('toaster', null, 'crusty').dealt < range('toaster').dealt, 'Crusts do not stop toast');
  check(range('torch', null, 'crusty').dealt > 0.5 * range('torch').dealt, 'Crusts stop flames');
  for (const id in SPECIALS) {
    const s = new Shift(full, 0, { seed: 2 });
    check(!s.use(id, 0, 0), 'A special worked before the start');
    s.tools = []; s.start();
    for (let n = 0; n < 200; n++) s.step(1 / 30);
    const was = s.baked;
    check(s.use(id, s.x[s.live.indexOf(1)], s.z[s.live.indexOf(1)]) && !s.use(id, 0, 0), `${id} can be used twice in a row`);
    if (id === 'flour') check(s.baked > was, 'The flour bomb baked nobody');
    for (let n = 0; n < 90; n++) s.step(1 / 30);
    if (id === 'bigpin') check(s.baked > was, 'The big pin baked nobody');
  }

  // ---- a shift ----
  {
    const b = new Bakery(), s = new Shift(b, 0, { seed: 4 });
    check(s.tools.length === 2, 'The first two toasters are not set up');
    const t = s.tools[0], spot = s.spotNear(0, -8);
    check(s.move(t, spot) && !s.place('toaster', s.spotNear(0, 8)) && !s.fits(spot), 'Moving or placing tools is wrong');
    const again = new Shift(b, 0, { seed: 4 });
    check(again.tools.some(q => q.spot === spot.id), 'The places of tools are not kept');
    s.lift(t);
    check(s.spare('toaster') === 1, 'A lifted tool is lost');
    s.tools = []; s.start();
    while (s.phase === 'bake') s.step(1 / 15);
    check(s.phase === 'lost' && b.losses[0] === 1 && b.open === 0, 'An unguarded tin is not lost');
    const coins = b.coins, w = R.playShift(b, PLAYERS.usual, 0, 5);
    check(w.phase === 'won' && b.open === 1 && b.coins === coins + w.pay && w.stars >= 1, 'Winning does not pay');
    const e = new Shift(b, 0, { seed: 5 }); e.start(); e.step(0.03); e.end(false);
    check(b.losses[0] === 0, 'Leaving early counts as a loss');
    const crowd = new Shift(full, LAST_STAGE, { seed: 1 });
    crowd.tools = []; crowd.order = crowd.maxOrder = 1e9; crowd.owed = 0; crowd.start();
    for (let n = 0; n < 900; n++) { if (crowd.phase === 'bake') crowd.owed = 60; crowd.step(1 / 30); crowd.events.length = 0; check(crowd.alive <= ROOM && crowd.live.reduce((a, v) => a + v, 0) === crowd.alive, 'Buns are miscounted'); }
  }
  // Ringleaders, overtime and moods.
  TINS.forEach((t, i) => {
    const b = new Bakery({ ...full.save(), finds: [] }); b.recipes.heat3 = 40; b.sum();
    const s = R.playShift(b, PLAYERS.usual, i * 5 + 4, 9);
    check(s.phase === 'won' && b.stats.bosses.includes(i), `The ringleader of the ${t.name} cannot be beaten`);
    check(b.finds.includes(FINDS[i * 4 + 3].id), `The first ringleader of the ${t.name} had nothing rare`);
  });
  {
    const b = new Bakery(); b.stages.fill(1, 0, 5); b.recipes.heat = 5; b.recipes.toaster2 = 5; b.sum();
    check(b.overtimeOpen(0) && !b.overtimeOpen(1), 'Overtime opens at the wrong time');
    const s = R.playShift(b, PLAYERS.usual, 4, 3, { overtime: true });
    check(s.phase === 'lost' && b.overtime[0] > 20 && b.losses[4] === 0, 'Overtime does not end or is not kept');
  }

  // ---- saves ----
  {
    full.masters = {}; full.stages.fill(2); full.coins = 12345; full.medals = MEDALS.map(m => m.id);
    for (const id in MASTERS) check(full.master(id, MASTERS[id][1].id), 'A master recipe cannot be had');
    const data = JSON.parse(JSON.stringify(full.save())), back = new Bakery(data);
    check(JSON.stringify(back.save()) === JSON.stringify(data), 'A save changes when it is loaded');
    check(back.starsLeft === full.starsLeft && back.starsLeft >= 0, 'Stars are miscounted');
    const junk = [null, 7, 'x', NaN, -5, 1e99, [], {}, [null], { a: 1 }, true, [['toaster', 1e9], ['__proto__', 1], 'x', [1]], { toaster2: 99, constructor: 4, heat3: 5 }];
    const chance = R.dice(1);
    for (let n = 0; n < 4000; n++) {
      const bad = JSON.parse(JSON.stringify(data)), keys = Object.keys(bad);
      for (let k = 0; k < 3; k++) bad[chance.pick(keys)] = chance.pick(junk);
      if (n % 3 === 0 && bad.stats && typeof bad.stats === 'object') bad.stats[chance.pick(['baked', 'bosses', 'time', 'burst'])] = chance.pick(junk);
      const b = new Bakery(bad), again = new Bakery(JSON.parse(JSON.stringify(b.save())));
      check(Number.isFinite(b.coins) && b.coins >= 0 && b.starsLeft >= 0 && b.stage <= b.open && Object.keys(b.recipes).every(id => b.recipes[id] >= 1 && b.recipes[id] <= RECIPES[id].max), 'A damaged save gets through');
      check(JSON.stringify(again.save()) === JSON.stringify(b.save()), 'A mended save changes again');
      if (n % 40 === 0) { const s = new Shift(b, b.stage, { seed: n }); s.setUp(); s.start(); for (let k = 0; k < 20; k++) s.step(1 / 15); check(Number.isFinite(s.coins), 'A mended save cannot be played'); }
    }
    check(new Bakery({ recipes: { heat3: 5 } }).recipes.heat3 === undefined, 'A recipe without its roots is kept');
    for (const bad of [null, [], 'x']) check(new Bakery(bad).open === 0, 'A strange save is no new game');
  }
  console.log(`Rules, saves and damaged saves are fine (${((Date.now() - began) / 1000).toFixed(1)} s)`);

  // ---- players ----
  const jobs = [...TINS.map((_, tin) => ({ tin })), ...[['watcher'], ['beginner'], ['beginner', 'gentle'], ['usual'], ['keen'], ['keen', 'brisk']].flatMap(([id, mood = 'usual']) => [{ id, mood, seed: 1 }, { id, mood, seed: 2 }])];
  const results = await spread(import.meta.url, jobs);
  console.log('All buns find their way out. Longest seconds:', TINS.map((t, i) => `${t.name} ${Math.max(...results[i])}`).join(', '));
  console.log('\nPlayer                     Minutes when each tin was done      Tries on the worst stage so far, first five stages');
  for (const r of results.slice(TINS.length)) {
    const at = n => { const d = r.done.find(d => d[0] === n); return String(d ? d[1] : '-').padStart(5); };
    const start = r.done.filter(d => d[0] < 5).map(d => d[2]);
    console.log(`${`${PLAYERS[r.id].name}, ${MOODS[r.mood].name}`.padEnd(24)} ${[4, 9, 14, 19, 24, 29].map(at).join('')}    worst ${Math.max(...r.done.map(d => d[2]))}   start ${start.join('')}   ${r.baked.toLocaleString('en')} buns, ${r.finds} finds, ${r.stars} stars${r.finished ? '' : ` (stopped after ${r.minutes} min)`}`);
    if (process.argv[2] === 'x') console.log('   ', r.done.map(d => `${d[0]}:${d[1]}m/${d[2]}`).join(' '));
    check(!r.stuck, 'A shift never ended');
    if (r.id !== 'watcher') check(start.length === 5 && start.reduce((a, b) => a + b, 0) <= 6, `The first tin is too hard for: ${r.id}`);
    check(r.stage >= 20, `${r.id} gets stuck at stage ${r.stage}`);
  }
  console.log(`\nDone in ${((Date.now() - began) / 1000).toFixed(1)} s`);
}
