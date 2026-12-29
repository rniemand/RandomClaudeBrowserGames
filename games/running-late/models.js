// Shapes for Running Late, built from simple parts. Each model is one or two merged geometries, so a room is one or two draws.
// The train runs towards +x and is open towards +z. A room stands on y = 0, centred, and is CELL wide.
// `solid` is lit like everything else; `glow` shines by itself.

const CELL = { w: 2.4, h: 2.15, d: 2.7 };
const CAR = COLS * CELL.w + 1; // From one car to the next.
const merge = parts => THREE.mergeGeometries(parts);
const ICO = new THREE.IcosahedronGeometry(1, 0);

// ---- rooms ----
const WALLS = {
  bunks: 0x5b7a9a, solar: 0x3d4654, boiler: 0x7c4636, battery: 0x46566e, tank: 0x3f7f8c, planter: 0x5f7f4c, stove: 0x9c5b3b, lamp: 0x8d6d3c, store: 0x7b6248,
  condenser: 0x4b7f95, icebox: 0x7fa3b8, workshop: 0x77654f, wind: 0x4d5866, kitchen: 0xb07a45, grabber: 0x8a5a34, dewnet: 0x4a6670, thermopile: 0x6b4a7a,
  digester: 0x5c6b3a, parlour: 0x8c3f52, mirror: 0x5a6270, flywheel: 0x4d5560, lookout: 0x7a5b46,
};
const lit = (color, by) => new THREE.Color(color).multiplyScalar(by).getHex();
const shell = id => {
  const wall = WALLS[id], { w, h, d } = CELL;
  return [
    part(BOX, 0x6a4c36, [0, 0.05, 0], [w - 0.02, 0.1, d]),
    part(BOX, wall, [0, h / 2, -d / 2 + 0.05], [w - 0.04, h, 0.1]),
    part(BOX, lit(wall, 0.72), [0, 0.42, -d / 2 + 0.12], [w - 0.1, 0.7, 0.06]),
    part(BOX, lit(wall, 0.85), [-w / 2 + 0.04, h / 2, -0.55], [0.07, h, d - 1.15]),
    part(BOX, lit(wall, 0.85), [w / 2 - 0.04, h / 2, -0.55], [0.07, h, d - 1.15]),
    part(BOX, 0x3c3431, [-w / 2 + 0.05, h / 2, d / 2 - 0.06], [0.09, h, 0.1]),
    part(BOX, 0x3c3431, [w / 2 - 0.05, h / 2, d / 2 - 0.06], [0.09, h, 0.1]),
    part(BOX, lit(wall, 0.5), [0, h - 0.04, 0], [w + 0.06, 0.09, d + 0.12]),
  ];
};
const deck = id => [
  part(BOX, lit(WALLS[id], 0.8), [0, 0.07, 0], [CELL.w, 0.14, CELL.d]),
  part(BOX, 0x33302f, [0, 0.45, -CELL.d / 2 + 0.05], [CELL.w, 0.05, 0.05]),
  ...[-1, 0, 1].map(x => part(BOX, 0x33302f, [x * 1.12, 0.26, -CELL.d / 2 + 0.05], [0.05, 0.42, 0.05])),
];
const window2 = (x = 0, y = 1.35, color = 0xffd79a) => part(BOX, color, [x, y, -CELL.d / 2 + 0.11], [0.62, 0.5, 0.04]);
const bulb = (x = 0, z = 0) => part(BALL, 0xffe2a8, [x, CELL.h - 0.22, z], [0.09]);
const legs4 = (color, x, y, z, w, d) => [-1, 1].flatMap(i => [-1, 1].map(j => part(BOX, color, [x + i * w, y / 2 + 0.1, z + j * d], [0.07, y, 0.07])));
const pipe = (color, at, long, r = 0.06, turn = [0, 0, 0]) => part(ROD, color, at, [r, long, r], turn);
const FLAT = [0, 0, Math.PI / 2], DEEPWISE = [Math.PI / 2, 0, 0];

