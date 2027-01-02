// Draws the garden of Undergrowth. It reads a Sim and never changes it. Needs three.js, the shared helpers, map.js, sim.js and models.js.
const FRONT = 0.9, BACK = -2.7, FAR = -9;
const BODY = new Set('#WwBP'), BUILT = new Set('BPG');
const backAt = (x, y) => (x < 0 || x >= W || y < 0 || y >= H ? 0 : backs[Math.floor(y) * W + Math.floor(x)]);
// Earth is another colour in every part of the garden.
const SOILS = { bed: 0x96623f, stump: 0x8a5a40, roots: 0x84566a, pond: 0x7d6650, glass: 0x96623f, halls: 0xa0703a, flower: 0x96623f };
const LOOKS = { '#': [0xffffff, 'earth'], W: [0xa8713f, 'wood'], w: [0x5f4a4c, 'wet'], B: [0x8f6a62, 'brick'], P: [0x3b7fae, 'glaze'], G: [0xdff3ea, 'glass'], ':': [0xd6a46a, 'crumbs'] };
const MOODS = {
  storm: { top: 0x6d8fa0, low: 0xcfdcc8, sun: 0xdfeaf0, sunny: 1.7, sky: 0xc7dbe2, earth: 0x8a8a70, air: 1.75, near: 0x7fa389, mid: 0x93b3a6, far: 0xaac4bf },
  sun: { top: 0x4aa8e8, low: 0xffeec0, sun: 0xffe2a6, sunny: 2.9, sky: 0xdcefff, earth: 0xb09a62, air: 1.9, near: 0x6fae62, mid: 0x93c795, far: 0xb9dcc4 },
};

// ---- textures ---- Light and dark only: the colours come with the corners.
const GRAIN = 256, { cloudy, pixels } = grainOf(GRAIN);
const noiseA = once(() => cloudy(8, 8, 4, 3)), noiseB = once(() => cloudy(32, 32, 2, 7)), noiseC = once(() => cloudy(3, 24, 4, 9));
const surface = name => keep(`surface ${name}`, () => {
  const spots = (n, seed, least, most) => { const chance = dice(seed), v = new Float32Array(GRAIN * GRAIN); for (let k = 0; k < n; k++) { const cx = chance.upTo(GRAIN), cy = chance.upTo(GRAIN), r = least + chance.fraction() * (most - least), f = 0.6 + chance.fraction() * 0.5; for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { const d = Math.hypot(x, y * f) / r; if (d < 1) v[((cy + y + GRAIN) | 0) % GRAIN * GRAIN + ((cx + x + GRAIN) | 0) % GRAIN] = 1 + (-x - y) / r * 0.35; } } return v; };
  if (name === 'earth') { const stones = spots(26, 5, 3, 9); return pixels(i => { const v = 0.66 + noiseA()[i] * 0.26 + noiseB()[i] * 0.12; return stones[i] ? v * 0.55 + stones[i] * 0.42 : v; }, { repeat: 1 }); }
  if (name === 'crumbs') { const white = spots(60, 6, 2, 5), dark = spots(120, 8, 2, 6); return pixels(i => (white[i] ? 0.9 + white[i] * 0.12 : 0.66 + noiseB()[i] * 0.3 - (dark[i] ? 0.14 : 0)), { repeat: 1 }); }
  if (name === 'wood') return pixels((i, x, y) => { const t = y * GRAIN + x, v = noiseC()[t]; return 0.56 + v * 0.42 - (Math.abs(v * 9 % 1 - 0.5) < 0.08 ? 0.2 : 0); }, { repeat: 1 });
  if (name === 'wet') return pixels((i, x) => 0.55 + noiseC()[i] * 0.4 + (noiseC()[i] > 0.72 ? 0.35 : 0), { repeat: 1 });
  if (name === 'brick') return pixels((i, x, y) => { const row = y >> 5, px = (x + (row % 2) * 32) % 64; return (y % 32 < 3 || px < 3 ? 0.5 : 0.8 + noiseA()[i] * 0.2 - ((row * 7 + (((x + (row % 2) * 32) >> 6) % 4) * 3) % 5) * 0.05); }, { repeat: 1 });
  if (name === 'glaze') return pixels((i, x, y) => 0.8 + noiseA()[i] * 0.12 + (y % 128 < 9 || (y + 20) % 128 < 4 ? 0.3 : 0), { repeat: 1 });
  return pixels((i, x, y) => (x % 64 < 8 || y % 128 < 8 ? [1, 1, 1] : [0.56, 0.82, 0.82].map(v => v + ((x + y) % 64 < 14 ? 0.13 : 0))), { repeat: 1 });
});
const halo = once(() => canvasTexture(64, 64, c => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); }));

// ---- the ground ---- Half tiles, with their corners moved a little so that earth does not look like boxes.
const depths = once(() => {
  const d = new Uint8Array(W * H).fill(9);
  let list = [];
  for (let i = 0; i < W * H; i++) if (!BODY.has(String.fromCharCode(tiles[i])) && tiles[i] !== 58 && tiles[i] !== 71) { d[i] = 0; list.push(i); }
  for (let far = 1; far < 9; far++) {
    const next = [];
    for (const i of list) { const x = i % W; for (const j of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]) if (j >= 0 && j < W * H && d[j] > far) { d[j] = far; next.push(j); } }
    list = next;
  }
  return d;
});
const depthAt = (x, y) => (x < 0 || x >= W || y < 0 || y >= H ? 9 : depths()[Math.floor(y) * W + Math.floor(x)]);
const shade = (x, y) => { let sum = 0; for (const a of [-0.5, 0.5]) for (const b of [-0.5, 0.5]) sum += depthAt(x + a, y + b); return mix(1, 0.2, smooth(0.7, 5.5, sum / 4)); };
const tintAt = (() => { const c = new THREE.Color(), cache = new Map(); return (x, y) => { const key = Math.round(x / 2) * 1000 + Math.round(y / 2); if (!cache.has(key)) { const out = [0, 0, 0]; for (const [a, b] of [[-4, 0], [4, 0], [0, -4], [0, 4], [0, 0]]) { c.set(SOILS[areaAt(clamp(x + a, 3, W - 4), clamp(y + b, 0, H - 1))]); out[0] += c.r / 5; out[1] += c.g / 5; out[2] += c.b / 5; } cache.set(key, out); } return cache.get(key); }; })();

