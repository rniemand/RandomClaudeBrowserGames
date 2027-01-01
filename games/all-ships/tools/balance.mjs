// Checks the table and the rules, then lets simulated players play. Usage, from the root:
//   node games/all-ships/tools/balance.mjs [games per player]
import { check, loadRules, spread, worker } from '../../../shared/tools/rules.mjs';

const { Game, SHIPS, SHIP_IDS, SHOTS, BUOYS, BALL, STEP, TABLE, flipperTip } = loadRules(import.meta.url, '../../../shared/basics.js', '../../../shared/random.js', '../sim.js');

// `late` is how badly a player times a flip, in seconds. `wild` is how often they flip without looking where it will go.
const PLAYERS = {
  Beginner: { late: 0.06, wild: 0.7 },
  Regular: { late: 0.03, wild: 0.35 },
  Keeper: { late: 0.012, wild: 0.1 },
};

// How far along a flipper a ball should be for each shot, from aims().
function aims() {
  const found = {};
  for (let side = 0; side < 2; side++) for (let along = 0.2; along <= 1.02; along += 0.01) {
    const shot = tryShot(side, along);
    if (shot) (found[`${side} ${shot}`] ??= []).push(along);
  }
  return found;
}
// Rolls a ball down from the inner lane, flips when it is `along` the flipper, and tells what it hits first.
function tryShot(side, along) {
  const g = new Game(1);
  g.queue = 0;
  g.balls = [{ x: side ? 432 : 72, y: 700, vx: 0, vy: 60, on: null, still: 0, sx: 0, sy: 0 }];
  const b = g.balls[0];
  let held = 0;
  for (let t = 0; t < 4; t += STEP) {
    if (alongOf(g, side, b) >= along && b.y > 800) g.hold(side, true);
    if (g.flippers[side].held) held += STEP;
    g.step(STEP);
    const e = g.events.find(e => [...SHOTS, 'rock', 'horn', 'buoy'].includes(e.type));
    if (e) return e.type;
    if (held > 0.3 && b.y > 700) return null;
    if (!g.balls.length) return null;
  }
  return null;
}
function alongOf(g, side, b) {
  const f = g.flippers[side];
  const tip = flipperTip(f);
  const ux = tip.x - f.x;
  const uy = tip.y - f.y;
  return ((b.x - f.x) * ux + (b.y - f.y) * uy) / (ux * ux + uy * uy);
}

