// Checks the rules of Rubble and Squeak and plays whole towns. Usage: node games/rubble-and-squeak/tools/balance.mjs
import { check, loadRules, spread, worker } from '../../../shared/tools/rules.mjs';

const R = loadRules(import.meta.url, '../../../shared/basics.js', '../../../shared/random.js', '../plans.js', '../sim.js');
const { Sim, SITES, LAID_OUT, TOOLS, SHAPES, PIECES, LOST, ROSETTES } = R;
const DT = 1 / 20;

// A ray from the eye to a place.
const toward = (sim, p) => {
  const e = sim.eye, d = [p.x - e.x, p.y - e.y, p.z - e.z], l = Math.hypot(...d) || 1;
  return { x: d[0] / l, y: d[1] / l, z: d[2] / l };
};
// Somebody who plays through the same doors as the page: walks, turns, presses, holds. `rest` is how long they dawdle between things.
class Player {
  constructor(sim, { rest = 0.8, shop = true } = {}) { Object.assign(this, { sim, rest, shop, wait: 0, stuck: 0, mode: 'fetch' }); }
  goTo(x, z, near) {
    const { sim } = this, m = sim.me, dx = x - m.x, dz = z - m.z, d = Math.hypot(dx, dz);
    if (d <= near) return true;
    m.yaw = Math.atan2(-dx, -dz) + (this.stuck > 0.5 ? (Math.floor(this.stuck) % 2 ? 1.3 : -1.3) : 0);
    this.move = { ahead: 1, side: 0, hold: false };
    this.stuck = m.went < 0.5 ? this.stuck + DT : Math.max(0, this.stuck - DT * 0.7);
    if (this.stuck > 3) sim.jump();
    // This player has no sense of direction. The menu has a way back to the green.
    this.astray = sim.town === this.town ? (this.astray ?? 0) + DT : 0;
    this.town = sim.town;
    if (this.astray > 25) { sim.goHome(); this.astray = this.stuck = 0; this.homes = (this.homes ?? 0) + 1; }
    return false;
  }
  step() {
    const { sim } = this;
    this.move = { ahead: 0, side: 0, hold: false };
    const s = sim.current;
    if (this.wait > 0) this.wait -= DT;
    else if (s) this.play(s);
    sim.tick(DT, this.move);
    this.events = sim.events.splice(0);
    if (this.shop && this.events.some(e => e.type === 'done' || e.type === 'stage' || e.type === 'back')) this.buy();
    if (this.shop && Math.floor(sim.time) % 40 === 0) this.buy();
  }
  buy() {
    const { sim } = this;
    for (;;) {
      const id = Object.keys(TOOLS).filter(t => sim.canBuy(t)).sort((a, b) => sim.cost(a) - sim.cost(b))[0];
      if (!id) return;
      check(sim.buy(id), `${id} is offered but cannot be bought`);
    }
  }
  play(s) {
    const { sim } = this;
    if (s.lostSeen) {
      if (!this.goTo(s.lost.x, s.lost.z, 2)) return;
      const at = { x: s.lost.x, y: s.mound(s.lost.x, s.lost.z) + 0.3, z: s.lost.z };
      const got = sim.press(toward(sim, at), 0.12);
      sim.release();
      check(got === 'lost', `A lost thing at ${s.def.id} cannot be picked up: ${got}`);
      this.wait = this.rest;
      return;
    }
    if (this.mode === 'fetch') {
      const lit = sim.lit;
      if (!lit || lit.s !== s.i || !sim.room(s.i, lit.k)) {
        if (sim.stacks.length && s.wants[sim.stacks[0].k] + s.wants[sim.stacks.at(-1).k]) { this.mode = 'lay'; sim.release(); this.wait = this.rest; return; }
        if (sim.stacks.length) { sim.putBack(); return; }
        // Helpers have everything that is wanted in hand.
        return;
      }
      if (sim.canWhistle) { sim.blow(); return; }
      if (sim.holding && this.kind === lit.k && sim.hold(this.ray, DT)) return;
      const i = sim.nearest(s, lit.k, sim.me.x, sim.me.z);
      const b = s.bricks[i];
      if (!b) return;
      if (!this.goTo(b.x, b.z, sim.grabReach * 0.75)) { sim.release(); return; }
      this.ray = toward(sim, { x: b.x, y: s.y[i], z: b.z });
      if (!sim.holding || this.kind !== lit.k) { sim.press(this.ray, 0.12); this.kind = lit.k; this.wait = 0.12; } else sim.hold(this.ray, DT);
      return;
    }
    const mine = sim.stacks.filter(q => q.s === s.i).map(q => q.k), open = s.open.filter(i => mine.includes(s.slots[i].k));
    if (!open.length) { this.mode = 'fetch'; sim.release(); this.wait = this.rest; return; }
    const far = i => Math.hypot(s.slots[i].x - sim.me.x, s.slots[i].z - sim.me.z);
    open.sort((a, b) => far(a) - far(b));
    const o = s.slots[open[0]];
    this.why = `to slot ${open[0]} ${s.kinds[o.k].shape} at ${o.x.toFixed(1)}, ${o.y.toFixed(1)}, ${o.z.toFixed(1)}, holding ${sim.holding}, wait ${this.wait.toFixed(2)}`;
    if (Math.hypot(o.x - sim.me.x, o.z - sim.me.z) > sim.layReach * 0.92) {
      // Round the building, not through it.
      const a = Math.atan2(sim.me.x - s.x, sim.me.z - s.z), b = Math.atan2(o.x - s.x, o.z - s.z), turn = Math.atan2(Math.sin(b - a), Math.cos(b - a));
      const to = a + Math.max(-0.5, Math.min(0.5, turn)), out = s.reachOut + 1.6;
      this.goTo(s.x + Math.sin(to) * out, s.z + Math.cos(to) * out, 0.3);
      return;
    }
    this.ray = toward(sim, o);
    if (sim.holding !== 'lay') {
      const did = sim.press(this.ray, 0.12);
      check(did, 'A press on an outline does nothing');
      this.wait = 0.1;
      // A brick lay in the way: go round to the front of the building.
      if (did === 'grab') { sim.release(); this.goTo(s.x + (s.heap.x - s.x) * -0.2, s.z + (s.heap.z - s.z) * -0.2, 0.3); sim.tick(DT * 6, this.move); }
    } else sim.hold(this.ray, DT);
  }
}