function groundMeshes(scene) {
  const AREA_W = 22, AREA_H = 21, white = new THREE.Color(), made = {};
  const solid = (hx, hy) => BODY.has(tileAt(hx / 2, hy / 2)) || tileAt(hx / 2, hy / 2) === 'G';
  const firm = (hx, hy) => solid(hx, hy) || tileAt(hx / 2, hy / 2) === ':';
  // Where a corner of the grid of half tiles really is, and which way is inwards.
  const corner = (hx, hy, test) => {
    const q = [[-1, -1], [0, -1], [-1, 0], [0, 0]].map(([a, b]) => test(hx + a, hy + b)), n = q.filter(Boolean).length, out = { x: hx / 2, y: hy / 2, ix: 0, iy: 0, edge: n < 4 };
    if (n === 4 || n === 0) return out;
    for (const [i, [a, b]] of [[-1, -1], [1, -1], [-1, 1], [1, 1]].entries()) if (q[i]) { out.ix += a; out.iy += b; }
    const far = Math.hypot(out.ix, out.iy) || 1;
    out.ix /= far;
    out.iy /= far;
    if ([[-1, -1], [0, -1], [-1, 0], [0, 0]].some(([a, b]) => BUILT.has(tileAt((hx + a) / 2, (hy + b) / 2)))) return out;
    const wild = ((hash(`${hx} ${hy}`) % 1000) / 1000 - 0.5) * 0.14, round = n === 1 ? 0.17 : n === 3 ? -0.1 : 0;
    out.x += out.ix * (round + wild);
    out.y += out.iy * (n === 2 && out.iy ? Math.max(0, wild * 0.6) : round + wild);
    return out;
  };
  const batch = (look, x, y) => (made[`${look} ${Math.floor(x / AREA_W)} ${Math.floor(y / AREA_H)}`] ??= { look, pos: [], nor: [], uv: [], col: [] });
  const quad = (b, pts, normals, colors, flat) => {
    for (const i of [0, 1, 2, 0, 2, 3]) {
      const p = pts[i], n = normals.length === 3 && !Array.isArray(normals[0]) ? normals : normals[i];
      b.pos.push(...p);
      b.nor.push(...n);
      b.uv.push(flat ? (flat === 'x' ? p[2] : p[0]) / 5 : p[0] / 5, (flat === 'x' ? p[1] : flat ? p[2] : p[1]) / 5);
      b.col.push(...colors[i]);
    }
  };
  const paintAt = (c, x, y, k = 1) => { const s = shade(x, y) * k; if (c === '#') return tintAt(x, y).map(v => v * s); white.set(LOOKS[c][0]); return [white.r * s, white.g * s, white.b * s]; };
  const GREEN = [[0.24, 0.5, 0.13], [0.33, 0.6, 0.17]];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const c = tileAt(x, y);
    // What is behind a hollow. It goes on a tile behind the walls, as their edges are not straight.
    let back = own(LOOKS, c) ? 0 : backs[y * W + x];
    if (own(LOOKS, c) && depths()[y * W + x] < 3) for (const [a, d] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, 1], [-1, 1], [1, -1]]) { const n = tileAt(x + a, y + d); if (!own(LOOKS, n) && (backAt(x + a, y + d) === 1 || backAt(x + a, y + d) === 2)) back = backAt(x + a, y + d); }
    {
      if (back === 1 || back === 2) {
        const b = batch(back === 1 ? 'earth' : 'wood', x, y), t = (px, py) => { const k = 0.34 - 0.03 * ((hash(`${px} ${py}`) % 5)); return back === 1 ? tintAt(px, py).map(v => v * k) : [0.3 * k * 1.6, 0.17 * k * 1.6, 0.09 * k * 1.6]; };
        quad(b, [[x, y, BACK], [x + 1, y, BACK], [x + 1, y + 1, BACK], [x, y + 1, BACK]], [0, 0, 1], [t(x, y), t(x + 1, y), t(x + 1, y + 1), t(x, y + 1)]);
      }
      if (!own(LOOKS, c)) continue;
    }
    const soft = c === ':', test = soft ? firm : solid, front = soft ? 0.72 : FRONT, b = batch(LOOKS[c][1], x, y), inner = depths()[y * W + x] > 2;
    if (soft) { const t = tintAt(x, y).map(v => v * 0.42), d = batch('earth', x, y); quad(d, [[x, y, -0.5], [x + 1, y, -0.5], [x + 1, y + 1, -0.5], [x, y + 1, -0.5]], [0, 0, 1], [t, t, t, t]); }
    if (inner && !soft) {
      if (depths()[y * W + x] > 8 && y > 0 && depthAt(x, y - 1) > 8 && depthAt(x, y + 1) > 8 && depthAt(x - 1, y) > 8 && depthAt(x + 1, y) > 8) { const t = paintAt(c, x, y); quad(b, [[x, y, front], [x + 1, y, front], [x + 1, y + 1, front], [x, y + 1, front]], [0, 0, 1], [t, t, t, t]); continue; }
      quad(b, [[x, y, front], [x + 1, y, front], [x + 1, y + 1, front], [x, y + 1, front]], [0, 0, 1], [[x, y], [x + 1, y], [x + 1, y + 1], [x, y + 1]].map(([px, py]) => paintAt(c, px, py)));
      continue;
    }
    for (const a of [0, 1]) for (const d of [0, 1]) {
      const hx = x * 2 + a, hy = y * 2 + d, at = [[hx, hy], [hx + 1, hy], [hx + 1, hy + 1], [hx, hy + 1]].map(([i, j]) => corner(i, j, test)), bevel = BUILT.has(c) ? 0.07 : 0.15;
      const face = at.map(p => [p.x + p.ix * (p.edge ? bevel : 0), p.y + p.iy * (p.edge ? bevel : 0), front]);
      quad(b, face, [0, 0, 1], at.map(p => paintAt(c, p.x, p.y, p.edge ? 1.1 : 1)));
      for (const [i, j, nx, ny] of [[0, 1, 0, -1], [1, 2, 1, 0], [2, 3, 0, 1], [3, 0, -1, 0]]) {
        if (test(hx + nx, hy + ny)) continue;
        const p = at[i], q = at[j], ox = x + 0.5 + nx, oy = y + 0.5 + ny, sky = !backAt(ox, oy) && c === '#', grass = sky && ny > 0, far = sky ? FAR : BACK, z = front - 0.16;
        const edge = pt => (grass ? GREEN[1] : paintAt(c, pt.x, pt.y, ny < 0 ? 0.62 : ny > 0 ? 1.28 : 0.95)), deep = pt => (grass ? GREEN[0] : paintAt(c, pt.x, pt.y, ny < 0 ? 0.3 : ny > 0 ? 0.8 : 0.5)), up = [nx * 0.72, ny * 0.72, 0.7];
        quad(b, [[p.x, p.y, z], [q.x, q.y, z], face[j], face[i]], up, [edge(p), edge(q), edge(q), edge(p)]);
        quad(b, [[p.x, p.y, far], [q.x, q.y, far], [q.x, q.y, z], [p.x, p.y, z]], [nx, ny, 0], [deep(p), deep(q), edge(q), edge(p)], nx ? 'x' : 'y');
      }
    }
  }
  const soils = [], skin = name => keep(`skin ${name}`, () => {
    const shared = { map: surface(name), vertexColors: true };
    if (name === 'wet' || name === 'glaze' || name === 'glass') return new THREE.MeshPhongMaterial({ ...shared, shininess: name === 'glaze' ? 90 : 50, specular: name === 'wet' ? 0x8a9aa0 : 0x777777 });
    return new THREE.MeshLambertMaterial(name === 'crumbs' ? { ...shared, transparent: true } : shared);
  });
  for (const { look, pos, nor, uv, col } of Object.values(made)) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nor), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uv), 2));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(col), 3));
    const mesh = new THREE.Mesh(g, skin(look));
    mesh.receiveShadow = true;
    mesh.castShadow = look !== 'crumbs';
    scene.add(mesh);
    if (look === 'crumbs') soils.push(mesh);
  }
  return soils.length ? soils[0].material : null;
}

