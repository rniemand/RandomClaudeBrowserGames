// Checks the rules of The Last Straw and lets simulated children play it through.
// Usage: node games/last-straw/tools/balance.mjs    from the repo root
import { check, loadRules, spread, worker } from '../../../shared/tools/rules.mjs';

const { Sim, Hay, STACKS, TOOLS, UPS, HELPERS, GRID } = loadRules(import.meta.url, '../../../shared/random.js', '../sim.js');

// `busy`: share of the time the button is held. `clears`: goes on to the last straw before the next heap.
const KIDS = {
  dreamy: { busy: 0.5, shop: 60, sniff: 25, clears: false },
  usual: { busy: 0.7, shop: 30, sniff: 8, clears: false },
  keen: { busy: 0.9, shop: 12, sniff: 1, clears: false },
  tidy: { busy: 0.75, shop: 25, sniff: 8, clears: true },
  nobuy: { busy: 0.9, shop: Infinity, sniff: 2, clears: true, upTo: 2 },
};
function play({ kid, seed }) {
  const k = KIDS[kid], sim = new Sim(), dt = 1 / 20, chance = (() => { let s = seed; return () => ((s = Math.imul(s, 48271) % 2147483647) & 0x7fffffff) / 2147483647; })();
  const log = [], tools = [];
  let shopIn = k.shop, mark = 0, clock = 0, hold = true, holdIn = 0, sniffIn = 0, mine = 0, theirs = 0, dry = 0, longest = 0;
  while (clock < 3600 * 8) {
    clock += dt;
    holdIn -= dt;
    if (holdIn <= 0) { holdIn = 3 + chance() * 4; hold = chance() < k.busy; }
    if (sim.sniffIn <= 0 && sim.helpers.pig && !sim.over) { sniffIn += dt; if (sniffIn > k.sniff) { sniffIn = 0; sim.sniff(); } }
    if (sim.fever === 1 && chance() < 0.02) sim.achoo();
    sim.step(dt, { dig: hold, looking: false });
    shopIn -= dt;
    if (shopIn <= 0) {
      shopIn = k.shop;
      for (let i = 0; i < 50; i++) {
        const ids = ['tool', ...Object.keys(UPS), ...Object.keys(HELPERS)].filter(id => sim.shown(id) && sim.cost(id) !== null).sort((a, b) => sim.cost(a) - sim.cost(b));
        const id = sim.canBuy('tool') ? 'tool' : ids[0];
        if (!id || !sim.buy(id)) break;
        if (id === 'tool') tools.push([sim.tool, Math.round(clock / 60)]);
      }
    }
    dry += dt;
    let go = false;
    for (const e of sim.events.splice(0)) {
      if (e.type === 'dig') { if (e.who === 'you' || e.who === 'sneeze') mine += e.got; else theirs += e.got; }
      if (['egg', 'find', 'wake', 'glint', 'buy', 'needle'].includes(e.type)) { longest = Math.max(longest, dry); dry = 0; }
      if (e.type === (k.clears ? 'cleared' : 'needle')) { log.push({ n: sim.n, minutes: (clock - mark) / 60, done: sim.done, own: mine / (mine + theirs), money: sim.money }); go = true; }
    }
    if (!go) continue;
    mark = clock; mine = theirs = 0;
    if (sim.n + 1 >= (k.upTo ?? STACKS.length)) break;
    check(sim.begin(sim.n + 1), 'The next heap is shut');
  }
  return { kid, total: clock / 60, log, tools, finds: sim.found, longest };
}

