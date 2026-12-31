// What things look like: baked clay, matchsticks, garden finds, mice, a snail and the garden itself. Every picture is worked out here, none is loaded.

const COLOURS = {
  Red: 0xb54c36, Rust: 0xc2703f, Honey: 0xd09a4e, Yellow: 0xdcb23c, Cream: 0xe3d3ae, White: 0xe9e6dc, Grey: 0x99988f, Slate: 0x626b76,
  Blue: 0x4f7ba3, Moss: 0x84a058, Plum: 0x8c587a, Pink: 0xd58f8c,
};
// Pieces whose colour is their own.
const OWN = { glass: 0xffffff, door: 0x4f9484, metal: 0xc9ced3, cap: 0xc09058, sail: 0xf2efe6, sign: 0xd8452f, stick: 0xdcb98a, stamp: 0xffffff, reel: 0xd3a970, gold: 0xe2ad3c, watch: 0xffffff, paper: 0xffffff, flag: 0xffffff };
const YEAR = [
  { ground: 0x8f7a55, grass: 0x7da341, tip: 0xb9cf6a, sky: [0x5f9fd8, 0xdcebf2], sun: 0xfff1d6, power: 3.1, fog: 0xcfe0d8, bloom: 0xf6e9f3, air: 0xf7d3e0 },
  { ground: 0xa08a5c, grass: 0x6f9636, tip: 0xc7cc66, sky: [0x3f8cd8, 0xe8f0ee], sun: 0xffedc4, power: 3.5, fog: 0xdbe4cf, bloom: 0xffffff, air: 0xfff6c9 },
  { ground: 0x9c7d5a, grass: 0x94873c, tip: 0xd3a24c, sky: [0x7ea5c8, 0xf1dfc4], sun: 0xffe0b4, power: 3.7, fog: 0xe3d3b7, bloom: 0xe8a33a, air: 0xd9772f },
  { ground: 0xdfe5ea, grass: 0x9fb0a0, tip: 0xeef3f5, sky: [0x9fbcd6, 0xeef3f7], sun: 0xfff0e0, power: 2.7, fog: 0xe4ebf0, bloom: 0xcfe0ee, air: 0xffffff },
];

const mixed = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), t);
const smooth = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

// ---- noise that repeats without seams, from 0 to 1 ----
const GRAIN = 256;
function cloudy(fx, fy, octaves, seed) {
  const { fraction } = dice(seed), out = new Float32Array(GRAIN * GRAIN);
  let loud = 1, least = Infinity, most = -Infinity;
  for (let o = 0; o < octaves; o++, fx *= 2, fy *= 2, loud *= 0.55) {
    const grid = Float32Array.from({ length: fx * fy }, () => fraction());
    for (let y = 0; y < GRAIN; y++) {
      const v = y / GRAIN * fy, y0 = Math.floor(v), ty = smooth(0, 1, v - y0), a = y0 % fy * fx, b = (y0 + 1) % fy * fx;
      for (let x = 0; x < GRAIN; x++) {
        const u = x / GRAIN * fx, x0 = Math.floor(u), tx = smooth(0, 1, u - x0), l = x0 % fx, r = (x0 + 1) % fx;
        const top = grid[a + l] + (grid[a + r] - grid[a + l]) * tx, low = grid[b + l] + (grid[b + r] - grid[b + l]) * tx;
        out[y * GRAIN + x] += (top + (low - top) * ty) * loud;
      }
    }
  }
  for (const v of out) { least = Math.min(least, v); most = Math.max(most, v); }
  return out.map(v => (v - least) / (most - least));
}
const FINE = cloudy(32, 32, 3, 5), BROAD = cloudy(4, 4, 6, 6), STREAKS = cloudy(3, 64, 3, 7);

const picture = (w, h, draw, { data = false, repeat = 0 } = {}) => {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(canvas);
  if (!data) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.setScalar(repeat); }
  return t;
};
const pixels = (each, options) => picture(GRAIN, GRAIN, c => {
  const image = c.createImageData(GRAIN, GRAIN);
  for (let i = 0; i < GRAIN * GRAIN; i++) {
    const v = each(i, i % GRAIN, Math.floor(i / GRAIN)), [r, g, b] = Array.isArray(v) ? v : [v, v, v];
    image.data.set([r * 255, g * 255, b * 255, 255], i * 4);
  }
  c.putImageData(image, 0, 0);
}, options);
// Baked clay: pits and pale specks.
const pit = i => smooth(0.7, 0.8, FINE[(i * 5 + 77) % FINE.length]), speck = i => smooth(0.8, 0.88, FINE[i]);
const CLAY = pixels(i => 0.82 + BROAD[i] * 0.14 + FINE[i] * 0.08 - pit(i) * 0.26 + speck(i) * 0.08, { repeat: 1.7 });
const CLAY_BUMP = pixels(i => 0.55 + FINE[i] * 0.35 - pit(i) * 0.5, { data: true, repeat: 1.7 });
const WOOD = pixels((i, x, y) => { const v = 0.74 + STREAKS[i] * 0.2 + BROAD[i] * 0.1 - smooth(0.7, 0.8, STREAKS[(y * 3 % GRAIN) * GRAIN + x]) * 0.16; return [v, v * 0.97, v * 0.92]; }, { repeat: 0.7 });
const WOOD_BUMP = pixels(i => STREAKS[i], { data: true, repeat: 0.7 });
const GRIT = pixels(i => FINE[i] * 0.6 + BROAD[i] * 0.4, { data: true, repeat: 1 });

