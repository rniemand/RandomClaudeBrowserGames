// The shapes of Mulch Ado, each one merged from simple ones. They stand on y = 0. Vegetables face +z, towards the
// blades, and are about 1 wide to each side. Neighbours face -z, towards the field.

const ROUND = new THREE.SphereGeometry(1, 10, 7);
const KNOB = new THREE.IcosahedronGeometry(1, 1);
const TINY = new THREE.IcosahedronGeometry(1, 0);
const TUBE = new THREE.CylinderGeometry(1, 1, 1, 8);
const CONE = new THREE.ConeGeometry(1, 1, 9);
const INK = 0x2a1830, WHITE = 0xfff8ea, WOOD = 0x8a5a3a, STEEL = 0xaeb6c8;
const merge = (...parts) => THREE.mergeGeometries(parts.flat());

// One eye is always bigger than the other. They have been in the ground too long.
const face = (y, z, s = 1) => [
  part(ROUND, WHITE, [-0.36 * s, y, z], [0.31 * s, 0.33 * s, 0.2 * s]), part(ROUND, INK, [-0.3 * s, y - 0.03 * s, z + 0.17 * s], [0.12 * s, 0.13 * s, 0.08 * s]),
  part(ROUND, WHITE, [0.34 * s, y + 0.06 * s, z], [0.23 * s, 0.24 * s, 0.17 * s]), part(ROUND, INK, [0.33 * s, y + 0.09 * s, z + 0.14 * s], [0.08 * s, 0.09 * s, 0.07 * s]),
  part(BOX, INK, [0, y - 0.55 * s, z + 0.02 * s], [0.66 * s, 0.24 * s, 0.24 * s], [0, 0, 0.09]),
  part(BOX, WHITE, [-0.14 * s, y - 0.49 * s, z + 0.12 * s], [0.13 * s, 0.13 * s, 0.1 * s]), part(BOX, WHITE, [0.17 * s, y - 0.58 * s, z + 0.12 * s], [0.12 * s, 0.12 * s, 0.1 * s]),
];
const limbs = (color, wide, y, z = 0) => [
  ...[-1, 1].flatMap(s => [
    part(TUBE, color, [s * wide, y + (s > 0 ? 0.12 : -0.05), z + 0.6], [0.11, 1.05, 0.11], [Math.PI / 2 - 0.12 * s, 0, 0]),
    part(KNOB, color, [s * wide, y + (s > 0 ? 0.2 : -0.12), z + 1.15], [0.2]),
    part(TUBE, color, [s * wide * 0.5, 0.25, 0], [0.12, 0.5, 0.12]),
    part(ROUND, color, [s * wide * 0.5, 0.08, 0.14], [0.2, 0.1, 0.3]),
  ]),
];
const leaves = (y, color, n = 5, long = 0.8) => Array.from({ length: n }, (_, i) => part(CONE, i % 2 ? color : 0x4f8f3a, [Math.cos(i * 2.4) * 0.2, y + long * 0.4, Math.sin(i * 2.4) * 0.2], [0.12, long, 0.12], [Math.sin(i * 2.4) * 0.45, 0, -Math.cos(i * 2.4) * 0.45]));

