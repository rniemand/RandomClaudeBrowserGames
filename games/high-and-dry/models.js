// The shape of the hill, and everything that stands on it. All simple shapes, merged and drawn as crowds.
// The city is one long ramp that winds down from the top. A place on it is a `turn`: 0 at the top, 1 after once round.

const STEP = 0.55; // how much lower each plot lies than the last
const TOP = 0.9; // height of the summit; plot 0 lies at 0
const TAU = Math.PI * 2;
const TURNS = RINGS.length;

const highOf = i => -STEP * i;
// Distance from the middle to the inner edge of the ramp. Its outer edge is the inner edge one turn later.
const ramp = turn => 2.6 + 3.2 * turn + 0.45 * turn * turn;
// Keeps the hill from being a perfect circle.
const bulge = angle => 1 + 0.05 * Math.sin(3 * angle + 1) + 0.035 * Math.sin(5 * angle + 2.2) + 0.02 * Math.sin(8 * angle);
const plotAt = turn => {
  const ring = Math.floor(turn);
  if (ring >= TURNS) return LAST;
  return RINGS.slice(0, ring).reduce((a, b) => a + b, 0) + Math.floor((turn - ring) * RINGS[ring] + 1e-6);
};
const RIM = ramp(TURNS + 1) + 1.5;
const FLOOR = highOf(LAST) - 2.5;
// Height of the ground. Far out it is only sea.
function groundAt(x, z) {
  const angle = (Math.atan2(z, x) + TAU) % TAU;
  const r = Math.hypot(x, z) / bulge(angle);
  let turn = angle / TAU;
  if (r < ramp(turn)) return TOP;
  while (turn < TURNS && r >= ramp(turn + 1)) turn++;
  return turn < TURNS ? highOf(plotAt(turn)) : r < RIM ? FLOOR : -60;
}
const spot = (turn, across) => {
  const angle = turn * TAU;
  const r = (ramp(turn) * (1 - across) + ramp(turn + 1) * across) * bulge(angle);
  return [Math.cos(angle) * r, Math.sin(angle) * r];
};

// ---------------------------------------------------------------- shapes

const STONE = 0xf3e6d0, STONE2 = 0xe2cdaa, ROOF = 0xe06a45, TEAL = 0x2f9c9a, GOLD = 0xf5b93d, LEAF = 0x6aa84a, LEAF2 = 0x3f8453, BLOSSOM = 0xf49ab0, WOOD = 0x8a5a3c, BLUE = 0x3b6fb5, LAMP = 0xffc977, WHITE = 0xfffaf0, BRONZE = 0x58a893, DARK = 0x4a3a4c;
const BLOB = new THREE.IcosahedronGeometry(1, 1);
const DRUM = new THREE.CylinderGeometry(1, 1, 1, 10);
const TAPER = new THREE.CylinderGeometry(0.72, 1, 1, 8);
const CONE = new THREE.ConeGeometry(1, 1, 8);
const HIP = new THREE.ConeGeometry(0.7071, 1, 4, 1).rotateY(Math.PI / 4); // a roof, 1 wide
const DOME = new THREE.SphereGeometry(1, 14, 6, 0, TAU, 0, Math.PI / 2);
const HOOP = new THREE.TorusGeometry(1, 0.05, 5, 40);

// Glow above 0 lights up at night. Below 0 it always shines.
const bit = (shape, color, at, size, turn, glow = 0) => {
  const g = part(shape, color, at, size, turn);
  g.setAttribute('glow', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(glow), 1));
  return g;
};
const join = bits => THREE.mergeGeometries(bits);

const house = (floors, w, d, roof) => {
  const h = 0.62 * floors;
  const bits = [bit(BOX, STONE, [0, h / 2, 0], [w, h, d]), bit(HIP, roof, [0, h + 0.24, 0], [w * 1.16, 0.48, d * 1.16]), bit(BOX, WOOD, [w * 0.18, 0.18, d / 2], [0.17, 0.34, 0.04])];
  for (let f = 0; f < floors; f++) {
    for (const x of f ? [-0.24, 0.24] : [-0.22]) for (const s of [1, -1]) bits.push(bit(BOX, LAMP, [x * w, f * 0.62 + 0.38, (s * d) / 2], [0.15, 0.2, 0.05], undefined, 1.6));
    for (const s of [1, -1]) bits.push(bit(BOX, LAMP, [(s * w) / 2, f * 0.62 + 0.38, 0], [0.05, 0.2, 0.15], undefined, 1.6));
  }
  return bits;
};
const window8 = (y, r, h = 0.3, w = 0.16, n = 8) => Array.from({ length: n }, (_, i) => bit(BOX, LAMP, [Math.cos((i / n) * TAU) * r, y, Math.sin((i / n) * TAU) * r], [0.08, h, w], [0, (-i / n) * TAU, 0], 1.8));
const column = (x, z, h, r = 0.09) => [bit(DRUM, WHITE, [x, h / 2, z], [r, h, r]), bit(BOX, STONE, [x, h, z], [r * 3, 0.07, r * 3])];

