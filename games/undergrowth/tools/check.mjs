// Checks the garden: that every place can be reached, with the right skill and not without it, and that saves hold.
// Usage, from the root: node games/undergrowth/tools/check.mjs          everything (see CLAUDE.md for how long it takes)
//                       node games/undergrowth/tools/check.mjs map     only draws the map as text
//                       node games/undergrowth/tools/check.mjs route   also writes tools/route.json, a whole game as key presses
// It tries out the real movement: from every place the beetle can rest, every sort of walk, jump, climb, flight and dig.
import { writeFileSync } from 'node:fs';
import { check, loadRules, same, spread, worker } from '../../../shared/tools/rules.mjs';

const rules = loadRules(import.meta.url, '../../../shared/basics.js', '../map.js', '../sim.js');
const { W, H, tileAt, move, harmAt, newBody, draftAt, Sim, LOST, LAMPS, FOLK, THINGS, DEW, GIFTS, SUMMIT, START, DRAFTS } = rules;
const TALL = 0.62;

// ---- every way to move ---- A plan gives the input for frame `n`, and null when it is done: the rest is waiting for the beetle to rest.
const go = (x, y, jump = false) => ({ x, y, jump });
const PLANS = { ground: [], cling: [], soil: [] };
for (const x of [-1, 1]) {
  PLANS.ground.push(n => (n < 9 ? go(x, 0) : null), n => (n < 34 ? go(x, 0) : null));
  for (const hold of [3, 40]) for (const walk of [12, 26, 70]) PLANS.ground.push(n => (n < walk ? go(x, 0, n < hold) : null));
  PLANS.ground.push(n => (n < 50 ? go(n < 16 ? 0 : x, 0, n < 40) : null), n => (n < 60 ? go(n < 22 ? -x : x, 0, n < 40) : null));
  PLANS.cling.push(n => (n < 60 ? go(x, 0, n < 30) : null), n => (n < 60 ? go(n < 12 ? -x : x, 0, n < 30) : null), n => (n < 10 ? go(x, 0) : null));
  PLANS.soil.push(n => (n < 12 ? go(x, 0) : null), n => (n < 50 ? go(x, 1, n < 30) : null));
}
PLANS.ground.push(n => (n < 40 ? go(0, 0, true) : null), n => (n < 12 ? go(0, -1) : null), n => (n < 24 ? go(0, 1, true) : null));
PLANS.cling.push(n => (n < 12 ? go(0, 1) : null), n => (n < 12 ? go(0, -1) : null), n => (n < 2 ? go(0, 0, true) : null));
PLANS.soil.push(n => (n < 12 ? go(0, 1) : null), n => (n < 12 ? go(0, -1) : null), n => (n < 30 ? go(0, 1, true) : null));
// Flights: off one way, and then on, back, or down. In warm air, up as far as it goes and then off to either side.
const FLIGHTS = [];
for (const x of [-1, 1]) {
  for (const t of [30, 60, 100, 170, 500]) FLIGHTS.push(n => (n < t ? go(x, 0, true) : null));
  for (const t of [30, 70, 130]) FLIGHTS.push(n => (n < 260 ? go(n < t ? x : -x, 0, true) : null));
  for (const out of [-1, 1]) for (const rise of [60, 190]) for (const far of [22, 50, 400]) FLIGHTS.push((n, b, memo) => {
    if (memo.at === undefined && draftAt(b.x, b.y + 0.3) && Math.abs(b.x - (draftAt(b.x, b.y + 0.3).x0 + draftAt(b.x, b.y + 0.3).x1) / 2) < 0.8) memo.at = n;
    if (memo.at === undefined) return n < 200 ? go(x, 0, true) : null;
    return n < memo.at + rise ? go(0, 0, true) : n < memo.at + rise + far ? go(out, 0, true) : null;
  });
}
const WAIT = go(0, 0);
// Plays one plan from a body at rest. Gives the body at rest again, or null if it came to harm. `seen` hears of every place passed.
function play(start, plan, skills, seen, tape) {
  const b = { ...start }, memo = {};
  let still = 0;
  for (let n = 0; n < 900; n++) {
    const input = (still === 0 && plan(n, b, memo)) || (still = still || 1, WAIT);
    move(b, input, skills);
    tape?.push(input.x, input.y, input.jump ? 1 : 0);
    if (harmAt(b)) return null;
    seen(b);
    if (still) {
      const rest = b.vx === 0 && b.vy === 0 && (b.ground || b.cling || b.soil) && !b.early;
      still = rest ? still + 1 : 1;
      if (still > 8) return { body: b, frames: n + 1 };
    }
  }
  return null;
}
const modeOf = b => (b.soil ? 'soil' : b.cling ? 'cling' : 'ground');
const keyOf = b => `${modeOf(b)[0]}${b.cling}${Math.floor(b.x * (b.soil ? 1 : 1.4))},${Math.round(b.y)}`;

