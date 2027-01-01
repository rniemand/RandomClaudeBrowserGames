// Checks the rules and saves of Rest in Paint, then plays it with simulated players of different skill.
// Usage: node games/rest-in-paint/tools/balance.mjs [games per kind of player, 2 if left out]
import { check, loadRules, spread, worker } from '../../../shared/tools/rules.mjs';

const R = loadRules(import.meta.url, '../../../shared/basics.js', '../../../shared/random.js', '../sim.js');
const { Sim, UPS, GUNS, PERKS, SUNS, KINDS, SOLIDS, SPRINKLERS, BLOCKED, GRID, cellAt, dice } = R;
const DT = 1 / 30;

// off: how badly they aim, in radians. slow: seconds to settle on a new zombie. minutes: how long they play, shop time included.
const PLAYERS = {
  child: { off: 0.07, slow: 0.7, heads: 0.1, kite: 0.5, assist: 0.05, mood: 'gentle', minutes: 150 },
  usual: { off: 0.035, slow: 0.4, heads: 0.3, kite: 0.8, assist: 0.03, mood: 'usual', minutes: 200 },
  keen: { off: 0.014, slow: 0.22, heads: 0.7, kite: 1, assist: 0.014, mood: 'usual', minutes: 200 },
};

// One wave, or until the hearts are gone.
function fight(sim, p, fraction) {
  sim.start();
  let target = null, settle = 0, wobble = 0, wx = 0, wy = 0, side = 1, seconds = 0, bombIn = 3;
  while (sim.phase === 'fight') {
    if ((seconds += DT) > 600) throw new Error(`Wave ${sim.wave} never ends: ${JSON.stringify(sim.zombies.map(z => [z.kind, z.state, z.x.toFixed(1), z.z.toFixed(1)]))}`);
    const { me } = sim, up = sim.zombies.filter(z => z.state !== 'down' && (z.state !== 'rise' || z.t > 1));
    const far = z => Math.hypot(z.x - me.x, z.z - me.z);
    const near = up.sort((a, b) => far(a) - far(b))[0];
    const seen = up.find(z => far(z) < 34 && sim.clear(me.x, me.z, z.x, z.z, 1.4));
    if (seen !== target && (!target || target.state === 'down' || !seen || far(seen) < far(target) - 1.5)) { target = seen; settle = p.slow; }
    if ((wobble -= DT) <= 0) { wobble = 0.35; wx = (fraction() + fraction() - 1) * p.off; wy = (fraction() + fraction() - 1) * p.off * 0.7; if (fraction() < 0.1) side = -side; }
    sim.input.fire = false;
    if (target) {
      const d = far(target), up = target.scale * (sim.time % 1 < p.heads && target.kind !== 'bucket' ? 1.62 : 1.1);
      me.yaw = Math.atan2(-(target.x - me.x), -(target.z - me.z)) + wx;
      me.pitch = Math.atan2(up - me.y - 1.62, d) + wy;
      if ((settle -= DT) <= 0) sim.input.fire = true;
      if ((bombIn -= DT) <= 0 && sim.bombs && d < 13 && up.length !== 0 && sim.zombies.filter(z => Math.hypot(z.x - target.x, z.z - target.z) < 3).length > 2) { sim.bomb(); bombIn = 2; }
    }
    // Back away from what is near, and round the street rather than into a corner.
    sim.input.forward = sim.input.side = 0;
    if (near && far(near) < 7 && fraction() < p.kite) {
      let ax = 0, az = 0;
      for (const z of up) if (far(z) < 9) { const d = far(z) || 1; ax += (me.x - z.x) / d ** 2; az += (me.z - z.z) / d ** 2; }
      const l = Math.hypot(ax, az) || 1;
      ax = ax / l + side * -az / l * 0.7 - me.x / 14; az = az / l + side * ax / l * 0.7 - (me.z + 10) / 26;
      const s = Math.sin(me.yaw), c = Math.cos(me.yaw);
      sim.input.forward = -s * ax - c * az; sim.input.side = c * ax - s * az;
    } else if (!target && near) sim.input.forward = me.z > -20 ? 0.6 : 0;
    sim.step(DT);
    sim.events.length = 0;
    check(Number.isFinite(sim.coins) && Number.isFinite(me.x + me.y + me.z) && Math.abs(me.x) <= 11.6, 'The player or the coins broke');
  }
  return seconds;
}

