// Dead Ringer: the shapes of heroes, foes, items and furniture. Uses shared/scene.js.
// Creatures look along +z. A rig is { body, head, armL, armR, legL, legR, tail } of joints, each a mesh that turns about its own origin.

const GEM = new THREE.IcosahedronGeometry(1, 0), HOOP = new THREE.TorusGeometry(1, 0.12, 8, 28), DOME = new THREE.SphereGeometry(1, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2);
const MATTER = {
  plain: new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }),
  struck: new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, emissive: 0xffffff, emissiveIntensity: 0.65 }),
  frozen: new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, emissive: 0x3f7fd0, emissiveIntensity: 0.7 }),
  glow: new THREE.MeshBasicMaterial({ vertexColors: true }),
};
const BONE = 0xe6dcc2, BONE2 = 0xb7aa8c, IRON = 0x8d96a3, IRON2 = 0x555e6b, WOOD = 0x7a5533, WOOD2 = 0x54381f, GOLD = 0xe8b84a, DARK = 0x17141c;

// ---- people ----
// Parts are lists of part(...) calls. `lit` parts shine.
const human = ({ skin, cloth, trim = cloth, legs = WOOD2, w = 1, skirt, thin }) => {
  const k = thin ? 0.6 : 1;
  return {
    body: [part(BOX, cloth, [0, 0.62, 0], [0.36 * w * k + 0.06, 0.4, 0.22 * w * k + 0.04]), part(BOX, trim, [0, 0.46, 0], [0.38 * w * k + 0.06, 0.07, 0.25 * w * k + 0.04]),
      ...(skirt ? [part(new THREE.CylinderGeometry(0.16 * w, 0.31 * w, 0.42, 9), skirt, [0, 0.25, 0])] : [])],
    head: [part(BALL, skin, [0, 0.13, 0], [0.14, 0.155, 0.145])],
    armL: [part(BOX, cloth, [0, -0.11, 0], [0.12 * k, 0.25, 0.13 * k]), part(BOX, skin, [0, -0.3, 0], [0.1 * k, 0.15, 0.1 * k])],
    armR: [part(BOX, cloth, [0, -0.11, 0], [0.12 * k, 0.25, 0.13 * k]), part(BOX, skin, [0, -0.3, 0], [0.1 * k, 0.15, 0.1 * k])],
    legL: skirt ? [] : [part(BOX, legs, [0, -0.2, 0], [0.13 * k, 0.4, 0.15 * k]), part(BOX, DARK, [0, -0.38, 0.03], [0.14 * k, 0.08, 0.22 * k])],
    legR: skirt ? [] : [part(BOX, legs, [0, -0.2, 0], [0.13 * k, 0.4, 0.15 * k]), part(BOX, DARK, [0, -0.38, 0.03], [0.14 * k, 0.08, 0.22 * k])],
    lit: {},
    at: { head: [0, 0.84, 0], armL: [0.18 * w * k + 0.09, 0.79, 0], armR: [-0.18 * w * k - 0.09, 0.79, 0], legL: [0.09 * w, 0.42, 0], legR: [-0.09 * w, 0.42, 0] },
  };
};
const beast = ({ hide, dark, long = 1, eye }) => ({
  body: [part(BALL, hide, [0, 0.36, 0.08], [0.17, 0.17, 0.26 * long]), part(BALL, hide, [0, 0.35, -0.2 * long], [0.14, 0.14, 0.2]), part(SPIKE, dark, [0, 0.52, 0.12], [0.04, 0.12, 0.09]), part(SPIKE, dark, [0, 0.5, -0.08], [0.04, 0.1, 0.09])],
  head: [part(BALL, hide, [0, 0.02, 0.06], [0.12, 0.11, 0.14]), part(BOX, dark, [0, -0.02, 0.2], [0.11, 0.08, 0.16]), part(SPIKE, dark, [0.07, 0.14, 0], [0.04, 0.13, 0.03]), part(SPIKE, dark, [-0.07, 0.14, 0], [0.04, 0.13, 0.03])],
  armL: [part(BOX, dark, [0, -0.13, 0], [0.07, 0.28, 0.08])], armR: [part(BOX, dark, [0, -0.13, 0], [0.07, 0.28, 0.08])],
  legL: [part(BOX, dark, [0, -0.13, 0], [0.07, 0.28, 0.08])], legR: [part(BOX, dark, [0, -0.13, 0], [0.07, 0.28, 0.08])],
  tail: [part(SPIKE, hide, [0, 0, -0.16], [0.05, 0.34, 0.05], [-Math.PI / 2, 0, 0])],
  lit: eye ? { head: [part(BALL, eye, [0.06, 0.06, 0.16], [0.025]), part(BALL, eye, [-0.06, 0.06, 0.16], [0.025])] } : {},
  at: { head: [0, 0.46, 0.3 * long], armL: [0.1, 0.28, 0.2 * long], armR: [-0.1, 0.28, 0.2 * long], legL: [0.1, 0.28, -0.26 * long], legR: [-0.1, 0.28, -0.26 * long], tail: [0, 0.4, -0.36 * long] },
});
const eyes = (color, z = 0.13, y = 0.15, x = 0.055, r = 0.026) => [part(BALL, color, [x, y, z], [r]), part(BALL, color, [-x, y, z], [r])];

const HEROES = {
  reeve: (cloth = 0x8c2f2f) => {
    const m = human({ skin: 0xd9a27c, cloth, trim: GOLD, w: 1.2, legs: IRON2 });
    m.head.push(part(DOME, IRON, [0, 0.15, 0], [0.17, 0.17, 0.17]), part(ROD, IRON2, [0, 0.155, 0], [0.235, 0.025, 0.235]), part(BOX, 0x6b3f22, [0, 0.03, 0.1], [0.17, 0.11, 0.1]));
    m.body.push(part(BOX, 0xe9dfc8, [0, 0.6, 0.145], [0.15, 0.26, 0.02]), part(BOX, cloth, [0, 0.62, 0.158], [0.05, 0.17, 0.01]), part(BOX, cloth, [0, 0.64, 0.16], [0.11, 0.05, 0.01]));
    for (const s of ['armL', 'armR']) m[s].push(part(BALL, IRON, [0, 0, 0], [0.12, 0.1, 0.12]), part(BOX, IRON2, [0, -0.24, 0], [0.13, 0.1, 0.13]));
    return m;
  },
  poacher: (cloth = 0x4d6b3a) => {
    const m = human({ skin: 0xc98f68, cloth, trim: 0x3a2a1c, w: 0.95, legs: 0x5a452f });
    m.head.push(part(BALL, 0x35492a, [0, 0.16, -0.03], [0.17, 0.17, 0.17]), part(SPIKE, 0x35492a, [0, 0.22, -0.18], [0.1, 0.24, 0.1], [-1.9, 0, 0]));
    m.head[0] = part(BALL, 0xc98f68, [0, 0.12, 0.04], [0.13, 0.13, 0.13]);
    m.body.push(part(ROD, WOOD, [0.08, 0.66, -0.17], [0.07, 0.36, 0.07], [0, 0, -0.35]), ...[0, 1, 2].map(i => part(BOX, 0xf1ead8, [0.13 + i * 0.035, 0.87 - i * 0.015, -0.17], [0.02, 0.11, 0.05], [0, 0, -0.35])), part(BOX, 0x35492a, [0, 0.8, -0.02], [0.4, 0.1, 0.28]));
    return m;
  },
  witch: (cloth = 0x54346e) => {
    const m = human({ skin: 0xe2b592, cloth, trim: 0xc7a64a, w: 0.92, skirt: cloth });
    m.head.push(part(ROD, 0x2b2036, [0, 0.21, 0], [0.29, 0.025, 0.29]), part(SPIKE, 0x2b2036, [0, 0.42, -0.02], [0.16, 0.42, 0.16], [-0.12, 0, 0]), part(ROD, 0xc7a64a, [0, 0.24, 0], [0.155, 0.05, 0.155]), part(BOX, 0xb4552d, [0, 0.03, -0.1], [0.24, 0.26, 0.12]));
    return m;
  },
};

// The colour of the coat goes by how fine the armour is.
const clothOf = hero => ({ reeve: [0x7a4a3a, 0x8c2f2f, 0x9c2a34, 0x6e2a4a, 0x2f4a8c], poacher: [0x6b5f42, 0x4d6b3a, 0x3a6b4a, 0x2f5a5d, 0x3a3f55], witch: [0x6a5a6e, 0x54346e, 0x3a3f7a, 0x6e2a5a, 0x20505a] })[hero.cls][hero.gear.chest?.tier ?? 0];

