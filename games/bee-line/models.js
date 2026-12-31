// The shapes of Bee Line. Crowds are one merged shape each, drawn many times. All stand on y = 0, but bees and wasps
// have their middle there. Bees face -z, and what comes towards them faces +z.

const ROUND = new THREE.IcosahedronGeometry(1, 1);
const SMOOTH = new THREE.SphereGeometry(1, 12, 8);
const TINY = new THREE.IcosahedronGeometry(1, 0);
const INK = 0x33202e, HONEY = 0xffc21a;
const merge = (...parts) => THREE.mergeGeometries(parts);

const beeShape = () => merge(
  part(ROUND, HONEY, [0, 0, 0.02], [0.2, 0.18, 0.28]),
  part(ROUND, INK, [0, 0, 0.1], [0.202, 0.182, 0.055]),
  part(ROUND, INK, [0, 0, -0.06], [0.206, 0.186, 0.05]),
  part(ROUND, 0x5a3a2a, [0, 0.01, -0.25], [0.14, 0.13, 0.12]),
  part(SPIKE, INK, [0, 0, 0.32], [0.035, 0.12, 0.035], [Math.PI / 2, 0, 0]),
);
const crownShape = () => merge(
  part(ROD, HONEY, [0, 0, 0], [0.12, 0.06, 0.12]),
  ...[0, 1, 2, 3, 4].map(i => part(SPIKE, 0xffe27a, [Math.cos(i * 1.257) * 0.1, 0.08, Math.sin(i * 1.257) * 0.1], [0.04, 0.12, 0.04])),
);
const wingShape = () => merge(...[-1, 1].map(s => part(SMOOTH, 0xffffff, [s * 0.2, 0.17, 0.02], [0.2, 0.015, 0.11], [0, s * 0.5, s * 0.5])));

const antShape = () => merge(
  part(ROUND, 0xa8381f, [0, 0.24, 0.26], [0.16, 0.15, 0.17]),
  part(ROUND, 0x8c2a1a, [0, 0.22, 0.02], [0.12, 0.11, 0.14]),
  part(ROUND, 0x74201a, [0, 0.27, -0.28], [0.2, 0.18, 0.25]),
  part(TINY, 0xffffff, [-0.08, 0.3, 0.38], [0.05]), part(TINY, 0xffffff, [0.08, 0.3, 0.38], [0.05]),
  ...[-1, 1].flatMap(s => [-0.12, 0.03, 0.18].map((z, i) => part(BOX, 0x4a1512, [s * 0.22, 0.12, z], [0.28, 0.035, 0.035], [0, s * (i - 1) * 0.5, s * -0.6]))),
  ...[-1, 1].map(s => part(BOX, 0x4a1512, [s * 0.08, 0.4, 0.42], [0.025, 0.18, 0.025], [0.7, 0, s * -0.4])),
);
const beetleShape = () => merge(
  part(SMOOTH, 0x2f6fb8, [0, 0.36, -0.1], [0.58, 0.46, 0.64]),
  part(BOX, 0x173a66, [0, 0.55, -0.12], [0.04, 0.56, 1.06]),
  ...[[-0.25, 0.1], [0.25, 0.1], [-0.28, -0.35], [0.28, -0.35]].map(([x, z]) => part(SMOOTH, 0x9fd8ff, [x, 0.7 - Math.abs(z) * 0.12, z], [0.11, 0.05, 0.11])),
  part(ROUND, INK, [0, 0.3, 0.55], [0.3, 0.24, 0.22]),
  part(TINY, 0xffffff, [-0.13, 0.4, 0.72], [0.08]), part(TINY, 0xffffff, [0.13, 0.4, 0.72], [0.08]),
  part(SPIKE, INK, [0, 0.52, 0.76], [0.09, 0.42, 0.09], [0.7, 0, 0]),
  ...[-1, 1].flatMap(s => [-0.35, 0, 0.35].map(z => part(BOX, INK, [s * 0.6, 0.12, z], [0.36, 0.07, 0.07], [0, 0, s * -0.5]))),
);
const waspShape = () => merge(
  part(ROUND, 0xff8a1a, [0, 0, -0.3], [0.24, 0.22, 0.42]),
  part(ROUND, INK, [0, 0, -0.18], [0.25, 0.23, 0.06]), part(ROUND, INK, [0, 0, -0.42], [0.21, 0.2, 0.06]),
  part(SPIKE, INK, [0, -0.02, -0.82], [0.06, 0.34, 0.06], [-Math.PI / 2, 0, 0]),
  part(ROUND, INK, [0, 0, 0.12], [0.18]), part(ROUND, 0xff8a1a, [0, 0.03, 0.36], [0.19, 0.17, 0.15]),
  part(TINY, 0xd81c2c, [-0.11, 0.09, 0.46], [0.08]), part(TINY, 0xd81c2c, [0.11, 0.09, 0.46], [0.08]),
);
const snailShape = () => merge(
  part(SMOOTH, 0xd9b98a, [0, 0.26, 0.2], [0.5, 0.28, 1.45]),
  part(SMOOTH, 0xc4553a, [0, 1.05, -0.25], [0.62, 1, 1.02]),
  part(SMOOTH, 0xf0a05a, [0, 1.05, -0.25], [0.68, 0.66, 0.68]), part(SMOOTH, 0xc4553a, [0, 1.05, -0.25], [0.74, 0.32, 0.34]),
  ...[-1, 1].flatMap(s => [part(ROD, 0xd9b98a, [s * 0.2, 0.75, 1.4], [0.05, 0.7, 0.05], [0.25, 0, s * -0.2]), part(ROUND, 0xffffff, [s * 0.27, 1.12, 1.5], [0.13]), part(TINY, INK, [s * 0.27, 1.12, 1.61], [0.06])]),
);

