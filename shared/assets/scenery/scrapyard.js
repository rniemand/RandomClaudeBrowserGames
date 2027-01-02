// Scenery: what lies about in a scrapyard, in metres: drums, pallets, tyres, containers, power poles, and belts to run things along. First made for Can Do. How to use it: ../README.md.
// Needs: basics.js, scene.js, kits/can-do.js.
Assets.pack('scenery/scrapyard', {
  'oil-drum': { title: 'Oil drum', tags: 'barrel metal', looks: { Blue: [0x27476b], Red: [0x7d2622], Green: [0x4b5a4a] } },
  'wooden-pallet': { title: 'Pallet', tags: 'wood' },
  'old-tyre': { title: 'Tyre, lying down', tags: 'wheel rubber car' },
  'shipping-container': { title: 'Shipping container', tags: 'metal box harbour', looks: { Rust: [0x7a3524], Blue: [0x2c4c66], Green: [0x5d6b4f] } },
  'power-pole': { title: 'Pole for power lines, ten metres high', tags: 'wood electric' },
  'belt-between': { title: 'Belt or chute between two places. { group, a, b }', tags: 'machine conveyor', looks: { Slope: [[-1.5, 1.1, -2], [1, 0.6, 1.5], 0.5] } },
  'finds-shelf': { title: 'Shelf with two boards', tags: 'wood furniture' },
}, () => {
  const { DARK, worn, timber, plain, rubber, steel, group, fix, drumShape, TYRE } = Assets.kit('can-do');

  function drum(color, tipped = false) {
    const g = group();
    put(g, drumShape, worn(color), [0, 0, 0], [0.29, 0.88, 0.29]);
    if (!tipped) fix(g, ROD, worn(color), [0, 0.86, 0], [0.285, 0.02, 0.285]);
    return g;
  }
  function pallet() {
    const p = group();
    for (let i = 0; i < 6; i++) fix(p, BOX, timber(i % 2 ? 0xb3a18a : 0x9c8b76), [-0.5 + i * 0.2, 0.13, 0], [0.13, 0.022, 0.95]);
    for (const z2 of [-0.42, 0, 0.42]) fix(p, BOX, timber(0x9c8b76), [0, 0.07, z2], [1.13, 0.09, 0.09]);
    return p;
  }
  function container(color) {
    const c = group(), m = worn(color);
    fix(c, BOX, m, [0, 1.3, 0], [6, 2.5, 2.36]);
    for (let i = 0; i < 20; i++) for (const s of [-1, 1]) fix(c, BOX, m, [-2.85 + i * 0.3, 1.3, s * 1.19], [0.15, 2.3, 0.05]);
    for (const y2 of [0.08, 2.54]) for (const s of [-1, 1]) fix(c, BOX, m, [0, y2, s * 1.2], [6.06, 0.14, 0.1]);
    for (const x2 of [-3, 3]) for (const s of [-1, 1]) fix(c, BOX, m, [x2, 1.3, s * 1.18], [0.14, 2.6, 0.14]);
    return c;
  }
  function pole() {
    const g = group();
    fix(g, ROD, timber(0x6b5d4e), [0, 5, 0], [0.15, 10, 0.15]);
    fix(g, BOX, timber(0x6b5d4e), [0, 9.2, 0], [2.4, 0.14, 0.12]);
    for (const o of [-1.1, 0, 1.1]) put(g, BALL, plain(0x7f8f88, { roughness: 0.2 }), [o, 9.36, 0], [0.07, 0.1, 0.07]);
    return g;
  }
  // From `a` to `b`, this wide.
  function between(a, b, width, material = steel(0xb1b5b8, 0.4)) {
    const g = group(), d = new THREE.Vector3(...b).sub(new THREE.Vector3(...a));
    pose(g, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]);
    fix(g, BOX, material, [0, 0, 0], [width, 0.05, d.length()]);
    for (const x of [-1, 1]) fix(g, BOX, worn(0x4a5a63), [x * width / 2, 0.05, 0], [0.035, 0.16, d.length()]);
    g.lookAt(...b);
    return { group: g, a, b };
  }
  function shelf() {
    const g = group();
    for (const y of [0.55, 1.45]) fix(g, BOX, timber(0xb09a80), [0, y, 0], [4.2, 0.08, 0.62]);
    for (const x of [-2.05, 2.05]) fix(g, BOX, worn(DARK), [x, 1.05, 0], [0.1, 2.1, 0.6]);
    return g;
  }

  return {
    'oil-drum': drum, 'wooden-pallet': pallet, 'old-tyre': () => { const g = group(); put(g, TYRE, rubber(), [0, 0.12, 0], [0.36, 0.22, 0.36]); return g; },
    'shipping-container': container, 'power-pole': pole, 'belt-between': between, 'finds-shelf': shelf,
  };
});
