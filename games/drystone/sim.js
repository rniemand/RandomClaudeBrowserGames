// Drystone: the world, its light, the shapes to draw, the player and saving. No drawing or browser features.

// World size in blocks. Blocks are split into upright chunks, each drawn as one shape.
const WIDE = 128, HIGH = 48, CHUNK = 16;
const ACROSS = WIDE / CHUNK;
const LAYER = WIDE * WIDE;
const SEA = 12; // water fills open cells up to and including this height
const FULL = 8; // brightest light, and one more than how far it spreads

// Saves store these numbers, so never renumber them.
const B = {
  air: 0, bedrock: 1, granite: 2, peat: 3, turf: 4, sand: 5, water: 6, birch: 7, leaves: 8,
  heather: 9, planks: 10, drystone: 11, slate: 12, limewash: 13, glass: 14, lantern: 15,
};
// `faces` names the pictures for the top, sides and bottom.
const BLOCKS = [
  { name: 'Air' },
  { name: 'Bedrock', faces: ['bedrock', 'bedrock', 'bedrock'] },
  { name: 'Granite', faces: ['granite', 'granite', 'granite'] },
  { name: 'Peat', faces: ['peat', 'peat', 'peat'] },
  { name: 'Turf', faces: ['turf', 'turfSide', 'peat'] },
  { name: 'Sand', faces: ['sand', 'sand', 'sand'] },
  { name: 'Water', faces: ['water', 'water', 'water'] },
  { name: 'Birch', faces: ['birchEnd', 'birch', 'birchEnd'] },
  { name: 'Leaves', faces: ['leaves', 'leaves', 'leaves'] },
  { name: 'Heather', faces: ['heather', 'heatherSide', 'peat'] },
  { name: 'Planks', faces: ['planks', 'planks', 'planks'] },
  { name: 'Drystone', faces: ['drystone', 'drystone', 'drystone'] },
  { name: 'Slate', faces: ['slate', 'slate', 'slate'] },
  { name: 'Limewash', faces: ['limewash', 'limewash', 'limewash'] },
  { name: 'Glass', faces: ['glass', 'glass', 'glass'] },
  { name: 'Lantern', faces: ['lanternTop', 'lantern', 'lanternTop'] },
];
const PICTURES = [...new Set(BLOCKS.flatMap(b => b.faces ?? []))];
const HOTBAR = [B.drystone, B.planks, B.birch, B.slate, B.limewash, B.glass, B.lantern, B.turf, B.leaves];

const isSolid = b => b !== B.air && b !== B.water;
const isOpaque = b => b !== B.air && b !== B.water && b !== B.glass;
const cellAt = (x, y, z) => x + z * WIDE + y * LAYER;
const inside = (x, y, z) => x >= 0 && z >= 0 && y >= 0 && x < WIDE && z < WIDE && y < HIGH;

// ---------------------------------------------------------------- making a world

// Only sums, products and whole-number hashes are used here, so every browser makes the same world.
function hash(seed, x, z) {
  let h = Math.imul(x, 0x27d4eb2d) ^ Math.imul(z, 0x165667b1) ^ Math.imul(seed, 0x9e3779b1);
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
}
const ease = t => t * t * (3 - 2 * t);
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

// Smooth hills from 0 to 1, about `size` blocks across.
function hills(seed, x, z, size) {
  const cx = Math.floor(x / size), cz = Math.floor(z / size);
  const u = ease(x / size - cx), v = ease(z / size - cz);
  const at = (i, j) => hash(seed, cx + i, cz + j) / 4294967296;
  return (at(0, 0) * (1 - u) + at(1, 0) * u) * (1 - v) + (at(0, 1) * (1 - u) + at(1, 1) * u) * v;
}