// What the quarters are made of. Each is drawn once for every place it stands in.
const PIECES = {
  house1: () => join(house(1, 0.9, 0.8, ROOF)),
  house2: () => join(house(2, 0.9, 0.85, ROOF)),
  house3: () => join([...house(3, 0.95, 0.9, TEAL), bit(BOX, STONE2, [0.62, 0.5, 0], [0.5, 1, 0.6]), bit(HIP, ROOF, [0.62, 1.17, 0], [0.6, 0.36, 0.7])]),
  house4: () => join([...house(4, 0.95, 0.95, TEAL), bit(DRUM, STONE, [0.5, 1.6, 0.4], [0.27, 3.2, 0.27]), bit(CONE, GOLD, [0.5, 3.5, 0.4], [0.36, 0.7, 0.36])]),
  stall: () => join([...[-0.35, 0.35].flatMap(x => [-0.25, 0.25].map(z => bit(BOX, WOOD, [x, 0.3, z], [0.05, 0.6, 0.05]))), bit(HIP, 0xffffff, [0, 0.74, 0], [1, 0.34, 0.8]), bit(BOX, STONE2, [0, 0.15, 0], [0.7, 0.24, 0.45]), bit(BLOB, LAMP, [0, 0.5, 0.3], [0.07], undefined, 2.5)]),
  hall: () => join([bit(BOX, STONE, [0, 0.55, 0], [2, 1.1, 1.3]), bit(HIP, ROOF, [0, 1.5, 0], [2.3, 0.85, 1.6]), bit(BOX, GOLD, [0, 2, 0], [0.12, 0.4, 0.12]), ...[-0.7, -0.23, 0.23, 0.7].flatMap(x => [1, -1].map(s => bit(BOX, LAMP, [x, 0.5, s * 0.65], [0.26, 0.6, 0.05], undefined, 1.6)))]),
  belfry: () => join([bit(BOX, STONE, [0, 1.5, 0], [0.95, 3, 0.95]), bit(BOX, STONE2, [0, 3, 0], [1.15, 0.14, 1.15]), ...[-0.4, 0.4].flatMap(x => [-0.4, 0.4].map(z => bit(BOX, WHITE, [x, 3.5, z], [0.16, 0.9, 0.16]))), bit(CONE, GOLD, [0, 3.5, 0], [0.32, 0.62, 0.32], undefined, -0.25), bit(BOX, STONE2, [0, 4, 0], [1.15, 0.14, 1.15]), bit(HIP, TEAL, [0, 4.7, 0], [1.2, 1.3, 1.2]), bit(BALL, GOLD, [0, 5.4, 0], [0.1], undefined, -0.8), ...[0.9, 1.9].flatMap(y => [0, 1, 2, 3].map(i => bit(BOX, LAMP, [Math.sin((i * TAU) / 4) * 0.48, y, Math.cos((i * TAU) / 4) * 0.48], [i % 2 ? 0.05 : 0.2, 0.5, i % 2 ? 0.2 : 0.05], undefined, 1.7)))]),
  chapel: () => join([bit(BOX, STONE, [0, 0.45, 0], [0.8, 0.9, 1.3]), bit(HIP, TEAL, [0, 1.2, 0], [1, 0.65, 1.5]), ...[1, -1].flatMap(s => [-0.35, 0.35].map(z => bit(BOX, LAMP, [s * 0.4, 0.5, z], [0.05, 0.45, 0.17], undefined, 1.7)))]),
  tree: () => join([bit(DRUM, WOOD, [0, 0.2, 0], [0.07, 0.4, 0.07]), bit(BLOB, LEAF, [0, 0.72, 0], [0.42, 0.44, 0.42]), bit(BLOB, LEAF2, [0.2, 0.54, 0.14], [0.27])]),
  cypress: () => join([bit(CONE, LEAF2, [0, 0.85, 0], [0.22, 1.7, 0.22]), bit(DRUM, WOOD, [0, 0.06, 0], [0.06, 0.12, 0.06])]),
  blossom: () => join([bit(DRUM, WOOD, [0, 0.28, 0], [0.08, 0.56, 0.08], [0, 0, 0.1]), bit(BLOB, BLOSSOM, [0, 0.95, 0], [0.56, 0.44, 0.56]), bit(BLOB, 0xffc4cf, [-0.28, 0.76, 0.2], [0.32]), bit(BLOB, 0xffd9dc, [0.3, 1.05, -0.12], [0.3])]),
  bed: () => join([bit(BOX, LEAF2, [0, 0.09, 0], [1, 0.18, 0.5]), ...[[-0.35, 0xff6f61], [-0.12, 0xffd15c], [0.12, 0xffffff], [0.35, 0xc77dff]].flatMap(([x, c]) => [bit(BLOB, c, [x, 0.22, 0.08], [0.11]), bit(BLOB, c, [x + 0.05, 0.22, -0.12], [0.09])])]),
  fountain: () => join([bit(DRUM, STONE2, [0, 0.12, 0], [0.9, 0.24, 0.9]), bit(DRUM, 0x7fe0e6, [0, 0.22, 0], [0.78, 0.08, 0.78], undefined, 0.3), bit(DRUM, STONE, [0, 0.5, 0], [0.12, 0.9, 0.12]), bit(DRUM, WHITE, [0, 0.9, 0], [0.4, 0.08, 0.4]), bit(CONE, 0xcff6fa, [0, 1.15, 0], [0.14, 0.5, 0.14], undefined, -0.25), bit(CONE, 0xbdf0f5, [0, 0.55, 0], [0.42, 0.7, 0.42], undefined, 0.2)]),
  pavilion: () => join([bit(DRUM, STONE2, [0, 0.08, 0], [1, 0.16, 1]), ...Array.from({ length: 8 }, (_, i) => column(Math.cos((i * TAU) / 8) * 0.8, Math.sin((i * TAU) / 8) * 0.8, 1.2, 0.06)).flat(), bit(DOME, TEAL, [0, 1.22, 0], [0.98, 0.72, 0.98]), bit(BALL, GOLD, [0, 2, 0], [0.1], undefined, -0.6), bit(BLOB, LAMP, [0, 0.8, 0], [0.13], undefined, 2.5)]),
  ship: () => join([bit(BOX, WOOD, [0, 0.42, 0], [0.62, 0.4, 1.5]), bit(CONE, WOOD, [0, 0.42, 1.05], [0.31, 0.62, 0.21], [Math.PI / 2, 0, 0]), bit(BOX, ROOF, [0, 0.64, 0], [0.68, 0.07, 1.55]), bit(BOX, WOOD, [0, 1.6, 0], [0.06, 2.1, 0.06]), bit(BOX, WHITE, [0, 1.75, 0.08], [1.25, 1.1, 0.05], [0.12, 0, 0]), bit(BOX, ROOF, [0, 1.75, 0.12], [0.3, 1.12, 0.05], [0.12, 0, 0]), bit(BLOB, LAMP, [0, 0.95, -0.66], [0.08], undefined, 2.5)]),
  crane: () => join([bit(BOX, STONE2, [0, 0.5, 0], [0.8, 1, 0.8]), bit(BOX, WOOD, [0, 1.8, 0], [0.16, 2, 0.16]), bit(BOX, WOOD, [0, 2.7, 0.6], [0.12, 0.12, 2.2], [-0.28, 0, 0]), bit(BOX, DARK, [0, 2.2, 1.6], [0.03, 1.5, 0.03]), bit(BOX, GOLD, [0, 1.4, 1.6], [0.34, 0.3, 0.34])]),
  store: () => join([bit(BOX, 0xd9a87c, [0, 0.45, 0], [1.1, 0.9, 1.4]), bit(HIP, BLUE, [0, 1.17, 0], [1.3, 0.55, 1.6]), bit(BOX, LAMP, [0, 0.35, 0.7], [0.45, 0.55, 0.05], undefined, 1.4)]),
  library: () => join([bit(BOX, STONE2, [0, 0.12, 0], [2.7, 0.24, 2]), bit(BOX, STONE, [0, 0.95, 0], [1.9, 1.45, 1.2]), ...[-1.1, -0.66, -0.22, 0.22, 0.66, 1.1].flatMap(x => [0.82, -0.82].flatMap(z => column(x, z, 1.6).map(g => g.translate(0, 0.2, 0)))), bit(BOX, WHITE, [0, 1.9, 0], [2.7, 0.2, 2]), bit(DRUM, STONE, [0, 2.25, 0], [0.72, 0.5, 0.72]), ...window8(2.25, 0.72, 0.26, 0.14), bit(DOME, BLUE, [0, 2.5, 0], [0.78, 0.76, 0.78]), bit(BALL, GOLD, [0, 3.35, 0], [0.13], undefined, -0.7), bit(BOX, LAMP, [0, 0.8, 0.61], [0.4, 0.95, 0.05], undefined, 1.8), bit(BOX, LAMP, [0, 0.8, -0.61], [0.4, 0.95, 0.05], undefined, 1.8)]),
  study: () => join([bit(BOX, STONE, [0, 0.65, 0], [0.9, 1.3, 0.9]), bit(DOME, BLUE, [0, 1.3, 0], [0.5, 0.5, 0.5]), ...[0, 1, 2, 3].map(i => bit(BOX, LAMP, [Math.sin((i * TAU) / 4) * 0.45, 0.7, Math.cos((i * TAU) / 4) * 0.45], [i % 2 ? 0.05 : 0.24, 0.6, i % 2 ? 0.24 : 0.05], undefined, 1.7))]),
  observatory: () => join([bit(DRUM, STONE, [0, 0.9, 0], [1.1, 1.8, 1.1]), ...window8(0.8, 1.1, 0.6), bit(DRUM, GOLD, [0, 1.85, 0], [1.2, 0.13, 1.2]), bit(DOME, 0x5a4a9c, [0, 1.9, 0], [1.08, 1.05, 1.08]), bit(BOX, 0xbfe6ff, [0, 2.45, 0.66], [0.3, 0.85, 0.2], [-0.72, 0, 0], -0.5), bit(DRUM, GOLD, [0, 2.75, 1], [0.13, 1.3, 0.13], [0.85, 0, 0])]),
  dish: () => join([bit(BOX, STONE, [0, 0.4, 0], [0.6, 0.8, 0.6]), bit(HOOP, GOLD, [0, 1.3, 0], [0.5, 0.5, 0.9]), bit(HOOP, GOLD, [0, 1.3, 0], [0.4, 0.4, 0.9], [Math.PI / 2, 0.4, 0]), bit(BALL, 0xbfe6ff, [0, 1.3, 0], [0.16], undefined, -0.7)]),
  obelisk: () => join([bit(BOX, STONE2, [0, 0.15, 0], [0.9, 0.3, 0.9]), bit(TAPER, GOLD, [0, 1.7, 0], [0.26, 2.9, 0.26], undefined, -0.12), bit(CONE, 0xfff0b8, [0, 3.4, 0], [0.21, 0.55, 0.21], undefined, -1)]),
  arch: () => join([bit(BOX, STONE, [-0.5, 0.75, 0.06], [0.2, 1.5, 0.2]), bit(BOX, STONE, [0.5, 0.75, 0.06], [0.2, 1.5, 0.2]), bit(BOX, STONE2, [0, 1.52, 0.08], [1.3, 0.16, 0.26]), bit(BOX, 0x8a5a44, [0, 0.7, 0.03], [0.8, 1.45, 0.06], undefined, 1.9)]),
  lamp: () => join([bit(BOX, DARK, [0, 0.35, 0], [0.05, 0.7, 0.05]), bit(BLOB, LAMP, [0, 0.74, 0], [0.09], undefined, 3)]),
  pennant: () => join([bit(BOX, WOOD, [0, 0.9, 0], [0.05, 1.8, 0.05]), bit(BOX, 0xffffff, [0.24, 1.5, 0], [0.46, 0.5, 0.03])]),
  pillar: () => join([bit(DRUM, 0xb9b7a4, [0, 0.45, 0], [0.13, 0.9, 0.13], [0, 0, 0.12]), bit(DRUM, 0xa8a895, [0.5, 0.12, 0.2], [0.13, 0.8, 0.13], [0.2, 0.5, 1.5]), bit(BOX, 0xc4bfa8, [-0.4, 0.1, -0.2], [0.4, 0.25, 0.3], [0.2, 0.5, 0.1])]),
  coral: () => join([bit(CONE, 0xff7f6b, [0, 0.35, 0], [0.12, 0.8, 0.12], [0, 0, 0.2]), bit(CONE, 0xff9d7a, [0.16, 0.28, 0.1], [0.1, 0.6, 0.1], [0.3, 0, -0.5]), bit(CONE, 0xf2607d, [-0.14, 0.25, -0.05], [0.1, 0.55, 0.1], [-0.2, 0, 0.6]), bit(BLOB, 0x8fd0a0, [0.35, 0.06, -0.2], [0.18, 0.12, 0.18])]),
  wall: () => join([bit(BOX, 0xb0ab97, [0, 0.35, 0], [1.1, 0.7, 0.22]), bit(BOX, 0xa39f8c, [0.35, 0.8, 0], [0.4, 0.5, 0.22]), bit(BLOB, 0x6fa58a, [-0.3, 0.65, 0.1], [0.26, 0.12, 0.2])]),
};