const marrow = (skin, stripe) => [
  part(ROUND, skin, [0, 1.75, 0], [0.92, 1.6, 0.88]),
  ...[0, 1, 2, 3, 4, 5, 6].map(i => part(ROUND, stripe, [Math.cos(i * 0.9) * 0.76, 1.75, Math.sin(i * 0.9) * 0.72], [0.2, 1.25, 0.2])),
  part(TUBE, 0x6b7a3a, [0, 3.4, 0], [0.17, 0.4, 0.17], [0, 0, 0.2]),
  ...face(2.1, 0.86, 1), ...limbs(skin, 0.95, 1.5),
];
const pumpkin = () => [
  ...[0, 1, 2, 3, 4, 5, 6, 7].map(i => part(ROUND, i % 2 ? 0xf07a1c : 0xff9330, [Math.cos(i * 0.785) * 0.45, 1.15, Math.sin(i * 0.785) * 0.45], [0.62, 0.86, 0.62])),
  part(TUBE, 0x5f7a34, [0, 2.1, 0], [0.13, 0.5, 0.13], [0.1, 0, 0.3]),
  // A carved face, lit from inside.
  ...[-1, 1].map(s => part(CONE, 0xffee7a, [s * 0.38, 1.42, 1], [0.24, 0.36, 0.08])),
  part(BOX, 0xffee7a, [0, 0.86, 1.05], [0.9, 0.17, 0.08]), part(BOX, 0xf07a1c, [-0.18, 0.91, 1.08], [0.14, 0.12, 0.08]), part(BOX, 0xf07a1c, [0.22, 0.82, 1.08], [0.14, 0.12, 0.08]),
  ...limbs(0x6f8a3a, 1, 1.1, 0.2),
];
const VEG_SHAPES = {
  spud: () => merge(part(ROUND, 0xc99a5c, [0, 1.25, 0], [0.92, 1.05, 0.82], [0, 0, 0.12]), part(ROUND, 0xb5854a, [0.3, 0.9, 0], [0.72, 0.66, 0.76]), ...[[0.7, 1.7, 0.2], [-0.75, 1.2, 0.2], [0.5, 0.7, 0.62]].map(p => part(KNOB, 0x8f6334, p, [0.13])), part(TUBE, 0xb9d98a, [0.15, 2.4, 0], [0.06, 0.5, 0.06], [0, 0, -0.3]), part(KNOB, 0xb9d98a, [0.25, 2.65, 0], [0.14]), ...face(1.55, 0.72), ...limbs(0xc99a5c, 0.85, 1.05)),
  carrot: () => merge(part(CONE, 0xff8426, [0, 1.35, 0], [0.8, 2.6, 0.8], [Math.PI, 0, 0]), part(ROUND, 0xff8426, [0, 2.6, 0], [0.8, 0.34, 0.8]), ...[1.1, 1.6, 2.1].map(y => part(TUBE, 0xd9621a, [0, y, 0], [y * 0.29 + 0.02, 0.06, y * 0.29 + 0.02])), ...leaves(2.8, 0x6fbf4a, 6, 1.3), ...face(2.2, 0.68, 0.85), ...limbs(0xff8426, 0.62, 1.7)),
  onion: () => merge(part(ROUND, 0xd98ac0, [0, 1.2, 0], [1, 0.98, 1]), part(ROUND, 0xf0c3e0, [0, 1.2, 0], [1.03, 0.94, 0.42]), part(ROUND, 0xf0c3e0, [0, 1.2, 0], [0.42, 0.94, 1.03]), part(CONE, 0xe9b3d4, [0, 2.35, 0], [0.35, 0.9, 0.35]), ...leaves(2.6, 0x9ccc6a, 3, 0.6), ...face(1.4, 0.92), ...limbs(0xc476ab, 0.95, 1.05)),
  chilli: () => merge(...[0, 1, 2, 3, 4, 5].map(i => part(ROUND, i % 2 ? 0xe02a22 : 0xf03a2a, [Math.sin(i * 0.5) * 0.3 - 0.1, 0.55 + i * 0.4, 0], [0.3 + i * 0.075, 0.4, 0.3 + i * 0.075])), part(ROUND, 0x4f9a3a, [0.1, 2.85, 0], [0.62, 0.2, 0.62]), part(TUBE, 0x4f9a3a, [0.2, 3.15, 0], [0.09, 0.6, 0.09], [0, 0, -0.4]), ...face(2.05, 0.56, 0.85), ...limbs(0xe02a22, 0.6, 1.5)),
  pumpkin: () => merge(...pumpkin()),
  garlic: () => merge(...[0, 1, 2, 3, 4, 5].map(i => part(ROUND, i % 2 ? 0xf4efe2 : 0xdcd2e8, [Math.cos(i * 1.047) * 0.42, 1.05, Math.sin(i * 1.047) * 0.42], [0.55, 0.85, 0.55])), part(CONE, 0xf4efe2, [0, 2.2, 0], [0.45, 1.2, 0.45]), part(TUBE, 0xcfc49a, [0, 2.8, 0], [0.12, 0.6, 0.12]), ...face(1.3, 0.9, 0.95), ...limbs(0xdcd2e8, 0.92, 1)),
  gold: () => merge(...marrow(0xffcf2a, 0xffe98a)),
};
const crown = (y, color = 0xffd23a, r = 0.55) => [part(TUBE, color, [0, y, 0], [r, 0.25, r]), ...[0, 1, 2, 3, 4, 5].map(i => part(CONE, color, [Math.cos(i * 1.047) * r * 0.9, y + 0.3, Math.sin(i * 1.047) * r * 0.9], [0.13, 0.4, 0.13])), part(KNOB, 0xe0305a, [0, y, r], [0.12])];
const BOSS_SHAPES = {
  king: () => merge(VEG_SHAPES.spud(), ...crown(2.45), part(CONE, 0x9a1f3a, [0, 0.95, -0.7], [0.95, 1.9, 0.3])),
  marrow: () => merge(...marrow(0x4f9a4a, 0xa9d46a)),
  queen: () => merge(VEG_SHAPES.onion(), ...crown(2.2, 0xe8f0ff, 0.42), part(CONE, 0x7a3a9a, [0, 0.6, -0.2], [1.25, 1.2, 1.1])),
  don: () => merge(VEG_SHAPES.chilli(), part(TUBE, INK, [0.12, 2.75, 0], [0.95, 0.1, 0.95]), part(TUBE, INK, [0.12, 3.02, 0], [0.56, 0.5, 0.56]), part(TUBE, 0xffd23a, [0.12, 2.86, 0], [0.58, 0.13, 0.58]), ...[-1, 1].map(s => part(CONE, INK, [s * 0.26, 1.72, 0.7], [0.1, 0.5, 0.1], [0, 0, s * 1.9]))),
  jack: () => merge(...pumpkin(), part(TUBE, INK, [0, 2, 0], [0.9, 0.1, 0.9]), part(TUBE, INK, [0, 2.5, 0], [0.56, 1, 0.56]), part(TUBE, 0xb33adf, [0, 2.15, 0], [0.58, 0.2, 0.58])),
};

