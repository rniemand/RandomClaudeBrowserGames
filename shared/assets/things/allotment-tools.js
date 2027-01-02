// Things: mallet, broom and fork, and the shredder they feed. First made for Mulch Ado. How to use it: ../README.md.
// Needs: scene.js, kits/mulch-ado.js.
Assets.pack('things/allotment-tools', {
  'shredder-roller': { title: 'Roller with teeth', tags: 'machine blades', looks: { Long: [6] } },
  'shredder': { title: 'Shredder', tags: 'machine blades' },
  'allotment-gate': { title: 'Gate', tags: 'gate fence door' },
  'veg-mallet': { title: 'Mallet', tags: 'hammer weapon tool' },
  'veg-broom': { title: 'Broom', tags: 'brush weapon tool' },
  'thrown-fork': { title: 'Garden fork', tags: 'weapon tool shot' },
}, () => {
  const { TUBE, merge, INK, CONE, WOOD, STEEL } = Assets.kit('mulch-ado');

  const rollerShape = long => {
    const parts = [part(TUBE, 0x5a6078, [0, 0, 0], [0.3, long, 0.3], [0, 0, Math.PI / 2])], rows = Math.round(long / 0.44);
    for (let i = 0; i < rows; i++) for (let k = 0; k < 4; k++) {
      const a = k * Math.PI / 2 + i * 0.6;
      parts.push(part(new THREE.ConeGeometry(1, 1, 4), 0xdfe6f2, [(i + 0.5) * long / rows - long / 2, Math.cos(a) * 0.42, Math.sin(a) * 0.42], [0.13, 0.42, 0.13], [a, 0, 0]));
    }
    return merge(...parts);
  };
  // `half` is half the width of the field it stands across.
  const shredderShape = (half = 7) => {
    const wide = half * 2 + 1.2, parts = [
      part(BOX, 0xe0452e, [0, 0.42, 1.52], [wide, 0.84, 0.36]), part(BOX, 0xb8321f, [0, 0.1, 0.6], [wide, 0.2, 1.8]),
      ...[-1, 1].flatMap(s => [part(BOX, 0xe0452e, [s * (wide / 2 + 0.25), 0.6, 0.55], [0.6, 1.2, 2.3]), part(BOX, 0xffd23a, [s * (wide / 2 + 0.25), 1.24, 0.55], [0.66, 0.1, 2.36]), part(TUBE, INK, [s * (wide / 2 + 0.58), 0.65, 0.55], [0.4, 0.1, 0.4], [0, 0, Math.PI / 2])]),
    ];
    // Warning stripes along the lip.
    for (let i = 0; i < 22; i++) parts.push(part(BOX, i % 2 ? 0xffd23a : INK, [(i + 0.5) * wide / 22 - wide / 2, 0.88, 1.52], [wide / 22, 0.1, 0.42]));
    return merge(...parts);
  };
  const gateShape = () => merge(...Array.from({ length: 24 }, (_, i) => {
    const x = (i + 0.5) * 0.64 - 7.68, h = 1.15 + (i * 7 % 5) * 0.05;
    return [part(BOX, i % 3 ? 0xa87148 : 0x966240, [x, h / 2, 0], [0.56, h, 0.12]), part(CONE, i % 3 ? 0xa87148 : 0x966240, [x, h + 0.12, 0], [0.34, 0.26, 0.09])];
  }).flat(), part(BOX, 0x6f4429, [0, 0.8, 0.1], [15.4, 0.13, 0.08]), part(BOX, 0x6f4429, [0, 0.3, 0.1], [15.4, 0.13, 0.08]));

  const malletShape = () => merge(part(TUBE, WOOD, [0, 1.35, 0.9], [0.09, 2.3, 0.09], [0.75, 0, 0]), part(TUBE, 0xd8a868, [0, 0.45, 0], [0.5, 0.95, 0.5]), part(TUBE, 0xe0452e, [0, 0.45, 0], [0.53, 0.16, 0.53]));
  const broomShape = () => merge(part(TUBE, WOOD, [0, 1.6, 0.8], [0.08, 2.7, 0.08], [0.55, 0, 0]), part(BOX, 0xe0452e, [0, 0.55, 0], [2, 0.18, 0.34]), ...Array.from({ length: 13 }, (_, i) => part(BOX, i % 2 ? 0xf0cf7a : 0xd9b05a, [i * 0.16 - 0.96, 0.25, 0], [0.13, 0.5, 0.3], [0, 0, (i - 6) * 0.03])));
  const forkShape = () => merge(part(TUBE, WOOD, [0, 0, 0.3], [0.05, 1.1, 0.05], [Math.PI / 2, 0, 0]), part(BOX, STEEL, [0, 0, -0.28], [0.4, 0.06, 0.06]), ...[-0.17, 0, 0.17].map(x => part(CONE, STEEL, [x, 0, -0.55], [0.05, 0.55, 0.05], [-Math.PI / 2, 0, 0])));

  return {
    'shredder-roller': rollerShape,
    'shredder': shredderShape,
    'allotment-gate': gateShape,
    'veg-mallet': malletShape,
    'veg-broom': broomShape,
    'thrown-fork': forkShape,
  };
});