// For each kind: what stands in the middle, what fills the rest of the plot, and how tightly.
const HOUSES = ['house1', 'house2', 'house3', 'house4'];
const QUARTERS = {
  home: { hero: null, fill: HOUSES, gap: 1.25, extra: ['tree', 'lamp'] },
  market: { hero: 'hall', fill: ['stall'], gap: 1.15, extra: ['lamp', 'pennant'] },
  belfry: { hero: 'belfry', fill: ['chapel', 'cypress'], gap: 1.5, extra: ['cypress', 'lamp'] },
  garden: { hero: 'fountain', fill: ['blossom', 'bed', 'tree', 'blossom'], gap: 1.05, extra: ['tree', 'lamp'] },
  harbour: { hero: 'ship', fill: ['store', 'ship', 'crane'], gap: 1.9, extra: ['pennant', 'lamp'] },
  library: { hero: 'library', fill: ['study', 'cypress'], gap: 1.5, extra: ['bed', 'lamp'] },
  observatory: { hero: 'observatory', fill: ['dish', 'house2'], gap: 1.6, extra: ['cypress', 'lamp'] },
};
const HERO_ROOM = { hall: 1.5, belfry: 0.95, fountain: 1.1, ship: 1.1, library: 1.7, observatory: 1.4, pavilion: 1.2 };
const CLOTHS = [0xff8a70, 0xffd16b, 0x7ed3cc, 0xffffff, 0xf7a3bb];

