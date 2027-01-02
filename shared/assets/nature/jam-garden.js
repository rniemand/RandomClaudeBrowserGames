// Nature: a kitchen garden seen from above, one tile each. First made for Well Preserved. How to use it: ../README.md.
// Needs: random.js, scene.js, kits/well-preserved.js.
Assets.pack('nature/jam-garden', {
  'fruit-bush': { title: 'Fruit bush', tags: 'plant bush fruit', looks: { Raspberry: ['r'], Lemon: ['l'], Chilli: ['c'], Elderflower: ['e'] } },
  'garden-tree': { title: 'Garden: tree', tags: 'garden nature plant' },
  'garden-fir': { title: 'Garden: fir', tags: 'garden nature plant' },
  'garden-rock': { title: 'Garden: rock', tags: 'garden nature plant' },
  'garden-tuft': { title: 'Garden: tuft', tags: 'garden nature plant' },
  'garden-flower': { title: 'Garden: flower', tags: 'garden nature plant' },
  'garden-lily': { title: 'Garden: lily', tags: 'garden nature plant' },
  'garden-tin': { title: 'Garden: tin', tags: 'garden nature plant' },
  'garden-post': { title: 'Garden: post', tags: 'garden nature plant' },
}, () => {
  const { seeded, WOOD2, LUMP, LEAF, join, PEBBLE, LEAF2, GOLD, JAM, CREAM } = Assets.kit('well-preserved');

  function bushModel(kind, color = { r: 0xe0315c, l: 0xf7cf2e, c: 0xf26419 }[kind]) {
    const r = seeded(hash(`bush ${kind}`)), parts = [];
    if (kind === 'l') {
      parts.push(part(ROD, WOOD2, [0, 0.2, 0], [0.07, 0.4, 0.07]));
      for (const [x, y, z, s] of [[0, 0.62, 0, 0.32], [0.17, 0.5, 0.1, 0.2], [-0.18, 0.52, 0.06, 0.21]]) parts.push(part(LUMP, y > 0.6 ? 0x5fa653 : LEAF, [x, y, z], [s]));
      for (let i = 0; i < 9; i++) { const a = i * 2.4; parts.push(part(BALL, color, [Math.cos(a) * 0.29, 0.5 + r(-0.12, 0.25), Math.sin(a) * 0.29], [0.075, 0.06, 0.06])); }
      return join(parts);
    }
    const green = { r: [LEAF, 0x5fa84e], c: [0x3f8a4a, 0x57a052], e: [0x6fa866, 0x86bb74] }[kind];
    for (const [x, z, s] of [[-0.16, -0.12, 0.25], [0.17, -0.08, 0.24], [0, 0.15, 0.26], [0.02, -0.02, 0.3]]) parts.push(part(LUMP, green[s > 0.25 ? 1 : 0], [x, s * 0.85, z], [s, s * 0.95, s]));
    for (let i = 0; i < 11; i++) {
      const a = i * 2.4, d = r(0.2, 0.34), y = r(0.22, 0.48);
      const at = [Math.cos(a) * d, y, Math.sin(a) * d];
      if (kind === 'r') parts.push(part(PEBBLE, color, at, [0.066]));
      else if (kind === 'c') parts.push(part(SPIKE, color, at, [0.04, 0.17, 0.04], [Math.PI, 0, r(-0.4, 0.4)]));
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

  return {
    'fruit-bush': bushModel,
    ...Assets.each('garden-', LAND),
  };
});