// Returns the untouched world for a seed, and where a visitor starts.
// Any change here changes every saved world, so raise MAKER with it (see CLAUDE.md).
const MAKER = 1;
function makeWorld(seed) {
  const cells = new Uint8Array(LAYER * HIGH);
  const ground = new Int16Array(LAYER); // the height of the top block of land
  for (let z = 0; z < WIDE; z++) for (let x = 0; x < WIDE; x++) {
    const edge = Math.min(x, z, WIDE - 1 - x, WIDE - 1 - z);
    const shore = ease(clamp((edge - 3 + (hills(seed + 5, x, z, 13) - 0.5) * 14) / 26, 0, 1));
    const swell = hills(seed, x, z, 41) * 0.6 + hills(seed + 1, x, z, 19) * 0.28 + hills(seed + 2, x, z, 8) * 0.12;
    const peak = clamp((hills(seed + 3, x, z, 33) - 0.55) * 2.6, 0, 1);
    const top = Math.round(4 + shore * (6 + swell * 13 + peak * swell * 17));
    ground[x + z * WIDE] = top;
    const rocky = top > 25 + (hash(seed + 7, x, z) % 3);
    const cover = top <= SEA + 1 ? B.sand : rocky ? B.granite : hills(seed + 4, x, z, 15) > 0.62 ? B.heather : B.turf;
    for (let y = 0; y <= Math.max(top, SEA); y++) {
      cells[cellAt(x, y, z)] = y === 0 ? B.bedrock : y > top ? B.water : y === top ? cover
        : rocky || y < top - 3 ? B.granite : cover === B.sand ? B.sand : B.peat;
    }
  }

  const grassy = (x, z) => { const b = cells[cellAt(x, ground[x + z * WIDE], z)]; return b === B.turf || b === B.heather; };

  // A ring of standing stones on the flattest dry spot near the middle. Visitors start beside it.
  let ring = null;
  for (let i = 0; i < 160; i++) {
    const x = 34 + (hash(seed + 11, i, 0) % (WIDE - 68)), z = 34 + (hash(seed + 11, i, 1) % (WIDE - 68));
    let low = 99, high = 0;
    for (let dz = -6; dz <= 10; dz += 2) for (let dx = -6; dx <= 6; dx += 2) {
      const h = ground[x + dx + (z + dz) * WIDE];
      low = Math.min(low, h);
      high = Math.max(high, h);
    }
    const rough = high - low + (low <= SEA + 1 ? 50 : 0);
    if (!ring || rough < ring.rough) ring = { x, z, rough };
  }
  const stones = [[0, -5, 4], [4, -3, 3], [5, 1, 4], [3, 4, 2], [-3, 4, 3], [-5, 1, 2], [-4, -3, 4]];
  for (const [dx, dz, tall] of stones) {
    const x = ring.x + dx, z = ring.z + dz, top = ground[x + z * WIDE];
    for (let i = 1; i <= tall; i++) cells[cellAt(x, top + i, z)] = B.granite;
  }

  // One tree at most in each square of six, more of them where the woods are thick.
  for (let j = 1; j < Math.floor(WIDE / 6) - 1; j++) for (let i = 1; i < Math.floor(WIDE / 6) - 1; i++) {
    const h = hash(seed + 21, i, j);
    const x = i * 6 + 1 + (h % 4), z = j * 6 + 1 + ((h >>> 4) % 4);
    if ((h >>> 8) % 100 > hills(seed + 22, x, z, 23) * 130 - 28 || !grassy(x, z)) continue;
    if (Math.abs(x - ring.x) < 9 && z - ring.z > -9 && z - ring.z < 14) continue;
    const foot = ground[x + z * WIDE], tall = 4 + ((h >>> 16) % 3);
    for (let y = foot + tall - 2; y <= foot + tall + 2; y++) {
      const r = y > foot + tall + 1 ? 0 : y > foot + tall - 1 ? 1 : 2;
      for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
        if (r > 0 && Math.abs(dx) === r && Math.abs(dz) === r && (r === 2 || hash(h, dx + y * 9, dz) % 2)) continue;
        const cell = cellAt(x + dx, y, z + dz);
        if (cells[cell] === B.air) cells[cell] = B.leaves;
      }
    }
    for (let y = foot + 1; y <= foot + tall; y++) cells[cellAt(x, y, z)] = B.birch;
  }

  const [sx, sz] = [ring.x, ring.z + 9];
  let y = HIGH - 1;
  while (!isSolid(cells[cellAt(sx, y, sz)]) && y > SEA) y--;
  return { cells, start: { x: sx + 0.5, y: y + 1, z: sz + 0.5 } };
}

// ---------------------------------------------------------------- the world