// Wonders stand on the ramp, one on each terrace, the size of the terrace.
const SITES = [[0.55, 0.52], [1.13, 0.52], [2.62, 0.52], [3.2, 0.5], [4.72, 0.5], [5.3, 0.5], [5.8, 0.5]].map(([turn, across], n) => {
  const [x, z] = spot(turn, across);
  return { x, z, y: highOf(plotAt(turn)), plot: plotAt(turn), size: 0.8 + 0.3 * n - (n > 5 ? 0.3 : 0), angle: turn * TAU };
});

// Everything on one plot: [piece, x, z, turn, size, tint]. `tier` is how often its kind has doubled.
function layOut(i, plot, tier) {
  const ring = ringOf(i);
  const from = turnOf(i);
  const to = i === LAST - 1 ? TURNS : turnOf(i + 1);
  const chance = dice(hash(`plot ${i} ${plot?.kind}`));
  const size = 0.82 + 0.07 * ring;
  const out = [];
  const taken = SITES.filter(s => Math.abs(s.plot - i) < 2).map(s => [s.x, s.z, 1.75 * s.size]);
  const middle = (from + to) / 2;
  const width = (ramp(middle + 1) - ramp(middle)) * bulge(middle * TAU);
  const add = (piece, x, z, turn, s = size, tint = 0xffffff) => out.push([piece, x, z, turn, s, tint]);
  // Tries `n` times to find room `gap` wide, and calls make() for each.
  const scatter = (n, gap, make, edge = 0.62) => {
    for (let t = 0; t < n; t++) {
      const turn = from + (to - from) * (0.02 + 0.96 * chance.fraction());
      const across = (edge + (width - 2 * edge - 0.15) * chance.fraction()) / width;
      const [x, z] = spot(turn, across);
      const near = Math.min((turn - from) * TAU * Math.hypot(x, z), (to - turn) * TAU * Math.hypot(x, z));
      if (near < gap * 0.4 || taken.some(([a, b, r]) => (a - x) ** 2 + (b - z) ** 2 < (r + gap / 2) ** 2)) continue;
      taken.push([x, z, gap / 2]);
      make(x, z, Math.PI / 2 - turn * TAU, across);
    }
  };
  const area = width * (to - from) * TAU * Math.hypot(...spot(middle, 0.5));
  if (!plot) {
    scatter(Math.min(26, area * 0.5), 1.3, (x, z) => add(chance.pick(['pillar', 'coral', 'wall', 'coral']), x, z, chance.fraction() * TAU, size * (0.9 + 0.5 * chance.fraction())));
    return out;
  }
  const q = QUARTERS[plot.kind];
  const facing = Math.PI / 2 - middle * TAU;
  const big = size * (1 + 0.1 * Math.min(tier, 5)) * (plot.grand ? 1.3 : 1);
  if (q.hero) {
    // Wide plots have room for more than one.
    const heroes = Math.max(1, Math.round(area / 75));
    let left = heroes;
    for (let t = 0; t < 60 && left; t++) {
      const turn = from + ((to - from) * (heroes - left + 0.5 + (t ? (chance.fraction() - 0.5) * 0.9 : 0))) / heroes;
      const [x, z] = spot(turn, 0.5 + (t ? (chance.fraction() - 0.5) * 0.5 : 0));
      const room = HERO_ROOM[q.hero] * big;
      if (taken.some(([a, b, r]) => (a - x) ** 2 + (b - z) ** 2 < (r + room) ** 2)) continue;
      taken.push([x, z, room]);
      add(q.hero, x, z, Math.PI / 2 - turn * TAU, big);
      left--;
    }
  }
  if (plot.grand) scatter(12, 1, (x, z, turn) => out.filter(o => o[0] === 'obelisk').length < 1 + ring / 2 && add('obelisk', x, z, turn, size * 1.1));
  scatter(Math.min(220, area * 4), q.gap * size, (x, z, turn) => {
    const piece = q.fill === HOUSES ? HOUSES[clamp(Math.floor(tier * 0.75 + chance.fraction() * 1.5), 0, 3)] : chance.pick(q.fill);
    const tint = piece === 'stall' ? chance.pick(CLOTHS) : chance.pick([0xffffff, 0xfff1e0, 0xf3f0ff, 0xffe9dc]);
    add(piece, x, z, turn + chance.pick(piece[0] === 'h' ? [0, 0, Math.PI, 0.12] : [0, 0.3, -0.3]), size * (0.9 + 0.25 * chance.fraction()), tint);
  });
  scatter(Math.min(60, area * 1.5), 0.55 * size, (x, z, turn) => {
    const piece = chance.pick(q.extra);
    add(piece, x, z, turn, size * (0.8 + 0.4 * chance.fraction()), piece === 'pennant' ? chance.pick(CLOTHS) : 0xffffff);
  }, 0.4);
  return out;
}