const MAKE = {
  bunks: () => ({
    solid: [0.45, 1.25].flatMap((y, i) => [
      part(BOX, 0x5a3f2c, [-0.05, y, -0.65], [2.05, 0.09, 1]), part(BOX, i ? 0xd8785a : 0x5aa0b8, [0.1, y + 0.13, -0.65], [1.6, 0.18, 0.92]), part(BOX, 0xf3ead8, [-0.85, y + 0.14, -0.65], [0.36, 0.16, 0.7]),
    ]).concat([part(BOX, 0x5a3f2c, [0.98, 0.9, -0.2], [0.08, 1.6, 0.08]), part(BOX, 0x8a5a3a, [0.75, 0.3, 0.65], [0.6, 0.4, 0.4]), part(BOX, 0xc9a24b, [0.75, 0.52, 0.65], [0.62, 0.05, 0.42])]),
    glow: [bulb(0.6, 0.2)],
  }),
  solar: () => ({
    solid: [part(BOX, 0x20242c, [0, 0.55, 0], [2.2, 0.08, 1.9], [0, 0, 0.32]), ...legs4(0x8a8f98, 0, 0.45, 0, 0.7, 0.6),
      ...[-0.75, 0, 0.75].flatMap(x => [-0.45, 0.45].map(z => part(BOX, 0x2f63b8, [x * 0.95, 0.6 + x * 0.31, z], [0.64, 0.03, 0.82], [0, 0, 0.32])))],
    glow: [],
  }),
  boiler: () => ({
    solid: [part(ROD, 0x2f3338, [0, 0.98, -0.25], [0.72, 1.9, 0.72], FLAT), part(ROD, 0xb5793c, [-0.55, 0.98, -0.25], [0.75, 0.09, 0.75], FLAT), part(ROD, 0xb5793c, [0.5, 0.98, -0.25], [0.75, 0.09, 0.75], FLAT),
      part(BOX, 0x24262a, [0, 0.22, -0.25], [1.7, 0.25, 0.9]), pipe(0x8a5a34, [0.75, 1.72, -0.25], 0.7, 0.14), part(ROD, 0xe8ddc4, [-0.1, 1.45, 0.42], [0.16, 0.06, 0.16], [Math.PI / 2 - 0.5, 0, 0]), part(SPIKE, 0x1c1a1a, [0.85, 0.28, 0.75], [0.36, 0.4, 0.36])],
    glow: [part(BOX, 0xff7a2a, [-0.1, 0.72, 0.47], [0.62, 0.34, 0.08])],
  }),
  battery: () => ({
    solid: [-0.72, 0, 0.72].flatMap(x => [part(BOX, 0x2f3a44, [x, 0.75, -0.45], [0.6, 1.2, 0.9]), part(BOX, 0xe0a83c, [x, 1.4, -0.45], [0.6, 0.12, 0.9]), pipe(0xd8d0c0, [x - 0.13, 1.53, -0.45], 0.16, 0.06), pipe(0xb04434, [x + 0.13, 1.53, -0.45], 0.16, 0.06)]),
    glow: [-0.72, 0, 0.72].flatMap(x => [0.45, 0.7, 0.95].map(y => part(BOX, 0x7dffa8, [x, y, 0.02], [0.34, 0.12, 0.03]))),
  }),
  tank: () => ({
    solid: [part(ROD, 0x9fb6bd, [0, 1.02, -0.3], [0.85, 1.7, 0.85]), ...[0.45, 1.02, 1.6].map(y => part(ROD, 0x5f767d, [0, y, -0.3], [0.88, 0.09, 0.88])), pipe(0x5f767d, [0.98, 0.9, -0.3], 1.6), part(ROD, 0xc24a34, [0.98, 0.95, 0], [0.18, 0.05, 0.18], DEEPWISE)],
    glow: [part(BOX, 0x6fd6ff, [0, 1.02, 0.56], [0.14, 1.1, 0.04])],
  }),
  planter: () => ({
    solid: [part(BOX, 0x7a5236, [0, 0.36, -0.2], [2.1, 0.5, 1.5]), part(BOX, 0x3a2a20, [0, 0.6, -0.2], [1.95, 0.06, 1.35]), pipe(0x5f767d, [0, 1.95, -0.2], 2.1, 0.05, FLAT)],
    glow: [part(BOX, 0xf7d0ff, [0, 1.88, -0.2], [1.5, 0.05, 0.16])],
  }),
  beans: () => ({
    solid: [-0.75, -0.25, 0.25, 0.75].flatMap((x, i) => [-0.55, 0.15].flatMap(z => [pipe(0x9a7a4a, [x, 1.05, z], 0.95, 0.025), part(ICO, 0x5da548, [x, 0.85 + (i % 2) * 0.1, z], [0.2, 0.26, 0.2]), part(ICO, 0x74bd55, [x + 0.05, 1.22, z], [0.15, 0.2, 0.15]), part(BALL, 0xd95a3a, [x + 0.13, 0.98, z + 0.14], [0.06])])),
    glow: [],
  }),
  stove: () => ({
    solid: [part(BOX, 0x2c2a2c, [0, 0.65, -0.55], [1.1, 0.9, 0.8]), part(BOX, 0x45414a, [0, 1.13, -0.55], [1.25, 0.08, 0.95]), pipe(0x2c2a2c, [0.3, 1.65, -0.7], 1, 0.12), part(BALL, 0x5aa0b8, [-0.25, 1.3, -0.5], [0.2, 0.17, 0.2]), part(BOX, 0xa04a4a, [0, 0.12, 0.5], [1.7, 0.03, 0.9]), part(BOX, 0x6e4a80, [-0.75, 0.4, 0.45], [0.5, 0.55, 0.5])],
    glow: [part(BOX, 0xff8a30, [0, 0.65, -0.14], [0.6, 0.4, 0.04])],
  }),
  lamp: () => ({
    solid: [pipe(0x3a3a3e, [0, 0.7, -0.3], 1.2, 0.06), part(ROD, 0x3a3a3e, [0, 0.14, -0.3], [0.4, 0.08, 0.4]), pipe(0x3a3a3e, [0, 1.92, -0.3], 0.25, 0.04)],
    glow: [part(BALL, 0xfff0b8, [0, 1.42, -0.3], [0.38])],
  }),
  store: () => ({
    solid: [[-0.7, 0.42, -0.7, 0xb08850], [0.05, 0.42, -0.75, 0x9c7440], [0.75, 0.42, -0.7, 0xb9925c], [-0.35, 1.02, -0.75, 0xa47c48], [0.45, 1.02, -0.72, 0x8c683a], [0, 1.5, -0.8, 0xb9925c], [0.75, 0.36, 0.3, 0x6f8a96]].flatMap(([x, y, z, c], i) => [part(BOX, c, [x, y, z], [0.62, i === 5 ? 0.4 : 0.58, 0.62], [0, i * 0.13 - 0.3, 0]), part(BOX, 0x5a3f2c, [x, y + 0.02, z], [0.65, 0.08, 0.65], [0, i * 0.13 - 0.3, 0])]).concat([part(ICO, 0xcaa77a, [-0.6, 0.35, 0.35], [0.34, 0.32, 0.3]), part(ICO, 0xbd986a, [-0.1, 0.32, 0.5], [0.3, 0.28, 0.28])]),
    glow: [bulb(0, 0.4)],
  }),
  condenser: () => ({
    solid: [part(ROD, 0xd6dbe0, [-0.45, 0.85, -0.35], [0.5, 1.4, 0.5]), part(BALL, 0xd6dbe0, [-0.45, 1.55, -0.35], [0.5, 0.3, 0.5]), ...[0.45, 0.75, 1.05, 1.35].map(y => part(ROD, 0xc07a48, [0.6, y, -0.35], [0.4, 0.07, 0.4])), pipe(0xc07a48, [0.1, 1.5, -0.35], 0.9, 0.06, FLAT), part(BOX, 0x5a6a78, [0, 0.16, -0.35], [2, 0.14, 1.1])],
    glow: [part(BOX, 0x8fe8ff, [-0.45, 0.9, 0.16], [0.4, 0.3, 0.04])],
  }),
  icebox: () => ({
    solid: [part(BOX, 0xe8eef2, [-0.3, 0.92, -0.5], [1.35, 1.6, 1]), part(BOX, 0xb7c7d2, [-0.3, 1.02, 0.02], [1.2, 0.04, 0.03]), part(BOX, 0x6a7a88, [0.22, 1.32, 0.05], [0.07, 0.35, 0.06]), part(BOX, 0x6a7a88, [0.22, 0.65, 0.05], [0.07, 0.35, 0.06]), part(ICO, 0xc9efff, [0.8, 0.4, -0.2], [0.32, 0.34, 0.3]), part(ICO, 0xb5e4fa, [0.72, 0.3, 0.45], [0.25, 0.22, 0.24])],
    glow: [part(BOX, 0x9fdcff, [-0.65, 1.55, 0.03], [0.3, 0.08, 0.04])],
  }),
  workshop: () => ({
    solid: [part(BOX, 0x8a6238, [0, 0.92, -0.65], [2, 0.12, 0.8]), ...legs4(0x5a3f2c, 0, 0.8, -0.65, 0.88, 0.3), part(BOX, 0x4a5a66, [-0.55, 1.12, -0.6], [0.4, 0.28, 0.3]), ...[-0.5, -0.2, 0.1, 0.4, 0.7].map((x, i) => part(BOX, [0xc9ccd0, 0xb04434, 0xc9ccd0, 0xe0a83c, 0xc9ccd0][i], [x, 1.62, -1.18], [0.08, 0.36 - (i % 2) * 0.1, 0.05])), part(ROD, 0x9aa0a6, [0.5, 1.12, -0.55], [0.24, 0.1, 0.24], DEEPWISE), part(BOX, 0x8f8478, [0.7, 0.32, 0.4], [0.7, 0.35, 0.5])],
    glow: [bulb(-0.4, -0.3), bulb(0.5, -0.3)],
  }),
  wind: () => ({ solid: [pipe(0xb8bdc4, [0, 1.1, 0], 2, 0.1), part(BALL, 0xe0a83c, [0, 2.15, 0], [0.2]), part(BOX, 0x33302f, [0, 0.25, 0], [0.7, 0.3, 0.7])], glow: [] }),
  blades: () => ({ solid: [0, 1, 2].map(i => { const a = i * Math.PI * 2 / 3; return part(BOX, 0xf0e6d0, [0, Math.cos(a) * 0.6, Math.sin(a) * 0.6], [0.05, 1.15, 0.2], [a, 0, 0]); }), glow: [] }),
  kitchen: () => ({
    solid: [part(BOX, 0xe9dcc0, [0, 0.55, -0.75], [2.1, 0.85, 0.7]), part(BOX, 0x5a4a40, [0, 1.0, -0.75], [2.15, 0.07, 0.75]), part(ROD, 0xb05a3a, [-0.55, 1.17, -0.7], [0.28, 0.28, 0.28]), part(ROD, 0x9aa0a6, [0.1, 1.12, -0.7], [0.22, 0.18, 0.22]), part(BOX, 0xb58b52, [0.4, 0.66, 0.42], [1, 0.07, 0.6]), ...legs4(0x7a5a38, 0.4, 0.55, 0.42, 0.42, 0.22), part(BALL, 0xd8c08a, [0.3, 0.75, 0.42], [0.2, 0.1, 0.14]), ...[-0.6, -0.3, 0, 0.3].map(x => part(ROD, 0xc77a48, [x, 1.75, -1.1], [0.1, 0.1, 0.1]))],
    glow: [bulb(0.4, 0.3), part(BOX, 0xff9a40, [-0.55, 0.55, -0.39], [0.45, 0.3, 0.04])],
  }),
  grabber: () => ({
    solid: [part(ROD, 0x5b5148, [0, 0.3, 0], [0.55, 0.4, 0.55]), part(BOX, 0xe0862c, [0, 0.95, 0.2], [0.24, 1.1, 0.24], [0.5, 0, 0]), part(BOX, 0xe0862c, [0, 1.45, 0.95], [0.2, 0.2, 1.3], [0.15, 0, 0]), part(BOX, 0x33302f, [0, 1.15, 1.55], [0.5, 0.35, 0.1]), part(BOX, 0x4a5a66, [-0.75, 0.6, -0.6], [0.5, 0.9, 0.5])],
    glow: [bulb(0.7, -0.4)],
  }),
  dewnet: () => ({
    solid: [...[-1, 1].map(x => pipe(0x8a6a48, [x * 1.05, 0.95, 0], 1.75, 0.05)), ...Array.from({ length: 7 }, (_, i) => part(BOX, 0xbfe3e8, [0, 0.45 + i * 0.2, 0.12 * Math.sin(i)], [2.1, 0.025, 0.025])), ...Array.from({ length: 9 }, (_, i) => part(BOX, 0xbfe3e8, [-0.96 + i * 0.24, 1.05, 0], [0.025, 1.25, 0.025])), part(ROD, 0x5f8a96, [0, 0.26, 0], [0.16, 2, 0.16], FLAT)],
    glow: [],
  }),
  thermopile: () => ({
    solid: [part(BOX, 0x33303a, [0, 0.25, -0.4], [1.9, 0.3, 1]), ...[-0.7, -0.35, 0, 0.35, 0.7].map((x, i) => part(BOX, i % 2 ? 0x4f86c6 : 0xc65a3a, [x, 0.98, -0.4], [0.2, 1.15, 0.9])), part(BOX, 0xc9a24b, [0, 1.62, -0.4], [1.9, 0.1, 1])],
    glow: [part(BALL, 0xd0a0ff, [-0.8, 1.82, -0.4], [0.12]), part(BALL, 0xd0a0ff, [0.8, 1.82, -0.4], [0.12])],
  }),
  digester: () => ({
    solid: [part(BALL, 0x6f7f3c, [0, 0.95, -0.35], [0.85, 0.8, 0.75]), part(ROD, 0x4a5528, [0, 0.95, -0.35], [0.88, 0.1, 0.78]), ...legs4(0x3a3a2e, 0, 0.5, -0.35, 0.5, 0.4), pipe(0x4a5528, [0.55, 1.75, -0.35], 0.7, 0.09), part(SPIKE, 0x4a3a22, [-0.75, 0.25, 0.65], [0.36, 0.3, 0.36])],
    glow: [part(ROD, 0xc8ff6a, [0, 1, 0.42], [0.2, 0.05, 0.2], DEEPWISE)],
  }),
  parlour: () => ({
    solid: [part(BOX, 0x4f2430, [0, 0.12, 0.1], [2, 0.03, 1.8]), part(BOX, 0xd8a24a, [-0.55, 0.42, -0.5], [0.95, 0.35, 0.6]), part(BOX, 0xd8a24a, [-0.55, 0.78, -0.76], [0.95, 0.55, 0.14]), part(BOX, 0x4a2f22, [0.65, 0.75, -0.95], [0.85, 1.2, 0.35]), part(BOX, 0xf3ead8, [0.65, 0.78, -0.72], [0.75, 0.07, 0.2]), part(BOX, 0xe9dcc0, [-0.3, 1.55, -1.2], [0.5, 0.36, 0.04]), part(ROD, 0x6a4c36, [0.5, 0.45, 0.45], [0.3, 0.06, 0.3])],
    glow: [bulb(0, 0.2), part(ROD, 0xffd0a0, [0.95, 1.5, -0.9], [0.13, 0.2, 0.13])],
  }),
  mirror: () => ({ solid: [pipe(0x8a8f98, [0, 0.55, 0], 0.9, 0.08), part(ROD, 0xc9a24b, [0, 1.15, 0], [0.98, 0.07, 0.98], [0, 0, -0.95]), part(ROD, 0xe8f4ff, [0.05, 1.19, 0], [0.88, 0.05, 0.88], [0, 0, -0.95])], glow: [] }),
  flywheel: () => ({
    solid: [part(ROD, 0x3b4149, [0, 1.05, -0.4], [0.86, 0.28, 0.86], DEEPWISE), part(ROD, 0xc9a24b, [0, 1.05, -0.24], [0.62, 0.06, 0.62], DEEPWISE), part(ROD, 0x3b4149, [0, 1.05, -0.2], [0.5, 0.06, 0.5], DEEPWISE), part(ROD, 0xc9a24b, [0, 1.05, -0.15], [0.14, 0.2, 0.14], DEEPWISE), part(BOX, 0x7a4a3a, [-0.95, 0.55, -0.4], [0.2, 0.95, 0.6]), part(BOX, 0x7a4a3a, [0.95, 0.55, -0.4], [0.2, 0.95, 0.6])],
    glow: [bulb(0.8, 0.3)],
  }),
  lookout: () => ({
    solid: [part(ROD, 0x8a6238, [0, 0.45, 0], [0.8, 0.65, 0.8]), ...[0, 1, 2, 3, 4, 5].map(i => part(BOX, 0x5a3f2c, [Math.cos(i * 1.047) * 0.75, 1.1, Math.sin(i * 1.047) * 0.75], [0.07, 0.7, 0.07])), part(SPIKE, 0xb04434, [0, 1.75, 0], [1.05, 0.6, 1.05]), part(ROD, 0xc9a24b, [0.55, 1.15, 0.2], [0.1, 0.8, 0.1], [0, 0, 1.3])],
    glow: [part(BALL, 0xffe2a8, [0, 1.35, 0], [0.13])],
  }),
};