function shop(sim) {
  while (sim.gift) sim.choose(['twin', 'bounce', 'lucky', 'bull', 'splash'].find(id => sim.gift.includes(id)) ?? sim.gift[0]);
  let n = 0;
  for (;;) {
    // Saves up for a blaster that is nearly affordable, else buys the cheapest thing, with a liking for power.
    const gun = GUNS.find(g => !sim.guns.includes(g.id));
    if (gun && sim.canBuy(gun.id)) { sim.buy(gun.id); n++; continue; }
    const spare = gun && gun.cost < sim.coins * 2.2 ? 0 : sim.coins;
    const id = Object.keys(UPS).filter(u => sim.cost(u) <= spare).sort((a, b) => sim.cost(a) * (a === 'power' ? 0.35 : 1) - sim.cost(b) * (b === 'power' ? 0.35 : 1))[0];
    if (!id) return n;
    sim.buy(id);
    n++;
  }
}
const spendSuns = sim => {
  for (;;) {
    const id = Object.keys(SUNS).filter(s => sim.sunCost(s) <= sim.suns).sort((a, b) => sim.sunCost(a) - sim.sunCost(b))[0];
    if (!id) return;
    sim.buySun(id);
  }
};

function play({ who, seed }) {
  const p = PLAYERS[who], { fraction } = dice(seed), sim = new Sim({ mood: p.mood }, fraction);
  sim.assist = p.assist;
  let time = 0, fails = 0, row = 0, waves = 0, spent = 0, first = 0, empty = 0;
  const log = [], runs = [], early = [];
  while (time < p.minutes * 60 && !sim.won) {
    const wave = sim.wave, s = fight(sim, p, fraction) + 15;
    time += s;
    spent += s;
    waves++;
    if (sim.phase === 'down') { fails++; row++; } else { row = 0; if (!sim.dawns) early.push(`${wave}:${Math.round(s - 15)}s`); }
    sim.gun = sim.guns.at(-1);
    if (!shop(sim)) empty++;
    spendSuns(sim);
    // Goes for dawn when stuck.
    if (row >= 2 && sim.dawnSuns) {
      first ||= time / 60;
      runs.push(`w${sim.top} ${Math.round(spent / 60)}m +${sim.dawnSuns}`);
      sim.dawn();
      spendSuns(sim);
      row = spent = 0;
    }
    log.push(wave);
  }
  return { who, minutes: time / 60, best: sim.best, won: sim.won, fails, waves, runs, first, empty, early, guns: sim.guns.length, medals: sim.medals.length, stats: sim.stats, ever: sim.ever, ups: sim.ups };
}

