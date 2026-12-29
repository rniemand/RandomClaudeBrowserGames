// Hexwright: witches, creatures, cottages and the meadow, all from simple shapes. Uses shared/scene.js.
// A hex has a radius of 1. Everything that turns faces +x at rest.

const HAT = { sorrel: 0x14a39a, bryony: 0xe0402f, damson: 0x8e4fd6, nettle: 0x5cab2f, tansy: 0xf6b91f, yarrow: 0x5fb4f0 };
const SKIN = { sorrel: 0xe9b58f, bryony: 0x8a5637, damson: 0xc98a5e, nettle: 0xf2c9a8, tansy: 0x6f4329, yarrow: 0xe5b896 };
const INK = 0x241b3a, BONE = 0xf3e8cf, EMBER = 0xffa531;
const MEADOW = [0xd9b75a, 0xcfab4e, 0xc3b155, 0xd8a24c, 0xb9ab50];

const HEX = new THREE.CylinderGeometry(1, 0.93, 1, 6);
HEX.rotateY(Math.PI / 6);
const FLAT = new THREE.CircleGeometry(0.9, 6);
FLAT.rotateX(-Math.PI / 2);
const RIM = new THREE.RingGeometry(0.74, 0.93, 6);
RIM.rotateX(-Math.PI / 2);
const ROOF = new THREE.ConeGeometry(1, 1, 4);
ROOF.rotateY(Math.PI / 4);
const COLORED = new THREE.MeshLambertMaterial({ vertexColors: true });

const place = at => { const [q, r] = HEXES[at]; return { x: q * 1.5, z: Math.sqrt(3) * (r + q / 2) }; };
const merged = parts => {
  const m = new THREE.Mesh(mergeGeometries(parts), COLORED);
  m.castShadow = m.receiveShadow = true;
  return m;
};

// The meadow and the dark wood round it. Never changes.
function landModel() {
  const g = new THREE.Group(), chance = dice(11), land = [], wood = [];
  for (let i = 0; i < HEXES.length; i++) {
    const { x, z } = place(i), color = chance.pick(MEADOW);
    land.push(part(HEX, color, [x, -0.2, z], [0.965, 0.4, 0.965]), part(HEX, 0x7a4a34, [x, -0.75, z], [0.95, 0.75, 0.95]));
    for (let k = 0; k < 3; k++) {
      const a = chance.fraction() * 7, d = 0.35 + chance.fraction() * 0.4;
      land.push(part(SPIKE, chance.pick([0x9a9440, 0xe6c874, 0xb86b34]), [x + Math.cos(a) * d, 0.07, z + Math.sin(a) * d], [0.045, 0.17, 0.045], [0.2, 0, 0.25]));
    }
  }
  for (let i = 0; i < 170; i++) {
    const a = chance.fraction() * Math.PI * 2, d = 7.4 + chance.fraction() * 11, x = Math.cos(a) * d, z = Math.sin(a) * d;
    // Low bushes in front, so that nothing hides the board.
    const tall = z > 2 ? 0.8 + chance.fraction() * 0.6 : 2.4 + chance.fraction() * 2.6, color = chance.pick([0x3a2a55, 0x32244b, 0x443063]);
    if (tall < 2) wood.push(part(BALL, color, [x, -1, z], [tall * 0.9, tall * 0.7, tall * 0.9]));
    else for (let k = 0; k < 3; k++) wood.push(part(SPIKE, color, [x, -1 + tall * (0.3 + k * 0.24), z], [tall * (0.32 - k * 0.075), tall * 0.5, tall * (0.32 - k * 0.075)]));
  }
  g.add(merged(land), merged(wood));
  return g;
}