// ---- materials ----
// Everything one can pick up shares this pulse. `aGlow` is 1 for what is wanted and 2 for what you are aiming at.
const PULSE = { value: 0 };
const glowing = material => {
  material.onBeforeCompile = shader => {
    shader.uniforms.uPulse = PULSE;
    shader.vertexShader = `attribute float aGlow;\nvarying float vGlow;\n${shader.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = aGlow;');
    shader.fragmentShader = `uniform float uPulse;\nvarying float vGlow;\n${shader.fragmentShader}`.replace('#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vGlow > 1.5 ? vec3(0.34, 0.26, 0.08) : vec3(0.3, 0.17, 0.02) * vGlow * uPulse;');
  };
  material.customProgramCacheKey = () => 'glowing';
  return material;
};
const standard = (options = {}) => new THREE.MeshStandardMaterial({ roughness: 0.8, ...options });
const M = {
  clay: glowing(standard({ map: CLAY, bumpMap: CLAY_BUMP, bumpScale: 0.9, roughness: 0.93, vertexColors: true })),
  wood: glowing(standard({ map: WOOD, bumpMap: WOOD_BUMP, bumpScale: 1.4, roughness: 0.78, vertexColors: true })),
  metal: glowing(standard({ metalness: 1, roughness: 0.3, vertexColors: true, bumpMap: GRIT, bumpScale: 0.4 })),
  shiny: glowing(standard({ roughness: 0.28, vertexColors: true })),
  dull: glowing(standard({ roughness: 0.9, vertexColors: true, side: THREE.DoubleSide, bumpMap: GRIT, bumpScale: 1 })),
  glass: glowing(standard({ color: 0x27343a, roughness: 0.06, metalness: 0.4, emissive: 0xffb95a, emissiveIntensity: 0.12 })),
};

// ---- shapes ----
const tint = (g, color) => {
  const c = new THREE.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
};
// Pictures measured in metres, whichever way a face looks.
const metric = g => {
  const p = g.attributes.position, m = g.attributes.normal, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const x = Math.abs(m.getX(i)), y = Math.abs(m.getY(i)), z = Math.abs(m.getZ(i));
    uv.set(x > y && x > z ? [p.getZ(i), p.getY(i)] : y > z ? [p.getX(i), p.getZ(i)] : [p.getX(i), p.getY(i)], i * 2);
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
};
// A fourth part of `turn` is the order of the three turns.
const placed = (g, at = [], turn = [], scale = []) => {
  const o = new THREE.Object3D();
  o.rotation.order = turn[3] ?? 'XYZ';
  pose(o, at, scale, turn);
  o.updateMatrix();
  const out = g.index ? g.toNonIndexed() : g.clone();
  return out.applyMatrix4(o.matrix);
};
// A box with its edges worn off, in 44 triangles. The worn edges are paler, the underside is darker.
const worn = (w, h, d, b = 0.022) => {
  const pos = [], nor = [], col = [], X = w / 2, Y = h / 2, Z = d / 2;
  const face = (points, shade) => {
    const [p, q, r] = points.map(v => new THREE.Vector3(...v)), n = q.clone().sub(p).cross(r.clone().sub(p)).normalize();
    const mid = points.reduce((s, v) => [s[0] + v[0], s[1] + v[1], s[2] + v[2]], [0, 0, 0]);
    if (n.x * mid[0] + n.y * mid[1] + n.z * mid[2] < 0) { n.negate(); points.reverse(); }
    for (let i = 1; i < points.length - 1; i++) for (const v of [points[0], points[i], points[i + 1]]) {
      pos.push(...v);
      nor.push(n.x, n.y, n.z);
      const c = shade * (v[1] < 0 ? 0.9 : 1);
      col.push(c, c, c);
    }
  };
  const S = [-1, 1];
  for (const s of S) {
    face([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [s * X, u * (Y - b), v * (Z - b)]), 0.94);
    face([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [u * (X - b), s * Y, v * (Z - b)]), 1);
    face([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [u * (X - b), v * (Y - b), s * Z]), 0.97);
    for (const t of S) {
      face([[-1, 0], [1, 0], [1, 1], [-1, 1]].map(([u, v]) => [u * (X - b), s * (v ? Y : Y - b), t * (v ? Z - b : Z)]), 1.13);
      face([[-1, 0], [1, 0], [1, 1], [-1, 1]].map(([u, v]) => [s * (v ? X : X - b), u * (Y - b), t * (v ? Z - b : Z)]), 1.13);
      face([[-1, 0], [1, 0], [1, 1], [-1, 1]].map(([u, v]) => [s * (v ? X : X - b), t * (v ? Y - b : Y), u * (Z - b)]), 1.13);
      for (const r of S) face([[s * X, t * (Y - b), r * (Z - b)], [s * (X - b), t * Y, r * (Z - b)], [s * (X - b), t * (Y - b), r * Z]], 1.18);
    }
  }
  const g = new THREE.BufferGeometry();
  for (const [name, list] of [['position', pos], ['normal', nor], ['color', col]]) g.setAttribute(name, new THREE.BufferAttribute(new Float32Array(list), 3));
  return metric(g);
};
// Wood grain that runs upwards.
const upright = g => { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i), uv.getX(i)); return g; };
const DOT = new THREE.SphereGeometry(1, 7, 5);
const lathe = (points, n = 24) => new THREE.LatheGeometry(points.map(p => new THREE.Vector2(...p)), n);
// Parts of [geometry, material, colour] become one shape and its list of materials.
const assemble = parts => {
  const by = new Map();
  for (const [g, m, color] of parts) {
    const flat = g.index ? g.toNonIndexed() : g;
    if (color !== undefined || !flat.attributes.color) tint(flat, color ?? 0xffffff);
    if (!flat.attributes.uv) metric(flat);
    (by.get(m) ?? by.set(m, []).get(m)).push(flat);
  }
  const mats = [...by.keys()], each = mats.map(m => (by.get(m).length > 1 ? mergeGeometries(by.get(m)) : by.get(m)[0]));
  return mats.length === 1 ? { geometry: each[0], material: mats[0] } : { geometry: mergeGeometries(each, true), material: mats };
};
const box = (w, h, d, at, turn) => placed(worn(w, h, d, Math.min(w, h, d) * 0.12), at, turn);

const stampPicture = () => picture(256, 304, (c, w, h) => {
  c.fillStyle = '#f4ecd6'; c.fillRect(0, 0, w, h);
  c.fillStyle = '#35607d'; c.fillRect(24, 24, w - 48, h - 48);
  c.fillStyle = '#7fb0c4'; c.beginPath(); c.arc(w / 2, 145, 82, 0, 7); c.fill();
  c.fillStyle = '#f4ecd6';
  for (const x of [88, 168]) { c.beginPath(); c.arc(x, 105, 30, 0, 7); c.fill(); }
  c.beginPath(); c.ellipse(w / 2, 155, 50, 56, 0, 0, 7); c.fill();
  c.fillStyle = '#d98f88'; for (const x of [88, 168]) { c.beginPath(); c.arc(x, 107, 18, 0, 7); c.fill(); }
  c.beginPath(); c.arc(w / 2, 178, 9, 0, 7); c.fill();
  c.fillStyle = '#26323a'; for (const x of [108, 148]) { c.beginPath(); c.arc(x, 148, 7, 0, 7); c.fill(); }
  c.fillStyle = '#e2ad3c'; c.beginPath(); c.moveTo(92, 92); c.lineTo(98, 56); c.lineTo(114, 78); c.lineTo(128, 48); c.lineTo(142, 78); c.lineTo(158, 56); c.lineTo(164, 92); c.fill();
  c.fillStyle = '#f4ecd6'; c.font = 'bold 34px Georgia, serif'; c.textAlign = 'center'; c.fillText('1 CRUMB', w / 2, 262);
  c.strokeStyle = 'rgba(40,30,30,.55)'; c.lineWidth = 5;
  for (const r of [46, 58]) { c.beginPath(); c.arc(214, 60, r, 1, 4); c.stroke(); }
});
const dialPicture = () => picture(256, 256, c => {
  c.fillStyle = '#f3eddc'; c.fillRect(0, 0, 256, 256);
  c.translate(128, 128);
  c.fillStyle = c.strokeStyle = '#2c2a28';
  c.font = 'bold 30px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
  for (let i = 1; i <= 12; i++) c.fillText(String(i), Math.sin(i * Math.PI / 6) * 92, -Math.cos(i * Math.PI / 6) * 92);
  for (let i = 0; i < 60; i++) { c.save(); c.rotate(i * Math.PI / 30); c.fillRect(-1, -118, 2, i % 5 ? 6 : 11); c.restore(); }
  c.lineCap = 'round';
  for (const [a, l, w] of [[-1.05, 52, 9], [0.9, 78, 6]]) { c.lineWidth = w; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.sin(a) * l, -Math.cos(a) * l); c.stroke(); }
  c.beginPath(); c.arc(0, 0, 8, 0, 7); c.fill();
});

// What each shape of piece is made of. Sizes come from SHAPES, in metres here.
const MAKE = {
  brick: s => [[worn(...s.map(v => v - 0.008)), M.clay]],
  tile: s => {
    // Curved like a real pantile.
    const [w, , d] = s, g = new THREE.CylinderGeometry(w * 0.62, w * 0.66, d, 7, 1, true, -0.92, 1.84), inside = new THREE.CylinderGeometry(w * 0.55, w * 0.59, d, 7, 1, true, -0.92, 1.84);
    const turn = g2 => placed(g2, [0, -w * 0.5, 0], [Math.PI / 2, Math.PI, Math.PI]);
    const under = turn(inside), lip = placed(new THREE.CylinderGeometry(w * 0.66, w * 0.59, 0.001, 7, 1, true, -0.92, 1.84), [0, -w * 0.5, d / 2], [Math.PI / 2, Math.PI, Math.PI]);
    const n = under.attributes.normal, p = under.attributes.position;
    for (let i = 0; i < p.count; i += 3) for (const a of [p, n]) { const t = [a.getX(i + 1), a.getY(i + 1), a.getZ(i + 1)]; a.setXYZ(i + 1, a.getX(i + 2), a.getY(i + 2), a.getZ(i + 2)); a.setXYZ(i + 2, ...t); }
    for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i));
    return [[metric(turn(g)), M.clay], [metric(under), M.clay, 0xb8b8b8], [metric(lip), M.clay]];
  },
  ridge: s => {
    const g = placed(new THREE.CylinderGeometry(s[2] * 0.5, s[2] * 0.52, s[0] * 1.03, 9, 1, false, -Math.PI / 2 - 0.25, Math.PI + 0.5), [0, -s[1] * 0.35, 0], [0, 0, Math.PI / 2]);
    return [[metric(g), M.clay]];
  },
  stick: s => {
    const shape = new THREE.Shape(), r = s[0] * 0.48, l = s[2] / 2 - r;
    shape.absarc(0, l, r, 0, Math.PI);
    shape.absarc(0, -l, r, Math.PI, Math.PI * 2);
    const g = placed(new THREE.ExtrudeGeometry(shape, { depth: s[1] - 0.04, bevelSize: 0.015, bevelThickness: 0.02, bevelSegments: 1, curveSegments: 6 }), [0, -s[1] / 2 + 0.02, 0], [-Math.PI / 2, 0, 0]);
    return [[metric(g), M.wood]];
  },
  window: ([w, h, d]) => {
    const t = 0.085, bars = [[w, t, 0, h / 2 - t / 2], [w + 0.05, t, 0, -h / 2 + t / 2], [t, h, -w / 2 + t / 2, 0], [t, h, w / 2 - t / 2, 0], [0.05, h, 0, 0], [w, 0.05, 0, 0.02]];
    return [...bars.map(([a, b, x, y]) => [box(a, b, d * 0.62, [x, y, 0]), M.wood, 0xf1eee4]), [new THREE.BoxGeometry(w - t, h - t, 0.03), M.glass]];
  },
  door: ([w, h, d]) => {
    const t = 0.09, a = 1.25, lw = w - t * 2;
    const leaf = [[box(lw, h - t, 0.07, [lw / 2, 0, 0]), M.wood], ...[0.27, -0.23].map(y => [box(lw * 0.64, h * 0.34, 0.03, [lw / 2, h * y, 0.045]), M.wood, 0xcfcfcf]), [placed(DOT, [lw * 0.86, 0, 0.09], [], [0.045]), M.metal, 0xe2ad3c]];
    return [[box(t, h, d * 0.9, [-w / 2 + t / 2, 0, 0]), M.wood, 0xf1eee4], [box(t, h, d * 0.9, [w / 2 - t / 2, 0, 0]), M.wood, 0xf1eee4], [box(w, t, d * 0.9, [0, h / 2 - t / 2, 0]), M.wood, 0xf1eee4],
      ...leaf.map(([g, m, c]) => [placed(g, [-w / 2 + t, -t / 2, d * 0.3], [0, -a, 0]), m, c])];
  },
  thimble: ([w, h]) => {
    const r = w / 2, parts = [[lathe([[r, -h / 2], [r * 1.03, -h / 2 + 0.03], [r * 0.97, -h / 2 + 0.07], [r * 0.84, h * 0.32], [r * 0.7, h * 0.45], [r * 0.4, h * 0.5], [0, h * 0.5]]), M.metal]];
    for (let y = 0; y < 5; y++) for (let i = 0; i < 14; i++) {
      const a = (i + y % 2 / 2) / 14 * 6.283, q = r * (0.955 - y * 0.026);
      parts.push([placed(new THREE.CircleGeometry(0.018, 6), [Math.sin(a) * q, -h * 0.2 + y * h * 0.12, Math.cos(a) * q], [0, a, 0]), M.metal, 0x6d7176]);
    }
    return parts;
  },
  acorn: ([w, h]) => {
    const r = w / 2, parts = [[lathe([[r * 0.8, -h / 2], [r, -h * 0.46], [r * 0.99, -h * 0.25], [r * 0.86, h * 0.05], [r * 0.58, h * 0.24], [r * 0.2, h * 0.31], [0, h * 0.32]], 30), M.clay, 0xffffff], [placed(new THREE.CylinderGeometry(0.07, 0.12, h * 0.32, 7), [0.03, h * 0.42, 0], [0, 0, -0.15]), M.wood, 0x9a8a78]];
    // Scales, row over row.
    for (let y = 0; y < 6; y++) {
      const t = y / 6, n = Math.round(30 * (1 - t * 0.72)), q = r * Math.cos(t * 1.32) * 0.99, up = -h * 0.36 + h * 0.66 * Math.sin(t * 1.4);
      for (let i = 0; i < n; i++) { const a = (i + y % 2 / 2) / n * 6.283; parts.push([placed(new THREE.ConeGeometry(0.17, 0.3, 4), [Math.sin(a) * q, up, Math.cos(a) * q], [Math.PI + 0.35 + t * 0.9, a, 0, 'YXZ'], [1, 1, 0.35]), M.clay, y % 2 ? 0xd8d0c4 : 0xf4ece0]); }
    }
    return parts;
  },
  feather: ([w, h]) => {
    const shape = new THREE.Shape();
    shape.moveTo(0, -h / 2);
    shape.bezierCurveTo(-w * 0.75, -h * 0.25, -w * 0.62, h * 0.35, 0.05, h / 2);
    shape.bezierCurveTo(w * 0.7, h * 0.3, w * 0.42, -h * 0.2, 0, -h / 2);
    const vane = new THREE.ShapeGeometry(shape, 14), p = vane.attributes.position, col = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, -Math.abs(x) * 0.22); const v = 0.82 + 0.18 * Math.sin((y + Math.abs(x)) * 24); col.set([v, v, v], i * 3); }
    vane.computeVertexNormals();
    vane.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return [[metric(vane.toNonIndexed()), M.dull], [placed(new THREE.CylinderGeometry(0.012, 0.035, h, 5), [0, -0.05, 0.01]), M.shiny, 0xe9dfc6]];
  },
  button: ([w, , d]) => [[placed(lathe([[0, -d / 2], [w * 0.46, -d / 2], [w / 2, -d * 0.2], [w / 2, d * 0.3], [w * 0.44, d / 2], [w * 0.36, d * 0.2], [0, d * 0.16]], 32), [], [Math.PI / 2, 0, 0]), M.shiny],
    ...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => [placed(new THREE.CircleGeometry(w * 0.07, 12), [x * w * 0.12, y * w * 0.12, d * 0.18]), M.dull, 0x2a1512])],
  stamp: ([w, h]) => {
    const teeth = [];
    for (let i = 0; i < 11; i++) for (const y of [-1, 1]) teeth.push([placed(new THREE.CircleGeometry(w * 0.034, 8), [(i / 10 - 0.5) * w * 0.94, y * h * 0.485, 0]), M.dull, 0xf4ecd6]);
    for (let i = 0; i < 13; i++) for (const x of [-1, 1]) teeth.push([placed(new THREE.CircleGeometry(w * 0.034, 8), [x * w * 0.48, (i / 12 - 0.5) * h * 0.95, 0]), M.dull, 0xf4ecd6]);
    return [[new THREE.PlaneGeometry(w * 0.96, h * 0.97).translate(0, 0, 0.004), M.stamp ??= glowing(standard({ map: stampPicture(), side: THREE.DoubleSide, vertexColors: true }))], ...teeth];
  },
  reel: ([w, h]) => {
    const r = w / 2;
    return [[lathe([[0, -h / 2], [r, -h / 2], [r, -h * 0.4], [r * 0.6, -h * 0.32], [r * 0.6, h * 0.32], [r, h * 0.4], [r, h / 2], [r * 0.25, h / 2], [r * 0.2, h * 0.4], [0, h * 0.4]]), M.wood],
      ...Array.from({ length: 9 }, (_, i) => [placed(new THREE.TorusGeometry(r * 0.68, h * 0.037, 5, 20), [0, (i / 8 - 0.5) * h * 0.58, 0], [Math.PI / 2, 0, 0]), M.dull, i % 2 ? 0xc4384a : 0xb52f41])];
  },
  bell: ([w, h]) => {
    const r = w / 2;
    return [[placed(BALL, [0, -h * 0.05, 0], [], [r]), M.metal], [placed(new THREE.TorusGeometry(r, 0.03, 6, 28), [0, -h * 0.05, 0], [Math.PI / 2, 0, 0]), M.metal], [placed(new THREE.TorusGeometry(0.09, 0.025, 6, 14), [0, h * 0.46, 0]), M.metal],
      [box(0.05, r * 1.02, r * 1.2, [0, -h * 0.3, 0]), M.dull, 0x1b140a]];
  },
  watch: ([w, , d]) => {
    const r = w / 2;
    return [[placed(lathe([[r * 0.84, d * 0.18], [r * 0.9, d * 0.45], [r * 0.99, d * 0.34], [r, -d * 0.3], [r * 0.9, -d / 2], [0, -d / 2]], 40), [], [Math.PI / 2, 0, 0]), M.metal, 0xe2ad3c],
      [placed(new THREE.CircleGeometry(r * 0.86, 36), [0, 0, d * 0.2]), M.dial ??= glowing(standard({ map: dialPicture(), roughness: 0.25, vertexColors: true }))], [placed(ROD, [r * 1.02, 0, 0], [0, 0, Math.PI / 2], [0.07, 0.14, 0.07]), M.metal, 0xe2ad3c],
      ...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => [box(r * 0.4, r * 0.4, d * 0.7, [x * r * 0.78, y * r * 0.78, -0.03]), M.clay, 0xcfc4ad])];
  },
  umbrella: ([w, h]) => {
    const r = w / 2, parts = [[placed(ROD, [0, -0.1, 0], [], [0.05, h, 0.05]), M.wood, 0xe8cf9c], [placed(BALL, [0, h / 2, 0], [], [0.1]), M.shiny, 0xd8452f]];
    const paints = [0xd8452f, 0xf4ead0, 0x2f8f95, 0xf4ead0];
    for (let i = 0; i < 16; i++) {
      const a = i / 16 * 6.283, b = (i + 1) / 16 * 6.283, g = new THREE.BufferGeometry(), q = [];
      const at = (t, v) => [Math.sin(t) * r * v, h * 0.46 - h * 0.42 * v ** 1.25, Math.cos(t) * r * v];
      for (let k = 0; k < 5; k++) { const u = k / 5, v = (k + 1) / 5; q.push(...at(a, u), ...at(a, v), ...at(b, v), ...at(a, u), ...at(b, v), ...at(b, u)); }
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(q), 3));
      g.computeVertexNormals();
      parts.push([metric(g), M.dull, paints[i % 4]]);
      parts.push([placed(ROD, [Math.sin(a) * r * 0.5, h * 0.27, Math.cos(a) * r * 0.5], [Math.PI / 2 + 0.36, a, 0, 'YXZ'], [0.02, r * 1.05, 0.02]), M.wood, 0xd9b77c]);
    }
    return parts;
  },
  shoe: ([w, h]) => [[placed(new THREE.TorusGeometry(w * 0.36, w * 0.09, 7, 26, Math.PI * 1.55), [0, 0, 0], [0, 0, -Math.PI * 0.275], [1, h / w, 0.7]), M.metal],
    ...[0.1, 0.35, 0.65, 0.9].map(t => { const a = -Math.PI * 0.275 + t * Math.PI * 1.55; return [placed(DOT, [Math.cos(a) * w * 0.36, Math.sin(a) * h * 0.36, w * 0.06], [], [0.028]), M.metal, 0x50545a]; })],
  flag: ([w, h]) => {
    const g = new THREE.PlaneGeometry(w, h * 0.36, 8, 1), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i) + w / 2; p.setZ(i, Math.sin(x * 5) * 0.09 * x); }
    g.computeVertexNormals();
    return [[placed(ROD, [0, 0, 0], [], [0.045, h, 0.045]), M.wood, 0xe8cf9c], [placed(g, [w / 2, h * 0.3, 0]), M.dull, 0xf2c230], [placed(new THREE.CircleGeometry(h * 0.1, 16), [w * 0.5, h * 0.3, 0.12]), M.dull, 0xd8452f]];
  },
};
MAKE.half = MAKE.beam = MAKE.longbeam = MAKE.brick;
MAKE.smallacorn = MAKE.acorn;
MAKE.rounddoor = MAKE.door;
const shapes = new Map();
const shapeOf = id => shapes.get(id) ?? shapes.set(id, assemble(MAKE[id](SHAPES[id].size.map(v => v * U)))).get(id);
const kindColour = (site, k) => COLOURS[site.colour(k)] ?? OWN[site.kinds[k].role] ?? 0xffffff;

// ---- lost things ----
const LOST_PAINT = {
  button: [0x3f78b8, 0xc83b34, 0x9b6a3f, 0xefe8e0], marble: [0x3f9a5a, 0xd98a2b, 0x2f7fa8, 0xc9d3e6], key: [0xe2ad3c, 0x8d9399, 0xd9a07a, 0x6b5a45], coin: [0xc07a45, 0xe2ad3c, 0x7a4a2c, 0xd5d9de], bead: [0xe09326, 0x7fc4cf, 0xc9455e, 0xf0d248],
  die: [0xc8362f, 0xf2efe6, 0x2f8f5a, 0x2b2b30], ring: [0xe2ad3c, 0xe2ad3c, 0xd565a4, 0xd5d9de], shell: [0xa9835c, 0xe8a9a2, 0xeadfc8, 0xc58f5f], block: [0xd8452f, 0x3f78b8, 0x3f9a5a, 0xe2ad3c], clip: [0xd8362f, 0xe2ad3c, 0x3f78b8, 0xb9bec3],
};
const letterPicture = n => picture(128, 128, c => {
  c.fillStyle = '#ecd9b0'; c.fillRect(0, 0, 128, 128);
  c.strokeStyle = c.fillStyle = `#${LOST_PAINT.block[n].toString(16).padStart(6, '0')}`; c.lineWidth = 10; c.strokeRect(9, 9, 110, 110);
  c.font = 'bold 84px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('ABCD'[n], 64, 70);
});
function lostModel(shape, n) {
  const color = LOST_PAINT[shape][n], g = new THREE.Group(), metal = standard({ color, metalness: 1, roughness: 0.28 }), gloss = standard({ color, roughness: 0.16 });
  if (shape === 'button') { const { geometry } = shapeOf('button'); put(g, geometry, standard({ color, roughness: 0.3, vertexColors: true }), [], [0.9]); }
  if (shape === 'marble') { put(g, BALL, new THREE.MeshPhysicalMaterial({ color, roughness: 0.04, clearcoat: 1, transparent: true, opacity: 0.86 }), [], [0.36]); put(g, BALL, standard({ color: 0xffffff, roughness: 0.4 }), [], [0.28, 0.06, 0.13], [0.5, 0.4, 0.8]); }
  if (shape === 'key') { put(g, new THREE.TorusGeometry(0.2, 0.05, 8, 24), metal, [0, 0.36, 0]); put(g, ROD, metal, [0, -0.1, 0], [0.045, 0.6, 0.045]); for (const y of [-0.36, -0.24]) put(g, BOX, metal, [0.1, y, 0], [0.18, 0.06, 0.05]); }
  if (shape === 'coin') { put(g, ROD, metal, [], [0.4, 0.07, 0.4], [Math.PI / 2, 0, 0]); put(g, new THREE.TorusGeometry(0.37, 0.03, 6, 30), metal, [0, 0, 0.03]); put(g, new THREE.CircleGeometry(0.2, 5), metal, [0, 0, 0.045]); }
  if (shape === 'bead') { put(g, new THREE.TorusGeometry(0.2, 0.15, 12, 24), gloss); }
  if (shape === 'die') {
    put(g, worn(0.55, 0.55, 0.55, 0.07), standard({ color, roughness: 0.3 }));
    const dot = standard({ color: n === 1 ? 0x222222 : 0xffffff }), at = (x, y, z) => put(g, BALL, dot, [x, y, z], [0.05]);
    at(0, 0, 0.27); for (const s of [-1, 1]) { at(0.27, s * 0.13, s * 0.13); at(s * 0.13, 0.27, 0.13); at(s * 0.13, 0.27, -0.13); at(-0.27, s * 0.13, s * 0.13); } at(-0.27, 0, 0);
  }
  if (shape === 'ring') { put(g, new THREE.TorusGeometry(0.28, 0.045, 10, 32), metal); if (n) put(g, new THREE.OctahedronGeometry(0.13), standard({ color: [0, 0xd0243c, 0x59c8e0, 0x8f6ad8][n], roughness: 0.05, flatShading: true }), [0, 0.38, 0]); }
  if (shape === 'shell') for (let i = 0; i < 26; i++) { const t = i / 26, a = t * 13, r = 0.05 + t * 0.2; put(g, BALL, standard({ color: mixed(color, 0xfff3e0, i % 4 / 6), roughness: 0.35 }), [Math.cos(a) * r, 0.2 - t * 0.42, Math.sin(a) * r], [0.05 + t * 0.12]); }
  if (shape === 'block') put(g, worn(0.6, 0.6, 0.6, 0.04), standard({ map: Object.assign(letterPicture(n), { repeat: new THREE.Vector2(1.67, 1.67), offset: new THREE.Vector2(0.5, 0.5), wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping }), roughness: 0.6 }));
  if (shape === 'clip') for (const [w, h, y] of [[0.17, 0.36, 0], [0.12, 0.26, -0.03]]) { for (const s of [-1, 1]) { put(g, ROD, metal, [s * w, y, 0], [0.026, h, 0.026]); put(g, new THREE.TorusGeometry(w, 0.026, 6, 16, Math.PI), metal, [0, y + s * h / 2, 0], [1], [0, 0, s < 0 ? Math.PI : 0]); } }
  return g;
}

