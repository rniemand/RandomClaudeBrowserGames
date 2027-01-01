// Plays Last One Spinning with simulated players, and checks the rules and saves.
// Usage: node games/last-one-spinning/tools/balance.mjs [hours of active play, 10 by default]
import { check, loadRules, spread, worker } from '../../../shared/tools/rules.mjs';

const { Sim, TOPS, PARTS, HEIRLOOMS, BOWLS, ROUNDS, PERFECT, dice, foePower, lineup } = loadRules(import.meta.url, '../../../shared/basics.js', '../../../shared/random.js', '../sim.js');
const DT = 1 / 60;

// hands: steers, lunges and times the launch. Without them the game plays itself, and only the shopping is done.
class Player {
  constructor({ seed, hands = true, top = null, ban = null }) {
    this.sim = new Sim();
    this.sim.chance = dice(seed).fraction;
    Object.assign(this, { hands, top, ban, log: [], start: 0, lastBest: 0, wait: 0 });
    if (!hands) this.sim.stats.fights = 1; // somebody pressed the button once
  }
  play(seconds) {
    const { sim } = this;
    const end = sim.stats.time + seconds;
    let shop = 0;
    while (sim.stats.time < end) {
      if (this.hands) this.act();
      sim.step(DT);
      sim.events.length = 0;
      if ((shop -= DT) <= 0) {
        shop = 2;
        this.shop();
      }
    }
  }
  act() {
    const { sim } = this;
    if (sim.phase === 'ready' && sim.meterAt > 0.85) sim.press();
    else if (sim.phase === 'fight') {
      const foe = sim.nearest(sim.me);
      if (!foe) return;
      const near = sim.pickups[0];
      const danger = foe.top.wind > 0 && foe.d < 0.6 && sim.me.ready > 0;
      sim.push = danger ? { x: -foe.y, y: foe.x } : near && sim.me.ready > 0.5 ? { x: (near.x - sim.me.x) * 4, y: (near.y - sim.me.y) * 4 } : { x: foe.x, y: foe.y };
      if (foe.d < 0.55) sim.lunge();
    }
  }
  shop() {
    const { sim } = this;
    if (sim.owned.length > 1 && !this.top) sim.choose(sim.owned.at(-1));
    for (let i = 0; i < 200; i++) {
      // The cheapest of the parts, or a wind of the shelf when that pays for itself in five minutes.
      const list = [];
      for (const k in PARTS) if (k !== this.ban) list.push({ kind: 'parts', id: k, cost: sim.price('parts', k).cost * (k === 'polish' ? 0.6 : 1) });
      for (const k of sim.owned) if (this.ban !== 'shelf') list.push({ kind: 'shelf', id: k, cost: Math.max(sim.price('shelf', k).cost, sim.price('shelf', k).cost / sim.fx.each[k] > 900 ? Infinity : 0) });
      list.sort((a, b) => a.cost - b.cost);
      if (!list.length || !sim.buy(list[0].kind, list[0].id)) break;
    }
    if (sim.best > this.lastBest) {
      this.lastBest = sim.best;
      this.wait = sim.stats.time;
    }
    // Hand down once nothing has moved for ten minutes, or for a gain worth much more than all before.
    if (sim.storiesFor && sim.stats.time - this.wait > 600) {
      this.log.push({ best: sim.best, time: sim.stats.time - this.start, gain: sim.storiesFor });
      sim.handDown();
      this.start = this.wait = sim.stats.time;
      this.lastBest = sim.best;
      for (let going = true; going; ) {
        going = false;
        const next = Object.keys(HEIRLOOMS).filter(k => k !== this.ban).sort((a, b) => sim.price('heirlooms', a).cost - sim.price('heirlooms', b).cost)[0];
        going = sim.buy('heirlooms', next);
      }
      this.lastBest = sim.best;
    }
  }
}