function wellModel() {
  const g = new THREE.Group(), stone = paint(0x9d95ab), dark = paint(0x0d0a1a), wood = paint(0x6b3f2a);
  put(g, ROD, dark, [0, 0.02, 0], [0.56, 0.05, 0.56]);
  for (let i = 0; i < 9; i++) {
    const a = i / 9 * Math.PI * 2;
    put(g, BOX, i % 2 ? stone : paint(0x857d96), [Math.cos(a) * 0.62, 0.13, Math.sin(a) * 0.62], [0.2, 0.26, 0.4], [0, -a, 0]);
  }
  for (const s of [-0.66, 0.66]) put(g, BOX, wood, [s, 0.5, 0], [0.09, 1, 0.09]);
  put(g, ROD, wood, [0, 0.92, 0], [0.06, 1.3, 0.06], [0, 0, Math.PI / 2]);
  return g;
}
function hedgeModel() {
  const g = new THREE.Group(), leaf = [paint(0x2f6b45, { flat: true }), paint(0x3d7f4c, { flat: true })], berry = paint(0xe8402f);
  for (let i = 0; i < 7; i++) {
    const a = i / 6 * Math.PI * 2, d = i === 6 ? 0 : 0.48;
    put(g, BALL, leaf[i % 2], [Math.cos(a) * d, 0.3 + (i === 6) * 0.2, Math.sin(a) * d], [0.42, 0.42, 0.42]);
    put(g, BALL, berry, [Math.cos(a + 0.5) * 0.66, 0.5, Math.sin(a + 0.5) * 0.66], [0.07]);
    put(g, SPIKE, paint(BONE), [Math.cos(a + 0.2) * 0.8, 0.4, Math.sin(a + 0.2) * 0.8], [0.04, 0.26, 0.04], [Math.sin(a) * 1.2, 0, -Math.cos(a) * 1.2]);
  }
  return g;
}
function moundModel() {
  const g = new THREE.Group();
  put(g, BALL, paint(0x5b3a2f), [0, 0, 0], [0.62, 0.2, 0.62]);
  put(g, BALL, paint(0x1a1026), [0, 0.13, 0], [0.36, 0.1, 0.36]);
  g.eyes = [-0.11, 0.11].map(x => put(g, BALL, paint(0xfff1b8, { glow: 1 }), [x, 0.23, 0.12], [0.055]));
  return g;
}
function houseModel(n) {
  const g = new THREE.Group(), roof = paint([0xb4532d, 0x8c4a6b, 0xc0702c][n % 3]);
  put(g, BOX, paint(0xf6ead2), [0, 0.34, 0], [0.92, 0.68, 0.8]);
  for (const s of [-0.44, 0.44]) put(g, BOX, paint(0x6b3f2a), [s, 0.34, 0.41], [0.07, 0.68, 0.05]);
  put(g, ROOF, roof, [0, 0.98, 0], [0.86, 0.72, 0.8]);
  put(g, BOX, paint(0x8d8398), [0.3, 1.05, -0.12], [0.16, 0.5, 0.16]);
  put(g, BOX, paint(0x5a3324), [-0.2, 0.22, 0.41], [0.2, 0.42, 0.04]);
  put(g, BOX, paint(EMBER, { glow: 1 }), [0.18, 0.36, 0.41], [0.24, 0.24, 0.04]);
  put(g, BOX, paint(EMBER, { glow: 1 }), [0.47, 0.36, 0], [0.03, 0.22, 0.24]);
  g.rotation.y = [0.25, -0.2, 0.1][n % 3];
  return g;
}
function ruinModel() {
  const g = new THREE.Group(), char = paint(0x4a3a4a);
  put(g, BOX, char, [-0.3, 0.16, 0.2], [0.12, 0.32, 0.5]);
  put(g, BOX, char, [0.1, 0.1, -0.3], [0.7, 0.2, 0.12]);
  put(g, BOX, paint(0x8d8398), [0.3, 0.3, -0.12], [0.16, 0.6, 0.16]);
  put(g, BOX, paint(0x6b3f2a), [0.1, 0.08, 0.2], [0.7, 0.09, 0.09], [0, 0.7, 0.1]);
  return g;
}