// Runs of one tile along a row, as [x0, x1, y].
const runsOf = (c, seen = () => true) => { const out = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (tileAt(x, y) === c && seen(x, y)) { let to = x; while (tileAt(to + 1, y) === c && seen(to + 1, y)) to++; out.push([x, to, y]); x = to; } return out; };

class World {
  constructor(canvas) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.renderer.shadowMap.enabled = true;
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.Fog(0xcfdcc8, 30, 130);
    this.camera = new THREE.PerspectiveCamera(34, 1, 1, 220);
    this.sky = new THREE.HemisphereLight(0xffffff, 0x888866, 1.8);
    this.sunlight = new THREE.DirectionalLight(0xffffff, 1.8);
    this.sunlight.castShadow = true;
    Object.assign(this.sunlight.shadow.camera, { left: -17, right: 17, top: 17, bottom: -17, near: 1, far: 60 });
    this.sunlight.shadow.mapSize.set(1536, 1536);
    this.sunlight.shadow.bias = -0.0006;
    this.sunlight.shadow.normalBias = 0.04;
    this.mine = new THREE.PointLight(0xffe2b0, 0, 15, 1.4);
    this.lampLight = new THREE.PointLight(0xffb850, 0, 16, 1.4);
    this.scene.add(this.sky, this.sunlight, this.sunlight.target, this.mine, this.lampLight);
    this.time = 0;
    this.bright = 0;
    this.cave = 0;
    this.look = { x: 0, y: 0, ahead: 0 };
    this.bits = [];
    this.flying = [];
    this.slow = pacer();
    this.spare = 0;
    this.soil = groundMeshes(this.scene);
    this.behind();
    this.water();
    this.plants();
    this.sparks();
    this.people();
  }

  // ---- far away ----
  behind() {
    const s = this.scene, flat = (map, more) => new THREE.MeshBasicMaterial({ map, transparent: true, fog: false, depthWrite: false, ...more });
    this.sky1 = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, depthWrite: false }));
    const geometry = this.sky1.geometry;
    geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(12), 3));
    this.sky1.renderOrder = -9;
    s.add(this.sky1);
    // Shapes of a garden, painted small, so that they come out blurred.
    const layer = (z, h, base, seed, draw) => {
      const tex = canvasTexture(1024, 384, (c, w, th) => {
        const sharp = document.createElement('canvas'), p = sharp.getContext('2d');
        sharp.width = w;
        sharp.height = th;
        p.fillRect(0, 0, w, th);
        p.fillStyle = '#fff';
        p.scale(4, 4);
        draw(p, 256, 96, dice(seed));
        // The same picture many times over, each a little aside. iPads have no blur of their own here.
        for (let i = 0; i < 40; i++) { const r = Math.sqrt(i / 40) * 7, a = i * 2.4; c.globalAlpha = 1 / (i + 1); for (const over of [-w, 0, w]) if (!over || i) c.drawImage(sharp, Math.cos(a) * r + over, Math.sin(a) * r); }
      }, { repeat: [3, 1], data: true }), mesh = new THREE.Mesh(new THREE.PlaneGeometry(540, h), flat(null, { alphaMap: tex }));
      tex.wrapT = THREE.ClampToEdgeWrapping;
      mesh.position.set(W / 2, base + h / 2, z);
      mesh.renderOrder = -8 + (60 + z) / 20;
      s.add(mesh);
      return mesh.material;
    };
    const blob = (c, x, y, r, q = 1) => { for (const dx of [-256, 0, 256]) { c.beginPath(); c.ellipse(x + dx, y, r, r * q, 0, 0, 7); c.fill(); } };
    const far = layer(-66, 84, 30, 4, (c, w, h, d) => { c.fillRect(0, h - 30, w, 30); for (let i = 0; i < 9; i++) blob(c, d.upTo(w), h - 30 - d.upTo(10), 12 + d.upTo(14)); c.beginPath(); c.moveTo(150, h - 26); c.lineTo(150, 42); c.lineTo(178, 18); c.lineTo(206, 42); c.lineTo(206, h - 26); c.fill(); c.fillRect(192, 18, 8, 20); });
    const mid = layer(-44, 50, 36, 5, (c, w, h, d) => { c.fillRect(0, h - 20, w, 20); for (let i = 0; i < 22; i++) { const x = i * 11.64, top = 46 + (i % 2) * 2; c.beginPath(); c.moveTo(x + 1, h); c.lineTo(x + 1, top + 5); c.lineTo(x + 5, top); c.lineTo(x + 9, top + 5); c.lineTo(x + 9, h); c.fill(); } for (let i = 0; i < 7; i++) blob(c, d.upTo(w), h - 16, 10 + d.upTo(16), 1.1); });
    const near = layer(-24, 30, 42, 6, (c, w, h, d) => {
      c.fillRect(0, h - 24, w, 24);
      for (let i = 0; i < 90; i++) { const x = d.upTo(w), top = 34 + d.upTo(40), lean = d.upTo(12) - 6; c.beginPath(); c.moveTo(x - 2, h); c.lineTo(x + lean, top); c.lineTo(x + 2, h); c.fill(); }
      for (let i = 0; i < 8; i++) { const x = 16 + i * 31, y = 14 + d.upTo(24), r = 4 + d.upTo(3); c.fillRect(x - 0.7, y, 1.5, h); for (let k = 0; k < 8; k++) blob(c, x + Math.cos(k * 0.785) * r * 1.3, y + Math.sin(k * 0.785) * r * 1.1, r * 0.66); }
    });
    this.layers = { far, mid, near };
    // Sunbeams, for when it comes out.
    this.beams = new THREE.Mesh(new THREE.PlaneGeometry(90, 60), new THREE.MeshBasicMaterial({ color: 0xffe9a8, transparent: true, opacity: 0, fog: false, depthWrite: false, blending: THREE.AdditiveBlending, alphaMap: canvasTexture(128, 64, (c, w, h) => { c.fillStyle = '#000'; c.fillRect(0, 0, w, h); for (let i = 0; i < 7; i++) { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(20 + i * 14, 0); c.lineTo(26 + i * 14, 0); c.lineTo(10 + i * 14, h); c.lineTo(-6 + i * 14, h); c.fill(); } }) }));
    this.beams.position.z = -12;
    s.add(this.beams);
    // Panes behind the greenhouse, and the feet of the big pot.
    const panes = canvasTexture(128, 128, (c, w, h) => { c.fillStyle = 'rgba(214,240,236,.3)'; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(255,255,255,.14)'; c.beginPath(); c.moveTo(30, 0); c.lineTo(62, 0); c.lineTo(20, h); c.lineTo(-12, h); c.fill(); c.fillStyle = '#eef4ee'; c.fillRect(0, 0, 9, h); c.fillRect(0, 0, w, 7); }, { repeat: [64 / 5.33, 29 / 7.25] });
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(64, 29), new THREE.MeshLambertMaterial({ map: panes, transparent: true }));
    wall.position.set(185, 64.5, BACK);
    s.add(wall);
    for (const x of [91.5, 97.5, 103]) put(s, ROD, paint(0x2f6a94), [x, 52, -2.2], [0.8, 4, 0.8]);
  }

  water() {
    const pos = [], col = [], tops = [], look = new THREE.Color();
    const put4 = (pts, color, a) => { for (const i of [0, 1, 2, 0, 2, 3]) { const [x, y, z, top] = pts[i]; if (top) tops.push(pos.length / 3); pos.push(x, y, z); look.set(color[i]); col.push(look.r, look.g, look.b, a[i]); } };
    // Where a reed stands in it there is water too.
    const wet = (x, y) => tileAt(x, y) === '~' || (tileAt(x, y) === 'S' && tileAt(x - 1, y) === '~'), surface1 = [];
    for (const [x0, x1, y] of runsOf('~', (x, y) => tileAt(x, y + 1) !== '~')) surface1.push([x0, wet(x1 + 1, y) ? x1 + 1 : x1, y]);
    for (const [x0, x1, y] of surface1) {
      let low = y;
      while (tileAt(x0, low - 1) === '~') low--;
      const far = backAt(x0, y + 1) || y < 46 ? BACK : FAR, line = y + 0.86;
      for (let x = x0; x <= x1; x++) {
        put4([[x, low, FRONT - 0.03], [x + 1, low, FRONT - 0.03], [x + 1, line, FRONT - 0.03, 1], [x, line, FRONT - 0.03, 1]], [0x1f5a78, 0x1f5a78, 0x58b4cc, 0x58b4cc], [0.86, 0.86, 0.5, 0.5]);
        put4([[x, line, FRONT - 0.03, 1], [x + 1, line, FRONT - 0.03, 1], [x + 1, line, far, 1], [x, line, far, 1]], [0xd8f6fa, 0xd8f6fa, 0x6fbfd2, 0x6fbfd2], [0.72, 0.72, 0.85, 0.85]);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(col), 4));
    this.pool = { mesh: new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false })), tops, still: tops.map(i => pos[i * 3 + 1]) };
    this.pool.mesh.renderOrder = 3;
    this.scene.add(this.pool.mesh);
  }

  plants() {
    const s = this.scene, set = (o, x, y, z = 0, size = 1, turn = 0) => { const holder = new THREE.Group(); holder.add(o); holder.position.set(x, y, z); holder.scale.setScalar(size); holder.rotation.y = turn; s.add(holder); return holder; };
    // Stalks.
    const green = new THREE.MeshLambertMaterial({ color: 0x6aa544 }), wet = new THREE.MeshPhongMaterial({ color: 0x3f8f70, shininess: 110, specular: 0xbfd8d8 }), hair = [];
    const stalk = new THREE.CylinderGeometry(1, 1, 1, 18, 1);
    for (const c of ['S', 's']) for (let x = 0; x < W; x++) for (let y = 0; y < H; y++) {
      if (tileAt(x, y) !== c || tileAt(x, y - 1) === c || tileAt(x - 1, y) === c) continue;
      let top = y, wide = 1;
      while (tileAt(x, top + 1) === c) top++;
      while (tileAt(x + wide, y) === c) wide++;
      put(s, stalk, c === 'S' ? green : wet, [x + wide / 2, (y + top + 1) / 2, 0], [wide * 0.5, top + 1 - y, wide * 0.5]);
      const n = (top + 1 - y) * (c === 'S' ? 7 : 3);
      for (let i = 0; i < n; i++) { const a = i * 2.4, r = wide * 0.5; hair.push([x + wide / 2 + Math.cos(a) * r, y + (i + 0.5) / n * (top + 1 - y), Math.sin(a) * r, a, c]); }
    }
    const fuzz = new THREE.InstancedMesh(SPIKE, new THREE.MeshLambertMaterial(), hair.length), at = new THREE.Object3D(), tone = new THREE.Color();
    hair.forEach(([x, y, z, a, c], i) => { pose(at, [x, y, z], c === 'S' ? [0.035, 0.22, 0.035] : [0.07, 0.12, 0.07], c === 'S' ? [Math.sin(a) * 1.2, 0, -Math.cos(a) * 1.2] : [Math.PI, 0, 0]); at.updateMatrix(); fuzz.setMatrixAt(i, at.matrix); fuzz.setColorAt(i, tone.set(c === 'S' ? 0xa6cc6c : 0xc9f4f4)); });
    s.add(fuzz);
    // Ledges, and a shadow-free wobble when somebody lands.
    this.ledges = LEAVES.map(l => ({ ...l, at: set(makeLedge(l.look, l.x1 - l.x0 + 1), (l.x0 + l.x1 + 1) / 2, l.y + 1), dip: 0, speed: 0 }));
    this.caps = runsOf('M').map(([x, , y]) => ({ x: x + 0.5, y, at: set(makeCap(), x + 0.5, y), dip: 0, speed: 0 }));
    runsOf('^').forEach(([x0, x1, y], i) => set(makeThorns(x1 - x0 + 1, i + 1, y === 50), (x0 + x1 + 1) / 2, y));
    PROPS.forEach(([id, x, y, z, size, turn, more], i) => { const o = set(makeProp(id, i, more), x, y, z, size, turn); if (/shrooms|crystals|buried|heater/.test(id)) o.traverse(m => { m.castShadow = false; }); });
    set(makeBulrush(), 126.5, 62.4, -0.9);
    set(makeBulrush(), 146.5, 66.4, -0.9);
    this.flower = set(makeSunflower(), 98, 96.4, -1.9, 1.15);
    // Grass on everything that lies under the sky, and threads of root under it.
    const blades = [], roots = [], chance = dice(8);
    for (let y = 1; y < H - 1; y++) for (let x = 3; x < W - 3; x++) {
      if (tileAt(x, y) === '#' && tileAt(x, y + 1) !== '#' && backAt(x, y + 1) === 0 && ':.='.includes(tileAt(x, y + 1))) for (let i = 0; i < 9; i++) { const front = i < 4; blades.push([x + chance.fraction(), y + 0.97, front ? 0.55 + chance.fraction() * 0.3 : -1.1 - chance.fraction() * 5, (front ? 0.22 : 0.5) + chance.fraction() * (front ? 0.25 : 0.8), (chance.fraction() - 0.5) * 0.9, chance.fraction()]); }
      if (tileAt(x, y) === '#' && tileAt(x, y - 1) === '.' && backAt(x, y - 1) === 1) for (let i = 0; i < 3; i++) roots.push([x + chance.fraction(), y + 0.1, -2.2 + chance.fraction() * 2.7, 0.25 + chance.fraction() * 0.9, (chance.fraction() - 0.5) * 0.6]);
    }
    const grass = new THREE.InstancedMesh(new THREE.ConeGeometry(1, 1, 4), new THREE.MeshLambertMaterial(), blades.length);
    blades.forEach(([x, y, z, h, lean, k], i) => { pose(at, [x, y + h / 2, z], [0.055 + h * 0.03, h, 0.03], [0, 0, lean]); at.updateMatrix(); grass.setMatrixAt(i, at.matrix); grass.setColorAt(i, tone.setHSL(0.25 + k * 0.07, 0.55, 0.3 + k * 0.16)); });
    grass.receiveShadow = true;
    const threads = new THREE.InstancedMesh(new THREE.ConeGeometry(1, 1, 5), new THREE.MeshLambertMaterial({ color: 0xa8825c }), roots.length);
    roots.forEach(([x, y, z, h, lean], i) => { pose(at, [x, y - h / 2, z], [0.035, h, 0.035], [Math.PI, 0, lean]); at.updateMatrix(); threads.setMatrixAt(i, at.matrix); });
    s.add(grass, threads);
  }

  // ---- small things that move ----
  sparks() {
    const s = this.scene;
    this.dew = new THREE.InstancedMesh(new THREE.SphereGeometry(0.17, 14, 10), new THREE.MeshPhongMaterial({ color: 0xa8ecff, emissive: 0x2f9fd0, emissiveIntensity: 0.65, shininess: 140, specular: 0xffffff }), DEW.length);
    this.shine = new THREE.InstancedMesh(new THREE.SphereGeometry(0.05, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }), DEW.length);
    this.warm = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 6, 5), new THREE.MeshBasicMaterial({ color: 0xffe79a, fog: false }), DRAFTS.length * 22);
    const column = canvasTexture(64, 128, (c, w, h) => { for (let x = 0; x < w; x++) { const k = Math.sin((x + 0.5) / w * Math.PI), g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.35, `rgba(${k * 130},${k * 130},${k * 130},1)`); g.addColorStop(1, `rgba(${k * 235},${k * 235},${k * 235},1)`); c.fillStyle = g; c.fillRect(x, 0, 1, h); } }, { data: true });
    const light = new THREE.MeshBasicMaterial({ alphaMap: column, color: 0xffe3a0, transparent: true, opacity: 0.34, depthWrite: false, fog: false });
    for (const d of DRAFTS) { const m = new THREE.Mesh(new THREE.PlaneGeometry(d.x1 - d.x0, d.y1 - d.y0), light); m.position.set((d.x0 + d.x1) / 2, (d.y0 + d.y1) / 2, -1); m.renderOrder = 2; s.add(m); }
    this.crumbs = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshLambertMaterial(), 140);
    this.motes = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 5, 4), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6, fog: false }), 70);
    for (const m of [this.dew, this.shine, this.warm, this.crumbs, this.motes]) { m.frustumCulled = false; s.add(m); }
    this.crumbs.setColorAt(0, new THREE.Color());
    const glow = color => new THREE.MeshBasicMaterial({ map: halo(), color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
    this.glowOf = (x, y, z, size, color, opacity) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), glow(color)); m.material.opacity = opacity; m.position.set(x, y, z); m.renderOrder = 4; s.add(m); return m; };
    this.lamps = LAMPS.map(l => { const made = makeLamp(); made.group.position.set(l.x, l.y, -1.35); made.group.scale.setScalar(1.25); s.add(made.group); return { ...l, ...made, k: 0, halo: this.glowOf(l.x + 0.4, l.y + 1.45, -1.1, 4.6, 0xffb850, 0) }; });
  }

  people() {
    const s = this.scene;
    this.folk = FOLK.map(f => {
      const [make, size, turn] = NEIGHBOURS[f.id], made = make(), holder = new THREE.Group();
      holder.add(made.group);
      holder.position.set(f.x, f.y + (f.id === 'bee' ? 0.9 : 0), -1.25);
      holder.scale.setScalar(size);
      holder.rotation.y = turn;
      s.add(holder);
      return { ...f, ...made, holder, turn };
    });
    this.lost = LOST.map((l, i) => { const made = makeLadybird(); made.group.position.set(l.x, l.y, 0); made.group.scale.setScalar(1.35); s.add(made.group); return { ...l, ...made, i, gone: false, halo: this.glowOf(l.x, l.y + 0.3, -0.5, 2.6, 0xffe08a, 0.3) }; });
    // Those who are home sit on and about the house.
    this.home = new THREE.InstancedMesh(Assets.shape('lost-ladybird'), new THREE.MeshLambertMaterial({ vertexColors: true }), LOST.length);
    this.home.frustumCulled = false;
    this.home.castShadow = true;
    s.add(this.home);
    this.seats = LOST.map((_, i) => (i < 9 ? [64 + (i - 4) * 0.42, 53.32, -2.2 + (i % 2) * 0.35] : i < 21 ? [64 + (i < 15 ? -1 : 1) * (2.9 + ((i - 9) % 6) * 0.5), 50, -2.5 + (i % 3) * 0.55] : [64 + (i - 25) * 0.55, 50, -0.75 - (i % 2) * 0.35]));
    this.things = THINGS.map(t => { const g = makeThing(t.id), holder = new THREE.Group(); holder.add(g); holder.position.set(t.x, t.y + 0.15, 0); holder.scale.setScalar(t.id === 'lens' ? 1 : 2); s.add(holder); return { ...t, holder, halo: this.glowOf(t.x, t.y + 0.5, -0.4, 2.8, 0xffffff, 0.35) }; });
    // The beetle: `tilt` stands on its feet, and turns with the wall it is on.
    this.hero = makeBeetle();
    this.tilt = new THREE.Group();
    this.turn = new THREE.Group();
    this.tilt.add(this.turn);
    this.turn.add(this.hero.group);
    this.hero.group.scale.setScalar(1.12);
    this.pose = { angle: 1, lean: 0, step: 0, open: 0, squash: 0, speed: 0 };
    s.add(this.tilt);
  }
  wear(sim) {
    const { shell, line, head, body } = this.hero, look = SHELLS[sim.shell];
    shell.color.set(look.color);
    line.color.set(look.mark);
    this.hat?.removeFromParent();
    this.hat = null;
    if (sim.hat !== 'none') {
      this.hat = new THREE.Group();
      this.hat.add(makeHat(sim.hat));
      if (sim.hat === 'scarf') { this.hat.position.set(0, 0.12, 0.27); this.hat.rotation.x = 1.1; body.add(this.hat); }
      else { this.hat.position.set(0, 0.19, 0.05); this.hat.rotation.x = -0.12; head.add(this.hat); }
    }
  }
  // Another game, or another lamp: everything jumps to where it belongs.
  reset(sim) {
    this.wear(sim);
    for (const l of this.lost) { l.gone = sim.lost.has(l.id); l.group.visible = l.halo.visible = !l.gone; l.group.position.set(l.x, l.y, 0); l.group.scale.setScalar(1.35); l.left.rotation.set(0, 0, 0); l.right.rotation.set(0, 0, 0); }
    this.flying.length = this.bits.length = 0;
    this.bright = sim.sun ? 1 : 0;
    this.seat(sim);
    this.jumpTo(sim);
  }
  jumpTo(sim) {
    const { x, y } = sim.body;
    Object.assign(this.look, { x, y: y + 2, ahead: 0 });
    this.cave = backAt(x, y + 0.3) === 1 || backAt(x, y + 0.3) === 2 ? 1 : 0;
  }
  seat(sim) {
    const at = new THREE.Object3D();
    let n = 0;
    for (const l of this.lost) { if (!sim.lost.has(l.id) || this.flying.includes(l)) continue; pose(at, this.seats[l.i], [1.2], [0, ((l.i * 7) % 5 - 2) * 0.35, 0]); at.updateMatrix(); this.home.setMatrixAt(n++, at.matrix); }
    drawMany(this.home, n);
  }

  // ---- what happened ----
  burst(x, y, n, color, { speed = 3, size = 0.07, up = 2, fall = 14, life = 0.6, z = 0.3 } = {}) {
    for (let i = 0; i < n && this.bits.length < 140; i++) { const a = Math.random() * 6.283, v = speed * (0.4 + Math.random() * 0.6); this.bits.push({ x, y, z, vx: Math.cos(a) * v, vy: Math.sin(a) * v + up, vz: Math.random() * 1.5, size: size * (0.6 + Math.random() * 0.8), color: Array.isArray(color) ? any(color) : color, fall, life, left: life }); }
  }
  happen(e, sim) {
    const b = sim.body, p = this.pose;
    if (e.type === 'jump') p.speed = 3.4;
    else if (e.type === 'land') {
      p.speed = -4.2;
      this.burst(b.x, b.y + 0.05, 6, 0xcdb890, { speed: 1.6, up: 0.6, size: 0.05, life: 0.35 });
      const l = this.ledges.find(q => b.x > q.x0 - 0.3 && b.x < q.x1 + 1.3 && Math.abs(q.y + 1 - b.y) < 0.2);
      if (l) l.speed = -2.2;
    } else if (e.type === 'spring') { p.speed = 5; const c = this.caps.find(q => Math.abs(q.x - b.x) < 1.2 && Math.abs(q.y + 1 - b.y) < 1); if (c) c.speed = -9; this.burst(b.x, b.y, 8, 0xffe9c9, { speed: 2.4, size: 0.05 }); }
    else if (e.type === 'dig' || e.type === 'out') this.burst(b.x, b.y + 0.3, 12, [0xd6a46a, 0xa97845, 0xf3ead6], { speed: 3.4, z: 0.9 });
    else if (e.type === 'dew') this.burst(e.x, e.y, 6, [0xcff6ff, 0x8fe2ff], { speed: 2.2, size: 0.045, life: 0.4, fall: 5 });
    else if (e.type === 'lost') { const l = this.lost.find(t => t.id === e.id); l.halo.visible = false; l.t = 0; this.flying.push(l); this.burst(e.x, e.y + 0.4, 18, [0xffe08a, 0xff8f86, 0xffffff], { speed: 4, size: 0.07, life: 0.9, fall: 6 }); }
    else if (e.type === 'splash') this.burst(e.x, e.y + 0.3, 24, [0xbfeffa, 0x7fcfe2], { speed: 4, up: 4, size: 0.08 });
    else if (e.type === 'ouch') this.burst(e.x, e.y + 0.3, 12, [0xffe08a, 0xffffff], { speed: 4 });
    else if (e.type === 'lamp' && e.fresh) { const l = LAMPS.find(t => t.id === e.id); this.burst(l.x + 0.4, l.y + 1.5, 16, [0xffd98a, 0xffb850], { speed: 2.5, fall: 2, life: 1, z: -0.9 }); }
    else if (e.type === 'skill' || e.type === 'given') this.burst(b.x, b.y + 0.6, 26, [0xffe08a, 0xff8fb8, 0x9fe6ee, 0xffffff], { speed: 5, life: 1.1, fall: 6 });
    else if (e.type === 'sun') this.burst(98, 95, 60, [0xffd535, 0xffb81f, 0xffffff], { speed: 8, size: 0.14, life: 2, fall: 4 });
  }

  resize() {
    this.size = fitView(this.renderer, this.camera);
    if (this.spare) this.renderer.setPixelRatio(Math.max(1, Math.min(devicePixelRatio, 2) / (1 + this.spare * 0.35)));
    const { aspect } = this.camera;
    this.high = aspect >= 1 ? 13.5 : Math.min(23, 13 / aspect);
    this.away = this.high / 2 / Math.tan(this.camera.fov * Math.PI / 360);
    Object.assign(this.scene.fog, { near: this.away + 9, far: this.away + 120 });
  }
  spot(x, y, z = 0) { return onScreen(new THREE.Vector3(x, y, z), this.camera, this.size); }
  // Less sharp, and then without shadows, if frames take too long.
  pace(dt) {
    if (!this.slow(dt) || this.spare > 3) return;
    this.spare++;
    if (this.spare === 3) this.sunlight.castShadow = false;
    this.resize();
  }

  draw(sim, dt) {
    const b = sim.body, t = (this.time += dt), p = this.pose, { hero } = this, at = (this.at ??= new THREE.Object3D()), tone = (this.tone ??= new THREE.Color());
    // ---- the camera ----
    const wide = this.high * this.camera.aspect, l = this.look;
    l.ahead = approach(l.ahead, clamp(b.vx / 7, -1, 1) * Math.min(2.4, wide * 0.14), 1.6, dt);
    const seeY = b.y + 2.1 + (b.vy < -9 && !b.ground ? -2 : 0);
    l.x = approach(l.x, b.x + l.ahead, 7, dt);
    l.y = approach(l.y, seeY, b.ground || b.cling ? 5 : 6.5, dt);
    const x = clamp(l.x, wide / 2 + 0.3, W - wide / 2 - 0.3), y = clamp(l.y, this.high / 2 + 1, H + 4);
    this.camera.position.set(x, y + 1.6, this.away);
    this.camera.lookAt(x, y, 0);

    // ---- light ----
    this.bright = sim.sun ? Math.min(1, this.bright + dt / 3.5) : 0;
    const back = backAt(b.x, b.y + 0.3), k = ease(this.bright), { storm, sun } = MOODS, blend = (name, into) => into.set(storm[name]).lerp(tone.set(sun[name]), k);
    this.cave = approach(this.cave, back === 1 ? 1 : back === 2 ? 0.75 : 0, 2.2, dt);
    blend('sky', this.sky.color);
    blend('earth', this.sky.groundColor);
    blend('sun', this.sunlight.color);
    this.sky.intensity = mix(mix(storm.air, sun.air, k), 1.05, this.cave);
    this.sunlight.intensity = mix(mix(storm.sunny, sun.sunny, k), 0.55, this.cave);
    this.sunlight.position.set(x - 9, y + 20, 15);
    this.sunlight.target.position.set(x, y, -1);
    this.mine.position.set(b.x, b.y + 1.5, 2.6);
    this.mine.intensity = 26 * this.cave;
    blend('low', this.scene.fog.color);
    for (const name of ['far', 'mid', 'near']) blend(name, this.layers[name].color);
    const high = new THREE.Color(), low = this.scene.fog.color, sky = this.sky1.geometry.attributes.color;
    blend('top', high);
    for (let i = 0; i < 4; i++) { const c = i < 2 ? high : low; sky.setXYZ(i, c.r, c.g, c.b); }
    sky.needsUpdate = true;
    this.sky1.position.set(x, y + 6, -90);
    const deep = (this.away + 90) * 2 * Math.tan(this.camera.fov * Math.PI / 360);
    this.sky1.scale.set(deep * this.camera.aspect * 1.15, deep * 1.25, 1);
    this.beams.position.set(x + 4, y + 8, -12);
    this.beams.material.opacity = k * 0.24 * (1 - this.cave);

    // ---- the beetle ----
    const going = Math.hypot(b.vx, b.cling || b.soil ? b.vy : 0), side = b.cling || b.face;
    p.step += going * dt * 4.4;
    p.angle = approach(p.angle, side, 16, dt);
    const lean = b.cling ? b.cling * Math.PI / 2 : b.soil && going > 0.6 ? Math.atan2(b.vy, Math.abs(b.vx) + 0.01) * b.face : b.glide ? -b.face * 0.12 : b.ground ? 0 : clamp(b.vy * 0.02, -0.25, 0.3) * b.face;
    p.lean += Math.atan2(Math.sin(lean - p.lean), Math.cos(lean - p.lean)) * (1 - Math.exp(-15 * dt));
    p.speed += (-p.squash * 260 - p.speed * 17) * dt;
    p.squash = clamp(p.squash + p.speed * dt, -0.4, 0.35);
    this.tilt.visible = !(sim.hurt > 0);
    // The feet stay where they belong: on the wall, on the ground, or in the middle of the soil.
    const onWall = Math.min(1, Math.abs(Math.sin(p.lean)) * (b.cling ? 1 : 0)), mid = b.soil ? 1 : 0;
    this.tilt.position.set(b.x + (b.cling ? b.cling * HALF * onWall : 0) + mid * Math.sin(p.lean) * 0.3, b.y + onWall * TALL / 2 + mid * (0.3 - Math.cos(p.lean) * 0.3), b.soil ? 0.25 : 0);
    this.tilt.rotation.z = p.lean;
    this.tilt.scale.set(1 - p.squash * 0.5, 1 + p.squash, 1 - p.squash * 0.5);
    this.turn.rotation.y = p.angle * (Math.PI / 2 - 0.42);
    hero.legs.forEach((leg, i) => { const s = i < 3 ? -1 : 1, a = p.step + (i % 3) * 2.1 + (i < 3 ? 0 : Math.PI); leg.rotation.set(going > 0.3 ? Math.sin(a) * 0.55 : 0, 0, b.ground || b.cling ? Math.max(0, Math.cos(a)) * 0.25 * s * (going > 0.3) : -0.35 * s); });
    hero.body.position.y = 0.16 + (b.ground && going > 0.3 ? Math.abs(Math.sin(p.step)) * 0.035 : Math.sin(t * 2.4) * 0.008);
    p.open = approach(p.open, b.glide ? 1 : 0, 16, dt);
    hero.cases.forEach((c, i) => { const s = i ? 1 : -1; c.rotation.set(p.open * 0.5, s * p.open * 0.9, s * p.open * 0.55); });
    hero.wings.forEach((w, i) => { w.visible = p.open > 0.1; w.scale.setScalar(Math.max(0.1, p.open)); w.rotation.z = (i ? 1 : -1) * (0.15 + Math.sin(t * 55) * 0.5); });
    hero.feelers.forEach((f, i) => { f.rotation.set(Math.sin(t * 2 + i) * 0.1 - clamp(going * 0.05, 0, 0.5), 0, Math.sin(t * 1.7 + i * 2) * 0.08); });
    hero.head.rotation.x = Math.sin(t * 1.3) * 0.04;
    for (const o of hero.boots) o.visible = sim.skills.climb;
    for (const o of hero.claws) o.visible = sim.skills.dig;
    if (b.soil && going > 2 && Math.random() < dt * 34) this.burst(b.x, b.y + 0.3, 1, [0xd6a46a, 0xa97845, 0xf3ead6], { speed: 2.6, z: 0.9, life: 0.5 });
    if (this.soil) this.soil.opacity = approach(this.soil.opacity, b.soil ? 0.24 : 1, 9, dt);

    // ---- neighbours and ladybirds ----
    for (const f of this.folk) {
      if (Math.abs(f.x - x) > wide) continue;
      const close = sim.near === f.id, want = close ? clamp((b.x - f.x) * 0.5, -0.9, 0.9) : f.turn;
      f.holder.rotation.y = approach(f.holder.rotation.y, f.id === 'gnome' ? f.turn : want, 4, dt);
      if (f.head) f.head.rotation.x = close ? Math.sin(t * 7) * 0.08 : Math.sin(t * 1.5) * 0.05;
      if (f.arms) f.arms.forEach((a, i) => { a.rotation.x = Math.sin(t * 5 + i * 3.1) * 0.22; });
      if (f.throat) f.throat.scale.y = 0.25 + Math.max(0, Math.sin(t * 2.2)) * 0.1;
      if (f.id === 'moth') { const flap = Math.sin(t * (close ? 6 : 1.8)) * 0.35; f.left.rotation.y = flap; f.right.rotation.y = -flap; }
      if (f.id === 'bee') { f.holder.position.y = f.y + 1 + Math.sin(t * 2.2) * 0.22; f.wings.rotation.z = Math.sin(t * 60) * 0.35; }
      if (f.id === 'worm') f.group.rotation.z = Math.sin(t * 1.2) * 0.07;
      if (f.id === 'snail' || f.id === 'mole' || f.id === 'mother') f.group.scale.y = 1 + Math.sin(t * 2.3) * 0.018;
    }
    for (const q of this.lost) {
      if (q.gone || q.t !== undefined || Math.abs(q.x - x) > wide) continue;
      const d = Math.hypot(q.x - b.x, q.y - b.y);
      q.group.rotation.y = Math.sin(t * 0.8 + q.i) * 0.5;
      q.group.position.y = q.y + (d < 7 ? Math.abs(Math.sin(t * 6 + q.i)) * 0.16 : 0);
      q.halo.material.opacity = 0.26 + Math.sin(t * 3 + q.i) * 0.1;
    }
    // Off home: up, round, and away.
    for (const q of [...this.flying]) {
      q.t += dt;
      const s = q.t, out = Math.sign(64 - q.x || 1);
      q.group.position.set(q.x + Math.sin(s * 5) * 0.8 * Math.min(1, s) + out * Math.max(0, s - 1) ** 2 * 5, q.y + s * 1.5 + s * s * 1.4, 0.6 + s * 0.4);
      q.group.rotation.y = s * 5;
      for (const [w, e] of [[q.left, -1], [q.right, 1]]) w.rotation.set(0.5, e * 0.8, e * (0.6 + Math.sin(s * 50) * 0.25));
      if (s > 2.6) { q.group.visible = false; q.gone = true; q.t = undefined; this.flying.splice(this.flying.indexOf(q), 1); this.seat(sim); }
    }
    for (const g of this.things) { g.holder.visible = g.halo.visible = !sim.things.has(g.id); g.holder.rotation.y = t * 1.1; g.holder.position.y = g.y + 0.25 + Math.sin(t * 2) * 0.08; }

    // ---- lamps ----
    let best = null;
    for (const q of this.lamps) {
      q.k = approach(q.k, sim.lamps.has(q.id) ? 1 : 0, 3, dt);
      q.light.emissiveIntensity = 0.12 + q.k * 0.95;
      q.halo.material.opacity = q.k * (0.5 + Math.sin(t * 2.5 + q.x) * 0.06);
      q.bell.rotation.z = Math.sin(t * 1.4 + q.x) * 0.07;
      if (q.k > 0.05 && (!best || Math.abs(q.x - x) + Math.abs(q.y - y) < Math.abs(best.x - x) + Math.abs(best.y - y))) best = q;
    }
    if (best) { this.lampLight.position.set(best.x + 0.4, best.y + 1.5, 0.4); this.lampLight.intensity = 24 * best.k * (0.35 + this.cave * 0.65); }

    // ---- springs, water, dew, warm air ----
    for (const c of [...this.caps, ...this.ledges]) { if (!c.dip && !c.speed) continue; c.speed += (-c.dip * 300 - c.speed * 9) * dt; c.dip = clamp(c.dip + c.speed * dt, -0.45, 0.3); if (Math.abs(c.dip) + Math.abs(c.speed) < 0.004) c.dip = c.speed = 0; if (c.look) c.at.position.y = c.y + 1 + Math.min(0, c.dip); else c.at.scale.set(1 - c.dip * 0.4, 1 + c.dip, 1 - c.dip * 0.4); }
    const pool = this.pool.mesh.geometry.attributes.position, { tops, still } = this.pool;
    tops.forEach((i, n) => { pool.array[i * 3 + 1] = still[n] + Math.sin(pool.array[i * 3] * 1.3 + t * 1.8) * 0.045; });
    pool.needsUpdate = true;
    let n = 0;
    for (const d of DEW) {
      if (Math.abs(d.x - x) > wide || Math.abs(d.y - y) > this.high || sim.dew.has(d.id)) continue;
      const up = Math.sin(t * 2.4 + d.x) * 0.07;
      pose(at, [d.x, d.y + up, 0.1], [1, 1.12, 1]);
      at.updateMatrix();
      this.dew.setMatrixAt(n, at.matrix);
      at.position.set(d.x - 0.055, d.y + up + 0.07, 0.24);
      at.updateMatrix();
      this.shine.setMatrixAt(n++, at.matrix);
    }
    drawMany(this.dew, n);
    drawMany(this.shine, n);
    n = 0;
    DRAFTS.forEach((d, i) => {
      if (Math.abs(d.x0 - x) > wide) return;
      for (let j = 0; j < 22; j++) { const s = (j * 0.618 + i * 0.3) % 1, v = (t * (0.15 + (j * j * 0.37 % 1) * 0.09) + j * 0.377) % 1; pose(at, [mix(d.x0 + 0.2, d.x1 - 0.2, s) + Math.sin(t * 2 + j) * 0.15, mix(d.y0, d.y1, v), -0.6 + (j % 5) * 0.25], [0.045 * Math.sin(v * Math.PI) + 0.01, 0.13 * Math.sin(v * Math.PI) + 0.01, 0.045]); at.updateMatrix(); this.warm.setMatrixAt(n++, at.matrix); }
    });
    drawMany(this.warm, n);
    // ---- crumbs, and drizzle or pollen ----
    this.bits = this.bits.filter(q => (q.left -= dt) > 0);
    this.bits.forEach((q, i) => {
      q.vy -= q.fall * dt;
      q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt;
      pose(at, [q.x, q.y, q.z], [q.size * Math.min(1, q.left / q.life * 2.5)], [q.x * 4, q.y * 4, 0]);
      at.updateMatrix();
      this.crumbs.setMatrixAt(i, at.matrix);
      this.crumbs.setColorAt(i, tone.set(q.color));
    });
    drawMany(this.crumbs, this.bits.length);
    const rain = (1 - k) * (1 - this.cave);
    n = 0;
    for (let i = 0; i < 70; i++) {
      const s = (i * 0.618) % 1, u = (i * 0.377) % 1, z = -5 + (i % 7), mx = ((s * wide * 1.4 - x - t * (rain > 0.5 ? 1.5 : 0.4)) % (wide * 1.4) + wide * 1.4) % (wide * 1.4), px = x - wide * 0.7 + (wide * 1.4 - mx), fall = rain > 0.5 ? 15 : -0.25, span = this.high * 1.5, py = y - span / 2 + (((u * span - t * fall - y) % span) + span) % span;
      const behind = backAt(px, py);
      if (rain > 0.5 ? behind || SOLID.has(tileAt(clamp(px, 0, W - 1), clamp(py, 0, H - 1))) || i % 2 : SOLID.has(tileAt(clamp(px, 0, W - 1), clamp(py, 0, H - 1)))) continue;
      pose(at, [px, py, z], rain > 0.5 ? [0.016, 0.3, 0.016] : [0.035]);
      at.updateMatrix();
      this.motes.setMatrixAt(n++, at.matrix);
    }
    drawMany(this.motes, calm.matches ? 0 : n);
    this.renderer.render(this.scene, this.camera);
    this.pace(dt);
  }
}
