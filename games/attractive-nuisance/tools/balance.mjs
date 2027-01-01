// Plays Attractive Nuisance with simulated players, and checks saves and data.
// Usage: node games/attractive-nuisance/tools/balance.mjs [hours of active play, 5 by default]
// VERBOSE=1 lists every stretch of canal.
import { check, loadRules, spread, worker } from '../../../shared/tools/rules.mjs';

const rules = loadRules(import.meta.url, '../../../shared/basics.js', '../../../shared/random.js', '../things.js', '../sim.js');
const { Sim, THINGS, REUNIONS, PLACES, GEAR, HANDS, CHARMS, GOLDS, STEPS, FRIDGE_COLUMNS, dice } = rules;
const DT = 0.05;

// ---------------------------------------------------------------- a player

class Player {
  // hand: share of the time with a hand on the line. picks: how a fridge magnet is chosen. ban: something never bought.
  constructor(seed, { hand = 1, picks = 'random', ban = null, only = null } = {}) {
    this.sim = new Sim();
    this.chance = dice(seed).fraction;
    this.sim.chance = this.chance;
    this.sim.begin();
    this.sim.fill();
    Object.assign(this, { hand, picks, ban, only });
    this.log = [];
    this.rate = 0.5;
    this.lastEarned = 0;
    this.clock = 0;
    this.rest = 0;
    this.marks = {};
    this.waits = [];
    this.lastBuy = 0;
    this.byHand = 0;
  }
  // The gain of a level on hauling by hand, as a share. Rough, and only used to decide what to buy.
  worthOf(k) {
    const { sim } = this;
    if (k === 'lift') return sim.fx.lift < sim.plugKg ? 0.16 : 0.05;
    if (k === 'rake') return THINGS.nail && sim.fx.rake < 7.5 ? 0.3 : 0.02;
    return { reach: 0.07, winch: 0.06, stir: 0.1, price: 0.12, coil: sim.gear.coil ? 0.03 : 0.12, dog: sim.gear.dog ? 0.03 : 0.12 }[k];
  }
  shop() {
    const { sim } = this;
    let best = null;
    const all = [];
    const total = this.rate + sim.fx.earns;
    for (const k in GEAR) {
      if (k === this.ban) continue;
      const cost = sim.gearCost(k);
      const gain = this.rate * this.worthOf(k) + (k === 'price' ? sim.fx.earns * 0.12 : 0) + (k === 'lift' ? sim.fx.earns * 0.05 : 0);
      all.push({ gear: k, cost, back: cost / gain });
    }
    for (const k in HANDS) {
      if (k === this.ban) continue;
      // Looks ahead to the next doubling a little.
      const cost = sim.handCost(k);
      if (cost < total * 900 + 50) all.push({ hand: k, cost, back: cost / (sim.fx.each[k] * 1.25) });
    }
    for (const o of all) if (o.cost < Infinity && (!best || o.back < best.back)) best = o;
    if (!best) return;
    for (const o of all.sort((a, b) => a.back - b.back)) {
      if (o.cost > sim.money || o.back > best.back * 2.5) continue;
      if (o.gear) sim.buyGear(o.gear);
      else sim.buyHands(o.hand);
      this.waits.push(this.clock - this.lastBuy);
      this.lastBuy = this.clock;
      return true;
    }
  }
  steer() {
    const { sim } = this;
    if (sim.phase === 'mud') {
      // Sweeps to and fro along the bed.
      const w = sim.where.width;
      const t = (sim.phaseLeft * 0.55) % 2;
      return sim.aim(t < 1 ? t * w : (2 - t) * w, sim.where.depth - 8);
    }
    if (sim.phase !== 'play') return;
    if (sim.canPull && !this.stay) {
      return sim.plug.held ? sim.aim(sim.plug.x, 0) : sim.aim(sim.plug.x, sim.plugY - 2);
    }
    if (this.rest > 0) {
      this.rest -= DT;
      return sim.aim(sim.magnet.x, sim.surface - 12);
    }
    sim.pilot(DT, 1);
    // Aiming is never as quick or as exact as the rules can be.
    sim.aim(sim.target.x + Math.sin(this.clock * 2.7) * 2.5, sim.target.y);
    if (sim.charge >= 1 && sim.magnet.y > sim.where.depth * 0.75) sim.firePulse();
  }
  // Plays for some seconds. `busy` is whether a hand is on the line, or only looks in at the shop.
  play(seconds) {
    const { sim } = this;
    for (let t = 0; t < seconds; t += DT) {
      this.clock += DT;
      const working = this.hand >= 1 || (this.clock % 120) / 120 < this.hand || sim.canPull || sim.phase === 'mud';
      if (working) this.steer();
      else sim.release();
      sim.step(DT);
      for (const e of sim.events) {
        if (e.type === 'land') {
          this.rest = 0.7;
          if (!e.dog) this.byHand += e.pay;
        }
        if (e.type === 'land' || e.type === 'answered') this.lastPay = (this.lastPay ?? 0) + e.pay;
        check(e.type !== 'land' || Number.isFinite(e.pay), 'A haul paid no number');
      }
      sim.events = [];
      if (Math.floor(this.clock) !== Math.floor(this.clock - DT)) {
        this.rate = this.rate * 0.97 + (this.lastPay ?? 0) * 0.03;
        this.lastPay = 0;
        while (sim.phase === 'play' && this.shop());
        if (sim.phase === 'between') this.between();
        if (this.until && this.log.length >= this.until) return;
      }
    }
  }
  between() {
    const { sim } = this;
    this.log.push({ place: sim.place, lap: sim.lap, time: sim.time, polish: sim.last.polish, mud: sim.last.mud, clock: this.clock, best: sim.stats.best, byHand: this.byHand / Math.max(1, sim.earned), dog: sim.gear.dog, gear: { ...sim.gear }, hands: { ...sim.hands } });
    this.byHand = 0;
    if (sim.goldGift) sim.takeGold(Object.keys(GOLDS).filter(k => !sim.golds.includes(k))[0]);
    if (sim.gifts.length) {
      const liked = this.picks === 'random' ? null : sim.gifts.find(g => this.picks.includes(g));
      sim.takeGift(liked ?? sim.gifts[Math.floor(this.chance() * sim.gifts.length)]);
    }
    if (!this.only) this.tidy();
    sim.goTo(sim.routes[Math.floor(this.chance() * sim.routes.length)]);
    this.rate = 0.5;
    this.lastBuy = this.clock;
  }
  // Polishes evenly, cheapest first.
  tidy() {
    const { sim } = this;
    for (;;) {
      const next = sim.fridge.filter(c => c.slot >= 0).sort((a, b) => sim.polishCost(a.id) - sim.polishCost(b.id))[0];
      if (!next || !sim.shine(next.id)) break;
    }
  }
}

