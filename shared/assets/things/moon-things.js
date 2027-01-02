// Things: what stands and lies about on a moon. First made for Dust Bunnies. How to use it: ../README.md.
// Needs: scene.js, kits/dust-bunnies.js, actors/moon-bunnies.js.
Assets.pack('things/moon-things', {
  'dust-sack': { title: 'Dust sack', tags: 'bag' },
  'dust-ball': { title: 'Dust ball with a face', tags: 'fluff creature' },
  'star-bin': { title: 'Bin with a star', tags: 'bin dustbin' },
  'moon-chest': { title: 'Treasure chest', tags: 'chest treasure box' },
  'gold-star': { title: 'Golden star', tags: 'star prize' },
  'moon-shop-boots': { title: 'Shop picture: boots', tags: 'shop icon upgrade' },
  'moon-shop-bag': { title: 'Shop picture: bag', tags: 'shop icon upgrade' },
  'moon-shop-kits': { title: 'Shop picture: kits', tags: 'shop icon upgrade' },
  'moon-shop-treats': { title: 'Shop picture: treats', tags: 'shop icon upgrade' },
  'moon-shop-stars': { title: 'Shop picture: stars', tags: 'shop icon upgrade' },
}, () => {
  const { group, RING, INK, starShape } = Assets.kit('dust-bunnies');
  const kitModel = Assets.maker('moon-bunny-kit');

  const sackModel = () => {
    const g = group(null);
    put(g, BALL, paint(0xb98a5a), [0, 0, 0], [0.34, 0.36, 0.32]);
    put(g, ROD, paint(0x8d6239), [0, 0.34, 0], [0.12, 0.14, 0.12]);
    put(g, RING, paint(0xffd23f), [0, 0.32, 0], [0.13], [Math.PI / 2, 0, 0]);
    return g;
  };

  function ballModel() {
    const g = group(null), body = group(g, [0, 0.5, 0]);
    const c = paint(0xd9d2f2), d = paint(0xb9aede);
    put(body, BALL, c, [0, 0, 0], [0.42]);
    for (let i = 0; i < 14; i++) {
      const y = 1 - (i + 0.5) / 7, a = i * 2.4, s = Math.sqrt(1 - y * y);
      if (Math.sin(a) * s > 0.75) continue;
      put(body, BALL, i % 2 ? c : d, [Math.cos(a) * s * 0.36, y * 0.36, Math.sin(a) * s * 0.36], [0.2]);
    }
    for (const s of [-1, 1]) {
      put(body, BALL, paint(0xffffff), [s * 0.17, 0.1, 0.45], [0.14]);
      put(body, BALL, paint(INK), [s * 0.17, 0.1, 0.56], [0.07]);
      put(g, BALL, paint(0xff8a4d), [s * 0.18, 0.07, 0.1], [0.13, 0.08, 0.19]);
    }
    put(body, BALL, paint(INK), [0, -0.13, 0.53], [0.07, 0.05, 0.04]);
    return { group: g, body };
  }
  function binModel() {
    const g = group(null);
    put(g, new THREE.CylinderGeometry(0.75, 0.6, 1, 16), paint(0x23c4b0), [0, 0.6, 0], [1, 1.1, 1]);
    put(g, RING, paint(0xffffff), [0, 1.15, 0], [0.76, 0.76, 1.2], [Math.PI / 2, 0, 0]);
    put(g, ROD, paint(INK), [0, 1.13, 0], [0.68, 0.06, 0.68]);
    put(g, starShape, paint(0xffd23f, { glow: 0.5 }), [0, 2.1, 0], [0.4]).name = 'sign';
    return g;
  }
  function chestModel() {
    const g = group(null);
    put(g, BOX, paint(0xff5a8a), [0, 0.32, 0], [0.8, 0.6, 0.8]);
    put(g, BOX, paint(0xff8fb3), [0, 0.68, 0], [0.92, 0.18, 0.92]);
    put(g, BOX, paint(0xffd23f), [0, 0.4, 0], [0.18, 0.78, 0.94]);
    put(g, BOX, paint(0xffd23f), [0, 0.4, 0], [0.94, 0.78, 0.18]);
    for (const s of [-1, 1]) put(g, BALL, paint(0xffd23f), [s * 0.17, 0.87, 0], [0.18, 0.12, 0.09], [0, 0, s * 0.5]);
    return g;
  }
  const starModel = () => {
    const g = group(null);
    put(g, starShape, paint(0xffd23f, { glow: 0.6 }), [0, 0, 0], [0.6]);
    return g;
  };
  // Pictures for the shop.
  const shopModel = {
    boots() { const g = group(null); for (const s of [-1, 1]) { put(g, BALL, paint(0xff4d5e), [s * 0.36, 0.2, 0.2], [0.27, 0.22, 0.45]); put(g, ROD, paint(0xff4d5e), [s * 0.36, 0.55, -0.05], [0.24, 0.6, 0.24]); put(g, ROD, paint(0xffffff), [s * 0.36, 0.85, -0.05], [0.28, 0.16, 0.28]); put(g, BOX, paint(INK), [s * 0.36, 0.03, 0.15], [0.5, 0.1, 0.9]); } return g; },
    bag: sackModel,
    kits: () => kitModel(1).group,
    treats() { const g = group(null, [0, 0, 0], [1], [0, 0, -0.5]); put(g, SPIKE, paint(0xff8a1f), [0, 0, 0], [0.3, 1.3, 0.3], [Math.PI, 0, 0]); for (const s of [-1, 0, 1]) put(g, SPIKE, paint(0x2f9e44), [s * 0.12, 0.85, 0], [0.1, 0.6, 0.1], [0, 0, -s * 0.4]); return g; },
    stars: starModel,
  };

  return {
    'dust-sack': sackModel,
    'dust-ball': ballModel,
    'star-bin': binModel,
    'moon-chest': chestModel,
    'gold-star': starModel,
    ...Assets.each('moon-shop-', shopModel),
  };
});
