// Checks the rules and saves of Snow Problem, then plays the whole winter with simulated children.
// Usage: node games/snow-problem/tools/balance.mjs [games per kind of player, 2 if left out]
//        node games/snow-problem/tools/balance.mjs job 22 usual 3   plays one job and draws what was left of it
import { check, loadRules, spread, worker } from '../../../shared/tools/rules.mjs';

const R = loadRules(import.meta.url, '../../../shared/basics.js', '../../../shared/random.js', '../sim.js');
const { Sim, Ground, UPS, JOBS, PLACES, MACHINES, FINDS, THINGS, dice, line } = R;
const DT = 1 / 30;
const STEP = 1 / 20; // For whole games, which take long enough.
const ROUND = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];

// idle: share of the time doing nothing. steady: how well they steer. fill: how full before they throw. wait: seconds to notice things.
const KIDS = {
  dreamy: { idle: 0.3, steady: 0.55, fill: 0.55, wait: 1.6, gold: 0.2 },
  usual: { idle: 0.12, steady: 0.8, fill: 0.8, wait: 0.8, gold: 0.5 },
  keen: { idle: 0.02, steady: 1, fill: 0.97, wait: 0.3, gold: 0.9 },
};

// Drives a Sim as a child would: to the closest snow that needs the least turning, and to a snowbank when full.
class Pilot {
  constructor(sim, kid, fraction) {
    Object.assign(this, { sim, kid, fraction, think: 0, lazy: 0, late: 0, stuck: 0, back: 0, wobble: 0 });
  }
  step(dt) {
    const { sim, kid, fraction } = this, { ground, me, tool } = sim;
    if ((this.lazy -= dt) <= 0) {
      this.lazy = 3;
      this.idle = fraction() < kid.idle;
      this.wobble = (fraction() - 0.5) * (1 - kid.steady) * 1.6;
      this.chase = fraction() < kid.gold;
    }
    if (this.idle) return sim.steer(0, 0);
    const full = sim.load >= sim.cap * kid.fill;
    if (full && sim.inReach && (this.late += dt) > kid.wait) { sim.throw(); this.late = 0; }
    // Nothing new for a while: back off and come at it from elsewhere.
    if (ground.left < (this.least ?? Infinity) - ground.total * 0.002 || ground !== this.was) { this.least = ground.left; this.was = ground; this.dull = 0; }
    else if ((this.dull += dt) > (this.seen ? 8 : 30)) { this.dull = 3; this.back = 1 + fraction() * 1.5; this.side = fraction() < 0.5 ? -1 : 1; }
    if ((this.back -= dt) > 0) return sim.steer(0.35 * this.side, 1);
    if (Math.hypot(me.x - (this.px ?? 1e9), me.z - (this.pz ?? 1e9)) < tool.speed * dt * 0.15) { if ((this.stuck += dt) > 0.7) { this.stuck = 0; this.back = 0.9; this.side = fraction() < 0.5 ? -1 : 1; } } else this.stuck = 0;
    this.px = me.x; this.pz = me.z;
    if ((this.think -= dt) <= 0) {
      this.think = 0.4;
      this.steps = ground.paths();
    }
    let tx, tz, seen = true;
    const here = ground.at(me.x, me.z);
    if (sim.load >= sim.cap * 0.97 && !sim.inReach) ({ x: tx, z: tz } = sim.aim);
    else if (sim.flake && this.chase) ({ x: tx, z: tz } = sim.flake);
    else if (!this.steps) return sim.steer(0, 0);
    else {
      // Snow in sight, by distance and turning.
      let best = Infinity;
      for (let a = -3; a <= 3; a += 0.25) for (const d of [1, 1.6, 2.4, 3.6, 5.5, 8]) {
        const yaw = me.yaw + a, x = me.x - Math.sin(yaw) * tool.ahead * d, z = me.z - Math.cos(yaw) * tool.ahead * d, i = ground.at(x, z);
        if (i < 0 || this.steps[i] !== 0) continue;
        // Nothing but free ground between.
        const score = tool.ahead * d + Math.abs(a) * tool.speed / tool.turn * 1.6;
        if (score >= best) continue;
        let clear = true;
        for (let k = 0.2; k < 0.95 && clear; k += Math.min(0.15, ground.cell * 2 / (tool.ahead * d))) { const j = ground.at(me.x + (x - me.x) * k, me.z + (z - me.z) * k); clear = j >= 0 && (ground.free[j] === 1 || (k > 0.7 && ground.kind[j] === 1)); }
        if (clear) { best = score; tx = x; tz = z; }
      }
      if (best === Infinity) {
        seen = false;
        let i = here;
        for (let s = 0; s < 12; s++) for (const [dx, dz] of ROUND) { const n = i + dx + dz * ground.nx; if (this.steps[n] >= 0 && this.steps[n] < this.steps[i]) { i = n; break; } }
        tx = ground.x(i); tz = ground.z(i);
      }
    }
    const want = Math.atan2(me.x - tx, me.z - tz), d = Math.atan2(Math.sin(want - me.yaw), Math.cos(want - me.yaw)) + this.wobble;
    this.seen = seen;
    const near = seen && Math.hypot(tx - me.x, tz - me.z) < tool.ahead * 0.8 && Math.abs(d) < 0.8;
    if (near && this.steps?.[here] !== 0 && sim.load < sim.cap * 0.97) return sim.steer(0, 1);
    const a = Math.max(-1.9, Math.min(1.9, -d * 1.6));
    sim.steer(Math.sin(a), -Math.cos(a));
  }
}

