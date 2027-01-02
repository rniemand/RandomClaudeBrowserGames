// Scenery: what stands by a snowy road. First made for Snow Problem. How to use it: ../README.md.
// Needs: basics.js, random.js, textures.js, scene.js, kits/snow-problem.js.
Assets.pack('scenery/snow-street', {
  'snow-car': { title: 'Car', tags: 'street winter snow vehicle', looks: { 'Kind 1': [0], 'Kind 2': [1], 'Kind 3': [2], 'Kind 4': [3], 'Kind 5': [4], 'Kind 6': [5] } },
  'snow-bus': { title: 'Bus', tags: 'street winter snow vehicle' },
  'snow-plane': { title: 'Plane', tags: 'street winter snow vehicle airplane', looks: { 'Kind 1': [0], 'Kind 2': [1], 'Kind 3': [2] } },
  'snow-post': { title: 'Post', tags: 'street winter snow' },
  'snow-lamp': { title: 'Lamp', tags: 'street winter snow' },
  'snow-hydrant': { title: 'Hydrant', tags: 'street winter snow' },
  'snow-mailbox': { title: 'Mailbox', tags: 'street winter snow' },
  'snow-pot': { title: 'Pot', tags: 'street winter snow' },
  'snow-hoop': { title: 'Hoop', tags: 'street winter snow' },
  'snow-bench': { title: 'Bench', tags: 'street winter snow' },
  'snow-booth': { title: 'Booth', tags: 'street winter snow' },
  'snow-tree': { title: 'Tree', tags: 'street winter snow nature' },
  'snow-snowman': { title: 'Snowman', tags: 'street winter snow figure' },
  'snow-present': { title: 'Present', tags: 'street winter snow gift', looks: { 'Kind 1': [0], 'Kind 2': [1], 'Kind 3': [2], 'Kind 4': [3], 'Kind 5': [4], 'Kind 6': [5] } },
  'snow-cane': { title: 'Cane', tags: 'street winter snow' },
  'snow-gantry': { title: 'Road signs over a highway', tags: 'sign road', looks: { Two: [18, [['NORTH'], ['AIRPORT']]] } },
}, () => {
  const { worn, fix, glass, drift, lamp, TYRE, rubber, HUB, steel, plain, slab, strut, timber, plaster, cloth, RING, hazard,
    pineShape, group, sign } = Assets.kit('snow-problem');

  const striped = once(() => standard({ roughness: 0.4, map: canvasTexture(64, 64, c => {
    c.fillStyle = '#f1efe9';
    c.fillRect(0, 0, 64, 64);
    c.fillStyle = '#b3221f';
    for (let i = -1; i < 2; i++) {
      c.beginPath();
      c.moveTo(0, i * 64 + 64);
      c.lineTo(0, i * 64 + 32);
      c.lineTo(64, i * 64 + 64);
      c.lineTo(64, i * 64 + 96);
      c.fill();
    }
  }, { repeat: 0.5 }) }));

  // ---- what stands in the way ----
  const CARS = [0x2f5d8a, 0x7d2b28, 0xb9bdc0, 0x3c4a40, 0xc9a13a, 0x23282f];
  const THING_MODELS = {
    car(g, k) {
      const c = worn(CARS[k % CARS.length], 0.3);
      fix(g, BOX, c, [0, 0.62, 0], [1.8, 0.52, 4.3]);
      fix(g, BOX, glass(), [0, 1.05, 0.2], [1.55, 0.5, 2.1]);
      fix(g, BOX, c, [0, 1.32, 0.25], [1.45, 0.08, 1.7]);
      fix(g, BOX, drift(), [0, 1.43, 0.25], [1.42, 0.2, 1.75]);
      fix(g, BOX, drift(), [0, 0.95, -1.45], [1.6, 0.16, 1.15]);
      fix(g, BOX, drift(), [0, 0.94, 1.72], [1.55, 0.14, 0.7]);
      for (const s of [-1, 1]) {
        fix(g, BOX, lamp(0xe9e6da, 0.3), [s * 0.66, 0.68, -2.16], [0.34, 0.14, 0.05]);
        fix(g, BOX, lamp(0xa3201a, 0.5), [s * 0.7, 0.72, 2.16], [0.28, 0.14, 0.05]);
        for (const z of [-1.35, 1.35]) put(g, TYRE, rubber(), [s * 0.82, 0.33, z], [0.22, 0.33, 0.33]), put(g, HUB, steel(), [s * 0.82, 0.33, z], [0.22, 0.33, 0.33]);
      }
    },
    bus(g) {
      const c = worn(0xd69a1a, 0.4);
      fix(g, BOX, c, [0, 1.65, 0.6], [2.45, 2.2, 9.6]);
      fix(g, BOX, c, [0, 1.05, -4.7], [2.1, 1, 1.5]);
      fix(g, BOX, drift(), [0, 2.85, 0.6], [2.3, 0.22, 9.4]);
      for (const s of [-1, 1]) {
        for (let i = 0; i < 8; i++) fix(g, BOX, glass(), [s * 1.22, 2.1, -3.4 + i * 1.12], [0.04, 0.66, 0.9]);
        for (const y of [1.2, 1.55]) fix(g, BOX, rubber(), [s * 1.23, y, 0.6], [0.03, 0.07, 9.5]);
        for (const z of [-3.8, 3.4]) put(g, TYRE, rubber(), [s * 1.02, 0.48, z], [0.32, 0.48, 0.48]), put(g, HUB, steel(), [s * 1.02, 0.48, z], [0.32, 0.48, 0.48]);
      }
      fix(g, BOX, glass(), [0, 2.1, -4.22], [2.1, 0.9, 0.05]);
    },
    plane(g, k) {
      const white = plain(0xdfe4e8, 0.35), tail = worn([0xa8261f, 0x2c5f94, 0x3f7a4c][k % 3], 0.35);
      put(g, lathe([[0, -18], [0.5, -17.6], [1.3, -16.4], [1.95, -14], [2.1, -11], [2.1, 8], [1.7, 12], [0.9, 15.5], [0.25, 17]], 24).rotateX(Math.PI / 2), white, [0, 3.6, 0]);
      put(g, slab([[0, 0], [17, 6.5], [17, 8.5], [0, 6]], 0.35).rotateX(Math.PI / 2), white, [1.2, 3.2, -4]);
      put(g, slab([[0, 0], [-17, 6.5], [-17, 8.5], [0, 6]], 0.35).rotateX(Math.PI / 2), white, [-1.2, 3.2, -4]);
      put(g, slab([[0, 0], [5.5, 2.4], [5.5, 3.8], [-5.5, 3.8], [-5.5, 2.4]], 0.22).rotateX(Math.PI / 2), white, [0, 4.4, 12.6]);
      put(g, slab([[0, 0], [4.4, 0], [5.6, 6.5], [3.6, 6.5]], 0.3).rotateY(-Math.PI / 2), tail, [0, 5, 11.6]);
      fix(g, BOX, drift(), [0, 5.68, -1], [1.5, 0.2, 19]);
      for (const s of [-1, 1]) {
        put(g, lathe([[0.7, -1.7], [0.95, -1.5], [1, 0], [0.6, 1.8], [0, 1.7]], 20).rotateX(Math.PI / 2), tail, [s * 6, 2, -2.6]);
        for (let i = 0; i < 22; i++) fix(g, BOX, glass(), [s * 2.06, 4.1, -11 + i * 0.95], [0.08, 0.4, 0.3]);
        for (const z of [1, 2]) put(g, TYRE, rubber(), [s * 2.4, 0.5, z], [0.4, 0.5, 0.5]);
        strut(g, steel(), [s * 2.4, 0.5, 1.5], [s * 2, 3, 1.5], 0.16);
      }
      fix(g, BOX, glass(), [0, 4.55, -16.2], [1.9, 0.42, 1], [0.35, 0, 0]);
      put(g, TYRE, rubber(), [0, 0.45, -13], [0.4, 0.45, 0.45]);
      strut(g, steel(), [0, 0.5, -13], [0, 2.4, -13], 0.14);
    },
    post(g) { fix(g, ROD, timber(), [0, 0.6, 0], [0.07, 1.2, 0.07]); },
    lamp(g, k, size) {
      const tall = 4 * size;
      fix(g, ROD, worn(0x2d3338), [0, tall / 2, 0], [0.06 * size, tall, 0.06 * size]);
      fix(g, ROD, worn(0x2d3338), [0, 0.2 * size, 0], [0.13 * size, 0.4 * size, 0.13 * size]);
      put(g, BALL, lamp(0xffe2ad, 1.8), [0, tall + 0.12 * size, 0], [0.2 * size]);
      put(g, SPIKE, drift(), [0, tall + 0.36 * size, 0], [0.24 * size, 0.2 * size, 0.24 * size]);
    },
    hydrant(g) {
      const c = worn(0xb5342c);
      put(g, lathe([[0.16, 0], [0.16, 0.06], [0.11, 0.08], [0.11, 0.5], [0.15, 0.52], [0.13, 0.62], [0.05, 0.7], [0, 0.72]], 20), c);
      for (const t of [0, 1]) fix(g, ROD, c, [0, 0.4, 0], [0.055, 0.34, 0.055], [Math.PI / 2, 0, t * 1.57]);
      put(g, BALL, drift(), [0, 0.68, 0], [0.13, 0.07, 0.13]);
    },
    mailbox(g) {
      fix(g, BOX, timber(), [0, 0.5, 0], [0.09, 1, 0.09]);
      fix(g, BOX, worn(0x2c5f94), [0, 1.08, 0], [0.24, 0.24, 0.46]);
      fix(g, BOX, lamp(0xb5342c, 0.2), [0.14, 1.2, 0.05], [0.02, 0.2, 0.05]);
      fix(g, BOX, drift(), [0, 1.23, 0], [0.23, 0.08, 0.44]);
    },
    pot(g) {
      put(g, lathe([[0, 0], [0.13, 0], [0.19, 0.3], [0.22, 0.3], [0.22, 0.36], [0, 0.36]], 20), plaster(0xa8593a));
      put(g, SPIKE, cloth(0x2f4a33), [0, 0.68, 0], [0.19, 0.7, 0.19]);
      put(g, SPIKE, drift(), [0, 0.85, 0], [0.12, 0.38, 0.12]);
    },
    hoop(g) {
      fix(g, ROD, worn(0x2d3338), [0, 1.7, 0], [0.06, 3.4, 0.06]);
      fix(g, BOX, plain(0xdfe2e4), [0, 3.3, 0.24], [1.5, 0.95, 0.05]);
      strut(g, worn(0x2d3338), [0, 3.2, 0], [0, 3.2, 0.24], 0.04);
      put(g, RING, worn(0xc96a1c), [0, 3.02, 0.55], [0.24, 0.24, 0.16], [Math.PI / 2, 0, 0]);
      fix(g, BOX, drift(), [0, 3.81, 0.24], [1.5, 0.08, 0.09]);
    },
    bench(g) {
      for (const z of [-0.14, 0.02, 0.18]) fix(g, BOX, timber(), [0, 0.45, z], [1.8, 0.05, 0.13]);
      for (const y of [0.66, 0.84]) fix(g, BOX, timber(), [0, y, -0.25], [1.8, 0.12, 0.04]);
      for (const s of [-1, 1]) fix(g, BOX, worn(0x2d3338), [s * 0.75, 0.24, 0], [0.06, 0.46, 0.5]);
      fix(g, BOX, drift(), [0, 0.53, 0.02], [1.7, 0.12, 0.44]);
    },
    booth(g) {
      fix(g, BOX, plaster(0xb9bdb9), [0, 0.3, 0], [2.3, 0.6, 9]);
      fix(g, BOX, worn(0x2c5f94), [0, 1.2, 0], [1.7, 1.2, 3]);
      fix(g, BOX, glass(), [0, 2.15, 0], [1.6, 0.8, 2.9]);
      for (const z of [-4.3, 4.3]) fix(g, BOX, hazard(), [0, 0.85, z], [1.9, 0.7, 0.3]);
      fix(g, BOX, worn(0xa9afb5), [0, 5.3, 0], [14, 0.5, 7]);
      fix(g, BOX, drift(), [0, 5.7, 0], [13.9, 0.35, 6.8]);
      for (const z of [-2.5, 2.5]) fix(g, BOX, steel(0x7d848a), [0, 3, z], [0.3, 4.6, 0.3]);
      for (const z of [-3.52, 3.52]) put(g, BALL, lamp(0x46d37a, 2), [3.5, 5.3, z], [0.3, 0.3, 0.1]);
    },
    tree(g) { pineShape(g, 5); },
    snowman(g) {
      for (const [y, r] of [[0.35, 0.42], [0.95, 0.3], [1.38, 0.2]]) put(g, BALL, drift(), [0, y, 0], [r]);
      put(g, SPIKE, plain(0xd0701f), [0, 1.38, 0.3], [0.035, 0.24, 0.035], [Math.PI / 2, 0, 0]);
    },
    present(g, k) {
      const c = cloth([0xa8261f, 0x2f6b45, 0x2c5f94][k % 3]), band = plain(0xd9b24a, 0.3);
      fix(g, BOX, c, [0, 2.5, 0], [6.6, 5, 6.6]);
      fix(g, BOX, c, [0, 5.1, 0], [7, 0.9, 7]);
      fix(g, BOX, band, [0, 2.8, 0], [1, 5.56, 7.06]);
      fix(g, BOX, band, [0, 2.8, 0], [7.06, 5.55, 1]);
      for (const s of [-1, 1]) put(g, RING, band, [s * 0.9, 6.3, 0], [0.9, 0.7, 1.6], [0, 0, s * 0.5]);
    },
    cane(g) {
      const path = new THREE.CatmullRomCurve3([[0, 0, 0], [0, 7, 0], [0.3, 9, 0], [1.6, 10.2, 0], [3, 9.3, 0], [3.3, 7.8, 0]].map(p => new THREE.Vector3(...p))), tube = new THREE.TubeGeometry(path, 30, 0.42, 12), { uv } = tube.attributes;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i) * 2, uv.getX(i) * 12);
      put(g, tube, striped());
      put(g, BALL, lamp(0xffe2ad, 2), [3.3, 7.2, 0], [0.55]);
      put(g, lathe([[1.3, 0], [1.1, 0.5], [0, 0.7]], 20), drift());
    },
  };
  const thingModel = (what, k, size = 1) => { const g = group(); THING_MODELS[what](g, k, size); return g; };

  // A gantry with road signs, `w` between its feet, for those who drive towards -z.
  function gantryModel(w, lines) {
    const g = group(), iron = steel(0x7d848a);
    for (const s of [-1, 1]) fix(g, BOX, iron, [s * w / 2, 3.7, 0], [0.4, 7.4, 0.4]);
    for (const y of [6.3, 7.4]) fix(g, BOX, iron, [0, y, 0], [w, 0.25, 0.25]);
    lines.forEach((l, i) => sign(g, l, 6.4, 2.6, '#1d5c3c', '#f2f2ee', [(i - (lines.length - 1) / 2) * 7.4, 6.9, 0.3]));
    fix(g, BOX, drift(), [0, 7.6, 0], [w, 0.16, 0.35]);
    return g;
  }

  return {
    ...Assets.each('snow-', THING_MODELS, thingModel),
    'snow-gantry': gantryModel,
  };
});