function playGame(seed, { late, wild }, aim) {
  const g = new Game(seed);
  let r = seed * 7919 + 1;
  const rnd = () => ((r = (r * 48271) % 2147483647) / 2147483647);
  const plan = [null, null];
  const counts = {};
  const stats = { unstuck: [], spots: [] };
  let quiet = 0;
  let charge = 0;
  for (let n = 0; !g.over && g.time < 3600; n++) {
    g.step(STEP);
    for (const e of g.events) {
      counts[e.type] = (counts[e.type] ?? 0) + 1;
      if (e.type === 'drain') counts[e.x < 60 ? 'left' : e.x > 444 ? 'right' : 'middle'] = (counts[e.x < 60 ? 'left' : e.x > 444 ? 'right' : 'middle'] ?? 0) + 1;
      if (e.type === 'unstuck') stats.unstuck.push([Math.round(e.x), Math.round(e.y)]);
    }
    g.events.length = 0;
    if (n % 5) continue;
    for (const b of g.balls) check(b.x > 0 && b.x < TABLE.w && b.y > 0 && Number.isFinite(b.vx + b.vy), `Seed ${seed}: a ball left the table at ${b.x}, ${b.y}`);
    if (g.waiting && !g.auto) {
      if (g.charge === null) {
        g.pull();
        charge = 0.3 + rnd() * 0.7;
      } else if (g.charge >= charge) g.release();
    }
    quiet = g.live ? 0 : quiet + STEP * 5;
    check(quiet < 20, `Seed ${seed}: nothing moved for 20 seconds`);
    for (const side of [0, 1]) {
      const p = plan[side];
      if (p) {
        if (g.time >= p.at && !p.down) {
          g.hold(side, true);
          p.down = true;
        }
        if (g.time >= p.at + 0.16) {
          g.hold(side, false);
          if (g.time >= p.at + 0.3) plan[side] = null;
        }
        continue;
      }
      const b = g.balls.find(b => !b.on && b.y > 785 && b.y < 880 && b.vy > -100 && alongOf(g, side, b) > 0.05 && alongOf(g, side, b) < 1.15);
      if (!b) continue;
      const along = alongOf(g, side, b);
      const near = b.y - (g.flippers[side].y + (flipperTip(g.flippers[side]).y - g.flippers[side].y) * along) > -34;
      if (!near) continue;
      b.want ??= (() => {
        const wanted = [...SHOTS, 'rock', 'horn', 'buoy'].filter(s => (g.task ? g.wants(s) : s === 'door') && aim[`${side} ${s}`]);
        const list = wanted.length && rnd() > wild ? aim[`${side} ${wanted[Math.floor(rnd() * wanted.length)]}`] : null;
        return list ? list[Math.floor(list.length / 2)] : 0.3 + rnd() * 0.65;
      })();
      if (along >= b.want) {
        plan[side] = { at: g.time + rnd() * late };
        for (const each of g.balls) delete each.want;
      }
    }
  }
  check(g.over, `Seed ${seed}: the game did not end within an hour`);
  return { score: g.score, time: g.time, ships: g.brought, counts, stats };
}

const job = ({ name, from, to, aim }) => {
  const out = [];
  for (let seed = from; seed < to; seed++) out.push(playGame(seed, PLAYERS[name], aim));
  return out;
};

function rules() {
  // Every ship can be brought home by its own shots, and only by them.
  for (const id of SHIP_IDS) {
    const g = new Game(3);
    g.start(id);
    g.hit('sling');
    check(g.task.left === SHIPS[id].need, `${id}: a slingshot counts`);
    for (let i = 0; g.task && i < 500; i++) g.hit([...SHIPS[id].wants].find(s => g.wants(s)));
    check(!g.task && g.brought[0] === id, `${id} cannot be brought home`);
  }
  const g = new Game(4);
  for (let i = 0; i < 8; i++) {
    g.start(SHIP_IDS[g.pick]);
    g.bringHome();
    if (i === 3) check(g.lampReady, 'Four ships do not ready the lamp');
  }
  check(new Set(g.brought).size === 8 && !g.home.length, 'Eight ships are not eight different ones');
  check(g.extra === 1, 'There should be one extra ball');
  // Tilting stops the flippers and the scoring.
  const t = new Game(5);
  t.balls = [{ x: 250, y: 600, vx: 0, vy: 0, on: null, still: 0, sx: 0, sy: 0 }];
  for (let i = 0; i < 4; i++) t.nudge();
  check(t.tilted, 'Four nudges at once do not tilt');
  const before = t.score;
  t.hit('stairs');
  check(t.score === before, 'A tilted table still scores');
  // A ball let go anywhere comes back down.
  const stuck = {};
  for (let i = 0; i < 1500; i++) {
    const s = new Game(i + 1);
    s.queue = 0;
    s.saver = 0;
    s.walls = [false, false];
    s.balls = [{ x: 30 + ((i * 37) % 445), y: 60 + ((i * 61) % 640), vx: ((i * 13) % 300) - 150, vy: 0, on: null, still: 0, sx: 0, sy: 0 }];
    const b = s.balls[0];
    if (BUOYS.some(u => Math.hypot(b.x - u.x, b.y - u.y) < u.r + BALL)) continue;
    for (let k = 0; k < 60 / STEP && s.balls.length; k++) s.step(STEP);
    check(!s.balls.length, `A ball from ${b.x}, ${b.y} never came down`);
    for (const e of s.events) if (e.type === 'unstuck') stuck[`${Math.round(e.x / 10) * 10},${Math.round(e.y / 10) * 10}`] = (stuck[`${Math.round(e.x / 10) * 10},${Math.round(e.y / 10) * 10}`] ?? 0) + 1;
  }
  console.log('Balls that needed a push, by place, of 1500:', stuck);
  // Launching: which lane does each strength reach?
  const lanes = [];
  for (let p = 0; p <= 1.001; p += 0.05) {
    const s = new Game(9);
    for (let k = 0; k < 600; k++) s.step(STEP);
    s.launch(p);
    let got = '-';
    for (let k = 0; k < 6 / STEP && got === '-'; k++) {
      s.step(STEP);
      const e = s.events.find(e => ['lane', 'buoy'].includes(e.type));
      if (e) got = e.type === 'lane' ? 'LAMP'[e.i] : 'buoy';
      else if (s.waiting) got = 'back';
    }
    lanes.push(got);
  }
  console.log('Launch strength 0 to 1:', lanes.join(' '));
  for (const l of 'LAMP') check(lanes.includes(l), `No launch reaches lane ${l}`);
}