// Each side of a block: which way it faces, then the ways its picture runs across and up.
const SIDES = [
  { n: [1, 0, 0], a: [0, 0, -1], b: [0, 1, 0], face: 1, shade: 0.88 },
  { n: [-1, 0, 0], a: [0, 0, 1], b: [0, 1, 0], face: 1, shade: 0.7 },
  { n: [0, 1, 0], a: [1, 0, 0], b: [0, 0, -1], face: 0, shade: 1 },
  { n: [0, -1, 0], a: [1, 0, 0], b: [0, 0, 1], face: 2, shade: 0.55 },
  { n: [0, 0, 1], a: [1, 0, 0], b: [0, 1, 0], face: 1, shade: 0.8 },
  { n: [0, 0, -1], a: [-1, 0, 0], b: [0, 1, 0], face: 1, shade: 0.64 },
];
const CORNERS = [[0, 0], [1, 0], [1, 1], [0, 1]];
const WATER_TOP = 0.86;
const LAYERS = BLOCKS.map(b => b.faces?.map(name => PICTURES.indexOf(name)));

// Whether block `b` shows the side that touches block `next`.
const shows = (b, next) => b !== B.air && !isOpaque(next) && !(b === next && (b === B.water || b === B.glass));

class World {
  constructor(seed, edits = []) {
    this.seed = seed;
    const { cells, start } = makeWorld(seed);
    this.base = cells;
    this.cells = cells.slice();
    this.start = start;
    for (const [cell, b] of edits) this.cells[cell] = b;
    this.sky = new Uint8Array(cells.length); // daylight, 0 to FULL
    this.glow = new Uint8Array(cells.length); // lantern light, 0 to FULL
    this.dirty = new Set(); // chunks to draw again
    this.relight(0, 0, WIDE - 1, WIDE - 1);
    for (let c = 0; c < ACROSS * ACROSS; c++) this.dirty.add(c);
  }

  // Beyond the edges is an unseen wall. Above is open air.
  get(x, y, z) {
    if (inside(x, y, z)) return this.cells[cellAt(x, y, z)];
    return y >= HIGH && x >= 0 && z >= 0 && x < WIDE && z < WIDE ? B.air : B.bedrock;
  }
  solid(x, y, z) { return isSolid(this.get(x, y, z)); }

  set(x, y, z, b) {
    const cell = cellAt(x, y, z);
    if (this.cells[cell] === b) return;
    this.cells[cell] = b;
    this.touch(x, z);
    this.relight(Math.max(0, x - FULL), Math.max(0, z - FULL), Math.min(WIDE - 1, x + FULL), Math.min(WIDE - 1, z + FULL));
  }

  // Shading looks one block around, so a change near a chunk's edge also redraws its neighbour.
  touch(x, z) {
    for (const cz of new Set([Math.max(0, z - 1) >> 4, Math.min(WIDE - 1, z + 1) >> 4]))
      for (const cx of new Set([Math.max(0, x - 1) >> 4, Math.min(WIDE - 1, x + 1) >> 4])) this.dirty.add(cx + cz * ACROSS);
  }

