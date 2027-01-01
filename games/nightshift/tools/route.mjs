// Finds the quickest way to do a floor unseen and with nothing broken, against guards who are never disturbed.
// Used by balance.mjs. Time goes in slices of 0.1 s; the cat goes from the middle of one tile to that of the next.
import { loadRules } from '../../../shared/tools/rules.mjs';

export const rules = loadRules(import.meta.url, '../../../shared/basics.js', '../floors.js', '../sim.js');
const { Night, TILES, TICK, CAT, GUARD, CAMERA } = rules;
const SLICE = 6; // steps
const AROUND = [[0, 0], [0.12, 0.12], [-0.12, 0.12], [0.12, -0.12], [-0.12, -0.12]]; // light that just passes a corner must count
const WALK = [5, 6], DASH = [3, 4]; // slices for one tile, straight and slantwise: a little slower than the cat can go
const KINDS = [{ ...GUARD, range: GUARD.range + 0.3, half: GUARD.half + 0.09, near: 1.1 }, { ...CAMERA, range: CAMERA.range + 0.3, half: CAMERA.half + 0.08 }];

// Where everyone is at every slice, with a cat who does nothing. `ring` is the slice at which the bell goes, if ever.
function watchers(floor, slices, ring = Infinity) {
  const night = new Night(floor), out = [];
  night.moveCat = () => {};
  night.cat.hidden = true;
  for (let i = 0; i < slices; i++) {
    if (i === ring) night.noise(night.loot.x, night.loot.y, rules.BELL, 'bell');
    out.push([...night.guards.map(g => ({ x: g.x, y: g.y, a: g.a, asleep: g.asleep, up: !g.asleep || g.sleeps, kind: 0 })), ...night.cams.map(c => ({ x: c.x, y: c.y, a: c.a, kind: 1 }))]);
    for (let n = 0; n < SLICE; n++) night.step();
  }
  return { night, out };
}

// One leg: from a tile at a slice to a tile, as a list of { x, y, at, dash }, or null.
function leg(night, out, from, start, to) {
  const { w, h } = night, known = new Map();
  const seen = (x, y, t) => { // in half tiles
    const key = ((t * 2 * h + y) * 2 * w) + x;
    let s = known.get(key);
    if (s === undefined) known.set(key, s = out[t].some(g => Math.hypot(g.x - x / 2, g.y - y / 2) < 7.2 && AROUND.some(([dx, dy]) => night.sees(g, KINDS[g.kind], x / 2 + dx, y / 2 + dy) > 0)));
    return s;
  };
  const tile = (x, y) => TILES[night.grid[y]?.[x]] ?? TILES['#'];
  const heard = (x, y, t, r) => out[t].some(g => !g.kind && Math.hypot(g.x - x, g.y - y) < r + 0.5);
  const danger = (x, y, t) => !tile(x, y).hides && seen(2 * x + 1, 2 * y + 1, t);
  const came = new Map(), queues = [];
  const add = (c, t, was, dash) => { const key = t * w * h + c; if (!came.has(key)) { came.set(key, { was, dash }); (queues[t] ??= []).push(c); } };
  add(from.y * w + from.x, start, -1, false);
  for (let t = start; t < out.length - 8; t++) for (const c of queues[t] ?? []) {
    const x = c % w, y = (c - x) / w, key = t * w * h + c;
    if (x === to.x && y === to.y) {
      const path = [];
      for (let k = key; k >= 0; k = came.get(k).was) path.unshift({ x: (k % w), y: Math.floor((k % (w * h)) / w), at: Math.floor(k / (w * h)), dash: came.get(k).dash });
      return path;
    }
    if (!danger(x, y, t + 1)) add(c, t + 1, key, false);
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if ((!dx && !dy) || !tile(x + dx, y + dy).cat || (dx && dy && !(tile(x + dx, y).cat && tile(x, y + dy).cat))) continue;
      for (const [n, dash] of [[DASH, true], [WALK, false]]) {
        const long = n[dx && dy ? 1 : 0];
        if (dash && (heard(x + 0.5, y + 0.5, t, CAT.heard) || heard(x + dx + 0.5, y + dy + 0.5, t + long, CAT.heard))) continue;
        if (tile(x + dx, y + dy).squeaks && heard(x + dx + 0.5, y + dy + 0.5, t + long, CAT.squeak)) continue;
        let ok = true;
        for (let i = 1; i <= long && ok; i++) {
          const part = i / long, nx = x + dx * part, ny = y + dy * part;
          const hides = tile(Math.floor(nx + 0.5), Math.floor(ny + 0.5)).hides && tile(x, y).hides;
          ok = hides || !seen(Math.round((nx + 0.5) * 2), Math.round((ny + 0.5) * 2), t + i);
        }
        if (ok) add((y + dy) * w + x + dx, t + long, key, dash);
      }
    }
  }
  return null;
}

