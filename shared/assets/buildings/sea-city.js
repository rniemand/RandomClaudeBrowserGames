// Buildings: the quarters of a white city on a hill. One shape each. First made for High and Dry. How to use it: ../README.md.
// Needs: scene.js, kits/high-and-dry.js.
Assets.pack('buildings/sea-city', {
  'sea-house1': { title: 'House 1', tags: 'city mediterranean' },
  'sea-house2': { title: 'House 2', tags: 'city mediterranean' },
  'sea-house3': { title: 'House 3', tags: 'city mediterranean' },
  'sea-house4': { title: 'House 4', tags: 'city mediterranean' },
  'sea-stall': { title: 'Stall', tags: 'city mediterranean' },
  'sea-hall': { title: 'Hall', tags: 'city mediterranean' },
  'sea-belfry': { title: 'Belfry', tags: 'city mediterranean' },
  'sea-chapel': { title: 'Chapel', tags: 'city mediterranean' },
  'sea-tree': { title: 'Tree', tags: 'city mediterranean nature plant' },
  'sea-cypress': { title: 'Cypress', tags: 'city mediterranean nature tree' },
  'sea-blossom': { title: 'Blossom', tags: 'city mediterranean nature tree' },
  'sea-bed': { title: 'Bed', tags: 'city mediterranean flowers nature' },
  'sea-fountain': { title: 'Fountain', tags: 'city mediterranean' },
  'sea-pavilion': { title: 'Pavilion', tags: 'city mediterranean' },
  'sea-ship': { title: 'Ship', tags: 'city mediterranean boat vehicle' },
  'sea-crane': { title: 'Crane', tags: 'city mediterranean harbour machine' },
  'sea-store': { title: 'Store', tags: 'city mediterranean' },
  'sea-library': { title: 'Library', tags: 'city mediterranean' },
  'sea-study': { title: 'Study', tags: 'city mediterranean' },
  'sea-observatory': { title: 'Observatory', tags: 'city mediterranean' },
  'sea-dish': { title: 'Dish', tags: 'city mediterranean' },
  'sea-obelisk': { title: 'Obelisk', tags: 'city mediterranean' },
  'sea-arch': { title: 'Arch', tags: 'city mediterranean' },
  'sea-lamp': { title: 'Lamp', tags: 'city mediterranean light' },
  'sea-pennant': { title: 'Pennant', tags: 'city mediterranean' },
  'sea-pillar': { title: 'Pillar', tags: 'city mediterranean' },
  'sea-coral': { title: 'Coral', tags: 'city mediterranean sea nature' },
  'sea-wall': { title: 'Wall', tags: 'city mediterranean' },
  'sea-citadel': { title: 'Citadel, in stages', tags: 'castle tower palace', looks: { Low: [0], Half: [3], High: [6] } },
}, () => {
  const { bit, STONE, WOOD, LAMP, join, ROOF, TEAL, STONE2, DRUM, CONE, GOLD, BLOB, WHITE, TAU, LEAF, LEAF2, BLOSSOM, column, DOME,
    DARK, BLUE, window8, HOOP, TAPER } = Assets.kit('high-and-dry');

  const HIP = new THREE.ConeGeometry(0.7071, 1, 4, 1).rotateY(Math.PI / 4); // a roof, 1 wide

  const house = (floors, w, d, roof) => {
    const h = 0.62 * floors;
    const bits = [bit(BOX, STONE, [0, h / 2, 0], [w, h, d]), bit(HIP, roof, [0, h + 0.24, 0], [w * 1.16, 0.48, d * 1.16]), bit(BOX, WOOD, [w * 0.18, 0.18, d / 2], [0.17, 0.34, 0.04])];
    for (let f = 0; f < floors; f++) {
      for (const x of f ? [-0.24, 0.24] : [-0.22]) for (const s of [1, -1]) bits.push(bit(BOX, LAMP, [x * w, f * 0.62 + 0.38, (s * d) / 2], [0.15, 0.2, 0.05], undefined, 1.6));
      for (const s of [1, -1]) bits.push(bit(BOX, LAMP, [(s * w) / 2, f * 0.62 + 0.38, 0], [0.05, 0.2, 0.15], undefined, 1.6));
    }
    return bits;
  };

  // What the quarters are made of. Each is drawn once for every place it stands in.
  const PIECES = {
    house1: () => join(house(1, 0.9, 0.8, ROOF)),
    house2: () => join(house(2, 0.9, 0.85, ROOF)),
    house3: () => join([...house(3, 0.95, 0.9, TEAL), bit(BOX, STONE2, [0.62, 0.5, 0], [0.5, 1, 0.6]), bit(HIP, ROOF, [0.62, 1.17, 0], [0.6, 0.36, 0.7])]),
    house4: () => join([...house(4, 0.95, 0.95, TEAL), bit(DRUM, STONE, [0.5, 1.6, 0.4], [0.27, 3.2, 0.27]), bit(CONE, GOLD, [0.5, 3.5, 0.4], [0.36, 0.7, 0.36])]),
    stall: () => join([...[-0.35, 0.35].flatMap(x => [-0.25, 0.25].map(z => bit(BOX, WOOD, [x, 0.3, z], [0.05, 0.6, 0.05]))), bit(HIP, 0xffffff, [0, 0.74, 0], [1, 0.34, 0.8]), bit(BOX, STONE2, [0, 0.15, 0], [0.7, 0.24, 0.45]), bit(BLOB, LAMP, [0, 0.5, 0.3], [0.07], undefined, 2.5)]),
    hall: () => join([bit(BOX, STONE, [0, 0.55, 0], [2, 1.1, 1.3]), bit(HIP, ROOF, [0, 1.5, 0], [2.3, 0.85, 1.6]), bit(BOX, GOLD, [0, 2, 0], [0.12, 0.4, 0.12]), ...[-0.7, -0.23, 0.23, 0.7].flatMap(x => [1, -1].map(s => bit(BOX, LAMP, [x, 0.5, s * 0.65], [0.26, 0.6, 0.05], undefined, 1.6)))]),
    belfry: () => join([bit(BOX, STONE, [0, 1.5, 0], [0.95, 3, 0.95]), bit(BOX, STONE2, [0, 3, 0], [1.15, 0.14, 1.15]), ...[-0.4, 0.4].flatMap(x => [-0.4, 0.4].map(z => bit(BOX, WHITE, [x, 3.5, z], [0.16, 0.9, 0.16]))), bit(CONE, GOLD, [0, 3.5, 0], [0.32, 0.62, 0.32], undefined, -0.25), bit(BOX, STONE2, [0, 4, 0], [1.15, 0.14, 1.15]), bit(HIP, TEAL, [0, 4.7, 0], [1.2, 1.3, 1.2]), bit(BALL, GOLD, [0, 5.4, 0], [0.1], undefined, -0.8), ...[0.9, 1.9].flatMap(y => [0, 1, 2, 3].map(i => bit(BOX, LAMP, [Math.sin((i * TAU) / 4) * 0.48, y, Math.cos((i * TAU) / 4) * 0.48], [i % 2 ? 0.05 : 0.2, 0.5, i % 2 ? 0.2 : 0.05], undefined, 1.7)))]),
    chapel: () => join([bit(BOX, STONE, [0, 0.45, 0], [0.8, 0.9, 1.3]), bit(HIP, TEAL, [0, 1.2, 0], [1, 0.65, 1.5]), ...[1, -1].flatMap(s => [-0.35, 0.35].map(z => bit(BOX, LAMP, [s * 0.4, 0.5, z], [0.05, 0.45, 0.17], undefined, 1.7)))]),
    tree: () => join([bit(DRUM, WOOD, [0, 0.2, 0], [0.07, 0.4, 0.07]), bit(BLOB, LEAF, [0, 0.72, 0], [0.42, 0.44, 0.42]), bit(BLOB, LEAF2, [0.2, 0.54, 0.14], [0.27])]),
    cypress: () => join([bit(CONE, LEAF2, [0, 0.85, 0], [0.22, 1.7, 0.22]), bit(DRUM, WOOD, [0, 0.06, 0], [0.06, 0.12, 0.06])]),
    blossom: () => join([bit(DRUM, WOOD, [0, 0.28, 0], [0.08, 0.56, 0.08], [0, 0, 0.1]), bit(BLOB, BLOSSOM, [0, 0.95, 0], [0.56, 0.44, 0.56]), bit(BLOB, 0xffc4cf, [-0.28, 0.76, 0.2], [0.32]), bit(BLOB, 0xffd9dc, [0.3, 1.05, -0.12], [0.3])]),
    bed: () => join([bit(BOX, LEAF2, [0, 0.09, 0], [1, 0.18, 0.5]), ...[[-0.35, 0xff6f61], [-0.12, 0xffd15c], [0.12, 0xffffff], [0.35, 0xc77dff]].flatMap(([x, c]) => [bit(BLOB, c, [x, 0.22, 0.08], [0.11]), bit(BLOB, c, [x + 0.05, 0.22, -0.12], [0.09])])]),
    fountain: () => join([bit(DRUM, STONE2, [0, 0.12, 0], [0.9, 0.24, 0.9]), bit(DRUM, 0x7fe0e6, [0, 0.22, 0], [0.78, 0.08, 0.78], undefined, 0.3), bit(DRUM, STONE, [0, 0.5, 0], [0.12, 0.9, 0.12]), bit(DRUM, WHITE, [0, 0.9, 0], [0.4, 0.08, 0.4]), bit(CONE, 0xcff6fa, [0, 1.15, 0], [0.14, 0.5, 0.14], undefined, -0.25), bit(CONE, 0xbdf0f5, [0, 0.55, 0], [0.42, 0.7, 0.42], undefined, 0.2)]),
    pavilion: () => join([bit(DRUM, STONE2, [0, 0.08, 0], [1, 0.16, 1]), ...Array.from({ length: 8 }, (_, i) => column(Math.cos((i * TAU) / 8) * 0.8, Math.sin((i * TAU) / 8) * 0.8, 1.2, 0.06)).flat(), bit(DOME, TEAL, [0, 1.22, 0], [0.98, 0.72, 0.98]), bit(BALL, GOLD, [0, 2, 0], [0.1], undefined, -0.6), bit(BLOB, LAMP, [0, 0.8, 0], [0.13], undefined, 2.5)]),
    ship: () => join([bit(BOX, WOOD, [0, 0.42, 0], [0.62, 0.4, 1.5]), bit(CONE, WOOD, [0, 0.42, 1.05], [0.31, 0.62, 0.21], [Math.PI / 2, 0, 0]), bit(BOX, ROOF, [0, 0.64, 0], [0.68, 0.07, 1.55]), bit(BOX, WOOD, [0, 1.6, 0], [0.06, 2.1, 0.06]), bit(BOX, WHITE, [0, 1.75, 0.08], [1.25, 1.1, 0.05], [0.12, 0, 0]), bit(BOX, ROOF, [0, 1.75, 0.12], [0.3, 1.12, 0.05], [0.12, 0, 0]), bit(BLOB, LAMP, [0, 0.95, -0.66], [0.08], undefined, 2.5)]),
    crane: () => join([bit(BOX, STONE2, [0, 0.5, 0], [0.8, 1, 0.8]), bit(BOX, WOOD, [0, 1.8, 0], [0.16, 2, 0.16]), bit(BOX, WOOD, [0, 2.7, 0.6], [0.12, 0.12, 2.2], [-0.28, 0, 0]), bit(BOX, DARK, [0, 2.2, 1.6], [0.03, 1.5, 0.03]), bit(BOX, GOLD, [0, 1.4, 1.6], [0.34, 0.3, 0.34])]),
    store: () => join([bit(BOX, 0xd9a87c, [0, 0.45, 0], [1.1, 0.9, 1.4]), bit(HIP, BLUE, [0, 1.17, 0], [1.3, 0.55, 1.6]), bit(BOX, LAMP, [0, 0.35, 0.7], [0.45, 0.55, 0.05], undefined, 1.4)]),
    library: () => join([bit(BOX, STONE2, [0, 0.12, 0], [2.7, 0.24, 2]), bit(BOX, STONE, [0, 0.95, 0], [1.9, 1.45, 1.2]), ...[-1.1, -0.66, -0.22, 0.22, 0.66, 1.1].flatMap(x => [0.82, -0.82].flatMap(z => column(x, z, 1.6).map(g => g.translate(0, 0.2, 0)))), bit(BOX, WHITE, [0, 1.9, 0], [2.7, 0.2, 2]), bit(DRUM, STONE, [0, 2.25, 0], [0.72, 0.5, 0.72]), ...window8(2.25, 0.72, 0.26, 0.14), bit(DOME, BLUE, [0, 2.5, 0], [0.78, 0.76, 0.78]), bit(BALL, GOLD, [0, 3.35, 0], [0.13], undefined, -0.7), bit(BOX, LAMP, [0, 0.8, 0.61], [0.4, 0.95, 0.05], undefined, 1.8), bit(BOX, LAMP, [0, 0.8, -0.61], [0.4, 0.95, 0.05], undefined, 1.8)]),
    study: () => join([bit(BOX, STONE, [0, 0.65, 0], [0.9, 1.3, 0.9]), bit(DOME, BLUE, [0, 1.3, 0], [0.5, 0.5, 0.5]), ...[0, 1, 2, 3].map(i => bit(BOX, LAMP, [Math.sin((i * TAU) / 4) * 0.45, 0.7, Math.cos((i * TAU) / 4) * 0.45], [i % 2 ? 0.05 : 0.24, 0.6, i % 2 ? 0.24 : 0.05], undefined, 1.7))]),
    observatory: () => join([bit(DRUM, STONE, [0, 0.9, 0], [1.1, 1.8, 1.1]), ...window8(0.8, 1.1, 0.6), bit(DRUM, GOLD, [0, 1.85, 0], [1.2, 0.13, 1.2]), bit(DOME, 0x5a4a9c, [0, 1.9, 0], [1.08, 1.05, 1.08]), bit(BOX, 0xbfe6ff, [0, 2.45, 0.66], [0.3, 0.85, 0.2], [-0.72, 0, 0], -0.5), bit(DRUM, GOLD, [0, 2.75, 1], [0.13, 1.3, 0.13], [0.85, 0, 0])]),
    dish: () => join([bit(BOX, STONE, [0, 0.4, 0], [0.6, 0.8, 0.6]), bit(HOOP, GOLD, [0, 1.3, 0], [0.5, 0.5, 0.9]), bit(HOOP, GOLD, [0, 1.3, 0], [0.4, 0.4, 0.9], [Math.PI / 2, 0.4, 0]), bit(BALL, 0xbfe6ff, [0, 1.3, 0], [0.16], undefined, -0.7)]),
    obelisk: () => join([bit(BOX, STONE2, [0, 0.15, 0], [0.9, 0.3, 0.9]), bit(TAPER, GOLD, [0, 1.7, 0], [0.26, 2.9, 0.26], undefined, -0.12), bit(CONE, 0xfff0b8, [0, 3.4, 0], [0.21, 0.55, 0.21], undefined, -1)]),
    arch: () => join([bit(BOX, STONE, [-0.5, 0.75, 0.06], [0.2, 1.5, 0.2]), bit(BOX, STONE, [0.5, 0.75, 0.06], [0.2, 1.5, 0.2]), bit(BOX, STONE2, [0, 1.52, 0.08], [1.3, 0.16, 0.26]), bit(BOX, 0x8a5a44, [0, 0.7, 0.03], [0.8, 1.45, 0.06], undefined, 1.9)]),
    lamp: () => join([bit(BOX, DARK, [0, 0.35, 0], [0.05, 0.7, 0.05]), bit(BLOB, LAMP, [0, 0.74, 0], [0.09], undefined, 3)]),
    pennant: () => join([bit(BOX, WOOD, [0, 0.9, 0], [0.05, 1.8, 0.05]), bit(BOX, 0xffffff, [0.24, 1.5, 0], [0.46, 0.5, 0.03])]),
    pillar: () => join([bit(DRUM, 0xb9b7a4, [0, 0.45, 0], [0.13, 0.9, 0.13], [0, 0, 0.12]), bit(DRUM, 0xa8a895, [0.5, 0.12, 0.2], [0.13, 0.8, 0.13], [0.2, 0.5, 1.5]), bit(BOX, 0xc4bfa8, [-0.4, 0.1, -0.2], [0.4, 0.25, 0.3], [0.2, 0.5, 0.1])]),
    coral: () => join([bit(CONE, 0xff7f6b, [0, 0.35, 0], [0.12, 0.8, 0.12], [0, 0, 0.2]), bit(CONE, 0xff9d7a, [0.16, 0.28, 0.1], [0.1, 0.6, 0.1], [0.3, 0, -0.5]), bit(CONE, 0xf2607d, [-0.14, 0.25, -0.05], [0.1, 0.55, 0.1], [-0.2, 0, 0.6]), bit(BLOB, 0x8fd0a0, [0.35, 0.06, -0.2], [0.18, 0.12, 0.18])]),
    wall: () => join([bit(BOX, 0xb0ab97, [0, 0.35, 0], [1.1, 0.7, 0.22]), bit(BOX, 0xa39f8c, [0.35, 0.8, 0], [0.4, 0.5, 0.22]), bit(BLOB, 0x6fa58a, [-0.3, 0.65, 0.1], [0.26, 0.12, 0.2])]),
  };

  // On the summit. It gets grander with every finished terrace, `stage` 0 to 6.
  function makeCitadel(stage) {
    const h = 3.4 + stage * 2.5;
    const r = 0.85 + stage * 0.09;
    const bits = [];
    const levels = 1 + stage;
    for (let l = 0; l < levels; l++) {
      const w = r * (1 - (l / levels) * 0.45);
      const y = (h * l) / levels;
      const tall = h / levels;
      bits.push(bit(DRUM, l % 2 ? WHITE : STONE, [0, y + tall / 2, 0], [w, tall, w]), bit(DRUM, l % 2 ? TEAL : GOLD, [0, y + tall, 0], [w * 1.12, 0.12, w * 1.12]), ...window8(y + tall * 0.5, w, tall * 0.35, 0.17));
    }
    const top = r * 0.6;
    bits.push(...Array.from({ length: 6 }, (_, i) => column(Math.cos((i * TAU) / 6) * top, Math.sin((i * TAU) / 6) * top, 0.9, 0.07).map(g => g.translate(0, h, 0))).flat());
    bits.push(bit(BALL, 0xffdf9a, [0, h + 0.45, 0], [0.24 + stage * 0.03], undefined, -2.6), bit(CONE, GOLD, [0, h + 1.7 + stage * 0.12, 0], [top * 1.35, 1.6 + stage * 0.24, top * 1.35], undefined, -0.12));
    for (let i = 0; i < stage; i++) {
      const a = (i / 6) * TAU + 0.5;
      const tall = h * (0.34 + 0.07 * ((i * 3) % 4));
      const [x, z] = [Math.cos(a) * (r + 0.75), Math.sin(a) * (r + 0.75)];
      bits.push(bit(DRUM, STONE, [x, tall / 2, z], [0.42, tall, 0.42]), bit(CONE, i % 2 ? TEAL : ROOF, [x, tall + 0.6, z], [0.56, 1.3, 0.56]), bit(BALL, GOLD, [x, tall + 1.3, z], [0.08], undefined, -1), bit(BOX, WHITE, [x * 0.62, tall * 0.72, z * 0.62], [1, 0.22, 0.2], [0, -a, 0]));
      for (let y = 0.8; y < tall - 0.3; y += 1.1) bits.push(...window8(y, 0.41, 0.35, 0.12, 4).map(g => g.translate(x, 0, z)));
    }
    return join(bits);
  }

  return {
    ...Assets.each('sea-', PIECES),
    'sea-citadel': makeCitadel,
  };
});