// Rare plants, by look. They stand in the bed of a garden.
const LOOKS = {
  fern: c => Array.from({ length: 11 }, (_, i) => { const a = i * 2.4, r = 0.25 + (i % 3) * 0.12; return part(SPIKE, i % 2 ? c : lit(c, 0.75), [Math.cos(a) * r, 0.95 + (i % 4) * 0.08, Math.sin(a) * r * 0.8 - 0.2], [0.13, 0.95, 0.07], [Math.sin(a) * 0.6, 0, -Math.cos(a) * 0.6]); }),
  moss: c => Array.from({ length: 13 }, (_, i) => part(BALL, i % 2 ? c : lit(c, 0.7), [Math.cos(i * 2.4) * (i * 0.062), 0.7, Math.sin(i * 2.4) * i * 0.045 - 0.2], [0.24, 0.12 + (i % 3) * 0.08, 0.22])),
  flower: c => [-0.55, 0, 0.55].flatMap((x, i) => [pipe(0x4f8a42, [x, 0.95, -0.2], 0.75, 0.035), part(ICO, 0x5da548, [x, 0.72, -0.2], [0.26, 0.12, 0.2]), ...[0, 1, 2, 3, 4].map(k => part(BALL, c, [x + Math.cos(k * 1.257 + i) * 0.17, 1.38 + Math.sin(k * 1.257 + i) * 0.17, -0.12], [0.14, 0.14, 0.05])), part(BALL, 0xffe08a, [x, 1.38, -0.07], [0.1])]),
  bell: c => [-0.5, 0.05, 0.55].flatMap((x, i) => [pipe(0x4f8a42, [x, 1, -0.2], 0.9 + i * 0.1, 0.035), part(SPIKE, c, [x + 0.18, 1.35, -0.15], [0.2, 0.36, 0.2]), part(BALL, 0xffe08a, [x + 0.18, 1.15, -0.15], [0.07]), pipe(0x4f8a42, [x + 0.09, 1.53, -0.18], 0.22, 0.03, FLAT)]),
  vine: c => [pipe(0x7a5a38, [-0.6, 1.1, -0.35], 1.1, 0.04), pipe(0x7a5a38, [0.6, 1.1, -0.35], 1.1, 0.04), pipe(0x7a5a38, [0, 1.6, -0.35], 1.3, 0.04, FLAT), ...Array.from({ length: 15 }, (_, i) => part(ICO, i % 2 ? c : lit(c, 0.75), [-0.65 + (i % 5) * 0.32, 0.75 + Math.floor(i / 5) * 0.36 + (i % 2) * 0.08, -0.25], [0.17, 0.14, 0.1]))],
  spike: c => [[0, 1.15], [-0.45, 0.8], [0.45, 0.9], [-0.2, 0.65], [0.72, 0.55]].map(([x, h]) => part(SPIKE, c, [x, 0.6 + h / 2, -0.2 + (h - 0.8) * 0.4], [0.17, h, 0.17], [0, 0, -x * 0.3])).concat([part(ICO, lit(c, 0.6), [0, 0.68, -0.15], [0.55, 0.12, 0.35])]),
  tree: c => [pipe(0x6a4c36, [0, 0.95, -0.2], 0.75, 0.09), ...[[0, 1.45, 0.42], [-0.38, 1.3, 0.3], [0.4, 1.34, 0.3]].map(([x, y, r]) => part(ICO, 0x5a9a4a, [x, y, -0.2], [r, r * 0.8, r])), ...[[-0.3, 1.2], [0.15, 1.32], [0.45, 1.18], [0, 1.6]].map(([x, y]) => part(BALL, c, [x, y, 0.15], [0.1]))],
  root: c => [[-0.5, 0.28], [0.05, 0.36], [0.58, 0.25]].flatMap(([x, r]) => [part(BALL, c, [x, 0.72, -0.15], [r, r * 0.75, r]), ...[-0.4, 0, 0.4].map(t => part(SPIKE, 0x5da548, [x + t * 0.3, 1.1, -0.15], [0.06, 0.45, 0.04], [0, 0, -t]))]),
  grass: c => Array.from({ length: 26 }, (_, i) => part(SPIKE, i % 2 ? c : lit(c, 0.8), [-0.85 + (i % 13) * 0.14, 0.95, i < 13 ? -0.45 : 0.05], [0.055, 0.6 + (i * 7 % 5) * 0.09, 0.04], [0, 0, Math.sin(i * 3) * 0.25])),
};

