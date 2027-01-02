// Things: what one breaks a wall with. They point to -z and are held at the origin. First made for Knock Knock. How to use it: ../README.md.
// Needs: scene.js, kits/knock-knock.js.
Assets.pack('things/wall-breakers', {
  'boxing-glove': { title: 'Boxing glove', tags: 'hand glove sport', looks: { Right: [1], Left: [-1], Bare: [1, false] } },
  'wall-tool': { title: 'Tool in a gloved hand', tags: 'mallet hammer drill trombone horn bowling ball', looks: { Mallet: ['mallet'], Drill: ['drill'], Trombone: ['horn'], 'Bowling ball': ['ball'] } },
  'bowling-ball': { title: 'Bowling ball', tags: 'ball sport' },
}, () => {
  const { group, stuff, GLOVE, RING, crate, bake, pipe, timber } = Assets.kit('knock-knock');

  function gloveModel(s, sleeve = true) {
    const g = group(), m = stuff(GLOVE, 0.38), w = stuff(0xe9e3d6, 0.7);
    put(g, BALL, m, [0, 0, -0.03], [0.125, 0.12, 0.14]);
    put(g, BALL, m, [0, 0.045, -0.07], [0.118, 0.085, 0.11]);
    put(g, BALL, m, [-s * 0.095, 0.02, -0.01], [0.05, 0.055, 0.09], [0, s * 0.35, 0]);
    put(g, ROD, w, [0, -0.01, 0.14], [0.088, 0.11, 0.088], [Math.PI / 2, 0, 0]);
    put(g, RING, m, [0, -0.01, 0.2], [0.086, 0.086, 0.15]);
    for (let i = 0; i < 3; i++) crate(g, stuff(0xd9d2c2), [0, 0.085, 0.105 + i * 0.03], [0.07, 0.012, 0.01]);
    if (sleeve) put(g, ROD, stuff(0x39597d, 0.95), [0, -0.02, 0.45], [0.075, 0.5, 0.07], [Math.PI / 2, 0, 0]);
    return bake(g);
  }
  function toolModel(id, sleeve = true) {
    const g = group(), dark = stuff(0x2a2d30, 0.5, 0.4), steel = stuff(0xb4bcc2, 0.3, 0.9), brass = stuff(0xd9a437, 0.22, 0.95);
    const hand = (x, y, z) => { put(g, BALL, stuff(GLOVE, 0.4), [x, y, z], [0.075, 0.07, 0.085]); if (sleeve) pipe(g, [x, y, z], [x + 0.12, y - 0.22, z + 0.5], 0.06, stuff(0x39597d, 0.95)); };
    if (id === 'mallet') {
      put(g, ROD, timber(0xa9743f), [0, 0.3, 0], [0.024, 0.95, 0.024]);
      put(g, ROD, timber(0x9a5f30), [0, 0.78, 0], [0.13, 0.36, 0.13], [Math.PI / 2, 0, 0]);
      for (const z of [-0.14, 0.14]) put(g, ROD, stuff(0x9c2a2a, 0.5), [0, 0.78, z], [0.134, 0.04, 0.134], [Math.PI / 2, 0, 0]);
      hand(0, 0, 0);
    } else if (id === 'drill') {
      crate(g, stuff(0xd9a31f, 0.45), [0, 0, 0], [0.16, 0.18, 0.38]); crate(g, dark, [0, -0.15, 0.1], [0.08, 0.24, 0.1], [0.25, 0, 0]); crate(g, dark, [0, -0.28, 0.12], [0.12, 0.09, 0.18]);
      put(g, ROD, dark, [0, 0, -0.24], [0.06, 0.12, 0.06], [Math.PI / 2, 0, 0]);
      for (let i = 0; i < 4; i++) crate(g, dark, [0, 0.092, -0.1 + i * 0.05], [0.1, 0.008, 0.02]);
      hand(0, -0.13, 0.11);
      bake(g);
      const bit = group(g);
      put(bit, ROD, steel, [0, 0, -0.45], [0.02, 0.34, 0.02], [Math.PI / 2, 0, 0]);
      for (let i = 0; i < 7; i++) put(bit, RING, steel, [0, 0, -0.33 - i * 0.042], [0.03, 0.03, 0.1], [0.4, 0, 0]);
      put(bit, SPIKE, steel, [0, 0, -0.65], [0.032, 0.09, 0.032], [-Math.PI / 2, 0, 0]);
      g.userData.spin = bake(bit);
      return g;
    } else if (id === 'horn') {
      const tube = (p, r = 0.014) => put(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map(v => new THREE.Vector3(...v))), 24, r, 8), brass);
      put(g, lathe([[0.014, 0], [0.018, 0.2], [0.035, 0.33], [0.08, 0.42], [0.15, 0.46], [0.145, 0.465], [0.07, 0.42]], 26), brass, [0, 0.07, -0.05], [1], [-Math.PI / 2, 0, 0]);
      tube([[0, 0.07, -0.05], [0, 0.07, 0.3], [0, 0, 0.4], [0, -0.05, 0.3], [0, -0.05, -0.1]]);
      hand(0, -0.05, 0.12);
      bake(g);
      const slide = group(g);
      put(slide, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0.07, -0.05, 0.1], [0.07, -0.05, -0.5], [0.035, -0.05, -0.56], [0, -0.05, -0.5], [0, -0.05, 0.1]].map(v => new THREE.Vector3(...v)), false, 'catmullrom', 0.1), 40, 0.011, 8), brass);
      g.userData.slide = slide;
      return g;
    } else ballModel(g), hand(0, -0.13, 0.05);
    return bake(g);
  }
  function ballModel(g = group()) {
    put(g, BALL, stuff(0x1f3f78, 0.12, 0.1), [0, 0, 0], [0.15]);
    for (const [x, y] of [[-0.03, 0.06], [0.03, 0.06], [0, 0.01]]) put(g, BALL, stuff(0x0a0f1c), [x, y, 0.142], [0.014]);
    return g;
  }

  return {
    'boxing-glove': gloveModel,
    'wall-tool': toolModel,
    'bowling-ball': ballModel,
  };
});
