// Scenery: a great relic for the back of a hall on each floor, and small litter for the ground. Relics are [parts, parts that glow]. First made for Dead Ringer. How to use it: ../README.md.
// Needs: scene.js, kits/dead-ringer.js.
Assets.pack('scenery/crypt-relics', {
  'relic-undercroft': { title: 'Relic: angel over a grave', tags: 'statue boss dungeon' },
  'relic-cisterns': { title: 'Relic: sluice wheel', tags: 'statue boss dungeon' },
  'relic-roots': { title: 'Relic: old stump', tags: 'statue boss dungeon' },
  'relic-icehouse': { title: 'Relic: block of winter', tags: 'statue boss dungeon' },
  'relic-foundry': { title: 'Relic: bell furnace', tags: 'statue boss dungeon' },
  'relic-library': { title: 'Relic: parish register', tags: 'statue boss dungeon' },
  'relic-works': { title: 'Relic: great clock', tags: 'statue boss dungeon' },
  'relic-belfry': { title: 'Relic: cracked bell', tags: 'statue boss dungeon' },
  'litter-undercroft': { title: 'Litter: undercroft, each piece by itself', tags: 'small ground bones mushrooms crystals' },
  'litter-cisterns': { title: 'Litter: cisterns, each piece by itself', tags: 'small ground bones mushrooms crystals' },
  'litter-roots': { title: 'Litter: roots, each piece by itself', tags: 'small ground bones mushrooms crystals' },
  'litter-icehouse': { title: 'Litter: icehouse, each piece by itself', tags: 'small ground bones mushrooms crystals' },
  'litter-foundry': { title: 'Litter: foundry, each piece by itself', tags: 'small ground bones mushrooms crystals' },
  'litter-library': { title: 'Litter: library, each piece by itself', tags: 'small ground bones mushrooms crystals' },
  'litter-works': { title: 'Litter: works, each piece by itself', tags: 'small ground bones mushrooms crystals' },
  'litter-belfry': { title: 'Litter: belfry, each piece by itself', tags: 'small ground bones mushrooms crystals' },
}, () => {
  const { BONE, BONE2, DOME, GEM, HOOP, pipe, IRON2, mergedMesh } = Assets.kit('dead-ringer');

  // Small things strewn about that nobody bumps into.
  const LITTER = {
    0: [() => [part(BALL, BONE, [0, 0.07, 0], [0.08]), part(ROD, BONE2, [0.14, 0.03, 0.05], [0.02, 0.22, 0.02], [Math.PI / 2, 0, 0.8])], () => [part(BOX, 0x7a7782, [0, 0.05, 0], [0.24, 0.1, 0.17]), part(BOX, 0x6a6772, [0.2, 0.03, 0.12], [0.11, 0.07, 0.1])]],
    1: [() => [part(SPIKE, 0x3f8f5c, [0, 0.16, 0], [0.03, 0.32, 0.03]), part(SPIKE, 0x357a50, [0.07, 0.12, 0.04], [0.03, 0.24, 0.03], [0, 0, -0.3]), part(SPIKE, 0x4aa06a, [-0.06, 0.1, 0.05], [0.03, 0.2, 0.03], [0.2, 0, 0.3])], () => [part(BALL, 0x6b8583, [0, 0.03, 0], [0.18, 0.07, 0.14]), part(BALL, 0x5a7573, [0.18, 0.02, 0.1], [0.09, 0.05, 0.08])]],
    2: [() => [part(ROD, 0xe5d9bd, [0, 0.09, 0], [0.03, 0.18, 0.03]), part(DOME, 0xd0603a, [0, 0.16, 0], [0.12, 0.1, 0.12]), part(ROD, 0xe5d9bd, [0.13, 0.05, 0.05], [0.02, 0.1, 0.02]), part(DOME, 0xb1457a, [0.13, 0.09, 0.05], [0.07])], () => [part(ROD, 0x4a3823, [0, 0.03, 0], [0.04, 0.7, 0.04], [Math.PI / 2, 0, 0.5]), part(ROD, 0x54412a, [0.1, 0.03, 0.1], [0.03, 0.5, 0.03], [Math.PI / 2, 0, -0.6])]],
    3: [() => [part(GEM, 0xbfe6f8, [0, 0.1, 0], [0.09, 0.2, 0.09], [0, 0, 0.2]), part(GEM, 0x9fd4ee, [0.13, 0.06, 0.05], [0.06, 0.13, 0.06], [0, 0, -0.3])], () => [part(BALL, 0xe4eff6, [0, 0.01, 0], [0.26, 0.08, 0.2]), part(BALL, 0xeef6fa, [0.2, 0, 0.12], [0.14, 0.06, 0.12])]],
    4: [() => [part(GEM, 0x3a3032, [0, 0.07, 0], [0.13, 0.09, 0.12]), part(GEM, 0x463a3b, [0.16, 0.04, 0.05], [0.07])], () => [part(BOX, 0x6e4a2a, [0, 0.07, 0], [0.1, 0.12, 0.34]), part(BOX, 0x8a5f34, [0.12, 0.06, 0.02], [0.09, 0.1, 0.3])]],
    5: [() => [part(BOX, 0x7a2f2f, [0, 0.04, 0], [0.26, 0.07, 0.19]), part(BOX, 0x2f5d62, [0.03, 0.11, 0.01], [0.24, 0.07, 0.17], [0, 0.4, 0]), part(BOX, 0xc9a34a, [0, 0.17, 0], [0.2, 0.05, 0.15], [0, -0.3, 0])], () => [part(BOX, 0xf0e6c8, [0, 0.012, 0], [0.19, 0.01, 0.25]), part(BOX, 0xe2d4ae, [0.15, 0.016, 0.1], [0.19, 0.01, 0.25], [0, 0.7, 0])]],
    6: [() => [part(ROD, 0xb08a3c, [0, 0.05, 0], [0.17, 0.05, 0.17]), ...[0, 1, 2, 3, 4, 5].map(i => part(BOX, 0x8a6a2c, [Math.cos(i * 1.047) * 0.18, 0.05, Math.sin(i * 1.047) * 0.18], [0.07, 0.05, 0.07], [0, -i * 1.047, 0]))], () => [part(HOOP, 0x7d7a86, [0, 0.03, 0], [0.1, 0.1, 0.2], [Math.PI / 2, 0, 0]), part(ROD, 0x8d8a96, [0.17, 0.03, 0.03], [0.025, 0.22, 0.025], [Math.PI / 2, 0, 0.7])]],
    7: [() => [part(new THREE.CylinderGeometry(0.05, 0.12, 0.16, 10), 0xb08a3c, [0, 0.07, 0], [1], [0.5, 0, 0.4])], () => [part(HOOP, 0x6e5f4a, [0, 0.03, 0], [0.13, 0.13, 0.2], [Math.PI / 2, 0, 0]), part(HOOP, 0x7d6d55, [0.02, 0.07, 0.02], [0.11, 0.11, 0.2], [Math.PI / 2, 0, 0])]],
  };
  const RELICS = {
    // An angel over an open grave.
    0: () => [[part(BOX, 0x5b5866, [0, 0.2, 0], [2.6, 0.4, 2.6]), part(BOX, 0x6d6a76, [0, 0.6, 0], [1.3, 0.5, 1.3]), part(pipe(0.24, 0.5), 0x9a97a3, [0, 1.55, 0], [1, 1.5, 1]), part(BALL, 0x9a97a3, [0, 2.5, 0], [0.24]),
      part(BOX, 0x85828e, [0.62, 2.05, -0.3], [0.9, 1.3, 0.1], [0, 0.35, -0.5]), part(BOX, 0x85828e, [-0.62, 2.05, -0.3], [0.9, 1.3, 0.1], [0, -0.35, 0.5]), part(BOX, 0x9a97a3, [0, 1.95, 0.32], [0.5, 0.14, 0.4]),
      ...[-1, 1].flatMap(x => [-1, 1].map(z => part(ROD, 0xe8d6a0, [x * 1.05, 0.52, z * 1.05], [0.07, 0.25 + (x + z) * 0.03, 0.07])))],
    [-1, 1].flatMap(x => [-1, 1].map(z => part(SPIKE, 0xffc34d, [x * 1.05, 0.74 + (x + z) * 0.015, z * 1.05], [0.05, 0.18, 0.05])))],
    // The sluice wheel.
    1: () => [[part(BOX, 0x46605f, [0, 0.35, 0], [2.7, 0.7, 2.7]), part(BOX, 0x3a5251, [-0.9, 1.5, 0], [0.4, 1.8, 0.5]), part(BOX, 0x3a5251, [0.9, 1.5, 0], [0.4, 1.8, 0.5]), part(HOOP, 0x8a5f3a, [0, 1.7, 0.3], [0.95, 0.95, 1.4]), ...[0, 1, 2].map(i => part(BOX, 0x6e4a2a, [0, 1.7, 0.3], [1.8, 0.12, 0.12], [0, 0, i * 1.047])), part(ROD, IRON2, [0, 1.7, 0.2], [0.17, 0.5, 0.17], [Math.PI / 2, 0, 0]), part(BALL, 0x3f8f5c, [0.8, 0.75, 1], [0.4, 0.16, 0.3]), part(BALL, 0x357a50, [-0.95, 2.4, 0.1], [0.35, 0.12, 0.35])],
    [part(BOX, 0x6fe8d0, [0, 0.45, 1.36], [1.3, 0.12, 0.02]), part(BOX, 0x6fe8d0, [1.36, 0.45, 0], [0.02, 0.12, 1.3])]],
    // A stump older than the village.
    2: () => [[part(pipe(0.95, 1.4), 0x5a4531, [0, 0.8, 0], [1, 1.6, 1]), part(ROD, 0xa58a5e, [0, 1.6, 0], [0.88, 0.05, 0.88]), part(ROD, 0x86693f, [0, 1.62, 0], [0.5, 0.05, 0.5]), ...[0, 1, 2, 3, 4, 5].map(i => part(SPIKE, 0x4a3823, [Math.cos(i * 1.05) * 1.15, 0.2, Math.sin(i * 1.05) * 1.15], [0.28, 1.3, 0.28], [Math.sin(i * 1.05) * 1.25, 0, -Math.cos(i * 1.05) * 1.25])),
      ...[[0.3, 1.63, 0.2, 0.36], [-0.35, 1.63, 0.35, 0.26], [0, 1.63, -0.35, 0.3]].flatMap(([x, y, z, r], i) => [part(ROD, 0xe5d9bd, [x, y + r, z], [r * 0.28, r * 2, r * 0.28]), part(DOME, [0xb1457a, 0xd0603a, 0xb1457a][i], [x, y + r * 1.8, z], [r, r * 0.8, r])])],
    [[0.45, 2.45, 0.38], [0.2, 2.5, 0.42], [-0.25, 2.2, 0.52], [1.02, 1.1, 0.5], [0.6, 0.9, 1.02], [0.9, 0.6, 0.85]].map(p => part(BALL, 0xc8ff8a, p, [0.06]))],
    // A block of winter, with somebody in it.
    3: () => [[part(BOX, 0x6e4a2a, [0, 0.12, 0], [2.6, 0.24, 2.6]), part(BOX, 0xc9b26a, [0, 0.27, 0], [2.3, 0.1, 2.3]), part(BOX, 0x9fd0ea, [0, 1.35, 0], [1.5, 2.1, 1.1]), part(BOX, 0xbfe6f8, [0.95, 0.6, 0.3], [0.6, 0.6, 0.6], [0, 0.4, 0]), part(BOX, 0xbfe6f8, [-0.95, 0.55, 0.35], [0.5, 0.5, 0.6], [0, -0.3, 0]), part(BOX, 0x3a5268, [0, 1.15, 0.56], [0.42, 1.1, 0.02]), part(BALL, 0x3a5268, [0, 1.95, 0.55], [0.2, 0.23, 0.03]), part(BALL, 0xeef6fa, [0, 2.42, 0], [0.8, 0.12, 0.6])],
    [part(BALL, 0xd8f6ff, [0.07, 1.98, 0.585], [0.03]), part(BALL, 0xd8f6ff, [-0.07, 1.98, 0.585], [0.03]), part(BOX, 0xd8f6ff, [0.755, 1.4, 0], [0.01, 1.5, 0.05]), part(BOX, 0xd8f6ff, [0.6, 1.5, 0.555], [0.04, 1.3, 0.01], [0, 0, 0.2])]],
    // The furnace that the bell was cast in.
    4: () => [[part(pipe(0.95, 1.3), 0x4d3c3b, [0, 1, 0], [1, 2, 1]), part(pipe(0.45, 0.85), 0x3a2d2c, [0, 2.4, 0], [1, 0.9, 1]), part(ROD, IRON2, [0, 1.95, 0], [1.05, 0.14, 1.05]), part(ROD, IRON2, [0, 0.35, 0], [1.33, 0.14, 1.33]), part(BOX, IRON2, [0, 0.95, 1.08], [1, 0.95, 0.2]), part(BOX, IRON2, [1.08, 0.95, 0], [0.2, 0.95, 1])],
    [part(BOX, 0xff7a1e, [0, 0.92, 1.19], [0.7, 0.65, 0.02]), part(BOX, 0xffc34d, [0, 0.75, 1.2], [0.5, 0.25, 0.02]), part(BOX, 0xff7a1e, [1.19, 0.92, 0], [0.02, 0.65, 0.7]), part(BOX, 0xffc34d, [1.2, 0.75, 0], [0.02, 0.25, 0.5]), part(ROD, 0xff8a2d, [0, 2.86, 0], [0.4, 0.02, 0.4])]],
    // The parish register, open at today.
    5: () => [[part(BOX, 0x4a2f22, [0, 0.15, 0], [2.6, 0.3, 2.6]), part(BOX, 0x5f3d2a, [0, 0.8, -0.1], [0.7, 1.1, 0.6]), part(BOX, 0x7a2f2f, [0, 1.62, 0.1], [2.5, 0.1, 1.7], [0.55, 0, 0]), part(BOX, 0xf0e6c8, [0.58, 1.74, 0.1], [1.1, 0.14, 1.5], [0.55, 0, 0.06]), part(BOX, 0xf0e6c8, [-0.58, 1.74, 0.1], [1.1, 0.14, 1.5], [0.55, 0, -0.06]), ...[-1, 1].flatMap(x => [0, 1, 2, 3, 4].map(i => part(BOX, 0x4a4058, [x * 0.58, 2.05 - i * 0.135, -0.27 + i * 0.22], [0.8 - (i % 2) * 0.2, 0.02, 0.05], [0.55, 0, 0]))), ...[-1, 1].map(x => part(ROD, 0xe8d6a0, [x * 1.1, 0.6, 1], [0.08, 0.6, 0.08]))],
    [...[-1, 1].map(x => part(SPIKE, 0xc89aff, [x * 1.1, 1.02, 1], [0.06, 0.24, 0.06])), part(BOX, 0xd8b0ff, [0.5, 1.5, 0.62], [0.6, 0.025, 0.06], [0.55, 0, 0])]],
    // The clock that turns it all.
    6: () => [[part(BOX, 0x4a3a22, [0, 0.3, 0], [2.5, 0.6, 1.5]), part(BOX, 0x5f4a2a, [0, 1.6, -0.1], [1.9, 2.2, 0.9]), part(ROD, 0xb08a3c, [0, 2.1, 0.4], [1.2, 0.12, 1.2], [Math.PI / 2, 0, 0]), part(ROD, 0xf4ecd4, [0, 2.1, 0.45], [1.05, 0.1, 1.05], [Math.PI / 2, 0, 0]), ...[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(i => part(BOX, 0x2a2733, [Math.sin(i * 0.5236) * 0.88, 2.1 + Math.cos(i * 0.5236) * 0.88, 0.51], [0.06, i % 3 ? 0.14 : 0.24, 0.02], [0, 0, -i * 0.5236])), part(ROD, 0x8a6a2c, [1.15, 0.85, 0.6], [0.5, 0.12, 0.5], [Math.PI / 2, 0, 0]), ...[0, 1, 2, 3, 4, 5, 6, 7].map(i => part(BOX, 0x8a6a2c, [1.15 + Math.cos(i * 0.785) * 0.54, 0.85 + Math.sin(i * 0.785) * 0.54, 0.6], [0.16, 0.16, 0.12], [0, 0, i * 0.785]))],
    [part(BOX, 0xffc85a, [0, 2.45, 0.53], [0.07, 0.75, 0.02]), part(BOX, 0xffc85a, [-0.17, 2.28, 0.53], [0.06, 0.52, 0.02], [0, 0, 0.75]), part(BALL, 0xffe9a0, [0, 2.1, 0.53], [0.08])]],
    // The bell itself, cracked.
    7: () => [[part(BOX, 0x54381f, [-1.25, 1.7, 0], [0.28, 3.4, 0.28]), part(BOX, 0x54381f, [1.25, 1.7, 0], [0.28, 3.4, 0.28]), part(BOX, 0x6b4526, [0, 3.35, 0], [3, 0.3, 0.36]), part(pipe(0.55, 0.8), 0xb08a3c, [0, 2.1, 0], [1, 1.2, 1]), part(pipe(0.8, 1.1), 0xb08a3c, [0, 1.3, 0], [1, 0.45, 1]), part(ROD, 0x8a6a2c, [0, 1.06, 0], [1.13, 0.1, 1.13]), part(DOME, 0xb08a3c, [0, 2.68, 0], [0.55, 0.35, 0.55]), part(ROD, 0x7d6d55, [0, 0.55, 0], [0.04, 1.1, 0.04]), part(HOOP, 0x7d6d55, [0, 0.05, 0.1], [0.3, 0.3, 0.4], [Math.PI / 2, 0, 0])],
    [part(BOX, 0xffe9a0, [0.25, 1.35, 1.02], [0.05, 0.5, 0.02], [0.3, 0, 0.3]), part(BOX, 0xffe9a0, [0.2, 1.8, 0.79], [0.04, 0.55, 0.02], [0.2, 0, -0.35])]],
  };

  return {
    'relic-undercroft': RELICS[0],
    'relic-cisterns': RELICS[1],
    'relic-roots': RELICS[2],
    'relic-icehouse': RELICS[3],
    'relic-foundry': RELICS[4],
    'relic-library': RELICS[5],
    'relic-works': RELICS[6],
    'relic-belfry': RELICS[7],
    'litter-undercroft': () => LITTER[0],
    'litter-cisterns': () => LITTER[1],
    'litter-roots': () => LITTER[2],
    'litter-icehouse': () => LITTER[3],
    'litter-foundry': () => LITTER[4],
    'litter-library': () => LITTER[5],
    'litter-works': () => LITTER[6],
    'litter-belfry': () => LITTER[7],
    show: {
      'relic-undercroft': ([plain, lit]) => mergedMesh(plain, lit),
      'relic-cisterns': ([plain, lit]) => mergedMesh(plain, lit),
      'relic-roots': ([plain, lit]) => mergedMesh(plain, lit),
      'relic-icehouse': ([plain, lit]) => mergedMesh(plain, lit),
      'relic-foundry': ([plain, lit]) => mergedMesh(plain, lit),
      'relic-library': ([plain, lit]) => mergedMesh(plain, lit),
      'relic-works': ([plain, lit]) => mergedMesh(plain, lit),
      'relic-belfry': ([plain, lit]) => mergedMesh(plain, lit),
      'litter-undercroft': list => list.map((make, i) => { const m = mergedMesh(make()); m.position.x = i * 0.6; return m; }),
      'litter-cisterns': list => list.map((make, i) => { const m = mergedMesh(make()); m.position.x = i * 0.6; return m; }),
      'litter-roots': list => list.map((make, i) => { const m = mergedMesh(make()); m.position.x = i * 0.6; return m; }),
      'litter-icehouse': list => list.map((make, i) => { const m = mergedMesh(make()); m.position.x = i * 0.6; return m; }),
      'litter-foundry': list => list.map((make, i) => { const m = mergedMesh(make()); m.position.x = i * 0.6; return m; }),
      'litter-library': list => list.map((make, i) => { const m = mergedMesh(make()); m.position.x = i * 0.6; return m; }),
      'litter-works': list => list.map((make, i) => { const m = mergedMesh(make()); m.position.x = i * 0.6; return m; }),
      'litter-belfry': list => list.map((make, i) => { const m = mergedMesh(make()); m.position.x = i * 0.6; return m; }),
    },
  };
});