const big = (m, how) => { how(m); return m; };
const CREATURES = {
  shambler: () => big(human({ skin: 0x93a37d, cloth: 0x5d5546, trim: 0x453e33 }), m => { m.head.push(part(BOX, 0x4b4436, [0, 0.24, -0.03], [0.22, 0.08, 0.2])); m.lit.head = eyes(0xffe08a); m.lean = 0.22; m.reach = 1.1; }),
  boneling: () => big(human({ skin: BONE, cloth: BONE2, trim: BONE, legs: BONE, thin: true }), m => { m.head.push(part(BOX, BONE, [0, 0.03, 0.06], [0.14, 0.07, 0.12])); m.lit.head = eyes(0xff7a4d, 0.12); m.body.push(part(BOX, BONE, [0, 0.7, 0.1], [0.3, 0.04, 0.05]), part(BOX, BONE, [0, 0.6, 0.1], [0.27, 0.04, 0.05])); m.size = 0.78; m.reach = 0.7; }),
  candleman: () => big(human({ skin: 0xf0e2b4, cloth: 0xe8d6a0, trim: 0xcdb679, skirt: 0xdcc78c }), m => { m.head.push(part(ROD, 0xf3e8c4, [0, 0.3, 0], [0.09, 0.22, 0.09])); m.lit.head = [...eyes(0xff9a3d), part(SPIKE, 0xffc34d, [0, 0.53, 0], [0.06, 0.2, 0.06]), part(SPIKE, 0xfff3c4, [0, 0.49, 0], [0.035, 0.11, 0.035])]; }),
  drowned: () => big(human({ skin: 0x6fa39c, cloth: 0x3c5f66, trim: 0x2c454c, w: 1.25 }), m => { m.body.push(part(BALL, 0x5d8f8a, [0, 0.56, 0.06], [0.24, 0.22, 0.2])); m.head.push(part(BOX, 0x2f6b4a, [0.05, 0.2, -0.05], [0.26, 0.16, 0.2]), part(BOX, 0x2f6b4a, [0.12, 0.03, 0], [0.04, 0.3, 0.08])); m.lit.head = eyes(0xb8fff0); m.lean = 0.16; m.reach = 1; }),
  spitter: () => ({
    body: [part(BALL, 0x7d9a45, [0, 0.3, 0], [0.32, 0.26, 0.34]), part(BALL, 0xc9cf85, [0, 0.22, 0.1], [0.27, 0.2, 0.28]), ...[[0.15, 0.5, -0.1], [-0.12, 0.52, 0], [0.02, 0.5, -0.22], [0.2, 0.42, 0.05]].map(p => part(BALL, 0xa9c04f, p, [0.055]))],
    head: [part(BALL, 0x7d9a45, [0, 0.02, 0.06], [0.24, 0.14, 0.18]), part(BALL, 0x7d9a45, [0.13, 0.14, 0.04], [0.08]), part(BALL, 0x7d9a45, [-0.13, 0.14, 0.04], [0.08])],
    armL: [part(BOX, 0x64803a, [0, -0.08, 0.05], [0.09, 0.2, 0.16])], armR: [part(BOX, 0x64803a, [0, -0.08, 0.05], [0.09, 0.2, 0.16])], legL: [part(BALL, 0x64803a, [0, -0.02, 0], [0.12, 0.16, 0.2])], legR: [part(BALL, 0x64803a, [0, -0.02, 0], [0.12, 0.16, 0.2])],
    lit: { head: eyes(0xf6ff7a, 0.1, 0.16, 0.13, 0.04) }, at: { head: [0, 0.42, 0.22], armL: [0.25, 0.18, 0.18], armR: [-0.25, 0.18, 0.18], legL: [0.27, 0.16, -0.16], legR: [-0.27, 0.16, -0.16] },
  }),
  eelhound: () => beast({ hide: 0x3f7f86, dark: 0x234c55, long: 1.15, eye: 0xb8fff0 }),
  ashhound: () => beast({ hide: 0x4a4040, dark: 0x2a2224, long: 1.15, eye: 0xff8a2d }),
  cat: () => big(beast({ hide: 0xe0903c, dark: 0xf6d9a8, long: 0.85, eye: 0x9be04a }), m => { m.size = 0.66; }),
  hound: () => beast({ hide: 0xa06c3e, dark: 0x5c3b22, long: 1 }),
  sporeling: () => ({
    body: [part(ROD, 0xe5d9bd, [0, 0.24, 0], [0.11, 0.28, 0.11]), part(DOME, 0xb1457a, [0, 0.36, 0], [0.3, 0.26, 0.3])], head: [], armL: [], armR: [],
    legL: [part(BOX, 0xcdbf9f, [0, -0.05, 0.02], [0.08, 0.12, 0.12])], legR: [part(BOX, 0xcdbf9f, [0, -0.05, 0.02], [0.08, 0.12, 0.12])],
    lit: { body: [...[[0.13, 0.55, 0.1], [-0.14, 0.52, 0.12], [0, 0.6, -0.08], [0.2, 0.44, -0.12], [-0.2, 0.45, -0.1]].map(p => part(BALL, 0xc8ff8a, p, [0.045])), ...eyes(0x2a1020, 0.11, 0.28, 0.045)] }, at: { head: [0, 0.4, 0], armL: [0, 0, 0], armR: [0, 0, 0], legL: [0.07, 0.11, 0], legR: [-0.07, 0.11, 0] },
  }),
  briar: () => big(human({ skin: 0x5b4a2c, cloth: 0x4a3a22, trim: 0x67803a, w: 1.7, legs: 0x3d2f1b }), m => { m.body.push(...[[0.2, 0.85, 0], [-0.22, 0.82, -0.05], [0, 0.88, -0.12], [0.12, 0.7, -0.16], [-0.1, 0.66, -0.17]].map((p, i) => part(SPIKE, 0x7b9340, p, [0.05, 0.24, 0.05], [i % 2 ? -0.6 : 0.3, 0, i * 0.5 - 1]))); for (const s of ['armL', 'armR']) m[s].push(part(BALL, 0x5b4a2c, [0, -0.36, 0], [0.15]), part(SPIKE, 0x7b9340, [0.1, -0.2, 0], [0.04, 0.18, 0.04], [0, 0, -1.4])); m.lit.head = eyes(0xc8ff6a); m.size = 1.3; }),
  rootwife: () => big(human({ skin: 0xa4b07c, cloth: 0x5d3a5c, trim: 0x8a9a4a, skirt: 0x4a2f49, w: 0.95 }), m => { m.head.push(...[-2, -1, 0, 1, 2].map(i => part(SPIKE, 0x6b4f2d, [i * 0.07, 0.31 - Math.abs(i) * 0.03, -0.04], [0.035, 0.3, 0.035], [0, 0, -i * 0.35]))); m.lit.head = eyes(0xe48aff); m.armR.push(part(ROD, WOOD, [0, -0.32, 0.05], [0.025, 0.95, 0.025]), part(BALL, 0xb1457a, [0, 0.17, 0.05], [0.09])); }),
  imp: () => big(human({ skin: 0xc4472c, cloth: 0xa83a26, trim: 0x5c1d16, legs: 0x7a2a1d, w: 0.85 }), m => { m.head.push(part(SPIKE, 0x2a1414, [0.09, 0.28, 0], [0.035, 0.2, 0.035], [0, 0, -0.4]), part(SPIKE, 0x2a1414, [-0.09, 0.28, 0], [0.035, 0.2, 0.035], [0, 0, 0.4])); m.lit.head = eyes(0xffe06a); m.lit.armR = [part(BALL, 0xffa02e, [0, -0.42, 0], [0.09])]; m.size = 0.78; }),
  slag: () => big(human({ skin: 0x4a4245, cloth: 0x3b3437, trim: 0x2b2527, w: 1.8, legs: 0x332d30 }), m => { m.body.push(part(GEM, 0x4a4245, [0.17, 0.84, -0.04], [0.2]), part(GEM, 0x423a3d, [-0.19, 0.82, 0], [0.19])); for (const s of ['armL', 'armR']) m[s].push(part(GEM, 0x4a4245, [0, -0.38, 0], [0.18])); m.lit.body = [part(BOX, 0xff7a1e, [0.03, 0.64, 0.225], [0.05, 0.3, 0.02], [0, 0, 0.4]), part(BOX, 0xffb03a, [-0.09, 0.6, 0.225], [0.04, 0.2, 0.02], [0, 0, -0.5])]; m.lit.head = eyes(0xffb03a); m.size = 1.3; }),
  monk: () => big(human({ skin: 0x15121a, cloth: 0x6a5a44, trim: 0xd1b36a, skirt: 0x5d4f3c }), m => { m.head.push(part(BALL, 0x6a5a44, [0, 0.16, -0.04], [0.18, 0.18, 0.17])); m.head[0] = part(BALL, 0x15121a, [0, 0.12, 0.05], [0.13]); m.lit.head = eyes(0xffd76a, 0.17, 0.14); m.armR.push(part(ROD, WOOD2, [0, -0.36, 0.2], [0.03, 0.6, 0.03], [Math.PI / 2, 0, 0]), part(BALL, IRON2, [0, -0.36, 0.52], [0.09])); }),
  wraith: () => big(human({ skin: 0x3a3550, cloth: 0x4a4570, trim: 0x8f86c4, skirt: 0x3a3558, w: 0.95 }), m => { m.head = [part(new THREE.CylinderGeometry(0.09, 0.22, 0.28, 12), 0xb08a3c, [0, 0.16, 0]), part(DOME, 0xb08a3c, [0, 0.3, 0], [0.09]), part(ROD, 0x8a6a2c, [0, 0.03, 0], [0.235, 0.04, 0.235])]; m.lit.head = [part(BALL, 0xb9a8ff, [0, 0, 0], [0.09])]; m.floats = true; }),
  tollkeeper: () => big(human({ skin: 0x15121a, cloth: 0x4d5563, trim: GOLD, w: 1.6, legs: 0x3a404c }), m => { m.head = [part(new THREE.CylinderGeometry(0.15, 0.17, 0.28, 8), 0x68717f, [0, 0.13, 0])]; m.lit.head = [part(BOX, 0xffd76a, [0, 0.15, 0.155], [0.2, 0.035, 0.03])]; m.armR.push(part(ROD, WOOD2, [0, -0.36, 0.25], [0.035, 0.95, 0.035], [Math.PI / 2, 0, 0]), part(new THREE.CylinderGeometry(0.1, 0.21, 0.3, 10), 0xb08a3c, [0, -0.36, 0.75], [1], [Math.PI / 2, 0, 0])); m.size = 1.28; }),
  robber: () => big(human({ skin: 0xc98f68, cloth: 0x4a4238, trim: 0x2a241c, legs: 0x3a3128, w: 0.95 }), m => { m.head.push(part(DOME, 0x2a241c, [0, 0.16, 0], [0.165, 0.14, 0.165]), part(BOX, 0x17141c, [0, 0.13, 0.11], [0.24, 0.06, 0.1])); m.lit.head = eyes(0xfff1b0, 0.165, 0.135, 0.05, 0.02); m.body.push(part(BALL, 0x9a7a4a, [0.04, 0.78, -0.3], [0.3, 0.33, 0.27]), part(ROD, 0x7a5533, [0.1, 1.1, -0.2], [0.09, 0.1, 0.09])); m.lit.body = [part(GEM, 0xffd24a, [0.12, 1.16, -0.2], [0.07]), part(GEM, 0xffd24a, [0.03, 1.17, -0.24], [0.05])]; m.lean = 0.3; m.size = 0.95; }),
  sexton: () => big(human({ skin: 0xa9b295, cloth: 0x2e2b35, trim: 0x6e5f3c, w: 1.15, legs: 0x23212a, skirt: 0x2a2730 }), m => { m.head.push(part(ROD, 0x1b191f, [0, 0.22, 0], [0.25, 0.03, 0.25]), part(ROD, 0x1b191f, [0, 0.38, 0], [0.15, 0.32, 0.15]), part(ROD, 0x7a2f2f, [0, 0.27, 0], [0.155, 0.05, 0.155])); m.lit.head = eyes(0x9affc0); m.armR.push(part(ROD, WOOD, [0, -0.36, 0.2], [0.03, 1.15, 0.03], [Math.PI / 2, 0, 0]), part(BOX, IRON, [0, -0.36, 0.9], [0.24, 0.03, 0.34])); m.size = 1.75; }),
  brackish: () => big(CREATURES.spitter(), m => { m.body = [part(BALL, 0x3d6b6e, [0, 0.3, 0], [0.34, 0.27, 0.36]), part(BALL, 0xa9c4a0, [0, 0.22, 0.1], [0.28, 0.2, 0.29]), ...[0, 1, 2, 3, 4].map(i => part(SPIKE, 0xd0705c, [0, 0.58 - Math.abs(i - 1.5) * 0.04, 0.14 - i * 0.12], [0.03, 0.18, 0.05], [-0.5, 0, 0]))]; m.head = [part(BALL, 0x3d6b6e, [0, 0.02, 0.06], [0.27, 0.16, 0.2]), part(BOX, 0x1a2f33, [0, -0.02, 0.2], [0.36, 0.035, 0.1]), ...[-2, -1, 0, 1, 2].map(i => part(SPIKE, BONE, [i * 0.07, 0.01, 0.25], [0.02, 0.07, 0.02])), part(ROD, 0x234c55, [0, 0.27, 0.14], [0.012, 0.3, 0.012], [0.5, 0, 0])]; m.lit.head = [...eyes(0xffe06a, 0.14, 0.14, 0.13, 0.045), part(BALL, 0x9dfff0, [0, 0.41, 0.24], [0.06])]; m.size = 2.5; }),
  gardener: () => big(human({ skin: 0x8a9a62, cloth: 0x6b7a3a, trim: 0x4a3a22, w: 1.05, skirt: 0x556330 }), m => { m.head.push(part(ROD, 0xd6b75c, [0, 0.22, 0], [0.34, 0.025, 0.34]), part(DOME, 0xd6b75c, [0, 0.22, 0], [0.18, 0.15, 0.18]), part(BALL, 0xb1457a, [0.17, 0.27, 0.08], [0.06])); m.lit.head = eyes(0xe48aff); for (const y of [-1, 1]) m.armR.push(part(BOX, IRON, [y * 0.05, -0.38, 0.4], [0.03, 0.05, 0.6], [0, y * 0.12, 0])); m.body.push(...[0, 1, 2, 3].map(i => part(BALL, [0xb1457a, 0xe48a3a, 0xc8ff8a, 0xe48aff][i], [(i - 1.5) * 0.11, 0.83, 0.1], [0.05]))); m.size = 1.75; }),
  rimer: () => big(human({ skin: 0xa9cfe0, cloth: 0x5f7f9a, trim: 0xd8eef8, legs: 0x48647c, w: 1.1 }), m => { m.head.push(part(BOX, 0xe6f6ff, [0, 0.25, -0.02], [0.26, 0.08, 0.24]), ...[-1, 0, 1].map(i => part(SPIKE, 0xd8f2ff, [i * 0.07, 0.01, 0.12], [0.022, 0.14, 0.022], [Math.PI, 0, 0]))); m.body.push(part(BOX, 0xe6f6ff, [0, 0.83, 0], [0.46, 0.06, 0.3])); for (const s of ['armL', 'armR']) m[s].push(part(SPIKE, 0xbfe6f8, [0, -0.44, 0], [0.05, 0.2, 0.05], [Math.PI, 0, 0])); m.lit.head = eyes(0x8fe4ff); m.lean = 0.18; m.reach = 1.1; }),
  shardling: () => ({
    body: [part(GEM, 0x8fc9e6, [0, 0.55, 0], [0.17, 0.27, 0.17]), part(GEM, 0xbfe8fa, [0.19, 0.42, 0.04], [0.07, 0.17, 0.07], [0, 0, -0.5]), part(GEM, 0xbfe8fa, [-0.19, 0.46, -0.02], [0.07, 0.19, 0.07], [0, 0, 0.5]), part(GEM, 0xa8dcf2, [0.03, 0.4, -0.19], [0.06, 0.16, 0.06], [0.5, 0, 0])], head: [], armL: [], armR: [], legL: [], legR: [],
    lit: { body: [part(GEM, 0xe8fbff, [0, 0.55, 0.1], [0.08, 0.13, 0.08])] }, at: {}, floats: true,
  }),
  snowman: () => ({
    body: [part(BALL, 0xe4eff6, [0, 0.27, 0], [0.38, 0.33, 0.38]), part(BALL, 0xeef6fa, [0, 0.67, 0], [0.28, 0.26, 0.28]), ...[0.6, 0.72].map(y => part(BALL, 0x2a2733, [0, y, 0.27], [0.03])), part(ROD, 0xa83a3a, [0, 0.86, 0], [0.22, 0.08, 0.22]), part(BOX, 0xa83a3a, [0.12, 0.72, 0.24], [0.09, 0.26, 0.05], [0.2, 0, 0.1])],
    head: [part(BALL, 0xf4fafd, [0, 0.12, 0], [0.2]), part(SPIKE, 0xe07a2a, [0, 0.11, 0.26], [0.04, 0.2, 0.04], [Math.PI / 2, 0, 0]), part(ROD, 0x2a2733, [0, 0.29, 0], [0.24, 0.03, 0.24]), part(ROD, 0x2a2733, [0, 0.4, 0], [0.15, 0.2, 0.15])],
    armL: [part(ROD, WOOD2, [0.1, -0.12, 0.06], [0.03, 0.46, 0.03], [0, 0, 0.6]), part(ROD, WOOD2, [0.25, -0.24, 0.06], [0.02, 0.16, 0.02], [0, 0, 1.4])], armR: [part(ROD, WOOD2, [-0.1, -0.12, 0.06], [0.03, 0.46, 0.03], [0, 0, -0.6]), part(ROD, WOOD2, [-0.25, -0.24, 0.06], [0.02, 0.16, 0.02], [0, 0, -1.4])], legL: [], legR: [],
    lit: { head: eyes(0x8fe4ff, 0.17, 0.16, 0.07, 0.03) }, at: { head: [0, 0.92, 0], armL: [0.24, 0.72, 0], armR: [-0.24, 0.72, 0] }, size: 1.3,
  }),
  leaf: () => ({
    body: [part(BOX, 0xf0e6c8, [0, 0.55, 0], [0.32, 0.03, 0.4], [0.35, 0, 0]), part(BOX, 0xe2d4ae, [0.05, 0.5, -0.1], [0.3, 0.025, 0.36], [-0.2, 0.4, 0.2]), ...[-1, 0, 1].map(i => part(BOX, 0x3a3550, [0, 0.572 - i * 0.032, 0.02 + i * 0.09], [0.22, 0.01, 0.022], [0.35, 0, 0]))], head: [],
    armL: [part(BOX, 0xf6eed6, [0.15, 0, 0], [0.32, 0.02, 0.24])], armR: [part(BOX, 0xf6eed6, [-0.15, 0, 0], [0.32, 0.02, 0.24])], legL: [], legR: [],
    lit: { body: eyes(0x9a4aff, 0.2, 0.5, 0.06, 0.028) }, at: { armL: [0.12, 0.56, 0], armR: [-0.12, 0.56, 0] }, floats: true,
  }),
  clerk: () => big(human({ skin: 0xb9b2c4, cloth: 0x2f2b3e, trim: 0xe2d4ae, legs: 0x1f1c2a, thin: true }), m => { m.head.push(part(ROD, 0x3f8f6a, [0, 0.2, 0.05], [0.18, 0.025, 0.18]), part(BOX, 0x1f1c2a, [0, 0.27, -0.03], [0.2, 0.06, 0.2])); m.lit.head = eyes(0xc9a0ff); m.armR.push(part(SPIKE, 0xf0e6c8, [0, -0.3, 0.14], [0.03, 0.5, 0.06], [0.7, 0, 0])); m.armL.push(part(ROD, 0x5a3a9a, [0, -0.42, 0.06], [0.09, 0.14, 0.09]), part(ROD, 0x17141c, [0, -0.35, 0.06], [0.07, 0.03, 0.07])); m.size = 1.05; }),
  reader: () => big(human({ skin: 0x15121a, cloth: 0x4a3560, trim: 0xc9a34a, skirt: 0x3d2c50, w: 0.95 }), m => { m.head.push(part(BALL, 0x4a3560, [0, 0.16, -0.04], [0.18, 0.19, 0.17])); m.head[0] = part(BALL, 0x15121a, [0, 0.12, 0.05], [0.13]); m.body.push(part(BOX, 0x7a2f2f, [0, 0.62, 0.34], [0.5, 0.05, 0.32], [0.5, 0, 0]), part(BOX, 0xf0e6c8, [0.115, 0.655, 0.345], [0.21, 0.03, 0.28], [0.5, 0, 0.1]), part(BOX, 0xf0e6c8, [-0.115, 0.655, 0.345], [0.21, 0.03, 0.28], [0.5, 0, -0.1])); m.lit.head = eyes(0xc9a0ff, 0.17, 0.14); m.floats = true; m.size = 1.1; }),
  bookworm: () => ({
    body: [0, 1, 2, 3].map(i => part(BALL, i % 2 ? 0xd9b28a : 0xc79a72, [Math.sin(i * 1.5) * 0.06, 0.2 + (i ? 0 : 0.06), 0.1 - i * 0.22], [0.2 - i * 0.022, 0.19 - i * 0.022, 0.16])), head: [part(BALL, 0xe2bf98, [0, 0.03, 0.04], [0.19, 0.18, 0.18]), part(BALL, 0x7a2f2f, [0, -0.04, 0.19], [0.1, 0.08, 0.06]), part(HOOP, 0xc9a34a, [0.08, 0.09, 0.19], [0.07, 0.07, 0.1]), part(HOOP, 0xc9a34a, [-0.08, 0.09, 0.19], [0.07, 0.07, 0.1]), ...[-1, 1].map(i => part(SPIKE, BONE, [i * 0.05, -0.09, 0.23], [0.02, 0.08, 0.02], [Math.PI, 0, 0]))], armL: [], armR: [], legL: [], legR: [],
    lit: { head: eyes(0xffffff, 0.19, 0.09, 0.08, 0.04) }, at: { head: [0, 0.34, 0.26] }, size: 1.2,
  }),
  cogling: () => ({
    body: [part(ROD, 0xb08a3c, [0, 0.34, 0], [0.24, 0.12, 0.24], [Math.PI / 2, 0, 0]), ...[0, 1, 2, 3, 4, 5, 6, 7].map(i => part(BOX, 0x8a6a2c, [Math.cos(i * 0.785) * 0.26, 0.34 + Math.sin(i * 0.785) * 0.26, 0], [0.1, 0.1, 0.12], [0, 0, i * 0.785])), part(ROD, 0x5b5866, [0, 0.34, 0], [0.13, 0.16, 0.13], [Math.PI / 2, 0, 0])], head: [], armL: [], armR: [],
    legL: [part(BOX, IRON2, [0, -0.06, 0.02], [0.05, 0.16, 0.05]), part(BOX, IRON2, [0, -0.13, 0.06], [0.08, 0.04, 0.16])], legR: [part(BOX, IRON2, [0, -0.06, 0.02], [0.05, 0.16, 0.05]), part(BOX, IRON2, [0, -0.13, 0.06], [0.08, 0.04, 0.16])],
    lit: { body: [part(BALL, 0xff8a5a, [0, 0.34, 0.09], [0.075])] }, at: { legL: [0.1, 0.15, 0], legR: [-0.1, 0.15, 0] },
  }),
  cuckoo: () => ({
    body: [part(BALL, 0x3f7fa8, [0, 0.62, 0], [0.16, 0.16, 0.22]), part(BALL, 0xe9dfc8, [0, 0.58, 0.05], [0.12, 0.12, 0.17]), part(BOX, 0x2c5a7a, [0, 0.64, -0.27], [0.14, 0.03, 0.2]), part(HOOP, 0xb08a3c, [0, 0.74, -0.06], [0.07, 0.07, 0.1], [0, Math.PI / 2, 0])], head: [part(BALL, 0x3f7fa8, [0, 0.05, 0.03], [0.12]), part(SPIKE, 0xe8a03a, [0, 0.04, 0.2], [0.04, 0.16, 0.04], [Math.PI / 2, 0, 0]), part(SPIKE, 0xb8433a, [0, 0.19, -0.02], [0.03, 0.12, 0.06])],
    armL: [part(BOX, 0x2c5a7a, [0.14, 0, 0], [0.3, 0.03, 0.18])], armR: [part(BOX, 0x2c5a7a, [-0.14, 0, 0], [0.3, 0.03, 0.18])], legL: [], legR: [],
    lit: { head: eyes(0xffe9a0, 0.1, 0.08, 0.07, 0.028) }, at: { head: [0, 0.74, 0.16], armL: [0.12, 0.66, 0], armR: [-0.12, 0.66, 0] }, floats: true, size: 1.05,
  }),
  striker: () => big(human({ skin: 0xb08a3c, cloth: 0x9a7632, trim: 0x5b4a28, legs: 0x6e5626, w: 1.65 }), m => { m.body.push(part(ROD, 0xf4ecd4, [0, 0.64, 0.2], [0.17, 0.04, 0.17], [Math.PI / 2, 0, 0]), part(BOX, 0x2a2733, [0, 0.69, 0.225], [0.02, 0.11, 0.01]), part(BOX, 0x2a2733, [0.035, 0.635, 0.225], [0.08, 0.02, 0.01]), part(HOOP, 0x5b4a28, [0, 0.72, -0.25], [0.12, 0.12, 0.2])); m.head.push(part(DOME, 0x8a6a2c, [0, 0.17, 0], [0.17, 0.16, 0.17]), part(BALL, GOLD, [0, 0.35, 0], [0.04])); m.lit.head = eyes(0xffe9a0); m.armR.push(part(ROD, WOOD2, [0, -0.36, 0.22], [0.035, 0.95, 0.035], [Math.PI / 2, 0, 0]), part(ROD, 0x7d7a86, [0, -0.36, 0.68], [0.13, 0.36, 0.13], [0, 0, 0])); m.size = 1.32; }),
  winder: () => big(human({ skin: 0xd9c7a8, cloth: 0x3a5a5c, trim: 0xb08a3c, skirt: 0x2c4648, w: 1 }), m => { m.head.push(part(ROD, 0x2a2733, [0, 0.24, 0], [0.13, 0.16, 0.13]), part(ROD, 0x2a2733, [0, 0.17, 0], [0.2, 0.025, 0.2])); m.lit.head = [part(BALL, 0x9ad0ff, [0.055, 0.14, 0.13], [0.05]), part(BALL, 0xffd76a, [-0.055, 0.14, 0.13], [0.03])]; m.armR.push(part(ROD, 0xb08a3c, [0, -0.36, 0.25], [0.035, 0.6, 0.035], [Math.PI / 2, 0, 0]), part(HOOP, 0xb08a3c, [0.1, -0.36, 0.58], [0.1, 0.1, 0.25], [Math.PI / 2, 0, 0]), part(HOOP, 0xb08a3c, [-0.1, -0.36, 0.58], [0.1, 0.1, 0.25], [Math.PI / 2, 0, 0])); m.size = 1.08; }),
  iceman: () => big(human({ skin: 0x9fc4d8, cloth: 0x4a5f78, trim: 0x8a6a45, legs: 0x36475c, w: 1.65 }), m => { m.head.push(part(ROD, 0x3a4558, [0, 0.23, 0], [0.17, 0.07, 0.17]), part(BOX, 0x3a4558, [0, 0.21, 0.15], [0.22, 0.025, 0.12]), part(BOX, 0xe6f6ff, [0, 0, 0.1], [0.24, 0.16, 0.1]), ...[-1, 0, 1].map(i => part(SPIKE, 0xe6f6ff, [i * 0.07, -0.12, 0.1], [0.035, 0.16, 0.035], [Math.PI, 0, 0]))); m.lit.head = eyes(0x8fe4ff); m.body.push(part(BOX, 0xbfe6f8, [0, 0.95, -0.34], [0.62, 0.5, 0.34], [0.12, 0, 0.06]), part(BOX, 0x8a6a45, [0.2, 0.75, 0.17], [0.05, 0.42, 0.04]), part(BOX, 0x8a6a45, [-0.2, 0.75, 0.17], [0.05, 0.42, 0.04])); m.lit.body = [part(GEM, 0xd8f6ff, [0.1, 0.98, -0.165], [0.05, 0.12, 0.02])]; for (const x of [-1, 1]) m.armR.push(part(BOX, IRON2, [x * 0.13, -0.38, 0.28], [0.035, 0.05, 0.55], [0, x * 0.25, 0]), part(SPIKE, IRON, [x * 0.12, -0.38, 0.6], [0.04, 0.22, 0.04], [Math.PI / 2, 0, x * 0.6])); m.size = 1.9; }),
  registrar: () => big(human({ skin: 0xc4bcae, cloth: 0x2a2438, trim: 0x7a2f2f, skirt: 0x211c2e, w: 1.1 }), m => { m.head.push(part(ROD, 0xf0e6c8, [0, -0.04, 0], [0.24, 0.05, 0.24]), part(BOX, 0xd8d2c4, [0.13, 0.12, -0.02], [0.05, 0.26, 0.18]), part(BOX, 0xd8d2c4, [-0.13, 0.12, -0.02], [0.05, 0.26, 0.18]), part(BALL, 0xd8d2c4, [0, 0.22, -0.02], [0.15, 0.09, 0.16])); m.lit.head = [part(HOOP, 0xc9a0ff, [0.06, 0.13, 0.145], [0.05, 0.05, 0.1]), part(HOOP, 0xc9a0ff, [-0.06, 0.13, 0.145], [0.05, 0.05, 0.1]), ...eyes(0xffffff, 0.13, 0.13, 0.06, 0.018)]; m.armL.push(part(BOX, 0x7a2f2f, [0.05, -0.3, 0.2], [0.4, 0.07, 0.5], [0.3, 0, 0]), part(BOX, 0xf0e6c8, [0.05, -0.255, 0.2], [0.35, 0.05, 0.45], [0.3, 0, 0])); m.armR.push(part(SPIKE, 0xf4ecd4, [0, -0.1, 0.12], [0.07, 0.85, 0.12], [0.35, 0, 0]), part(SPIKE, 0x2a2733, [0, -0.52, -0.02], [0.025, 0.16, 0.025], [Math.PI, 0, 0])); m.body.push(part(BOX, 0xf0e6c8, [0.13, 0.35, 0.24], [0.12, 0.5, 0.02], [-0.15, 0, 0.05])); m.size = 1.85; }),
  clockmaker: () => big(human({ skin: 0xe2c4a4, cloth: 0x4a3524, trim: GOLD, legs: 0x2f2318, w: 1.25 }), m => { m.body.push(part(ROD, 0xf4ecd4, [0, 0.64, 0.17], [0.15, 0.03, 0.15], [Math.PI / 2, 0, 0]), part(BOX, 0x2a2733, [0, 0.69, 0.19], [0.018, 0.1, 0.01]), part(BOX, 0x2a2733, [0.03, 0.635, 0.19], [0.07, 0.018, 0.01]), part(ROD, 0xb08a3c, [0, 0.72, -0.22], [0.36, 0.05, 0.36], [Math.PI / 2, 0, 0]), ...[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => part(BOX, 0x8a6a2c, [Math.cos(i * 0.628) * 0.38, 0.72 + Math.sin(i * 0.628) * 0.38, -0.22], [0.1, 0.1, 0.05], [0, 0, i * 0.628]))); m.head.push(part(BALL, 0xd8d2c4, [0, 0.03, 0.05], [0.13, 0.1, 0.11]), part(ROD, 0x2f2318, [0, 0.34, 0], [0.14, 0.26, 0.14]), part(ROD, 0x2f2318, [0, 0.22, 0], [0.23, 0.025, 0.23]), part(ROD, GOLD, [0, 0.26, 0], [0.145, 0.04, 0.145])); m.lit.head = [part(BALL, 0xb9a8ff, [0.06, 0.15, 0.13], [0.05]), part(BALL, 0xffe9a0, [-0.055, 0.15, 0.13], [0.026])]; m.armR.push(part(BOX, 0x2a2733, [0, -0.36, 0.45], [0.06, 0.04, 1.05]), part(SPIKE, 0x2a2733, [0, -0.36, 1.08], [0.13, 0.32, 0.03], [Math.PI / 2, 0, 0])); m.lit.armR = [part(BALL, 0xb9a8ff, [0, -0.36, 0.35], [0.07])]; m.size = 1.85; }),
  founder: () => big(human({ skin: 0x5b4540, cloth: 0x40322f, trim: GOLD, w: 1.75, legs: 0x2c2322 }), m => { m.head.push(part(BOX, 0x2c2322, [0, 0.02, 0.1], [0.24, 0.22, 0.12]), part(BOX, IRON2, [0, 0.21, 0], [0.32, 0.06, 0.32])); m.lit.head = [...eyes(0xffb03a), part(BOX, 0xff7a1e, [0, 0.02, 0.165], [0.13, 0.03, 0.02])]; m.lit.body = [part(ROD, 0xff8a2d, [0, 0.62, 0.215], [0.12, 0.04, 0.12], [Math.PI / 2, 0, 0])]; m.armR.push(part(ROD, WOOD2, [0, -0.36, 0.2], [0.04, 1, 0.04], [Math.PI / 2, 0, 0]), part(BOX, IRON2, [0, -0.36, 0.7], [0.3, 0.3, 0.22])); m.lit.armR = [part(BOX, 0xff7a1e, [0, -0.36, 0.7], [0.31, 0.05, 0.23])]; m.armL.push(part(GEM, IRON2, [0, 0, 0], [0.17])); m.size = 1.95; }),
};
// The last one looks like whoever is playing.
const lookalike = cls => big(HEROES[cls](0x2a2733), m => { m.head[0] = part(BALL, 0x15121a, [0, 0.12, 0.03], [0.14]); m.lit.head = eyes(0xfff1b0, 0.17, 0.14, 0.055, 0.03); m.armL.push(part(new THREE.CylinderGeometry(0.06, 0.13, 0.2, 10), GOLD, [0, -0.48, 0])); m.size = 1.45; });