// Everywhere that can be reached from `from` with these skills. Quickest ways first, so that a way is also a good one.
const TARGETS = [
  ...LOST.map(t => ({ ...t, far: 1, up: 0.4 })), ...DEW.map(t => ({ ...t, id: `d${t.id}`, far: 0.85, up: 0 })), ...LAMPS.map(t => ({ ...t, id: `lamp ${t.id}`, far: 1.1, up: 0.5 })),
  ...FOLK.map(t => ({ ...t, id: `folk ${t.id}`, far: 1.9, up: 0.5 })), ...THINGS.map(t => ({ ...t, id: `thing ${t.id}`, far: 1, up: 0.4 })), { id: 'sun', ...SUMMIT, far: 0.8, up: 0.31 },
];
const near = new Map();
for (const t of TARGETS) for (let x = Math.floor(t.x) - 3; x <= t.x + 3; x++) for (let y = Math.floor(t.y) - 3; y <= t.y + 3; y++) { const k = y * W + x; near.set(k, [...(near.get(k) ?? []), t]); }
function explore({ from, skills, want, quick }) {
  const first = Object.assign(newBody(from.x, from.y), { ground: true }), nodes = new Map(), found = {}, lanes = [];
  const add = (body, time, parent, plan) => {
    const key = keyOf(body), old = nodes.get(key);
    if (old && old.time <= time) return;
    if (old?.done) return;
    nodes.set(key, { key, body, time, parent, plan });
    (lanes[Math.floor(time / 20)] ??= []).push(nodes.get(key));
  };
  add(first, 0, null, null);
  for (let lane = 0; lane < lanes.length; lane++) for (let i = 0; i < (lanes[lane]?.length ?? 0); i++) {
    const node = lanes[lane][i];
    if (node.done || nodes.get(node.key) !== node) continue;
    node.done = true;
    const mode = modeOf(node.body), plans = [...PLANS[mode], ...(skills.glide && mode !== 'soil' ? FLIGHTS : [])];
    for (const plan of plans) {
      let n = 0;
      const end = play(node.body, plan, skills, b => {
        n++;
        for (const t of near.get(Math.floor(b.y) * W + Math.floor(b.x)) ?? []) {
          if (found[t.id] && found[t.id].time <= node.time + n) continue;
          if (Math.abs(t.x - b.x) < t.far && Math.abs(t.y + t.up - b.y - TALL / 2) < t.far && (t.id !== 'sun' || b.ground)) found[t.id] = { time: node.time + n, node, plan, x: b.x, y: b.y };
        }
      });
      if (end) add(end.body, node.time + end.frames, node, plan);
    }
    if (quick && found[want]) break;
  }
  const way = id => {
    const list = [], hit = found[id];
    if (!hit) return null;
    for (let node = hit.node, plan = hit.plan; node; plan = node.plan, node = node.parent) list.unshift([node.body, plan]);
    return list.flatMap(([body, plan]) => { const tape = []; play(body, plan, skills, () => {}, tape); return tape; });
  };
  return { found: Object.fromEntries(Object.entries(found).map(([id, f]) => [id, f.time])), places: nodes.size, way: want && way(want), nodes };
}
const all = list => Object.fromEntries(list.map(id => [id, true]));
const job = ({ from, skills, want }) => { const { found, places, way } = explore({ from, skills: all(skills), want }); return { found, places, way }; };

