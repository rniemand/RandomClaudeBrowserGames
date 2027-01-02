// Actors: buns on the run, and their six bosses. Lists of parts for crowds. White parts take the colour of the crowd. First made for Loaf and Order. How to use it: ../README.md.
// Needs: kits/loaf-and-order.js.
Assets.pack('actors/runaway-buns', {
  'bun-dough': { title: 'Runaway dough', tags: 'bread bun food creature enemy' },
  'bun-roll': { title: 'Runaway roll', tags: 'bread bun food creature enemy' },
  'bun-cob': { title: 'Runaway cob loaf', tags: 'bread bun food creature enemy' },
  'bun-crusty': { title: 'Runaway crusty loaf', tags: 'bread bun food creature enemy' },
  'bun-doughnut': { title: 'Runaway doughnut', tags: 'bread bun food creature enemy' },
  'bun-hole': { title: 'Runaway doughnut hole', tags: 'bread bun food creature enemy' },
  'bun-pretzel': { title: 'Runaway pretzel', tags: 'bread bun food creature enemy' },
  'bun-boss0': { title: 'Boss bun 1', tags: 'bread bun food creature enemy' },
  'bun-boss1': { title: 'Boss bun 2', tags: 'bread bun food creature enemy' },
  'bun-boss2': { title: 'Boss bun 3', tags: 'bread bun food creature enemy' },
  'bun-boss3': { title: 'Boss bun 4', tags: 'bread bun food creature enemy' },
  'bun-boss4': { title: 'Boss bun 5', tags: 'bread bun food creature enemy' },
  'bun-boss5': { title: 'Boss bun 6', tags: 'bread bun food creature enemy' },
}, () => {
  const { dot, WHITE, blob, face, cube, lump, hoop, rod, ACROSS, GOLD, INK, RED, ring, cone } = Assets.kit('loaf-and-order');

  const feet = (w, r) => [-1, 1].map(s => dot(0xb98a5c, [s * w, r * 0.5, r * 0.3], [r, r * 0.6, r * 1.4]));
  const SKIN = WHITE, SHADE = 0xe9dccb;
  const BUN_SHAPES = {
    dough: () => [blob(SKIN, [0, 0.33, 0], [0.36, 0.3, 0.34]), face(0.47, 0.22, 0.1, 1.15), feet(0.15, 0.09)],
    roll: () => [blob(SKIN, [0, 0.26, 0], [0.22, 0.22, 0.33]), cube(SHADE, [0, 0.47, -0.02], [0.05, 0.03, 0.3]), face(0.38, 0.21, 0.08, 1.15), feet(0.11, 0.07)],
    cob: () => [blob(SKIN, [0, 0.58, 0], [0.76, 0.55, 0.72]), [-0.22, 0, 0.22].map(x => cube(SHADE, [x, 1.1, -0.05], [0.07, 0.06, 0.7 - Math.abs(x)])), face(0.86, 0.52, 0.16, 1.4), feet(0.32, 0.15)],
    crusty: () => [lump(0xe2a765, [0, 0.42, 0], [0.45, 0.42, 0.43]), cube(0xfff3dc, [0, 0.8, 0], [0.6, 0.05, 0.08], [0, 0.7, 0]), cube(0xfff3dc, [0, 0.8, 0], [0.6, 0.05, 0.08], [0, -0.7, 0]), face(0.58, 0.3, 0.1, 1.3), feet(0.18, 0.1)],
    doughnut: () => [hoop(SKIN, [0, 0.46, 0], [0.36, 0.36, 0.42]), hoop(0xff8fb8, [0, 0.47, 0.04], [0.36, 0.36, 0.4]), [0, 1, 2, 3, 4].map(i => cube([0xffe14a, 0x6fd0ff, WHITE][i % 3], [Math.sin(i * 1.26) * 0.37, 0.47 + Math.cos(i * 1.26) * 0.37, 0.22], [0.04, 0.1, 0.03], [0, 0, i])), face(0.83, 0.2, 0.1, 1.2), feet(0.16, 0.09)],
    hole: () => [blob(SKIN, [0, 0.22, 0], [0.22, 0.21, 0.22]), dot(0xff8fb8, [0, 0.33, 0], [0.17, 0.11, 0.17]), face(0.3, 0.14, 0.065, 1.2)],
    pretzel: () => [hoop(SKIN, [-0.19, 0.5, 0], [0.19, 0.24, 0.24]), hoop(SKIN, [0.19, 0.5, 0], [0.19, 0.24, 0.24]), rod(SKIN, [0, 0.22, 0], [0.09, 0.5, 0.09], ACROSS), [[-0.2, 0.76], [0.2, 0.76], [0, 0.55]].map(([x, y]) => cube(WHITE, [x, y, 0.09], [0.06, 0.06, 0.05])), face(0.7, 0.14, 0.095, 1.5), feet(0.17, 0.09)],
    boss0: () => [blob(SKIN, [0, 1.1, 0], [1.45, 1.05, 1.3]), face(1.25, 1.1, 0.21), rod(0x2c4f9a, [0, 2.1, 0.05], [0.85, 0.34, 0.85]), rod(0x1b2f63, [0, 1.95, 0.4], [0.9, 0.08, 0.9]), dot(GOLD, [0, 2.15, 0.86], [0.17, 0.2, 0.1]), cube(0x6b4630, [0, 0.92, 1.24], [0.8, 0.13, 0.12]), feet(0.6, 0.3)],
    boss1: () => [blob(SKIN, [0, 1.75, 0], [0.72, 1.75, 0.72]), [0.9, 1.6, 2.3, 2.9].map(y => cube(SHADE, [0.1, y, -0.02], [1.2, 0.12, 1.38], [0, 0, 0.45])), face(2.4, 0.56, 0.18), cube(INK, [0, 2.42, 0.5], [1.15, 0.5, 0.14]), face(2.42, 0.6, 0.16), feet(0.36, 0.26)],
    boss2: () => [hoop(SKIN, [0, 1.35, 0], [1.05, 1.05, 1.2]), hoop(0x8a4b2a, [0, 1.38, 0.13], [1.05, 1.05, 1.12]), [...Array(12).keys()].map(i => cube([0xffe14a, 0x6fd0ff, 0xff8fb8, WHITE][i % 4], [Math.sin(i * 0.524) * 1.08, 1.38 + Math.cos(i * 0.524) * 1.08, 0.66], [0.1, 0.26, 0.08], [0, 0, i * 2])), face(2.35, 0.55, 0.19, 1.3), rod(0x35333f, [0, 2.95, 0], [0.55, 0.45, 0.55]), rod(0x35333f, [0, 2.74, 0], [0.95, 0.07, 0.95]), rod(RED, [0, 2.82, 0], [0.57, 0.12, 0.57]), feet(0.5, 0.28)],
    boss3: () => [blob(SKIN, [0, 0.95, 0], [1.4, 0.95, 1.25]), blob(SKIN, [0, 2.05, 0], [0.72, 0.6, 0.68]), face(1.15, 1.08, 0.2), [-2, -1, 0, 1, 2].map(i => dot(0xfdfaf2, [i * 0.26, 0.62 - Math.abs(i) * -0.07, 1.2 - Math.abs(i) * 0.07], [0.13])), [-1, 1].map(s => dot(0xff9fb4, [s * 0.75, 0.88, 1], [0.2, 0.14, 0.1])), feet(0.55, 0.28)],
    boss4: () => [[-2, -1, 0, 1, 2].map(i => blob(i % 2 ? SHADE : SKIN, [i * 0.52, 0.95 - Math.abs(i) * 0.16, Math.abs(i) * 0.24], [0.5, 0.92 - Math.abs(i) * 0.2, 0.82 - Math.abs(i) * 0.14])), face(1.2, 0.72, 0.19), ring(GOLD, [0.28, 1.2, 0.86], [0.27, 0.27, 0.27]), rod(INK, [0, 2.15, 0], [0.42, 0.8, 0.42]), rod(INK, [0, 1.78, 0], [0.75, 0.07, 0.75]), feet(0.45, 0.28)],
    boss5: () => [blob(SKIN, [0, 0.85, 0], [1.6, 0.85, 1.45]), blob(SKIN, [0, 1.75, 0], [1.1, 0.6, 1]), face(1.05, 1.32, 0.23), rod(GOLD, [0, 2.45, 0], [0.72, 0.4, 0.72]), [0, 1, 2, 3, 4, 5].map(i => cone(GOLD, [Math.sin(i * 1.047) * 0.6, 2.85, Math.cos(i * 1.047) * 0.6], [0.17, 0.5, 0.17])), [0, 2, 4].map(i => dot(RED, [Math.sin(i * 1.047) * 0.72, 2.45, Math.cos(i * 1.047) * 0.72], [0.12])), cube(0x8d2f4a, [0, 1, -1.25], [2, 1.5, 0.2], [0.35, 0, 0]), feet(0.65, 0.32)],
  };

  return {
    ...Assets.each('bun-', BUN_SHAPES),
  };
});
