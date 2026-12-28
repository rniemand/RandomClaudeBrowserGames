import { rng } from './data.js';
export const T = { GRASS: 0, DIRT: 1, WATER: 2, ROCK: 3, ASH: 4, SAND: 5, PAVE: 6 };
export const TREE_WOOD = 50;

export function valueNoise(seed) {
  const h = (x, y) => {
    let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041);
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  };
  return (x, y) => {
    const xi = Math.floor(x),
      yi = Math.floor(y);
    let fx = x - xi,
      fy = y - yi;
    fx = fx * fx * (3 - 2 * fx);
    fy = fy * fy * (3 - 2 * fy);
    const a = h(xi, yi),
      b = h(xi + 1, yi),
      c = h(xi, yi + 1),
      d = h(xi + 1, yi + 1);
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
  };
}

export class GameMap {
  constructor(n, theme, seed) {
    this.n = n;
    this.theme = theme;
    this.seed = seed;
    this.ter = new Uint8Array(n * n);
    this.tree = new Uint8Array(n * n);
    this.r = rng(seed);
    this.noise = valueNoise(seed);
    this.mines = [];
    if (theme === 'ash') this.ter.fill(T.ASH);
  }
  i(x, y) {
    return y * this.n + x;
  }
  inb(x, y) {
    return x >= 0 && y >= 0 && x < this.n && y < this.n;
  }
  each(cx, cy, r, fn, jit = 0) {
    for (let y = Math.floor(cy - r - 1); y <= cy + r + 1; y++)
      for (let x = Math.floor(cx - r - 1); x <= cx + r + 1; x++) {
        if (!this.inb(x, y)) continue;
        const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy) + (this.noise(x * 0.35, y * 0.35) - 0.5) * jit * 2;
        if (d < r) fn(this.i(x, y), x, y);
      }
  }
  disc(cx, cy, r, ter, jit = 1) {
    this.each(
      cx,
      cy,
      r,
      i => {
        this.ter[i] = ter;
        this.tree[i] = 0;
      },
      jit,
    );
    return this;
  }
  path(pts, w, ter, jit = 0.5) {
    for (let k = 0; k + 1 < pts.length; k++) {
      const [ax, ay] = pts[k],
        [bx, by] = pts[k + 1],
        L = Math.hypot(bx - ax, by - ay),
        st = Math.ceil(L * 2);
      for (let s = 0; s <= st; s++) {
        const t = s / st,
          wob =
            Math.sin(t * Math.PI) *
            (this.noise(ax + t * L * 0.22, ay * 3.1 + k * 9) - 0.5) *
            Math.min(8, L * 0.35);
        this.disc(
          ax + (bx - ax) * t - ((by - ay) / L) * wob,
          ay + (by - ay) * t + ((bx - ax) / L) * wob,
          w,
          ter,
          jit,
        );
      }
    }
    return this;
  }
  forest(cx, cy, r, dens = 0.92) {
    this.each(
      cx,
      cy,
      r,
      i => {
        if (this.free(i) && this.r() < dens) this.tree[i] = TREE_WOOD;
      },
      1.6,
    );
    return this;
  }
  rocks(cx, cy, r) {
    return this.disc(cx, cy, r, T.ROCK, 1);
  }
  free(i) {
    const t = this.ter[i];
    return t !== T.WATER && t !== T.ROCK && !this.tree[i];
  }
  noiseForest(thr, scale = 0.13) {
    const n = this.n;
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const v =
          this.noise(x * scale + 50, y * scale + 50) * 0.7 +
          this.noise(x * scale * 2.7, y * scale * 2.7) * 0.3;
        const i = this.i(x, y);
        if (v > thr && this.free(i)) this.tree[i] = TREE_WOOD;
      }
    return this;
  }
  border(w = 2.5) {
    const n = this.n;
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const e = Math.min(x, y, n - 1 - x, n - 1 - y),
          i = this.i(x, y);
        if (e < w + (this.noise(x * 0.3, y * 0.3) - 0.3) * 3 && this.free(i)) this.tree[i] = TREE_WOOD;
      }
    return this;
  }
  open(cx, cy, r) {
    this.each(
      cx,
      cy,
      r,
      i => {
        this.tree[i] = 0;
        if (this.ter[i] === T.WATER || this.ter[i] === T.ROCK)
          this.ter[i] = this.theme === 'ash' ? T.ASH : T.GRASS;
      },
      0.6,
    );
    return this;
  }
  mine(x, y, gold) {
    this.each(
      x + 1.5,
      y + 1.5,
      3.2,
      i => {
        this.tree[i] = 0;
        if (this.ter[i] !== T.PAVE) this.ter[i] = T.DIRT;
      },
      0.4,
    );
    this.mines.push({ x, y, gold });
    return this;
  }
  // Point-symmetric copy of the first half, for fair skirmish maps.
  mirror() {
    const L = this.ter.length;
    for (let i = 0; i < L / 2; i++) {
      this.ter[L - 1 - i] = this.ter[i];
      this.tree[L - 1 - i] = this.tree[i];
    }
    return this;
  }
}