const play = ({ rest, towns, shop }) => {
  const sim = new Sim(), p = new Player(sim, { rest, shop }), done = [], times = [];
  let last = 0, still = 0;
  while (sim.towns < towns && sim.time < 40000) {
    p.step();
    if (sim.town === last) still += DT; else { still = 0; last = sim.town; }
    check(still < 150, `Stuck in season ${sim.season} at ${sim.current?.def.id} (${sim.current?.left} left), mode ${p.mode}, at ${sim.me.x.toFixed(1)}, ${sim.me.y.toFixed(1)}, ${sim.me.z.toFixed(1)}, ${p.why}, went ${sim.me.went?.toFixed(2)}, lost ${sim.current?.lostSeen}, current ${sim.current?.def.id}, stuck ${p.stuck.toFixed(1)}, stacks ${JSON.stringify(sim.stacks.map(q => [q.s, q.k, q.list.length]))}`);
    for (const e of p.events) {
      if (e.type === 'done') done.push(`${SITES[e.s].id} ${(sim.stats.time / 60).toFixed(0)}`);
      if (e.town) {
        times.push(sim.stats.time / 60);
        const t = sim.time;
        check(sim.nextSeason(), 'No next season after a finished town');
        sim.time = t;
        p.mode = 'fetch';
      }
    }
  }
  check(sim.towns === towns, `Only ${sim.towns} towns after ${Math.round(sim.time / 60)} minutes`);
  return { homes: p.homes ?? 0, rest, done: done.slice(0, 10).join(', '), minutes: times.map(t => Math.round(t)), helped: Math.round(sim.stats.helped / sim.stats.laid * 100), tools: JSON.stringify(sim.tools), finds: sim.finds.size, rosettes: sim.rosettes, crumbs: Math.round(sim.crumbs) };
};

