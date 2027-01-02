// Things: what lay under the ground (lists of parts), and pictures for a shop. First made for On a Roll. How to use it: ../README.md.
// Needs: scene.js, kits/on-a-roll.js, vehicles/roll-machines.js, actors/roll-helpers.js.
Assets.pack('things/roll-finds', {
  'roll-find-sock': { title: 'Sock', tags: 'find small thing' },
  'roll-find-key': { title: 'Key', tags: 'find small thing' },
  'roll-find-spoon': { title: 'Spoon', tags: 'find small thing' },
  'roll-find-ball': { title: 'Ball', tags: 'find small thing' },
  'roll-find-letter': { title: 'Letter', tags: 'find small thing' },
  'roll-find-tooth': { title: 'Tooth', tags: 'find small thing' },
  'roll-find-button': { title: 'Button', tags: 'find small thing' },
  'roll-find-jigsaw': { title: 'Jigsaw', tags: 'find small thing' },
  'roll-find-crown': { title: 'Crown', tags: 'find small thing' },
  'roll-find-teapot': { title: 'Teapot', tags: 'find small thing' },
  'roll-find-remote': { title: 'Remote', tags: 'find small thing' },
  'roll-find-boot': { title: 'Boot', tags: 'find small thing' },
  'roll-find-plug': { title: 'Plug', tags: 'find small thing' },
  'roll-find-coin': { title: 'Coin', tags: 'find small thing' },
  'roll-find-label': { title: 'Label', tags: 'find small thing' },
  'roll-find-slipper': { title: 'Slipper', tags: 'find small thing' },
  'roll-card-wide': { title: 'Shop picture: wide', tags: 'shop icon upgrade' },
  'roll-card-long': { title: 'Shop picture: long', tags: 'shop icon upgrade' },
  'roll-card-fast': { title: 'Shop picture: fast', tags: 'shop icon upgrade' },
  'roll-card-cart': { title: 'Shop picture: cart', tags: 'shop icon upgrade' },
  'roll-card-moles': { title: 'Shop picture: moles', tags: 'shop icon upgrade' },
  'roll-card-hares': { title: 'Shop picture: hares', tags: 'shop icon upgrade' },
  'roll-card-fringe': { title: 'Shop picture: fringe', tags: 'shop icon upgrade' },
  'roll-card-boots': { title: 'Shop picture: boots', tags: 'shop icon upgrade' },
  'roll-card-sun': { title: 'Shop picture: sun', tags: 'shop icon upgrade' },
  'roll-of-carpet': { title: 'Roll of carpet', tags: 'carpet', looks: { Short: [0.34, 1], Long: [0.34, 1.9] } },
}, () => {
  const { Q, LOW, RING, PUFF, join } = Assets.kit('on-a-roll');
  const rocketShape = Assets.maker('carpet-rocket');
  const moleShape = Assets.maker('helmet-mole');
  const hareShape = Assets.maker('white-hare');

  // A roll lying across, for the shop and the pile by the rocket.
  const rug = (r, w, x = 0, y = r, z = 0) => [part(ROD, 0x6b4a31, [x, y, z], [r, w, r], [0, 0, Q]), ...[0.85, 0.6, 0.35].flatMap(k => [-1, 1].map(s => part(ROD, k === 0.6 ? 0x55392a : 0x7d9a45, [x + s * w / 2, y, z], [r * k, 0.02 + (1 - k) * 0.03, r * k], [0, 0, Q])))];
  const FOUND = {
    sock: () => [part(ROD, 0xb0483e, [0, 0.55, 0], [0.16, 0.6, 0.16]), part(ROD, 0xece4d4, [0, 0.66, 0], [0.165, 0.1, 0.165]), part(ROD, 0xece4d4, [0, 0.88, 0], [0.175, 0.1, 0.175]), part(LOW, 0xb0483e, [0, 0.2, 0.16], [0.16, 0.16, 0.34]), part(LOW, 0xece4d4, [0, 0.19, 0.4], [0.135, 0.13, 0.13])],
    key: () => [part(RING, 0xc79a3c, [0, 0.85, 0], [0.2, 0.2, 0.3]), part(ROD, 0xc79a3c, [0, 0.36, 0], [0.045, 0.62, 0.045]), part(BOX, 0xc79a3c, [0.1, 0.12, 0], [0.18, 0.07, 0.06]), part(BOX, 0xc79a3c, [0.08, 0.25, 0], [0.13, 0.06, 0.06])],
    spoon: () => [part(LOW, 0xb9bec3, [0, 0.95, 0], [0.18, 0.26, 0.06]), part(ROD, 0xb9bec3, [0, 0.4, 0], [0.04, 0.8, 0.03]), part(LOW, 0x6b4a31, [0, 1.02, 0.05], [0.13, 0.15, 0.06])],
    ball: () => [part(BALL, 0xb8342a, [0, 0.45, 0], [0.45]), part(RING, 0xf0e8d8, [0, 0.45, 0], [0.445, 0.445, 0.2], [0.3, 0.5, 0])],
    letter: () => [part(BOX, 0xeee4cc, [0, 0.45, 0], [1.1, 0.72, 0.04], [-0.2, 0, 0]), part(BOX, 0xcdbf9f, [-0.27, 0.6, 0.05], [0.66, 0.02, 0.02], [-0.2, 0, -0.55]), part(BOX, 0xcdbf9f, [0.27, 0.6, 0.05], [0.66, 0.02, 0.02], [-0.2, 0, 0.55]), part(LOW, 0xa8322a, [0, 0.42, 0.06], [0.09, 0.09, 0.03])],
    tooth: () => [part(SPIKE, 0xe9dfc6, [0, 0.62, 0], [0.3, 1.2, 0.22], [0, 0, 0.14]), part(ROD, 0x9a7b56, [0, 0.08, 0], [0.32, 0.18, 0.25])],
    button: () => [part(ROD, 0x3f6f8c, [0, 0.5, 0], [0.5, 0.1, 0.5], [Q - 0.2, 0, 0]), part(RING, 0x558cab, [0, 0.5, 0.05], [0.44, 0.44, 0.3], [-0.2, 0, 0]), ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, y]) => part(ROD, 0x182a36, [x * 0.12, 0.5 + y * 0.12, 0.07 + y * -0.02], [0.05, 0.04, 0.05], [Q - 0.2, 0, 0]))],
    jigsaw: () => [part(BOX, 0x4d8f6a, [0, 0.45, 0], [0.6, 0.6, 0.12]), part(ROD, 0x4d8f6a, [0, 0.85, 0], [0.13, 0.12, 0.13], [Q, 0, 0]), part(ROD, 0x4d8f6a, [0.4, 0.45, 0], [0.13, 0.12, 0.13], [Q, 0, 0]), part(ROD, 0x20382b, [-0.22, 0.45, 0.01], [0.12, 0.125, 0.12], [Q, 0, 0])],
    crown: () => [part(ROD, 0xd9ab3c, [0, 0.2, 0], [0.45, 0.24, 0.45]), ...[0, 1, 2, 3, 4, 5].flatMap(i => [part(SPIKE, 0xd9ab3c, [Math.cos(i * 1.05) * 0.38, 0.5, Math.sin(i * 1.05) * 0.38], [0.12, 0.5, 0.1]), part(LOW, [0xb0342c, 0x2f6fa8, 0x3c8a4c][i % 3], [Math.cos(i * 1.05) * 0.38, 0.78, Math.sin(i * 1.05) * 0.38], [0.06, 0.06, 0.06])])],
    teapot: () => [part(LOW, 0x5b86a0, [0, 0.4, 0], [0.42, 0.38, 0.42]), part(LOW, 0x6f9ab4, [0, 0.76, 0], [0.2, 0.07, 0.2]), part(LOW, 0xe0d8c8, [0, 0.87, 0], [0.06, 0.06, 0.06]), part(ROD, 0x5b86a0, [0.52, 0.52, 0], [0.06, 0.44, 0.06], [0, 0, -0.8]), part(RING, 0x5b86a0, [-0.46, 0.42, 0], [0.2, 0.22, 0.3])],
    remote: () => [part(BOX, 0x2a2d31, [0, 0.55, 0], [0.42, 1.1, 0.14], [-0.15, 0, 0]), part(LOW, 0xc2382e, [0, 0.97, 0.02], [0.06, 0.06, 0.04]), ...Array.from({ length: 9 }, (_, i) => part(LOW, 0xb9bec3, [(i % 3 - 1) * 0.12, 0.25 + Math.floor(i / 3) * 0.17, 0.13 - Math.floor(i / 3) * 0.025], [0.04, 0.04, 0.03]))],
    boot: () => [part(ROD, 0x6b4630, [0, 0.62, -0.08], [0.2, 0.66, 0.22]), part(LOW, 0x6b4630, [0, 0.22, 0.14], [0.2, 0.2, 0.4]), part(BOX, 0x2a211b, [0, 0.05, 0.1], [0.38, 0.1, 0.8]), part(ROD, 0x8a6244, [0, 0.93, -0.08], [0.22, 0.08, 0.24])],
    plug: () => [part(ROD, 0x2a2d31, [0, 0.2, 0], [0.42, 0.24, 0.42]), part(ROD, 0x3a3e43, [0, 0.36, 0], [0.5, 0.1, 0.5]), part(RING, 0xb9bec3, [0, 0.55, 0], [0.12, 0.12, 0.2]), ...[0, 1, 2, 3, 4].map(i => part(LOW, 0xb9bec3, [0.08 + i * 0.1, 0.72 + i * 0.07, 0], [0.045, 0.045, 0.045]))],
    coin: () => [part(ROD, 0xb9793f, [0, 0.5, 0], [0.5, 0.09, 0.5], [Q - 0.15, 0, 0]), part(RING, 0xd2935a, [0, 0.5, 0.04], [0.44, 0.44, 0.25], [-0.15, 0, 0]), part(LOW, 0xd2935a, [0, 0.54, 0.05], [0.16, 0.2, 0.05])],
    label: () => [part(BOX, 0xf0eadc, [0, 0.55, 0], [0.7, 1.05, 0.04]), part(BOX, 0x8c4a5a, [0, 1, 0.03], [0.7, 0.1, 0.02]), part(RING, 0x4a5668, [0, 0.7, 0.03], [0.13, 0.13, 0.1]), part(BOX, 0x4a5668, [0, 0.42, 0.03], [0.4, 0.04, 0.02]), part(BOX, 0x4a5668, [0, 0.3, 0.03], [0.4, 0.04, 0.02]), part(BOX, 0x4a5668, [-0.07, 0.18, 0.03], [0.26, 0.04, 0.02])],
    slipper: () => [part(LOW, 0x8c4a5a, [0, 0.2, 0.2], [0.27, 0.2, 0.36]), part(BOX, 0x5e3340, [0, 0.05, -0.05], [0.44, 0.08, 1]), part(LOW, 0xd9b8a8, [0, 0.12, -0.25], [0.22, 0.05, 0.3]), part(PUFF, 0xf3ede2, [0, 0.38, 0.3], [0.13, 0.13, 0.13])],
  };
  // The pictures on the cards of the shop.
  const CARDS = {
    wide: () => join(rug(0.34, 1.9)), long: () => join(rug(0.62, 1)), fast: () => join([...rug(0.36, 1.1), ...[0.2, 0.42, 0.64].map(y => part(BOX, 0xe9dfc6, [0, y, -0.85 - y * 0.2], [0.9, 0.05, 0.7]))]),
    cart: rocketShape, moles: moleShape, hares: hareShape,
    fringe: () => join([part(BOX, 0x7d9a45, [0, 0.06, 0], [1.1, 0.08, 1.5]), part(BOX, 0xb0483e, [0, 0.105, 0], [0.8, 0.02, 1.2]), part(BOX, 0xe6c66a, [0, 0.12, 0], [0.45, 0.02, 0.8]), ...Array.from({ length: 9 }, (_, i) => [-1, 1].map(s => part(BOX, 0xf0e6cc, [(i - 4) * 0.13, 0.05, s * 0.88], [0.06, 0.04, 0.28]))).flat()]),
    boots: () => join([-0.26, 0.26].flatMap(x => [part(ROD, 0xc79a2f, [x, 0.5, -0.1], [0.17, 0.6, 0.18]), part(LOW, 0xc79a2f, [x, 0.17, 0.08], [0.17, 0.17, 0.32]), part(BOX, 0x3a2f20, [x, 0.04, 0.05], [0.32, 0.08, 0.62])])),
    sun: () => join([part(BALL, 0xf0bf3a, [0, 0.8, 0], [0.42]), ...Array.from({ length: 10 }, (_, i) => part(SPIKE, 0xf0a52a, [Math.cos(i * 0.628) * 0.66, 0.8 + Math.sin(i * 0.628) * 0.66, 0], [0.09, 0.3, 0.09], [0, 0, i * 0.628 - Q]))]),
  };

  return {
    ...Assets.each('roll-find-', FOUND),
    ...Assets.each('roll-card-', CARDS),
    'roll-of-carpet': rug,
  };
});