function witchModel(id) {
  const g = new THREE.Group(), cloth = paint(HAT[id]), skin = paint(SKIN[id]), wood = paint(0x8a5a34);
  // She sits on her broom and never touches the ground.
  put(g, ROD, wood, [0.05, 0.36, 0], [0.045, 1.35, 0.045], [0, 0, Math.PI / 2]);
  put(g, SPIKE, paint(0xe2b75c), [-0.72, 0.36, 0], [0.17, 0.42, 0.17], [0, 0, -Math.PI / 2]);
  put(g, SPIKE, cloth, [-0.05, 0.62, 0], [0.32, 0.75, 0.32]);
  put(g, BALL, skin, [0, 1.02, 0], [0.2]);
  for (const s of [-1, 1]) {
    put(g, BALL, paint(INK), [0.17, 1.03, s * 0.08], [0.03]);
    put(g, ROD, cloth, [0.17, 0.62, s * 0.17], [0.055, 0.4, 0.055], [0, 0, 1]);
    put(g, BALL, skin, [0.35, 0.44, s * 0.14], [0.07]);
  }
  put(g, BALL, paint(0x3a2430), [-0.09, 0.96, 0], [0.19, 0.22, 0.22]);
  put(g, ROD, cloth, [0, 1.17, 0], [0.42, 0.045, 0.42]);
  put(g, ROD, paint(INK), [0, 1.23, 0], [0.225, 0.08, 0.225]);
  put(g, SPIKE, cloth, [-0.02, 1.46, 0], [0.225, 0.5, 0.225], [0, 0, 0.08]);
  put(g, SPIKE, cloth, [-0.13, 1.72, 0], [0.09, 0.3, 0.09], [0, 0, 0.85]);
  return g;
}

