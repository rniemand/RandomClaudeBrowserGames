// Checks the rules and saves of Can Do, then crushes the billion with simulated children.
// Usage: node games/can-do/tools/balance.mjs [games per kind of player, 3 if left out]
import { check, loadRules, spread, worker } from '../../../shared/tools/rules.mjs';

const R = loadRules(import.meta.url, '../../../shared/basics.js', '../../../shared/random.js', '../sim.js');
const { Sim, UPS, HELPERS, FINDS, PRESS, CARRY, BILLION, dice } = R;
const DT = 1 / 30;

// idle: share of the time doing nothing. shop: seconds between looks at the shop. gold: chance to catch a golden can.
const KIDS = {
  dreamy: { idle: 0.45, shop: 60, gold: 0.3 },
  usual: { idle: 0.2, shop: 25, gold: 0.6 },
  keen: { idle: 0.03, shop: 8, gold: 0.95 },
  away: { idle: 1, shop: 30, gold: 0, start: 600 }, // Plays ten minutes, then only shops.
};

function play({ kid, seed }) {
  const { idle, shop, gold, start } = KIDS[kid];
  const { fraction } = dice(seed);
  const sim = new Sim({}, fraction);
  const marks = {}, bought = [];
  let think = 0, look = shop, lazy = false, since = 0, longest = 0, longestAt = 0, golds = 0, fizzes = 0, last = 0;
  while (!sim.won && sim.time < 12 * 3600) {
    if ((think -= DT) <= 0) {
      think = 4;
      lazy = sim.last ? false : fraction() < (start && sim.time < start ? 0.2 : idle);
      if (lazy) sim.release();
    }
    if (!lazy && !sim.task) sim.press();
    sim.step(DT);
    for (const e of sim.events) {
      if (e.type === 'milestone') marks[e.at] = sim.time;
      if (e.type === 'roll' && fraction() < gold) { sim.catchGold(); golds++; }
      if (e.type === 'fizz') fizzes++;
      if (e.type === 'last') last = sim.time;
      check(e.type !== 'nothing', `The big button led nowhere, at ${e.at}`);
    }
    sim.events.length = 0;
    if ((look -= DT) <= 0) {
      look = shop;
      for (;;) {
        // The cheapest thing in the shop, as children do.
        const id = [...Object.keys(UPS), ...Object.keys(HELPERS)].filter(u => sim.shown(u) && sim.canBuy(u)).sort((a, b) => sim.cost(a) - sim.cost(b))[0];
        if (!id || !sim.buy(id)) break;
        bought.push([id, sim.time]);
        if (sim.time - since > longest) [longest, longestAt] = [sim.time - since, sim.crushed];
        since = sim.time;
      }
    }
    check(Number.isSafeInteger(sim.money) && sim.money >= 0 && Number.isSafeInteger(sim.crushed), 'Money or cans broke');
  }
  const firsts = {};
  for (const [id, t] of bought) firsts[id] ??= Math.round(t / 6) / 10;
  return { kid, won: sim.won, crushed: sim.crushed, minutes: sim.time / 60, marks, longest, longestAt, golds, fizzes, hand: sim.byHand / sim.crushed, finds: sim.finds, buys: bought.length, ups: sim.ups, helpers: sim.helpers, firsts, left: sim.money, early: bought.filter(b => b[1] < 600).length };
}

