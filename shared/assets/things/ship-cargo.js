// Things: odd cargo to stack, from a tea chest to a goose, each two units deep and standing on 0. First made for Deadweight. How to use it: ../README.md.
// Needs: scene.js, kits/deadweight.js.
Assets.pack('things/ship-cargo', {
  'cargo-chest': { title: 'Cargo: chest', tags: 'cargo freight' },
  'cargo-mattress': { title: 'Cargo: mattress', tags: 'cargo freight furniture bed' },
  'cargo-wardrobe': { title: 'Cargo: wardrobe', tags: 'cargo freight furniture' },
  'cargo-table': { title: 'Cargo: table', tags: 'cargo freight furniture' },
  'cargo-cheese': { title: 'Cargo: cheese', tags: 'cargo freight food' },
  'cargo-bath': { title: 'Cargo: bath', tags: 'cargo freight bathroom' },
  'cargo-piano': { title: 'Cargo: piano', tags: 'cargo freight music instrument' },
  'cargo-postbox': { title: 'Cargo: postbox', tags: 'cargo freight mail' },
  'cargo-canoe': { title: 'Cargo: canoe', tags: 'cargo freight boat' },
  'cargo-bell': { title: 'Cargo: bell', tags: 'cargo freight' },
  'cargo-ice': { title: 'Cargo: ice', tags: 'cargo freight' },
  'cargo-goose': { title: 'Cargo: goose', tags: 'cargo freight bird animal' },
  'cargo-clock': { title: 'Cargo: clock', tags: 'cargo freight grandfather' },
  'cargo-roof': { title: 'Cargo: roof', tags: 'cargo freight building' },
  'cargo-anchor': { title: 'Cargo: anchor', tags: 'cargo freight' },
  'cargo-founder': { title: 'Cargo: founder', tags: 'cargo freight statue' },
  'cargo-hall': { title: 'Cargo: hall', tags: 'cargo freight building house' },
}, () => {
  const { DEEP, block, PAINT, prism } = Assets.kit('deadweight');

  const DRUM = new THREE.CylinderGeometry(0.55, 1, 1.5, 20); // the bell
  const FRONT = DEEP / 2;

  const MODELS = {
    chest(g) {
      block(g, PAINT.pale, [-0.7, 0, 0.7, 1.3]);
      for (const x of [-0.62, 0.62]) block(g, PAINT.oak, [x - 0.08, 0, x + 0.08, 1.3], 0.06, FRONT);
      for (const y of [0.08, 1.22]) block(g, PAINT.oak, [-0.7, y - 0.08, 0.7, y + 0.08], 0.05, FRONT);
      put(g, BALL, PAINT.sea, [0, 0.68, FRONT], [0.22, 0.16, 0.03]);
      put(g, BOX, PAINT.sea, [0.24, 0.68, FRONT], [0.14, 0.08, 0.04]);
    },
    mattress(g) {
      block(g, PAINT.blush, [-1.4, 0, 1.4, 0.5]);
      for (let i = 0; i < 6; i++) block(g, PAINT.white, [-1.25 + i * 0.44, 0.02, -1.08 + i * 0.44, 0.48], 0.04, FRONT);
    },
    wardrobe(g) {
      block(g, PAINT.oak, [-0.65, 0, 0.65, 2.4]);
      for (const x of [-0.31, 0.31]) block(g, PAINT.pale, [x - 0.25, 0.25, x + 0.25, 2.2], 0.05, FRONT);
      for (const x of [-0.1, 0.1]) put(g, BALL, PAINT.brass, [x, 1.2, FRONT + 0.05], [0.05]);
    },
    table(g) {
      block(g, PAINT.sage, [-1.5, 1, 1.5, 1.28]);
      for (const l of [-1.4, 1.08]) for (const z of [-0.7, 0.7]) block(g, PAINT.white, [l, 0, l + 0.32, 1], 0.32, z);
    },
    cheese(g) {
      put(g, ROD, PAINT.rind, [0, 0.7, 0], [0.7, DEEP, 0.7], [Math.PI / 2, 0, 0]);
      put(g, ROD, PAINT.cheese, [0, 0.7, 0], [0.63, DEEP + 0.04, 0.63], [Math.PI / 2, 0, 0]);
      for (const [x, y, r] of [[0.2, 0.95, 0.1], [-0.25, 0.8, 0.13], [0.1, 0.45, 0.12], [-0.2, 0.42, 0.06]]) put(g, BALL, PAINT.brass, [x, y, FRONT + 0.02], [r, r, 0.02]);
    },
    bath(g) {
      block(g, PAINT.white, [-1.3, 0, 1.3, 0.3]);
      for (const x of [-1.15, 1.15]) block(g, PAINT.white, [x - 0.15, 0.3, x + 0.15, 1]);
      block(g, PAINT.sky, [-1, 0.3, 1, 0.9], 0.08, -FRONT + 0.04);
      for (const x of [-0.9, 0.9]) put(g, BALL, PAINT.brass, [x, 0.13, FRONT], [0.16, 0.12, 0.08]);
      put(g, ROD, PAINT.brass, [1.15, 0.8, FRONT], [0.06, 0.1, 0.06], [Math.PI / 2, 0, 0]);
    },
    piano(g) {
      block(g, PAINT.dark, [-0.8, 0, 0.1, 1.8]);
      block(g, PAINT.dark, [0.1, 0, 0.9, 0.95]);
      block(g, PAINT.white, [0.12, 0.86, 0.88, 0.95], DEEP - 0.1).position.y += 0.005;
      for (let i = 0; i < 6; i++) block(g, PAINT.ink, [0.14, 0.93, 0.5, 0.96], 0.1, -0.65 + i * 0.26);
      block(g, PAINT.brass, [-0.7, 1.15, 0, 1.25], 0.05, FRONT);
      put(g, BALL, PAINT.brass, [-0.35, 0.2, FRONT], [0.1, 0.05, 0.08]);
    },
    postbox(g) {
      put(g, ROD, PAINT.rhubarb, [0, 0.9, 0], [0.43, 1.8, 0.7]);
      put(g, ROD, PAINT.ink, [0, 0.1, 0], [0.45, 0.2, 0.74]);
      put(g, ROD, PAINT.rhubarb, [0, 1.88, 0], [0.45, 0.24, 0.74]);
      block(g, PAINT.ink, [-0.22, 1.45, 0.22, 1.55], 0.08, 0.68);
      block(g, PAINT.white, [-0.16, 0.95, 0.16, 1.25], 0.06, 0.69);
    },
    canoe(g, [mid, right, left] = [[[-1.5, 0], [1.5, 0], [1.5, 0.38], [-1.5, 0.38]], [[1.5, 0], [2.4, 0.85], [2, 0.85], [1.5, 0.38]], [[-1.5, 0], [-1.5, 0.38], [-2, 0.85], [-2.4, 0.85]]]) {
      for (const shape of [mid, right, left]) prism(g, PAINT.copper, shape, 1.1);
      block(g, PAINT.pale, [-1.5, 0.3, 1.5, 0.385], 1.16);
    },
    bell(g) {
      put(g, DRUM, PAINT.brass, [0, 0.75, 0], [1, 1, 0.9]);
      put(g, ROD, PAINT.oak, [0, 0.12, 0], [1, 0.1, 0.92]);
      put(g, ROD, PAINT.dark, [0, 1.46, 0], [0.4, 0.08, 0.4]);
    },
    ice(g) {
      block(g, PAINT.ice, [-0.9, 0, 0.9, 1.1]);
      put(g, BALL, PAINT.orange, [0.1, 0.5, 0], [0.32, 0.16, 0.12]);
      put(g, SPIKE, PAINT.orange, [-0.3, 0.5, 0], [0.16, 0.24, 0.08], [0, 0, -Math.PI / 2]);
    },
    goose(g) {
      for (const y of [0.09, 1.06]) block(g, PAINT.oak, [-0.65, y - 0.09, 0.65, y + 0.09]);
      for (const x of [-0.56, 0, 0.56]) block(g, PAINT.oak, [x - 0.09, 0, x + 0.09, 1.15], 0.1, FRONT - 0.05);
      for (const x of [-0.56, 0.56]) block(g, PAINT.oak, [x - 0.09, 0, x + 0.09, 1.15], 0.1, -FRONT + 0.05);
      put(g, BALL, PAINT.white, [0.05, 0.42, 0], [0.42, 0.26, 0.4]);
      put(g, ROD, PAINT.white, [-0.28, 0.65, 0.2], [0.08, 0.5, 0.08]);
      put(g, BALL, PAINT.white, [-0.28, 0.88, 0.24], [0.13]);
      put(g, SPIKE, PAINT.orange, [-0.28, 0.86, 0.46], [0.07, 0.26, 0.05], [Math.PI / 2, 0, 0]);
    },
    clock(g) {
      block(g, PAINT.dark, [-0.45, 0, 0.45, 2.3], 1.3);
      prism(g, PAINT.oak, [[-0.6, 2.3], [0.6, 2.3], [0, 2.75]], 1.4);
      put(g, ROD, PAINT.white, [0, 1.85, 0.66], [0.32, 0.05, 0.32], [Math.PI / 2, 0, 0]);
      block(g, PAINT.ink, [-0.02, 1.85, 0.02, 2.08], 0.05, 0.7);
      block(g, PAINT.ink, [0, 1.83, 0.17, 1.87], 0.05, 0.7);
      block(g, PAINT.glass, [-0.2, 0.4, 0.2, 1.35], 0.04, 0.65);
      put(g, BALL, PAINT.brass, [0.05, 0.6, 0.69], [0.11, 0.11, 0.03]);
    },
    roof(g) {
      prism(g, PAINT.copper, [[-1.7, 0], [1.7, 0], [0, 1.2]]);
      block(g, PAINT.white, [-1.66, 0, 1.66, 0.09], DEEP + 0.06);
      for (const x of [-0.8, 0, 0.8]) prism(g, PAINT.white, [[x - 0.13, 0.09], [x + 0.13, 0.09], [x * 0.35, x ? 0.75 : 1.1]], DEEP + 0.03);
    },
    anchor(g, [shank, stock, right, left] = [[[-0.17, 0.35], [0.17, 0.35], [0.17, 2.3], [-0.17, 2.3]], [[-0.7, 1.8], [0.7, 1.8], [0.7, 2.05], [-0.7, 2.05]], [[0, 0], [1, 0.75], [0.8, 0.95], [0, 0.4]], [[0, 0], [0, 0.4], [-0.8, 0.95], [-1, 0.75]]]) {
      for (const shape of [shank, right, left]) prism(g, PAINT.iron, shape, 0.6);
      prism(g, PAINT.oak, stock, 0.7);
      put(g, BALL, PAINT.rhubarb, [0, 2.05, 0.36], [0.1]);
    },
    founder(g) {
      block(g, PAINT.stone, [-0.75, 0, 0.75, 0.7]);
      block(g, PAINT.brass, [-0.4, 0.22, 0.4, 0.48], 0.05, FRONT);
      block(g, PAINT.copper, [-0.35, 0.7, 0.35, 1.98], 0.8);
      put(g, BALL, PAINT.copper, [0, 2.14, 0], [0.24, 0.26, 0.24]);
      block(g, PAINT.copper, [-0.35, 2.3, 0.35, 2.37], 0.7);
      block(g, PAINT.copper, [0.35, 1.7, 1.2, 1.98], 0.3);
    },
    hall(g) {
      block(g, PAINT.blush, [-1.9, 0, 1.9, 1.7]);
      prism(g, PAINT.slate, [[-2.1, 1.7], [2.1, 1.7], [0, 2.7]], DEEP + 0.1);
      block(g, PAINT.dark, [-0.3, 0, 0.3, 0.95], 0.06, FRONT);
      for (const x of [-1.4, -0.8, 0.8, 1.4]) for (const y of [0.45, 1.2]) block(g, PAINT.glass, [x - 0.17, y - 0.2, x + 0.17, y + 0.2], 0.06, FRONT);
      put(g, ROD, PAINT.white, [0, 2.12, FRONT + 0.05], [0.24, 0.06, 0.24], [Math.PI / 2, 0, 0]);
      block(g, PAINT.ink, [-0.02, 2.1, 0.02, 2.3], 0.05, FRONT + 0.09);
    },
  };
  // `shapes` are the outlines of the canoe or the anchor, if they should differ.
  function cargoModel(id, shapes) {
    const g = new THREE.Group();
    MODELS[id](g, shapes);
    return g;
  }

  return {
    ...Assets.each('cargo-', MODELS, cargoModel),
  };
});