  // Works out light afresh in a box of whole columns. Light comes straight down from the sky, or from
  // lanterns, then loses one step for each block it spreads. Light from outside the box flows back in.
  relight(x0, z0, x1, z1) {
    const { cells, sky, glow } = this;
    const across = x1 - x0 + 1, area = across * (z1 - z0 + 1);
    const before = [new Uint8Array(area * HIGH), new Uint8Array(area * HIGH)];
    const queues = [[], []];
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
      let open = true;
      for (let y = HIGH - 1; y >= 0; y--) {
        const cell = cellAt(x, y, z), i = x - x0 + (z - z0) * across + y * area;
        before[0][i] = sky[cell];
        before[1][i] = glow[cell];
        if (isOpaque(cells[cell])) open = false;
        sky[cell] = open ? FULL : 0;
        glow[cell] = 0;
        if (cells[cell] === B.lantern) { glow[cell] = FULL; queues[1].push(cell); }
      }
    }
    // Only sky beside something darker has anywhere to spread.
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) for (let y = HIGH - 1; y >= 0; y--) {
      const cell = cellAt(x, y, z);
      if (sky[cell] !== FULL) break;
      if ((x > x0 && sky[cell - 1] < FULL) || (x < x1 && sky[cell + 1] < FULL)
        || (z > z0 && sky[cell - WIDE] < FULL) || (z < z1 && sky[cell + WIDE] < FULL)) queues[0].push(cell);
    }
    const border = (x, z) => {
      if (x < 0 || z < 0 || x >= WIDE || z >= WIDE) return;
      for (let y = 0; y < HIGH; y++) {
        const cell = cellAt(x, y, z);
        if (sky[cell] > 1) queues[0].push(cell);
        if (glow[cell] > 1) queues[1].push(cell);
      }
    };
    for (let x = x0; x <= x1; x++) { border(x, z0 - 1); border(x, z1 + 1); }
    for (let z = z0; z <= z1; z++) { border(x0 - 1, z); border(x1 + 1, z); }

    [sky, glow].forEach((light, k) => {
      const queue = queues[k];
      for (let q = 0; q < queue.length; q++) {
        const cell = queue[q], next = light[cell] - 1;
        if (next <= 0) continue;
        const x = cell % WIDE, z = Math.floor(cell / WIDE) % WIDE, y = Math.floor(cell / LAYER);
        const reach = (to) => { if (light[to] < next && !isOpaque(cells[to])) { light[to] = next; queue.push(to); } };
        const level = z >= z0 && z <= z1, upright = x >= x0 && x <= x1;
        if (level && x - 1 >= x0 && x - 1 <= x1) reach(cell - 1);
        if (level && x + 1 >= x0 && x + 1 <= x1) reach(cell + 1);
        if (upright && z - 1 >= z0 && z - 1 <= z1) reach(cell - WIDE);
        if (upright && z + 1 >= z0 && z + 1 <= z1) reach(cell + WIDE);
        if (level && upright && y > 0) reach(cell - LAYER);
        if (level && upright && y < HIGH - 1) reach(cell + LAYER);
      }
    });

    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) for (let y = 0; y < HIGH; y++) {
      const cell = cellAt(x, y, z), i = x - x0 + (z - z0) * across + y * area;
      if (sky[cell] !== before[0][i] || glow[cell] !== before[1][i]) { this.touch(x, z); break; }
    }
  }

  // The shapes to draw for one chunk: blocks, and water apart since it is see-through.
  // `tex` holds picture x, picture y and picture number. `light` holds shade, daylight and lantern light.
  mesh(chunk) {
    const x0 = (chunk % ACROSS) * CHUNK, z0 = Math.floor(chunk / ACROSS) * CHUNK;
    const solid = { position: [], tex: [], light: [], index: [] };
    const water = { position: [], tex: [], light: [], index: [] };
    const { cells, sky, glow } = this;
    const lit = [0, 0, 0, 0];
    for (let y = 0; y < HIGH; y++) for (let z = z0; z < z0 + CHUNK; z++) for (let x = x0; x < x0 + CHUNK; x++) {
      const b = cells[cellAt(x, y, z)];
      if (b === B.air) continue;
      const wet = b === B.water;
      const out = wet ? water : solid;
      const tint = wet ? 1 : 0.94 + (hash(y, x, z) % 100) / 1600;
      const top = wet && this.get(x, y + 1, z) !== B.water ? WATER_TOP : 1;
      for (const { n, a, b: up, face, shade } of SIDES) {
        const fx = x + n[0], fy = y + n[1], fz = z + n[2];
        if (!shows(b, this.get(fx, fy, fz))) continue;
        const first = out.position.length / 3;
        for (let c = 0; c < 4; c++) {
          const [ca, cb] = CORNERS[c];
          const sa = ca * 2 - 1, sb = cb * 2 - 1;
          // The four cells in front of the side that meet at this corner darken it and give it light.
          let shut = 0, day = 0, lamp = 0, count = 0;
          let blockedA = false, blockedB = false;
          for (let k = 0; k < 4; k++) {
            const i = k & 1, j = k >> 1;
            const px = fx + (i ? a[0] * sa : 0) + (j ? up[0] * sb : 0);
            const py = fy + (i ? a[1] * sa : 0) + (j ? up[1] * sb : 0);
            const pz = fz + (i ? a[2] * sa : 0) + (j ? up[2] * sb : 0);
            if (px < 0 || pz < 0 || py < 0 || px >= WIDE || pz >= WIDE) continue;
            if (py >= HIGH) { day += FULL; count++; continue; }
            const cell = cellAt(px, py, pz);
            if (isOpaque(cells[cell])) {
              shut++;
              if (k === 1) blockedA = true;
              if (k === 2) blockedB = true;
            } else if (k < 3 || !(blockedA && blockedB)) {
              day += sky[cell];
              lamp += glow[cell];
              count++;
            }
          }
          if (blockedA && blockedB) shut = 3;
          const dim = wet ? 1 : 1 - shut * 0.14;
          const v = [shade * tint * dim, day / (count * FULL), b === B.lantern ? 1 : lamp / (count * FULL)];
          lit[c] = v[0] * (0.3 + v[1] + v[2]);
          const h = 0.5 + n[1] / 2 + up[1] * (cb - 0.5);
          out.position.push(
            x + 0.5 + n[0] / 2 + a[0] * (ca - 0.5) + up[0] * (cb - 0.5),
            y + (h === 1 ? top : h),
            z + 0.5 + n[2] / 2 + a[2] * (ca - 0.5) + up[2] * (cb - 0.5),
          );
          out.tex.push(ca, 1 - cb, LAYERS[b][face], 0);
          out.light.push(Math.round(v[0] * 255), Math.round(v[1] * 255), Math.round(v[2] * 255), 0);
        }
        // Split along the brighter diagonal, or corner shadows look bent.
        const s = lit[0] + lit[2] >= lit[1] + lit[3] ? 0 : 1;
        out.index.push(first + s, first + s + 1, first + s + 2, first + s, first + s + 2, first + ((s + 3) % 4));
      }
    }
    return { solid, water };
  }

  // The first solid block along a line, and the open cell in front of the side that was hit.
  look(from, way, reach = REACH) {
    const at = from.map(Math.floor);
    const step = way.map(Math.sign);
    const each = way.map(d => (d ? Math.abs(1 / d) : Infinity));
    const next = way.map((d, i) => (d > 0 ? (at[i] + 1 - from[i]) * each[i] : d < 0 ? (from[i] - at[i]) * each[i] : Infinity));
    for (;;) {
      const i = next[0] < next[1] ? (next[0] < next[2] ? 0 : 2) : next[1] < next[2] ? 1 : 2;
      if (next[i] > reach) return null;
      const front = at.slice();
      at[i] += step[i];
      next[i] += each[i];
      if (inside(...at) && this.solid(...at)) return { block: at, front };
    }
  }
}