const cache = new Map();
const once = (key, make) => {
  if (!cache.has(key)) cache.set(key, make());
  return cache.get(key);
};
const roomShape = id => once(`room ${id}`, () => {
  const { solid, glow } = MAKE[id]();
  const base = id === 'beans' || id === 'blades' ? [] : ROOMS[id].roof ? deck(id) : [...shell(id), ...(id === 'bunks' || id === 'parlour' || id === 'kitchen' ? [part(BOX, 0x3c3431, [0, 1.35, -CELL.d / 2 + 0.1], [0.72, 0.6, 0.03])] : [])];
  const shine = [...glow, ...(id === 'parlour' ? [window2(0.15, 1.35)] : [])];
  return { solid: merge([...base, ...solid]), glow: shine.length ? merge(shine) : null };
});
const plantShape = id => once(`plant ${id}`, () => merge(LOOKS[PLANT[id].look](PLANT[id].color)));

// ---- people ----
const COATS = [0xd8573a, 0x3f8fa8, 0xe0a83c, 0x7a5aa0, 0x5f9a58, 0xc25a86, 0x4a63a8, 0xb06a3a];
const personShape = i => once(`person ${i % COATS.length}`, () => merge([
  part(ROD, COATS[i % COATS.length], [0, 0.55, 0], [0.2, 0.62, 0.16]), part(BALL, [0xe8b48c, 0x8a5a3c, 0xc98a5c, 0x5f3d2a][i % 4], [0, 1.02, 0], [0.17]),
  part(ROD, 0x33303a, [-0.08, 0.16, 0], [0.07, 0.3, 0.07]), part(ROD, 0x33303a, [0.08, 0.16, 0], [0.07, 0.3, 0.07]),
  i % 3 ? part(ROD, lit(COATS[(i + 3) % COATS.length], 0.7), [0, 1.16, 0], [0.18, 0.1, 0.18]) : part(BALL, 0x4a2f22, [0, 1.1, -0.03], [0.175, 0.13, 0.17]),
]));

