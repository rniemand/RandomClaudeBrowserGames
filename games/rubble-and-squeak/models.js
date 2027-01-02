// Which models of the shared library Rubble and Squeak uses. They live in shared/assets/: change or add them there.
const { mixed, GRAIN, FINE, BROAD, picture, pixels, pit, CLAY, CLAY_BUMP, WOOD, WOOD_BUMP, GRIT, PULSE, matter, M, tint, metric,
  placed, worn, DOT } = Assets.kit('rubble-and-squeak');
const shapeOf = id => Assets.make('piece-' + id, SHAPES[id].size.map(v => v * U));
const lostModel = Assets.maker('mouse-lost');
const mouseParts = Assets.maker('mouse-parts');
const snailModel = Assets.maker('shiny-snail');
const beachBall = Assets.maker('giant-ball');
const gardenBoot = Assets.maker('giant-boot');
const flowerPot = Assets.maker('giant-pot');
const wateringCan = Assets.maker('giant-watering-can');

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

// Wood grain that runs upwards.
const upright = g => { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i), uv.getX(i)); return g; };

const kindColour = (site, k) => COLOURS[site.colour(k)] ?? OWN[site.kinds[k].role] ?? 0xffffff;

const FURS = [0xb58e6a, 0x8f8a86, 0xe6ddd0, 0x9a7a60, 0xc9a477, 0xa09488], COATS = [0xc8452f, 0x3f78b8, 0x4f8f4a, 0xe0a92e, 0x8a4f86, 0x2f8f95, 0xd8748a];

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
// The big things that stand in the garden, where the rules say that they are.
function landmarks() {
  const g = new THREE.Group();
  for (const [id, make, turn = 0] of [['ball', beachBall], ['boot', gardenBoot, 0.45], ['pot', flowerPot], ['can', wateringCan, 2.6]]) {
    const at = LANDMARKS.find(l => l.id === id), m = id === 'ball' ? make(at.r) : make();
    m.position.set(at.x, 0, at.z);
    m.rotation.y = turn;
    g.add(m);
  }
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
  if (sticks.length) put(g, mergeGeometries(sticks), M.frame ??= matter({ map: WOOD, color: 0xe6c48f, bumpMap: WOOD_BUMP, vertexColors: true }));
  if (heads.length) put(g, mergeGeometries(heads), M.heads ??= matter({ color: 0xb5382c, roughness: 0.95, bumpMap: GRIT, bumpScale: 3 }));
  // The floor.
  const floor = plan.frame === 'round' || plan.frame === 'none' || plan.frame === 'well' ? new THREE.CylinderGeometry(1, 1.02, 0.05, 28) : BOX, wide = plan.frame === 'well' ? 1.55 : (R + 1.6) * U;
  put(g, floor, M.floor ??= matter({ map: CLAY, color: 0xa79c88, bumpMap: CLAY_BUMP }), [0, 0.02, 0], floor === BOX ? [(W + 0.8) * U, 0.05, (D + 0.8) * U] : [wide, 1, wide]).castShadow = false;
  g.position.set(site.x, 0, site.z);
  g.rotation.y = site.yaw;
  return g;
}
