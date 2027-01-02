// Which models of the shared library High and Dry uses. They live in shared/assets/: change or add them there.
const { TAU, STONE, ROOF, WOOD, LAMP, BLOB, TAPER, CONE, bit, join } = Assets.kit('high-and-dry');
const PIECES = Assets.table('sea-', ['house1', 'house2', 'house3', 'house4', 'stall', 'hall', 'belfry', 'chapel', 'tree',
  'cypress', 'blossom', 'bed', 'fountain', 'pavilion', 'ship', 'crane', 'store', 'library', 'study', 'observatory', 'dish',
  'obelisk', 'arch', 'lamp', 'pennant', 'pillar', 'coral', 'wall']);
const makeCitadel = Assets.maker('sea-citadel');
const GREAT = Assets.table('wonder-', ['colossus', 'dome', 'organ', 'tree', 'wheel', 'beacon', 'spire', 'orrery', 'gate']);
const makeTurtle = () => Assets.make('city-turtle', RIM, FLOOR);

// The shape of the hill, and everything that stands on it. All simple shapes, merged and drawn as crowds.
// The city is one long ramp that winds down from the top. A place on it is a `turn`: 0 at the top, 1 after once round.

const STEP = 0.55; // how much lower each plot lies than the last
const TOP = 0.9; // height of the summit; plot 0 lies at 0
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