// ---- mice ----
const mouseParts = () => {
  const fur = 0xffffff, pink = 0xf2b0a4, black = 0x14100e, ball = new THREE.SphereGeometry(1, 10, 7);
  const p = (at, size, color, turn) => tint(metric(placed(ball, at, turn, size)), color);
  const tail = [], q = [];
  for (let i = 0; i < 9; i++) { const t = i / 8; q.push([Math.sin(t * 3) * 0.09, 0.13 + t * t * 0.36, -0.2 - t * 0.42]); }
  for (let i = 0; i < 8; i++) { const [a, b] = [q[i], q[i + 1]], d = b.map((v, n) => v - a[n]); tail.push(tint(metric(placed(new THREE.CylinderGeometry(0.022 - i * 0.0018, 0.024 - i * 0.0018, Math.hypot(...d) * 1.15, 5), a.map((v, n) => (v + b[n]) / 2), [Math.atan2(d[2], d[1]), 0, -d[0] * 2])), pink)); }
  const body = mergeGeometries([
    p([0, 0.34, 0], [0.19, 0.25, 0.17], fur), p([0, 0.68, 0.03], [0.17, 0.155, 0.17], fur), p([0, 0.64, 0.18], [0.085, 0.075, 0.12], fur), p([0, 0.655, 0.3], [0.026, 0.022, 0.022], pink),
    ...[-1, 1].flatMap(s => [p([s * 0.155, 0.86, -0.02], [0.12, 0.125, 0.03], fur, [0, s * 0.25, 0]), p([s * 0.152, 0.86, 0.004], [0.088, 0.092, 0.024], pink, [0, s * 0.25, 0]), p([s * 0.085, 0.715, 0.163], [0.028, 0.034, 0.022], black), p([s * 0.079, 0.728, 0.183], [0.009, 0.009, 0.007], 0xffffff)]),
    ...tail,
  ]);
  const coat = mergeGeometries([p([0, 0.33, 0.004], [0.205, 0.2, 0.19], 0xffffff), p([0, 0.5, 0.005], [0.15, 0.06, 0.14], 0xe0e0e0), ...[0.28, 0.36, 0.43].map(y => p([0, y, 0.19 - Math.abs(y - 0.33) * 0.25], [0.016, 0.016, 0.01], 0x3a2a1c))]);
  // Both hang from the joint at their top.
  const arm = mergeGeometries([p([0, -0.09, 0], [0.046, 0.12, 0.046], 0xffffff), p([0, -0.2, 0.01], [0.042, 0.042, 0.042], pink)]);
  const leg = mergeGeometries([p([0, -0.06, 0], [0.065, 0.09, 0.065], 0xffffff), p([0, -0.14, 0.05], [0.055, 0.03, 0.1], pink)]);
  return { body, coat, arm, leg };
};
const FURS = [0xb58e6a, 0x8f8a86, 0xe6ddd0, 0x9a7a60, 0xc9a477, 0xa09488], COATS = [0xc8452f, 0x3f78b8, 0x4f8f4a, 0xe0a92e, 0x8a4f86, 0x2f8f95, 0xd8748a];