// ---------------------------------------------------------------- the player

const REACH = 5.5;
const BODY = { half: 0.3, tall: 1.7, eye: 1.55 };
const WALK = 4.6, SWIM = 2.9, GRAVITY = 25, LEAP = 8, FALL = 40;
const CLAMBER = 1.85; // from floating to standing on a bank one block above the water
const NEAR = 1e-6; // forgives rounding, so touching a block is not being inside it

class Player {
  constructor(world, at = world.start) {
    this.world = world;
    this.pos = [at.x, at.y, at.z]; // the middle of the feet
    this.speed = [0, 0, 0];
    this.yaw = 0; // 0 looks towards -z
    this.pitch = 0;
    this.grounded = false;
  }
  low(i) { return i === 1 ? this.pos[1] : this.pos[i] - BODY.half; }
  high(i) { return i === 1 ? this.pos[1] + BODY.tall : this.pos[i] + BODY.half; }
  get eye() { return [this.pos[0], this.pos[1] + BODY.eye, this.pos[2]]; }
  get way() {
    const flat = Math.cos(this.pitch);
    return [-Math.sin(this.yaw) * flat, Math.sin(this.pitch), -Math.cos(this.yaw) * flat];
  }
  get wet() { return this.world.get(Math.floor(this.pos[0]), Math.floor(this.pos[1] + 0.7), Math.floor(this.pos[2])) === B.water; }
  get under() { const [x, y, z] = this.eye; return this.world.get(Math.floor(x), Math.floor(y), Math.floor(z)) === B.water && (y % 1 < WATER_TOP || this.world.get(Math.floor(x), Math.floor(y) + 1, Math.floor(z)) === B.water); }

  // Whether any part of the body would be in this cell.
  fills(x, y, z) {
    return [x, y, z].every((v, i) => this.low(i) < v + 1 - NEAR && this.high(i) > v + NEAR);
  }
  // Whether the body would fit if it were moved by this much.
  fits(dx = 0, dy = 0, dz = 0) {
    const from = i => Math.floor(this.low(i) + [dx, dy, dz][i] + NEAR), to = i => Math.ceil(this.high(i) + [dx, dy, dz][i] - NEAR);
    for (let y = from(1); y < to(1); y++) for (let z = from(2); z < to(2); z++) for (let x = from(0); x < to(0); x++)
      if (this.world.solid(x, y, z)) return false;
    return true;
  }