const weaponParts = (kind, tier, rarity) => {
  const metal = [0x8a8580, IRON, 0xa9b4c2, 0xc3cedd, 0xe8d28a, 0x9fd0ea, 0xd8a8f0][tier], wood = [0x8d6a45, WOOD, 0x6b4526, 0x4a2f1c, 0x35222a, 0x26303f, 0x2a1a33][tier], n = 1 + tier * 0.09, turn = [Math.PI / 2, 0, 0];
  const shine = rarity === 3 ? [part(GEM, 0xff9a3d, [0, -0.36, 0.08], [0.05])] : [];
  if (kind === 'axe') return { plain: [part(ROD, wood, [0, -0.36, 0.18], [0.025, 0.72 * n, 0.025], turn), part(BOX, metal, [0, -0.28, 0.46 * n], [0.03, 0.26 * n, 0.13 * n]), part(BOX, metal, [0, -0.13, 0.46 * n], [0.02, 0.07, 0.25 * n]), ...(tier > 2 ? [part(SPIKE, metal, [0, -0.36, 0.63 * n], [0.03, 0.18, 0.03], turn)] : [])], shine };
  if (kind === 'maul') return { plain: [part(ROD, wood, [0, -0.36, 0.2], [0.03, 0.86 * n, 0.03], turn), part(BOX, tier ? metal : wood, [0, -0.36, 0.56 * n], [0.19 * n, 0.36 * n, 0.19 * n]), part(BOX, tier ? wood : metal, [0, -0.36, 0.56 * n], [0.2 * n, 0.09, 0.2 * n]), ...(tier > 3 ? [-1, 1].map(i => part(SPIKE, metal, [0, -0.36 + i * 0.27 * n, 0.56 * n], [0.07, 0.16, 0.07], [i > 0 ? 0 : Math.PI, 0, 0])) : [])], shine };
  if (kind === 'crossbow') return { plain: [part(BOX, wood, [0, -0.36, 0.12], [0.06, 0.08, 0.62 * n]), part(BOX, wood, [0, -0.43, -0.14], [0.05, 0.14, 0.12]), ...[-1, 1].flatMap(i => [part(BOX, tier ? metal : wood, [i * 0.13 * n, -0.34, 0.36 * n], [0.27 * n, 0.045, 0.045], [0, i * 0.35, 0]), part(BOX, 0xe9dfc8, [i * 0.13 * n, -0.33, 0.2 * n], [0.3 * n, 0.012, 0.012], [0, -i * 0.42, 0])]), part(SPIKE, metal, [0, -0.3, 0.42 * n], [0.03, 0.14, 0.03], turn)], shine };
  if (kind === 'wand') return { plain: [part(ROD, wood, [0, -0.36, 0.2], [0.022, 0.5 * n, 0.022], turn), part(ROD, metal, [0, -0.36, 0.06], [0.034, 0.12, 0.034], turn), ...(tier > 1 ? [part(HOOP, metal, [0, -0.36, 0.44 * n], [0.075, 0.075, 0.09])] : [])], shine: [part(GEM, rarity === 3 ? 0xff9a3d : [0xd8d2c4, 0x9ad0ff, 0xb58aff, 0x8affc8, 0xfff1b0, 0x7ad0ff, 0xff8ae0][tier], [0, -0.36, 0.46 * n], [0.06])] };
  if (kind === 'bow') {
    const bend = [-2, -1, 0, 1, 2].map(i => part(BOX, i ? wood : 0x2a1f16, [0, -0.36 + i * 0.15 * n, 0.12 - i * i * 0.028], [0.03, 0.17 * n, 0.04], [-i * 0.33, 0, 0]));
    return { plain: [...bend, part(BOX, 0xe9dfc8, [0, -0.36, 0.0], [0.008, 0.6 * n, 0.008]), ...(tier > 2 ? [part(BOX, metal, [0, -0.36, 0.125], [0.045, 0.1, 0.05])] : [])], shine };
  }
  return { plain: [part(ROD, wood, [0, -0.3, 0.08], [0.028, 1.15 * n, 0.028], [0.12, 0, 0]), ...(tier ? [part(HOOP, metal, [0, 0.32 * n, 0.15], [0.09, 0.09, 0.09])] : [part(SPIKE, 0xc7a64a, [0, -0.86, 0.02], [0.1, 0.24, 0.1])])], shine: [part(GEM, rarity === 3 ? 0xff9a3d : [0xd8d2c4, 0x9ad0ff, 0xb58aff, 0x8affc8, 0xfff1b0, 0x7ad0ff, 0xff8ae0][tier], [0, tier ? 0.32 * n : 0.3, 0.15], [0.055])] };
};

