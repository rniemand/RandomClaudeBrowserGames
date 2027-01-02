// Buildings: rooms that stand on a railway car, open to the front. { solid, glow }. First made for Running Late. How to use it: ../README.md.
// Needs: basics.js, scene.js, kits/running-late.js.
Assets.pack('buildings/train-rooms', {
  'room-bunks': { title: 'Room: bunks', tags: 'room train machine' },
  'room-solar': { title: 'Room: solar', tags: 'room train machine' },
  'room-boiler': { title: 'Room: boiler', tags: 'room train machine' },
  'room-battery': { title: 'Room: battery', tags: 'room train machine' },
  'room-tank': { title: 'Room: tank', tags: 'room train machine' },
  'room-planter': { title: 'Room: planter', tags: 'room train machine' },
  'room-beans': { title: 'Room: beans', tags: 'room train machine' },
  'room-stove': { title: 'Room: stove', tags: 'room train machine' },
  'room-lamp': { title: 'Room: lamp', tags: 'room train machine' },
  'room-store': { title: 'Room: store', tags: 'room train machine' },
  'room-condenser': { title: 'Room: condenser', tags: 'room train machine' },
  'room-icebox': { title: 'Room: icebox', tags: 'room train machine' },
  'room-workshop': { title: 'Room: workshop', tags: 'room train machine' },
  'room-wind': { title: 'Room: wind', tags: 'room train machine' },
  'room-blades': { title: 'Room: blades', tags: 'room train machine' },
  'room-kitchen': { title: 'Room: kitchen', tags: 'room train machine' },
  'room-grabber': { title: 'Room: grabber', tags: 'room train machine' },
  'room-dewnet': { title: 'Room: dewnet', tags: 'room train machine' },
  'room-thermopile': { title: 'Room: thermopile', tags: 'room train machine' },
  'room-digester': { title: 'Room: digester', tags: 'room train machine' },
  'room-parlour': { title: 'Room: parlour', tags: 'room train machine' },
  'room-mirror': { title: 'Room: mirror', tags: 'room train machine' },
  'room-flywheel': { title: 'Room: flywheel', tags: 'room train machine' },
  'room-lookout': { title: 'Room: lookout', tags: 'room train machine' },
}, () => {
  const { CELL, lit, FLAT, pipe, DEEPWISE, ICO, merge } = Assets.kit('running-late');

  // ---- rooms ----
  const WALLS = {
    bunks: 0x5b7a9a, solar: 0x3d4654, boiler: 0x7c4636, battery: 0x46566e, tank: 0x3f7f8c, planter: 0x5f7f4c, stove: 0x9c5b3b, lamp: 0x8d6d3c, store: 0x7b6248,
    condenser: 0x4b7f95, icebox: 0x7fa3b8, workshop: 0x77654f, wind: 0x4d5866, kitchen: 0xb07a45, grabber: 0x8a5a34, dewnet: 0x4a6670, thermopile: 0x6b4a7a,
    digester: 0x5c6b3a, parlour: 0x8c3f52, mirror: 0x5a6270, flywheel: 0x4d5560, lookout: 0x7a5b46,
  };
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

  const OPEN = ['solar', 'wind', 'dewnet', 'mirror', 'lookout'];
  const roomShape = (id, open = OPEN.includes(id)) => keep(`room ${id}`, () => {
    const { solid, glow } = MAKE[id]();
    const base = id === 'beans' || id === 'blades' ? [] : open ? deck(id) : [...shell(id), ...(id === 'bunks' || id === 'parlour' || id === 'kitchen' ? [part(BOX, 0x3c3431, [0, 1.35, -CELL.d / 2 + 0.1], [0.72, 0.6, 0.03])] : [])];
    const shine = [...glow, ...(id === 'parlour' ? [window2(0.15, 1.35)] : [])];
    return { solid: merge([...base, ...solid]), glow: shine.length ? merge(shine) : null };
  });

  return {
    ...Assets.each('room-', MAKE, roomShape),
  };
});
