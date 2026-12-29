// Checks world making, light, the shapes drawn, collision, digging and building, and saves.
// Usage: node games/drystone/tools/check.mjs [worlds]
// It fails with a message at the first thing that is wrong.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const code = readFileSync(new URL('../sim.js', import.meta.url), 'utf8');
const names = 'WIDE, HIGH, CHUNK, ACROSS, LAYER, SEA, FULL, B, BLOCKS, HOTBAR, BODY, LEAP, World, Player, makeWorld, cellAt, inside, isSolid, isOpaque, readSave, packSave, packEdits, readEdits';
const { WIDE, HIGH, CHUNK, ACROSS, LAYER, SEA, FULL, B, BLOCKS, HOTBAR, BODY, World, Player, makeWorld, cellAt, inside, isSolid, isOpaque, readSave, packSave, packEdits, readEdits } =
  vm.runInThisContext(`(() => {${code}; return { ${names} }; })()`);

const check = (ok, what) => { if (!ok) throw new Error(what); };
const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
let state = 12345;
const chance = () => { state = (Math.imul(state, 1664525) + 1013904223) >>> 0; return state / 4294967296; };
const upTo = n => Math.floor(chance() * n);
const worlds = Number(process.argv[2] ?? 12);
const began = performance.now();
const say = text => console.log(`${((performance.now() - began) / 1000).toFixed(1).padStart(5)} s  ${text}`);

// ---------------------------------------------------------------- making worlds
const digest = cells => cells.reduce((h, b) => Math.imul(h ^ b, 16777619) >>> 0, 2166136261);
const seen = new Set();
let least = 1, trees = 0;
for (let i = 0; i < worlds; i++) {
  const seed = i < 3 ? [0, 1, 4294967295][i] : upTo(4294967296);
  const { cells, start } = makeWorld(seed);
  check(same(cells, makeWorld(seed).cells), `World ${seed} is not the same twice`);
  seen.add(digest(cells));
  let land = 0;
  for (let c = 0; c < LAYER; c++) {
    check(cells[c] === B.bedrock, `World ${seed} has a hole in the bottom`);
    if (isSolid(cells[c + (SEA + 1) * LAYER])) land++;
    const x = c % WIDE, z = Math.floor(c / WIDE);
    if (Math.min(x, z, WIDE - 1 - x, WIDE - 1 - z) === 0) check(cells[c + SEA * LAYER] === B.water, `World ${seed} has land at its edge`);
  }
  least = Math.min(least, land / LAYER);
  trees += cells.reduce((n, b, c) => n + (b === B.birch && cells[c - LAYER] !== B.birch), 0);
  const player = new Player({ start, get: (x, y, z) => (inside(x, y, z) ? cells[cellAt(x, y, z)] : B.air), solid: (x, y, z) => inside(x, y, z) && isSolid(cells[cellAt(x, y, z)]) });
  check(player.fits() && !player.fits(0, -0.1, 0) && start.y > SEA + 1, `World ${seed} starts the player badly`);
}
check(seen.size === worlds, 'Two seeds made the same world');
check(least > 0.2, `A world is only ${Math.round(least * 100)}% land`);
// Players' saves hold only changes, so an accidental change to world making would wreck them.
const PINNED = 3110962467;
const got = digest(makeWorld(2024).cells);
check(got === PINNED, `World making has changed: seed 2024 now gives ${got}. If that is on purpose, raise MAKER, then update PINNED`);
say(`${worlds} worlds made: at least ${Math.round(least * 100)}% land, ${Math.round(trees / worlds)} trees on average`);

