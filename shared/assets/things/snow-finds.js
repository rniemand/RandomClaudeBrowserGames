// Things: what the snow hid, a golden flake, and pictures for a shop. First made for Snow Problem. How to use it: ../README.md.
// Needs: basics.js, random.js, textures.js, scene.js, kits/snow-problem.js, vehicles/snow-machines.js.
Assets.pack('things/snow-finds', {
  'snow-find-mitten': { title: 'Lost mitten', tags: 'find winter' },
  'snow-find-gnome': { title: 'Lost gnome', tags: 'find winter' },
  'snow-find-skate': { title: 'Lost skate', tags: 'find winter' },
  'snow-find-stick': { title: 'Lost stick', tags: 'find winter' },
  'snow-find-lunch': { title: 'Lost lunch', tags: 'find winter' },
  'snow-find-cone': { title: 'Lost cone', tags: 'find winter' },
  'snow-find-cart': { title: 'Lost cart', tags: 'find winter' },
  'snow-find-antler': { title: 'Lost antler', tags: 'find winter' },
  'snow-find-suitcase': { title: 'Lost suitcase', tags: 'find winter' },
  'snow-find-bell': { title: 'Lost bell', tags: 'find winter' },
  'golden-snowflake': { title: 'Golden snowflake', tags: 'snow gold star' },
  'snow-shop-boots': { title: 'Shop picture: boots', tags: 'shop icon upgrade' },
  'snow-shop-blade': { title: 'Shop picture: blade', tags: 'shop icon upgrade' },
  'snow-shop-scoop': { title: 'Shop picture: scoop', tags: 'shop icon upgrade' },
  'snow-shop-arm': { title: 'Shop picture: arm', tags: 'shop icon upgrade' },
  'snow-shop-salt': { title: 'Shop picture: salt', tags: 'shop icon upgrade' },
  'snow-shop-tips': { title: 'Shop picture: tips', tags: 'shop icon upgrade' },
  'snow-shop-cocoa': { title: 'Shop picture: cocoa', tags: 'shop icon upgrade' },
  'snow-shop-friends': { title: 'Shop picture: friends', tags: 'shop icon upgrade' },
  'snow-shop-auto': { title: 'Shop picture: auto', tags: 'shop icon upgrade' },
  'snow-shop-flake': { title: 'Shop picture: flake', tags: 'shop icon upgrade' },
}, () => {
  const { cloth, FAT, fix, plaster, plain, steel, strut, timber, rubber, worn, TYRE, RING, group, bake, plate, HEAP, drift, NUT,
    COATS } = Assets.kit('snow-problem');
  const toolModel = Assets.maker('snow-machine');

  // ---- lost things ----
  const FIND_MODELS = {
    mitten(g) { const c = cloth(0xa8261f); put(g, FAT, c, [0, 0.3, 0], [0.16, 0.2, 0.09]); put(g, FAT, c, [0.17, 0.26, 0], [0.055, 0.09, 0.06], [0, 0, -0.6]); put(g, ROD, cloth(0xe7e5de), [0, 0.06, 0], [0.15, 0.13, 0.095]); for (const s of [-1, 1]) fix(g, BOX, cloth(0xe7e5de), [0, 0.32, 0.09], [0.16, 0.03, 0.02], [0, 0, s * 0.78]); },
    gnome(g) { put(g, lathe([[0, 0], [0.18, 0], [0.19, 0.12], [0.13, 0.36], [0, 0.4]], 20), plaster(0x2c5f94)); put(g, BALL, plaster(0xc99b7d), [0, 0.43, 0.02], [0.09]); put(g, SPIKE, plaster(0xe7e5de), [0, 0.33, 0.1], [0.1, 0.26, 0.06], [Math.PI, 0, 0]); put(g, SPIKE, plaster(0xa8261f), [0, 0.64, 0], [0.13, 0.36, 0.13]); put(g, BALL, plaster(0xb5745a), [0, 0.43, 0.12], [0.03]); },
    skate(g) { const c = plain(0xe3e3df); fix(g, BOX, c, [0, 0.24, 0], [0.15, 0.13, 0.44]); fix(g, BOX, c, [0, 0.42, 0.13], [0.15, 0.32, 0.18]); for (const z of [-0.13, 0.13]) fix(g, BOX, steel(), [0, 0.13, z], [0.03, 0.12, 0.06]); fix(g, BOX, steel(0xdfe2e4), [0, 0.05, 0], [0.018, 0.06, 0.52]); for (let i = 0; i < 4; i++) fix(g, BOX, cloth(0x23282f), [0, 0.32 + i * 0.07, 0.03], [0.1, 0.018, 0.03]); },
    stick(g) { strut(g, timber(0xc39a62), [-0.5, 1.15, 0], [0.12, 0.05, 0], 0.022); fix(g, BOX, timber(0x3a3d42), [0.28, 0.05, 0], [0.36, 0.1, 0.03], [0, 0, 0.1]); put(g, ROD, rubber(), [0.55, 0.03, 0.15], [0.09, 0.05, 0.09]); },
    lunch(g) { fix(g, BOX, worn(0x2f6b45), [0, 0.2, 0], [0.52, 0.34, 0.22]); fix(g, BOX, worn(0xd0a021), [0, 0.3, 0], [0.53, 0.03, 0.23]); put(g, new THREE.TorusGeometry(0.1, 0.02, 8, 16, Math.PI), rubber(), [0, 0.37, 0]); for (const x of [-0.15, 0.15]) fix(g, BOX, steel(), [x, 0.29, 0.12], [0.05, 0.08, 0.02]); },
    cone(g) { fix(g, BOX, rubber(0x2a2b2e), [0, 0.03, 0], [0.5, 0.06, 0.5]); put(g, lathe([[0.19, 0.05], [0.035, 0.75], [0, 0.75]], 20), plain(0xd9541c, 0.6)); put(g, lathe([[0.145, 0.28], [0.1, 0.48]], 20), plain(0xf1f1ec)); },
    cart(g) { const m = steel(0xb9bec3); for (let i = 0; i < 7; i++) for (const s of [-1, 1]) strut(g, m, [s * 0.25, 0.42, -0.4 + i * 0.13], [s * 0.3, 0.85, -0.45 + i * 0.15], 0.008); for (const y of [0.42, 0.62, 0.85]) for (const s of [-1, 1]) strut(g, m, [s * 0.28, y, -0.45], [s * 0.28, y, 0.45], 0.012); for (const z of [-0.42, 0.42]) for (let i = 0; i < 6; i++) strut(g, m, [-0.25 + i * 0.1, 0.42, z], [-0.25 + i * 0.1, 0.85, z], 0.008); strut(g, plain(0xa8261f), [-0.28, 0.98, 0.6], [0.28, 0.98, 0.6], 0.024); for (const s of [-1, 1]) { strut(g, m, [s * 0.28, 0.85, 0.45], [s * 0.28, 0.98, 0.6], 0.012); for (const z of [-0.35, 0.35]) { strut(g, m, [s * 0.25, 0.42, z], [s * 0.25, 0.1, z], 0.012); put(g, TYRE, rubber(), [s * 0.25, 0.07, z], [0.05, 0.07, 0.07]); } } },
    antler(g) { const c = plaster(0xa98a64); put(g, BALL, c, [0.3, 0.5, 0], [0.32, 0.18, 0.05], [0, 0, 0.7]); strut(g, c, [0, 0.05, 0], [0.15, 0.35, 0], 0.045, FAT); for (let i = 0; i < 6; i++) { const a = 0.1 + i * 0.36; strut(g, c, [0.3 + Math.cos(a) * 0.2, 0.52 + Math.sin(a) * 0.15, 0], [0.33 + Math.cos(a) * 0.46, 0.55 + Math.sin(a) * 0.4, 0.05], 0.026, FAT); } },
    suitcase(g) { fix(g, BOX, worn(0x8a5a33), [0, 0.3, 0], [0.8, 0.54, 0.24]); for (const x of [-0.25, 0.25]) fix(g, BOX, worn(0x4f331d), [x, 0.3, 0], [0.06, 0.56, 0.26]); put(g, new THREE.TorusGeometry(0.1, 0.022, 8, 16, Math.PI), worn(0x4f331d), [0, 0.57, 0]); fix(g, BOX, plain(0x2b8088), [0.02, 0.36, 0.122], [0.2, 0.13, 0.01], [0, 0, 0.2]); fix(g, BOX, plain(0xd0a021), [-0.03, 0.18, 0.122], [0.13, 0.13, 0.01], [0, 0, -0.3]); },
    bell(g) { const m = standard({ color: 0xe0ab3a, roughness: 0.22, metalness: 1 }); put(g, BALL, m, [0, 0.3, 0], [0.26]); put(g, RING, m, [0, 0.3, 0], [0.265, 0.265, 0.3], [Math.PI / 2, 0, 0]); fix(g, BOX, rubber(), [0, 0.1, 0.2], [0.3, 0.02, 0.1]); put(g, RING, cloth(0xa8261f), [0, 0.63, 0], [0.09]); },
  };
  const findModel = id => { const g = group(); FIND_MODELS[id](g); return g; };
  const GOLD = standard({ color: 0xffc640, roughness: 0.28, metalness: 0.9, emissive: 0xb87400, emissiveIntensity: 0.55 });
  // The golden snowflake, about 1 across.
  function flakeModel() {
    const g = group();
    for (let i = 0; i < 6; i++) {
      const arm = group(g);
      arm.rotation.z = i * Math.PI / 3;
      fix(arm, BOX, GOLD, [0, 0.28, 0], [0.07, 0.56, 0.06]);
      for (const [y, l] of [[0.26, 0.2], [0.42, 0.15]]) for (const s of [-1, 1]) fix(arm, BOX, GOLD, [s * l * 0.38, y + l * 0.3, 0], [0.05, l, 0.05], [0, 0, -s * 0.95]);
    }
    return bake(g);
  }

  // What the shop shows for each upgrade.
  const PICTURES = {
    boots: () => { const g = group(); for (const s of [-1, 1]) { put(g, FAT, rubber(0x5b3f2b), [s * 0.14, 0.34, 0.05], [0.1, 0.22, 0.1]); put(g, BALL, rubber(0x5b3f2b), [s * 0.14, 0.12, 0.17], [0.11, 0.11, 0.2]); fix(g, BOX, rubber(), [s * 0.14, 0.03, 0.13], [0.22, 0.05, 0.46]); put(g, RING, cloth(0xe7e5de), [s * 0.14, 0.62, 0.05], [0.095, 0.095, 0.3], [Math.PI / 2, 0, 0]); } return g; },
    blade: () => { const g = group(); put(g, plate(1.6, 0.5, 0.34), worn(0xd0a021), [0, 0, 0], [1], [0, Math.PI, 0]); fix(g, BOX, steel(0x6d7378), [0, 0.03, 0.04], [1.6, 0.06, 0.04]); return g; },
    scoop: () => { const g = group(); put(g, plate(0.9, 0.5, 0.4), worn(0x2c5f94), [0, 0, 0], [1], [0, Math.PI, 0]); for (const s of [-1, 1]) fix(g, BOX, worn(0x2c5f94), [s * 0.45, 0.2, 0.12], [0.03, 0.4, 0.5]); put(g, HEAP, drift(), [0, 0.02, 0.15], [0.85, 0.5, 0.55]); return g; },
    arm: () => { const g = group(); for (const [x, y, r] of [[-0.45, 0.15, 0.15], [-0.15, 0.45, 0.12], [0.18, 0.55, 0.1], [0.48, 0.4, 0.08], [0.66, 0.12, 0.06]]) put(g, BALL, drift(), [x, y, 0], [r]); return g; },
    salt: () => { const g = group(); strut(g, timber(0xb98d5a), [-0.35, 0.9, 0], [0.2, 0.2, 0], 0.025); fix(g, BOX, steel(), [0.27, 0.12, 0], [0.3, 0.24, 0.03], [0, 0, 0.66]); put(g, NUT, standard({ color: 0x8fc3de, roughness: 0.1 }), [0.35, 0.04, 0.2], [0.18, 0.12, 0.14], [0.2, 0.3, 0]); return g; },
    tips: () => { const g = group(); for (let i = 0; i < 6; i++) put(g, ROD, GOLD, [Math.sin(i * 2) * 0.03, 0.04 + i * 0.07, 0], [0.24, 0.06, 0.24]); put(g, ROD, GOLD, [0.33, 0.24, 0.1], [0.24, 0.05, 0.24], [1.3, 0, -0.3]); return g; },
    cocoa: () => { const g = group(); put(g, lathe([[0, 0], [0.25, 0], [0.27, 0.05], [0.27, 0.55], [0.24, 0.55], [0.23, 0.46], [0, 0.46]], 20), plain(0xa8261f, 0.25)); put(g, RING, plain(0xa8261f, 0.25), [0.32, 0.29, 0], [0.14, 0.17, 0.22]); put(g, ROD, plain(0x4a2a1a), [0, 0.46, 0], [0.235, 0.02, 0.235]); for (const [x, z] of [[-0.07, 0.04], [0.08, 0.08], [0.02, -0.09]]) fix(g, BOX, drift(), [x, 0.5, z], [0.11, 0.09, 0.11], [0, x * 9, 0.1]); return g; },
    friends: () => { const g = toolModel(0, COATS[1]).group; g.rotation.y = Math.PI * 0.82; const p = group(); p.add(g); return p; },
    auto: () => { const g = group(); for (const s of [-1, 1]) { const pts = Array.from({ length: 60 }, (_, i) => new THREE.Vector3(s * 0.28 + Math.cos(i * 0.6) * 0.1, 0.06 + i * 0.009, Math.sin(i * 0.6) * 0.1)); put(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 160, 0.018, 6), steel()); } fix(g, BOX, worn(0xd0a021), [0, 0.64, 0], [1, 0.08, 0.3]); fix(g, BOX, worn(0x24272b), [0, 0.03, 0], [1, 0.06, 0.3]); return g; },
    flake: () => flakeModel(),
  };

  return {
    ...Assets.each('snow-find-', FIND_MODELS, findModel),
    'golden-snowflake': flakeModel,
    ...Assets.each('snow-shop-', PICTURES),
  };
});