if (worker) worker(play);
else {
  // ---- the rules ----
  const ids = STACKS.flatMap(s => s.finds.map(f => f[0]));
  check(new Set(ids).size === STACKS.length * 3, 'Two finds share a name');
  check(STACKS.every(s => HELPERS[s.helper]), 'A heap has an unknown helper');
  for (let n = 0; n < STACKS.length; n++) {
    const hay = new Hay(n, 7), sum = () => hay.h.reduce((a, b) => a + b, 0) * hay.cell ** 2 * hay.dense;
    check(Math.abs(sum() - STACKS[n].straws) < STACKS[n].straws * 0.001, `Heap ${n} holds the wrong number of straws`);
    const got = hay.dig(STACKS[n].R * 0.3, 0, STACKS[n].R * 0.4, STACKS[n].straws * 0.1);
    check(Math.abs(got - STACKS[n].straws * 0.1) < STACKS[n].straws * 0.005, `Heap ${n}: dug ${got}`);
    let steps = 0;
    while (hay.slump()) check(++steps < 3000, `Heap ${n} never settles`);
    check(Math.abs(sum() - hay.left) < STACKS[n].straws * 0.002, `Heap ${n} loses hay by sliding`);
    check(hay.h.every(v => v >= 0 && Number.isFinite(v)), `Heap ${n} has holes below the floor`);
    for (let seed = 0; seed < 200; seed++) {
      const sim = new Sim({ needles: Array(8).fill(true), n, seed });
      for (const i of sim.items) check(i.y > 0 && i.y < sim.hay.high(i.x, i.z) && Math.hypot(i.x, i.z) < STACKS[n].R, `Heap ${n}, seed ${seed}: ${i.type} is not in the hay`);
      sim.helpers.pig = 1;
      for (let k = 0; k < 8; k++) { sim.sniffIn = 0; sim.sniff(); check(Math.hypot(sim.ring.x - sim.needle.x, sim.ring.z - sim.needle.z) < sim.ring.r, 'The ring misses the needle'); }
    }
  }
  // Saves.
  const a = new Sim({ needles: [true, true], n: 2 });
  for (let i = 0; i < 900; i++) a.step(1 / 30, { dig: true });
  a.money = 1e5; a.buy('tool'); a.buy('grease');
  const b = new Sim(JSON.parse(JSON.stringify(a.save())));
  check(b.tool === 1 && b.ups.grease === 1 && b.n === 2 && b.seed === a.seed && Math.abs(b.hay.left - a.hay.left) < a.place.straws * 0.01, 'A save comes back different');
  check(b.items.every((item, i) => Math.abs(item.x - a.items[i].x) < 1e-9 && item.taken === a.items[i].taken), 'Buried things moved in a save');
  for (const bad of [{ n: 99 }, { n: 5 }, { money: 'x', ups: 3, helpers: null, finds: 'no', hay: '%%%', taken: [] }, { hay: 'AAAA', taken: [], seed: -4, ring: { x: 'a' } }, { tool: 1e9, fever: 50 }]) {
    const sim = new Sim(bad);
    sim.step(0.05, { dig: true });
    check(Number.isFinite(sim.money) && sim.n === 0 && sim.fever <= 1, `A damaged save breaks the game: ${JSON.stringify(bad)}`);
  }
  // A needle found, saved and loaded: the last straw still comes.
  const c = new Sim();
  c.hay.clear(); c.uncover(); c.pick();
  const d = new Sim(JSON.parse(JSON.stringify(c.save())));
  for (let i = 0; i < 600; i++) d.step(1 / 20, { dig: true });
  check(d.clears[0], 'The last straw cannot be picked after loading');
  const e = new Sim({ needles: Array(8).fill(true) });
  check(e.harvest() && e.round === 1 && !e.open(1), 'The second harvest does not start');
  console.log('Rules hold.');

  // ---- whole games ----
  const only = process.argv[2], jobs = Object.keys(KIDS).filter(k => !only || k === only).flatMap(kid => [1, 2, 3].map(seed => ({ kid, seed: seed * 7919 })));
  const games = await spread(import.meta.url, jobs);
  for (const g of games) {
    console.log(`\n${g.kid}: ${g.total.toFixed(0)} minutes, ${g.finds} finds, longest wait for news ${(g.longest / 60).toFixed(1)} min. Tools at ${g.tools.map(t => t.join('@')).join(' ')}`);
    console.log(g.log.map(l => `  ${l.n + 1}: ${l.minutes.toFixed(1)} min, dug ${Math.round(l.done * 100)}%, own ${Math.round(l.own * 100)}%`).join('\n'));
    check(g.log.length === (KIDS[g.kid].upTo ?? STACKS.length), `${g.kid} got stuck after heap ${g.log.length}`);
  }
}