// ---------------------------------------------------------------- jobs

const JOBS = {
  run({ seed, options, hours }) {
    const p = new Player(seed, options);
    p.play(hours * 3600);
    p.waits.sort((a, b) => a - b);
    return { log: p.log, longest: p.waits.at(-1), finds: Object.keys(p.sim.finds).length, reunions: Object.keys(p.sim.reunions).length, notices: p.sim.stats.notices, now: { place: p.sim.place, time: p.sim.time, lift: p.sim.fx.lift, plug: p.sim.plugKg } };
  },
  // Visits of some minutes with hours between them.
  visits({ seed, minutes, gap, days }) {
    const p = new Player(seed, {});
    const out = [];
    for (let t = 0; t < days * 24; t += gap) {
      p.play(minutes * 60);
      p.sim.catchUp(gap * 3600);
      p.lastBuy = p.clock;
      out.push(p.log.length);
    }
    return { out, log: p.log };
  },
  // How long one stretch takes with one magnet on the door, or with one thing never bought.
  one({ seeds, charm, ban, place, helper }) {
    let sum = 0;
    for (const seed of seeds) {
      const p = new Player(seed, { ban });
      const { sim } = p;
      sim.drained = 4;
      sim.fridge = [{ id: 'banana', level: 3, slot: 0 }, { id: 'horseshoe', level: 3, slot: 3 }];
      if (charm) {
        const own = sim.fridge.find(c => c.id === charm);
        if (own) own.level += 3;
        else sim.fridge.push({ id: charm, level: 3, slot: charm === 'arrow' ? 2 : 1 });
        if (charm === 'arrow') { sim.fridge[0].slot = 1; sim.fridge[2].slot = 0; }
      }
      sim.place = place;
      sim.begin();
      sim.fill();
      p.until = 1;
      p.play(3 * 3600);
      sum += Math.log(p.log[0]?.time ?? 3 * 3600);
    }
    return Math.exp(sum / seeds.length);
  },
};
const run = job => JOBS[job.what](job);

// ---------------------------------------------------------------- checks