// Trees and flowers round the citadel.
function laySummit() {
  const chance = dice(5);
  const out = [];
  for (let i = 0; i < 90 && out.length < 30; i++) {
    const turn = chance.fraction();
    const most = ramp(turn) - 0.45;
    const r = 2.5 + (most - 2.5) * chance.fraction();
    const [x, z] = [Math.cos(turn * TAU) * r * bulge(turn * TAU), Math.sin(turn * TAU) * r * bulge(turn * TAU)];
    if (most < 2.6 || out.some(o => Math.hypot(o[1] - x, o[2] - z) < 0.7)) continue;
    out.push([chance.pick(['tree', 'blossom', 'cypress', 'bed', 'lamp']), x, z, chance.fraction() * TAU, 0.8 + 0.3 * chance.fraction(), 0xffffff]);
  }
  return out;
}

// ---------------------------------------------------------------- the hill

// The ground, with its cliffs and steps, as one shape.
function makeHill() {
  const at = [];
  const colors = [];
  const color = new THREE.Color();
  const chance = dice(7);
  const tri = (a, b, c, tone) => {
    at.push(...a, ...b, ...c);
    color.set(tone).multiplyScalar(0.93 + 0.14 * chance.fraction());
    for (let i = 0; i < 3; i++) colors.push(color.r, color.g, color.b);
  };
  const quad = (a, b, c, d, tone) => {
    tri(a, b, c, tone);
    tri(a, c, d, tone);
  };
  const point = (turn, k, y) => {
    const r = k * bulge(turn * TAU);
    return [Math.cos(turn * TAU) * r, y, Math.sin(turn * TAU) * r];
  };
  const PAVE = [0xe8d5b2, 0xdfcaa4, 0xead9ba];
  const GRASS = [0x8fb861, 0x7fae5a, 0x9cc069];
  const CLIFF = [0xf0dcb8, 0xd3b89c, 0x9f8c94];
  for (let i = 0; i < LAST; i++) {
    const from = turnOf(i);
    const to = i === LAST - 1 ? TURNS : turnOf(i + 1);
    const ring = ringOf(i);
    const n = 5 + ring * 2;
    const y = highOf(i);
    const lanes = 4;
    for (let s = 0; s < n; s++) {
      const a = from + ((to - from) * s) / n;
      const b = from + ((to - from) * (s + 1)) / n;
      for (let l = 0; l < lanes; l++) {
        const [p, q] = [l / lanes, (l + 1) / lanes];
        const r = (t, m) => ramp(t) * (1 - m) + ramp(t + 1) * m;
        const tone = chance.pick(l === lanes - 1 || l === 0 ? PAVE : GRASS);
        quad(point(a, r(a, p), y), point(b, r(b, p), y), point(b, r(b, q), y), point(a, r(a, q), y), tone);
      }
      // A low wall along the edge, and the cliff below it.
      const [ra, rb] = [ramp(a + 1), ramp(b + 1)];
      const w = 0.22;
      quad(point(a, ra - w, y), point(b, rb - w, y), point(b, rb - w, y + 0.24), point(a, ra - w, y + 0.24), 0xf3e6d0);
      quad(point(a, ra - w, y + 0.24), point(b, rb - w, y + 0.24), point(b, rb, y + 0.24), point(a, ra, y + 0.24), 0xfff4de);
      const bottom = b + 1 > TURNS ? FLOOR : highOf(plotAt(b + 1 - 1e-4)) - 0.1;
      const rows = 3;
      for (let k = 0; k < rows; k++) {
        const [h1, h2] = [y + 0.24 + ((bottom - y - 0.24) * k) / rows, y + 0.24 + ((bottom - y - 0.24) * (k + 1)) / rows];
        quad(point(a, ra + 0.12 * k, h1), point(b, rb + 0.12 * k, h1), point(b, rb + 0.12 * (k + 1), h2), point(a, ra + 0.12 * (k + 1), h2), CLIFF[k]);
      }
    }
    // The step down from the plot before, or from the summit.
    const above = i ? highOf(i - 1) : TOP;
    quad(point(from, ramp(from), above), point(from, ramp(from), y - 0.1), point(from, ramp(from + 1), y - 0.1), point(from, ramp(from + 1), above), 0xd8bf9c);
    for (let s = 0; s < 3; s++) {
      const m = 0.42 + 0.02 * ring;
      const [c, d] = [m, m + 1.1 / (ramp(from + 1) - ramp(from))].map(k => ramp(from) * (1 - k) + ramp(from + 1) * k);
      const h = y + ((above - y) * (3 - s)) / 4;
      const t = [s, s + 1].map(k => from + (k * 0.2) / (TAU * ramp(from + 0.5)));
      quad(point(t[0], c, h), point(t[1], c, h), point(t[1], d, h), point(t[0], d, h), 0xfff4de);
      quad(point(t[1], c, h), point(t[1], c, y), point(t[1], d, y), point(t[1], d, h), 0xe2cdaa);
    }
  }
  // The summit.
  const n = 40;
  for (let s = 0; s < n; s++) {
    const [a, b] = [s / n, (s + 1) / n];
    const [ra, rb] = [ramp(a), ramp(Math.min(b, 0.9999))];
    tri([0, TOP, 0], point(b, rb, TOP), point(a, ra, TOP), chance.pick(GRASS));
    const y = highOf(plotAt(a)) - 0.1;
    quad(point(a, ra, TOP), point(b, rb, TOP), point(b, rb, y), point(a, ra, y), CLIFF[0]);
  }
  quad([0, TOP, 0], [ramp(1) * bulge(0), TOP, 0], [ramp(1) * bulge(0), -3, 0], [0, -3, 0], CLIFF[0]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(at), 3));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(colors), 3));
  g.setAttribute('glow', new THREE.BufferAttribute(new Float32Array(at.length / 3), 1));
  g.computeVertexNormals();
  return g;
}