// The whole job, starting after `wait` seconds. Gives { path, time } or null.
export function route(floor, wait = 0) {
  // Lifting the exhibit at a bad moment can leave no way out, so then set off later.
  let last;
  for (let late = 0; late <= 24; late += 1.5) {
    last = attempt(floor, wait + late, 100);
    if (last.path) return { ...last, time: last.time + late };
  }
  return last;
}
function attempt(floor, wait, most) {
  const slices = most * 10, start = Math.round(wait * 10);
  let { night, out } = watchers(floor, slices);
  const at = p => ({ x: Math.floor(p.x), y: Math.floor(p.y) });
  const there = leg(night, out, at(night.exit), start, at(night.loot));
  if (!there) return { stuck: 'on the way there' };
  const got = there.at(-1).at;
  if (floor.bell) ({ night, out } = watchers(floor, slices, got - 2));
  const back = leg(night, out, at(night.loot), got, at(night.exit));
  if (!back) return { stuck: 'on the way back' };
  return { path: [...there, ...back.slice(1)], time: (back.at(-1).at - start) / 10, start };
}

// Walks a route in the real game, `late` seconds behind it. Gives the night as it ended.
export function walk(floor, path, late = 0) {
  const night = new Night(floor);
  let i = 0;
  while (night.phase === 'play' && night.steps < 7200) {
    const now = night.steps * TICK - late;
    while (i < path.length - 1 && path[i].at / 10 <= now) i++;
    const to = path[i], was = path[Math.max(0, i - 1)], from = was.at / 10, part = Math.max(0, Math.min(1, (now - from) / (to.at / 10 - from || 1)));
    // Aim for where the route is just now, plus a little.
    const x = was.x + (to.x - was.x) * part + 0.5, y = was.y + (to.y - was.y) * part + 0.5;
    const dx = x - night.cat.x, dy = y - night.cat.y, far = Math.hypot(dx, dy);
    const pace = to.dash ? 1 : Math.min(1, far * 9);
    night.want = far > 0.03 ? { x: (dx / far) * pace, y: (dy / far) * pace, dash: to.dash && far > 0.12 } : { x: 0, y: 0, dash: false };
    night.step();
  }
  return night;
}

// Someone who takes no notice of the guards: straight there and back, running or walking.
export function blunder(floor, dash, wait = 0) {
  const empty = { ...floor, guards: [], cams: [], bell: false };
  const { path } = route(empty);
  const night = new Night(floor);
  for (let n = 0; n < wait * 60; n++) night.step();
  for (const to of path) for (let n = 0; n < 60 && night.phase === 'play'; n++) {
    const dx = to.x + 0.5 - night.cat.x, dy = to.y + 0.5 - night.cat.y, far = Math.hypot(dx, dy);
    if (far < 0.15) break;
    night.want = { x: dx / far, y: dy / far, dash };
    night.step();
  }
  return night;
}