// A neighbour from behind: boots, coat, head and something on it.
const person = (coat, trousers, skin, ...more) => merge(
  ...[-1, 1].map(s => part(TUBE, trousers, [s * 0.2, 0.32, 0], [0.16, 0.64, 0.16])), ...[-1, 1].map(s => part(ROUND, INK, [s * 0.2, 0.08, -0.06], [0.19, 0.12, 0.28])),
  part(TUBE, coat, [0, 1.02, 0], [0.4, 0.85, 0.3]), part(ROUND, coat, [0, 1.42, 0], [0.42, 0.22, 0.32]),
  ...[-1, 1].map(s => part(TUBE, coat, [s * 0.4, 1.2, -0.25], [0.12, 0.66, 0.12], [-1.15, 0, s * 0.25])), ...[-1, 1].map(s => part(KNOB, skin, [s * 0.3, 1.08, -0.56], [0.13])),
  part(ROUND, skin, [0, 1.85, 0], [0.34, 0.36, 0.34]), ...more,
);
const CREW_SHAPES = {
  pea: () => person(0xe86aa0, 0x6a4a8a, 0xf0bf98, part(ROUND, 0xe8e4f0, [0, 1.98, 0.07], [0.38, 0.33, 0.36]), part(KNOB, 0xe8e4f0, [0, 2.32, 0.16], [0.2]), part(TUBE, 0x5fbf4a, [0, 1.72, -0.75], [0.07, 0.95, 0.07], [Math.PI / 2, 0, 0])),
  hose: () => person(0x3f7ad8, 0x2f5aa8, 0xb9825a, part(ROUND, 0xffd23a, [0, 2.02, 0.02], [0.38, 0.22, 0.38]), part(BOX, 0xffd23a, [0, 1.98, -0.38], [0.5, 0.06, 0.34]), part(TUBE, 0x3f9a5a, [0, 1.1, -0.85], [0.1, 0.7, 0.1], [Math.PI / 2, 0, 0]), part(new THREE.TorusGeometry(0.3, 0.09, 6, 14), 0x3f9a5a, [0.45, 0.9, 0.2], [1], [0, 1.2, 0])),
  fork: () => person(0x3f9a6a, 0x7a5236, 0xe8b088, part(ROUND, 0xe0402e, [0, 1.97, 0.04], [0.38, 0.32, 0.38]), part(CONE, 0xe0402e, [0, 1.62, 0.38], [0.22, 0.4, 0.12]), part(TUBE, WOOD, [0.42, 1.5, -0.2], [0.05, 1.9, 0.05], [-0.5, 0, 0]), ...[-0.14, 0, 0.14].map(x => part(TUBE, STEEL, [0.42 + x, 2.5, -0.75], [0.03, 0.5, 0.03], [-0.5, 0, 0]))),
  mortar: () => person(0x7a8a4a, 0x5a5a3a, 0xf0c8a8, part(ROUND, 0xb0303a, [0.08, 2.1, 0], [0.42, 0.15, 0.4], [0, 0, -0.2]), part(TUBE, 0x6a7088, [0.1, 1, -0.85], [0.28, 1.2, 0.28], [-0.7, 0, 0]), part(TUBE, INK, [0.1, 1.44, -1.22], [0.24, 0.08, 0.24], [-0.7, 0, 0])),
  bees: () => person(0xf6f0dc, 0xf6f0dc, 0xd8c8a0, part(TUBE, 0xf0d98a, [0, 2.12, 0], [0.62, 0.07, 0.62]), part(ROUND, 0xf0d98a, [0, 2.16, 0], [0.34, 0.24, 0.34]), part(BOX, 0xe0a030, [0, 1.12, -0.7], [0.62, 0.5, 0.42]), part(BOX, INK, [0, 1.12, -0.92], [0.3, 0.09, 0.02])),
};