// Arches along the cliffs, two rows where they are high. They light up at night.
function layArches() {
  const out = [];
  for (let turn = 1.02; turn < TURNS + 1; ) {
    const plot = plotAt(turn - 1);
    const top = highOf(plot);
    const below = turn < TURNS ? highOf(plotAt(turn)) : FLOOR;
    const r = ramp(turn) * bulge(turn * TAU);
    for (let k = 0; k < Math.min(2, Math.floor((top - below) / 2.1)); k++) {
      const out2 = 0.05 + 0.25 * ((top - below - (k + 1) * 2 + 0.3) > 0 ? 1 - k * 0.5 : 0.4);
      out.push(['arch', Math.cos(turn * TAU) * (r + out2), Math.sin(turn * TAU) * (r + out2), Math.PI / 2 - turn * TAU, 1.05, 0xffffff, below + 0.02 + k * 2]);
    }
    turn += 2.1 / (TAU * r);
  }
  return out;
}

// ---------------------------------------------------------------- the citadel and the wonders

// On the summit. It gets grander with every finished terrace, `stage` 0 to 6.
function makeCitadel(stage) {
  const h = 3.4 + stage * 2.5;
  const r = 0.85 + stage * 0.09;
  const bits = [];
  const levels = 1 + stage;
  for (let l = 0; l < levels; l++) {
    const w = r * (1 - (l / levels) * 0.45);
    const y = (h * l) / levels;
    const tall = h / levels;
    bits.push(bit(DRUM, l % 2 ? WHITE : STONE, [0, y + tall / 2, 0], [w, tall, w]), bit(DRUM, l % 2 ? TEAL : GOLD, [0, y + tall, 0], [w * 1.12, 0.12, w * 1.12]), ...window8(y + tall * 0.5, w, tall * 0.35, 0.17));
  }
  const top = r * 0.6;
  bits.push(...Array.from({ length: 6 }, (_, i) => column(Math.cos((i * TAU) / 6) * top, Math.sin((i * TAU) / 6) * top, 0.9, 0.07).map(g => g.translate(0, h, 0))).flat());
  bits.push(bit(BALL, 0xffdf9a, [0, h + 0.45, 0], [0.24 + stage * 0.03], undefined, -2.6), bit(CONE, GOLD, [0, h + 1.7 + stage * 0.12, 0], [top * 1.35, 1.6 + stage * 0.24, top * 1.35], undefined, -0.12));
  for (let i = 0; i < stage; i++) {
    const a = (i / 6) * TAU + 0.5;
    const tall = h * (0.34 + 0.07 * ((i * 3) % 4));
    const [x, z] = [Math.cos(a) * (r + 0.75), Math.sin(a) * (r + 0.75)];
    bits.push(bit(DRUM, STONE, [x, tall / 2, z], [0.42, tall, 0.42]), bit(CONE, i % 2 ? TEAL : ROOF, [x, tall + 0.6, z], [0.56, 1.3, 0.56]), bit(BALL, GOLD, [x, tall + 1.3, z], [0.08], undefined, -1), bit(BOX, WHITE, [x * 0.62, tall * 0.72, z * 0.62], [1, 0.22, 0.2], [0, -a, 0]));
    for (let y = 0.8; y < tall - 0.3; y += 1.1) bits.push(...window8(y, 0.41, 0.35, 0.12, 4).map(g => g.translate(x, 0, z)));
  }
  return join(bits);
}