// ---- the train ----
const PAINT = { plain: [0xb8452f, 0xe9c46a], smoky: [0x34383f, 0xd8742c], glass: [0x3f8f6a, 0xe9f0d8], magpie: [0x23262e, 0xf0f0ea], late: [0x2f3f7a, 0xcfd8ff] };
const engineShape = kind => once(`engine ${kind}`, () => {
  const [body, trim] = PAINT[kind];
  // The front is at x = 0.
  return {
    solid: merge([
      part(BOX, 0x2a2a2e, [-3.9, 0.85, 0], [7.8, 0.35, 2.5]), part(BOX, body, [-5.9, 2.25, 0], [3.1, 2.4, 2.6]), part(BOX, trim, [-5.9, 3.52, 0], [3.5, 0.16, 2.9]), part(BOX, trim, [-5.9, 1.35, 0], [3.14, 0.14, 2.64]),
      part(ROD, body, [-2.7, 1.85, -0.15], [0.98, 3.6, 0.98], FLAT), ...[-3.9, -2.7, -1.5].map(x => part(ROD, trim, [x, 1.85, -0.15], [1.01, 0.12, 1.01], FLAT)), part(ROD, 0x2a2a2e, [-0.85, 1.85, -0.15], [1.02, 0.25, 1.02], FLAT), part(ROD, trim, [-0.7, 1.85, -0.15], [0.5, 0.1, 0.5], FLAT),
      pipe(0x2a2a2e, [-1.5, 3.1, -0.15], 0.9, 0.24), part(ROD, trim, [-1.5, 3.55, -0.15], [0.34, 0.14, 0.34]), part(BALL, trim, [-3.2, 2.85, -0.15], [0.36, 0.3, 0.36]),
      part(BOX, 0x2a2a2e, [-0.15, 0.95, 0], [0.3, 0.5, 2.5]), ...[-0.8, 0.8].map(z => part(ROD, 0x8a8f98, [0.1, 1, z], [0.22, 0.3, 0.22], FLAT)),
      part(BOX, 0x3a3f47, [-5.9, 2.7, 1.29], [1.9, 0.95, 0.06]),
    ]),
    glow: merge([part(BOX, 0xffdf9a, [-6.4, 2.7, 1.33], [0.8, 0.75, 0.03]), part(BOX, 0xffdf9a, [-5.45, 2.7, 1.33], [0.8, 0.75, 0.03]), part(ROD, 0xfff4cc, [-0.62, 2.62, -0.15], [0.26, 0.2, 0.26], FLAT)]),
  };
});
const ploughShape = n => once(`plough ${n}`, () => merge([
  part(BOX, 0x8a8f98, [0.5, 0.75, 0.62], [0.12, 0.6 + n * 0.25, 1.5], [0, 0.55, 0]), part(BOX, 0x8a8f98, [0.5, 0.75, -0.62], [0.12, 0.6 + n * 0.25, 1.5], [0, -0.55, 0]),
  ...(n > 1 ? [part(BOX, 0xe0a83c, [0.58, 1.05, 0.62], [0.12, 0.12, 1.5], [0, 0.55, 0]), part(BOX, 0xe0a83c, [0.58, 1.05, -0.62], [0.12, 0.12, 1.5], [0, -0.55, 0])] : []),
]));
const carShape = () => once('car', () => merge([
  part(BOX, 0x4a3a30, [0, 1.0, 0], [COLS * CELL.w + 0.2, 0.22, 2.8]), part(BOX, 0x2a2a2e, [0, 0.78, 0], [COLS * CELL.w - 0.4, 0.26, 1.7]), part(BOX, 0x2a2a2e, [COLS * CELL.w / 2 + 0.45, 0.85, 0], [1, 0.14, 0.3]),
  ...[-2.5, 2.5].map(x => part(BOX, 0x3a3f47, [x, 0.62, 0], [1.9, 0.3, 2])),
]));
const wheelShape = () => once('wheel', () => merge([part(ROD, 0x24262a, [0, 0, 0], [0.42, 0.16, 0.42], DEEPWISE), part(ROD, 0x9aa0a6, [0, 0, 0.06], [0.3, 0.1, 0.3], DEEPWISE), part(BOX, 0x24262a, [0, 0, 0.12], [0.56, 0.07, 0.03]), part(BOX, 0x24262a, [0, 0, 0.12], [0.07, 0.56, 0.03])]));
const DECK_Y = 1.1; // The floor of the first rooms.