const built = new Map();
// `key` names a model that is always the same, so that its shapes are made once.
function makeRig(key, model) {
  if (!built.has(key)) {
    const m = model(), joints = {};
    for (const j of ['body', 'head', 'armL', 'armR', 'legL', 'legR', 'tail']) {
      if (!m[j]?.length && !m.lit[j]?.length) continue;
      joints[j] = { plain: m[j]?.length ? THREE.mergeGeometries(m[j]) : null, lit: m.lit[j]?.length ? THREE.mergeGeometries(m.lit[j]) : null, at: m.at[j] ?? [0, 0, 0] };
    }
    built.set(key, { joints, size: m.size ?? 1, lean: m.lean ?? 0, reach: m.reach ?? 0, floats: m.floats });
  }
  const { joints, ...rest } = built.get(key), rig = { ...rest, root: new THREE.Group(), hull: new THREE.Group(), skins: [], phase: Math.random() * 6 };
  for (const [name, j] of Object.entries(joints)) {
    const joint = rig[name] = new THREE.Group();
    joint.position.set(...j.at);
    if (j.plain) { const mesh = new THREE.Mesh(j.plain, MATTER.plain); mesh.castShadow = true; joint.add(mesh); rig.skins.push(mesh); }
    if (j.lit) joint.add(new THREE.Mesh(j.lit, MATTER.glow));
    rig.hull.add(joint);
  }
  rig.root.add(rig.hull);
  rig.hull.scale.setScalar(rig.size);
  return rig;
}
function heldWeapon(item) {
  const key = `weapon ${item.kind} ${item.tier} ${item.rarity === 3}`;
  if (!built.has(key)) { const w = weaponParts(item.kind, item.tier, item.rarity); built.set(key, { plain: THREE.mergeGeometries(w.plain), shine: w.shine.length ? THREE.mergeGeometries(w.shine) : null }); }
  const { plain, shine } = built.get(key), g = new THREE.Group(), mesh = new THREE.Mesh(plain, MATTER.plain);
  mesh.castShadow = true;
  g.add(mesh);
  if (shine) g.add(new THREE.Mesh(shine, MATTER.glow));
  // Larger than life, about the hand, so that it can be made out from above.
  g.scale.setScalar(1.35);
  g.position.y = 0.36 * 0.35;
  return g;
}

