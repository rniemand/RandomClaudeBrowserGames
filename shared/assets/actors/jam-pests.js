// Actors: garden pests. They face +x. First made for Well Preserved. How to use it: ../README.md.
// Needs: scene.js, kits/well-preserved.js.
Assets.pack('actors/jam-pests', {
  'pest-slug': { title: 'Pest: slug', tags: 'insect animal enemy' },
  'pest-earwig': { title: 'Pest: earwig', tags: 'insect animal enemy' },
  'pest-snail': { title: 'Pest: snail', tags: 'insect animal enemy' },
  'pest-wasp': { title: 'Pest: wasp', tags: 'insect animal enemy' },
  'pest-wings': { title: 'Pest: wings', tags: 'insect animal enemy' },
  'pest-aphid': { title: 'Pest: aphid', tags: 'insect animal enemy' },
  'pest-caterpillar': { title: 'Pest: caterpillar', tags: 'insect animal enemy' },
  'pest-beetle': { title: 'Pest: beetle', tags: 'insect animal enemy' },
  'pest-crown': { title: 'Pest: crown', tags: 'insect animal enemy' },
}, () => {
  const { join, RING, LID, GOLD } = Assets.kit('well-preserved');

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

  return {
    ...Assets.each('pest-', PEST_MODELS),
  };
});