function checks() {
  const run = (s, seconds, each) => { for (let i = 0; i < seconds / DT; i++) { s.step(DT); each?.(s); } };
  // Everywhere a zombie can come from leads to the player.
  const s = new Sim({ wave: 7 }, dice(1).fraction);
  s.start();
  for (const [x, z] of [[-9, -48], [9, -54], [0, -50], [-19, -31], [19, -9], [-11, 9], [11, -42]]) check(s.flow[cellAt(x, z)] < 1e9 && !BLOCKED[cellAt(x, z)], `There is no way from ${x}, ${z}`);
  // A player who stands still gets hugged, loses the wave and nothing else.
  s.coins = 500;
  s.me.safe = 0;
  run(s, 180);
  check(s.phase === 'down' && s.wave === 7 && s.coins >= 500 && s.tired === 1, 'Standing still should lose the wave and keep the coins');
  s.start();
  check(s.phase === 'fight' && s.me.hearts === s.maxHearts, 'The wave cannot be tried again');
  // Aim: a shot at a zombie hits it, on the head and on the body.
  for (const [up, head] of [[1.62, true], [1, false]]) {
    const a = new Sim({}, dice(3).fraction);
    a.assist = 0;
    a.start();
    a.toCome = [];
    const z = a.spawn('walker', [0, -13]);
    Object.assign(z, { state: 'walk', speed: 0 });
    a.me.x = a.me.yaw = 0;
    a.me.pitch = Math.atan2(up * z.scale - 1.62, 12);
    a.input.fire = true;
    a.step(DT);
    a.input.fire = false;
    let hit = null;
    run(a, 0.5, () => { hit ??= a.events.find(e => e.type === 'hit'); });
    check(hit && hit.head === head, `A shot at ${up} m went wrong`);
  }
  // Buckets keep paint off the head until they are knocked off.
  const b = new Sim({ wave: 4 }, dice(4).fraction);
  b.start();
  const z = b.spawn('bucket', [0, 0]), hp = z.hp;
  b.hurt(z, 1, { head: true });
  check(z.hp === hp && z.hat > 0, 'The bucket does nothing');
  b.hurt(z, 1e9, { head: true });
  check(z.hp === hp && z.hat <= 0 && b.stats.buckets === 1, 'The bucket does not come off');
  // Paint bombs, and the medal for them.
  for (let i = 0; i < 5; i++) b.spawn('walker', [i * 0.3, -3]).state = 'walk';
  b.splosh(0.6, 0, -3, 4, 1e6, 0, true);
  b.praise();
  check(b.stats.bombed >= 5 && b.medals.includes('bomb'), 'A bomb did not count');
  // Every blaster and every boss works.
  for (const g of GUNS) {
    const a = new Sim({ guns: GUNS.map(o => o.id), gun: g.id, wave: 5 }, dice(5).fraction);
    a.start();
    a.toCome = [];
    const boss = a.spawn('boss', [0, -10]);
    boss.state = 'walk';
    a.me.x = a.me.yaw = 0;
    a.input.fire = true;
    run(a, 4);
    check(boss.hp < boss.max, `${g.name} cannot hit a boss`);
  }
  for (const wave of [5, 10, 15, 20, 45]) {
    const a = new Sim({ wave }, dice(wave).fraction), seen = new Set();
    a.start();
    a.toCome = [];
    a.me.z = 6;
    const boss = a.spawn('boss', [0, -30]);
    // Sent back whenever it gets near, so that it has the room for all it can do.
    run(a, 60, () => { a.me.hearts = 4; if (Math.hypot(boss.x - a.me.x, boss.z - a.me.z) < 4) Object.assign(boss, { x: 3, z: -8 }); for (const e of a.events) if (e.type === 'warn') seen.add(e.what); a.events.length = 0; });
    check(seen.size >= (wave > 15 ? 2 : 1), `The boss of wave ${wave} does nothing`);
  }
  // Presents, dawn, and what stays after it.
  const d = new Sim({ wave: 15, top: 16, coins: 1e6, guns: ['rattler', 'spreader'], ever: { keep: 1, early: 2 }, ups: { power: 9 }, perks: { twin: 2 } }, dice(6).fraction);
  const suns = d.dawnSuns;
  check(suns > 0 && d.dawn() === suns && d.suns >= suns && d.wave === 7 && d.ups.power === 0 && !d.perks.twin && d.guns.join() === 'dabber,rattler' && d.coins > 0 && d.best === 16, 'Dawn went wrong');
  check(new Sim({ wave: 10 }).dawn() === 0, 'Dawn comes too early');
  // Saves.
  const data = JSON.parse(JSON.stringify(d.save()));
  check(JSON.stringify(new Sim(data).save()) === JSON.stringify(data), 'A save changes when it is loaded');
  for (const bad of [{ wave: 'x', coins: -5, ups: 7, guns: {}, gun: 'constructor', mood: 'toString', gift: ['nothing'], medals: 3 }, { wave: NaN, coins: 1e999, ups: { power: 1e9 }, perks: { twin: 99 }, stats: null, suns: 'many', won: 1 }]) {
    const t = new Sim(bad, dice(7).fraction);
    t.start();
    run(t, 3);
    check(t.wave === 1 && Number.isFinite(t.coins) && !t.won && t.ups.power <= UPS.power.max && t.perks.twin <= PERKS.twin.max && Number.isFinite(t.strength), 'A damaged save got through');
  }
  // Nobody walks through walls, and jumping on things works.
  const w = new Sim({}, dice(8).fraction), { fraction } = dice(9);
  for (let i = 0; i < 20000; i++) {
    if (i % 50 === 0) { w.me.yaw = fraction() * 6.28; w.jump(); }
    w.input.forward = 1;
    w.step(DT);
    check(!SOLIDS.some(o => w.me.y < o.h - 0.06 && touchesIn(o, w.me)), `The player is inside something at ${w.me.x}, ${w.me.z}`);
  }
  // Sprinklers can hit what comes near.
  for (let i = 0; i < 3; i++) {
    const a = new Sim({ ever: { sprinkler: 3 } }, dice(10).fraction);
    a.start();
    a.toCome = ['walker'];
    a.spawnIn = 99;
    const from = SPRINKLERS[i], q = a.spawn('walker', [from.x + 3.4 * (from.x > 0 ? -1 : 1), from.z + 3]);
    q.state = 'walk';
    run(a, 3);
    check(q.paint > 0, `Sprinkler ${i} never hits`);
  }
  check(Object.keys(KINDS).length === 6 && GRID.w * GRID.d === BLOCKED.length, 'Tables are out of step');
}
const touchesIn = (o, p) => Math.abs(p.x - o.x) < o.w / 2 + 0.2 && Math.abs(p.z - o.z) < o.d / 2 + 0.2;

if (worker) worker(play);
else {
  checks();
  console.log('Rules and saves are fine.');
  const each = Number(process.argv[2]) || 2;
  const results = await spread(import.meta.url, Object.keys(PLAYERS).flatMap(who => Array.from({ length: each }, (_, i) => ({ who, seed: i + 1 }))));
  for (const r of results) {
    console.log(`\n${r.who}: ${r.won ? 'cleared wave 50' : `best wave ${r.best}`} after ${r.minutes.toFixed(0)} min. ${r.waves} waves, ${r.fails} lost, ${r.empty} times nothing to buy. First dawn at ${r.first.toFixed(0)} min. Medals ${r.medals}`);
    console.log(`  runs: ${r.runs.join(', ')}`);
    console.log(`  first run: ${r.early.slice(0, 16).join(' ')}`);
    console.log(`  suns: ${JSON.stringify(r.ever)}  coins: ${JSON.stringify(r.ups)}`);
  }
}