const shop = sim => {
  const got = [];
  for (;;) {
    // The next machine first if the place is done, otherwise the cheapest thing that leaves enough of a dent.
    const stuck = !sim.open(sim.next);
    if (stuck && sim.canBuy('machine')) { sim.buy('machine'); got.push('machine'); continue; }
    const save = sim.machine < 9 ? sim.cost('machine') * 0.45 : 0;
    const id = Object.keys(UPS).filter(u => sim.shown(u) && sim.canBuy(u) && sim.cost(u) <= Math.max(sim.money - save, sim.money * 0.35)).sort((a, b) => sim.cost(a) - sim.cost(b))[0];
    if (!id) return got;
    sim.buy(id);
    got.push(id);
  }
};

function play({ kid, seed }) {
  const { fraction } = dice(seed), sim = new Sim({}, fraction), log = [], tries = JOBS.map(() => 0);
  const stuck = [];
  let bumps = 0, cocoas = 0;
  while (!sim.won && sim.time < 8 * 3600) {
    shop(sim);
    let n = sim.next;
    // Not enough for the next machine: the best paid job again.
    if (!sim.open(n)) n = JOBS.findLastIndex((_, i) => sim.open(i) && sim.stars[i]);
    tries[n]++;
    sim.begin(n);
    const pilot = new Pilot(sim, KIDS[kid], fraction), from = sim.cleared;
    while (!sim.over) {
      pilot.step(STEP);
      sim.step(STEP);
      for (const e of sim.events) { if (e.type === 'bump') bumps++; if (e.type === 'cocoa') cocoas++; }
      sim.events.length = 0;
      check(Number.isSafeInteger(sim.money) && sim.money >= 0, 'Money broke');
      if (sim.clock < 900) continue;
      // Goes on, so that one run shows every job that has such a trouble.
      stuck.push(`job ${n}: ${(sim.progress * 100).toFixed(1)}% at ${sim.me.x.toFixed(1)}, ${sim.me.z.toFixed(1)}`);
      sim.finish();
    }
    check(sim.cleared > from, 'Nothing was cleared');
    log.push([n, sim.over.stars, sim.over.clock, sim.par(n)]);
  }
  return { kid, minutes: sim.time / 60, log, tries, ups: sim.ups, money: sim.money, found: sim.found.filter(Boolean).length, bumps, cocoas, stuck, throws: sim.throws };
}