// Fights at even strength in one bowl, for comparing tops and bowls.
function duel({ top, round, hands, seed, ratio = 1, count = 60 }) {
  let won = 0;
  let time = 0;
  let over = 0;
  let paid = 0;
  const p = new Player({ seed, hands });
  const { sim } = p;
  for (let i = 0; i < count; i++) {
    sim.best = round;
    sim.round = round;
    sim.owned = Object.keys(TOPS);
    sim.fighter = top;
    // A third of the levels in each of the three parts keeps pace with the round.
    const up = (foePower(round) * ratio);
    Object.assign(sim.fx, { atk: 6.5 * up, spin: 100 * up ** 0.5, guard: up ** 0.5, shelf: 0 });
    sim.toReady();
    while (sim.phase !== 'over') {
      if (hands) p.act();
      sim.step(DT);
    }
    sim.events.length = 0;
    won += sim.won;
    time += sim.fightTime;
    over += sim.tops.some(t => t.team && t.over);
    paid += sim.paid;
  }
  return { won: won / count, time: time / count, over: over / count, paid: paid / count };
}

function run(job) {
  if (job.duel) return duel(job);
  const p = new Player(job);
  let ended = null;
  const champions = []; // minutes until each was first beaten
  for (let m = 0; m < job.hours * 60; m++) {
    p.play(60);
    while (champions.length < BOWLS.length && p.sim.record >= (champions.length + 1) * ROUNDS) champions.push(m + 1);
    if (ended === null && p.sim.ended) ended = p.sim.stats.time / 3600;
  }
  return { champions, log: p.log, record: p.sim.record, best: p.sim.best, ended, wins: p.sim.stats.wins / p.sim.stats.fights, now: p.sim.save() };
}

function checks() {
  for (let r = 1; r <= 160; r++) check(lineup(r).tops.length > 0 && JSON.stringify(lineup(r)) === JSON.stringify(lineup(r)), `Round ${r} has nobody in it`);
  for (const b of BOWLS) check(TOPS[b.champion], `${b.id} has no champion`);
  // Never more taken than there is, and "as many as possible" is just that.
  const rich = new Sim();
  for (const money of [0, 9, 10, 1234, 5e7, 1e60]) for (const [kind, id] of [['parts', 'ring'], ['parts', 'grip'], ['shelf', 'penny']]) {
    rich.marbles = money;
    const { n } = rich.price(kind, id, Infinity);
    const bought = rich.buy(kind, id, Infinity);
    check(rich.marbles >= 0 && Number.isFinite(rich.marbles), `${id}: spent more than there was`);
    if (bought && n < 900 && rich.price(kind, id).cost <= rich.marbles * (1 - 1e-9)) check(false, `${id}: could have bought more with ${money}`);
  }
  check(!rich.buy('shelf', 'earl'), 'Wound up a top that is not owned');
  // Prestige keeps what lasts and drops the rest.
  const p = new Player({ seed: 3 });
  p.play(1800);
  const { sim } = p;
  check(sim.best >= 10 && sim.owned.length > 1, `Half an hour only reached round ${sim.best}`);
  const text = JSON.stringify(sim.save());
  check(JSON.stringify(new Sim(JSON.parse(text)).save()) === text, 'A save changed');
  sim.best = Math.max(sim.best, 25);
  const owned = sim.owned.length;
  check(sim.handDown() && sim.stories > 0 && sim.marbles === 0 && sim.parts.ring === 0 && sim.owned.length === owned, 'Handing down lost or kept the wrong things');
  // Rounds that were skipped make no stories, or handing down again and again would pay.
  sim.heirlooms.way = 10;
  sim.record = 80;
  sim.begin();
  check(sim.best === 50 && !sim.storiesFor && !sim.handDown(), 'Skipped rounds made stories');
  // Steering straight at the rim must never throw your own top out.
  const lone = new Sim();
  lone.launch(1);
  lone.tops[1].x = 0;
  for (let i = 0; i < 300 && lone.phase === 'fight'; i++) {
    lone.tops[1].x = -0.9;
    lone.tops[1].y = 0;
    lone.push = { x: 1, y: 0 };
    lone.step(DT);
    check(!lone.me.over, 'Drove out of the bowl alone');
  }
  // Damaged saves never leave a broken game.
  const bad = [null, -1, 1e308, NaN, 'x', {}, [], true, 0.5, '__proto__', [null], { a: 1 }];
  let tried = 0;
  const root = JSON.parse(text);
  const spoil = node => {
    for (const k in node) {
      const was = node[k];
      for (const b of bad) {
        node[k] = b;
        let got = null;
        try {
          got = new Sim(JSON.parse(JSON.stringify(root)));
        } catch (e) {
          check(e.message === 'Not a save', `Damaged ${k}: ${e.stack}`);
        }
        tried++;
        if (!got) continue;
        got.launch(1);
        for (let i = 0; i < 5; i++) got.step(DT);
        check(Number.isFinite(got.marbles) && got.marbles >= 0 && got.fx.atk > 0 && Number.isFinite(got.me.x) && got.me.max > 0 && got.round >= 1 && got.round <= got.best + 1, `Damaged ${k} (${JSON.stringify(b)}) broke the game`);
      }
      node[k] = was;
      if (was && typeof was === 'object') spoil(was);
    }
  };
  spoil(root);
  console.log(`Rules and saves are sound. ${tried} damaged saves tried.`);
}

