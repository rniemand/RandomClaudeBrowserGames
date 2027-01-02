// Vehicles and tools: what pulls candles out of a cake, from tongs to a flying saucer, and the wagons behind. First made for A Million Candles. How to use it: ../README.md.
// Needs: scene.js, kits/a-million-candles.js.
Assets.pack('vehicles/candle-pullers', {
  'candle-puller': { title: 'Candle puller, ten sizes', tags: 'tongs fork rake tractor saucer machine', looks: { 'Bare hands': [0], 'Sugar tongs': [1], 'Giant fork': [2], Rake: [3], Grabber: [4], Vacuum: [5], Cart: [6], Tractor: [7], Hovercraft: [8], Saucer: [9] } },
  'candle-wagon': { title: 'Little wagon', tags: 'cart trailer train', looks: { Red: [0], Green: [1], Yellow: [2] } },
  'cake-cart': { title: 'Cart for candles', tags: 'wagon barrow' },
  'party-rocket': { title: 'Firework rocket', tags: 'rocket firework' },
}, () => {
  const { group, DARK, WHITE, both, HOOP, CAPSULE, GLASS } = Assets.kit('a-million-candles');

  // ---- tools ----
  // They are drawn for a reach of 1 and made wider in the world. `ride` is where whoever rides it sits.
  function toolModel(level) {
    const g = group(null), out = { group: g, spin: [], ride: null }, steel = paint(0xd5dde8), wood = paint(0xb97a43), red = paint(0xe6376b), gold = paint(0xffc13a);
    const wheel = (x, z, r, wide = 0.2) => { const w = group(g, [x, r, z]); put(w, ROD, DARK, [0, 0, 0], [r, wide, r], [0, 0, Math.PI / 2]); put(w, ROD, gold, [0, 0, 0], [r * 0.5, wide * 1.1, r * 0.5], [0, 0, Math.PI / 2]); put(w, BOX, WHITE, [0, r * 0.6, 0], [wide * 1.15, r * 0.3, r * 0.3]); out.spin.push(w); };
    if (level === 0) both(s => { put(g, BALL, WHITE, [s * 0.34, 0.5, 0.5], [0.13]); put(g, BALL, WHITE, [s * 0.25, 0.55, 0.56], [0.06]); });
    else if (level === 1) both(s => { put(g, BOX, steel, [s * 0.13, 0.5, 0.75], [0.07, 0.05, 0.9], [0, s * 0.16, 0]); put(g, BALL, steel, [s * 0.2, 0.5, 1.2], [0.11, 0.05, 0.14]); });
    else if (level === 2) { put(g, ROD, steel, [0.3, 0.45, 0.6], [0.05, 1.3, 0.05], [1.45, 0, 0]); put(g, BOX, steel, [0.3, 0.38, 1.25], [0.6, 0.06, 0.2]); for (let i = 0; i < 4; i++) put(g, BOX, steel, [0.075 + i * 0.15, 0.36, 1.58], [0.06, 0.05, 0.55]); }
    else if (level === 3) { put(g, ROD, wood, [0, 0.5, 0.65], [0.045, 1.5, 0.045], [1.3, 0, 0]); put(g, BOX, red, [0, 0.24, 1.4], [1.7, 0.1, 0.1]); for (let i = 0; i < 9; i++) put(g, BOX, steel, [-0.8 + i * 0.2, 0.12, 1.43], [0.045, 0.24, 0.05]); }
    else if (level === 4) { put(g, BOX, red, [0, 0.85, 0.5], [0.4, 0.36, 0.7]); put(g, BOX, WHITE, [0, 0.9, 0.87], [0.3, 0.12, 0.04]); both(s => { const w = group(g, [s * 0.55, 0.45, 1.05]); for (let i = 0; i < 4; i++) put(w, HOOP, steel, [0, 0, 0], [0.32, 0.42, 0.4], [0, i * Math.PI / 4, 0]); put(w, ROD, steel, [0, 0.45, 0], [0.04, 0.5, 0.04]); out.blades = [...(out.blades ?? []), w]; }); }
    else if (level === 5) { put(g, CAPSULE, paint(0x2f7bff), [0, 0.42, -0.35], [0.34, 0.24, 0.34], [Math.PI / 2, 0, 0]); put(g, BALL, WHITE, [0, 0.5, -0.86], [0.2]); put(g, ROD, steel, [0, 0.5, 0.45], [0.1, 1.1, 0.1], [1.25, 0, 0]); put(g, SPIKE, paint(0x2f7bff), [0, 0.3, 1.15], [0.95, 0.7, 0.3], [-1.35, 0, 0]); put(g, BOX, DARK, [0, 0.12, 1.45], [1.75, 0.12, 0.16]); out.ride = [0, 0.62, -0.35]; wheel(-0.36, -0.4, 0.2, 0.12); wheel(0.36, -0.4, 0.2, 0.12); }
    else if (level === 6) { put(g, BOX, red, [0, 0.5, 0], [0.8, 0.35, 1.3]); put(g, BOX, gold, [0, 0.7, 0.45], [0.7, 0.24, 0.45]); put(g, BOX, DARK, [0, 0.75, -0.45], [0.5, 0.1, 0.4]); put(g, ROD, steel, [0, 0.24, 0.75], [1, 0.22, 0.6]); const b = group(g, [0, 0.38, 0.75]); for (let i = 0; i < 2; i++) put(b, BOX, WHITE, [0, 0, 0], [1.9, 0.04, 0.16], [0, i * Math.PI / 2, 0]); out.blades = [b]; for (const [x, z] of [[-0.48, -0.5], [0.48, -0.5], [-0.48, 0.45], [0.48, 0.45]]) wheel(x, z, 0.26, 0.16); out.ride = [0, 0.78, -0.4]; }
    else if (level === 7) { put(g, BOX, paint(0x3fa05a), [0, 0.75, 0], [0.7, 0.5, 1.3]); put(g, BOX, paint(0x2b7a41), [0, 1.0, 0.35], [0.6, 0.16, 0.6]); put(g, ROD, DARK, [0.2, 1.3, 0.5], [0.05, 0.5, 0.05]); both(s => { wheel(s * 0.52, -0.42, 0.52, 0.26); wheel(s * 0.46, 0.5, 0.32, 0.2); }); const r = group(g, [0, 0.36, 1.2]); put(r, ROD, gold, [0, 0, 0], [0.1, 2.6, 0.1], [0, 0, Math.PI / 2]); for (let i = 0; i < 5; i++) put(r, BOX, red, [0, Math.sin(i * 1.257) * 0.28, Math.cos(i * 1.257) * 0.28], [2.6, 0.06, 0.06]); out.spin.push(r); out.ride = [0, 0.98, -0.35]; }
    else if (level === 8) { put(g, BALL, paint(0x8a4bd6), [0, 0.6, -0.1], [0.7, 0.28, 0.9]); put(g, BALL, GLASS, [0, 0.8, 0.32], [0.42, 0.3, 0.12], [-0.4, 0, 0]); both(s => { put(g, HOOP, gold, [s * 0.75, 0.45, -0.35], [0.28, 0.28, 0.8], [Math.PI / 2, 0, 0]); put(g, ROD, paint(0x7ff2ff, { glow: 0.9 }), [s * 0.75, 0.4, -0.35], [0.22, 0.05, 0.22]); }); for (let i = 0; i < 6; i++) put(g, ROD, i % 2 ? WHITE : gold, [-1.1 + i * 0.44, 0.3, 1.2], [0.24, 0.44, 0.24], [0, 0, Math.PI / 2]); put(g, BOX, steel, [0, 0.06, 1.45], [2.7, 0.06, 0.3]); both(s => put(g, BOX, steel, [s * 0.4, 0.42, 0.85], [0.1, 0.1, 0.7])); out.ride = [0, 0.72, -0.1]; out.float = true; }
    else { put(g, BALL, steel, [0, 0.85, 0], [1, 0.22, 1]); put(g, BALL, paint(0xb8c6da), [0, 0.95, 0], [0.55, 0.22, 0.55]); const ring = group(g, [0, 0.85, 0]); for (let i = 0; i < 10; i++) put(ring, BALL, paint([0xff5a8a, 0xffd23f, 0x5dffd0][i % 3], { glow: 0.9 }), [Math.sin(i * 0.628) * 0.9, 0, Math.cos(i * 0.628) * 0.9], [0.08]); out.blades = [ring]; put(g, new THREE.CylinderGeometry(0.4, 1.05, 0.8, 20, 1, true), paint(0x9dfff0, { glow: 0.8, clear: 0.28 }), [0, 0.4, 0]); out.ride = [0, 0.98, 0]; out.float = true; }
    return out;
  }
  const WAGONS = [0xe6376b, 0x2f9c8a, 0xffb13a, 0x6a5ae0, 0x3fa9f5, 0xff7a4d];
  const wagonModel = i => {
    const g = group(null), c = paint(WAGONS[i % WAGONS.length]);
    put(g, BOX, c, [0, 0.24, 0], [0.58, 0.08, 0.66]);
    both(s => { put(g, BOX, c, [s * 0.27, 0.38, 0], [0.05, 0.28, 0.66]); put(g, BOX, c, [0, 0.38, s * 0.31], [0.58, 0.28, 0.05]); for (const z of [-0.2, 0.2]) put(g, ROD, DARK, [s * 0.3, 0.12, z], [0.12, 0.06, 0.12], [0, 0, Math.PI / 2]); });
    const load = group(g, [0, 0.28, 0]);
    for (let k = 0; k < 9; k++) {
      const x = ((k % 3) - 1) * 0.16, z = (Math.floor(k / 3) - 1) * 0.19;
      put(load, ROD, paint([0xffffff, 0xff8fb3, 0x8fd3ff, 0xffe27a][(k * 7) % 4]), [x, 0.22 + (k % 2) * 0.05, z], [0.06, 0.5, 0.06], [z * 0.8, 0, -x * 0.9]);
    }
    return { group: g, load };
  };
  const cartModel = () => {
    const g = group(null);
    put(g, BOX, paint(0x8a4f2a), [0, 0.5, 0], [1.7, 0.7, 1]);
    put(g, BOX, paint(0xffd23f), [0, 0.88, 0], [1.9, 0.1, 1.2]);
    both(s => { put(g, ROD, DARK, [s * 0.65, 0.25, 0.55], [0.26, 0.1, 0.26], [Math.PI / 2, 0, 0]); put(g, ROD, paint(0xfff0d2), [s * 0.82, 1.45, -0.45], [0.05, 1.2, 0.05]); put(g, ROD, paint(0xfff0d2), [s * 0.82, 1.3, 0.5], [0.05, 0.9, 0.05]); });
    for (let i = 0; i < 6; i++) put(g, BOX, paint(i % 2 ? 0xffffff : 0xe6376b), [-0.84 + i * 0.336, 1.92, 0], [0.337, 0.07, 1.5], [0.28, 0, 0]);
    put(g, ROD, paint(0xffc928, { glow: 0.3 }), [0, 0.55, 0.53], [0.26, 0.06, 0.26], [Math.PI / 2, 0, 0]);
    const sign = group(g, [0, 2.7, 0]);
    sign.name = 'sign';
    put(sign, ROD, paint(0xffc928, { glow: 0.5 }), [0, 0, 0], [0.42, 0.12, 0.42], [Math.PI / 2, 0, 0]);
    put(sign, ROD, paint(0xfff0a8, { glow: 0.5 }), [0, 0, 0], [0.28, 0.14, 0.28], [Math.PI / 2, 0, 0]);
    return g;
  };
  const rocketModel = () => {
    const g = group(null);
    put(g, ROD, paint(0xff4d5e), [0, 0.3, 0], [0.12, 0.6, 0.12]);
    put(g, SPIKE, paint(0xffd23f), [0, 0.74, 0], [0.17, 0.3, 0.17]);
    put(g, SPIKE, paint(0xffa51f, { glow: 1 }), [0, -0.15, 0], [0.1, 0.4, 0.1], [Math.PI, 0, 0]);
    return g;
  };

  return {
    'candle-puller': toolModel,
    'candle-wagon': wagonModel,
    'cake-cart': cartModel,
    'party-rocket': rocketModel,
  };
});
