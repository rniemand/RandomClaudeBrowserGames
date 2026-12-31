// What the ground looks like from above: one picture for each place, worked out here and never loaded.

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const once = make => { let made; return () => (made ??= make()); };

// ---- noise that repeats without seams, from 0 to 1 ----
const GRAIN = 512;
function cloudy(fx, fy, octaves, seed) {
  const { fraction } = dice(seed), out = new Float32Array(GRAIN * GRAIN);
  let loud = 1, least = Infinity, most = -Infinity;
  for (let o = 0; o < octaves; o++, fx *= 2, fy *= 2, loud *= 0.55) {
    const grid = Float32Array.from({ length: fx * fy }, () => fraction());
    for (let y = 0; y < GRAIN; y++) {
      const v = y / GRAIN * fy, y0 = Math.floor(v), ty = (v - y0) ** 2 * (3 - 2 * (v - y0)), a = y0 % fy * fx, b = (y0 + 1) % fy * fx;
      for (let x = 0; x < GRAIN; x++) {
        const u = x / GRAIN * fx, x0 = Math.floor(u), tx = (u - x0) ** 2 * (3 - 2 * (u - x0)), l = x0 % fx, r = (x0 + 1) % fx;
        const top = grid[a + l] + (grid[a + r] - grid[a + l]) * tx, low = grid[b + l] + (grid[b + r] - grid[b + l]) * tx;
        out[y * GRAIN + x] += (top + (low - top) * ty) * loud;
      }
    }
  }
  for (const v of out) { least = Math.min(least, v); most = Math.max(most, v); }
  return out.map(v => (v - least) / (most - least));
}
const FINE = cloudy(32, 32, 4, 11), BROAD = cloudy(4, 4, 6, 12), STRAND = cloudy(64, 8, 3, 13);
const pick = (noise, x, y) => noise[((Math.floor(y) % GRAIN + GRAIN) % GRAIN) * GRAIN + (Math.floor(x) % GRAIN + GRAIN) % GRAIN];
const silk = (noise, x, y) => {
  const i = Math.floor(x), j = Math.floor(y), s = x - i, t = y - j;
  return (pick(noise, i, j) * (1 - s) + pick(noise, i + 1, j) * s) * (1 - t) + (pick(noise, i, j + 1) * (1 - s) + pick(noise, i + 1, j + 1) * s) * t;
};
// A random number for each square of a grid, always the same.
const speck = (i, j) => { let h = Math.imul(i, 374761393) + Math.imul(j, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };

function drawn(size, each, { repeat = false, data = false } = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const c = canvas.getContext('2d'), image = c.createImageData(size, size), d = image.data, o = [0, 0, 0];
  for (let y = 0, i = 0; y < size; y++) for (let x = 0; x < size; x++, i += 4) {
    each(x, y, o);
    d[i] = o[0]; d[i + 1] = o[1]; d[i + 2] = o[2]; d[i + 3] = 255;
  }
  c.putImageData(image, 0, 0);
  const t = new THREE.CanvasTexture(canvas);
  if (!data) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = repeat ? THREE.RepeatWrapping : THREE.MirroredRepeatWrapping;
  // Row 0 is at the far side, as in the squares of sim.js.
  t.flipY = false;
  t.anisotropy = 4;
  return t;
}
const grainMap = once(() => drawn(GRAIN, (x, y, o) => { const i = y * GRAIN + x; o[0] = FINE[i] * 255; o[1] = BROAD[i] * 255; o[2] = STRAND[i] * 255; }, { repeat: true, data: true }));

// ---- helpers for the painters below. `o` is the colour, from 0 to 255. ----
const set = (o, r, g, b, k = 1) => { o[0] = r * k; o[1] = g * k; o[2] = b * k; };
const mix = (o, r, g, b, t) => { o[0] += (r - o[0]) * t; o[1] += (g - o[1]) * t; o[2] += (b - o[2]) * t; };
const times = (o, k) => { o[0] *= k; o[1] *= k; o[2] *= k; };
// Fields as seen from the air: leaning squares, each with a crop, and hedges between them.
const CROPS = [[122, 140, 62], [104, 130, 56], [142, 146, 76], [92, 118, 52], [150, 138, 84], [114, 134, 70], [132, 116, 74]];
function fields(o, x, z, size, hedge) {
  const w = (silk(BROAD, x * 7, z * 7) - 0.5) * size * 0.45, u = (x * 0.94 + z * 0.34 + w) / size, v = (z * 0.94 - x * 0.34 + w) / (size * 0.72) + (Math.floor(u) & 1) * 0.5;
  const i = Math.floor(u), j = Math.floor(v), h = speck(i, j), crop = CROPS[Math.floor(h * CROPS.length)], lean = h > 0.5 ? u : v;
  const rows = 0.95 + 0.07 * Math.sin(lean * size * 14 * (0.7 + h));
  set(o, ...crop, rows * (0.86 + pick(FINE, x * 24, z * 24) * 0.26));
  const edge = Math.min(u - i, i + 1 - u, (v - j) * 0.72, (j + 1 - v) * 0.72) * size;
  mix(o, 52, 68, 32, smooth(hedge, hedge * 0.45, edge) * 0.85);
}
// A winding line where the noise is at one half: a road or a track.
const winding = (x, z, scale, width) => smooth(width, width * 0.55, Math.abs(silk(BROAD, x * scale + 90, z * scale + 40) - 0.5));
const hilly = (x, z, k) => (silk(BROAD, x * k + 3, z * k + 3) - silk(BROAD, x * k, z * k)) * 5;
const water = (o, depth, x, z, r, g, b, k = 1) => {
  const d = smooth(0, 0.11 * k, depth);
  set(o, r + (1 - d) * 50, g + (1 - d) * 46, b + (1 - d) * 22, 0.9 + pick(FINE, x * 9, z * 26) * 0.2);
};

// Flowers strewn about: is there one in this part of the grid, and how far is its middle?
let blotFar = 0;
const blot = (x, z, k, share) => {
  const u = x * k + (pick(BROAD, x * 40, z * 40) - 0.5), v = z * k, i = Math.floor(u), j = Math.floor(v), h = speck(i, j);
  if (h >= share) return 0;
  blotFar = Math.hypot(u - i - 0.25 - speck(j, i + 7) * 0.5, v - j - 0.25 - speck(i + 3, j) * 0.5);
  return h;
};
const near = r => smooth(r, r * 0.4, blotFar);

// Each gets a point, how far it is inside the rich and the tough kind of ground (above 0 is inside), and two sorts of noise.
const PAINTERS = [
  // A lawn with clover and a bit of gravel.
  (o, x, z, a, b, f, g) => {
    set(o, 90 + g * 26, 112 + g * 22, 50 + g * 8, 0.76 + f * 0.42);
    const c = smooth(-0.03, 0.03, a + (f - 0.5) * 0.05);
    mix(o, 66, 98, 50, c * 0.9);
    const h = blot(x, z, 3.2, 0.62 * c);
    if (h > 0) mix(o, 236, h < 0.16 ? 196 : 230, 220, near(0.2));
    const s = smooth(-0.012, 0.012, b), k = smooth(0.25, 0.75, pick(FINE, x * 47, z * 47));
    if (s) mix(o, 128 + k * 60, 122 + k * 56, 110 + k * 48, s * (0.7 + 0.3 * f));
  },
  // Long grass, wild flowers and ponds.
  (o, x, z, a, b, f, g) => {
    set(o, 104 + g * 38, 122 + g * 24, 48 + g * 12, 0.74 + f * 0.44);
    const h = blot(x, z, 3, 0.85 * smooth(-0.03, 0.03, a));
    if (h > 0) { const p = [[206, 44, 30], [236, 196, 48], [92, 98, 196], [238, 234, 226]][Math.floor(h * 97) % 4]; mix(o, ...p, near(0.27)); }
    mix(o, 116, 98, 62, smooth(-0.05, 0, b) * 0.8);
    if (b > 0) water(o, b, x, z, 52, 88, 92);
  },
  // Greens, lanes, gardens in rows and a cobbled square.
  (o, x, z, a, b, f, g) => {
    set(o, 92 + g * 30, 118 + g * 22, 52 + g * 8, 0.8 + f * 0.36);
    mix(o, 168, 148, 112, winding(x, z, 9, 0.03) * 0.9);
    const c = smooth(-0.006, 0.006, a), row = Math.sin((x * 0.9 + z * 0.4) * 11);
    if (c) { set(o, ...(row > 0.1 ? [86, 124 + speck(Math.floor(x), 3) * 30, 46] : [112, 82, 56]), 0.82 + f * 0.34); }
    if (b > -0.006) {
      const u = x * 3.4, v = z * 3.4 + (Math.floor(u) & 1) * 0.5, k = speck(Math.floor(u), Math.floor(v)), e = Math.max(Math.abs(u % 1 + (u < 0 ? 1 : 0) - 0.5), Math.abs(v % 1 + (v < 0 ? 1 : 0) - 0.5));
      set(o, 146 + k * 34, 140 + k * 30, 130 + k * 24, (0.84 + f * 0.24) * (1 - smooth(0.36, 0.5, e) * 0.42));
    }
  },
  // Fields and hedges, ripe wheat, and a river.
  (o, x, z, a, b, f, g) => {
    fields(o, x, z, 5, 0.16);
    const c = smooth(-0.006, 0.006, a);
    if (c) { set(o, 206, 170, 82, (0.84 + f * 0.24) * (0.94 + 0.08 * Math.sin((x * 0.8 - z * 0.6) * 9))); }
    mix(o, 74, 96, 46, smooth(-0.03, -0.012, b) * 0.8);
    if (b > -0.012) water(o, b + 0.012, x, z, 62, 104, 118, 0.4);
    times(o, 0.94 + g * 0.14);
  },
  // Smaller fields, roads, lavender and lakes.
  (o, x, z, a, b, f, g) => {
    fields(o, x, z, 2.3, 0.09);
    const c = smooth(-0.006, 0.006, a);
    if (c) set(o, 132, 104, 164, (0.8 + f * 0.24) * (0.92 + 0.12 * Math.sin((x * 0.5 + z * 0.86) * 13)));
    mix(o, 196, 188, 170, winding(x, z, 6, 0.012) * 0.9);
    mix(o, 88, 104, 56, smooth(-0.03, 0, b) * 0.7);
    if (b > 0) water(o, b, x, z, 48, 88, 112);
    times(o, 0.9 + g * 0.2);
  },
  // Plains, dark forest and bare mountains, with the light from one side.
  (o, x, z, a, b, f, g) => {
    fields(o, x, z, 0.9, 0.05);
    mix(o, 126 + g * 26, 130 + g * 14, 74, 0.55);
    const c = smooth(-0.03, 0.01, a + (f - 0.5) * 0.06);
    mix(o, 44 + f * 26, 70 + f * 30, 36 + f * 12, c * 0.94);
    mix(o, 92, 136, 158, winding(x + 70, z, 5, 0.008));
    const m = smooth(-0.05, 0.02, b + (f - 0.5) * 0.05), light = hilly(x, z, 22);
    if (m) { mix(o, 130, 120, 106, m); times(o, 1 + clamp(light, -0.4, 0.4) * m); mix(o, 236, 240, 244, smooth(0.05, 0.12, b + (f - 0.5) * 0.08)); }
  },
  // Dry plains, jungle and ice, as from a satellite.
  (o, x, z, a, b, f, g) => {
    set(o, 176 + g * 28, 150 + g * 14, 98 + g * 6, 0.86 + f * 0.24);
    mix(o, 116, 124, 66, smooth(0.35, 0.7, silk(BROAD, x * 5 + 200, z * 5)) * 0.8);
    const c = smooth(-0.05, 0.02, a + (f - 0.5) * 0.08);
    mix(o, 40 + f * 24, 80 + f * 24, 38, c * 0.95);
    mix(o, 58, 96, 116, winding(x, z + 30, 6, 0.009));
    times(o, 1 + clamp(hilly(x, z, 12), -0.25, 0.25));
    const i = smooth(-0.02, 0.012, b + (f - 0.5) * 0.05);
    mix(o, 232, 240, 246, i);
    if (i) mix(o, 150, 192, 214, i * smooth(0.56, 0.75, f) * 0.7);
  },
  // Seas, land and ice caps.
  (o, x, z, a, b, f, g) => {
    const e = a + (f - 0.5) * 0.07 + (g - 0.5) * 0.02, shore = smooth(-0.13, 0, e);
    set(o, 18 + shore * 30, 52 + shore * 62, 98 + shore * 42, 0.9 + f * 0.18);
    if (e > 0) {
      const dry = silk(BROAD, x * 6 + 31, z * 6 + 12);
      set(o, 74 + dry * 118, 102 + dry * 50, 50 + dry * 46, (0.84 + f * 0.26) * (1 + clamp(hilly(x, z, 14), -0.3, 0.3)));
    }
    mix(o, 238, 244, 248, smooth(-0.02, 0.02, b + (f - 0.5) * 0.16));
  },
];

function placePicture(layout, size = 1024) {
  const paint = PAINTERS[layout.kind], span = 2 * HALF, M = 193, rich = new Float32Array(M * M), tough = new Float32Array(M * M);
  for (let j = 0, k = 0; j < M; j++) for (let i = 0; i < M; i++, k++) {
    const x = i / (M - 1) * span - HALF, z = j / (M - 1) * span - HALF;
    rich[k] = layout.rich(x, z);
    tough[k] = layout.tough(x, z);
  }
  const shift = layout.kind * 61;
  return drawn(size, (px, py, o) => {
    const u = px / size * (M - 1), v = py / size * (M - 1), i = Math.floor(u), j = Math.floor(v), s = u - i, t = v - j, k = j * M + i;
    const of = g => (g[k] * (1 - s) + g[k + 1] * s) * (1 - t) + (g[k + M] * (1 - s) + g[k + M + 1] * s) * t;
    const x = px / size * span - HALF, z = py / size * span - HALF;
    paint(o, x, z, of(rich), of(tough), pick(FINE, x * 21 + shift, z * 21), silk(BROAD, x * 9 + shift, z * 9 + shift));
  });
}

// ---- what is under the ground. Each repeats. ----
const UNDER = [
  [[92, 66, 46], [58, 40, 28], 0.3], [[124, 84, 54], [82, 54, 36], 0.25], [[168, 122, 76], [122, 82, 50], 0.12], [[134, 126, 116], [88, 82, 76], 0.5],
  [[190, 182, 164], [150, 140, 122], 0.35], [[158, 84, 58], [104, 52, 38], 0.2], [[232, 150, 74], [186, 88, 44], 0],
];
function underPicture(kind) {
  // The planet turns out to be wearing pyjamas.
  if (kind === 7) return drawn(GRAIN, (x, y, o) => {
    const s = (x / GRAIN * 4) % 1, f = pick(STRAND, y * 3, x * 3), line = smooth(0.24, 0.26, Math.abs(s - 0.5));
    set(o, 238 - line * 124, 226 - line * 72, 210 + line * 6, 0.86 + f * 0.16);
    mix(o, 206, 72, 84, smooth(0.035, 0.02, Math.abs(Math.abs(s - 0.5) - 0.12)));
  }, { repeat: true });
  const [light, dark, stony] = UNDER[kind];
  return drawn(GRAIN, (x, y, o) => {
    const f = pick(FINE, x, y), g = pick(BROAD, x, y), t = clamp(f * 0.75 + g * 0.5 - 0.15);
    set(o, dark[0] + (light[0] - dark[0]) * t, dark[1] + (light[1] - dark[1]) * t, dark[2] + (light[2] - dark[2]) * t);
    const i = Math.floor(x / 16), j = Math.floor(y / 16), h = speck(i, j + 9);
    if (h < stony) {
      const r = 2 + h / stony * 3, d = Math.hypot(x % 16 - 5 - speck(j, i) * 6, (y % 16 - 5 - speck(i, j + 77) * 6) * (1.1 + h / stony * 0.4));
      if (d < r + 1.5) times(o, 0.8);
      if (d < r) set(o, light[0] + 26, light[1] + 28, light[2] + 30, 0.78 + (8 - y % 16) * 0.03 + f * 0.2);
    }
  }, { repeat: true });
}
// Grey dust with craters, lit from the left.
const moonPicture = once(() => {
  const size = 768, high = new Float32Array(size * size), { fraction } = dice(77);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) high[y * size + x] = pick(BROAD, x * 0.66, y * 0.66) * 9 + pick(FINE, x, y) * 2.4;
  for (let n = 0; n < 130; n++) {
    const r = 5 + fraction() ** 3 * 62, cx = fraction() * size, cy = fraction() * size, k = Math.ceil(r * 1.5);
    for (let y = Math.max(0, Math.floor(cy) - k); y < Math.min(size, cy + k); y++) for (let x = Math.max(0, Math.floor(cx) - k); x < Math.min(size, cx + k); x++) {
      const d = Math.hypot(x - cx, y - cy) / r;
      if (d < 1.5) high[y * size + x] += r * (d < 1 ? (d * d - 1) * 0.36 + 0.13 * smooth(0.7, 1, d) : 0.13 * smooth(1.5, 1, d));
    }
  }
  return drawn(size, (x, y, o) => {
    const i = y * size + x, l = high[y * size + Math.max(0, x - 1)] - high[y * size + Math.min(size - 1, x + 1)], u = high[Math.max(0, y - 1) * size + x] - high[Math.min(size - 1, y + 1) * size + x];
    const v = 132 + clamp(-l * 24 - u * 16, -70, 70) + (pick(BROAD, x * 0.4 + 50, y * 0.4) - 0.5) * 50;
    set(o, v, v * 0.985, v * 0.955);
  });
});