if (worker) worker(job);
else {
  const mode = process.argv[2];
  if (mode === 'map') {
    const marks = new Map();
    for (const [list, c] of [[LOST, 'o'], [LAMPS, '!'], [FOLK, '@'], [THINGS, '?']]) for (const t of list) marks.set(`${Math.floor(t.x)},${t.y}`, c);
    for (let y = H - 1; y >= 0; y--) console.log(String(y).padStart(3), Array.from({ length: W }, (_, x) => marks.get(`${x},${y}`) ?? (tileAt(x, y) === '.' ? (draftAt(x + 0.5, y + 0.5) ? "'" : ' ') : tileAt(x, y))).join('').trimEnd());
    process.exit();
  }
  // ---- the map makes sense ----
  check(new Set(DEW.map(d => d.id)).size === DEW.length, 'Two drops of dew are in one place');
  for (const [list, what] of [[LOST, 'ladybird'], [LAMPS, 'lamp'], [FOLK, 'neighbour'], [THINGS, 'thing'], [DEW, 'drop']]) {
    for (const t of list) check('.'.includes(tileAt(t.x, t.y + 0.1)) || (what === 'drop' && tileAt(t.x, t.y) === ':'), `The ${what} ${t.id} is inside something`);
    if (what !== 'drop') for (const t of list) check(!'.~^'.includes(tileAt(t.x, t.y - 0.5)), `The ${what} ${t.id} stands on nothing`);
  }
  check(LOST.length === 30 && DEW.length >= 200, `There are ${LOST.length} ladybirds and ${DEW.length} drops`);

  // ---- what each skill opens ---- From home, and from wherever somebody may have gone with more skills: every lamp.
  const SETS = [[], ['climb'], ['climb', 'glide'], ['climb', 'glide', 'dig']], lampOf = id => LAMPS.find(l => l.id === id);
  const legs = [[START, [], 'folk spider'], [lampOf('den'), ['climb'], 'folk moth'], [lampOf('top'), ['climb', 'glide'], 'folk mole'], [lampOf('corner'), ['climb', 'glide', 'dig'], 'sun']];
  const begun = Date.now(), results = await spread(import.meta.url, [...SETS.map(skills => ({ from: START, skills })), ...legs.map(([from, skills, want]) => ({ from, skills, want }))]);
  const reach = results.slice(0, 4).map(r => r.found), ways = results.slice(4);
  results.slice(0, 4).forEach((r, i) => console.log(`${(SETS[i].join(', ') || 'no skill').padEnd(18)} ${String(r.places).padStart(5)} places, ${LOST.filter(l => r.found[l.id]).length} ladybirds, ${DEW.filter(d => r.found[`d${d.id}`]).length} dew, lamps: ${LAMPS.filter(l => r.found[`lamp ${l.id}`]).map(l => l.id).join(' ')}`));
  for (const t of LOST) console.log(`  ${t.id} ${t.area.padEnd(7)} needs ${SETS.find((_, i) => reach[i][t.id])?.at(-1) ?? 'nothing'}${reach[3][t.id] ? '' : '  CANNOT BE REACHED'}`);
  const missing = TARGETS.filter(t => !reach[3][t.id]).map(t => t.id);
  const wants = { 'folk spider': 0, 'folk moth': 1, 'folk mole': 2, sun: 3 }, wrong = [];
  for (const [id, set] of Object.entries(wants)) { if (!reach[set][id]) wrong.push(`${id} cannot be reached in time`); if (set && reach[set - 1][id]) wrong.push(`${id} can be reached too early`); }
  ways.forEach((w, i) => { if (!w.way) wrong.push(`There is no way from a lamp to ${legs[i][2]}`); });
  console.log(`Tried out in ${((Date.now() - begun) / 1000).toFixed(0)} s`);
  check(!missing.length, `Cannot be reached with every skill: ${missing.join(', ')}`);
  check(!wrong.length, wrong.join('. '));
  check(LOST.filter(l => reach[0][l.id]).length >= 4, 'There is too little to find at the start');

  // ---- a whole game, played by the real rules ---- Each way starts from rest at the lamp beside the one who gave the last skill.
  const sim = new Sim(), tape = [];
  const feed = list => { for (let i = 0; i < list.length; i += 3) { sim.input = { x: list[i], y: list[i + 1], jump: !!list[i + 2] }; sim.step(); } };
  ways.forEach((w, i) => {
    const [from, , want] = legs[i];
    if (i) { check(sim.lamps.has(from.id) || from === START, `The way to ${want} starts at the lamp ${from.id}, which is not lit`); sim.goTo(from.id); }
    feed(w.way);
    for (let n = 0; n < 60; n++) { sim.input = WAIT; sim.step(); }
    tape.push({ lamp: from.id, want, keys: w.way });
    console.log(`${want.padEnd(12)} ${(w.way.length / 180).toFixed(0).padStart(4)} s at best`);
  });
  const asks = new Sim(), asked = [];
  for (const skill of ['climb', 'glide', 'dig']) { asked.push(asks.goal.id); check(asks.goal.x > 0, `The map has no star for ${skill}`); asks.skills[skill] = true; }
  asked.push(asks.goal.id);
  check(asked.join() === 'climb,glide,dig,sun', `The map tells the wrong thing to do next: ${asked}`);
  check(sim.skills.climb && sim.skills.glide && sim.skills.dig && sim.sun, 'A whole game does not end with the sun');
  check(sim.events.some(e => e.type === 'sun'), 'Nobody hears of the sun');
  if (mode === 'route') { writeFileSync(new URL('route.json', import.meta.url), JSON.stringify(tape)); console.log('Wrote tools/route.json'); }

  // ---- saves ----
  const kept = JSON.parse(JSON.stringify(sim.save())), again = new Sim(kept);
  check(same(again.save(), sim.save()), 'A save changes when it is read');
  for (const bad of [null, 7, 'x', [], {}, { skills: 'climb', lost: 5, dew: {}, lamps: [null, 'nowhere'], lamp: 'pot', seen: 'zz', time: -4, shell: 'gold', hat: 'crown', told: [{}, 'A b'] }, { skills: ['fly', '__proto__'], lost: ['b1', 'b1', 'zz'], lamp: '__proto__', shell: 'constructor', sun: 1 }]) {
    const s = new Sim(bad);
    for (let n = 0; n < 200; n++) { s.input = { x: 1, y: 0, jump: n % 50 < 20 }; s.step(); }
    check(s.lamp === 'home' && s.shell === 'leaf' && s.hat === 'none' && !s.sun && Number.isFinite(s.body.x), `A broken save is taken: ${JSON.stringify(bad)}`);
  }
  // Water and thorns only bring the beetle back.
  const wet = new Sim({ lamps: ['shore'], lamp: 'shore' });
  for (let n = 0; n < 400; n++) { wet.input = { x: 1, y: 0, jump: false }; wet.step(); }
  check(wet.events.some(e => e.type === 'splash') && wet.events.some(e => e.type === 'back'), 'The pond does not bring the beetle back');
  console.log(`All is well: ${LOST.length} ladybirds, ${DEW.length} drops of dew, ${LAMPS.length} lamps.`);
}