if (worker) worker(job);
else {
  rules();
  const aim = aims();
  console.log('Where on the flipper each shot is made (0 the pivot, 1 the tip):');
  for (const [k, v] of Object.entries(aim)) console.log(`  ${k.replace('0 ', 'left  ').replace('1 ', 'right ')}: ${v[0].toFixed(2)}-${v.at(-1).toFixed(2)}, ${v.length} of 83`);
  for (const s of SHOTS) check(aim[`0 ${s}`] || aim[`1 ${s}`], `Neither flipper can hit ${s}`);
  const games = Number(process.argv[2]) || 160;
  const lanes = 8;
  const jobs = Object.keys(PLAYERS).flatMap(name => Array.from({ length: lanes }, (_, i) => ({ name, aim, from: 1 + (i * games) / lanes, to: 1 + ((i + 1) * games) / lanes })));
  const results = await spread(import.meta.url, jobs);
  for (const name of Object.keys(PLAYERS)) {
    const all = results.filter((_, i) => jobs[i].name === name).flat();
    const sorted = all.map(g => g.score).sort((a, b) => a - b);
    const mean = f => all.reduce((s, g) => s + f(g), 0) / all.length;
    const at = q => sorted[Math.floor(q * (sorted.length - 1))].toLocaleString('en');
    console.log(`\n${name}: score ${at(0.1)} / ${at(0.5)} / ${at(0.9)} (tenth, middle, ninetieth), ${(mean(g => g.time) / 60).toFixed(1)} min, ${mean(g => g.ships.length).toFixed(2)} ships`);
    const per = ['west', 'stairs', 'door', 'slipway', 'east', 'rock', 'horn', 'buoy', 'spin', 'lane', 'skill', 'task', 'lost', 'home', 'multi', 'saved', 'wave', 'left', 'middle', 'right', 'unstuck'];
    console.log('  a game: ' + per.map(k => `${k} ${mean(g => g.counts[k] ?? 0).toFixed(1)}`).join(', '));
    const homes = Object.fromEntries(SHIP_IDS.map(id => [id, all.reduce((s, g) => s + g.ships.filter(x => x === id).length, 0)]));
    console.log('  home: ' + Object.entries(homes).map(([k, n]) => `${k} ${n}`).join(', '));
    const spots = {};
    for (const [x, y] of all.flatMap(g => g.stats.unstuck)) spots[`${Math.round(x / 10) * 10},${Math.round(y / 10) * 10}`] = (spots[`${Math.round(x / 10) * 10},${Math.round(y / 10) * 10}`] ?? 0) + 1;
    if (Object.keys(spots).length) console.log('  pushed free at', spots);
    if (name === 'Keeper') for (const id of SHIP_IDS) check(homes[id] > 0, `No good player ever brings the ${id} home`);
  }
}
