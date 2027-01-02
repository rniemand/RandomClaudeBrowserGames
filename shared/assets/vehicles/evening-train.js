// Vehicles: a steam train that runs towards +x. First made for Running Late. How to use it: ../README.md.
// Needs: basics.js, scene.js, kits/running-late.js.
Assets.pack('vehicles/evening-train', {
  'evening-engine': { title: 'Steam engine', tags: 'train locomotive', looks: { Plain: ['plain'], Smoky: ['smoky'], Glass: ['glass'], Magpie: ['magpie'], Late: ['late'] } },
  'evening-plough': { title: 'Plough for an engine', tags: 'train plow', looks: { Small: [1], Large: [2], Largest: [3] } },
  'evening-car': { title: 'Flat railway car', tags: 'train wagon' },
  'evening-wheel': { title: 'Railway wheel', tags: 'train wheel' },
}, () => {
  const { merge, FLAT, pipe, CELL, DEEPWISE } = Assets.kit('running-late');

  // ---- the train ----
  const PAINT = { plain: [0xb8452f, 0xe9c46a], smoky: [0x34383f, 0xd8742c], glass: [0x3f8f6a, 0xe9f0d8], magpie: [0x23262e, 0xf0f0ea], late: [0x2f3f7a, 0xcfd8ff] };
  const engineShape = kind => keep(`engine ${kind}`, () => {
    const [body, trim] = PAINT[kind];
    // The front is at x = 0.
    return {
      solid: merge([
        part(BOX, 0x2a2a2e, [-3.9, 0.85, 0], [7.8, 0.35, 2.5]), part(BOX, body, [-5.9, 2.25, 0], [3.1, 2.4, 2.6]), part(BOX, trim, [-5.9, 3.52, 0], [3.5, 0.16, 2.9]), part(BOX, trim, [-5.9, 1.35, 0], [3.14, 0.14, 2.64]),
        part(ROD, body, [-2.7, 1.85, -0.15], [0.98, 3.6, 0.98], FLAT), ...[-3.9, -2.7, -1.5].map(x => part(ROD, trim, [x, 1.85, -0.15], [1.01, 0.12, 1.01], FLAT)), part(ROD, 0x2a2a2e, [-0.85, 1.85, -0.15], [1.02, 0.25, 1.02], FLAT), part(ROD, trim, [-0.7, 1.85, -0.15], [0.5, 0.1, 0.5], FLAT),
        pipe(0x2a2a2e, [-1.5, 3.1, -0.15], 0.9, 0.24), part(ROD, trim, [-1.5, 3.55, -0.15], [0.34, 0.14, 0.34]), part(BALL, trim, [-3.2, 2.85, -0.15], [0.36, 0.3, 0.36]),
        part(BOX, 0x2a2a2e, [-0.15, 0.95, 0], [0.3, 0.5, 2.5]), ...[-0.8, 0.8].map(z => part(ROD, 0x8a8f98, [0.1, 1, z], [0.22, 0.3, 0.22], FLAT)),
        part(BOX, 0x3a3f47, [-5.9, 2.7, 1.29], [1.9, 0.95, 0.06]),
      ]),
      glow: merge([part(BOX, 0xffdf9a, [-6.4, 2.7, 1.33], [0.8, 0.75, 0.03]), part(BOX, 0xffdf9a, [-5.45, 2.7, 1.33], [0.8, 0.75, 0.03]), part(ROD, 0xfff4cc, [-0.62, 2.62, -0.15], [0.26, 0.2, 0.26], FLAT)]),
    };
  });
  const ploughShape = n => keep(`plough ${n}`, () => merge([
    part(BOX, 0x8a8f98, [0.5, 0.75, 0.62], [0.12, 0.6 + n * 0.25, 1.5], [0, 0.55, 0]), part(BOX, 0x8a8f98, [0.5, 0.75, -0.62], [0.12, 0.6 + n * 0.25, 1.5], [0, -0.55, 0]),
    ...(n > 1 ? [part(BOX, 0xe0a83c, [0.58, 1.05, 0.62], [0.12, 0.12, 1.5], [0, 0.55, 0]), part(BOX, 0xe0a83c, [0.58, 1.05, -0.62], [0.12, 0.12, 1.5], [0, -0.55, 0])] : []),
  ]));
  const carShape = (cols = 3) => keep('car', () => merge([
    part(BOX, 0x4a3a30, [0, 1.0, 0], [cols * CELL.w + 0.2, 0.22, 2.8]), part(BOX, 0x2a2a2e, [0, 0.78, 0], [cols * CELL.w - 0.4, 0.26, 1.7]), part(BOX, 0x2a2a2e, [cols * CELL.w / 2 + 0.45, 0.85, 0], [1, 0.14, 0.3]),
    ...[-2.5, 2.5].map(x => part(BOX, 0x3a3f47, [x, 0.62, 0], [1.9, 0.3, 2])),
  ]));
  const wheelShape = () => keep('wheel', () => merge([part(ROD, 0x24262a, [0, 0, 0], [0.42, 0.16, 0.42], DEEPWISE), part(ROD, 0x9aa0a6, [0, 0, 0.06], [0.3, 0.1, 0.3], DEEPWISE), part(BOX, 0x24262a, [0, 0, 0.12], [0.56, 0.07, 0.03]), part(BOX, 0x24262a, [0, 0, 0.12], [0.07, 0.56, 0.03])]));

  return {
    'evening-engine': engineShape,
    'evening-plough': ploughShape,
    'evening-car': carShape,
    'evening-wheel': wheelShape,
  };
});