// The look of each place: how much the ground bends, blades of grass (how many, how high), the haze around it, and the cut edge.
const LOOKS = [
  { bend: 4000, blades: 7000, high: 0.34, haze: 0x9fb48a, cut: 0x4a3322, thick: 0.17 },
  { bend: 900, blades: 7000, high: 0.5, haze: 0xa9ba95, cut: 0x5a3c26, thick: 0.2 },
  { bend: 420, blades: 5200, high: 0.2, haze: 0xb4c2b0, cut: 0x7a5534, thick: 0.18 },
  { bend: 230, blades: 3600, high: 0.13, haze: 0xb8c8cc, cut: 0x5c544c, thick: 0.18 },
  { bend: 130, blades: 0, high: 0, haze: 0xb9cfde, cut: 0x8d8472, thick: 0.18 },
  { bend: 82, blades: 0, high: 0, haze: 0x9cc0dc, cut: 0x6e3a2a, thick: 0.2 },
  { bend: 52, blades: 0, high: 0, haze: 0x4d7fae, cut: 0xa85a2c, thick: 0.22 },
  { bend: 26, blades: 0, high: 0, haze: 0x05070f, cut: 0xc9a08a, thick: 0.24 },
];
const MOON_BEND = 62;
// Light and dark on the Moon and on each customer after her, and the tint of the ground on each planet that is rolled up.
const FACES = [['#d9d5cb', '#aeaaa0'], ['#cf8a5e', '#a8623c'], ['#b9aca0', '#8f8278'], ['#dcc9b0', '#b39a7c'], ['#a9adb3', '#7e838b'], ['#d3b9bd', '#a78c92']];
const TINTS = [[1, 1, 1], [1.35, 0.88, 1.1], [0.82, 0.98, 1.6], [1.4, 1.02, 0.7], [1.05, 0.85, 1.7], [0.75, 1.1, 1.15]];