function checks() {
  check(PLACES.length === MACHINES.length && PLACES.length === FINDS.length, 'Places, machines and finds do not match');
  for (const job of JOBS) {
    const g = new Ground(job), name = `${job.n} ${job.name}`;
    for (const [what] of job.things ?? []) check(THINGS[what], `${name}: no such thing as ${what}`);
    const at = g.at(job.start[0], job.start[1]);
    check(g.free[at], `${name}: starts in the way`);
    check(g.kind.length < 90000, `${name}: too many squares, ${g.kind.length}`);
    // Every bit of snow can be got to from the start.
    const seen = new Uint8Array(g.kind.length), queue = [at];
    seen[at] = 1;
    for (const i of queue) for (const [dx, dz] of ROUND) { const n = i + dx + dz * g.nx; if (!seen[n] && g.free[n]) { seen[n] = 1; queue.push(n); } }
    check(queue.length === g.spots.length, `${name}: ${g.spots.length - queue.length} squares cannot be reached`);
    check(job.k !== 1 || g.hidden >= 0, `${name}: nothing hidden`);
    const again = new Ground(job);
    check(again.snow.every((v, i) => v === g.snow[i]), `${name}: differs from time to time`);
  }
  // Pushing straight on fills the shovel, and then no more goes in.
  const s = new Sim({}, dice(1).fraction);
  s.begin(0);
  s.steer(0, -1);
  for (let i = 0; i < 300 && !s.full; i++) s.step(DT);
  check(s.full && Math.abs(s.load - s.cap) < 0.02, 'The shovel never fills');
  s.steer(0, 0);
  const { left } = s.ground;
  s.throw();
  check(s.load === 0 && s.money > 0 && s.streak === 1 && s.ground.left === left, 'A full throw went wrong');
  check(s.ground.bank.some(v => v > 0), 'Thrown snow vanished');
  // Nobody gets off the ground or through a car, however they steer.
  const w = new Sim({ machine: 9, stars: JOBS.map(() => 1) }, dice(5).fraction);
  for (const n of [4, 11, 14, 25]) {
    w.begin(n);
    for (let i = 0; i < 6000 && !w.over; i++) {
      w.steer(Math.sin(i / 70), Math.cos(i / 131));
      w.step(DT);
      check(w.ground.free[w.ground.at(w.me.x, w.me.z)], `Job ${n}: got out at ${w.me.x}, ${w.me.z}`);
    }
  }
  // The same push clears the same, however many frames a second there are.
  const at = hz => {
    const f = new Sim({ machine: 4, stars: JOBS.map(() => 1), ups: { scoop: 9 } }, dice(3).fraction);
    f.begin(12);
    f.steer(0, -1);
    for (let i = 0; i < hz * 3; i++) f.step(1 / hz);
    return f.load;
  };
  check(Math.abs(at(24) / at(120) - 1) < 0.06, `Frame rate matters: ${at(24)} and ${at(120)}`);
  // Saves, also in the middle of a job.
  const m = new Sim({ machine: 2, stars: [3, 2, 1, 3, 3, 3, 1], money: 500, ups: { friends: 2 } }, dice(7).fraction);
  m.begin(7);
  const pilot = new Pilot(m, KIDS.keen, dice(8).fraction);
  for (let i = 0; i < 900; i++) { pilot.step(DT); m.step(DT); }
  const data = JSON.parse(JSON.stringify(m.save())), back = new Sim(data);
  check(back.ground?.job.n === 7 && Math.abs(back.progress - m.progress) < 0.06 && Math.abs(back.clock - m.clock) < 0.01, 'A job half done was lost');
  check(back.money === m.money && JSON.stringify(back.stars) === JSON.stringify(m.stars), 'A save changes when it is loaded');
  for (const bad of [{ money: 'x', stars: 7, ups: null, job: 5, found: 'a' }, { money: NaN, machine: 99, stars: [0, 3, 3], job: { n: 29 }, winter: -1 }, { stars: [3], job: { n: 1, snow: 'zz', ice: 4, clock: 'a' } }]) {
    const t = new Sim(bad);
    check(Number.isSafeInteger(t.money) && MACHINES[t.machine], 'A damaged save got through');
    if (!t.ground) t.begin(0);
    for (let i = 0; i < 60; i++) t.step(DT);
    check(Number.isFinite(t.me.x + t.ground.left + t.clock), 'A damaged save broke the game');
  }
  // After the last job comes another winter.
  const e = new Sim({ machine: 9, stars: JOBS.map(() => 2), won: true });
  check(e.nextWinter() && e.winter === 1 && e.open(0) && !e.open(1) && e.machine === 9, 'No next winter');
}