// Each about 6 high and 3 wide. `spin` turns about the given axis, at `at`.
const ring3 = (color, r, turn, thick = 1, glow = 0) => bit(HOOP, color, [0, 0, 0], [r, r, r * thick], turn, glow);
const GREAT = {
  colossus: () => ({
    still: join([bit(BOX, STONE2, [0, 0.3, 0], [2, 0.6, 2]), bit(TAPER, BRONZE, [0, 1.9, 0], [0.8, 2.8, 0.62]), bit(TAPER, 0x4a9682, [0, 3.7, 0], [0.62, 1.2, 0.46], [Math.PI, 0, 0]), bit(DRUM, GOLD, [0, 3.1, 0], [0.62, 0.12, 0.5]), bit(BALL, BRONZE, [0, 4.75, 0], [0.38, 0.46, 0.4]), ...Array.from({ length: 7 }, (_, i) => bit(CONE, GOLD, [Math.cos((i / 6) * Math.PI) * 0.5, 4.95 + Math.sin((i / 6) * Math.PI) * 0.42, 0], [0.07, 0.4, 0.07], [0, 0, (i / 6) * Math.PI - Math.PI / 2], -0.3)), bit(DRUM, BRONZE, [0.82, 4.75, 0.1], [0.17, 1.9, 0.17], [0, 0, -0.22]), bit(DRUM, BRONZE, [-0.72, 3.45, 0.22], [0.17, 1.5, 0.17], [0.5, 0, -0.3]), bit(BOX, GOLD, [-0.78, 2.9, 0.6], [0.6, 0.8, 0.14], [0.2, 0.3, 0]), bit(DRUM, GOLD, [1.02, 5.7, 0.1], [0.27, 0.12, 0.27]), bit(BALL, 0xffd98a, [1.02, 6, 0.1], [0.3], undefined, -2.8)]),
  }),
  dome: () => ({
    still: join([bit(DRUM, STONE2, [0, 0.2, 0], [1.9, 0.4, 1.9]), bit(DRUM, STONE, [0, 1.3, 0], [1.5, 2, 1.5]), ...Array.from({ length: 12 }, (_, i) => column(Math.cos((i * TAU) / 12) * 1.68, Math.sin((i * TAU) / 12) * 1.68, 1.9).map(g => g.translate(0, 0.35, 0))).flat(), ...window8(1.3, 1.5, 0.9, 0.3, 12), bit(DRUM, WHITE, [0, 2.35, 0], [1.85, 0.2, 1.85]), bit(DRUM, STONE, [0, 2.8, 0], [1.42, 0.8, 1.42]), bit(DOME, GOLD, [0, 3.2, 0], [1.52, 1.75, 1.52], undefined, -0.12), bit(DRUM, WHITE, [0, 5.1, 0], [0.3, 0.55, 0.3]), bit(CONE, GOLD, [0, 5.75, 0], [0.34, 0.8, 0.34], undefined, -0.4), ...[0, 1, 2, 3].flatMap(i => [bit(DRUM, STONE, [Math.cos((i + 0.5) * TAU / 4) * 1.95, 1.2, Math.sin((i + 0.5) * TAU / 4) * 1.95], [0.32, 2.4, 0.32]), bit(DOME, GOLD, [Math.cos((i + 0.5) * TAU / 4) * 1.95, 2.4, Math.sin((i + 0.5) * TAU / 4) * 1.95], [0.4, 0.5, 0.4], undefined, -0.12)])]),
  }),
  organ: () => ({
    still: join([bit(BOX, STONE2, [0, 0.4, 0], [3, 0.8, 1.6]), ...Array.from({ length: 11 }, (_, i) => {
      const h = 5.6 - Math.abs(i - 5) * 0.62 + (i % 2) * 0.35;
      const [x, z] = [(i - 5) * 0.27, -Math.cos(((i - 5) / 5) * 1.3) * 0.35 + 0.2];
      return [bit(DRUM, i % 2 ? 0xd9e6ee : 0xa9c9dc, [x, 0.8 + h / 2, z], [0.13, h, 0.13]), bit(CONE, GOLD, [x, 0.8 + h, z], [0.17, 0.3, 0.17], [Math.PI, 0, 0]), bit(BOX, 0x7fe0e6, [x, 1.35, z + 0.13], [0.12, 0.35, 0.05], undefined, -0.9)];
    }).flat(), bit(BOX, GOLD, [0, 0.95, 0.55], [2.4, 0.18, 0.4]), bit(BOX, 0x7fe0e6, [0, 0.6, 0.82], [2.2, 0.6, 0.06], undefined, -0.5)]),
  }),
  tree: () => ({
    still: join([bit(TAPER, WOOD, [0, 1.5, 0], [0.62, 3, 0.62]), ...[0, 1, 2, 3, 4].map(i => bit(TAPER, 0x7a4d35, [Math.cos(i * 1.256) * 0.7, 0.3, Math.sin(i * 1.256) * 0.7], [0.24, 1.5, 0.24], [Math.sin(i * 1.256) * 1, 0, -Math.cos(i * 1.256) * -1])), ...Array.from({ length: 11 }, (_, i) => {
      const a = i * 2.4;
      const r = i ? 0.75 + (i % 3) * 0.42 : 0;
      return bit(BLOB, [0xf7a6b8, 0xffc9cf, 0xf28aa6, 0xffe1d8][i % 4], [Math.cos(a) * r, 4.4 + Math.sin(i * 1.7) * 0.7 + (i ? 0 : 1), Math.sin(a) * r], [1.05 - (i % 3) * 0.14], undefined, 0.35);
    }), ...Array.from({ length: 9 }, (_, i) => bit(BLOB, LAMP, [Math.cos(i * 2.1) * (0.9 + (i % 3) * 0.4), 3.1 + (i % 4) * 0.22, Math.sin(i * 2.1) * (0.9 + (i % 3) * 0.4)], [0.09], undefined, -1.6))]),
  }),
  wheel: () => ({
    still: join([...[-0.55, 0.55].flatMap(z => [bit(BOX, STONE, [0, 0.35, z * 1.3], [2.6, 0.7, 0.6]), bit(BOX, STONE, [-0.55, 1.7, z], [0.24, 3.4, 0.24], [0, 0, -0.3]), bit(BOX, STONE, [0.55, 1.7, z], [0.24, 3.4, 0.24], [0, 0, 0.3])]), bit(BOX, 0x7fe0e6, [0, 0.62, 0], [2.4, 0.2, 0.6], undefined, 0.4)]),
    spin: join([ring3(GOLD, 2.5, [0, 0, 0], 2.2), ring3(WOOD, 2.2, [0, 0, 0], 3), bit(DRUM, GOLD, [0, 0, 0], [0.28, 1.35, 0.28], [Math.PI / 2, 0, 0]), ...Array.from({ length: 12 }, (_, i) => [bit(BOX, WOOD, [Math.cos((i * TAU) / 12) * 1.2, Math.sin((i * TAU) / 12) * 1.2, 0], [2.4, 0.09, 0.12], [0, 0, (i * TAU) / 12]), bit(BOX, i % 2 ? TEAL : ROOF, [Math.cos((i * TAU) / 12) * 2.5, Math.sin((i * TAU) / 12) * 2.5, 0], [0.42, 0.42, 0.7], [0, 0, (i * TAU) / 12])]).flat()]),
    at: [0, 3.2, 0], axis: 'z', speed: 0.35,
  }),
  beacon: () => ({
    still: join([bit(DRUM, STONE2, [0, 0.35, 0], [1.4, 0.7, 1.4]), ...[0, 1, 2, 3, 4].map(i => bit(DRUM, i % 2 ? ROOF : WHITE, [0, 1.15 + i * 0.95, 0], [0.86 - i * 0.09, 0.95, 0.86 - i * 0.09])), bit(DRUM, GOLD, [0, 5.5, 0], [0.75, 0.12, 0.75]), bit(BALL, 0xffe7ad, [0, 5.95, 0], [0.4], undefined, -3), bit(CONE, TEAL, [0, 6.7, 0], [0.62, 0.8, 0.62])]),
    beam: true, at: [0, 5.95, 0], axis: 'y', speed: 0.4,
  }),
  spire: () => ({
    still: join([bit(DRUM, STONE2, [0, 0.15, 0], [1.5, 0.3, 1.5]), ...[[0, 0, 6.6, 0.62, 0], [0.75, 0.1, 3.7, 0.42, -0.16], [-0.62, 0.42, 4.3, 0.42, 0.13], [0.1, -0.75, 3, 0.38, 0.05], [-0.4, -0.55, 2.2, 0.3, 0.24], [0.45, 0.7, 2.4, 0.3, -0.14]].map(([x, z, h, r, lean], i) => bit(new THREE.ConeGeometry(1, 1, 5), [0x9ff0f2, 0x6fd3ea, 0xb9c8ff][i % 3], [x, h / 2, z], [r, h, r], [0, i, lean], -0.55))]),
  }),
  orrery: () => ({
    still: join([bit(DRUM, STONE2, [0, 0.25, 0], [1.4, 0.5, 1.4]), bit(TAPER, STONE, [0, 1.1, 0], [0.5, 1.4, 0.5]), bit(BALL, 0xffd273, [0, 3.7, 0], [0.62], undefined, -1.8)]),
    spin: join([ring3(GOLD, 2.3, [0.5, 0, 0], 1.2), ring3(GOLD, 1.85, [1.4, 0.4, 0], 1.2), ring3(GOLD, 1.35, [2.2, 0.9, 0], 1.2), bit(BALL, 0x67b7e8, [2.3, 0, 0], [0.3], undefined, -0.4), bit(BALL, ROOF, [-1.85, 0, 0], [0.24], undefined, -0.4), bit(BALL, 0x9be08a, [0, 1.35, 0], [0.2], undefined, -0.4)]),
    at: [0, 3.7, 0], axis: 'y', speed: 0.6,
  }),
  gate: () => ({
    still: join([bit(BOX, STONE2, [0, 0.3, 0], [3, 0.6, 1.3]), bit(HOOP, WHITE, [0, 3.2, 0], [2.4, 2.4, 6]), bit(HOOP, STONE, [0, 3.2, 0], [2.62, 2.62, 4]), ...Array.from({ length: 9 }, (_, i) => bit(BALL, 0xbfe6ff, [Math.cos((i / 8) * Math.PI) * 2.5, 3.2 + Math.sin((i / 8) * Math.PI) * 2.5, 0], [0.17], undefined, -1.4)), bit(new THREE.CircleGeometry(1, 32), 0x8fd6ff, [0, 3.2, 0], [2.3], undefined, -0.55), bit(new THREE.CircleGeometry(1, 32), 0x8fd6ff, [0, 3.2, -0.01], [2.3], [0, Math.PI, 0], -0.55)]),
  }),
};

