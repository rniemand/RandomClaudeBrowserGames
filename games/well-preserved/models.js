// Well Preserved: every model, from simple shapes. Each is one geometry with its colours in it, so that crowds are cheap.
// Models stand on y = 0. A cell is 1 wide. What can turn faces +x.

const PEBBLE = new THREE.IcosahedronGeometry(1, 0);
const LUMP = new THREE.IcosahedronGeometry(1, 1);
const RING = new THREE.TorusGeometry(1, 0.22, 6, 16);
const LID = new THREE.CylinderGeometry(1, 1, 1, 10);

const join = parts => THREE.mergeGeometries(parts);
const seeded = seed => { const d = dice(seed); return (low, high) => low + d.fraction() * (high - low); };

const WOOD = 0xb97a45, WOOD2 = 0x8f5a33, IRON = 0x59606e, STEEL = 0xaeb8c2, COPPER = 0xd4793f, CREAM = 0xfff0d2, GOLD = 0xf2b632, JAM = 0xc92a52, LEAF = 0x4f9a45, LEAF2 = 0x3c7f3c;

// ---------------------------------------------------------------- the land

function bushModel(kind) {
  const r = seeded(hash(`bush ${kind}`)), parts = [];
  if (kind === 'l') {
    parts.push(part(ROD, WOOD2, [0, 0.2, 0], [0.07, 0.4, 0.07]));
    for (const [x, y, z, s] of [[0, 0.62, 0, 0.32], [0.17, 0.5, 0.1, 0.2], [-0.18, 0.52, 0.06, 0.21]]) parts.push(part(LUMP, y > 0.6 ? 0x5fa653 : LEAF, [x, y, z], [s]));
    for (let i = 0; i < 9; i++) { const a = i * 2.4; parts.push(part(BALL, FRUIT.l.color, [Math.cos(a) * 0.29, 0.5 + r(-0.12, 0.25), Math.sin(a) * 0.29], [0.075, 0.06, 0.06])); }
    return join(parts);
  }
  const green = { r: [LEAF, 0x5fa84e], c: [0x3f8a4a, 0x57a052], e: [0x6fa866, 0x86bb74] }[kind];
  for (const [x, z, s] of [[-0.16, -0.12, 0.25], [0.17, -0.08, 0.24], [0, 0.15, 0.26], [0.02, -0.02, 0.3]]) parts.push(part(LUMP, green[s > 0.25 ? 1 : 0], [x, s * 0.85, z], [s, s * 0.95, s]));
  for (let i = 0; i < 11; i++) {
    const a = i * 2.4, d = r(0.2, 0.34), y = r(0.22, 0.48);
    const at = [Math.cos(a) * d, y, Math.sin(a) * d];
    if (kind === 'r') parts.push(part(PEBBLE, FRUIT.r.color, at, [0.066]));
    else if (kind === 'c') parts.push(part(SPIKE, FRUIT.c.color, at, [0.04, 0.17, 0.04], [Math.PI, 0, r(-0.4, 0.4)]));
    else parts.push(part(BALL, 0xfffbe6, [at[0], y + 0.1, at[2]], [0.1, 0.045, 0.1]));
  }
  return join(parts);
}
const LAND = {
  tree: () => join([part(ROD, WOOD2, [0, 0.2, 0], [0.09, 0.4, 0.09]), part(LUMP, LEAF2, [0, 0.68, 0], [0.42, 0.4, 0.42]), part(LUMP, LEAF, [0.12, 1, 0.05], [0.3, 0.28, 0.3])]),
  fir: () => join([part(ROD, WOOD2, [0, 0.12, 0], [0.08, 0.24, 0.08]), part(SPIKE, 0x3f7f6a, [0, 0.5, 0], [0.4, 0.6, 0.4]), part(SPIKE, 0x4c9079, [0, 0.85, 0], [0.3, 0.5, 0.3]), part(SPIKE, 0xf4fbff, [0, 1.1, 0], [0.17, 0.3, 0.17])]),
  rock: () => join([part(PEBBLE, 0x9aa0a6, [-0.08, 0.17, 0], [0.3, 0.25, 0.27], [0.3, 0.5, 0]), part(PEBBLE, 0x868c94, [0.22, 0.1, 0.13], [0.17, 0.14, 0.17], [1, 0.4, 0])]),
  tuft: () => join([-0.5, 0, 0.5].map(a => part(SPIKE, 0x6db356, [a * 0.09, 0.08, 0], [0.025, 0.18, 0.025], [0, 0, -a * 0.6]))),
  flower: () => join([part(ROD, LEAF, [0, 0.07, 0], [0.012, 0.14, 0.012]), part(BALL, 0xffffff, [0, 0.15, 0], [0.055, 0.03, 0.055]), part(BALL, GOLD, [0, 0.172, 0], [0.022])]),
  lily: () => join([part(ROD, 0x58a868, [0, 0.02, 0], [0.17, 0.02, 0.17]), part(PEBBLE, 0xffc9dc, [0.05, 0.07, 0], [0.06])]),
  tin: () => join([part(BOX, JAM, [0, 0.17, 0], [0.44, 0.3, 0.34]), part(BOX, CREAM, [0, 0.35, 0], [0.48, 0.08, 0.38]), part(BOX, GOLD, [0, 0.2, 0.18], [0.1, 0.12, 0.03])]),
  post: () => join([part(BOX, 0xc9a37a, [0, 0.16, 0], [0.12, 0.36, 0.12]), part(BOX, 0xb58d65, [0.5, 0.22, 0], [0.92, 0.07, 0.05])]),
};

