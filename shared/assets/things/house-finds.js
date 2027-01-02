// Things: lost things of about half a metre, and pictures for a shop. First made for Knock Knock. How to use it: ../README.md.
// Needs: scene.js, kits/knock-knock.js.
Assets.pack('things/house-finds', {
  'house-find': { title: 'Lost thing', tags: 'duck sock spanner mousetrap glasses yoyo whistle lolly horseshoe spoon key crown', looks: { 'Rubber duck': ['duck'], Sock: ['sock'], Spanner: ['spanner'], Mousetrap: ['trap'], Glasses: ['glasses'], 'Yo-yo': ['yoyo'], Whistle: ['whistle'], 'Ice lolly': ['lolly'], Horseshoe: ['shoe'], Spoon: ['spoon'], Key: ['key'], Crown: ['crown'] } },
  'house-shop': { title: 'Shop picture', tags: 'shop icon upgrade arm target coins magnifier', looks: { Power: ['power'], Speed: ['speed'], Reach: ['reach'], Price: ['price'], Scoop: ['scoop'], Spot: ['spot'], Wallop: ['wallop'] } },
}, () => {
  const { group, stuff, timber, crate, glassy, pipe, GLOVE, RING } = Assets.kit('knock-knock');

  // ---- lost things, about half a metre ----
  function findModel(id) {
    const g = group(), gold = stuff(0xe0ab3a, 0.25, 0.95), steel = stuff(0xaeb7bd, 0.28, 0.9), wood = timber(0xb07a45);
    const loop = (r, t, m, at, turn, arc = 6.3) => put(g, new THREE.TorusGeometry(r, t, 10, 30, arc), m, at, [1], turn);
    if (id === 'duck') { const y = stuff(0xe9bd2c, 0.35); put(g, BALL, y, [0, -0.06, 0], [0.2, 0.13, 0.15]); put(g, BALL, y, [-0.1, 0.12, 0], [0.1]); put(g, SPIKE, y, [0.18, 0.03, 0], [0.06, 0.14, 0.06], [0, 0, -0.7]); put(g, BALL, stuff(0xd8702a, 0.4), [-0.21, 0.1, 0], [0.05, 0.02, 0.045]); for (const s of [-1, 1]) put(g, BALL, stuff(0x111111, 0.1), [-0.16, 0.15, s * 0.06], [0.016]); }
    if (id === 'sock') for (let i = 0; i < 7; i++) { const m = stuff(i % 2 ? 0xe9e2d0 : 0xb3302a, 0.95); if (i < 5) put(g, ROD, m, [0, 0.22 - i * 0.07, 0], [0.08, 0.071, 0.065]); else put(g, BALL, m, [-(i - 5) * 0.11 - 0.02, -0.14, 0], [0.11, 0.08, 0.07]); }
    if (id === 'spanner') { crate(g, steel, [0, 0, 0], [0.07, 0.42, 0.03], [0, 0, 0.5]); loop(0.07, 0.028, steel, [-0.12, 0.22, 0], [0, 0, 1.3 + 1.57 * 0.5], 4.6); loop(0.05, 0.025, steel, [0.12, -0.22, 0]); }
    if (id === 'trap') { crate(g, wood, [0, 0, 0], [0.28, 0.38, 0.03]); put(g, ROD, wood, [0, 0.19, 0], [0.14, 0.03, 0.14], [Math.PI / 2, 0, 0]); crate(g, stuff(0x6b4426), [0, 0.02, 0.02], [0.2, 0.3, 0.02]); put(g, BALL, gold, [0.06, 0, 0.045], [0.016]); crate(g, gold, [0, 0.11, 0.035], [0.08, 0.04, 0.01]); }
    if (id === 'glasses') { for (const s of [-1, 1]) { loop(0.085, 0.012, stuff(0x4b2a18, 0.3), [s * 0.11, 0, 0]); put(g, ROD, glassy(0xbfe0ee, 0.35), [s * 0.11, 0, 0], [0.08, 0.006, 0.08], [Math.PI / 2, 0, 0]); pipe(g, [s * 0.195, 0.02, 0], [s * 0.2, 0.02, -0.26], 0.009, stuff(0x4b2a18, 0.3)); } pipe(g, [-0.03, 0.02, 0], [0.03, 0.02, 0], 0.01, stuff(0x4b2a18, 0.3)); }
    if (id === 'yoyo') { for (const s of [-1, 1]) put(g, BALL, stuff(0xb3302a, 0.25), [s * 0.045, -0.08, 0], [0.05, 0.15, 0.15]); put(g, ROD, stuff(0xeeeeee), [0.0, 0.14, 0.02], [0.006, 0.34, 0.006]); loop(0.03, 0.006, stuff(0xeeeeee), [0, 0.32, 0.02]); g.rotation.y = 1; }
    if (id === 'whistle') { put(g, ROD, steel, [0.06, -0.03, 0], [0.11, 0.12, 0.11], [Math.PI / 2, 0, 0]); crate(g, steel, [-0.1, 0.04, 0], [0.26, 0.08, 0.1]); crate(g, stuff(0x15181b), [-0.03, 0.082, 0], [0.05, 0.006, 0.08]); loop(0.05, 0.009, steel, [0.2, 0, 0]); }
    if (id === 'lolly') { crate(g, stuff(0xe0622e, 0.2), [0, 0.1, 0], [0.18, 0.3, 0.08]); crate(g, stuff(0xe9c02e, 0.2), [0, 0.2, 0], [0.184, 0.1, 0.084]); crate(g, wood, [0, -0.13, 0], [0.05, 0.2, 0.02]); }
    if (id === 'shoe') { loop(0.16, 0.035, steel, [0, 0.02, 0], [0, 0, -0.7], 4.55); for (const s of [-1, 1]) put(g, BALL, stuff(0x30353a), [s * 0.15, 0.04, 0.03], [0.012]); }
    if (id === 'spoon') { put(g, BALL, wood, [0, 0.2, 0], [0.075, 0.1, 0.03]); put(g, ROD, wood, [0, -0.08, 0], [0.018, 0.42, 0.018]); g.rotation.z = -0.5; }
    if (id === 'key') { loop(0.085, 0.022, gold, [0, 0.17, 0]); put(g, ROD, gold, [0, -0.06, 0], [0.02, 0.32, 0.02]); for (const y of [-0.2, -0.13]) crate(g, gold, [0.05, y, 0], [0.08, 0.035, 0.022]); }
    if (id === 'crown') { put(g, new THREE.CylinderGeometry(0.19, 0.17, 0.12, 30, 1, true), stuff(0xe0ab3a, 0.25, 0.95), [0, -0.08, 0]).material.side = THREE.DoubleSide; for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; put(g, SPIKE, gold, [Math.cos(a) * 0.185, 0.06, Math.sin(a) * 0.185], [0.05, 0.18, 0.02], [0, -a + Math.PI / 2, 0]); put(g, BALL, stuff(i % 2 ? 0xb3302a : 0x2b62b4, 0.15), [Math.cos(a) * 0.19, 0.16, Math.sin(a) * 0.19], [0.024]); } put(g, BALL, stuff(0x7d1f2b, 0.9), [0, -0.05, 0], [0.16, 0.12, 0.16]); g.rotation.x = 0.25; }
    return g;
  }
  // Pictures for the shop that are not a tool or a helper.
  function upModel(id) {
    const g = group(), c = findModelParts(g);
    if (id === 'power') { const skin = stuff(0xc98e66, 0.6); put(g, BALL, skin, [0, -0.12, 0], [0.24, 0.11, 0.11]); put(g, BALL, skin, [-0.06, -0.02, 0], [0.13, 0.11, 0.1]); pipe(g, [0.17, -0.12, 0], [0.2, 0.16, 0], 0.07, skin); put(g, BALL, stuff(GLOVE, 0.4), [0.19, 0.22, 0], [0.11]); }
    if (id === 'speed') { c.disc(0.2, 0xf2efe6); c.pipe([0, 0, 0.04], [0.09, 0.1, 0.04], 0x1f2326); c.pipe([0, 0, 0.04], [-0.02, 0.14, 0.04], 0xb3302a); put(g, RING, stuff(0xc9952c, 0.3, 0.9), [0, 0, 0.02], [0.2]); put(g, ROD, stuff(0xc9952c, 0.3, 0.9), [0, 0.25, 0], [0.03, 0.08, 0.03]); }
    if (id === 'reach') [0.24, 0.17, 0.1, 0.04].forEach((r, i) => c.disc(r, i % 2 ? 0xf2efe6 : 0xb3302a, i * 0.012));
    if (id === 'price') for (let i = 0; i < 6; i++) put(g, ROD, stuff(0xe0ab3a, 0.25, 0.95), [i % 2 * 0.02, -0.18 + i * 0.06, 0], [0.17, 0.05, 0.17]);
    if (id === 'scoop') { crate(g, stuff(0x2b62b4, 0.4), [0, -0.1, 0.05], [0.36, 0.03, 0.26], [0.2, 0, 0]); for (const s of [-1, 1]) crate(g, stuff(0x2b62b4, 0.4), [s * 0.17, -0.06, 0.05], [0.03, 0.1, 0.26], [0.2, 0, 0]); put(g, ROD, stuff(0x2b62b4, 0.4), [0, 0.08, -0.16], [0.03, 0.34, 0.03], [-0.5, 0, 0]); crate(g, timber(), [0, -0.03, 0.06], [0.1, 0.1, 0.1], [0, 0.4, 0]); }
    if (id === 'spot') { put(g, new THREE.TorusGeometry(0.15, 0.025, 10, 30), stuff(0x2f3438, 0.3), [-0.04, 0.06, 0]); put(g, ROD, glassy(0xcfeaf4, 0.45), [-0.04, 0.06, 0], [0.14, 0.01, 0.14], [Math.PI / 2, 0, 0]); c.pipe([0.07, -0.06, 0], [0.2, -0.22, 0], 0x7d5836, 0.03); }
    if (id === 'wallop') { for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; put(g, SPIKE, stuff(i % 2 ? 0xe2b11f : 0xd8622a, 0.5), [Math.cos(a) * 0.15, Math.sin(a) * 0.15, -0.05], [0.07, 0.2, 0.03], [0, 0, a - Math.PI / 2]); } put(g, BALL, stuff(GLOVE, 0.35), [0, 0, 0.05], [0.14]); }
    return g;
  }
  const findModelParts = g => ({
    disc: (r, color, z = 0) => put(g, ROD, stuff(color, 0.5), [0, 0, z], [r, 0.03, r], [Math.PI / 2, 0, 0]),
    pipe: (a, b, color, r = 0.012) => pipe(g, a, b, r, stuff(color, 0.4)),
  });

  return {
    'house-find': findModel,
    'house-shop': upModel,
  };
});
