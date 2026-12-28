// Plays the game with simulated players and prints their pace. Use it after changing numbers in sim.js.
// Usage: node games/clearfell/tools/balance.mjs [hours of play]
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';

const code = readFileSync(new URL('../sim.js', import.meta.url), 'utf8');
const { Sim, GOODS, GROVE, worldName } = vm.runInThisContext(
  `(() => {${code}; return { Sim, GOODS, GROVE, worldName }; })()`,
);

// hand: share of the time spent swinging. visits: minutes played, then hours away; no visits means one long sitting.
const PLAYERS = {
  'keen, one sitting': { hand: 0.7 },
  'mostly watching': { hand: 0.1 },
  'never swings after the first hire': { hand: 0 },
  '10 minutes, twice a day': { hand: 0.6, visit: 600, away: 11.8 * 3600 },
};

const clock = t => (t < 3600 ? `${Math.floor(t / 60)}m${String(Math.floor(t % 60)).padStart(2, '0')}` : `${(t / 3600).toFixed(1)}h`);

function shop(sim, state, t) {
  for (let k = 0; k < 30; k++) {
    let key = null;
    let least = Infinity;
    for (const g in GOODS) {
      if (sim.goods[g] >= GOODS[g].max) continue;
      const cost = sim.price(g) * ({ crew: 0.5, edge: 0.7, mill: 0.6 }[g] || 1);
      if (cost < least) [least, key] = [cost, g];
    }
    if (!key || !sim.buy(key)) break;
    state.waits.push([state.lastBuy, t]);
    state.lastBuy = t;
  }
  if (sim.kitsLeft > 0) {
    const p = sim.bestSpot();
    if (p) sim.place(p);
  }
}

function play({ hand, visit, away }, hours) {
  const sim = new Sim();
  const log = [];
  const state = { lastBuy: 0, waits: [] };
  const firsts = {};
  const dt = 0.1;
  let swing = 0;
  let t = 0;
  let spot = null;
  let bad = '';
  let seasonGain = 0;
  let bestRate = 0;
  let days = 0;
  const began = Date.now();
  // Stop after 40 s whatever happens, and say how far it got.
  while (t < hours * 3600 && Date.now() - began < 40000) {
    t += dt;
    sim.step(dt);
    const tick = Math.round(t * 10);
    sim.view = spot;
    // Swinging: work outwards through whatever stands near the last cut.
    swing -= dt;
    const swinging = (hand || !sim.crew.length) && (sim.time % 60) / 60 < (hand || 1);
    if (swinging && swing <= 0 && !sim.cleared) {
      swing = sim.handWait;
      if (sim.amber) spot = sim.globe.trees[sim.amber.i];
      if (!spot || !sim.chop(spot)) {
        const i = sim.nextFrom(sim.mills[0], true);
        spot = sim.globe.trees[i] || null;
      }
      if (spot && sim.grove.gale && sim.charge >= sim.galeNeeds) sim.gale(spot);
    }
    if (tick % 10 === 0) {
      shop(sim, state, t);
      for (const e of sim.events) {
        if (e.type === 'cleared') {
          firsts[sim.best] ??= `${worldName(sim.best - 1)} ${clock(t)}${visit ? ` (day ${(days / 2).toFixed(1)})` : ''}, season ${sim.seasons + 1}`;
          if (process.env.VERBOSE) log.push(`  ${clock(t)} s${sim.seasons + 1} cleared ${worldName(sim.world)} in ${clock(sim.worldTime)}`);
        }
      }
      sim.events.length = 0;
      if (sim.cleared && sim.standing === 0) {
        sim.moveOn();
        spot = null;
      }
      for (const [k, v] of Object.entries({ coins: sim.coins, acorns: sim.acorns, income: sim.income, hp: sim.treeHp, damage: sim.fx.handDamage }))
        if (!Number.isFinite(v) || v < 0) bad = `${k} is ${v}`;
      // Regrow once acorns come in more slowly than they did on average this season.
      const rate = sim.harvest / Math.max(120, sim.seasonTime);
      bestRate = Math.max(bestRate, rate);
      if (sim.harvest >= Math.max(8, seasonGain * 1.1) && sim.best > 0 && rate < bestRate * 0.6 && sim.seasonTime > 300) {
        seasonGain = sim.harvest;
        const at = `${worldName(sim.world)} ${Math.round(100 - (100 * sim.standing) / sim.globe.count)}%`;
        const length = clock(sim.seasonTime);
        sim.regrow();
        for (let k = 0; k < 60; k++) {
          const open = Object.keys(GROVE).filter(g => sim.grove[g] < GROVE[g].max);
          const best = open.sort((a, b) => sim.grovePrice(a) - sim.grovePrice(b))[0];
          if (!best || !sim.plant(best)) break;
        }
        if (sim.seasons <= 8 || sim.seasons % 10 === 0) log.push(`  ${clock(t)} season ${sim.seasons} ended after ${length} at ${at}, +${seasonGain} acorns`);
        spot = null;
        bestRate = 0;
        state.lastBuy = t;
      }
    }
    if (visit && Math.round(t * 10) % (visit * 10) === 0) {
      const before = { world: sim.world, trees: sim.total.trees, coins: sim.total.coins };
      sim.quiet = true;
      let left = sim.awayWork(away);
      const start = Date.now();
      while (left > 0) {
        sim.step(Math.min(1, left));
        left--;
      }
      sim.quiet = false;
      days++;
      state.lastBuy = t;
      if (days <= 10) log.push(`  visit ${days + 1}: away earned ${(sim.total.coins - before.coins).toExponential(1)} coins, ${sim.total.trees - before.trees} trees, now on ${worldName(sim.world)} (${Date.now() - start} ms)`);
      spot = null;
    }
  }
  const early = state.waits.filter(w => w[1] < 600).map(w => w[1] - w[0]);
  const longest = state.waits.reduce((m, w) => (w[1] - w[0] > m[1] - m[0] ? w : m), [0, 0]);
  return {
    log,
    bad,
    firsts: Object.values(firsts),
    early: Math.max(...early),
    firstBuys: state.waits.slice(0, 8).map(w => clock(w[1])).join(' '),
    longest: `${clock(longest[1] - longest[0])} at ${clock(longest[0])}`,
    end: `season ${sim.seasons + 1}, best ${sim.best} worlds, ${sim.goals.length} goals, ${sim.total.trees} trees, ${sim.total.acorns} acorns`,
    ms: Date.now() - began,
    hours: (t / 3600).toFixed(1),
  };
}

if (isMainThread) {
  const hours = Number(process.argv[2]) || 6;
  for (const name in PLAYERS) {
    const worker = new Worker(new URL(import.meta.url), { workerData: { name, hours } });
    worker.on('message', r => {
      console.log(`\n${name} (${r.hours} h of play, simulated in ${(r.ms / 1000).toFixed(1)} s)`);
      console.log(`  first purchases at ${r.firstBuys}; longest wait in first 10 min ${r.early.toFixed(0)} s; longest at all ${r.longest}`);
      console.log(`  first clears: ${r.firsts.join('; ')}`);
      console.log(r.log.join('\n'));
      console.log(`  end: ${r.end}${r.bad ? `  BAD NUMBER: ${r.bad}` : ''}`);
      if (r.bad) process.exitCode = 1;
    });
  }
} else {
  parentPort.postMessage(play(PLAYERS[workerData.name], workerData.hours));
}