// ---- floors ----
// ground and wall colours, the colour of the pools, and the light of the place.
const THEMES = {
  [-1]: { ground: 0x5d6b45, wall: 0x4d4a55, top: 0x5b5866, pool: 0x223344, dark: 0x0d1220, sky: 0xaab8e8, soil: 0x2a2f3a, hemi: 1.15, sun: 1.5, sunColor: 0xb9c8ff, lamp: 0xffc88a, torch: 0xffa24d },
  0: { ground: 0x6d6a72, wall: 0x5b5866, top: 0x34323e, pool: 0x223344, dark: 0x08080d, sky: 0x9aa0c8, soil: 0x2c2838, hemi: 0.75, sun: 1.0, sunColor: 0xaebcff, lamp: 0xffc07a, torch: 0xff9a45 },
  1: { ground: 0x5a7070, wall: 0x46605f, top: 0x263a3c, pool: 0x1d6f78, dark: 0x050c0e, sky: 0x88c8c8, soil: 0x1c3034, hemi: 0.8, sun: 0.95, sunColor: 0x9fe6e0, lamp: 0xffcf92, torch: 0x6fe8d0 },
  2: { ground: 0x6b5a42, wall: 0x5a4531, top: 0x33281d, pool: 0x3a5a2a, dark: 0x0a0806, sky: 0xb0b88a, soil: 0x2f2418, hemi: 0.8, sun: 0.95, sunColor: 0xd8e6a8, lamp: 0xffcb8a, torch: 0xc8ff7a },
  3: { ground: 0x7f98aa, wall: 0x6f8fa8, top: 0x3a5268, pool: 0x2a5f8a, dark: 0x060a10, sky: 0xb8dcf8, soil: 0x24384c, hemi: 0.8, sun: 0.95, sunColor: 0xc8ecff, lamp: 0xffd2a0, torch: 0x8ad8ff },
  4: { ground: 0x5b4a48, wall: 0x4d3c3b, top: 0x2a2021, pool: 0xff6a1e, dark: 0x0c0504, sky: 0xd89a80, soil: 0x3a1a10, hemi: 0.75, sun: 0.95, sunColor: 0xffc0a0, lamp: 0xffd09a, torch: 0xff7a2d },
  5: { ground: 0x6e4f38, wall: 0x6a4630, top: 0x2f2019, pool: 0x223344, dark: 0x080508, sky: 0xc0a8d0, soil: 0x33222e, hemi: 0.75, sun: 0.95, sunColor: 0xf0d8c0, lamp: 0xffce96, torch: 0xc89aff },
  6: { ground: 0x6a6048, wall: 0x7a5f34, top: 0x3a2f20, pool: 0x0a0d14, dark: 0x040507, sky: 0xa8c0c8, soil: 0x2a2c24, hemi: 0.75, sun: 1.0, sunColor: 0xe0e8d8, lamp: 0xffd79a, torch: 0xffc85a },
  7: { ground: 0x57526e, wall: 0x7a6334, top: 0x33293f, pool: 0x223344, dark: 0x07050c, sky: 0xa79ad8, soil: 0x2a2038, hemi: 0.75, sun: 1.0, sunColor: 0xd0c0ff, lamp: 0xffd79a, torch: 0xffd76a },
};
// Small things strewn about that nobody bumps into.
const LITTER = {
  0: [() => [part(BALL, BONE, [0, 0.07, 0], [0.08]), part(ROD, BONE2, [0.14, 0.03, 0.05], [0.02, 0.22, 0.02], [Math.PI / 2, 0, 0.8])], () => [part(BOX, 0x7a7782, [0, 0.05, 0], [0.24, 0.1, 0.17]), part(BOX, 0x6a6772, [0.2, 0.03, 0.12], [0.11, 0.07, 0.1])]],
  1: [() => [part(SPIKE, 0x3f8f5c, [0, 0.16, 0], [0.03, 0.32, 0.03]), part(SPIKE, 0x357a50, [0.07, 0.12, 0.04], [0.03, 0.24, 0.03], [0, 0, -0.3]), part(SPIKE, 0x4aa06a, [-0.06, 0.1, 0.05], [0.03, 0.2, 0.03], [0.2, 0, 0.3])], () => [part(BALL, 0x6b8583, [0, 0.03, 0], [0.18, 0.07, 0.14]), part(BALL, 0x5a7573, [0.18, 0.02, 0.1], [0.09, 0.05, 0.08])]],
  2: [() => [part(ROD, 0xe5d9bd, [0, 0.09, 0], [0.03, 0.18, 0.03]), part(DOME, 0xd0603a, [0, 0.16, 0], [0.12, 0.1, 0.12]), part(ROD, 0xe5d9bd, [0.13, 0.05, 0.05], [0.02, 0.1, 0.02]), part(DOME, 0xb1457a, [0.13, 0.09, 0.05], [0.07])], () => [part(ROD, 0x4a3823, [0, 0.03, 0], [0.04, 0.7, 0.04], [Math.PI / 2, 0, 0.5]), part(ROD, 0x54412a, [0.1, 0.03, 0.1], [0.03, 0.5, 0.03], [Math.PI / 2, 0, -0.6])]],
  3: [() => [part(GEM, 0xbfe6f8, [0, 0.1, 0], [0.09, 0.2, 0.09], [0, 0, 0.2]), part(GEM, 0x9fd4ee, [0.13, 0.06, 0.05], [0.06, 0.13, 0.06], [0, 0, -0.3])], () => [part(BALL, 0xe4eff6, [0, 0.01, 0], [0.26, 0.08, 0.2]), part(BALL, 0xeef6fa, [0.2, 0, 0.12], [0.14, 0.06, 0.12])]],
  4: [() => [part(GEM, 0x3a3032, [0, 0.07, 0], [0.13, 0.09, 0.12]), part(GEM, 0x463a3b, [0.16, 0.04, 0.05], [0.07])], () => [part(BOX, 0x6e4a2a, [0, 0.07, 0], [0.1, 0.12, 0.34]), part(BOX, 0x8a5f34, [0.12, 0.06, 0.02], [0.09, 0.1, 0.3])]],
  5: [() => [part(BOX, 0x7a2f2f, [0, 0.04, 0], [0.26, 0.07, 0.19]), part(BOX, 0x2f5d62, [0.03, 0.11, 0.01], [0.24, 0.07, 0.17], [0, 0.4, 0]), part(BOX, 0xc9a34a, [0, 0.17, 0], [0.2, 0.05, 0.15], [0, -0.3, 0])], () => [part(BOX, 0xf0e6c8, [0, 0.012, 0], [0.19, 0.01, 0.25]), part(BOX, 0xe2d4ae, [0.15, 0.016, 0.1], [0.19, 0.01, 0.25], [0, 0.7, 0])]],
  6: [() => [part(ROD, 0xb08a3c, [0, 0.05, 0], [0.17, 0.05, 0.17]), ...[0, 1, 2, 3, 4, 5].map(i => part(BOX, 0x8a6a2c, [Math.cos(i * 1.047) * 0.18, 0.05, Math.sin(i * 1.047) * 0.18], [0.07, 0.05, 0.07], [0, -i * 1.047, 0]))], () => [part(HOOP, 0x7d7a86, [0, 0.03, 0], [0.1, 0.1, 0.2], [Math.PI / 2, 0, 0]), part(ROD, 0x8d8a96, [0.17, 0.03, 0.03], [0.025, 0.22, 0.025], [Math.PI / 2, 0, 0.7])]],
  7: [() => [part(new THREE.CylinderGeometry(0.05, 0.12, 0.16, 10), 0xb08a3c, [0, 0.07, 0], [1], [0.5, 0, 0.4])], () => [part(HOOP, 0x6e5f4a, [0, 0.03, 0], [0.13, 0.13, 0.2], [Math.PI / 2, 0, 0]), part(HOOP, 0x7d6d55, [0.02, 0.07, 0.02], [0.11, 0.11, 0.2], [Math.PI / 2, 0, 0])]],
};
const mergedMesh = (plain, lit) => {
  const g = new THREE.Group();
  if (plain.length) { const m = new THREE.Mesh(THREE.mergeGeometries(plain), MATTER.plain); m.castShadow = m.receiveShadow = true; g.add(m); }
  if (lit?.length) g.add(new THREE.Mesh(THREE.mergeGeometries(lit), MATTER.glow));
  return g;
};
const THINGS = {
  urn: () => mergedMesh([part(BALL, 0x9a5f3e, [0, 0.2, 0], [0.18, 0.2, 0.18]), part(ROD, 0x7d4a30, [0, 0.4, 0], [0.09, 0.08, 0.09]), part(ROD, 0xb87850, [0, 0.45, 0], [0.12, 0.03, 0.12]), part(ROD, 0xd9a05a, [0, 0.24, 0], [0.183, 0.04, 0.183])]),
  chest: open => mergedMesh([part(BOX, WOOD, [0, 0.17, 0], [0.62, 0.32, 0.4]), part(BOX, GOLD, [0, 0.17, 0], [0.09, 0.34, 0.42]), part(BOX, IRON2, [0.27, 0.17, 0], [0.07, 0.335, 0.415]), part(BOX, IRON2, [-0.27, 0.17, 0], [0.07, 0.335, 0.415]), ...(open ? [part(BOX, DARK, [0, 0.325, 0], [0.54, 0.02, 0.32]), part(BOX, WOOD2, [0, 0.5, -0.24], [0.62, 0.36, 0.09], [-0.25, 0, 0])] : [part(BOX, WOOD2, [0, 0.38, 0], [0.64, 0.12, 0.42]), part(BOX, GOLD, [0, 0.38, 0], [0.1, 0.13, 0.44])])]),
  shrine: (color, used) => mergedMesh([part(ROD, 0x7a7782, [0, 0.08, 0], [0.42, 0.16, 0.42]), part(ROD, 0x8d8a96, [0, 0.42, 0], [0.16, 0.6, 0.16]), part(ROD, 0x9a97a3, [0, 0.74, 0], [0.27, 0.07, 0.27])], used ? [] : [part(GEM, color, [0, 1.02, 0], [0.18])]),
  way: () => mergedMesh([part(ROD, 0x55606e, [0, 0.03, 0], [0.72, 0.06, 0.72]), ...[0, 1, 2, 3, 4].map(i => part(BOX, 0x7b8896, [Math.cos(i * 1.257) * 0.62, 0.2, Math.sin(i * 1.257) * 0.62], [0.13, 0.36, 0.13], [0, -i * 1.257, 0]))], [part(HOOP, 0x7ad0ff, [0, 0.07, 0], [0.46, 0.46, 0.2], [Math.PI / 2, 0, 0]), part(HOOP, 0xc8f0ff, [0, 0.075, 0], [0.22, 0.22, 0.2], [Math.PI / 2, 0, 0])]),
  down: () => mergedMesh([...[0, 1, 2, 3].map(i => part(BOX, [0x8d8a96, 0x6d6a76, 0x4d4a56, 0x2d2a36][i], [0, 0.05 - i * 0.012, -0.36 + i * 0.24], [1.1 - i * 0.08, 0.1, 0.24])), part(BOX, 0x9a97a3, [0.62, 0.22, 0], [0.14, 0.44, 1.1]), part(BOX, 0x9a97a3, [-0.62, 0.22, 0], [0.14, 0.44, 1.1])], [part(BALL, 0xffc34d, [0.62, 0.52, 0.45], [0.07]), part(BALL, 0xffc34d, [-0.62, 0.52, 0.45], [0.07])]),
  up: () => mergedMesh([...[0, 1, 2, 3].map(i => part(BOX, [0x6d6a76, 0x7d7a86, 0x8d8a96, 0xa19eaa][i], [0, 0.06 + i * 0.12, 0.36 - i * 0.24], [1, 0.12 + i * 0.24, 0.24]))], [part(BALL, 0xa8d0ff, [0, 0.72, -0.36], [0.08])]),
  crack: () => mergedMesh([part(GEM, 0x4d4a55, [1.3, 0.2, 0], [0.5, 0.35, 0.6]), part(GEM, 0x5b5866, [-1.25, 0.22, 0.2], [0.45, 0.4, 0.5]), part(GEM, 0x55525f, [0.6, 0.15, -0.9], [0.5, 0.3, 0.3]), part(GEM, 0x4d4a55, [-0.6, 0.2, -0.95], [0.5, 0.45, 0.35]), part(ROD, 0x0a0810, [0, 0.02, 0], [1.05, 0.05, 0.85]), ...[0, 1, 2].map(i => part(BOX, [0x7d7a86, 0x5d5a66, 0x3d3a46][i], [0, 0.06 - i * 0.01, 0.62 - i * 0.26], [0.9 - i * 0.12, 0.06, 0.24]))], [part(ROD, 0x6a4ab0, [0, 0.05, -0.25], [0.35, 0.02, 0.22])]),
  portal: () => { const g = mergedMesh([], [part(HOOP, 0x9fd8ff, [0, 0.75, 0], [0.42, 0.68, 0.5])]); put(g, BALL, new THREE.MeshBasicMaterial({ color: 0x4a8fe0, transparent: true, opacity: 0.6, depthWrite: false }), [0, 0.75, 0], [0.38, 0.63, 0.05]); return g; },
  stash: () => { const g = THINGS.chest(false); g.scale.setScalar(1.35); return g; },
  fire: () => mergedMesh([0, 1, 2].map(i => part(ROD, WOOD2, [0, 0.08, 0], [0.06, 0.7, 0.06], [Math.PI / 2, 0, i * 1.05])).concat([0, 1, 2, 3, 4, 5, 6].map(i => part(GEM, 0x6d6a76, [Math.cos(i * 0.9) * 0.45, 0.06, Math.sin(i * 0.9) * 0.45], [0.12]))), [part(SPIKE, 0xff8a2d, [0, 0.36, 0], [0.2, 0.6, 0.2]), part(SPIKE, 0xffc34d, [0.05, 0.28, 0.05], [0.13, 0.42, 0.13]), part(SPIKE, 0xfff1b0, [0, 0.2, 0.06], [0.07, 0.24, 0.07])]),
  lamp: used => mergedMesh([part(ROD, 0x5b4a28, [0, 0.04, 0], [0.24, 0.08, 0.24]), part(ROD, 0x8a6a2c, [0, 0.55, 0], [0.035, 1, 0.035]), part(new THREE.CylinderGeometry(0.1, 0.24, 0.2, 10), used ? 0xe8c04a : 0x3f5a4a, [0, 1.14, 0])], used ? [part(BALL, 0xfff1b0, [0, 1.02, 0], [0.12]), part(ROD, 0xffe9a0, [0, 0.02, 0], [0.75, 0.01, 0.75])] : []),
  lost: () => mergedMesh([part(ROD, 0x5b5866, [0, 0.02, 0], [0.1, 0.04, 0.1])]),
  gong: used => mergedMesh([part(ROD, 0x5b5866, [0, 0.06, 0], [0.5, 0.12, 0.5]), part(BOX, WOOD2, [-0.36, 0.62, 0], [0.09, 1.1, 0.09]), part(BOX, WOOD2, [0.36, 0.62, 0], [0.09, 1.1, 0.09]), part(BOX, WOOD, [0, 1.18, 0], [0.92, 0.1, 0.13]), ...(used ? [part(pipe(0.13, 0.24), 0x7a6334, [0.1, 0.2, 0.14], [1, 0.3, 1], [1.3, 0, 0.5])] : [part(pipe(0.12, 0.24), 0xc79a45, [0, 0.9, 0], [1, 0.34, 1]), part(ROD, 0x8a6a2c, [0, 0.73, 0], [0.26, 0.04, 0.26]), part(ROD, 0x7d6d55, [0, 0.5, 0], [0.015, 0.42, 0.015])])], used ? [] : [part(BALL, 0xffe9a0, [0, 0.7, 0], [0.05])]),
  torch: color => mergedMesh([part(ROD, WOOD2, [0, 0.72, 0.08], [0.03, 0.34, 0.03], [0.4, 0, 0]), part(ROD, IRON2, [0, 0.86, 0.14], [0.06, 0.07, 0.06])], [part(SPIKE, color, [0, 1, 0.15], [0.07, 0.24, 0.07])]),
};
const PERSONS = {
  hobb: () => big(human({ skin: 0xb87850, cloth: 0x6b5a4a, trim: WOOD2, w: 1.45 }), m => { m.body.push(part(BOX, 0x3a2a1c, [0, 0.52, 0.17], [0.34, 0.5, 0.03])); m.head.push(part(BOX, 0x8a8580, [0, 0.02, 0.09], [0.2, 0.16, 0.12])); m.armR.push(part(ROD, WOOD, [0, -0.36, 0.1], [0.025, 0.5, 0.025], [Math.PI / 2, 0, 0]), part(BOX, IRON2, [0, -0.36, 0.33], [0.1, 0.2, 0.1])); }),
  nell: () => big(human({ skin: 0x9a6a48, cloth: 0xc27a2c, trim: 0x2f5d62, skirt: 0x2f5d62 }), m => { m.body.push(part(BOX, WOOD, [0, 0.72, -0.27], [0.44, 0.5, 0.26]), part(ROD, 0xb8433a, [0, 1.02, -0.27], [0.1, 0.46, 0.1], [0, 0, Math.PI / 2])); m.head.push(part(BALL, 0xb8433a, [0, 0.18, -0.02], [0.17, 0.13, 0.17])); }),
  maud: () => big(human({ skin: 0xe2b592, cloth: 0x3a3f55, trim: 0xe9dfc8, skirt: 0x343950 }), m => { m.head.push(part(BALL, 0x3a3f55, [0, 0.16, -0.04], [0.18, 0.18, 0.17])); m.head[0] = part(BALL, 0xe2b592, [0, 0.12, 0.05], [0.13]); m.body.push(part(BOX, 0xe9dfc8, [0, 0.79, 0.05], [0.26, 0.08, 0.22])); m.armL.push(part(ROD, IRON2, [0, -0.44, 0.04], [0.015, 0.14, 0.015])); m.lit.armL = [part(BALL, 0xffd76a, [0, -0.55, 0.04], [0.075])]; }),
};
// Those who are found below, and move in once they are saved.
Object.assign(PERSONS, {
  wat: () => big(human({ skin: 0xd99a78, cloth: 0x8a5f34, trim: 0xe9dfc8, w: 1.5 }), m => { m.body.push(part(BOX, 0xe9dfc8, [0, 0.56, 0.18], [0.36, 0.42, 0.03])); m.head.push(part(BALL, 0xb8622c, [0, 0.03, 0.08], [0.13, 0.11, 0.1]), part(DOME, 0x5b7a3a, [0, 0.19, 0], [0.16, 0.1, 0.16])); m.armR.push(part(ROD, 0x8a6a45, [0, -0.38, 0.12], [0.08, 0.16, 0.08]), part(ROD, 0xf4ecd4, [0, -0.28, 0.12], [0.075, 0.05, 0.075])); }),
  ida: () => big(human({ skin: 0xf0c8a0, cloth: 0xb1457a, trim: 0xffd24a, skirt: 0x7a3a5c, w: 0.85 }), m => { m.head.push(part(BALL, 0x5a3320, [0, 0.18, -0.04], [0.16, 0.13, 0.15]), part(BALL, 0x5a3320, [0.16, 0.08, -0.05], [0.06, 0.14, 0.06]), part(BALL, 0x5a3320, [-0.16, 0.08, -0.05], [0.06, 0.14, 0.06])); m.armL.push(part(BALL, 0xd98a3a, [0, -0.32, 0.14], [0.11, 0.1, 0.16]), part(BALL, 0xd98a3a, [0, -0.24, 0.27], [0.08]), part(SPIKE, 0xd98a3a, [0.04, -0.15, 0.27], [0.025, 0.06, 0.02]), part(SPIKE, 0xd98a3a, [-0.04, -0.15, 0.27], [0.025, 0.06, 0.02])); m.size = 0.92; }),
  agnes: () => big(human({ skin: 0xd8c8c8, cloth: 0x3a5a7a, trim: 0xd8eef8, skirt: 0x2f4a66 }), m => { m.head.push(part(BALL, 0xe6e6ee, [0, 0.19, -0.03], [0.16, 0.12, 0.15]), part(BALL, 0xe6e6ee, [0, 0.33, -0.05], [0.08]), part(HOOP, 0xc9a34a, [0.055, 0.14, 0.14], [0.05, 0.05, 0.1])); m.body.push(part(ROD, 0xf4f8fa, [0, 0.82, 0], [0.24, 0.1, 0.2]), part(GEM, 0xff7a4d, [0, 0.72, 0.15], [0.05])); m.armR.push(part(BOX, 0x8a5f34, [0, -0.44, 0.05], [0.12, 0.18, 0.26])); }),
  cuthbert: () => big(human({ skin: 0xc49a70, cloth: 0x4a6a4a, trim: 0x2f4630, w: 0.9, thin: true }), m => { m.head.push(part(BALL, 0xd8d2c4, [0, 0.02, 0.07], [0.1, 0.12, 0.08]), part(BALL, 0xd8d2c4, [0.13, 0.12, -0.02], [0.05, 0.08, 0.08]), part(BALL, 0xd8d2c4, [-0.13, 0.12, -0.02], [0.05, 0.08, 0.08]), part(HOOP, 0x2a2733, [0.06, 0.14, 0.14], [0.055, 0.055, 0.1]), part(HOOP, 0x2a2733, [-0.06, 0.14, 0.14], [0.055, 0.055, 0.1])); m.armL.push(part(BOX, 0x7a2f2f, [0.02, -0.26, 0.06], [0.08, 0.26, 0.2])); m.lit.armR = [part(GEM, 0xff6a8a, [0, -0.42, 0.04], [0.06])]; m.size = 1.08; }),
});
// What stands round somebody who is lost.
const TASKS = {
  cage: () => mergedMesh([part(BOX, IRON2, [0, 0.03, 0], [1.1, 0.06, 1.1]), part(BOX, IRON2, [0, 1.62, 0], [1.1, 0.07, 1.1]), part(HOOP, IRON2, [0, 1.76, 0], [0.12, 0.12, 0.3]), ...[-2, -1, 0, 1, 2].flatMap(i => [[i * 0.25, 0.5], [i * 0.25, -0.5], [0.5, i * 0.25], [-0.5, i * 0.25]]).map(([x, z]) => part(ROD, 0x5b6270, [x, 0.82, z], [0.022, 1.6, 0.022]))], [part(BOX, 0xffc34d, [0.12, 0.8, 0.53], [0.1, 0.12, 0.03])]),
  walk: () => mergedMesh([part(ROD, IRON2, [0.42, 0.04, 0.2], [0.1, 0.06, 0.1])], [part(BALL, 0xffd76a, [0.42, 0.18, 0.2], [0.09])]),
  thaw: () => { const m = mergedMesh([part(GEM, 0xe4eff6, [0.5, 0.1, 0.4], [0.25, 0.16, 0.2]), part(GEM, 0xe4eff6, [-0.55, 0.1, 0.25], [0.22, 0.14, 0.2])]); put(m, BOX, new THREE.MeshLambertMaterial({ color: 0x9fdcff, transparent: true, opacity: 0.55, depthWrite: false }), [0, 0.8, 0], [0.95, 1.65, 0.75], [0, 0.2, 0]); return m; },
  lamps: () => mergedMesh([part(BOX, 0x5f3d2a, [0, 0.12, 0.42], [0.7, 0.24, 0.3]), part(BOX, 0x7a2f2f, [-0.15, 0.27, 0.42], [0.26, 0.07, 0.2]), part(BOX, 0x2f5d62, [0.2, 0.28, 0.42], [0.22, 0.09, 0.2])]),
};
// What stands at the back of each boss's hall, on a patch three wide.
const pipe = (top, bottom) => new THREE.CylinderGeometry(top, bottom, 1, 12);
const RELICS = {
  // An angel over an open grave.
  0: () => [[part(BOX, 0x5b5866, [0, 0.2, 0], [2.6, 0.4, 2.6]), part(BOX, 0x6d6a76, [0, 0.6, 0], [1.3, 0.5, 1.3]), part(pipe(0.24, 0.5), 0x9a97a3, [0, 1.55, 0], [1, 1.5, 1]), part(BALL, 0x9a97a3, [0, 2.5, 0], [0.24]),
    part(BOX, 0x85828e, [0.62, 2.05, -0.3], [0.9, 1.3, 0.1], [0, 0.35, -0.5]), part(BOX, 0x85828e, [-0.62, 2.05, -0.3], [0.9, 1.3, 0.1], [0, -0.35, 0.5]), part(BOX, 0x9a97a3, [0, 1.95, 0.32], [0.5, 0.14, 0.4]),
    ...[-1, 1].flatMap(x => [-1, 1].map(z => part(ROD, 0xe8d6a0, [x * 1.05, 0.52, z * 1.05], [0.07, 0.25 + (x + z) * 0.03, 0.07])))],
  [-1, 1].flatMap(x => [-1, 1].map(z => part(SPIKE, 0xffc34d, [x * 1.05, 0.74 + (x + z) * 0.015, z * 1.05], [0.05, 0.18, 0.05])))],
  // The sluice wheel.
  1: () => [[part(BOX, 0x46605f, [0, 0.35, 0], [2.7, 0.7, 2.7]), part(BOX, 0x3a5251, [-0.9, 1.5, 0], [0.4, 1.8, 0.5]), part(BOX, 0x3a5251, [0.9, 1.5, 0], [0.4, 1.8, 0.5]), part(HOOP, 0x8a5f3a, [0, 1.7, 0.3], [0.95, 0.95, 1.4]), ...[0, 1, 2].map(i => part(BOX, 0x6e4a2a, [0, 1.7, 0.3], [1.8, 0.12, 0.12], [0, 0, i * 1.047])), part(ROD, IRON2, [0, 1.7, 0.2], [0.17, 0.5, 0.17], [Math.PI / 2, 0, 0]), part(BALL, 0x3f8f5c, [0.8, 0.75, 1], [0.4, 0.16, 0.3]), part(BALL, 0x357a50, [-0.95, 2.4, 0.1], [0.35, 0.12, 0.35])],
  [part(BOX, 0x6fe8d0, [0, 0.45, 1.36], [1.3, 0.12, 0.02]), part(BOX, 0x6fe8d0, [1.36, 0.45, 0], [0.02, 0.12, 1.3])]],
  // A stump older than the village.
  2: () => [[part(pipe(0.95, 1.4), 0x5a4531, [0, 0.8, 0], [1, 1.6, 1]), part(ROD, 0xa58a5e, [0, 1.6, 0], [0.88, 0.05, 0.88]), part(ROD, 0x86693f, [0, 1.62, 0], [0.5, 0.05, 0.5]), ...[0, 1, 2, 3, 4, 5].map(i => part(SPIKE, 0x4a3823, [Math.cos(i * 1.05) * 1.15, 0.2, Math.sin(i * 1.05) * 1.15], [0.28, 1.3, 0.28], [Math.sin(i * 1.05) * 1.25, 0, -Math.cos(i * 1.05) * 1.25])),
    ...[[0.3, 1.63, 0.2, 0.36], [-0.35, 1.63, 0.35, 0.26], [0, 1.63, -0.35, 0.3]].flatMap(([x, y, z, r], i) => [part(ROD, 0xe5d9bd, [x, y + r, z], [r * 0.28, r * 2, r * 0.28]), part(DOME, [0xb1457a, 0xd0603a, 0xb1457a][i], [x, y + r * 1.8, z], [r, r * 0.8, r])])],
  [[0.45, 2.45, 0.38], [0.2, 2.5, 0.42], [-0.25, 2.2, 0.52], [1.02, 1.1, 0.5], [0.6, 0.9, 1.02], [0.9, 0.6, 0.85]].map(p => part(BALL, 0xc8ff8a, p, [0.06]))],
  // A block of winter, with somebody in it.
  3: () => [[part(BOX, 0x6e4a2a, [0, 0.12, 0], [2.6, 0.24, 2.6]), part(BOX, 0xc9b26a, [0, 0.27, 0], [2.3, 0.1, 2.3]), part(BOX, 0x9fd0ea, [0, 1.35, 0], [1.5, 2.1, 1.1]), part(BOX, 0xbfe6f8, [0.95, 0.6, 0.3], [0.6, 0.6, 0.6], [0, 0.4, 0]), part(BOX, 0xbfe6f8, [-0.95, 0.55, 0.35], [0.5, 0.5, 0.6], [0, -0.3, 0]), part(BOX, 0x3a5268, [0, 1.15, 0.56], [0.42, 1.1, 0.02]), part(BALL, 0x3a5268, [0, 1.95, 0.55], [0.2, 0.23, 0.03]), part(BALL, 0xeef6fa, [0, 2.42, 0], [0.8, 0.12, 0.6])],
  [part(BALL, 0xd8f6ff, [0.07, 1.98, 0.585], [0.03]), part(BALL, 0xd8f6ff, [-0.07, 1.98, 0.585], [0.03]), part(BOX, 0xd8f6ff, [0.755, 1.4, 0], [0.01, 1.5, 0.05]), part(BOX, 0xd8f6ff, [0.6, 1.5, 0.555], [0.04, 1.3, 0.01], [0, 0, 0.2])]],
  // The furnace that the bell was cast in.
  4: () => [[part(pipe(0.95, 1.3), 0x4d3c3b, [0, 1, 0], [1, 2, 1]), part(pipe(0.45, 0.85), 0x3a2d2c, [0, 2.4, 0], [1, 0.9, 1]), part(ROD, IRON2, [0, 1.95, 0], [1.05, 0.14, 1.05]), part(ROD, IRON2, [0, 0.35, 0], [1.33, 0.14, 1.33]), part(BOX, IRON2, [0, 0.95, 1.08], [1, 0.95, 0.2]), part(BOX, IRON2, [1.08, 0.95, 0], [0.2, 0.95, 1])],
  [part(BOX, 0xff7a1e, [0, 0.92, 1.19], [0.7, 0.65, 0.02]), part(BOX, 0xffc34d, [0, 0.75, 1.2], [0.5, 0.25, 0.02]), part(BOX, 0xff7a1e, [1.19, 0.92, 0], [0.02, 0.65, 0.7]), part(BOX, 0xffc34d, [1.2, 0.75, 0], [0.02, 0.25, 0.5]), part(ROD, 0xff8a2d, [0, 2.86, 0], [0.4, 0.02, 0.4])]],
  // The parish register, open at today.
  5: () => [[part(BOX, 0x4a2f22, [0, 0.15, 0], [2.6, 0.3, 2.6]), part(BOX, 0x5f3d2a, [0, 0.8, -0.1], [0.7, 1.1, 0.6]), part(BOX, 0x7a2f2f, [0, 1.62, 0.1], [2.5, 0.1, 1.7], [0.55, 0, 0]), part(BOX, 0xf0e6c8, [0.58, 1.74, 0.1], [1.1, 0.14, 1.5], [0.55, 0, 0.06]), part(BOX, 0xf0e6c8, [-0.58, 1.74, 0.1], [1.1, 0.14, 1.5], [0.55, 0, -0.06]), ...[-1, 1].flatMap(x => [0, 1, 2, 3, 4].map(i => part(BOX, 0x4a4058, [x * 0.58, 2.05 - i * 0.135, -0.27 + i * 0.22], [0.8 - (i % 2) * 0.2, 0.02, 0.05], [0.55, 0, 0]))), ...[-1, 1].map(x => part(ROD, 0xe8d6a0, [x * 1.1, 0.6, 1], [0.08, 0.6, 0.08]))],
  [...[-1, 1].map(x => part(SPIKE, 0xc89aff, [x * 1.1, 1.02, 1], [0.06, 0.24, 0.06])), part(BOX, 0xd8b0ff, [0.5, 1.5, 0.62], [0.6, 0.025, 0.06], [0.55, 0, 0])]],
  // The clock that turns it all.
  6: () => [[part(BOX, 0x4a3a22, [0, 0.3, 0], [2.5, 0.6, 1.5]), part(BOX, 0x5f4a2a, [0, 1.6, -0.1], [1.9, 2.2, 0.9]), part(ROD, 0xb08a3c, [0, 2.1, 0.4], [1.2, 0.12, 1.2], [Math.PI / 2, 0, 0]), part(ROD, 0xf4ecd4, [0, 2.1, 0.45], [1.05, 0.1, 1.05], [Math.PI / 2, 0, 0]), ...[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(i => part(BOX, 0x2a2733, [Math.sin(i * 0.5236) * 0.88, 2.1 + Math.cos(i * 0.5236) * 0.88, 0.51], [0.06, i % 3 ? 0.14 : 0.24, 0.02], [0, 0, -i * 0.5236])), part(ROD, 0x8a6a2c, [1.15, 0.85, 0.6], [0.5, 0.12, 0.5], [Math.PI / 2, 0, 0]), ...[0, 1, 2, 3, 4, 5, 6, 7].map(i => part(BOX, 0x8a6a2c, [1.15 + Math.cos(i * 0.785) * 0.54, 0.85 + Math.sin(i * 0.785) * 0.54, 0.6], [0.16, 0.16, 0.12], [0, 0, i * 0.785]))],
  [part(BOX, 0xffc85a, [0, 2.45, 0.53], [0.07, 0.75, 0.02]), part(BOX, 0xffc85a, [-0.17, 2.28, 0.53], [0.06, 0.52, 0.02], [0, 0, 0.75]), part(BALL, 0xffe9a0, [0, 2.1, 0.53], [0.08])]],
  // The bell itself, cracked.
  7: () => [[part(BOX, 0x54381f, [-1.25, 1.7, 0], [0.28, 3.4, 0.28]), part(BOX, 0x54381f, [1.25, 1.7, 0], [0.28, 3.4, 0.28]), part(BOX, 0x6b4526, [0, 3.35, 0], [3, 0.3, 0.36]), part(pipe(0.55, 0.8), 0xb08a3c, [0, 2.1, 0], [1, 1.2, 1]), part(pipe(0.8, 1.1), 0xb08a3c, [0, 1.3, 0], [1, 0.45, 1]), part(ROD, 0x8a6a2c, [0, 1.06, 0], [1.13, 0.1, 1.13]), part(DOME, 0xb08a3c, [0, 2.68, 0], [0.55, 0.35, 0.55]), part(ROD, 0x7d6d55, [0, 0.55, 0], [0.04, 1.1, 0.04]), part(HOOP, 0x7d6d55, [0, 0.05, 0.1], [0.3, 0.3, 0.4], [Math.PI / 2, 0, 0])],
  [part(BOX, 0xffe9a0, [0.25, 1.35, 1.02], [0.05, 0.5, 0.02], [0.3, 0, 0.3]), part(BOX, 0xffe9a0, [0.2, 1.8, 0.79], [0.04, 0.55, 0.02], [0.2, 0, -0.35])]],
};
// Two shelves of books, one cell wide, against a wall behind them.
const booksModel = () => [0.32, 0.78].flatMap((y, k) => {
  const out = [part(BOX, 0x3a2418, [0, y - 0.21, 0.04], [1, 0.05, 0.12])];
  for (let i = 0, x = -0.46; x < 0.42; i++) {
    const w = 0.07 + ((i * 7 + k * 3) % 4) * 0.018, h = 0.26 + ((i * 5 + k * 2) % 4) * 0.035;
    if ((i + k * 4) % 7 !== 5) out.push(part(BOX, [0x7a2f2f, 0x2f5d62, 0xc9a34a, 0x4a3a6a, 0x5f6b35, 0xb87850][(i * 5 + k * 2) % 6], [x + w / 2, y - 0.185 + h / 2, 0.035], [w * 0.92, h, 0.1]));
    x += w;
  }
  return out;
});
const PROPS = {
  well: () => mergedMesh([part(pipe(0.85, 0.9), 0x7d7a86, [0, 0.35, 0], [1, 0.7, 1]), part(ROD, 0x0a0810, [0, 0.705, 0], [0.66, 0.02, 0.66]), part(BOX, WOOD2, [0.75, 1, 0], [0.12, 1.4, 0.12]), part(BOX, WOOD2, [-0.75, 1, 0], [0.12, 1.4, 0.12]), part(ROD, WOOD, [0, 1.35, 0], [0.07, 1.5, 0.07], [0, 0, Math.PI / 2]), part(BOX, 0x4d3a36, [0, 1.85, 0.32], [1.9, 0.08, 0.8], [0.6, 0, 0]), part(BOX, 0x57423a, [0, 1.85, -0.32], [1.9, 0.08, 0.8], [-0.6, 0, 0]), part(ROD, 0x8a6a3a, [0.2, 1.05, 0], [0.13, 0.22, 0.13])]),
  cart: () => mergedMesh([part(BOX, WOOD, [0, 0.55, 0], [1.6, 0.1, 0.9]), part(BOX, WOOD2, [0, 0.72, 0.43], [1.6, 0.26, 0.06]), part(BOX, WOOD2, [0, 0.72, -0.43], [1.6, 0.26, 0.06]), part(HOOP, WOOD2, [0.35, 0.38, 0.52], [0.34, 0.34, 0.5]), part(HOOP, WOOD2, [0.35, 0.38, -0.52], [0.34, 0.34, 0.5]), part(ROD, WOOD, [-1.05, 0.45, 0.25], [0.04, 0.9, 0.04], [0, 0, 1.9]), part(BALL, 0xb8433a, [0.35, 0.8, 0.05], [0.3, 0.24, 0.3]), part(BALL, 0x2f5d62, [-0.2, 0.78, -0.1], [0.28, 0.24, 0.26]), part(BOX, 0xc27a2c, [-0.35, 0.72, 0.22], [0.35, 0.28, 0.25])]),
};
const houseModel = (h, i) => {
  const wall = [0xb39a78, 0xa58a70, 0x9d9282, 0xb09070][i], roof = [0x4d3a36, 0x57423a, 0x44404c, 0x5a3f34][i], { w, h: d } = h, tall = 1.5;
  const wedge = new THREE.CylinderGeometry(0.01, 0.72, 1, 4).rotateY(Math.PI / 4);
  const out = [part(BOX, wall, [0, tall / 2, 0], [w * 0.9, tall, d * 0.9]), part(wedge, roof, [0, tall + 0.5, 0], [w * 1.05, 1.1, d * 1.05])];
  for (const x of [-1, 1]) for (const z of [-1, 1]) out.push(part(BOX, WOOD2, [x * w * 0.44, tall / 2, z * d * 0.44], [0.14, tall, 0.14]));
  out.push(part(BOX, WOOD2, [0, tall * 0.98, d * 0.455], [w * 0.92, 0.12, 0.06]), part(BOX, WOOD2, [0.3, 0.5, d * 0.46], [0.62, 1, 0.06]), part(BOX, WOOD2, [w * 0.455, tall * 0.98, 0], [0.06, 0.12, d * 0.92]));
  const lit = [part(BOX, 0xffcf6b, [-w * 0.24, 0.85, d * 0.455], [0.42, 0.42, 0.03]), part(BOX, 0xffcf6b, [w * 0.455, 0.85, 0.1], [0.03, 0.42, 0.42])];
  if (h.kind === 'smithy') { out.push(part(BOX, IRON2, [1.2, 0.35, d * 0.5 + 0.7], [0.5, 0.22, 0.24]), part(BOX, WOOD2, [1.2, 0.12, d * 0.5 + 0.7], [0.3, 0.24, 0.3]), part(BOX, 0x6d6a76, [-w * 0.3, tall + 0.7, 0], [0.5, 1.6, 0.5])); lit.push(part(BOX, 0xff7a1e, [0.3, 0.45, d * 0.47], [0.44, 0.7, 0.05])); }
  return mergedMesh(out, lit);
};
const treeModel = () => [part(ROD, 0x3b2c22, [0, 0.4, 0], [0.11, 0.8, 0.11]), part(SPIKE, 0x2b4438, [0, 1.15, 0], [0.62, 1.1, 0.62]), part(SPIKE, 0x355345, [0, 1.75, 0], [0.45, 0.95, 0.45])];
