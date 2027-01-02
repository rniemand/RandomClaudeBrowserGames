// Things: kitchen tools that stand on the rim of a tin and bake. Each has a base and a head that turns. First made for Loaf and Order. How to use it: ../README.md.
// Needs: random.js, kits/loaf-and-order.js.
Assets.pack('things/kitchen-towers', {
  'kitchen-toaster': { title: 'Toaster', tags: 'kitchen tower tool' },
  'kitchen-butter': { title: 'Butter dish', tags: 'kitchen tower tool' },
  'kitchen-torch': { title: 'Kitchen torch', tags: 'kitchen tower tool' },
  'kitchen-fridge': { title: 'Fridge', tags: 'kitchen tower tool' },
  'kitchen-popcorn': { title: 'Popcorn maker', tags: 'kitchen tower tool' },
  'kitchen-pepper': { title: 'Pepper mill', tags: 'kitchen tower tool' },
  'kitchen-pin': { title: 'Rolling pin', tags: 'kitchen tower tool' },
  'kitchen-kettle': { title: 'Kettle', tags: 'kitchen tower tool' },
  'kitchen-shot-toast': { title: 'Kitchen shot: toast', tags: 'shot bit effect' },
  'kitchen-shot-pat': { title: 'Kitchen shot: pat', tags: 'shot bit effect' },
  'kitchen-shot-corn': { title: 'Kitchen shot: corn', tags: 'shot bit effect' },
  'kitchen-shot-roller': { title: 'Kitchen shot: roller', tags: 'shot bit effect' },
  'kitchen-shot-coin': { title: 'Kitchen shot: coin', tags: 'shot bit effect' },
  'kitchen-shot-bit': { title: 'Kitchen shot: bit', tags: 'shot bit effect' },
  'kitchen-shot-puff': { title: 'Kitchen shot: puff', tags: 'shot bit effect' },
  'worktop-egg': { title: 'On the worktop: egg', tags: 'kitchen food cooking' },
  'worktop-flour': { title: 'On the worktop: flour', tags: 'kitchen food cooking' },
  'worktop-milk': { title: 'On the worktop: milk', tags: 'kitchen food cooking' },
  'worktop-jam': { title: 'On the worktop: jam', tags: 'kitchen food cooking' },
  'worktop-berry': { title: 'On the worktop: berry', tags: 'kitchen food cooking' },
  'worktop-cloth': { title: 'On the worktop: cloth', tags: 'kitchen food cooking' },
  'worktop-spoon': { title: 'On the worktop: spoon', tags: 'kitchen food cooking' },
  'worktop-bowl': { title: 'On the worktop: bowl', tags: 'kitchen food cooking' },
  'worktop-biscuit': { title: 'On the worktop: biscuit', tags: 'kitchen food cooking' },
}, () => {
  const { INK, dot, rod, DARK, cube, ACROSS, STEEL, face, WOOD, blob, GOLD, LIE, RED, lump, ring, WHITE, BLUE, cone } = Assets.kit('loaf-and-order');

  // ---- tools ---- [what stands still, what turns]
  const knob = (x, y, z, c = INK) => dot(c, [x, y, z], [0.07]);
  const TOOL_SHAPES = {
    toaster: [() => rod(DARK, [0, 0.1, 0], [0.5, 0.2, 0.5]), () => [cube(0xe8573c, [0, 0.62, 0], [1.1, 0.74, 0.72]), rod(0xe8573c, [0, 0.99, 0], [0.36, 1.1, 0.12], ACROSS), cube(STEEL, [0, 1.06, 0.14], [0.86, 0.06, 0.16]), cube(STEEL, [0, 1.06, -0.14], [0.86, 0.06, 0.16]), cube(0xd99a55, [0, 1.14, 0.14], [0.7, 0.26, 0.1]), cube(0xd99a55, [0, 1.1, -0.14], [0.7, 0.2, 0.1]), cube(INK, [0.6, 0.7, 0], [0.14, 0.1, 0.24]), face(0.62, 0.38, 0.09), knob(0.38, 0.4, 0.38)]],
    butter: [() => [cube(WOOD, [0, 0.14, 0], [1.1, 0.2, 1.1]), [-1, 1].map(s => rod(0x8a5a30, [s * 0.48, 0.22, 0.45], [0.22, 0.1, 0.22], ACROSS))], () => [[-1, 1].map(s => cube(0x9a6535, [s * 0.34, 0.55, 0], [0.12, 0.8, 0.2])), rod(STEEL, [0, 0.85, 0], [0.07, 0.86, 0.07], ACROSS), cube(WOOD, [0, 0.95, -0.25], [0.14, 0.12, 1.3], [0.5, 0, 0]), blob(STEEL, [0, 1.24, -0.78], [0.36, 0.14, 0.36]), cube(0xffe06a, [0, 1.38, -0.78], [0.36, 0.24, 0.36], [0, 0.4, 0])]],
    torch: [() => rod(DARK, [0, 0.12, 0], [0.5, 0.24, 0.5]), () => [rod(0x3a86d8, [0, 0.66, -0.25], [0.3, 0.95, 0.3]), blob(0x3a86d8, [0, 1.13, -0.25], [0.3, 0.16, 0.3]), rod(GOLD, [0, 1.25, -0.15], [0.12, 0.24, 0.12]), rod(STEEL, [0, 1.28, 0.25], [0.1, 0.8, 0.1], LIE), rod(DARK, [0, 1.28, 0.68], [0.17, 0.3, 0.17], LIE), cube(RED, [0, 0.66, 0.06], [0.34, 0.4, 0.04]), knob(0.2, 1.3, -0.15, RED)]],
    fridge: [() => rod(DARK, [0, 0.06, 0], [0.55, 0.12, 0.55]), () => [cube(0x9fe0ea, [0, 0.95, 0], [0.98, 1.7, 0.78]), cube(0xc9f3f8, [0, 1.38, 0.41], [0.9, 0.72, 0.08]), cube(0xc9f3f8, [0, 0.56, 0.41], [0.9, 0.84, 0.08]), cube(STEEL, [-0.36, 1.3, 0.5], [0.06, 0.34, 0.08]), cube(STEEL, [-0.36, 0.72, 0.5], [0.06, 0.34, 0.08]), face(1.42, 0.46, 0.09), dot(RED, [0.25, 0.7, 0.47], [0.07, 0.07, 0.03]), dot(0xffd84a, [0.1, 0.5, 0.47], [0.07, 0.07, 0.03])]],
    popcorn: [() => [rod(DARK, [0, 0.1, 0], [0.55, 0.2, 0.55]), rod(0xff8a3c, [0, 0.22, 0], [0.4, 0.06, 0.4])], () => [rod(0x4a4f5c, [0, 0.45, 0], [0.56, 0.42, 0.56]), rod(0x2b2f39, [0, 0.66, 0], [0.5, 0.03, 0.5]), cube(INK, [0, 0.55, -0.9], [0.14, 0.1, 0.8]), [[0, 0.8, 0], [0.26, 0.72, 0.1], [-0.25, 0.73, 0.14], [0.05, 0.74, -0.28], [-0.1, 0.95, 0.05], [0.16, 0.72, 0.3]].map(([x, y, z], i) => lump(i % 2 ? 0xfff3c0 : 0xffffff, [x, y, z], [0.19], [i, i * 2, 0]))]],
    pepper: [() => rod(0x7a4a28, [0, 0.1, 0], [0.5, 0.2, 0.5]), () => [rod(0x9a6035, [0, 0.45, 0], [0.34, 0.6, 0.34]), blob(0x9a6035, [0, 0.78, 0], [0.27, 0.2, 0.27]), rod(STEEL, [0, 0.94, 0], [0.26, 0.1, 0.26]), blob(0xb57a45, [0, 1.16, 0], [0.33, 0.28, 0.33]), dot(STEEL, [0, 1.48, 0], [0.09]), rod(STEEL, [0, 1.38, 0.2], [0.045, 0.5, 0.045], LIE), dot(RED, [0, 1.38, 0.47], [0.1]), face(1.18, 0.28, 0.08)]],
    pin: [() => cube(0x6d7a4a, [0, 0.16, 0], [1.1, 0.32, 1]), () => [cube(0x8d9b60, [0, 0.5, -0.25], [1.2, 0.4, 0.45]), [-1, 1].map(s => cube(0x8d9b60, [s * 0.62, 0.6, 0.15], [0.1, 0.62, 0.9])), rod(0xe0b070, [0, 0.72, 0.25], [0.25, 1, 0.25], ACROSS), [-1, 1].map(s => rod(RED, [s * 0.72, 0.72, 0.25], [0.1, 0.34, 0.1], ACROSS)), rod(0xe0b070, [0, 1.05, -0.2], [0.22, 1, 0.22], ACROSS)]],
    kettle: [() => [rod(DARK, [0, 0.08, 0], [0.55, 0.16, 0.55]), rod(0xff6a3c, [0, 0.18, 0], [0.42, 0.05, 0.42])], () => [blob(0x8f6bd8, [0, 0.66, 0], [0.56, 0.5, 0.56]), rod(0x7a55c6, [0, 1.12, 0], [0.26, 0.1, 0.26]), dot(GOLD, [0, 1.24, 0], [0.1]), rod(0x8f6bd8, [0, 0.9, 0.6], [0.12, 0.62, 0.12], [1, 0, 0]), ring(INK, [0, 1.2, 0], [0.42, 0.42, 0.42], [0, Math.PI / 2, 0]), [-1, 1].map(s => dot(WHITE, [s * 0.2, 0.78, 0.47], [0.1, 0.12, 0.06])), [-1, 1].map(s => dot(INK, [s * 0.18, 0.78, 0.52], [0.05, 0.07, 0.04]))]],
  };

  // ---- things in the air and on the floor ----
  const SMALL_SHAPES = {
    toast: () => [cube(0xb06a2c, [0, 0, 0], [0.44, 0.4, 0.1]), blob(0xb06a2c, [0, 0.2, 0], [0.24, 0.12, 0.05]), cube(0xf3c884, [0, -0.01, 0], [0.34, 0.32, 0.13])],
    pat: () => cube(0xffe06a, [0, 0, 0], [0.6, 0.4, 0.6]),
    corn: () => [lump(0xffffff, [0, 0, 0], [0.2]), lump(0xfff0b0, [0.12, 0.1, 0.05], [0.14]), lump(0xffffff, [-0.1, 0.08, -0.08], [0.14])],
    roller: () => [rod(0xe0b070, [0, 0, 0], [0.42, 1.5, 0.42], ACROSS), [-0.3, 0.3].map(x => rod(0xc8924e, [x, 0, 0], [0.43, 0.06, 0.43], ACROSS)), [-1, 1].map(s => rod(RED, [s * 0.95, 0, 0], [0.16, 0.42, 0.16], ACROSS))],
    coin: () => [rod(0xf7b92c, [0, 0, 0], [0.22, 0.07, 0.22], LIE), rod(0xffdf7a, [0, 0, 0], [0.14, 0.09, 0.14], LIE)],
    bit: () => cube(WHITE, [0, 0, 0], [1, 1, 1]),
    puff: () => lump(WHITE, [0, 0, 0], [1]),
  };
  const PROP_SHAPES = {
    egg: c => blob(c.pick([0xf2d3ae, 0xfff6e6]), [0, 0.5, 0], [0.45, 0.58, 0.45], [0, 0, c.fraction()]),
    flour: () => [cube(0xf4ead2, [0, 1.1, 0], [1.9, 2.2, 1.2]), cube(BLUE, [0, 1.05, 0.02], [1.92, 0.7, 1.22]), cube(0xe3d5b4, [0, 2.3, 0], [1.6, 0.3, 0.8])],
    milk: () => [rod(0xfdfdfb, [0, 0.95, 0], [0.5, 1.9, 0.5]), cone(0xfdfdfb, [0, 2.2, 0], [0.5, 0.7, 0.5]), rod(0x59a7d8, [0, 2.5, 0], [0.25, 0.2, 0.25])],
    jam: c => [rod(c.pick([0xc2304a, 0xe58a1f, 0x6f3aa0]), [0, 0.55, 0], [0.6, 1.1, 0.6]), rod(0xfff6e4, [0, 0.6, 0], [0.61, 0.4, 0.61]), rod(c.pick([RED, BLUE, 0x58a05a]), [0, 1.2, 0], [0.65, 0.22, 0.65])],
    berry: c => [0, 1, 2].map(i => blob(c.pick([0xd8324a, 0xb9233c, 0x3d4fa8]), [Math.cos(i * 2.1) * 0.4, 0.3, Math.sin(i * 2.1) * 0.4], [0.32])),
    cloth: () => [cube(0xd85a5a, [0, 0.05, 0], [3, 0.08, 2.2]), [-1, 0, 1].map(i => cube(0xffffff, [i * 0.9, 0.08, 0], [0.3, 0.07, 2.2])), [-0.6, 0.4].map(z => cube(0xf7dcdc, [0, 0.1, z], [3, 0.06, 0.3]))],
    spoon: () => [rod(0xb9804a, [0, 0.16, 0.6], [0.13, 2.8, 0.13], LIE), blob(0xb9804a, [0, 0.16, -1.1], [0.5, 0.15, 0.7])],
    bowl: () => [blob(0x5f9fb0, [0, 0.5, 0], [1.2, 0.75, 1.2]), rod(0xfff6e8, [0, 1, 0], [1.12, 0.3, 1.12]), rod(0xf3e2b8, [0, 1.17, 0], [1, 0.02, 1])],
    biscuit: () => [rod(0xd9a25e, [0, 0.13, 0], [0.75, 0.24, 0.75]), [[0.3, 0.2], [-0.3, 0.1], [0, -0.35], [0.05, 0.1]].map(([x, z]) => dot(0x5a3320, [x, 0.27, z], [0.11, 0.06, 0.11]))],
  };

  // ---- lost things ---- small, drawn once as pictures
  // Some are made by chance. Without one they are always alike.
  const propShape = (id, chance = dice(1)) => PROP_SHAPES[id](chance);

  return {
    ...Assets.each('kitchen-', TOOL_SHAPES),
    ...Assets.each('kitchen-shot-', SMALL_SHAPES),
    ...Assets.each('worktop-', PROP_SHAPES, propShape),
    show: {
      'kitchen-toaster': ([base, head]) => [base(), head()],
      'kitchen-butter': ([base, head]) => [base(), head()],
      'kitchen-torch': ([base, head]) => [base(), head()],
      'kitchen-fridge': ([base, head]) => [base(), head()],
      'kitchen-popcorn': ([base, head]) => [base(), head()],
      'kitchen-pepper': ([base, head]) => [base(), head()],
      'kitchen-pin': ([base, head]) => [base(), head()],
      'kitchen-kettle': ([base, head]) => [base(), head()],
    },
  };
});