const pc = v => `${Math.round(v * 100)}%`.padStart(4);
async function report() {
  const hours = Number(process.argv[2]) || 10;
  checks();
  const players = { 'By hand': {}, 'Shopping only': { hands: false } };
  const jobs = [];
  for (const name in players) for (const seed of [1, 2, 3]) jobs.push({ name, seed, hours, ...players[name] });
  const bans = [...Object.keys(PARTS), 'shelf', ...Object.keys(HEIRLOOMS)].map(ban => ({ ban, seed: 1, hours: Math.min(hours, 6) }));
  const duels = [];
  for (let b = 0; b < BOWLS.length; b++) for (const hands of [true, false]) for (const r of [5, 10]) duels.push({ duel: true, top: 'penny', round: b * ROUNDS + r, hands, seed: 7 });
  const tops = Object.keys(TOPS).flatMap(top => [6, 27, 58].map(round => ({ duel: true, top, round, hands: true, seed: 9, ratio: 0.8 })));
  const all = [...jobs, ...bans, ...duels, ...tops];
  const results = await spread(import.meta.url, all);
  const of = list => list.map(j => results[all.indexOf(j)]);

  for (const name in players) {
    console.log(`\n${name}, ${hours} h`);
    for (const r of of(jobs.filter(j => j.name === name))) {
      console.log(`  ${r.log.map(l => `${l.best} in ${(l.time / 60).toFixed(0)}m +${l.gain}`).join(' | ')}`);
      console.log(`    champions first beaten after ${r.champions.join(', ')} minutes`);
    console.log(`    furthest round ${r.record}, moon beaten ${r.ended ? `after ${r.ended.toFixed(1)} h` : 'not yet'}, wins ${pc(r.wins)}`);
    }
  }
  console.log(`\nFurthest round in ${Math.min(hours, 6)} h without one thing:`);
  console.log(`  ${bans.map((j, i) => `${j.ban} ${of(bans)[i].record}`).join(', ')}`);
  console.log('\nFights at even strength (wins, seconds, knocked over the rim)');
  duels.forEach((j, i) => { const r = of(duels)[i]; console.log(`  ${bowl(j.round).padEnd(9)} round ${String(j.round).padStart(2)} ${j.hands ? 'by hand' : 'alone  '} ${pc(r.won)} ${r.time.toFixed(1).padStart(5)} ${pc(r.over)}`); });
  console.log('\nEach top at 80% strength, rounds 6, 27 and 58');
  for (const top in TOPS) console.log(`  ${top.padEnd(11)} ${of(tops.filter(j => j.top === top)).map(r => `${pc(r.won)} ${r.time.toFixed(0)}s`).join('  ')}`);

  const [first] = of(jobs);
  check(first.log.length && first.log[0].time < 3 * 3600, 'The first handing down takes too long');
  if (hours >= 10) check(of(jobs.filter(j => j.name === 'By hand')).every(r => r.record >= 60), 'Playing by hand stalls');
}
const bowl = round => BOWLS[Math.floor((round - 1) / ROUNDS)].id;

if (worker) worker(run);
else await report();