// ---- beside the line ----
const TINT = { scrap: 0xe08a4a, parts: 0x6fb0ff, fuel: 0xffc93f, ice: 0x9fe8ff, food: 0x9be06a, rock: 0xff5a4a };
const goodsShape = (kind, look) => once(`goods ${kind} ${look}`, () => merge({
  scrap: () => [part(BOX, 0x9a5a3a, [0, 0.3, 0], [1.1, 0.12, 0.8], [0.3, look, 0.2]), part(BOX, 0x7f868d, [0.25, 0.45, 0.1], [0.9, 0.1, 0.5], [-0.5, 1 + look, 0.4]), part(ROD, 0xb06a42, [-0.35, 0.35, 0.1], [0.36, 0.12, 0.36], [1.2, 0, 0.4]), pipe(0x8a4a30, [0.1, 0.6, -0.1], 1.3, 0.07, [0.6, 0, 0.9]), part(BOX, 0x6a4c3a, [-0.1, 0.16, -0.3], [0.7, 0.3, 0.4], [0, look * 2, 0])],
  parts: () => [part(BOX, 0x3f6fae, [0, 0.38, 0], [0.95, 0.68, 0.7]), part(BOX, 0x27456e, [0, 0.38, 0], [1, 0.12, 0.74]), part(BOX, 0xe9e2cc, [0, 0.74, 0], [0.98, 0.07, 0.73]), part(ROD, 0xc9a24b, [0.1, 0.84, 0], [0.24, 0.12, 0.24]), part(ROD, 0x9aa0a6, [0.1, 0.92, 0], [0.1, 0.1, 0.1])],
  fuel: () => (look ? [part(SPIKE, 0x26242a, [0, 0.35, 0], [0.75, 0.7, 0.65]), ...[0, 1, 2, 3, 4].map(i => part(ICO, i % 2 ? 0x3a3740 : 0x1d1b20, [Math.cos(i * 1.3) * 0.55, 0.2, Math.sin(i * 1.3) * 0.45], [0.24, 0.2, 0.22]))]
    : [[0, 0.2, -0.24], [0, 0.2, 0.24], [0, 0.58, 0]].flatMap(([x, y, z]) => [part(ROD, 0x7a5236, [x, y, z], [0.22, 1.25, 0.22], FLAT), part(ROD, 0xe0bd8a, [x + 0.02, y, z], [0.17, 1.27, 0.17], FLAT)])),
  ice: () => [part(ICO, 0xc9efff, [0, 0.45, 0], [0.62, 0.6, 0.5], [0, look, 0.3]), part(ICO, 0x9fdcf5, [0.45, 0.25, 0.2], [0.34, 0.3, 0.3]), part(ICO, 0xe8faff, [-0.42, 0.22, 0.2], [0.3, 0.26, 0.28])],
  food: () => [part(BOX, 0xb08850, [0, 0.26, 0], [1, 0.45, 0.7]), part(BOX, 0x7a5a38, [0, 0.27, 0.36], [1.04, 0.1, 0.04]), ...[0, 1, 2, 3, 4, 5].map(i => part(BALL, [0xe05a3a, 0xe8a030, 0x7ac050][(i + look) % 3], [-0.32 + (i % 3) * 0.32, 0.55, i < 3 ? -0.15 : 0.17], [0.18])), part(SPIKE, 0x5da548, [0.1, 0.8, 0], [0.12, 0.3, 0.12])],
  rock: () => [part(ICO, 0x8a7a70, [0, 0.8, 0.1], [1.15, 1, 1.2], [look, look * 2, 0]), part(ICO, 0x6f625a, [0.7, 0.5, 0.8], [0.7, 0.6, 0.6]), part(ICO, 0x9a8a7e, [-0.4, 0.5, -0.9], [0.8, 0.6, 0.7])],
}[kind]()));

const platformShape = () => once('platform', () => merge([
  part(BOX, 0x8f8478, [0, 0.5, -4.6], [26, 1, 4]), part(BOX, 0xe9e2cc, [0, 1.02, -2.75], [26, 0.05, 0.25]), ...[-9, -3, 3, 9].map(x => pipe(0x3a5a52, [x, 2.5, -4], 3, 0.1)),
  part(BOX, 0x3f7a6a, [0, 4.1, -4.2], [22, 0.16, 3.4], [0.12, 0, 0]), part(BOX, 0xa8694a, [0, 2.4, -6.2], [16, 2.8, 1.6]), part(BOX, 0x5a3f2c, [-6, 1.4, -4.6], [2.4, 0.12, 0.6]), part(BOX, 0x5a3f2c, [6, 1.4, -4.6], [2.4, 0.12, 0.6]), part(BOX, 0x26405a, [0, 3.2, -3.4], [4, 0.7, 0.1]),
]));
const platformGlow = () => once('platform glow', () => merge([...[-9, -3, 3, 9].map(x => part(BALL, 0xffe2a8, [x, 3.7, -3.6], [0.2])), ...[-5, -1.7, 1.7, 5].map(x => part(BOX, 0xffcf80, [x, 2.5, -5.38], [1.3, 1.2, 0.05]))]));