// What it all stands on. The head looks along x. `flippers` and `head` move by themselves.
const SKIN = 0x4f8f86, SKIN2 = 0x6db39f, SHELL = 0x6e6f58, BELLY = 0xd9cf9f;
function makeTurtle() {
  const plates = [];
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * TAU;
    plates.push(bit(new THREE.CylinderGeometry(0.75, 1, 1, 6), i % 2 ? 0x7d8060 : SHELL, [Math.cos(a) * (RIM + 1), FLOOR - 1.6, Math.sin(a) * (RIM + 1)], [7.4, 4.2, 7.4], [0, -a, 0.42 * 0]));
  }
  const spots = Array.from({ length: 14 }, (_, i) => bit(BLOB, SKIN2, [16 + Math.cos(i * 2.4) * (3 + (i % 4) * 2), 7.6 - (i % 4) * 0.6, Math.sin(i * 2.4) * (3 + (i % 4) * 1.6)], [1.6, 0.7, 1.4]));
  const flipper = (long, wide) => join([bit(BLOB, SKIN, [long * 0.5, 0, 0], [long * 0.62, 1.7, wide]), bit(BLOB, SKIN2, [long * 0.62, 0.8, 0], [long * 0.42, 1.3, wide * 0.6]), ...[0, 1, 2, 3, 4].map(i => bit(BLOB, SKIN2, [long * (0.25 + i * 0.16), 1.5, (i % 2 ? 1 : -1) * wide * 0.3], [1.3, 0.5, 1.1]))]);
  return {
    shell: join([bit(DRUM, SHELL, [0, FLOOR - 2.4, 0], [RIM + 1, 3, RIM + 1]), ...plates]),
    head: join([bit(BLOB, SKIN, [-3, -3, 0], [15, 6.5, 7.5]), bit(new THREE.IcosahedronGeometry(1, 2), SKIN, [16, 1.2, 0], [12, 7.4, 9]), bit(new THREE.IcosahedronGeometry(1, 2), SKIN2, [23.5, -0.6, 0], [7, 4.8, 6.2]), bit(BLOB, BELLY, [18, -3.6, 0], [10, 3.4, 6.8]), ...spots, ...[1, -1].flatMap(s => [bit(BALL, DARK, [29, 1.6, s * 1.7], [0.5]), bit(BLOB, SKIN2, [20, 4.6, s * 6.3], [3.4, 2.5, 2]), bit(BLOB, LEAF2, [9, 7.4, s * 2.5], [2.6, 1, 2]), bit(BLOB, LEAF, [6, 7, -s * 4], [2, 1.2, 1.6])])]),
    eye: join([bit(BALL, 0x2a1d2e, [0, 0, 0], [1.75, 1.75, 1.05]), bit(BALL, 0xffb84a, [0.1, 0, 0.22], [1.45, 1.45, 0.95], undefined, -0.9), bit(BALL, 0x1a1020, [0.2, 0, 0.6], [0.6, 1, 0.65]), bit(BALL, 0xffffff, [0.55, 0.55, 1.12], [0.26], undefined, -2)]),
    front: flipper(40, 9),
    back: flipper(20, 8),
  };
}