function checks() {
  const run = (s, seconds) => { for (let i = 0; i < seconds / DT; i++) s.step(DT); };
  // The first can, by hand: grab, tip, crush, take, sell.
  const s = new Sim({}, dice(1).fraction);
  for (const what of ['grab', 'tip', 'crush', 'crush', 'crush', 'crush', 'take', 'sell']) {
    check(s.next().what === what, `Expected ${what}, not ${s.next().what}`);
    s.press();
    s.release();
    run(s, 4);
  }
  check(s.crushed === 4 && s.money === 4 && !s.crate && !s.hopper, 'The first four cans went wrong');
  // Holding crushes until the hopper is empty. Tapping quickly is no faster, and one tap is one pull.
  const h = new Sim({ hopper: 10 }, dice(1).fraction);
  h.me.x = -3.8; h.me.z = -1.5;
  h.press();
  run(h, 15);
  check(h.crushed === 10, 'Holding does not go on crushing');
  // The last can waits for the player, whatever the machines do.
  const near = { crushed: BILLION - 1000, money: 5, helpers: { moon: 30 }, ups: { belt: 5, motor: 3, chute: 1, press: 11, carry: 11 }, hopper: 5e5 };
  const l = new Sim(near, dice(2).fraction);
  l.press();
  run(l, 30);
  check(l.last && l.crushed === BILLION - 1 && !l.hopper && !l.crate, 'The last can was not left for the player');
  check(new Sim(l.save()).last, 'The last can is lost in a save');
  for (let i = 0; i < 4; i++) { l.press(); run(l, 4); }
  check(l.won && l.crushed >= BILLION, 'The last can cannot be crushed');
  const lazy = new Sim(near);
  const got = lazy.away(1e9);
  check(lazy.last && got.crushed === 999, 'Helpers took the last can while away');
  // It goes on after the billion.
  const on = new Sim({ ...near, won: true, crushed: 2 * BILLION - 5 });
  run(on, 1);
  check(on.crushed > 2 * BILLION && on.events.some(e => e.type === 'again'), 'The game does not go on');
  // Helpers earn what the cans are worth, however many frames a second there are.
  for (const hz of [24, 60, 120]) {
    const r = new Sim({ ups: { shine: 1 }, helpers: { raccoon: 9 } });
    r.me.z = 9; // Out of the way of golden cans.
    for (let i = 0; i < 100 * hz; i++) r.step(1 / hz);
    check(Math.abs(r.money - r.crushed * r.pay) < 2 && Math.abs(r.crushed - 450) < 3, `Helpers earned ${r.money} for ${r.crushed} cans`);
  }
  // Saves.
  const data = JSON.parse(JSON.stringify(l.save()));
  check(JSON.stringify(new Sim(data).save()) === JSON.stringify(data), 'A save changes when it is loaded');
  for (const bad of [{ money: 'x', crushed: -4, ups: 7, helpers: null, finds: 99 }, { money: NaN, crushed: 1e30, ups: { press: 99, carry: -2 }, helpers: { moon: 1e9 }, time: 'a', won: 'yes' }]) {
    const t = new Sim(bad);
    run(t, 2);
    check(Number.isSafeInteger(t.money) && !t.won && t.crushed < BILLION && PRESS[t.ups.press] && CARRY[t.ups.carry], 'A damaged save got through');
  }
  // Nobody walks through things or out of the yard.
  const w = new Sim({}, dice(5).fraction);
  for (let i = 0; i < 9000; i++) {
    w.look(0.01 * Math.sin(i / 300), 0);
    w.walk(Math.sin(i / 90), Math.cos(i / 170));
    w.step(DT);
    check(Math.hypot(w.me.x, w.me.z) < 13 && w.me.z > -9, 'The player left the yard');
  }
  check(FINDS.every((f, i) => !i || f.at > FINDS[i - 1].at), 'Finds are out of order');
}

if (worker) worker(play);
else {
  checks();
  const each = Number(process.argv[2]) || 3;
  const results = await spread(import.meta.url, Object.keys(KIDS).flatMap(kid => Array.from({ length: each }, (_, seed) => ({ kid, seed: seed + 1 }))));
  for (const kid of Object.keys(KIDS)) {
    const r = results.filter(x => x.kid === kid).sort((a, b) => a.minutes - b.minutes)[Math.floor(each / 2)];
    const at = Object.entries(r.marks).map(([n, t]) => `${Number(n).toExponential(0).replace('+', '')} ${(t / 60).toFixed(0)}`).join('  ');
    console.log(`\n${kid}: ${r.won ? 'done' : `only ${r.crushed}`} in ${r.minutes.toFixed(0)} min. By hand ${(r.hand * 100).toFixed(0)}%. ${r.buys} buys, ${r.early} in the first 10 min. Longest wait ${(r.longest / 60).toFixed(1)} min at ${r.longestAt}. Golds ${r.golds}, fizz ${r.fizzes}, finds ${r.finds}`);
    console.log(`  minutes: ${at}`);
    console.log(`  levels: ${JSON.stringify(r.ups)} ${JSON.stringify(r.helpers)} left $${r.left.toExponential(1)}`);
    console.log(`  first bought at: ${JSON.stringify(r.firsts)}`);
  }
  if (results.some(r => !r.won && r.kid !== 'away')) throw new Error('Somebody never finished');
}