  // Moves along one axis and stops exactly at the first block in the way, however far the move is.
  slide(axis, far) {
    if (!far) return false;
    const [i, j] = [(axis + 1) % 3, (axis + 2) % 3];
    const i0 = Math.floor(this.low(i) + NEAR), i1 = Math.ceil(this.high(i) - NEAR);
    const j0 = Math.floor(this.low(j) + NEAR), j1 = Math.ceil(this.high(j) - NEAR);
    const shut = k => {
      const cell = [0, 0, 0];
      cell[axis] = k;
      for (cell[i] = i0; cell[i] < i1; cell[i]++) for (cell[j] = j0; cell[j] < j1; cell[j]++) if (this.world.solid(...cell)) return true;
      return false;
    };
    if (far > 0) {
      const lead = this.high(axis);
      for (let k = Math.ceil(lead - NEAR); k < lead + far; k++) if (shut(k)) { this.pos[axis] = k - (axis === 1 ? BODY.tall : BODY.half); return true; }
    } else {
      const lead = this.low(axis);
      for (let k = Math.floor(lead + NEAR) - 1; k + 1 > lead + far; k--) if (shut(k)) { this.pos[axis] = k + 1 + (axis === 1 ? 0 : BODY.half); return true; }
    }
    this.pos[axis] += far;
    return false;
  }

  // `ahead` and `right` run from -1 to 1. `hop` climbs single blocks without the jump button.
  step(dt, { ahead = 0, right = 0, jump = false, hop = false } = {}) {
    const wet = this.wet;
    const size = Math.max(1, Math.hypot(ahead, right));
    const pace = (wet ? SWIM : WALK) / size;
    const [s, c] = [Math.sin(this.yaw), Math.cos(this.yaw)];
    const want = [(right * c - ahead * s) * pace, (-ahead * c - right * s) * pace];
    const grip = 1 - Math.exp(-dt * (this.grounded ? 16 : wet ? 6 : 5));
    this.speed[0] += (want[0] - this.speed[0]) * grip;
    this.speed[2] += (want[1] - this.speed[2]) * grip;

    const was = this.speed[1];
    if (wet) this.speed[1] += ((jump ? 3.4 : -1.6) - was) * (1 - Math.exp(-dt * 6));
    else {
      if (jump && this.grounded) this.speed[1] = LEAP;
      this.speed[1] = Math.max(-FALL, this.speed[1] - GRAVITY * dt);
    }
    // Taking off starts at full speed, so that slow and fast screens jump equally high.
    const rise = wet || !(jump && this.grounded) ? (was + this.speed[1]) / 2 : LEAP - (GRAVITY * dt) / 2;
    this.grounded = false;
    if (this.slide(1, rise * dt)) {
      this.grounded = rise < 0;
      this.speed[1] = 0;
    }
    for (const axis of [0, 2]) {
      const far = this.speed[axis] * dt;
      if (!this.slide(axis, far)) continue;
      const nudge = Math.sign(far) * 0.05;
      const up = wet ? CLAMBER : 1.02;
      const clear = this.fits(0, up, 0) && this.fits(axis ? 0 : nudge, up, axis ? nudge : 0);
      const wanted = Math.sign(want[axis ? 1 : 0]) === Math.sign(far);
      this.speed[axis] = 0;
      if (!clear || !wanted) continue;
      if (wet) this.speed[1] = Math.sqrt(2 * GRAVITY * CLAMBER); // out onto the bank
      else if (hop && this.grounded) { this.speed[1] = LEAP; this.grounded = false; }
    }
  }

  target() { return this.world.look(this.eye, this.way); }

  // Takes away the block being looked at. Returns what it was, or null.
  dig() {
    const hit = this.target();
    if (!hit) return null;
    const [x, y, z] = hit.block, { world } = this;
    const was = world.get(x, y, z);
    if (was === B.bedrock) return null;
    const flood = [[0, 1, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]]
      .some(([i, j, k]) => inside(x + i, y + j, z + k) && world.get(x + i, y + j, z + k) === B.water);
    world.set(x, y, z, flood ? B.water : B.air);
    return was;
  }

