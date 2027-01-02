// Vehicles: little steam engines and wagons, each coloured by the station it goes to. First made for Branch Line. How to use it: ../README.md.
// Needs: scene.js, kits/branch-line.js.
Assets.pack('vehicles/branch-line-trains', {
  'branch-engine': { title: 'Steam engine', tags: 'train locomotive railway', looks: { Local: [{ body: 0x2f6b4a, trim: 0xe8b23a }, 'local'], Express: [{ body: 0xa8322a, trim: 0xf2e2c0 }, 'express'] } },
  'branch-wagon': { title: 'Railway wagon', tags: 'train carriage goods railway', looks: { Carriage: ['disc', 'local'], Express: ['square', 'express'], Goods: ['star', 'goods'] } },
}, () => {
  const { tint, LUMP } = Assets.kit('branch-line');

  function engineModel(engine, kind) {
    const g = new THREE.Group(), body = paint(engine.body), trim = paint(engine.trim), dark = paint(0x23252b);
    put(g, BOX, dark, [0, 0.24, 0], [1, 0.16, 0.46]);
    put(g, ROD, body, [0.14, 0.52, 0], [0.24, 0.72, 0.24], [0, 0, Math.PI / 2]);
    put(g, ROD, trim, [0.5, 0.52, 0], [0.25, 0.06, 0.25], [0, 0, Math.PI / 2]);
    put(g, BOX, body, [-0.32, 0.6, 0], [0.36, 0.56, 0.54]);
    put(g, BOX, trim, [-0.32, 0.92, 0], [0.48, 0.07, 0.64]);
    put(g, ROD, dark, [0.36, 0.85, 0], [0.08, 0.32, 0.08]);
    put(g, ROD, trim, [0.36, 1.0, 0], [0.11, 0.07, 0.11]);
    put(g, BALL, trim, [0.06, 0.76, 0], [0.11]);
    if (kind === 'express') put(g, BOX, paint(0xffffff), [0.55, 0.3, 0], [0.12, 0.14, 0.56]);
    return g;
  }
  function wagonModel(sign, kind) {
    const g = new THREE.Group(), body = paint(tint(sign));
    put(g, BOX, paint(0x23252b), [0, 0.22, 0], [0.8, 0.12, 0.42]);
    if (kind === 'goods') {
      put(g, BOX, body, [0, 0.42, 0], [0.82, 0.32, 0.54]);
      put(g, LUMP, paint(0x59616e, { flat: true }), [0, 0.56, 0], [0.36, 0.2, 0.23]);
    } else {
      put(g, BOX, body, [0, 0.48, 0], [0.84, 0.44, 0.52]);
      put(g, BOX, paint(0xfff3c4), [0, 0.55, 0], [0.62, 0.15, 0.54]);
      put(g, BOX, body, [0, 0.74, 0], [0.88, 0.09, 0.56]);
      put(g, BOX, paint(0xffffff), [0, 0.8, 0], kind === 'express' ? [0.9, 0.04, 0.14] : [0.3, 0.05, 0.2]);
    }
    return g;
  }

  return {
    'branch-engine': engineModel,
    'branch-wagon': wagonModel,
  };
});
