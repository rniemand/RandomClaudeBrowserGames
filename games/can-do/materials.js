// What things are made of: worn paint, steel, rust, timber, gravel and the sky. Every picture is worked out here, none is loaded.

const DARK = 0x24272b, STEEL = 0xb9bec3;

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

// ---- noise that repeats without seams, from 0 to 1 ----
const GRAIN = 512;
function cloudy(fx, fy, octaves, seed) {
  const { fraction } = dice(seed), out = new Float32Array(GRAIN * GRAIN);
  let loud = 1, least = Infinity, most = -Infinity;
  for (let o = 0; o < octaves; o++, fx *= 2, fy *= 2, loud *= 0.5) {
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
const FINE = cloudy(32, 32, 4, 11), BROAD = cloudy(4, 4, 6, 12), STREAKS = cloudy(4, 128, 3, 13);

function canvasTexture(w, h, draw, { data = false, repeat = 0 } = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(canvas);
  if (!data) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.setScalar(repeat);
  }
  return t;
}
// `each(i, x, y)` gives a colour as [r, g, b] from 0 to 1.
const pixels = (each, options) => canvasTexture(GRAIN, GRAIN, c => {
  const image = c.createImageData(GRAIN, GRAIN);
  for (let i = 0; i < GRAIN * GRAIN; i++) {
    const [r, g, b] = each(i, i % GRAIN, Math.floor(i / GRAIN));
    image.data.set([r * 255, g * 255, b * 255, 255], i * 4);
  }
  c.putImageData(image, 0, 0);
}, options);

// ---- surfaces. Textures repeat by the metre, see fix() in models.js. ----
// Roughness is in the green channel and metal in the blue, as three.js wants them.
const once = make => { let made; return () => (made ??= make()); };
const chip = i => smooth(0.71, 0.75, BROAD[i] * 0.4 + FINE[i] * 0.62);
const wornMaps = once(() => ({
  map: pixels(i => { const k = chip(i), d = 0.8 + BROAD[(i * 7 + 90) % FINE.length] * 0.1 + FINE[i] * 0.1; return [d * (1 - k) + 0.42 * k, d * (1 - k) + 0.27 * k, d * (1 - k) + 0.2 * k]; }, { repeat: 0.8 }),
  roughnessMap: pixels(i => [0, 0.36 + BROAD[i] * 0.28 + chip(i) * 0.35, 0], { data: true, repeat: 0.8 }),
  bumpMap: pixels(i => { const v = 0.75 - chip(i) * 0.6 + FINE[i] * 0.08; return [v, v, v]; }, { data: true, repeat: 0.8 }),
}));
const steelMaps = once(() => ({
  map: pixels(i => { const v = 0.74 + STREAKS[i] * 0.16 + BROAD[i] * 0.1; return [v, v, v]; }, { repeat: 1.3 }),
  roughnessMap: pixels(i => [0, 0.5 + STREAKS[i] * 0.25 + BROAD[i] * 0.35, 1], { data: true, repeat: 1.3 }),
}));
const rustMaps = once(() => ({
  map: pixels(i => { const a = BROAD[i], b = FINE[i]; return [0.3 + a * 0.24 + b * 0.12, 0.17 + a * 0.13 + b * 0.07, 0.11 + a * 0.05 + b * 0.05]; }, { repeat: 0.7 }),
  bumpMap: pixels(i => [FINE[i], FINE[i], FINE[i]], { data: true, repeat: 0.7 }),
}));
const woodMaps = once(() => ({
  map: pixels((i, x, y) => {
    const v = STREAKS[i] * 0.55 + STREAKS[(y * 3 % GRAIN) * GRAIN + x] * 0.3 + BROAD[i] * 0.25;
    return [0.4 + v * 0.36, 0.35 + v * 0.34, 0.29 + v * 0.31];
  }, { repeat: 0.9 }),
  bumpMap: pixels(i => [STREAKS[i], STREAKS[i], STREAKS[i]], { data: true, repeat: 0.9 }),
}));
const stoneMaps = once(() => ({
  map: pixels(i => { const v = 0.62 + BROAD[i] * 0.22 + FINE[i] * 0.16; return [v, v * 0.98, v * 0.94]; }, { repeat: 0.35 }),
  bumpMap: pixels(i => [FINE[i], FINE[i], FINE[i]], { data: true, repeat: 0.7 }),
}));
// Zinc sheet, with rust running down from the top and up from the ground.
const zincMaps = once(() => ({
  map: pixels((i, x, y) => {
    const v = y / GRAIN, run = STREAKS[(x % GRAIN) * GRAIN + (y >> 2)], edge = Math.max(smooth(0.35, 0, v), smooth(0.72, 1, v));
    const k = smooth(0.42, 0.75, run * 0.55 + edge * 0.27 + BROAD[i] * 0.3), z = 0.62 + BROAD[i] * 0.2 + FINE[i] * 0.08;
    return [z * (1 - k) + 0.46 * k, z * (1 - k) + 0.3 * k, z * (1 - k) + 0.21 * k];
  }),
}));

const made = new Map();
const material = (key, make) => made.get(key) ?? made.set(key, make()).get(key);
const standard = options => new THREE.MeshStandardMaterial(options);
// Painted iron that has seen some work.
const worn = color => material(`worn${color}`, () => standard({ color, ...wornMaps(), roughness: 1, bumpScale: 1.2 }));
const steel = (color = STEEL, roughness = 0.62) => material(`steel${color},${roughness}`, () => standard({ color, ...steelMaps(), roughness, metalness: 1 }));
const chrome = () => material('chrome', () => standard({ color: 0xdfe2e4, roughness: 0.14, metalness: 1 }));
const rusty = (color = 0xffffff) => material(`rust${color}`, () => standard({ color, ...rustMaps(), roughness: 0.88, metalness: 0.25, bumpScale: 1.5 }));
const timber = (color = 0xffffff) => material(`wood${color}`, () => standard({ color, ...woodMaps(), roughness: 0.82, bumpScale: 1 }));
const stone = (color = 0xffffff) => material(`stone${color}`, () => standard({ color, ...stoneMaps(), roughness: 0.94, bumpScale: 1.5 }));
const zinc = (color = 0xffffff) => material(`zinc${color}`, () => standard({ color, ...zincMaps(), roughness: 0.58, metalness: 0.45, side: THREE.DoubleSide }));
const rubber = (color = 0x1b1c1e) => material(`rubber${color}`, () => standard({ color, roughness: 0.86 }));
const glass = () => material('glass', () => standard({ color: 0x141a1d, roughness: 0.06, metalness: 0.55 }));
const lamp = (color, glow = 1.2) => material(`lamp${color},${glow}`, () => standard({ color, emissive: color, emissiveIntensity: glow, roughness: 0.3 }));
// Smooth paint, plastic, glaze. `both` shows the inside too.
const plain = (color, { roughness = 0.42, metalness = 0, both = false, flat = false } = {}) =>
  material(`plain${[color, roughness, metalness, both, flat]}`, () => standard({ color, roughness, metalness, flatShading: flat, side: both ? THREE.DoubleSide : THREE.FrontSide }));
const GOLD = standard({ color: 0xe0ab3a, roughness: 0.24, metalness: 1 });
const hazard = () => material('hazard', () => standard({
  roughness: 0.62,
  map: canvasTexture(256, 256, c => {
    c.fillStyle = '#c79a1b';
    c.fillRect(0, 0, 256, 256);
    c.fillStyle = '#1d1d1c';
    for (let i = -2; i < 3; i++) {
      c.beginPath();
      c.moveTo(i * 128, 256);
      c.lineTo(i * 128 + 64, 256);
      c.lineTo(i * 128 + 320, 0);
      c.lineTo(i * 128 + 256, 0);
      c.fill();
    }
    c.fillStyle = 'rgba(70,50,35,.5)';
    for (let i = 0; i < 90; i++) c.fillRect((i * 97) % 256, (i * 53) % 256, 1 + i % 6, 1 + i % 3);
  }, { repeat: 3 }),
}));

// ---- the ground ----
function gravel() {
  const { fraction } = dice(21), size = 1024, stones = [];
  for (let i = 0; i < 9000; i++) stones.push({ x: fraction() * size, y: fraction() * size, r: 1 + fraction() ** 7 * 8, a: fraction() * 3.14, s: 0.55 + fraction() * 0.4, v: fraction() });
  stones.sort((a, b) => a.r - b.r);
  const each = (c, draw) => { for (const p of stones) for (const ox of [-size, 0, size]) for (const oy of [-size, 0, size]) if (Math.abs(p.x + ox - 512) < 530 && Math.abs(p.y + oy - 512) < 530) draw(p, p.x + ox, p.y + oy); };
  const base = (c, shade) => {
    const small = document.createElement('canvas');
    small.width = small.height = GRAIN;
    const s = small.getContext('2d'), image = s.createImageData(GRAIN, GRAIN);
    for (let i = 0; i < FINE.length; i++) image.data.set([...shade(i), 255], i * 4);
    s.putImageData(image, 0, 0);
    c.drawImage(small, 0, 0, size, size);
  };
  const oval = (c, x, y, r, s, a) => { c.beginPath(); c.ellipse(x, y, r, r * s, a, 0, 6.3); c.fill(); };
  const map = canvasTexture(size, size, c => {
    base(c, i => { const v = 88 + BROAD[i] * 34 + FINE[i] * 34; return [v, v * 0.91, v * 0.79]; });
    each(c, (p, x, y) => {
      c.fillStyle = 'rgba(48,42,36,.35)';
      oval(c, x + p.r * 0.15, y + p.r * 0.2, p.r * 1.12, p.s, p.a);
      const v = 98 + p.v * 58;
      c.fillStyle = `rgb(${v},${v * (0.93 + p.v * 0.05)},${v * (0.82 + (p.v * 7 % 1) * 0.14)})`;
      oval(c, x, y, p.r, p.s, p.a);
    });
  }, { repeat: 1 });
  const bumpMap = canvasTexture(size, size, c => {
    base(c, i => { const v = 50 + FINE[i] * 70; return [v, v, v]; });
    each(c, (p, x, y) => {
      for (const [k, v] of [[1, 120], [0.75, 170], [0.45, 205]]) {
        c.fillStyle = `rgb(${v},${v},${v})`;
        oval(c, x, y, p.r * k, p.s, p.a);
      }
    });
  }, { data: true, repeat: 1 });
  for (const t of [map, bumpMap]) t.repeat.set(900 / 3.4, 900 / 3.4);
  return standard({ map, bumpMap, bumpScale: 1.6, roughness: 1, envMapIntensity: 0.8, vertexColors: true });
}

// ---- the sky: what one sees above, what lights the shade, and what steel mirrors ----
const SUN = [11, 14, 10];
const HAZE = 0xb4c0c6;
const sky = once(() => {
  const w = 1536, h = 768, t = canvasTexture(w, h, c => {
    const image = c.createImageData(w, h), d = image.data, len = Math.hypot(...SUN), [sx, sy, sz] = SUN.map(v => v / len);
    const at = (u, v) => {
      const x = ((u % 1) + 1) % 1 * GRAIN, y = ((v % 1) + 1) % 1 * GRAIN, x0 = Math.floor(x), y0 = Math.floor(y), tx = x - x0, ty = y - y0;
      const p = (a, b) => BROAD[(b % GRAIN) * GRAIN + a % GRAIN];
      return (p(x0, y0) * (1 - tx) + p(x0 + 1, y0) * tx) * (1 - ty) + (p(x0, y0 + 1) * (1 - tx) + p(x0 + 1, y0 + 1) * tx) * ty;
    };
    for (let j = 0; j < h; j++) {
      const up = Math.sin((0.5 - (j + 0.5) / h) * Math.PI), flat = Math.sqrt(1 - up * up);
      for (let i = 0; i < w; i++) {
        const a = ((i + 0.5) / w - 0.5) * Math.PI * 2, x = Math.cos(a) * flat, z = Math.sin(a) * flat, o = (j * w + i) * 4;
        if (up < 0) {
          const k = Math.min(1, -up * 6);
          d[o] = 180 - 76 * k; d[o + 1] = 192 - 97 * k; d[o + 2] = 198 - 116 * k; d[o + 3] = 255;
          continue;
        }
        const near = Math.max(0, x * sx + up * sy + z * sz), high = Math.pow(up, 0.55), u = x / (up + 0.16), v = z / (up + 0.16);
        const thick = at(u * 0.13 + 0.2, v * 0.13) * 0.72 + at(u * 0.47, v * 0.47 + 0.4) * 0.28;
        const cloud = smooth(0.44, 0.7, thick) * smooth(0.02, 0.2, up) * 0.93, shade = 1 - smooth(0.55, 0.9, thick) * 0.3, glow = near ** 60 * 70 + near ** 6 * 22;
        const c1 = [180 - 104 * high, 192 - 68 * high, 198 - 24 * high], c2 = [232 * shade, 234 * shade, 238 * shade];
        for (let k = 0; k < 3; k++) d[o + k] = c1[k] + (c2[k] - c1[k]) * cloud + glow * (1 - k * 0.12);
        d[o + 3] = 255;
      }
    }
    c.putImageData(image, 0, 0);
  });
  t.mapping = THREE.EquirectangularReflectionMapping;
  return t;
});
// A soft dark patch where something heavy meets the ground.
const blotch = once(() => new THREE.MeshBasicMaterial({
  transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, fog: false,
  map: canvasTexture(128, 128, c => {
    const g = c.createRadialGradient(64, 64, 10, 64, 64, 64);
    g.addColorStop(0, 'rgba(18,15,12,.72)');
    g.addColorStop(0.55, 'rgba(18,15,12,.42)');
    g.addColorStop(1, 'rgba(18,15,12,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  }),
}));
// A fine grain without colour, for leather and cloth.
const rustGrain = () => ({ bumpMap: rustMaps().bumpMap, bumpScale: 0.8 });
// A broad-leaved tree on nothing, seen from the side: clumps of small leaves, lit from above, with sky showing between.
function treePicture(kind) {
  const { fraction } = dice(40 + kind), size = 1024;
  return canvasTexture(size, size, c => {
    c.strokeStyle = '#3a332b';
    c.lineCap = 'round';
    const clumps = [], branch = (x, y, a, long, w) => {
      const x2 = x + Math.cos(a) * long, y2 = y - Math.sin(a) * long;
      c.lineWidth = w;
      c.beginPath();
      c.moveTo(x, y);
      c.quadraticCurveTo((x + x2) / 2 + (fraction() - 0.5) * long * 0.2, (y + y2) / 2, x2, y2);
      c.stroke();
      if (long < 160) clumps.push([x2, y2, 34 + fraction() * 40]);
      if (long < 74) return;
      for (let i = 0; i < 3; i++) branch(x2, y2, a + (fraction() - 0.5) * 1.8, long * (0.6 + fraction() * 0.2), w * 0.6);
    };
    branch(512, 1024, 1.57 + (fraction() - 0.5) * 0.12, 215 + kind * 14, 30);
    // The far side first, darker.
    clumps.sort((p, q) => q[1] - p[1]);
    for (const back of [true, false]) for (const [x, y, r] of clumps) for (let i = 0; i < (back ? 120 : 170); i++) {
      const a = fraction() * 6.3, d = Math.sqrt(fraction()) * r * (back ? 1.15 : 1), px = x + Math.cos(a) * d * 1.25, py = y + Math.sin(a) * d * 0.8;
      if (px < 8 || px > 1016 || py < 8) continue;
      const v = (back ? 0.42 : 0.74 - Math.sin(a) * d / r * 0.34) + (fraction() - 0.5) * 0.3 + (560 - y) / 2600, warm = fraction() * 14;
      c.fillStyle = `rgb(${66 * v + warm},${76 * v + 8},${38 * v + 5})`;
      c.beginPath();
      c.ellipse(px, py, 2.6 + fraction() * 3, 1.5 + fraction() * 1.6, fraction() * 3, 0, 6.3);
      c.fill();
    }
  });
}
// Rain water in a dip: smooth and dark, so that it mirrors the sky.
const puddle = once(() => standard({
  color: 0x4a4034, roughness: 0.04, metalness: 0.35, envMapIntensity: 1.7, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3,
  map: canvasTexture(256, 256, c => {
    const image = c.createImageData(256, 256);
    for (let i = 0; i < 65536; i++) {
      const x = i % 256, y = i >> 8, d = Math.hypot(x - 128, y - 128) / 128;
      image.data.set([255, 255, 255, 240 * smooth(0.05, 0.1, 0.62 - d + (BROAD[(y * 2) * GRAIN + x * 2] - 0.5) * 0.9)], i * 4);
      if (d > 0.97) image.data[i * 4 + 3] = 0;
    }
    c.putImageData(image, 0, 0);
  }),
}));
// Two ruts pressed by wheels, 1 metre of picture to 1 of ground.
const ruts = once(() => {
  const m = standard({ color: 0x4d443a, roughness: 1, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, map: canvasTexture(256, 256, c => {
    for (const x of [40, 176]) for (let y = 0; y < 256; y += 8) for (let k = 0; k < 5; k++) {
      c.fillStyle = `rgba(255,255,255,${0.22 + BROAD[(y * 2) * GRAIN + x + k * 9] * 0.42})`;
      c.fillRect(x + k * 8, y + (k % 2) * 4, 7, 5);
    }
  }, { repeat: 1 }) });
  return m;
});
const leather = () => ({
  bumpScale: 1.4, bumpMap: rustMaps().bumpMap,
  map: pixels(i => { const v = 0.55 + BROAD[i] * 0.55 + FINE[i] * 0.2; return [v, v * 0.97, v * 0.92]; }, { repeat: 1.5 }),
});