const rollerShape = long => {
  const parts = [part(TUBE, 0x5a6078, [0, 0, 0], [0.3, long, 0.3], [0, 0, Math.PI / 2])], rows = Math.round(long / 0.44);
  for (let i = 0; i < rows; i++) for (let k = 0; k < 4; k++) {
    const a = k * Math.PI / 2 + i * 0.6;
    parts.push(part(new THREE.ConeGeometry(1, 1, 4), 0xdfe6f2, [(i + 0.5) * long / rows - long / 2, Math.cos(a) * 0.42, Math.sin(a) * 0.42], [0.13, 0.42, 0.13], [a, 0, 0]));
  }
  return merge(...parts);
};
const shredderShape = () => {
  const wide = HALF * 2 + 1.2, parts = [
    part(BOX, 0xe0452e, [0, 0.42, 1.52], [wide, 0.84, 0.36]), part(BOX, 0xb8321f, [0, 0.1, 0.6], [wide, 0.2, 1.8]),
    ...[-1, 1].flatMap(s => [part(BOX, 0xe0452e, [s * (wide / 2 + 0.25), 0.6, 0.55], [0.6, 1.2, 2.3]), part(BOX, 0xffd23a, [s * (wide / 2 + 0.25), 1.24, 0.55], [0.66, 0.1, 2.36]), part(TUBE, INK, [s * (wide / 2 + 0.58), 0.65, 0.55], [0.4, 0.1, 0.4], [0, 0, Math.PI / 2])]),
  ];
  // Warning stripes along the lip.
  for (let i = 0; i < 22; i++) parts.push(part(BOX, i % 2 ? 0xffd23a : INK, [(i + 0.5) * wide / 22 - wide / 2, 0.88, 1.52], [wide / 22, 0.1, 0.42]));
  return merge(...parts);
};
const gateShape = () => merge(...Array.from({ length: 24 }, (_, i) => {
  const x = (i + 0.5) * 0.64 - 7.68, h = 1.15 + (i * 7 % 5) * 0.05;
  return [part(BOX, i % 3 ? 0xa87148 : 0x966240, [x, h / 2, 0], [0.56, h, 0.12]), part(CONE, i % 3 ? 0xa87148 : 0x966240, [x, h + 0.12, 0], [0.34, 0.26, 0.09])];
}).flat(), part(BOX, 0x6f4429, [0, 0.8, 0.1], [15.4, 0.13, 0.08]), part(BOX, 0x6f4429, [0, 0.3, 0.1], [15.4, 0.13, 0.08]));

