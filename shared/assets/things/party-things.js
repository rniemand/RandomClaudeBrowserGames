// Things: presents, balloons and the pictures in the party shop. First made for A Million Candles. How to use it: ../README.md.
// Needs: scene.js, kits/a-million-candles.js, vehicles/candle-pullers.js, food/party-food.js.
Assets.pack('things/party-things', {
  'party-present': { title: 'Present with a bow', tags: 'gift box present', looks: { Red: [0xe6376b], Blue: [0x3fa9f5] } },
  'party-balloon': { title: 'Balloon', tags: 'balloon', looks: { Red: [0xe6376b], Yellow: [0xffc13a] } },
  'party-shop-wagon': { title: 'Shop picture: wagon', tags: 'shop icon upgrade' },
  'party-shop-skates': { title: 'Shop picture: skates', tags: 'shop icon upgrade' },
  'party-shop-wax': { title: 'Shop picture: wax', tags: 'shop icon upgrade' },
  'party-shop-pie': { title: 'Shop picture: pie', tags: 'shop icon upgrade' },
  'party-shop-jelly': { title: 'Shop picture: jelly', tags: 'shop icon upgrade' },
  'party-shop-beans': { title: 'Shop picture: beans', tags: 'shop icon upgrade' },
  'party-shop-pepper': { title: 'Shop picture: pepper', tags: 'shop icon upgrade' },
  'party-shop-post': { title: 'Shop picture: post', tags: 'shop icon upgrade' },
}, () => {
  const { group, both, HOOP, WHITE, JELLIES, CAPSULE, DOME, DARK } = Assets.kit('a-million-candles');
  const wagonModel = Assets.maker('candle-wagon');
  const candleModel = Assets.maker('party-candle');
  const pieModel = Assets.maker('custard-pie');
  const jellyModel = Assets.maker('jelly-friend');
  const rocketModel = Assets.maker('party-rocket');

  const presentModel = c => {
    const g = group(null);
    put(g, BOX, paint(c), [0, 0.5, 0], [1.1, 1, 1.1]);
    put(g, BOX, paint(0xffffff), [0, 0.5, 0], [0.24, 1.02, 1.12]);
    put(g, BOX, paint(0xffffff), [0, 0.5, 0], [1.12, 1.02, 0.24]);
    both(s => put(g, HOOP, paint(0xffffff), [s * 0.2, 1.15, 0], [0.2, 0.15, 0.8]));
    return g;
  };
  const balloonModel = c => {
    const g = group(null);
    put(g, BALL, paint(c, { glow: 0.15 }), [0, 3.2, 0], [0.8, 1, 0.8]);
    put(g, SPIKE, paint(c, { glow: 0.15 }), [0, 2.15, 0], [0.15, 0.2, 0.15]);
    put(g, ROD, WHITE, [0, 1.05, 0], [0.025, 2.1, 0.025]);
    return g;
  };
  const shopModel = {
    wagon: () => { const g = group(null); [0, 1, 2].forEach(i => { const w = wagonModel(i).group; w.position.z = -i * 0.8; g.add(w); }); return g; },
    skates() { const g = group(null); both(s => { const f = group(g, [s * 0.3, 0, s * 0.12]); put(f, BOX, paint(0x3fa9f5), [0, 0.42, -0.12], [0.3, 0.5, 0.34]); put(f, BALL, paint(0x3fa9f5), [0, 0.28, 0.16], [0.16, 0.14, 0.26]); put(f, BOX, WHITE, [0, 0.16, 0.02], [0.3, 0.06, 0.72]); for (const z of [-0.2, 0.24]) put(f, ROD, paint(0xe6376b), [0, 0.09, z], [0.1, 0.24, 0.1], [0, 0, Math.PI / 2]); }); return g; },
    wax() { const g = group(null); [[0xffc13a, 0], [0xffffff, -0.5], [0xff8fb3, 0.5]].forEach(([c, x], i) => { const k = candleModel(c); k.position.set(x, 0, i ? 0 : 0.25); g.add(k); }); return g; },
    pie: pieModel,
    jelly: () => jellyModel(0).group,
    beans() { const g = group(null); JELLIES.forEach((c, i) => put(g, CAPSULE, paint(c), [Math.sin(i * 1.05) * 0.3, 0.2 + (i % 2) * 0.22, Math.cos(i * 1.05) * 0.3], [0.13, 0.09, 0.13], [i, i * 2, i * 1.3])); return g; },
    pepper() { const g = group(null); put(g, ROD, WHITE, [0, 0.45, 0], [0.3, 0.8, 0.3]); put(g, DOME, paint(0xb8c6da), [0, 0.85, 0], [0.32, 0.28, 0.32]); for (let i = 0; i < 5; i++) put(g, BALL, DARK, [Math.sin(i * 1.26) * 0.14, 1.09, Math.cos(i * 1.26) * 0.14], [0.03]); put(g, BOX, DARK, [0, 0.45, 0.29], [0.26, 0.3, 0.04]); return g; },
    post: rocketModel,
  };

  return {
    'party-present': presentModel,
    'party-balloon': balloonModel,
    ...Assets.each('party-shop-', shopModel),
  };
});