function checks() {
  for (const k in THINGS) check(THINGS[k].art.length && THINGS[k].note && THINGS[k].kg > 0, `Thing ${k} is not complete`);
  for (const r in REUNIONS) {
    const places = new Set(Object.keys(REUNIONS[r].needs).map(k => (check(THINGS[k], `${r} needs ${k}`), THINGS[k].place)).filter(Boolean));
    check(places.size <= 1, `${r} needs things from two places`);
  }
  // A bed full of things that cannot be picked up must clear by itself.
  const full = new Sim();
  full.items = [];
  for (let i = 0; i < 150; i++) full.add('duck', i, 0, 'lie');
  for (let i = 0; i < 4000; i++) full.step(DT);
  check(full.items.filter(it => !it.t.soft).length > 5, 'Soft things have filled the bed');
  // A save survives, and damaged ones never leave a broken game.
  const p = new Player(5, {});
  p.play(1500);
  const text = JSON.stringify(p.sim.save());
  const back = new Sim(JSON.parse(text));
  check(back.money === p.sim.money && back.place === p.sim.place && JSON.stringify(back.gear) === JSON.stringify(p.sim.gear), 'A save changed');
  check(JSON.stringify(back.fridge) === JSON.stringify(p.sim.fridge), 'The fridge changed');
  const bad = [null, -1, 1e308, NaN, 'x', {}, [], true, 0.5, '__proto__', [null], { a: 1 }];
  let tried = 0;
  const spoil = (node, root) => {
    for (const k in node) {
      const was = node[k];
      for (const b of bad) {
        node[k] = b;
        let sim = null;
        try {
          sim = new Sim(JSON.parse(JSON.stringify(root)));
        } catch (e) {
          check(e.message === 'Not a save', `Damaged ${k}: ${e.stack}`);
        }
        tried++;
        if (sim) {
          for (let i = 0; i < 4; i++) sim.step(DT);
          check(Number.isFinite(sim.money) && sim.money >= 0 && sim.fx.lift > 0 && Number.isFinite(sim.fx.earns), `Damaged ${k} (${JSON.stringify(b)}) broke the game`);
          if (sim.phase === 'between') check(sim.routes.length, `Damaged ${k} left nowhere to go`);
        }
      }
      node[k] = was;
      if (was && typeof was === 'object') spoil(was, root);
    }
  };
  const play = JSON.parse(text);
  play.fridge = [{ id: 'arrow', level: 2, slot: 0 }];
  play.drained = 5;
  play.golds = ['pot'];
  spoil(play, play);
  const rest = { ...play, phase: 'between', gifts: ['bee', 'sun', 'bus'], goldGift: false };
  spoil(rest, rest);
  console.log(`Data and saves are sound. ${tried} damaged saves tried.`);
}

// ---------------------------------------------------------------- the report

const min = s => (s / 60).toFixed(1).padStart(5);
async function report() {
  const hours = Number(process.argv[2]) || 5;
  checks();
  const seeds = [1, 2, 3, 4];
  const players = { 'All by hand': {}, 'Half the time': { hand: 0.5 }, 'Barely touches it': { hand: 0.08 } };
  const jobs = [];
  for (const name in players) for (const seed of seeds) jobs.push({ what: 'run', name, seed, options: players[name], hours });
  const visits = [{ what: 'visits', name: '10 min, twice a day', seed: 1, minutes: 10, gap: 12, days: 14 }, { what: 'visits', name: '10 min, twice a day', seed: 2, minutes: 10, gap: 12, days: 14 }];
  const many = Array.from({ length: 6 }, (_, i) => 20 + i);
  const single = [{ what: 'one', name: 'nothing', seeds: many, place: 'cathedral' }];
  for (const charm in CHARMS) single.push({ what: 'one', name: charm, charm, seeds: many, place: 'cathedral' });
  for (const ban of [...Object.keys(GEAR), ...Object.keys(HANDS)]) single.push({ what: 'one', name: `no ${ban}`, ban, seeds: many, place: 'cathedral' });
  const all = [...jobs, ...visits, ...single];
  const results = await spread(import.meta.url, all);

  for (const name in players) {
    const mine = results.slice(0, jobs.length).filter((_, i) => jobs[i].name === name);
    console.log(`\n${name}, ${hours} h`);
    const longest = Math.max(...mine.map(r => r.log.length));
    for (let i = 0; i < longest; i++) {
      const got = mine.filter(r => r.log[i]).map(r => r.log[i]);
      if (i > 12 && !process.env.VERBOSE) break;
      const avg = f => got.reduce((a, l) => a + f(l), 0) / got.length;
      console.log(`  ${String(i + 1).padStart(2)}. ${[...new Set(got.map(l => l.place))].join('/').padEnd(18)} ${got.map(l => min(l.time)).join(' ')} min   polish ${avg(l => l.polish).toFixed(0).padStart(3)}  mud ${avg(l => l.mud).toFixed(0)}  best haul ${avg(l => l.best).toFixed(0)}  by hand ${(100 * avg(l => l.byHand)).toFixed(0)}%`);
      if (process.env.VERBOSE) console.log('     ', JSON.stringify(got[0].gear), JSON.stringify(got[0].hands));
    }
    console.log(`  Drained ${mine.map(r => r.log.length).join(', ')}. Longest wait for something to buy ${mine.map(r => r.longest.toFixed(0)).join(', ')} s. Finds ${mine.map(r => r.finds).join(', ')}, reunions ${mine.map(r => r.reunions).join(', ')}, notices ${mine.map(r => r.notices).join(', ')}.`);
    if (process.env.VERBOSE) console.log('  Now', mine.map(r => JSON.stringify(r.now)).join(' '));
  }
  console.log('\n10 minutes twice a day: canals drained after each day');
  for (const r of results.slice(jobs.length, jobs.length + visits.length)) console.log('  ', r.out.filter((_, i) => i % 2).join(' '));
  const base = results[jobs.length + visits.length];
  console.log(`\nCathedral Reach with a few magnets: ${min(base)} min. Time with one more magnet, or without one thing:`);
  const rows = single.slice(1).map((j, i) => ({ name: j.name, t: results[jobs.length + visits.length + 1 + i] / base })).sort((a, b) => a.t - b.t);
  for (const r of rows) console.log(`  ${r.name.padEnd(12)} ${r.t.toFixed(2)} ${'#'.repeat(Math.min(60, Math.round(r.t * 20)))}`);
}

if (worker) worker(run);
else await report();