function snailModel() {
  const g = new THREE.Group(), skin = standard({ color: 0xb79a72, roughness: 0.42 }), shell = standard({ color: 0xa9683a, roughness: 0.3 }), pale = standard({ color: 0xe0b987, roughness: 0.35 });
  put(g, BALL, skin, [0, 0.13, 0.05], [0.2, 0.14, 0.72]);
  g.head = new THREE.Group();
  g.head.position.set(0, 0.16, 0.62);
  put(g.head, BALL, skin, [0, 0.13, 0.04], [0.14, 0.2, 0.15]);
  for (const s of [-1, 1]) { put(g.head, ROD, skin, [s * 0.08, 0.38, 0.08], [0.02, 0.24, 0.02], [0.25, 0, -s * 0.25]); put(g.head, BALL, standard({ color: 0x1b1512, roughness: 0.1 }), [s * 0.115, 0.5, 0.115], [0.036]); }
  g.add(g.head);
  for (let i = 0; i < 40; i++) { const t = i / 40, a = t * 14.5, r = 0.36 * (1 - t) ** 0.8; put(g, BALL, i % 5 === 4 ? pale : shell, [0, 0.5 + Math.sin(a) * r * 0.75, -0.06 + Math.cos(a) * r * 0.75], [0.14 + 0.1 * t, 0.22 * (1 - t) + 0.06, 0.22 * (1 - t) + 0.06]); }
  // The basket sits on top.
  const cane = standard({ color: 0xc99a5b, map: WOOD, roughness: 0.8 });
  for (let i = 0; i < 4; i++) put(g, new THREE.TorusGeometry(0.42 + i * 0.02, 0.035, 5, 22), cane, [0, 0.98 + i * 0.065, -0.06], [1], [Math.PI / 2, 0, 0]);
  put(g, ROD, cane, [0, 0.96, -0.06], [0.42, 0.03, 0.42]);
  return g;
}