  // Puts a block against the side being looked at. Returns 'ok', or why not: 'far', 'self' or 'edge'.
  build(b) {
    const hit = this.target();
    if (!hit) return 'far';
    if (!inside(...hit.front)) return 'edge';
    if (this.fills(...hit.front)) return 'self';
    this.world.set(...hit.front, b);
    return 'ok';
  }

  // Lifts the player out of anything solid.
  free() {
    while (!this.fits() && this.pos[1] < HIGH) this.pos[1] = Math.floor(this.pos[1]) + 1;
  }
}

// ---------------------------------------------------------------- saving

// Changed cells in order: the gap since the last one, seven bits to a byte, then the block.
function packEdits(world) {
  const bytes = [];
  let last = -1;
  for (let cell = 0; cell < world.cells.length; cell++) {
    if (world.cells[cell] === world.base[cell]) continue;
    let gap = cell - last;
    last = cell;
    while (gap > 127) { bytes.push((gap & 127) | 128); gap = Math.floor(gap / 128); }
    bytes.push(gap, world.cells[cell]);
  }
  const text = [];
  for (let i = 0; i < bytes.length; i += 8192) text.push(String.fromCharCode(...bytes.slice(i, i + 8192)));
  return btoa(text.join(''));
}

// Reads as many edits as make sense. `whole` is false if any did not.
function readEdits(text) {
  const edits = [];
  if (typeof text !== 'string') return { edits, whole: false };
  // One bad character makes `atob` refuse everything, so only the good part before it is read.
  const good = /^[A-Za-z0-9+/]*={0,2}/.exec(text)[0];
  const raw = atob(good.slice(0, good.length - (good.length % 4)));
  let cell = -1, i = 0;
  while (i < raw.length) {
    let gap = 0, scale = 1, byte;
    do {
      byte = raw.charCodeAt(i++);
      gap += (byte & 127) * scale;
      scale *= 128;
    } while (byte > 127 && i < raw.length && scale < 1e9);
    const b = raw.charCodeAt(i++);
    cell += gap;
    // Written this way round so that a missing byte, which is NaN, also fails.
    if (!(byte < 128 && gap > 0 && cell >= LAYER && cell < LAYER * HIGH && b < BLOCKS.length && b !== B.bedrock)) return { edits, whole: false };
    edits.push([cell, b]);
  }
  return { edits, whole: good === text && text.length % 4 === 0 };
}

const packSave = (world, player, slot) => JSON.stringify({
  version: 1,
  maker: MAKER,
  seed: world.seed,
  edits: packEdits(world),
  at: player.pos.map(v => Math.round(v * 1000) / 1000),
  look: [player.yaw, player.pitch].map(v => Math.round(v * 1000) / 1000),
  slot,
});

// Returns { world, player, slot, whole }, or null if there is no telling which world it was.
// `whole` is false if something was lost, so the caller can keep a copy of the text.
function readSave(text) {
  let data;
  try { data = JSON.parse(text); } catch { return null; }
  if (data?.version !== 1 || data.maker !== MAKER || !Number.isInteger(data.seed) || data.seed < 0 || data.seed > 0xffffffff) return null;
  const { edits, whole } = readEdits(data.edits);
  const world = new World(data.seed, edits);
  const numbers = (list, n) => Array.isArray(list) && list.length === n && list.every(Number.isFinite);
  const [x, y, z] = numbers(data.at, 3) ? data.at : [-1, -1, -1];
  const known = x >= BODY.half - 0.001 && z >= BODY.half - 0.001 && x <= WIDE - BODY.half + 0.001 && z <= WIDE - BODY.half + 0.001 && y >= 0 && y < HIGH + 20;
  const player = new Player(world, known ? { x: clamp(x, BODY.half, WIDE - BODY.half), y, z: clamp(z, BODY.half, WIDE - BODY.half) } : world.start);
  if (numbers(data.look, 2)) [player.yaw, player.pitch] = [data.look[0] % (Math.PI * 2), clamp(data.look[1], -1.55, 1.55)];
  // Saved positions are rounded, which can leave the feet a hair inside the ground.
  if (!player.fits() && player.fits(0, 0.002, 0)) player.pos[1] += 0.002;
  player.free();
  return { world, player, slot: HOTBAR[data.slot] === undefined ? 0 : data.slot, whole };
}
