// Nature: flowers, vegetables and bushes as big as a bee sees them. First made for Bee Line. How to use it: ../README.md.
// Needs: scene.js, kits/bee-line.js.
Assets.pack('nature/giant-garden', {
  'giant-blossom': { title: 'Blossom', tags: 'flower' },
  'giant-bush': { title: 'Bush', tags: 'bush hedge leaf', looks: { Green: [0x4fa045] } },
  'giant-bud': { title: 'Flower bud', tags: 'flower bud' },
  'flower-hoop': { title: 'Hoop of flowers', tags: 'ring gate flowers' },
  'giant-daisy': { title: 'Giant flower', tags: 'flower' },
  'giant-daisies': { title: 'Two giant daisies', tags: 'flower daisy' },
  'giant-violet': { title: 'Giant violet', tags: 'flower' },
  'giant-tulip': { title: 'Giant tulip', tags: 'flower tulip' },
  'garden-stones': { title: 'Garden stones', tags: 'rock stone' },
  'giant-lettuce': { title: 'Giant lettuce', tags: 'vegetable' },
  'giant-carrot': { title: 'Giant carrot', tags: 'vegetable carrot' },
  'giant-tomato-pot': { title: 'Tomatoes in a pot', tags: 'vegetable tomato pot plant' },
  'giant-pumpkin': { title: 'Giant pumpkin', tags: 'vegetable pumpkin' },
  'giant-toadstool': { title: 'Giant toadstool', tags: 'mushroom fungus' },
  'giant-wild-daisies': { title: 'Two wild daisies', tags: 'flower daisy' },
  'giant-gnome': { title: 'Garden gnome', tags: 'gnome statue person' },
  'giant-grass': { title: 'Tall grass', tags: 'grass' },
}, () => {
  const { SMOOTH, ROUND, merge, HONEY, TINY, INK } = Assets.kit('bee-line');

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

  return {
    'giant-blossom': blossomShape,
    'giant-bush': bushShape,
    'giant-bud': budShape,
    'flower-hoop': hoopShape,
    'giant-daisy': PROPS[0][0],
    'giant-daisies': PROPS[0][1],
    'giant-violet': PROPS[0][2],
    'giant-tulip': PROPS[0][3],
    'garden-stones': PROPS[0][4],
    'giant-lettuce': PROPS[1][0],
    'giant-carrot': PROPS[1][1],
    'giant-tomato-pot': PROPS[1][2],
    'giant-pumpkin': PROPS[1][3],
    'giant-toadstool': PROPS[2][0],
    'giant-wild-daisies': PROPS[2][1],
    'giant-gnome': PROPS[2][2],
    'giant-grass': PROPS[2][3],
  };
});