// A flower with a middle, `n` petals and a stem, lying open to the sky.
const flower = (n, petal, middle, size, y, stem = true, at = [0, 0]) => [
  ...Array.from({ length: n }, (_, i) => {
    const a = i / n * Math.PI * 2;
    return part(SMOOTH, petal, [at[0] + Math.cos(a) * size * 0.6, y, at[1] + Math.sin(a) * size * 0.6], [size * 0.42, size * 0.1, size * 0.27], [0, -a, 0.25]);
  }),
  part(SMOOTH, middle, [at[0], y + size * 0.08, at[1]], [size * 0.3, size * 0.17, size * 0.3]),
  ...(stem ? [part(ROD, 0x3f8a45, [at[0], y / 2, at[1]], [size * 0.06, y, size * 0.06])] : []),
];
const blossomShape = () => {
  const petals = [];
  for (let i = 0; i < 5; i++) {
    const a = i * 1.2566;
    petals.push(part(ROUND, 0xffffff, [Math.cos(a) * 0.27, 0.4, Math.sin(a) * 0.27], [0.22, 0.06, 0.16], [0, -a, 0.3]));
  }
  return merge(...petals, part(ROUND, HONEY, [0, 0.45, 0], [0.15, 0.13, 0.15]));
};
const hoopShape = () => merge(
  part(new THREE.TorusGeometry(1.32, 0.13, 7, 28), 0x3f9a4c, [0, 1.35, 0]),
  ...Array.from({ length: 12 }, (_, i) => {
    const a = i / 12 * Math.PI * 2, x = Math.cos(a) * 1.32, y = 1.35 + Math.sin(a) * 1.32;
    return [part(ROUND, i % 2 ? 0xff7fae : 0xfff3d6, [x, y, 0.1], [0.24, 0.24, 0.1]), part(ROUND, HONEY, [x, y, 0.2], [0.09])];
  }).flat(),
);
const bushShape = leaf => merge(
  part(ROUND, leaf, [0, 0.55, 0], [0.62, 0.72, 0.55], [0, 0.4, 0]),
  part(ROUND, leaf, [0.22, 1.05, 0.1], [0.4, 0.36, 0.38]),
  part(TINY, 0xd8283c, [-0.3, 0.75, 0.42], [0.1]), part(TINY, 0xd8283c, [0.25, 0.5, 0.48], [0.1]), part(TINY, 0xd8283c, [0.05, 1.3, 0.38], [0.09]),
  ...[[-0.6, 0.8, 1], [0.62, 0.7, -1], [0.1, 1.4, 0]].map(([x, y, t]) => part(SPIKE, 0xf3e3b4, [x, y, 0.1], [0.06, 0.34, 0.06], [0, 0, t])),
);
const budShape = () => merge(
  part(ROD, 0x3f8a45, [0, 0.35, 0], [0.12, 0.7, 0.12]),
  part(SMOOTH, 0x4f9a4c, [0, 0.8, 0], [0.62, 0.4, 0.62]),
  part(SMOOTH, 0xe85aa0, [0, 1.25, 0], [0.55, 0.72, 0.55]),
  ...[0, 1, 2, 3, 4].map(i => part(SMOOTH, i % 2 ? 0xff86bd : 0xd23f8a, [Math.cos(i * 1.257) * 0.3, 1.25, Math.sin(i * 1.257) * 0.3], [0.3, 0.72, 0.3])),
);