const malletShape = () => merge(part(TUBE, WOOD, [0, 1.35, 0.9], [0.09, 2.3, 0.09], [0.75, 0, 0]), part(TUBE, 0xd8a868, [0, 0.45, 0], [0.5, 0.95, 0.5]), part(TUBE, 0xe0452e, [0, 0.45, 0], [0.53, 0.16, 0.53]));
const broomShape = () => merge(part(TUBE, WOOD, [0, 1.6, 0.8], [0.08, 2.7, 0.08], [0.55, 0, 0]), part(BOX, 0xe0452e, [0, 0.55, 0], [2, 0.18, 0.34]), ...Array.from({ length: 13 }, (_, i) => part(BOX, i % 2 ? 0xf0cf7a : 0xd9b05a, [i * 0.16 - 0.96, 0.25, 0], [0.13, 0.5, 0.3], [0, 0, (i - 6) * 0.03])));
const forkShape = () => merge(part(TUBE, WOOD, [0, 0, 0.3], [0.05, 1.1, 0.05], [Math.PI / 2, 0, 0]), part(BOX, STEEL, [0, 0, -0.28], [0.4, 0.06, 0.06]), ...[-0.17, 0, 0.17].map(x => part(CONE, STEEL, [x, 0, -0.55], [0.05, 0.55, 0.05], [-Math.PI / 2, 0, 0])));