// ---------------------------------------------------------------- things to build

const band = (level, y, r) => (level ? [part(RING, level > 1 ? GOLD : STEEL, [0, y, 0], [r, r, 0.12], [Math.PI / 2, 0, 0])] : []);
const THING_MODELS = {
  // A basket on legs over the bush, with a gardening glove.
  picker: level => join([
    ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z]) => part(ROD, WOOD2, [x * 0.36, 0.33, z * 0.36], [0.03, 0.66, 0.03])),
    part(BOX, WOOD, [0, 0.66, -0.36], [0.8, 0.05, 0.07]), part(BOX, WOOD, [0, 0.66, 0.36], [0.8, 0.05, 0.07]),
    part(BOX, WOOD, [-0.36, 0.66, 0], [0.07, 0.05, 0.8]), part(BOX, WOOD, [0.36, 0.66, 0], [0.07, 0.05, 0.8]),
    part(BOX, WOOD2, [0, 0.7, 0], [0.09, 0.05, 0.76]),
    ...(level ? [part(BOX, level > 1 ? GOLD : STEEL, [0, 0.7, -0.4], [0.5, 0.09, 0.05]), part(BOX, level > 1 ? GOLD : STEEL, [0, 0.7, 0.4], [0.5, 0.09, 0.05])] : []),
  ]),
  glove: () => join([
    part(ROD, IRON, [0, 0.16, 0], [0.025, 0.3, 0.025]), part(BALL, 0x3f74c9, [0, -0.04, 0], [0.12, 0.09, 0.12]),
    ...[-1, 0, 1].map(i => part(BALL, 0x3f74c9, [i * 0.07, -0.14, 0.05], [0.035, 0.08, 0.035])), part(BALL, 0x3f74c9, [0, -0.13, -0.09], [0.035, 0.07, 0.035]),
    part(ROD, CREAM, [0, 0.03, 0], [0.1, 0.04, 0.1]),
  ]),
  pan: level => join([
    part(BOX, IRON, [0, 0.13, 0], [0.74, 0.26, 0.74]), part(BOX, 0x3d4350, [0, 0.13, 0.36], [0.4, 0.14, 0.05]), part(BOX, 0xff9d3d, [0, 0.11, 0.38], [0.3, 0.07, 0.04]),
    part(ROD, COPPER, [0, 0.42, 0], [0.36, 0.32, 0.36]), part(RING, 0xe9975f, [0, 0.58, 0], [0.35, 0.35, 0.16], [Math.PI / 2, 0, 0]), part(ROD, 0x7a4632, [0, 0.575, 0], [0.31, 0.02, 0.31]),
    part(BOX, 0xe9975f, [0.42, 0.5, 0], [0.14, 0.05, 0.12]), part(BOX, 0xe9975f, [-0.42, 0.5, 0], [0.14, 0.05, 0.12]), ...band(level, 0.36, 0.37),
  ]),
  paddle: () => join([part(ROD, WOOD, [0.1, 0.2, 0], [0.025, 0.5, 0.025], [0, 0, -0.35]), part(BALL, WOOD2, [0.19, 0.45, 0], [0.05])]),
  blender: level => join([
    part(BOX, 0x4f8f8a, [0, 0.16, 0], [0.72, 0.32, 0.72]), part(BOX, 0x6fb5ae, [0, 0.34, 0], [0.6, 0.06, 0.6]), part(BALL, GOLD, [-0.14, 0.17, 0.37], [0.06]), part(BALL, JAM, [0.14, 0.17, 0.37], [0.06]),
    part(new THREE.CylinderGeometry(0.34, 0.22, 0.5, 12), 0xd9f0ee, [0, 0.62, 0]), part(ROD, 0x3f7a76, [0, 0.9, 0], [0.3, 0.07, 0.3]), part(ROD, 0x3f7a76, [0, 0.96, 0], [0.09, 0.08, 0.09]), ...band(level, 0.4, 0.29),
  ]),
  blade: () => join([part(BALL, 0xe0567d, [0.09, 0, 0], [0.16, 0.13, 0.12]), part(BALL, 0xf7b03a, [-0.09, 0.03, 0], [0.16, 0.12, 0.12])]),
  slinger: level => join([
    part(ROD, 0x8a6a50, [0, 0.07, 0], [0.36, 0.14, 0.36]), part(ROD, WOOD, [0, 0.3, 0], [0.16, 0.4, 0.16]), part(ROD, WOOD2, [0, 0.52, 0], [0.2, 0.06, 0.2]), ...band(level, 0.16, 0.34),
  ]),
  slingerHead: () => join([
    part(BOX, WOOD, [-0.08, 0.06, 0], [0.5, 0.09, 0.1]), part(ROD, WOOD2, [0.18, 0.2, 0.17], [0.035, 0.36, 0.035], [0.35, 0, 0]), part(ROD, WOOD2, [0.18, 0.2, -0.17], [0.035, 0.36, 0.035], [-0.35, 0, 0]),
    part(BOX, 0xd8433f, [-0.02, 0.32, 0.12], [0.42, 0.03, 0.03], [0, 0.5, 0]), part(BOX, 0xd8433f, [-0.02, 0.32, -0.12], [0.42, 0.03, 0.03], [0, -0.5, 0]), part(BOX, 0x7a4a2c, [-0.2, 0.31, 0], [0.09, 0.1, 0.14]),
  ]),
  ladle: level => join([
    part(BOX, 0x7d8896, [0, 0.12, 0], [0.76, 0.24, 0.76]), part(BOX, 0x98a4b2, [0, 0.27, 0], [0.62, 0.07, 0.62]),
    part(BOX, IRON, [0, 0.45, 0.2], [0.14, 0.4, 0.08]), part(BOX, IRON, [0, 0.45, -0.2], [0.14, 0.4, 0.08]), ...band(level, 0.31, 0.3),
  ]),
  ladleHead: () => join([
    part(ROD, STEEL, [-0.12, 0.14, 0], [0.035, 0.72, 0.035], [0, 0, 1.05]), part(BALL, STEEL, [-0.45, 0.33, 0], [0.18, 0.13, 0.18]), part(BALL, 0x6b7683, [-0.45, 0.38, 0], [0.14, 0.09, 0.14]),
    part(BOX, 0x4a515e, [0.2, -0.05, 0], [0.18, 0.18, 0.2]), part(ROD, IRON, [0, 0.02, 0], [0.05, 0.44, 0.05], [Math.PI / 2, 0, 0]),
  ]),
  sprinkler: level => join([
    part(ROD, 0x3f7fb8, [0, 0.1, 0], [0.34, 0.2, 0.34]), part(ROD, 0x5b9bd1, [0, 0.22, 0], [0.26, 0.06, 0.26]), part(ROD, STEEL, [0, 0.36, 0], [0.07, 0.3, 0.07]), ...band(level, 0.2, 0.32),
  ]),
  sprinklerHead: () => join([
    ...[0, 1, 2].map(i => part(ROD, 0x5b9bd1, [Math.cos(i * 2.094) * 0.16, 0.02, Math.sin(i * 2.094) * 0.16], [0.035, 0.34, 0.035], [0, -i * 2.094, Math.PI / 2])),
    ...[0, 1, 2].map(i => part(BALL, GOLD, [Math.cos(i * 2.094) * 0.33, 0.02, Math.sin(i * 2.094) * 0.33], [0.06])), part(BALL, 0x3f7fb8, [0, 0.03, 0], [0.09]),
  ]),
  lantern: () => join([
    part(ROD, 0x6b7683, [0, 0.05, 0], [0.18, 0.1, 0.18]), part(ROD, IRON, [0, 0.5, 0], [0.04, 0.9, 0.04]), part(BOX, IRON, [0, 0.93, 0], [0.24, 0.04, 0.24]), part(SPIKE, IRON, [0, 1.3, 0], [0.13, 0.12, 0.13]),
    ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z]) => part(BOX, IRON, [x * 0.1, 1.07, z * 0.1], [0.025, 0.28, 0.025])),
  ]),
  stall: () => {
    const parts = [
      part(BOX, WOOD2, [0, 0.05, 0], [1.9, 0.1, 1.9]), part(BOX, WOOD, [0, 0.4, 0.55], [1.7, 0.62, 0.4]), part(BOX, CREAM, [0, 0.73, 0.55], [1.8, 0.06, 0.5]),
      part(BOX, WOOD, [0, 0.62, -0.7], [1.7, 1.1, 0.1]), part(BOX, WOOD2, [0, 0.62, -0.55], [1.6, 0.05, 0.26]), part(BOX, WOOD2, [0, 1, -0.55], [1.6, 0.05, 0.26]),
    ];
    for (const x of [-0.85, 0.85]) for (const z of [-0.8, 0.8]) parts.push(part(ROD, WOOD2, [x, 0.75, z], [0.045, 1.5, 0.045]));
    for (let i = 0; i < 8; i++) {
      const x = -0.87 + i * 0.2486, c = i % 2 ? CREAM : JAM;
      parts.push(part(BOX, c, [x, 1.6, -0.43], [0.249, 0.05, 1.02], [-0.32, 0, 0]), part(BOX, c, [x, 1.6, 0.5], [0.249, 0.05, 1.02], [0.32, 0, 0]), part(BOX, c, [x, 1.38, 1.0], [0.249, 0.16, 0.03]));
    }
    return join(parts);
  },
  nest: () => {
    const parts = [part(LUMP, 0xb99a72, [0, 0.8, 0], [0.86, 0.9, 0.86])];
    [[0.25, 0.8], [0.55, 0.93], [0.85, 0.96], [1.15, 0.88], [1.42, 0.64]].forEach(([y, s], i) => parts.push(part(RING, i % 2 ? 0xd8bd92 : 0xa08059, [0, y, 0], [s * 0.86, s * 0.86, 0.8], [Math.PI / 2, 0, 0])));
    for (const [x, y, z] of [[0.1, 0.5, 0.88], [-0.86, 0.55, 0.1], [0.86, 0.6, 0.1]]) parts.push(part(BALL, 0x2a1626, [x, y, z], [0.2, 0.22, 0.2]));
    parts.push(part(SPIKE, 0xa08059, [0, 1.8, 0], [0.3, 0.5, 0.3]));
    return join(parts);
  },
};
const nestEyes = () => join([-0.05, 0.25].map(x => part(BALL, 0xff5a3c, [x, 0.52, 1.05], [0.05])));
const flame = () => join([part(BALL, 0xffe9a0, [0, 1.06, 0], [0.13, 0.15, 0.13])]);