// ---- the garden ----
const skyPicture = year => {
  const w = 1024, h = 512, t = picture(w, h, c => {
    const image = c.createImageData(w, h), d = image.data, [top, low] = year.sky.map(v => new THREE.Color(v).convertLinearToSRGB()), leaf = new THREE.Color(year.grass).convertLinearToSRGB();
    const at = (u, v) => BROAD[(Math.floor(((v % 1) + 1) % 1 * GRAIN)) * GRAIN + Math.floor(((u % 1) + 1) % 1 * GRAIN)];
    for (let j = 0; j < h; j++) {
      const up = Math.sin((0.5 - (j + 0.5) / h) * Math.PI), flat = Math.sqrt(1 - up * up);
      for (let i = 0; i < w; i++) {
        const a = (i / w - 0.5) * Math.PI * 2, x = Math.cos(a) * flat, z = Math.sin(a) * flat, o = (j * w + i) * 4;
        if (up < 0) { d.set([110, 106, 78, 255], o); continue; }
        const k = up ** 0.6, u = x / (up + 0.18), v = z / (up + 0.18), cloud = smooth(0.5, 0.78, at(u * 0.11 + 0.3, v * 0.11) * 0.75 + at(u * 0.37, v * 0.37) * 0.25) * smooth(0.05, 0.25, up);
        // Trees far beyond the fence, out of focus.
        const crown = 0.3 + 0.16 * at(i / w * 2, 0.3) + 0.07 * at(i / w * 7, 0.7), tree = smooth(crown + 0.03, crown - 0.05, up), shade = 0.72 + at(i / w * 9, j / h * 5) * 0.6;
        for (let n = 0; n < 3; n++) {
          const s = [top.r, top.g, top.b][n] * k + [low.r, low.g, low.b][n] * (1 - k), sky = (s + (0.97 - s) * cloud) * 255;
          d[o + n] = sky + (([leaf.r, leaf.g, leaf.b][n] * 0.72 + 0.1) * shade * 255 - sky) * tree;
        }
        d[o + 3] = 255;
      }
    }
    c.putImageData(image, 0, 0);
  });
  t.mapping = THREE.EquirectangularReflectionMapping;
  return t;
};
const ballPicture = () => {
  // The middles of 12 black and 20 white panels.
  const f = (1 + Math.sqrt(5)) / 2, five = [], six = [];
  for (const a of [-1, 1]) for (const b of [-f, f]) five.push([0, a, b], [a, b, 0], [b, 0, a]);
  for (const a of [-1, 1]) for (const b of [-1, 1]) { for (const c of [-1, 1]) six.push([a, b, c]); six.push([0, a / f, b * f], [a / f, b * f, 0], [a * f, 0, b / f]); }
  const unit = ([x, y, z]) => { const l = Math.hypot(x, y, z); return [x / l, y / l, z / l]; }, panels = [...five.map(v => [...unit(v), 0.03]), ...six.map(v => [...unit(v), 0])];
  return picture(1024, 512, (c, w, h) => {
    const image = c.createImageData(w, h);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const p = j / h * Math.PI, a = i / w * Math.PI * 2, x = Math.sin(p) * Math.cos(a), y = Math.cos(p), z = Math.sin(p) * Math.sin(a);
      let one = -9, two = -9, black = false;
      panels.forEach(([px, py, pz, less], n) => { const v = x * px + y * py + z * pz - less; if (v > one) { two = one; one = v; black = n < 12; } else if (v > two) two = v; });
      const g = (j >> 1) * GRAIN + (i >> 2) % GRAIN, seam = smooth(0.014, 0.004, one - two), mud = smooth(0.52, 0.72, BROAD[g]) * 0.75 + smooth(0.55, 0.95, j / h) * 0.35;
      const v = (black ? 0.13 : 0.88) * (1 - seam * 0.75) * (0.94 + FINE[g] * 0.08), m = Math.min(0.85, mud);
      image.data.set([(v + (0.43 - v) * m) * 255, (v + (0.33 - v) * m) * 255, (v + (0.22 - v) * m) * 255, 255], (j * w + i) * 4);
    }
    c.putImageData(image, 0, 0);
  });
};
function landmarks() {
  const g = new THREE.Group(), at = id => LANDMARKS.find(l => l.id === id);
  const ball = at('ball');
  put(g, new THREE.SphereGeometry(ball.r, 48, 32), standard({ map: ballPicture(), roughness: 0.55, bumpMap: GRIT, bumpScale: 1.5 }), [ball.x, ball.r - 0.3, ball.z], [1], [0.5, 1.9, 0.4]);
  const boot = new THREE.Group(), red = standard({ color: 0xb3342c, roughness: 0.32, side: THREE.DoubleSide }), sole = standard({ color: 0x2a2523, roughness: 0.9 });
  put(boot, lathe([[2.35, 1.2], [2.3, 3], [2.55, 6.5], [2.9, 10], [2.98, 10.1], [3.05, 9.6], [2.8, 9.5]], 36), red);
  put(boot, new THREE.SphereGeometry(1, 32, 20), red, [0, 1.5, 2.6], [2.35, 1.75, 4.1]);
  put(boot, new THREE.SphereGeometry(1, 24, 14), red, [0, 1.4, 0], [2.4, 1.8, 2.4]);
  put(boot, new THREE.CylinderGeometry(1, 1.03, 0.5, 36), sole, [0, 0.25, 2.5], [2.45, 1, 4.25]);
  put(boot, new THREE.CylinderGeometry(1, 1.03, 0.95, 30), sole, [0, 0.45, -0.4], [2.45, 1, 2.2]);
  // Everybody lived in here while the town was down: a door, and a light upstairs.
  put(boot, ROD, standard({ color: 0x3f7a6b, map: WOOD }), [-2.32, 1.55, 0.2], [0.62, 0.12, 0.62], [0, 0, Math.PI / 2]);
  put(boot, BOX, standard({ color: 0x3f7a6b, map: WOOD }), [-2.32, 1, 0.2], [0.12, 1.1, 1.24]);
  for (const [y, z] of [[4.4, 0.7], [6.6, -0.5]]) { put(boot, ROD, standard({ color: 0xf1eee4 }), [-2.42 - (y - 4) * 0.06, y, z], [0.5, 0.12, 0.5], [0, 0, Math.PI / 2]); put(boot, ROD, standard({ color: 0xffc46a, emissive: 0xffa53a, emissiveIntensity: 0.9 }), [-2.47 - (y - 4) * 0.06, y, z], [0.38, 0.12, 0.38], [0, 0, Math.PI / 2]); }
  boot.position.set(at('boot').x, 0, at('boot').z);
  boot.rotation.y = 0.45;
  g.add(boot);
  const pot = at('pot'), clay = standard({ color: 0xc46f46, map: Object.assign(CLAY.clone(), { repeat: new THREE.Vector2(0.11, 0.11) }), bumpMap: GRIT, roughness: 0.92, side: THREE.DoubleSide });
  put(g, metric(lathe([[0, 0], [3.1, 0], [4.1, 6.2], [4.6, 6.2], [4.75, 8.4], [4.3, 8.5], [4.1, 7.7], [0, 7.7]], 40).toNonIndexed()), clay, [pot.x, 0, pot.z]);
  const stalk = standard({ color: 0x5f8a3c, roughness: 0.7, side: THREE.DoubleSide }), leaf = new THREE.SphereGeometry(1, 14, 8);
  for (let i = 0; i < 16; i++) { const a = i * 2.4, r = 0.6 + i % 5 * 0.55; put(g, ROD, stalk, [pot.x + Math.sin(a) * r, 10.5, pot.z + Math.cos(a) * r], [0.12, 6.5, 0.12], [Math.cos(a) * 0.3, 0, -Math.sin(a) * 0.3]); for (let k = 0; k < 3; k++) put(g, leaf, stalk, [pot.x + Math.sin(a + k) * (r + 1.6), 9.4 + k * 1.7 + i % 3 * 0.6, pot.z + Math.cos(a + k) * (r + 1.6)], [0.8, 0.1, 1.6], [0.35, a + k, 0]); }
  const can = at('can'), zinc = standard({ color: 0x9fb0b4, metalness: 0.75, roughness: 0.42, bumpMap: GRIT, bumpScale: 1, side: THREE.DoubleSide }), tin = new THREE.Group();
  put(tin, lathe([[0, 0], [3.4, 0], [3.5, 0.2], [3.35, 0.4], [3.3, 6.4], [3.45, 6.6], [3.2, 6.8], [1.8, 7.3], [1.8, 7.8]], 40), zinc);
  put(tin, ROD, zinc, [0, 5.2, 5.2], [0.5, 7.2, 0.5], [0.85, 0, 0]);
  put(tin, new THREE.CylinderGeometry(1.5, 0.5, 1.4, 24), zinc, [0, 7.9, 8.4], [1], [0.85, 0, 0]);
  put(tin, new THREE.TorusGeometry(2.7, 0.24, 10, 30, Math.PI), zinc, [0, 4, -2.9], [1], [0, Math.PI / 2, -Math.PI / 2]);
  put(tin, new THREE.TorusGeometry(2.5, 0.22, 10, 30, Math.PI), zinc, [0, 6.8, 0], [1], [0, Math.PI / 2, 0]);
  tin.position.set(can.x, 0, can.z);
  tin.rotation.y = 2.6;
  g.add(tin);
  return g;
}
// Matchsticks that hold up a building until its walls do.
function frame(site) {
  const { plan } = site, sticks = [], heads = [];
  const stick = (x, y, z, x2, y2, z2, head = false) => {
    const d = [x2 - x, y2 - y, z2 - z].map(v => v * U), l = Math.hypot(...d), o = new THREE.Object3D();
    o.position.set((x + x2) / 2 * U, (y + y2) / 2 * U, (z + z2) / 2 * U);
    o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...d).normalize());
    o.updateMatrix();
    sticks.push(upright(worn(0.15, l, 0.15, 0.012)).applyMatrix4(o.matrix));
    if (head) heads.push(placed(BALL, [x2 * U, y2 * U, z2 * U], [], [0.13, 0.2, 0.13]));
  };
  const { W = 0, D = 0, H = 0, R = 0 } = plan, x = W / 2 - 1.5, z = D / 2 - 1.5;
  if (plan.frame === 'well') for (const s of [-1, 1]) { stick(s * 3.4, 0, 0, s * 3.4, 10.6, 0, true); if (s > 0) { stick(-4, 10.4, 0, 4, 10.4, 0); stick(0, 10.4, 0, 0, 7.4, 0); for (const q of [-1, 1]) for (const e of [-1, 1]) stick(q * 3.4, 10.4, 0, q * 3.4, 8.3, e * 3.4); } }
  if (plan.frame === 'gable') {
    for (const a of [-1, 1]) for (const b of [-1, 1]) stick(a * x, 0, b * z, a * x, H, b * z, true);
    for (const b of [-1, 1]) stick(-x, H - 0.4, b * z, x, H - 0.4, b * z);
    const top = H + D / 2 + 0.1;
    stick(-x, top - 0.6, 0, x, top - 0.6, 0);
    for (const t of [-1, -1 / 3, 1 / 3, 1]) for (const b of [-1, 1]) stick(t * x, H - 0.6, b * z, t * x, top - 0.9, 0);
  }
  if (plan.frame === 'flat') {
    for (const a of [-1, 1]) for (const b of [-1, 1]) stick(a * x, 0, b * z, a * x, H, b * z, true);
    for (let y = 7; y <= H; y += 7) for (const b of [-1, 1]) { stick(-x, y - 0.6, b * z, x, y - 0.6, b * z); stick(b * x, y - 0.6, -z, b * x, y - 0.6, z); }
  }
  if (plan.frame === 'round') { const r = R * 0.7; for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.785; stick(Math.sin(a) * r, 0, Math.cos(a) * r, Math.sin(a) * r, H, Math.cos(a) * r, true); stick(Math.sin(a) * r, H - 1, Math.cos(a) * r, Math.sin(a + 1.571) * r, H - 1, Math.cos(a + 1.571) * r); } }
  const g = new THREE.Group();
  if (sticks.length) put(g, mergeGeometries(sticks), M.frame ??= standard({ map: WOOD, color: 0xe6c48f, bumpMap: WOOD_BUMP, vertexColors: true }));
  if (heads.length) put(g, mergeGeometries(heads), M.heads ??= standard({ color: 0xb5382c, roughness: 0.95, bumpMap: GRIT, bumpScale: 3 }));
  // The floor.
  const floor = plan.frame === 'round' || plan.frame === 'none' || plan.frame === 'well' ? new THREE.CylinderGeometry(1, 1.02, 0.05, 28) : BOX, wide = plan.frame === 'well' ? 1.55 : (R + 1.6) * U;
  put(g, floor, M.floor ??= standard({ map: CLAY, color: 0xa79c88, bumpMap: CLAY_BUMP }), [0, 0.02, 0], floor === BOX ? [(W + 0.8) * U, 0.05, (D + 0.8) * U] : [wide, 1, wide]).castShadow = false;
  g.position.set(site.x, 0, site.z);
  g.rotation.y = site.yaw;
  return g;
}