// What stands around the field.
const PROPS = {
  shed: () => merge(part(BOX, 0x7a5a8a, [0, 1.6, 0], [4.4, 3.2, 3.6]), ...[-1.6, -0.8, 0, 0.8, 1.6].map(x => part(BOX, 0x6a4a7a, [x, 1.6, 1.82], [0.08, 3.2, 0.05])), part(BOX, 0x4a3050, [-1.2, 3.75, 0], [3.1, 0.25, 4.3], [0, 0, 0.5]), part(BOX, 0x4a3050, [1.2, 3.75, 0], [3.1, 0.25, 4.3], [0, 0, -0.5]), part(BOX, 0x3f2a48, [0.9, 1.15, 1.85], [1.3, 2.3, 0.1]), part(BOX, 0xffd98a, [-1, 1.9, 1.85], [1.2, 1, 0.1]), part(BOX, 0x4a3050, [-1, 1.9, 1.9], [0.1, 1, 0.1]), part(BOX, 0x4a3050, [-1, 1.9, 1.9], [1.2, 0.1, 0.1])),
  glass: () => merge(part(BOX, 0x9adfd0, [0, 1.2, 0], [3.4, 2.4, 5]), part(BOX, 0xb8efe0, [-0.8, 2.9, 0], [2.1, 0.12, 5], [0, 0, 0.6]), part(BOX, 0xb8efe0, [0.8, 2.9, 0], [2.1, 0.12, 5], [0, 0, -0.6]), ...[-2.5, -1.25, 0, 1.25, 2.5].flatMap(z => [-1.72, 1.72].map(x => part(BOX, WHITE, [x, 1.2, z], [0.12, 2.4, 0.12]))), ...[-1.72, 1.72].map(x => part(BOX, WHITE, [x, 2.4, 0], [0.14, 0.14, 5.1])), part(BOX, WHITE, [0, 3.45, 0], [0.16, 0.16, 5.1])),
  crow: () => merge(part(TUBE, WOOD, [0, 1.5, 0], [0.12, 3, 0.12]), part(TUBE, WOOD, [0, 2.2, 0], [0.09, 2.9, 0.09], [0, 0, Math.PI / 2]), part(BOX, 0xb0303a, [0, 1.95, 0], [1.1, 1.3, 0.5]), part(BOX, 0xb0303a, [0, 2.25, 0], [2.4, 0.42, 0.42]), part(ROUND, 0xf0cf8a, [0, 3.1, 0], [0.45]), part(TUBE, 0x5a3a2a, [0, 3.4, 0], [0.8, 0.08, 0.8]), part(CONE, 0x5a3a2a, [0, 3.75, 0], [0.5, 0.8, 0.5]), ...[-1, 1].map(s => part(TINY, INK, [s * 0.16, 3.14, 0.42], [0.08]))),
  tree: () => merge(part(TUBE, 0x4a3348, [0, 2, 0], [0.35, 4, 0.35]), ...[[0.9, 3.7, 0.7], [-0.9, 4.1, -0.8], [0.6, 4.9, 0.4], [-0.4, 5.1, -0.35], [0.2, 3.9, 0.1]].map(([x, y, r], i) => part(CONE, 0x4a3348, [x, y, (i % 3 - 1) * 0.6], [0.16, 2.4, 0.16], [(i % 3 - 1) * 0.5, 0, -r]))),
  patch: () => merge(...[[0, 0, 0.62], [1.2, 0.5, 0.45], [-0.9, 0.8, 0.5], [0.4, 1.4, 0.35]].flatMap(([x, z, r]) => [part(ROUND, 0xf08a2a, [x, r * 0.75, z], [r, r * 0.8, r]), part(ROUND, 0xd96a16, [x, r * 0.75, z], [r * 0.4, r * 0.84, r * 1.03]), part(TUBE, 0x5f7a34, [x, r * 1.6, z], [0.07, 0.3, 0.07])])),
  barrow: () => merge(part(BOX, 0x3fa07a, [0, 0.95, 0], [1.3, 0.6, 1.9]), part(ROUND, 0x6b4428, [0, 1.2, 0], [0.6, 0.45, 0.85]), part(TUBE, INK, [0, 0.4, -1.2], [0.4, 0.16, 0.4], [0, 0, Math.PI / 2]), ...[-1, 1].flatMap(s => [part(TUBE, WOOD, [s * 0.5, 0.85, 1.3], [0.06, 1.6, 0.06], [1.45, 0, 0]), part(TUBE, INK, [s * 0.45, 0.35, 0.7], [0.05, 0.7, 0.05])])),
  lamp: () => merge(part(TUBE, INK, [0, 1.3, 0], [0.08, 2.6, 0.08]), part(BOX, INK, [0, 2.65, 0], [0.5, 0.08, 0.5]), part(BOX, 0xffe08a, [0, 2.95, 0], [0.36, 0.52, 0.36]), part(CONE, INK, [0, 3.36, 0], [0.42, 0.34, 0.42])),
  hedge: () => merge(...[0, 1, 2, 3, 4].map(i => part(KNOB, i % 2 ? 0x35604a : 0x2c5242, [i * 0.95 - 1.9, 0.8 + (i % 2) * 0.2, (i % 3) * 0.2], [0.95, 1.15, 0.85], [i, i, 0]))),
  sign: () => merge(part(TUBE, WOOD, [0, 0.6, 0], [0.07, 1.2, 0.07]), part(BOX, 0xe8cf9a, [0, 1.15, 0], [1.1, 0.7, 0.1]), part(CONE, 0xff8426, [0, 1.12, 0.07], [0.14, 0.42, 0.04], [Math.PI, 0, 0]), part(BOX, 0x4f9a3a, [0, 1.38, 0.07], [0.16, 0.12, 0.04])),
};