// ---------------------------------------------------------------- pests, facing +x

const eyes = (x, y, z, r = 0.05) => [1, -1].flatMap(s => [part(BALL, 0xffffff, [x, y, z * s], [r]), part(BALL, 0x1f1626, [x + r * 0.7, y, z * s], [r * 0.55])]);
const legs = (from, to, n, y, wide, color) => Array.from({ length: n }, (_, i) => [1, -1].map(s => part(ROD, color, [from + ((to - from) * i) / (n - 1), y, wide * s], [0.014, y * 2.2, 0.014], [0.5 * s, 0, 0]))).flat();
const PEST_MODELS = {
  slug: () => join([part(BALL, 0xc98bb0, [0, 0.1, 0], [0.3, 0.12, 0.13]), part(BALL, 0xd9a3c4, [0.17, 0.17, 0], [0.13, 0.13, 0.12]), ...[1, -1].map(s => part(ROD, 0xc98bb0, [0.24, 0.31, 0.05 * s], [0.013, 0.16, 0.013])), ...eyes(0.24, 0.39, 0.05, 0.035)]),
  earwig: () => join([part(BALL, 0x8c4a2f, [-0.06, 0.12, 0], [0.22, 0.08, 0.09]), part(BALL, 0xa85a36, [0.18, 0.13, 0], [0.1, 0.08, 0.08]), ...[1, -1].map(s => part(SPIKE, 0x5e2f20, [-0.34, 0.12, 0.05 * s], [0.025, 0.2, 0.025], [0, 0.3 * s, Math.PI / 2])), ...eyes(0.24, 0.17, 0.05, 0.033), ...legs(-0.1, 0.12, 3, 0.06, 0.1, 0x5e2f20)]),
  snail: () => join([part(BALL, 0xd8c08a, [0.02, 0.07, 0], [0.32, 0.08, 0.11]), part(BALL, 0xd8c08a, [0.27, 0.16, 0], [0.08, 0.14, 0.08]), part(BALL, 0x9c5a3a, [-0.06, 0.25, 0], [0.22, 0.22, 0.14]), part(RING, 0xd98a52, [-0.06, 0.25, 0.09], [0.13, 0.13, 0.2]), part(RING, 0xd98a52, [-0.06, 0.25, -0.09], [0.13, 0.13, 0.2]), ...eyes(0.31, 0.32, 0.05, 0.035)]),
  wasp: () => join([part(BALL, 0xffc62e, [-0.02, 0, 0], [0.22, 0.12, 0.12]), part(ROD, 0x2a1e24, [-0.06, 0, 0], [0.125, 0.05, 0.125], [0, 0, Math.PI / 2]), part(ROD, 0x2a1e24, [0.06, 0, 0], [0.12, 0.04, 0.12], [0, 0, Math.PI / 2]), part(BALL, 0x2a1e24, [0.2, 0.01, 0], [0.09]), part(SPIKE, 0x2a1e24, [-0.28, 0, 0], [0.03, 0.12, 0.03], [0, 0, Math.PI / 2]), ...eyes(0.26, 0.04, 0.05, 0.035)]),
  wings: () => join([1, -1].map(s => part(BALL, 0xf0fbff, [-0.03, 0.1, 0.17 * s], [0.09, 0.012, 0.17], [0.35 * s, 0.4 * s, 0]))),
  aphid: () => join([part(BALL, 0x86c94e, [0, 0.09, 0], [0.12, 0.09, 0.09]), ...eyes(0.1, 0.11, 0.035, 0.025)]),
  caterpillar: () => join([...[-0.3, -0.16, -0.02, 0.12].map((x, i) => part(BALL, i % 2 ? 0x9ccf4a : 0x6fae3d, [x, 0.12 + (i % 2) * 0.03, 0], [0.11, 0.12, 0.12])), part(BALL, 0xe0563f, [0.27, 0.16, 0], [0.12]), ...eyes(0.36, 0.2, 0.05, 0.036), ...[1, -1].map(s => part(ROD, 0x5a2b1f, [0.28, 0.31, 0.05 * s], [0.012, 0.12, 0.012]))]),
  beetle: () => join([part(BALL, 0x3a3f66, [-0.08, 0.2, 0], [0.32, 0.2, 0.24]), part(BOX, 0x23264a, [-0.1, 0.36, 0], [0.5, 0.06, 0.025]), part(BALL, 0x23264a, [0.26, 0.18, 0], [0.14, 0.12, 0.15]), ...[1, -1].flatMap(s => [part(ROD, 0x7a4a2c, [0.42, 0.22, 0.1 * s], [0.03, 0.22, 0.03], [0, -0.5 * s, 1.4]), part(ROD, 0x7a4a2c, [0.54, 0.29, 0.13 * s], [0.025, 0.14, 0.025])]), ...eyes(0.36, 0.24, 0.08, 0.04), ...legs(-0.24, 0.16, 3, 0.1, 0.22, 0x23264a)]),
  crown: () => join([part(LID, GOLD, [0, 0, 0], [0.12, 0.06, 0.12]), ...[0, 1, 2, 3, 4].map(i => part(SPIKE, GOLD, [Math.cos(i * 1.257) * 0.1, 0.08, Math.sin(i * 1.257) * 0.1], [0.035, 0.12, 0.035]))]),
};
// How the big ones are made from the small: [model, size, where the crown sits].
const BOSS_LOOK = { bigSlug: ['slug', 3, [0.17, 0.33]], bigWasp: ['wasp', 3, [0.2, 0.12]], bigAphid: ['aphid', 5.5, [0.02, 0.19]], bigSnail: ['snail', 2.9, [-0.06, 0.49]], bigBeetle: ['beetle', 2.5, [0.24, 0.32]] };

// ---------------------------------------------------------------- what goes on belts

const JAR = () => join([part(LID, 0xffffff, [0, 0.12, 0], [0.145, 0.22, 0.145]), part(LID, 0xfff6e3, [0, 0.232, 0], [0.125, 0.02, 0.125]), part(BOX, 0xfff6e3, [0, 0.11, 0.132], [0.14, 0.1, 0.03])]);
const JAR_LID = () => join([part(LID, 0xffffff, [0, 0.27, 0], [0.105, 0.05, 0.105]), part(LID, 0xffffff, [0, 0.245, 0], [0.085, 0.05, 0.085])]);
const FRUIT_LOOK = { r: [0.115, 0.115, 0.115], l: [0.14, 0.105, 0.105], c: [0.16, 0.065, 0.065], e: [0.12, 0.09, 0.12] };
const tintOf = item => FRUIT[ITEMS[item].of[0]].color;
// Seen from above it is mostly lid, so that must tell the kind too. A blend shows both of its fruits.
const lidOf = item => (ITEMS[item].of[1] ? FRUIT[ITEMS[item].of[1]].color : FRUIT[ITEMS[item].of[0]].color);