if (worker) worker(job => (job.checks ? checks() : play(job)) ?? null);
else if (process.argv[2] === 'job') {
  const n = Number(process.argv[3]), { p } = JOBS[n], up = Math.min(5, Math.floor(p * 0.7));
  const sim = new Sim({ machine: 9, stars: JOBS.map(() => 1), ups: { boots: up, blade: up, scoop: up, arm: up, salt: p / 3, friends: p / 2 } }, dice(1).fraction), pilot = new Pilot(sim, KIDS[process.argv[4] ?? 'keen'], dice(Number(process.argv[5]) || 2).fraction);
  sim.begin(n);
  const { ground: g, me } = sim;
  while (!sim.over && sim.clock < 600) {
    pilot.step(DT);
    if (sim.progress > 0.8) pilot.map = () => {
      const wide = Math.max(1, Math.ceil(g.nx / 130)), rows = [];
      for (let j = 0; j < g.nz; j += wide * 2) rows.push(line(Math.floor(g.nx / wide), k => { const i = j * g.nx + k * wide; return Math.abs(g.x(i) - me.x) < g.cell * wide && Math.abs(g.z(i) - me.z) < g.cell * wide * 2 ? '@' : g.kind[i] === 0 ? ' ' : g.kind[i] === 2 ? 'X' : g.snow[i] + g.ice[i] > 0.12 ? '#' : g.free[i] ? '.' : ','; }).join(''));
      return rows.join('\n');
    };
    sim.step(DT);
    sim.events.length = 0;
    if (sim.clock > 599) console.log(pilot.map());
  }
  console.log(`Job ${n}: ${(sim.progress * 100).toFixed(1)}% in ${sim.clock.toFixed(0)} s, ${g.nx} by ${g.nz} squares, three stars in ${sim.par(n)} s`);
} else {
  const each = Number(process.argv[2]) || 2;
  const [, ...results] = await spread(import.meta.url, [{ checks: true }, ...Object.keys(KIDS).flatMap(kid => Array.from({ length: each }, (_, seed) => ({ kid, seed: seed + 1 })))]);
  for (const kid of Object.keys(KIDS)) for (const r of results.filter(x => x.kid === kid).slice(0, 1)) {
    const all = results.filter(x => x.kid === kid);
    console.log(`\n${kid}: ${all.map(x => x.minutes.toFixed(0)).join(', ')} min. Stars ${[1, 2, 3].map(s => all.reduce((n, x) => n + x.log.filter(l => l[1] === s).length, 0)).join(' / ')}. Jobs played ${r.log.length}. Throws ${r.throws}, bumps ${r.bumps}, cocoas ${r.cocoas}, finds ${r.found}, left $${r.money}`);
    console.log(`  tries: ${PLACES.map((_, p) => r.tries.slice(p * 3, p * 3 + 3).join('')).join(' ')}`);
    console.log(`  seconds/par: ${r.log.map(([n, s, t, par]) => `${n}:${t.toFixed(0)}/${par}${'*'.repeat(s)}`).join(' ')}`);
    console.log(`  levels: ${JSON.stringify(r.ups)}`);
  }
  const stuck = results.flatMap(r => r.stuck.map(t => `${r.kid} never finished ${t}`));
  check(!stuck.length, stuck.join('\n'));
  check(results.every(r => r.log.at(-1)[0] === JOBS.length - 1), 'Somebody never finished');
}