// What stands beside the path, for each part of the garden. Everything is far bigger than a bee.
const PROPS = [
  [
    () => merge(...flower(8, 0xff5f8f, 0xffd23a, 2.4, 4.6)),
    () => merge(...flower(12, 0xffffff, 0xffc21a, 2, 3.4), ...flower(12, 0xffffff, 0xffc21a, 1.4, 2, true, [2, 1.2])),
    () => merge(...flower(6, 0x8a6af0, 0xffe27a, 2.2, 3.8)),
    () => merge(part(ROD, 0x3f8a45, [0, 1.6, 0], [0.14, 3.2, 0.14]), ...[0, 1, 2, 3, 4].map(i => part(SMOOTH, 0xff4f42, [Math.cos(i * 1.257) * 0.5, 3.7, Math.sin(i * 1.257) * 0.5], [0.6, 1, 0.6]))),
    () => merge(part(ROUND, 0x9a96a4, [0, 0.5, 0], [1.5, 1, 1.2]), part(ROUND, 0xb4b0bd, [1.5, 0.3, 0.6], [0.8, 0.6, 0.7])),
  ],
  [
    () => merge(...Array.from({ length: 11 }, (_, i) => part(SMOOTH, i % 2 ? 0x8fcf5a : 0x6fb84a, [Math.cos(i * 2.4) * (0.5 + i * 0.09), 0.7 + (11 - i) * 0.08, Math.sin(i * 2.4) * (0.5 + i * 0.09)], [0.95, 0.75, 0.95]))),
    () => merge(part(SPIKE, 0xff8a2a, [0, 0.35, 0], [0.8, 1.5, 0.8], [Math.PI, 0, 0]), part(SMOOTH, 0xff8a2a, [0, 1.05, 0], [0.8, 0.3, 0.8]), ...[0, 1, 2, 3, 4, 5].map(i => part(SPIKE, 0x4fa045, [Math.cos(i) * 0.4, 2.4, Math.sin(i) * 0.4], [0.24, 2.8, 0.24], [Math.sin(i) * 0.3, 0, -Math.cos(i) * 0.3]))),
    () => merge(part(ROD, 0xcf6f43, [0, 1.2, 0], [1.2, 2.4, 1.2]), part(ROD, 0xe08855, [0, 2.4, 0], [1.4, 0.5, 1.4]), part(SMOOTH, 0x5aa84a, [0, 3, 0], [1.3, 1, 1.3]), part(ROUND, 0xe8352e, [0.8, 3.2, 0.8], [0.34]), part(ROUND, 0xe8352e, [-0.5, 3.6, 0.7], [0.34])),
    () => merge(part(SMOOTH, 0xff8a1a, [0, 0.95, 0], [1.4, 1, 1.4]), ...[0, 1, 2, 3, 4, 5, 6].map(i => part(SMOOTH, 0xf0740c, [Math.cos(i * 0.9) * 0.75, 0.95, Math.sin(i * 0.9) * 0.75], [0.7, 0.98, 0.7])), part(ROD, 0x5a7a34, [0, 2.1, 0], [0.16, 0.6, 0.16], [0, 0, 0.3])),
  ],
  [
    () => merge(part(ROD, 0xfff0dc, [0, 1.1, 0], [0.5, 2.2, 0.5]), part(SMOOTH, 0xe23a32, [0, 2.2, 0], [1.7, 1, 1.7]), ...[[0.7, 0.8], [-0.8, 0.5], [0, 1.2], [0.2, -0.6], [1.2, -0.2]].map(([x, z]) => part(SMOOTH, 0xfff6e6, [x, 3.05 - (x * x + z * z) * 0.18, z], [0.27, 0.13, 0.27]))),
    () => merge(...flower(12, 0xffffff, 0xffc21a, 1.7, 2.4), ...flower(12, 0xffffff, 0xffc21a, 1.3, 1.5, true, [-1.8, 1])),
    // A gnome.
    () => merge(part(SMOOTH, 0x2f63c8, [0, 1, 0], [1, 1.1, 0.9]), part(BOX, INK, [0, 0.85, 0], [2, 0.24, 1.84]), part(SMOOTH, 0xf2b98c, [0, 2.2, 0], [0.62]), part(SPIKE, 0xffffff, [0, 1.6, 0.6], [0.6, 1.3, 0.35], [Math.PI, 0, 0]), part(SPIKE, 0xe23a32, [0, 3.5, 0], [0.72, 2, 0.72]), part(ROUND, 0xf09a7c, [0, 2.15, 0.65], [0.18])),
    () => merge(...Array.from({ length: 9 }, (_, i) => part(SPIKE, i % 2 ? 0x5fae4a : 0x7cc65a, [Math.cos(i * 2.4) * 0.8, 1.2 + (i % 3) * 0.3, Math.sin(i * 2.4) * 0.8], [0.16, 2.6 + (i % 3) * 0.6, 0.16], [Math.sin(i * 2.4) * 0.3, 0, -Math.cos(i * 2.4) * 0.3]))),
  ],
];