const eyes = (g, x, y, gap, size = 0.07, color = 0xfff1b8) => { for (const s of [-1, 1]) put(g, BALL, paint(color, { glow: 1 }), [x, y, s * gap], [size]); };
const limb = (g, color, [x, y, z], [X, Y, Z], thick) => {
  const m = put(g, ROD, paint(color), [(x + X) / 2, (y + Y) / 2, (z + Z) / 2], [thick, Math.hypot(X - x, Y - y, Z - z), thick]);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(X - x, Y - y, Z - z).normalize());
  return m;
};
const CREATURES = {
  bogle(g) {
    put(g, BALL, paint(INK), [0, 0.45, 0], [0.36, 0.42, 0.36]);
    for (const s of [-1, 1]) {
      limb(g, INK, [0, 0.55, s * 0.3], [0.32, 0.16, s * 0.5], 0.07);
      for (const k of [-0.08, 0, 0.08]) put(g, SPIKE, paint(BONE), [0.44, 0.12, s * 0.5 + k], [0.03, 0.2, 0.03], [0, 0, -1.6]);
      put(g, SPIKE, paint(BONE), [0, 0.92, s * 0.2], [0.07, 0.32, 0.07], [s * 0.4, 0, 0]);
    }
    eyes(g, 0.31, 0.58, 0.13);
  },
  newt(g) {
    put(g, BALL, paint(INK), [0, 0.24, 0], [0.42, 0.2, 0.26]);
    put(g, BALL, paint(INK), [0.42, 0.34, 0], [0.24, 0.2, 0.24]);
    put(g, BALL, paint(0xb8e04a, { glow: 0.5 }), [0.5, 0.25, 0], [0.17, 0.12, 0.2]);
    put(g, SPIKE, paint(INK), [-0.62, 0.2, 0], [0.14, 0.7, 0.14], [0, 0, Math.PI / 2]);
    for (let i = 0; i < 4; i++) put(g, SPIKE, paint(0xb8e04a, { glow: 0.5 }), [0.2 - i * 0.18, 0.46, 0], [0.06, 0.18, 0.04]);
    for (const s of [-1, 1]) for (const x of [-0.22, 0.24]) limb(g, INK, [x, 0.2, s * 0.15], [x + 0.08, 0.03, s * 0.42], 0.055);
    eyes(g, 0.5, 0.52, 0.16, 0.08);
  },
  bat(g) {
    const body = new THREE.Group();
    body.position.y = 0.55;
    g.add(body);
    put(body, BALL, paint(INK), [0, 0.1, 0], [0.24, 0.26, 0.24]);
    g.wings = [-1, 1].map(s => {
      const w = new THREE.Group();
      w.position.set(0, 0.15, s * 0.16);
      put(w, SPIKE, paint(0x6a3f86), [-0.03, 0, s * 0.36], [0.3, 0.75, 0.05], [s * Math.PI / 2, 0, 0]);
      body.add(w);
      return w;
    });
    for (const s of [-1, 1]) put(body, SPIKE, paint(INK), [0, 0.42, s * 0.12], [0.09, 0.26, 0.07]);
    eyes(body, 0.2, 0.14, 0.1, 0.065, 0xff7a5c);
  },
  tusker(g) {
    put(g, BALL, paint(INK), [-0.08, 0.45, 0], [0.52, 0.38, 0.36]);
    put(g, BALL, paint(INK), [0.4, 0.4, 0], [0.26, 0.26, 0.24]);
    put(g, ROD, paint(0xd8745a), [0.65, 0.35, 0], [0.12, 0.08, 0.12], [0, 0, Math.PI / 2]);
    for (let i = 0; i < 5; i++) put(g, SPIKE, paint(0xd8745a), [0.25 - i * 0.16, 0.84 - i * i * 0.012, 0], [0.07, 0.26, 0.05]);
    for (const s of [-1, 1]) {
      put(g, SPIKE, paint(BONE), [0.62, 0.42, s * 0.2], [0.065, 0.42, 0.065], [0, 0, -0.5]);
      for (const x of [-0.35, 0.2]) put(g, ROD, paint(INK), [x, 0.12, s * 0.2], [0.08, 0.26, 0.08]);
    }
    eyes(g, 0.56, 0.54, 0.13, 0.055);
  },
  puff(g) {
    put(g, ROD, paint(BONE), [0, 0.22, 0], [0.2, 0.44, 0.2]);
    put(g, BALL, paint(0x6b2d5e), [0, 0.56, 0], [0.5, 0.36, 0.5]);
    for (let i = 0; i < 6; i++) { const a = i * 1.05; put(g, BALL, paint(0xf7a8d8, { glow: 0.4 }), [Math.cos(a) * 0.36, 0.74, Math.sin(a) * 0.36], [0.09]); }
    put(g, BALL, paint(0xf7a8d8, { glow: 0.4 }), [0, 0.9, 0], [0.12]);
    eyes(g, 0.19, 0.24, 0.08, 0.05, INK);
  },
  stump(g) {
    put(g, ROD, paint(INK), [0, 0.45, 0], [0.4, 0.9, 0.4]);
    put(g, ROD, paint(0xc79a62), [0, 0.91, 0], [0.34, 0.04, 0.34]);
    put(g, ROD, paint(0x8a5a34), [0, 0.93, 0], [0.18, 0.03, 0.18]);
    for (let i = 0; i < 6; i++) { const a = i * 1.05 + 0.5; limb(g, INK, [Math.cos(a) * 0.3, 0.2, Math.sin(a) * 0.3], [Math.cos(a) * 0.62, 0, Math.sin(a) * 0.62], 0.08); }
    for (const s of [-1, 1]) {
      limb(g, INK, [0, 0.6, s * 0.35], [0.4, 0.8, s * 0.62], 0.08);
      put(g, BALL, paint(0x7fae3c), [0.44, 0.86, s * 0.64], [0.15]);
    }
    eyes(g, 0.37, 0.6, 0.15, 0.075);
  },
  moth(g) {
    const body = new THREE.Group();
    body.position.y = 0.6;
    g.add(body);
    put(body, BALL, paint(INK), [0, 0, 0], [0.3, 0.12, 0.12]);
    g.wings = [-1, 1].map(s => {
      const w = new THREE.Group();
      put(w, BALL, paint(0xffe08a, { glow: 0.7 }), [0.08, 0, s * 0.36], [0.24, 0.03, 0.34]);
      put(w, BALL, paint(0xffb85c, { glow: 0.7 }), [-0.2, 0, s * 0.26], [0.18, 0.03, 0.22]);
      body.add(w);
      return w;
    });
    put(body, BALL, paint(0xfff6d0, { glow: 1 }), [-0.3, 0, 0], [0.12]);
    eyes(body, 0.27, 0.05, 0.07, 0.04);
  },
  stag(g) {
    put(g, BALL, paint(INK), [-0.05, 0.85, 0], [0.55, 0.3, 0.28]);
    limb(g, INK, [0.35, 0.9, 0], [0.55, 1.35, 0], 0.14);
    put(g, BALL, paint(INK), [0.68, 1.42, 0], [0.25, 0.15, 0.14]);
    for (const s of [-1, 1]) {
      for (const x of [-0.4, 0.3]) limb(g, INK, [x, 0.75, s * 0.16], [x + 0.05, 0, s * 0.18], 0.06);
      limb(g, BONE, [0.55, 1.5, s * 0.08], [0.4, 1.95, s * 0.42], 0.045);
      limb(g, BONE, [0.4, 1.95, s * 0.42], [0.6, 2.3, s * 0.55], 0.04);
      limb(g, BONE, [0.45, 1.85, s * 0.35], [0.8, 2.0, s * 0.45], 0.035);
      limb(g, BONE, [0.4, 1.95, s * 0.42], [0.15, 2.25, s * 0.62], 0.035);
    }
    eyes(g, 0.8, 1.48, 0.1, 0.05, 0x8ff0ff);
  },
  oak(g) {
    put(g, ROD, paint(INK), [0, 0.75, 0], [0.45, 1.5, 0.45]);
    for (let i = 0; i < 7; i++) { const a = i * 0.9; limb(g, INK, [Math.cos(a) * 0.3, 0.25, Math.sin(a) * 0.3], [Math.cos(a) * 0.8, 0, Math.sin(a) * 0.8], 0.1); }
    for (let i = 0; i < 6; i++) { const a = i * 1.05; put(g, BALL, paint(i % 2 ? 0xa8452c : 0xc9622c, { flat: true }), [Math.cos(a) * 0.55, 1.7 + (i % 2) * 0.16, Math.sin(a) * 0.55], [0.42]); }
    put(g, BALL, paint(0xd9772f, { flat: true }), [0, 2.05, 0], [0.5]);
    put(g, BALL, paint(EMBER, { glow: 1 }), [0.4, 0.62, 0], [0.12, 0.2, 0.17]);
    eyes(g, 0.42, 1.05, 0.17, 0.09, EMBER);
  },
  toad(g) {
    put(g, BALL, paint(0x6fae3a), [0, 0.2, 0], [0.32, 0.22, 0.3]);
    for (const s of [-1, 1]) {
      put(g, BALL, paint(0x6fae3a), [0.16, 0.4, s * 0.15], [0.1]);
      put(g, BALL, paint(INK), [0.24, 0.42, s * 0.16], [0.045]);
      put(g, BALL, paint(0x558c2a), [-0.12, 0.12, s * 0.28], [0.17, 0.12, 0.1]);
    }
  },
};
// Joins the still parts of a model that share a material into one mesh, as drawing few meshes is much faster.
// The joined shapes are kept by name, so each kind is only made once.
const fusedShapes = new Map();
function fuse(name, g) {
  const byPaint = new Map();
  for (const m of g.children.filter(c => c.isMesh && !(g.eyes ?? []).includes(c))) {
    if (!byPaint.has(m.material)) byPaint.set(m.material, []);
    byPaint.get(m.material).push(m);
  }
  let n = 0;
  for (const [material, list] of byPaint) {
    const key = `${name} ${n++}`;
    if (!fusedShapes.has(key)) {
      fusedShapes.set(key, mergeGeometries(list.map(m => {
        m.updateMatrix();
        const shape = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
        return shape.applyMatrix4(m.matrix);
      })));
    }
    g.remove(...list);
    put(g, fusedShapes.get(key), material);
  }
  return g;
}
function unitModel(side, type, n) {
  if (side === HOUSE) return fuse(`house${n % 3}`, houseModel(n));
  if (side === WITCH) return fuse(type, witchModel(type));
  const g = new THREE.Group();
  CREATURES[type](g);
  for (const inner of g.children.filter(c => !c.isMesh)) if (!inner.children.some(c => !c.isMesh)) fuse(`${type} inner`, inner);
  return fuse(type, g);
}