// ---------------------------------------------------------------- shapes and light, against slow and simple versions
const OUT = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
// Every side that should be drawn, as "x,y,z,direction".
function bareSides(world) {
  const sides = { solid: new Set(), water: new Set() };
  for (let y = 0; y < HIGH; y++) for (let z = 0; z < WIDE; z++) for (let x = 0; x < WIDE; x++) {
    const b = world.cells[cellAt(x, y, z)];
    if (b === B.air) continue;
    OUT.forEach(([i, j, k], d) => {
      const to = [x + i, y + j, z + k];
      if (!inside(...to) && to[1] < HIGH) return;
      const next = inside(...to) ? world.cells[cellAt(...to)] : B.air;
      const hidden = ![B.air, B.water, B.glass].includes(next) || ([B.water, B.glass].includes(b) && next === b);
      if (!hidden) sides[b === B.water ? 'water' : 'solid'].add(`${x},${y},${z},${d}`);
    });
  }
  return sides;
}
// Reads the sides back from the drawn triangles, checking that each is whole, unique and faces outwards.
function drawnSides(world, chunks) {
  const sides = { solid: new Set(), water: new Set() };
  chunks.forEach((mesh, c) => {
    for (const kind of ['solid', 'water']) {
      const { position: p, tex, light, index } = mesh[kind];
      const count = p.length / 3;
      check(count % 4 === 0 && index.length === count * 1.5 && tex.length === count * 4 && light.length === count * 4, 'A shape has missing parts');
      check(light.every(v => v >= 0 && v <= 255), 'A shape has light out of range');
      for (let q = 0; q < count / 4; q++) {
        const corner = i => p.slice(i * 3, i * 3 + 3);
        const tris = [index.slice(q * 6, q * 6 + 3), index.slice(q * 6 + 3, q * 6 + 6)];
        check(new Set(tris.flat()).size === 4 && tris.flat().every(i => i >> 2 === q), 'A side does not use its own four corners');
        const [n, m] = tris.map(t => {
          const [a, b, e] = t.map(corner), u = b.map((v, i) => v - a[i]), w = e.map((v, i) => v - a[i]);
          return [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
        });
        const d = OUT.findIndex(o => o.every((v, i) => Math.sign(n[i]) === v && Math.sign(m[i]) === v));
        check(d >= 0, 'A side is bent or faces the wrong way');
        const mid = [0, 1, 2].map(i => [0, 1, 2, 3].reduce((s, k) => s + p[(q * 4 + k) * 3 + i], 0) / 4);
        const at = mid.map((v, i) => Math.floor(v - OUT[d][i] * 0.3));
        check((at[0] >> 4) + (at[2] >> 4) * ACROSS === c, 'A side is drawn by the wrong chunk');
        const name = `${at},${d}`;
        check(!sides[kind].has(name), `Side ${name} is drawn twice`);
        sides[kind].add(name);
        const b = world.cells[cellAt(...at)];
        check(tex[q * 16 + 2] === tex[q * 16 + 14] && BLOCKS[b].faces, `Side ${name} has no picture`);
      }
    }
  });
  return sides;
}
function compareSides(world, chunks, when) {
  const want = bareSides(world), have = drawnSides(world, chunks);
  for (const kind of ['solid', 'water']) {
    check(want[kind].size === have[kind].size, `${when}: ${have[kind].size} ${kind} sides drawn, ${want[kind].size} expected`);
    for (const side of want[kind]) check(have[kind].has(side), `${when}: side ${side} is missing`);
  }
  return want.solid.size + want.water.size;
}
// Light by repeating one simple rule until nothing changes.
function slowLight(world) {
  const { cells } = world;
  const sky = new Uint8Array(cells.length), glow = new Uint8Array(cells.length);
  for (let c = 0; c < LAYER; c++) for (let y = HIGH - 1; y >= 0 && !isOpaque(cells[c + y * LAYER]); y--) sky[c + y * LAYER] = FULL;
  cells.forEach((b, c) => { if (b === B.lantern) glow[c] = FULL; });
  for (const light of [sky, glow]) for (let level = FULL; level > 1; level--) for (let c = 0; c < cells.length; c++) {
    if (light[c] !== level) continue;
    const x = c % WIDE, z = Math.floor(c / WIDE) % WIDE, y = Math.floor(c / LAYER);
    for (const [i, j, k] of OUT) {
      if (!inside(x + i, y + j, z + k)) continue;
      const to = cellAt(x + i, y + j, z + k);
      if (!isOpaque(cells[to]) && light[to] < level - 1) light[to] = level - 1;
    }
  }
  return { sky, glow };
}

const everything = [...Array(ACROSS * ACROSS).keys()];
const world = new World(77);
let start = performance.now();
let chunks = everything.map(c => world.mesh(c));
const whole = performance.now() - start;
const sides = compareSides(world, chunks, 'A new world');
{
  const { sky, glow } = slowLight(world);
  check(same(world.sky, sky) && same(world.glow, glow), 'A new world is lit wrongly');
}
say(`${sides.toLocaleString('en')} sides drawn, all as expected; ${whole.toFixed(0)} ms for the whole world`);

// Random digging and building, bunched together so that roofs, holes, lanterns and chunk edges all meet.
const mix = [B.air, B.air, B.air, B.lantern, B.glass, B.drystone, B.planks, B.leaves, B.water, B.turf];
const times = [];
let redrawn = 0;
world.dirty.clear();
const spots = Array.from({ length: 12 }, (_, i) => (i < 4 ? [[1, 1], [WIDE - 2, 1], [64, 64], [WIDE - 2, WIDE - 2]][i] : [upTo(WIDE), upTo(WIDE)]));
for (let i = 0; i < 1500; i++) {
  const [cx, cz] = spots[i % spots.length];
  const x = Math.min(WIDE - 1, Math.max(0, cx + upTo(9) - 4)), z = Math.min(WIDE - 1, Math.max(0, cz + upTo(9) - 4)), y = i % 50 === 0 ? HIGH - 1 : 8 + upTo(14);
  const t = performance.now();
  world.set(x, y, z, mix[upTo(mix.length)]);
  for (const c of world.dirty) { chunks[c] = world.mesh(c); redrawn++; }
  world.dirty.clear();
  times.push(performance.now() - t);
}
compareSides(world, chunks, 'After 1,500 changes');
{
  const { sky, glow } = slowLight(world);
  check(same(world.sky, sky), 'Daylight is wrong after changes');
  check(same(world.glow, glow), 'Lantern light is wrong after changes');
  // Redrawing only the chunks marked dirty must leave the same picture as redrawing them all.
  for (const c of everything) {
    const fresh = world.mesh(c);
    for (const kind of ['solid', 'water']) for (const part of ['position', 'tex', 'light', 'index'])
      check(same(fresh[kind][part], chunks[c][kind][part]), `Chunk ${c} was not redrawn when it should have been`);
  }
}
times.sort((a, b) => a - b);
say(`1,500 changes leave the right shapes and light; ${times[750].toFixed(1)} ms each (middle), ${times[1485].toFixed(1)} ms (slowest 1%), ${(redrawn / 1500).toFixed(1)} chunks redrawn`);

// ---------------------------------------------------------------- collision
// A bare floor with its top at 20, high above the land.
function yard() {
  const w = new World(3);
  w.cells.fill(B.air);
  w.cells.fill(B.granite, LAYER * 19, LAYER * 20);
  w.relight = () => {};
  return w;
}
const run = (player, seconds, input, dt = 1 / 60) => { for (let t = 0; t < seconds - 1e-9; t += dt) { player.step(dt, input); check(player.fits(), `The player is inside a block at ${player.pos}`); } };
const near = (a, b, by = 1e-6) => Math.abs(a - b) <= by;
{
  const w = yard();
  let p = new Player(w, { x: 20.5, y: 45, z: 20.5 });
  run(p, 3, {});
  check(p.pos[1] === 20 && p.grounded, `The player fell to ${p.pos[1]}, not 20`);
  for (const dt of [1 / 240, 1 / 144, 1 / 60, 1 / 30, 1 / 15]) {
    p = new Player(w, { x: 20.5, y: 20, z: 20.5 });
    run(p, 0.2, {}, dt);
    let top = 0;
    p.step(dt, { jump: true });
    for (let t = 0; t < 1.2; t += dt) { p.step(dt, {}); top = Math.max(top, p.pos[1]); }
    check(top - 20 > 1.15 && top - 20 < 1.35, `A jump at ${Math.round(1 / dt)} frames a second reaches ${(top - 20).toFixed(2)} blocks`);
    check(p.grounded && p.pos[1] === 20, 'The player did not land after a jump');
  }
  // A single huge step must not pass through anything.
  p = new Player(w, { x: 20.5, y: 45, z: 20.5 });
  p.slide(1, -500);
  check(p.pos[1] === 20, 'A long fall went through the floor');
  for (let x = 24; x < 28; x++) for (let y = 20; y < 23; y++) for (let z = 10; z < 30; z++) if (x === 24) w.cells[cellAt(x, y, z)] = B.planks;
  p.slide(0, 500);
  check(near(p.pos[0], 24 - BODY.half), 'A long move went through a wall');
  // Sliding along a wall while pushing into it must not catch on the joins between blocks, either way.
  p.yaw = 0;
  for (const ahead of [1, -1]) {
    const from = p.pos[2];
    run(p, 1, { ahead, right: 1 });
    check(Math.abs(p.pos[2] - from) > 2.8, `The player stuck to a wall after ${Math.abs(p.pos[2] - from).toFixed(2)} blocks`);
    check(near(p.pos[0], 24 - BODY.half), 'The player left the wall it was pushed against');
  }
  // One block up: a jump or a hop climbs it, plain walking does not. Two blocks up: nothing does.
  const climb = (tall, input) => {
    const y = yard();
    for (let x = 0; x < WIDE; x++) for (let k = 0; k < tall; k++) y.cells[cellAt(x, 20 + k, 15)] = B.drystone;
    const q = new Player(y, { x: 20.5, y: 20, z: 18.5 });
    run(q, 2, { ahead: 1, ...input });
    return q.pos[2] < 15;
  };
  check(!climb(1, {}) && climb(1, { jump: true }) && climb(1, { hop: true }), 'Climbing one block is wrong');
  check(!climb(2, { jump: true }) && !climb(2, { hop: true }), 'The player climbed two blocks at once');
  // A gap two blocks tall lets the player through, and one block does not.
  for (const gap of [1, 2]) {
    const y = yard();
    for (let x = 0; x < WIDE; x++) for (let k = gap; k < 6; k++) y.cells[cellAt(x, 20 + k, 15)] = B.drystone;
    const q = new Player(y, { x: 20.5, y: 20, z: 18.5 });
    run(q, 2, { ahead: 1, jump: gap === 2 });
    check(q.pos[2] < 14 === (gap === 2), `A gap ${gap} tall behaves wrongly`);
  }
  // The edges of the world hold.
  for (const [yaw, axis, end] of [[0, 2, BODY.half], [Math.PI, 2, WIDE - BODY.half], [Math.PI / 2, 0, BODY.half], [-Math.PI / 2, 0, WIDE - BODY.half]]) {
    const q = new Player(yard(), { x: yaw > 1 && yaw < 2 ? 3 : 125, y: 20, z: yaw === 0 ? 3 : 125 });
    q.yaw = yaw;
    run(q, 3, { ahead: 1 });
    check(near(q.pos[axis], end), `The edge of the world let the player reach ${q.pos}`);
  }
  // Out of deep water onto a bank one block above it.
  const pool = yard();
  for (let y = 20; y < 24; y++) for (let z = 0; z < WIDE; z++) for (let x = 0; x < WIDE; x++) pool.cells[cellAt(x, y, z)] = z < 15 ? B.sand : B.water;
  for (let x = 0; x < WIDE; x++) for (let z = 0; z < 15; z++) pool.cells[cellAt(x, 24, z)] = B.turf;
  p = new Player(pool, { x: 20.5, y: 20, z: 17.5 });
  run(p, 5, { jump: true });
  check(p.pos[1] > 22 && p.pos[1] < 24, `A swimmer floats at ${p.pos[1]}`);
  run(p, 3, { ahead: 1, jump: true });
  check(p.pos[1] >= 25, 'A swimmer cannot climb out');
}
// A clumsy visitor wanders real worlds, digging and building all the way, at uneven frame rates.
let dug = 0, built = 0, refused = 0, far = 0;
for (let i = 0; i < 6; i++) {
  const w = new World(500 + i), p = new Player(w);
  w.relight = () => {};
  let input = {};
  for (let n = 0; n < 8000; n++) {
    if (n % 40 === 0) {
      input = { ahead: upTo(5) ? 1 : -1, right: upTo(3) - 1, jump: !upTo(3), hop: !upTo(2) };
      p.yaw += chance() * 2 - 1;
      p.pitch = chance() * 2.8 - 1.6;
    }
    const was = p.pos.slice();
    p.step([1 / 144, 1 / 60, 1 / 30, 1 / 20][upTo(4)], input);
    far += Math.hypot(p.pos[0] - was[0], p.pos[2] - was[2]);
    check(p.fits(), `The wanderer in world ${500 + i} is inside a block at ${p.pos}`);
    check(p.pos[1] >= 1, 'The wanderer fell out of the world');
    if (n % 5) continue;
    const hit = p.target();
    if (upTo(2)) {
      const kind = hit && w.get(...hit.block);
      const got = p.dig();
      check(got === (hit && kind !== B.bedrock ? kind : null), 'Digging gave the wrong block');
      if (got) { dug++; check(!w.solid(...hit.block), 'A dug block is still there'); }
    } else {
      const b = HOTBAR[upTo(HOTBAR.length)];
      const old = hit && w.get(...hit.front);
      const said = p.build(b);
      if (said === 'ok') { built++; check(w.get(...hit.front) === b, 'A placed block is not there'); } else { refused++; check(!hit || w.get(...hit.front) === old, 'A refused block was placed'); }
    }
    check(p.fits(), 'A block was placed inside the player');
  }
}
say(`Collision holds: ${Math.round(far).toLocaleString('en')} blocks wandered, ${dug} dug, ${built} built, ${refused} refused`);

// ---------------------------------------------------------------- aiming, digging and building
{
  const w = yard(), p = new Player(w, { x: 20.5, y: 20, z: 20.5 });
  p.pitch = -1.5;
  check(p.build(B.planks) === 'self', 'A block can be placed under the feet');
  p.pitch = 1.5;
  check(p.build(B.planks) === 'far' && p.dig() === null, 'The open sky can be built on');
  p.pitch = -0.6;
  const { front, block } = p.target();
  check(block[1] === 19 && front[1] === 20 && front[2] < 20, 'Aiming at the floor is wrong');
  check(p.build(B.glass) === 'ok' && w.get(...front) === B.glass && same(p.target().block, front), 'Building on the floor is wrong');
  check(p.dig() === B.glass && w.get(...front) === B.air, 'Digging a placed block is wrong');
  w.cells.fill(B.bedrock, LAYER * 19, LAYER * 20);
  check(p.dig() === null, 'Bedrock can be dug');
  // Every aimed block, compared with walking the line in tiny steps.
  const rough = new World(9), q = new Player(rough);
  let hits = 0;
  for (let i = 0; i < 4000; i++) {
    q.yaw = chance() * 7;
    q.pitch = chance() * 3 - 1.5;
    const hit = q.target(), eye = q.eye, way = q.way;
    let slow = null;
    for (let t = 0; t <= 5.5 && !slow; t += 0.002) { const at = eye.map((v, k) => Math.floor(v + way[k] * t)); if (rough.solid(...at) && inside(...at)) slow = at; }
    if (!slow) continue;
    hits++;
    check(hit, 'Aiming missed a block');
    // The slow line can step over a thin corner, so only the exact line may stop sooner.
    const dist = at => Math.hypot(...at.map((v, k) => v + 0.5 - eye[k]));
    check(same(hit.block, slow) || dist(hit.block) < dist(slow) + 0.9, `Aimed at ${hit.block}, expected ${slow}`);
    check(Math.abs(hit.block[0] - hit.front[0]) + Math.abs(hit.block[1] - hit.front[1]) + Math.abs(hit.block[2] - hit.front[2]) === 1 && !rough.solid(...hit.front), 'The cell in front of an aimed block is wrong');
  }
  check(hits > 1000, 'Too little was aimed at');
  // A block dug beside water fills with it.
  const pond = yard();
  pond.cells[cellAt(20, 19, 17)] = B.water;
  const d = new Player(pond, { x: 20.5, y: 20, z: 20.5 });
  d.pitch = -Math.atan2(1.55, 2.0);
  check(same(d.target().block, [20, 19, 18]) && d.dig() === B.granite && pond.get(20, 19, 18) === B.water, 'Water does not flow into a dug block');
  say(`Aiming agrees with a slow line ${hits.toLocaleString('en')} times`);
}

// ---------------------------------------------------------------- saves
{
  const p = new Player(world, { x: 40.123, y: 40, z: 50.9871 });
  p.yaw = 2.5;
  p.pitch = -0.4;
  const text = packSave(world, p, 4);
  const back = readSave(text);
  check(back.whole && same(back.world.cells, world.cells) && back.slot === 4, 'A save does not load the same world');
  check(same(back.world.sky, world.sky) && same(back.world.glow, world.glow), 'A loaded world is lit differently');
  check(back.player.pos.every((v, i) => near(v, p.pos[i], 0.001)) && near(back.player.yaw, 2.5) && near(back.player.pitch, -0.4), 'A save moved the player');
  check(packSave(back.world, back.player, back.slot) === text, 'Saving again gives a different save');
  // Undoing every change leaves nothing to save.
  const plain = new World(8);
  check(packEdits(plain) === '', 'An untouched world has changes');
  plain.set(5, 30, 5, B.planks);
  plain.set(5, 30, 5, B.air);
  check(packEdits(plain) === '', 'An undone change is still saved');
  // The rounded position must not start the player stuck.
  for (let i = 0; i < 40; i++) {
    const q = new Player(plain, { x: 64 + chance(), y: 47, z: 64 + chance() });
    run(q, 2, { ahead: 1, right: 1 });
    const r = readSave(packSave(plain, q, 0)).player;
    check(r.fits() && Math.abs(r.pos[1] - q.pos[1]) < 0.01, 'A save lifts the player');
  }

  const data = JSON.parse(text);
  const change = part => readSave(JSON.stringify({ ...data, ...part }));
  for (const bad of ['', 'null', '[]', '5', '{}', text.slice(0, -40), 'x' + text]) check(readSave(bad) === null, `A useless save loaded: ${bad.slice(0, 20)}`);
  for (const part of [{ version: 2 }, { maker: 99 }, { seed: 'x' }, { seed: 1.5 }, { seed: -1 }, { seed: null }]) check(change(part) === null, `A save with ${JSON.stringify(part)} loaded`);
  for (const edits of [undefined, null, 7, {}, '!!', '#' + data.edits, btoa('\x05'), btoa('\x05\x01'), btoa('\xff\xff\xff\xff\xff\xff\xff\x01'), btoa('\x00\x03')]) {
    const r = change({ edits });
    check(r && !r.whole && same(r.world.cells, r.world.base), `Bad changes were taken as good: ${edits}`);
  }
  // Cut off part way, everything before the cut is kept.
  for (const edits of [data.edits.slice(0, 400), data.edits.slice(0, 401), `${data.edits.slice(0, 400)}!${data.edits.slice(400)}`]) {
    const cut = change({ edits });
    check(cut.world.cells.some((b, i) => b !== cut.world.base[i]), 'A cut-off save lost everything');
    check(cut.world.cells.every((b, i) => b === cut.world.base[i] || b === world.cells[i]), 'A cut-off save made up blocks');
    if (edits.length !== 400) check(!cut.whole, 'A cut-off save was taken as whole');
  }
  for (const at of [undefined, null, [], [1, 2], [NaN, 1, 1], ['a', 1, 1], [-5, 20, 5], [5, 20, 500], [5, 1e9, 5], [5, -3, 5], [64.5, 2, 64.5], [0, 0, 0]]) {
    const { player } = change({ at });
    check(player.fits() && player.pos.every(Number.isFinite) && inside(Math.floor(player.pos[0]), 0, Math.floor(player.pos[2])), `A bad position left the player at ${player.pos}`);
  }
  for (const part of [{ look: null }, { look: [1e99, 'x'] }, { slot: 99 }, { slot: -1 }, { slot: 'length' }, { slot: null }]) {
    const r = change(part);
    check(Number.isFinite(r.player.yaw) && Number.isFinite(r.player.pitch) && HOTBAR[r.slot], `A save with ${JSON.stringify(part)} loaded badly`);
  }
  // Random damage must never crash or leave the player stuck.
  let lost = 0;
  for (let i = 0; i < 120; i++) {
    const spot = upTo(text.length);
    const r = readSave(text.slice(0, spot) + String.fromCharCode(33 + upTo(90)) + text.slice(spot + 1));
    if (!r) lost++;
    else check(r.player.fits(), 'A damaged save left the player stuck');
  }
  // The biggest possible save, with every cell changed, has to fit in the browser's storage.
  const huge = new World(1);
  huge.relight = () => {};
  for (let c = LAYER; c < huge.cells.length; c++) huge.cells[c] = huge.base[c] === B.planks ? B.slate : B.planks;
  const most = packEdits(huge);
  check(most.length < 2.5e6 && readEdits(most).whole, 'The biggest save is too big');
  say(`Saves load again. ${text.length.toLocaleString('en')} characters after 1,500 changes; the most possible is ${most.length.toLocaleString('en')}. ${lost} of 120 damaged ones were beyond use`);
}
console.log('All good.');