export const SKIRMISH_MAPS = [
  {
    id: 'fords',
    name: 'Twin Fords',
    desc: 'A river splits the land. Three crossings, contested gold in the middle.',
  },
  { id: 'pine', name: 'Pinewall', desc: 'Dense forest and narrow roads. Cut new paths with your workers.' },
  { id: 'basin', name: 'Ashen Basin', desc: 'Burnt open ground around a lake. Little wood, much gold.' },
];
export function skirmishMap(id, seed) {
  const n = 76,
    m = new GameMap(n, id === 'fords' ? 'green' : id === 'pine' ? 'autumn' : 'ash', seed);
  const a = [15, n - 15],
    b = [n - 15, 15],
    c = n / 2;
  m.noiseForest(id === 'pine' ? 0.5 : id === 'fords' ? 0.6 : 0.67).border();
  if (id === 'fords') {
    m.path(
      [
        [0, 0],
        [c - 8, c - 10],
        [c, c],
      ],
      2.4,
      T.WATER,
    );
    m.mirror();
    for (const k of [0.2, 0.8]) m.disc(n * k, n * k, 5, T.SAND);
  }
  if (id === 'basin') {
    m.mirror();
    m.disc(c, c, 8, T.WATER, 1.5);
    m.rocks(14, 14, 4).rocks(n - 14, n - 14, 4);
  }
  if (id === 'pine') {
    m.rocks(24, 28, 3).rocks(30, 10, 2.5);
    m.mirror();
  }
  m.mirror();
  for (const [x, y] of [a, b]) m.open(x, y, 10);
  if (id !== 'basin') m.path([a, b], 1.6, T.DIRT);
  if (id === 'fords') m.disc(c, c, 6.5, T.SAND);
  m.path([a, [16, 18], b], 1.5, T.DIRT);
  m.path([a, [n - 16, n - 18], b], 1.5, T.DIRT);
  const mir = (x, y, g) => {
    m.open(x + 1.5, y + 1.5, 7.5);
    m.open(n - 1.5 - x, n - 1.5 - y, 7.5);
    m.mine(x, y, g);
    m.mine(n - 3 - x, n - 3 - y, g);
  };
  mir(6, n - 23, 4000);
  mir(12, 14, 3500);
  if (id === 'basin') mir(c - 15, c - 4, 3000);
  else (m.open(c, c, 8), m.mine(c - 1, c - 1, 4000));
  // Wood close to each base.
  for (const s of [0, 1]) {
    const f = (x, y, r) => {
      const X = s ? n - x : x,
        Y = s ? n - y : y;
      m.each(
        X,
        Y,
        r,
        i => {
          if (m.free(i) && m.ter[i] !== T.DIRT) m.tree[i] = TREE_WOOD;
        },
        0.6,
      );
    };
    f(25, n - 7, 4);
    f(5, n - 6, 4);
  }
  return { map: m, starts: [a, b] };
}