// The bosses. `skin` flashes, and the other parts move.
const makeBoss = id => {
  const group = new THREE.Group(), skin = new THREE.MeshLambertMaterial({ vertexColors: true }), parts = {};
  const mesh = (name, shape, at = [0, 0, 0]) => {
    const m = new THREE.Mesh(shape, skin);
    m.position.set(...at);
    group.add(m);
    parts[name] = m;
  };
  const eyes = (x, y, z, r, white = 0xfff4c8) => [-1, 1].flatMap(s => [part(SMOOTH, white, [s * x, y, z], [r]), part(SMOOTH, INK, [s * x, y, z + r * 0.62], [r * 0.6, r * 0.5, r * 0.5])]);
  if (id === 'toad') {
    mesh('body', merge(
      part(SMOOTH, 0x6d9a3e, [0, 1.3, -0.3], [2.1, 1.4, 1.9]), part(SMOOTH, 0x7dad49, [0, 2.1, 0.6], [1.6, 0.95, 1.2]),
      part(BOX, 0x3d2a30, [0, 1.75, 1.72], [2, 0.09, 0.2]),
      ...eyes(0.85, 2.95, 0.9, 0.42, 0xffd23a),
      ...[[-1.3, 2.1, -0.6], [1.1, 2.4, -0.8], [0, 2.6, -1], [-0.5, 2.5, -1.2], [1.5, 1.7, 0.2]].map(p => part(ROUND, 0x587f30, p, [0.26])),
      ...[-1, 1].flatMap(s => [part(SMOOTH, 0x5f8a36, [s * 1.9, 0.7, -0.6], [0.8, 0.75, 1.3]), part(SMOOTH, 0x6d9a3e, [s * 1.5, 0.3, 1.2], [0.4, 0.35, 0.8]), part(SMOOTH, 0x7dad49, [s * 1.6, 0.14, 1.9], [0.6, 0.14, 0.4])]),
    ));
    mesh('throat', merge(part(SMOOTH, 0xf0dc8a, [0, 0, 0], [1.1, 0.8, 0.8])), [0, 1.2, 1.05]);
  } else if (id === 'hornet') {
    mesh('body', merge(
      part(SMOOTH, 0xe05a1a, [0, 1.7, -1.3], [0.95, 0.9, 1.5]), ...[-0.6, -1.3, -2].map(z => part(SMOOTH, INK, [0, 1.7, z], [0.98 - Math.abs(z + 1.2) * 0.12, 0.93 - Math.abs(z + 1.2) * 0.12, 0.2])),
      part(SPIKE, INK, [0, 1.6, -3], [0.16, 1, 0.16], [-Math.PI / 2, 0, 0]),
      part(SMOOTH, INK, [0, 1.8, 0.3], [0.75]), part(SMOOTH, 0xffa01a, [0, 1.9, 1.15], [0.72, 0.66, 0.55]),
      ...eyes(0.42, 2.1, 1.35, 0.32, 0xd81c2c),
      ...[-1, 1].flatMap(s => [part(SPIKE, INK, [s * 0.22, 1.4, 1.65], [0.12, 0.55, 0.12], [2.6, 0, s * 0.3]), part(BOX, INK, [s * 0.35, 2.75, 1.4], [0.07, 0.9, 0.07], [0.5, 0, s * -0.5]), ...[0, 0.5].map(z => part(BOX, INK, [s * 0.8, 1, z], [0.09, 1, 0.09], [0, 0, s * 0.6]))]),
    ), [0, 0.3, 0]);
    const wings = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, depthWrite: false });
    for (const s of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 6), wings);
      wing.scale.set(1.5, 0.05, 0.6);
      wing.position.set(s * 1.7, 2.9, 0);
      group.add(wing);
      parts[s < 0 ? 'left' : 'right'] = wing;
    }
  } else {
    mesh('body', merge(
      part(BOX, 0xd8322c, [0, 0.95, 0], [5, 0.7, 3]), part(BOX, 0xb02420, [0, 0.55, 0], [5.2, 0.25, 3.2]),
      part(BOX, 0xf0efe8, [0, 0.95, 1.52], [4.2, 0.14, 0.05]),
      part(ROD, 0x3a3a46, [0, 1.75, -0.2], [0.95, 0.9, 0.95]), part(ROD, 0x5a5a68, [0, 2.3, -0.2], [0.6, 0.24, 0.6]), part(BOX, 0x9a9aa8, [1.05, 1.7, 0.2], [0.5, 0.35, 0.4]),
      ...eyes(0.9, 1.5, 1.35, 0.36),
      ...[-1, 1].flatMap(s => [part(ROD, INK, [s * 2.7, 0.6, 1.1], [0.62, 0.35, 0.62], [0, 0, Math.PI / 2]), part(ROD, INK, [s * 2.7, 0.75, -1.2], [0.78, 0.35, 0.78], [0, 0, Math.PI / 2]), part(ROD, 0xf0c030, [s * 2.9, 0.6, 1.1], [0.26, 0.1, 0.26], [0, 0, Math.PI / 2]), part(ROD, 0x3a3a46, [s * 1.5, 2.7, -3], [0.1, 4.4, 0.1], [-0.75, 0, 0])]),
      part(ROD, INK, [0, 4.3, -4.5], [0.13, 3.1, 0.13], [0, 0, Math.PI / 2]),
    ));
    mesh('blade', merge(...[0, 1, 2, 3, 4, 5].map(i => part(SPIKE, 0xdfe6ee, [-2 + i * 0.8, 0.22, 1.75], [0.24, 0.7, 0.1], [Math.PI / 2, 0, 0]))));
  }
  return { id, group, skin, parts };
};