if (worker) worker(play);
else if (process.argv[2]) {
  // One player on this thread, to see how long it takes: node balance.mjs <rest> <towns>
  console.log(play({ rest: Number(process.argv[2]), towns: Number(process.argv[3] ?? 1), shop: true }));
} else {
  // ---- the plans ----
  for (const s of LAID_OUT) {
    const id = s.def.id, laid = new Set(), names = new Set();
    for (let stage = 0; stage < s.plan.stages; stage++) {
      const mine = s.slots.map((_, i) => i).filter(i => s.slots[i].stage === stage);
      check(mine.length, `${id}: nothing to do in stage ${stage}`);
      for (let left = mine; left.length;) {
        const go = left.filter(i => s.slots[i].needs.every(n => laid.has(n)));
        check(go.length, `${id}: ${left.length} slots of stage ${stage} can never be filled`);
        go.forEach(i => laid.add(i));
        left = left.filter(i => !laid.has(i));
      }
    }
    s.slots.forEach((o, i) => {
      check([o.x, o.y, o.z, o.ry].every(Number.isFinite) && o.y > 0, `${id}: slot ${i} is nowhere`);
      if (['brick', 'half'].includes(s.kinds[o.k].shape) && o.y > 0.2 && !o.stage) check(o.needs.length, `${id}: brick ${i} hangs in the air`);
      check(s.kinds[o.k].load <= 4, `${id}: a piece too big for bare arms`);
    });
    // Every kind must be told apart by its shape or its colour, in all seasons.
    for (let season = 0; season < 4; season++) {
      const site = new R.Site(s, season);
      names.clear();
      s.kinds.forEach((_, k) => names.add(site.kindName(k)));
      check(names.size === s.kinds.length, `${id}: two kinds look the same in season ${season}`);
    }
    for (const role in s.def.colours) check(new Set(s.def.colours[role]).size === 4, `${id}: ${role} repeats a colour`);
    // Heaps must not lie in a building or a landmark.
    for (const o of LAID_OUT) check(Math.hypot(o.x - s.heap.x, o.z - s.heap.z) > s.heap.r + Math.min(o.reachOut, 3.4), `The heap of ${id} lies in ${o.def.id}`);
    for (const l of R.LANDMARKS) {
      check(Math.hypot(l.x - s.heap.x, l.z - s.heap.z) > l.r + s.heap.r + 0.5, `The heap of ${id} lies under the ${l.id}`);
      check(Math.hypot(l.x - s.x, l.z - s.z) > l.r + s.reachOut + 0.8, `${id} stands in the ${l.id}`);
    }
    for (const o of LAID_OUT) if (o !== s) check(Math.hypot(o.heap.x - s.heap.x, o.heap.z - s.heap.z) > o.heap.r + s.heap.r, `Two heaps touch: ${id}, ${o.def.id}`);
  }
  check(Object.keys(LOST).length === SITES.length, 'One kind of lost thing for each heap');
  check(new Set(Array.from({ length: 40 }, (_, i) => R.lostName(i / 10 | 0, i % 10))).size === 40, 'Lost things have the same name');
  check(new Set(ROSETTES.map(r => r.id)).size === ROSETTES.length, 'Two rosettes with one id');
  for (const k of Object.keys(SHAPES)) check(LAID_OUT.some(s => s.kinds.some(q => q.shape === k)), `Nothing uses the ${k}`);

  // ---- picking up and laying ----
  {
    const sim = new Sim(), s = sim.sites[0], m = sim.me;
    check(sim.unlocked(s) && sim.unlocked(sim.sites[1]) && !sim.unlocked(sim.sites[2]), 'The wrong places are open at the start');
    check(!sim.buy('arms') && !sim.canWhistle && !sim.basketHolds && !sim.helpers.length, 'A new game has things already');
    Object.assign(m, { x: s.heap.x, z: s.heap.z + s.heap.r + 1.4 });
    const i = sim.nearest(s, 0, m.x, m.z), ray = toward(sim, { x: s.bricks[i].x, y: s.y[i], z: s.bricks[i].z });
    check(sim.press(ray) === 'grab', 'A press on a brick does not pick it up');
    const { k } = sim.stacks[0];
    for (let t = 0; t < 200; t++) sim.hold(ray, DT);
    check(sim.stacks.length === 1 && sim.load === sim.armsHold, `Holding fills your arms: ${sim.load} of ${sim.armsHold}`);
    check(sim.events.some(e => e.type === 'full'), 'Nobody says that your arms are full');
    sim.release();
    const j = s.bricks.findIndex((b, n) => b.k !== k && !s.state[n]), b = s.bricks[j];
    Object.assign(m, { x: b.x, z: b.z + 1.2 });
    check(sim.press(toward(sim, { x: b.x, y: s.y[j], z: b.z }), 0.02) === 'grab', 'Another kind cannot be picked up');
    check(sim.stacks.length === 1, 'Two kinds in bare arms');
    check(s.state.filter(v => v === 1).length === sim.stacks[0].list.length, 'Bricks went missing in a swap');
    check(sim.putBack() && !sim.stacks.length && s.state.every(v => !v), 'Putting down does not put down');
    // A locked place gives nothing.
    const far = sim.sites[5];
    Object.assign(m, { x: far.heap.x, z: far.heap.z });
    sim.free();
    check(sim.target(sim.ahead(), 3) === null, 'A locked heap can be picked up');
  }
  // ---- walls ----
  {
    const sim = new Sim(), s = sim.sites[1];
    s.slots.forEach((_, i) => { s.laid[i] = 1; });
    s.state.fill(2);
    const whole = new Sim(sim.save()), c = whole.sites[1];
    check(c.done && whole.gifts.has('cottage'), 'A finished building is not kept');
    // Straight at a wall from every side, and through the door.
    let inside = 0, best = 0;
    for (let a = 0; a < 48; a++) {
      const t = a / 48 * Math.PI * 2;
      Object.assign(whole.me, { x: c.x + Math.sin(t) * 5, z: c.z + Math.cos(t) * 5, y: 0, vy: 0, yaw: t });
      let least = 9;
      for (let i = 0; i < 80; i++) { whole.tick(DT, { ahead: 1, side: 0, hold: false }); least = Math.min(least, Math.hypot(whole.me.x - c.x, whole.me.z - c.z)); }
      if (least < 0.9) inside++;
      best = Math.max(best, whole.me.y);
    }
    check(inside > 0 && inside < 12, `The way in through the door: ${inside} of 48 directions`);
    check(best < 0.6, 'One can walk up a wall');
    // With a dandelion one gets onto the roof.
    whole.gifts.add('windmill');
    Object.assign(whole.me, { x: c.x + Math.sin(c.yaw) * 3.2, z: c.z + Math.cos(c.yaw) * 3.2, y: 0, vy: 0, yaw: c.yaw });
    whole.tick(DT);
    whole.jump();
    let top = 0;
    for (let i = 0; i < 160; i++) { if (whole.me.vy < 0.3) whole.jump(); whole.tick(DT, { ahead: whole.me.y > 2.6 ? 1 : 0, side: 0, hold: true }); if (whole.me.ground) top = Math.max(top, whole.me.y); }
    check(top > 2.5, `The roof cannot be reached: ${top.toFixed(1)}`);
    // Walking anywhere never ends outside the garden or stuck in something.
    let seed = 7;
    const chance = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 6000; i++) {
      if (i % 40 === 0) whole.me.yaw = chance() * 6.3;
      if (chance() < 0.03) whole.jump();
      whole.tick(DT, { ahead: 1, side: 0, hold: chance() < 0.5 });
      check(Math.hypot(whole.me.x, whole.me.z) < 31.2 && whole.me.y >= -0.01 && whole.me.y < 20, 'Lost outside the garden');
    }
  }
  // ---- saves ----
  {
    const sim = new Sim(), p = new Player(sim);
    while (sim.done < 3) { p.step(); check(sim.time < 9000, 'Three buildings take for ever'); }
    const text = JSON.stringify(sim.save()), again = new Sim(JSON.parse(text));
    check(again.town === sim.town && again.done === 3 && Math.abs(again.crumbs - sim.crumbs) < 1e-6 && again.helpers.length === sim.helpers.length, 'A save does not come back');
    check(text.length < 9000, `A save is ${text.length} long`);
    const sane = (q, what) => {
      for (const s of q.sites) {
        s.kinds.forEach((_, k) => check(s.slots.filter((o, i) => o.k === k && s.laid[i]).length === s.bricks.filter((b, i) => b.k === k && s.state[i] === 2).length, `${what}: pieces and slots do not match`));
        s.slots.forEach((o, i) => { if (s.laid[i]) check(o.needs.every(n => s.laid[n]), `${what}: a brick hangs in the air`); });
      }
      check(Number.isFinite(q.crumbs) && q.crumbs >= 0 && Number.isFinite(q.me.x + q.me.y + q.me.z + q.me.yaw), `${what}: nonsense numbers`);
      const r = new Player(q);
      const town = q.town;
      for (let i = 0; i < 2400 && q.town < town + 5; i++) r.step();
      check(q.town >= town + 5 || q.done === 10, `${what}: cannot be played on`);
      check(JSON.stringify(q.save()).length > 100, what);
    };
    sane(again, 'A good save');
    const junk = [null, -5, 'x', NaN, Infinity, [], {}, true, 1e99, '\u0000', [null], { laid: 5 }];
    for (const key of Object.keys(sim.save())) for (const v of junk) new Sim({ ...JSON.parse(text), [key]: v });
    sane(new Sim({ ...JSON.parse(text), sites: JSON.parse(text).sites.map(s => ({ laid: s.laid.split('').reverse().join(''), gone: 'zz9', found: 1 })) }), 'Shuffled slots');
    sane(new Sim({ crumbs: 'NaN', tools: { arms: 99, paws: -1 }, x: 999, z: 0, sites: [{ laid: 'ffffffffffff' }], stats: 4 }), 'A strange save');
    sane(new Sim({ x: LAID_OUT[0].x, z: LAID_OUT[0].z }), 'Standing in the well');
    // Something from every point of a building's life.
    for (let n = 0; n < 6; n++) { for (let i = 0; i < 900; i++) p.step(); sane(new Sim(JSON.parse(JSON.stringify(sim.save()))), `A save on the way (${n})`); }
  }
  console.log(`${SITES.length} buildings, ${PIECES} pieces: ${LAID_OUT.map(s => `${s.def.id} ${s.slots.length}`).join(', ')}`);

  const results = await spread(import.meta.url, [{ rest: 0.4, towns: 4, shop: true }, { rest: 1.2, towns: 4, shop: true }, { rest: 3, towns: 2, shop: true }, { rest: 0.8, towns: 1, shop: false }]);
  for (const r of results) {
    console.log(`\nDawdles ${r.rest} s${r.tools.includes(':0,"paws":0') ? ', buys nothing' : ''}. Finished (minute): ${r.done}\n  towns after ${r.minutes.join(', ')} min; helpers laid ${r.helped}%; ${r.finds} finds; ${r.homes} times lost; ${r.rosettes.length} rosettes; ${r.crumbs} crumbs left\n  ${r.tools}`);
  }
  check(results[0].finds === 40, 'Four seasons do not bring all lost things');
  check(results[0].rosettes.includes('year'), 'Four seasons bring no rosette');
  console.log('\nAll good.');
}