// ---- scenery ----
// Each region has three stretches of country, drawn over and over. They repeat every WIDE.
const WIDE = 120, BACK = -95, FRONT = 110;
const LANDS = [
  { ground: [0xd9c3a0, 0xb8a184, 0xefe0c4], hill: 5, far: [0x9a7f8a, 8] },
  { ground: [0xa89a4c, 0x7f8440, 0xc9b25e], hill: 6, far: [0x6f7a62, 12] },
  { ground: [0x7d6a62, 0x5d5250, 0x94806f], hill: 3, far: [0x5a4a58, 26] },
  { ground: [0x3f7f94, 0x35708a, 0x5f9aa6], hill: 0, far: [0x5f7f94, 7] },
  { ground: [0xc4d2de, 0x93a3b5, 0xf4f8fb], hill: 17, far: [0xa9bccd, 34] },
];
const wave = (x, z, k) => {
  const t = x / WIDE * Math.PI * 2;
  return Math.sin(t * 2 + z * 0.11 + k) * 0.5 + Math.sin(t * 5 - z * 0.17 + k * 2) * 0.28 + Math.sin(t * 9 + z * 0.31 + k * 3) * 0.14;
};
const lift = (land, x, z) => {
  const off = z < 0 ? Math.max(0, -z - 9) / 60 : Math.max(0, z - 17) / 60;
  const near = Math.abs(z) < 3 ? 0 : -0.35;
  if (land === 3) return Math.abs(z) < 11 ? near : -3.2;
  return near + (z < 0 ? 1 : -0.6) * LANDS[land].hill * off * (1.1 + wave(x, z, land)) + wave(x * 3, z * 2, land) * Math.min(0.5, off * 4);
};
const landShape = (land, v) => {
  const { ground } = LANDS[land], { fraction, pick } = dice(land * 10 + v + 5);
  const xs = 40, zs = [BACK, -78, -64, -52, -43, -35, -28, -22, -17, -13, -10.5, -8, -5.5, -3.2, -2.6, 2.6, 3.2, 6, 9, 10.8, 13, 17, 22, 28, 38, 60, FRONT];
  const at = [], colors = [], [a, b, c] = ground.map(g => new THREE.Color(g)), stone = new THREE.Color(0x8a7c70), col = new THREE.Color();
  const corner = (i, j) => { const x = i / xs * WIDE, z = zs[j]; return [x, lift(land, x, z), z]; };
  for (let i = 0; i < xs; i++) for (let j = 0; j < zs.length - 1; j++) {
    const p = corner(i, j), q = corner(i, j + 1), r = corner(i + 1, j + 1), s = corner(i + 1, j);
    for (const tri of [[p, q, r], [p, r, s]]) {
      const n = wave(tri[0][0] * 2, tri[1][2] * 3, land + 4) * 0.5 + fraction() * 0.35 + 0.35, z = (tri[0][2] + tri[1][2] + tri[2][2]) / 3;
      col.copy(a).lerp(n > 0.5 ? c : b, Math.min(1, Math.abs(n - 0.5) * 1.5));
      if (Math.abs(z) < 3.1 || (land === 3 && Math.abs(z) < 10.9)) col.lerp(stone, land === 3 ? 0.9 : 0.65).multiplyScalar(0.85 + fraction() * 0.2);
      for (const v3 of tri) at.push(...v3), colors.push(col.r, col.g, col.b);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(at), 3));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(colors), 3));
  g.computeVertexNormals();
  const parts = [g];
  const spot = (near, far, side) => { const x = fraction() * WIDE, z = side * (near + fraction() ** 1.4 * (far - near)); return [x, lift(land, x, z), z]; };
  const add = (n, near, far, make, side = -1) => { for (let i = 0; i < n; i++) { const [x, y, z] = spot(near, far, side); parts.push(...make(x, y, z, fraction)); } };
  // On the viewer's side only low things, which cannot hide the train.
  const low = { 0: [0xf4ead4, 0xcbb592], 1: [0x8a9a3f, 0xb5862f], 2: [0x6f5f58, 0x8a5a44], 4: [0xf4f8fb, 0x7f8c9c] }[land];
  if (low) add(16, 15, 60, (x, y, z, f) => [part(land === 1 ? SPIKE : ICO, low[f() > 0.5 ? 1 : 0], [x, y + 0.2, z], [0.3 + f() * 0.7, 0.25 + f() * 0.5, 0.3 + f() * 0.6], [0, f() * 3, 0])], 1);
  if (land === 0) {
    add(12, 9, 60, (x, y, z, f) => [part(ICO, 0xf4ead4, [x, y, z], [1 + f() * 2, 0.6 + f(), 1 + f()], [0, f() * 3, 0])]);
    add(v === 1 ? 2 : 1, 20, 45, (x, y, z, f) => { const t = f() * 0.5 - 0.25, s = 1 + f() * 0.5; return [part(BOX, 0x7a3f34, [x, y + 2.2 * s, z], [16 * s, 4 * s, 4.5 * s], [0.3, t, 0.12]), part(BOX, 0x9a8a78, [x, y + 4.4 * s, z], [15 * s, 0.4, 4.2 * s], [0.3, t, 0.12]), part(BOX, 0xd8cdb8, [x - 4 * s, y + 6 * s, z], [3.5 * s, 3 * s, 3 * s], [0.3, t, 0.12]), part(ROD, 0xb5523a, [x - 4 * s, y + 8.6 * s, z], [0.7 * s, 2.5 * s, 0.7 * s], [0.3, t, 0.12])]; });
    add(5, 10, 30, (x, y, z, f) => [pipe(0x8a6a4a, [x, y + 1.3, z], 3, 0.12, [f() * 0.5, 0, f() * 0.6 - 0.3])]);
    if (v === 2) for (let i = 0; i < 6; i++) parts.push(part(new THREE.TorusGeometry(3.4 - Math.abs(i - 2.5) * 0.5, 0.2, 5, 9, Math.PI), 0xefe6d2, [40 + i * 2.4, lift(0, 40, -16), -16], [1], [0, 1.45, 0]));
  } else if (land === 1) {
    for (let r = 0; r < 4; r++) for (let i = 0; i < 9; i++) { const x = i * 13 + r * 4 + fraction() * 3, z = -(11 + r * 8 + fraction() * 2), y = lift(1, x, z), s = 0.8 + fraction() * 0.6; parts.push(pipe(0x5f4632, [x, y + 0.9 * s, z], 2 * s, 0.17 * s), part(ICO, pick([0x6f8a3a, 0x8a9a3f, 0xb5862f, 0xa8602c]), [x, y + 2.7 * s, z], [1.6 * s, 1.3 * s, 1.5 * s], [0, fraction() * 3, 0])); }
    add(1, 24, 40, (x, y, z) => [part(BOX, 0x9a4a38, [x, y + 2, z], [7, 4, 5]), part(ROD, 0x5a4a44, [x, y + 4.2, z], [3.2, 7.2, 1.6], FLAT), part(ROD, 0xb8bdc4, [x + 6, y + 3.6, z], [1.4, 7.6, 1.4]), part(BALL, 0x9aa0a6, [x + 6, y + 7.4, z], [1.4, 0.8, 1.4])]);
    add(12, 9, 26, (x, y, z, f) => [part(SPIKE, 0xc9b25e, [x, y + 0.4, z], [0.7, 1 + f() * 0.7, 0.7])]);
  } else if (land === 2) {
    add(11, 16, 80, (x, y, z, f) => { const h = 5 + f() * 15, w = 4 + f() * 5; return [part(BOX, pick([0x6a5650, 0x7c5a4a, 0x57525e]), [x, y + h / 2, z], [w, h, 4 + f() * 3]), part(BOX, 0x3f3a40, [x + w * 0.2, y + h, z], [w * 0.5, 1.6, 2]), ...[0, 1, 2].map(k => part(BOX, k ? 0x33303a : 0x8a6a4a, [x - w * 0.3 + k * w * 0.3, y + h * 0.6, z + 3.6], [0.9, 1.3, 0.1]))]; });
    add(4, 18, 60, (x, y, z, f) => { const h = 18 + f() * 16; return [part(new THREE.CylinderGeometry(0.75, 1.25, 1, 10), 0x9a5a44, [x, y + h / 2, z], [1.2, h, 1.2]), part(ROD, 0xe0d2bc, [x, y + h * 0.9, z], [1.1, 1.2, 1.1])]; });
    add(8, 9, 16, (x, y, z, f) => [part(BOX, 0x7a665c, [x, y + 0.3, z], [1.5 + f(), 0.8, 1], [f(), f() * 3, 0.2])]);
  } else if (land === 3) {
    add(6, 18, 70, (x, y, z, f) => { const h = 2 + f() * 5; return [part(BOX, pick([0x9a7a6a, 0x8a8f98, 0xb09a7a]), [x, -3.2 + h / 2, z], [4 + f() * 3, h, 4]), part(SPIKE, 0x7a3f34, [x, -3.2 + h + 1, z], [3.6, 2.4, 3.6], [0, 0.785, 0])]; });
    add(5, 15, 50, (x, y, z, f) => [pipe(0x5a4a40, [x, -1.6, z], 4, 0.18), part(BALL, f() > 0.5 ? 0xd8573a : 0xe9c46a, [x + 4, -2.9, z], [0.7])]);
    add(1, 28, 45, (x, y, z) => [part(ROD, 0xe9e2cc, [x, 1.5, z], [1.6, 10, 1.6]), part(ROD, 0xb8452f, [x, 2.5, z], [1.65, 2, 1.65]), part(ROD, 0x33303a, [x, 7, z], [1.2, 1.4, 1.2]), part(SPIKE, 0xb8452f, [x, 8.5, z], [1.7, 1.6, 1.7])]);
    for (let i = 0; i < 12; i++) for (const z of [-11, 11]) parts.push(part(BOX, 0x7d7268, [i * 10 + 5, -1.6, z], [2.4, 3.2, 1.4]));
  } else {
    add(26, 9, 50, (x, y, z, f) => { const s = 0.8 + f() * 1.1; return [pipe(0x5a4538, [x, y + 0.4 * s, z], 1.2 * s, 0.15 * s), part(SPIKE, 0x3f6a62, [x, y + 1.7 * s, z], [1.2 * s, 2.4 * s, 1.2 * s]), part(SPIKE, 0xeaf3f8, [x, y + 2.7 * s, z], [0.8 * s, 1.5 * s, 0.8 * s])]; });
    add(8, 14, 70, (x, y, z, f) => [part(ICO, 0x7f8c9c, [x, y + 1, z], [2 + f() * 3, 2 + f() * 4, 2 + f() * 2], [0, f() * 3, 0]), part(ICO, 0xf4f8fb, [x, y + 2.5, z], [1.8 + f() * 2, 1.8 + f() * 2, 1.6], [0, f() * 3, 0])]);
  }
  return merge(parts);
};
const farShape = land => {
  const [color, high] = LANDS[land].far, { fraction } = dice(land + 77), parts = [];
  for (let i = 0; i < 34; i++) {
    const h = high * (0.5 + fraction() * 0.9), x = i / 34 * 480;
    parts.push(land === 2 ? part(BOX, lit(color, 0.7 + fraction() * 0.4), [x, h / 2 - 3, -150 - fraction() * 30], [6 + fraction() * 12, h, 8]) : part(SPIKE, lit(color, 0.75 + fraction() * 0.35), [x, h / 2 - 4, -150 - fraction() * 40], [14 + fraction() * 18, h * 1.3, 16], [0, fraction() * 3, 0]));
  }
  return merge(parts);
};
