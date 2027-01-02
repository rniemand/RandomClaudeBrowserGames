// Things: what stands about in a dungeon and a village square. First made for Dead Ringer. How to use it: ../README.md.
// Needs: scene.js, kits/dead-ringer.js.
Assets.pack('things/crypt-things', {
  'crypt-urn': { title: 'Urn', tags: 'dungeon vase pot' },
  'crypt-chest': { title: 'Chest', tags: 'dungeon treasure', looks: { Shut: [false], Open: [true] } },
  'crypt-shrine': { title: 'Shrine', tags: 'dungeon', looks: { Red: [0xff5a4a, false], Used: [0xff5a4a, true] } },
  'crypt-way': { title: 'Way', tags: 'dungeon teleport circle' },
  'crypt-down': { title: 'Down', tags: 'dungeon stairs' },
  'crypt-up': { title: 'Up', tags: 'dungeon stairs' },
  'crypt-crack': { title: 'Crack', tags: 'dungeon' },
  'crypt-portal': { title: 'Portal', tags: 'dungeon magic' },
  'crypt-stash': { title: 'Stash', tags: 'dungeon treasure chest' },
  'crypt-fire': { title: 'Fire', tags: 'dungeon campfire' },
  'crypt-lamp': { title: 'Lamp', tags: 'dungeon light', looks: { Lit: [false], Used: [true] } },
  'crypt-lost': { title: 'Lost', tags: 'dungeon' },
  'crypt-gong': { title: 'Gong', tags: 'dungeon', looks: { New: [false], Used: [true] } },
  'crypt-torch': { title: 'Torch', tags: 'dungeon light', looks: { Warm: [0xff9a45], Cold: [0x8ad8ff] } },
  'crypt-task-cage': { title: 'Round somebody who is lost: cage', tags: 'dungeon cage ice' },
  'crypt-task-walk': { title: 'Round somebody who is lost: walk', tags: 'dungeon cage ice' },
  'crypt-task-thaw': { title: 'Round somebody who is lost: thaw', tags: 'dungeon cage ice' },
  'crypt-task-lamps': { title: 'Round somebody who is lost: lamps', tags: 'dungeon cage ice' },
  'village-well': { title: 'Well', tags: 'village wood' },
  'village-cart': { title: 'Cart', tags: 'village wood' },
  'crypt-books': { title: 'Shelf of books, one wide', tags: 'library books' },
}, () => {
  const { mergedMesh, WOOD, GOLD, IRON2, DARK, WOOD2, GEM, HOOP, pipe } = Assets.kit('dead-ringer');

  const THINGS = {
    urn: () => mergedMesh([part(BALL, 0x9a5f3e, [0, 0.2, 0], [0.18, 0.2, 0.18]), part(ROD, 0x7d4a30, [0, 0.4, 0], [0.09, 0.08, 0.09]), part(ROD, 0xb87850, [0, 0.45, 0], [0.12, 0.03, 0.12]), part(ROD, 0xd9a05a, [0, 0.24, 0], [0.183, 0.04, 0.183])]),
    chest: open => mergedMesh([part(BOX, WOOD, [0, 0.17, 0], [0.62, 0.32, 0.4]), part(BOX, GOLD, [0, 0.17, 0], [0.09, 0.34, 0.42]), part(BOX, IRON2, [0.27, 0.17, 0], [0.07, 0.335, 0.415]), part(BOX, IRON2, [-0.27, 0.17, 0], [0.07, 0.335, 0.415]), ...(open ? [part(BOX, DARK, [0, 0.325, 0], [0.54, 0.02, 0.32]), part(BOX, WOOD2, [0, 0.5, -0.24], [0.62, 0.36, 0.09], [-0.25, 0, 0])] : [part(BOX, WOOD2, [0, 0.38, 0], [0.64, 0.12, 0.42]), part(BOX, GOLD, [0, 0.38, 0], [0.1, 0.13, 0.44])])]),
    shrine: (color, used) => mergedMesh([part(ROD, 0x7a7782, [0, 0.08, 0], [0.42, 0.16, 0.42]), part(ROD, 0x8d8a96, [0, 0.42, 0], [0.16, 0.6, 0.16]), part(ROD, 0x9a97a3, [0, 0.74, 0], [0.27, 0.07, 0.27])], used ? [] : [part(GEM, color, [0, 1.02, 0], [0.18])]),
    way: () => mergedMesh([part(ROD, 0x55606e, [0, 0.03, 0], [0.72, 0.06, 0.72]), ...[0, 1, 2, 3, 4].map(i => part(BOX, 0x7b8896, [Math.cos(i * 1.257) * 0.62, 0.2, Math.sin(i * 1.257) * 0.62], [0.13, 0.36, 0.13], [0, -i * 1.257, 0]))], [part(HOOP, 0x7ad0ff, [0, 0.07, 0], [0.46, 0.46, 0.2], [Math.PI / 2, 0, 0]), part(HOOP, 0xc8f0ff, [0, 0.075, 0], [0.22, 0.22, 0.2], [Math.PI / 2, 0, 0])]),
    down: () => mergedMesh([...[0, 1, 2, 3].map(i => part(BOX, [0x8d8a96, 0x6d6a76, 0x4d4a56, 0x2d2a36][i], [0, 0.05 - i * 0.012, -0.36 + i * 0.24], [1.1 - i * 0.08, 0.1, 0.24])), part(BOX, 0x9a97a3, [0.62, 0.22, 0], [0.14, 0.44, 1.1]), part(BOX, 0x9a97a3, [-0.62, 0.22, 0], [0.14, 0.44, 1.1])], [part(BALL, 0xffc34d, [0.62, 0.52, 0.45], [0.07]), part(BALL, 0xffc34d, [-0.62, 0.52, 0.45], [0.07])]),
    up: () => mergedMesh([...[0, 1, 2, 3].map(i => part(BOX, [0x6d6a76, 0x7d7a86, 0x8d8a96, 0xa19eaa][i], [0, 0.06 + i * 0.12, 0.36 - i * 0.24], [1, 0.12 + i * 0.24, 0.24]))], [part(BALL, 0xa8d0ff, [0, 0.72, -0.36], [0.08])]),
    crack: () => mergedMesh([part(GEM, 0x4d4a55, [1.3, 0.2, 0], [0.5, 0.35, 0.6]), part(GEM, 0x5b5866, [-1.25, 0.22, 0.2], [0.45, 0.4, 0.5]), part(GEM, 0x55525f, [0.6, 0.15, -0.9], [0.5, 0.3, 0.3]), part(GEM, 0x4d4a55, [-0.6, 0.2, -0.95], [0.5, 0.45, 0.35]), part(ROD, 0x0a0810, [0, 0.02, 0], [1.05, 0.05, 0.85]), ...[0, 1, 2].map(i => part(BOX, [0x7d7a86, 0x5d5a66, 0x3d3a46][i], [0, 0.06 - i * 0.01, 0.62 - i * 0.26], [0.9 - i * 0.12, 0.06, 0.24]))], [part(ROD, 0x6a4ab0, [0, 0.05, -0.25], [0.35, 0.02, 0.22])]),
    portal: () => { const g = mergedMesh([], [part(HOOP, 0x9fd8ff, [0, 0.75, 0], [0.42, 0.68, 0.5])]); put(g, BALL, new THREE.MeshBasicMaterial({ color: 0x4a8fe0, transparent: true, opacity: 0.6, depthWrite: false }), [0, 0.75, 0], [0.38, 0.63, 0.05]); return g; },
    stash: () => { const g = THINGS.chest(false); g.scale.setScalar(1.35); return g; },
    fire: () => mergedMesh([0, 1, 2].map(i => part(ROD, WOOD2, [0, 0.08, 0], [0.06, 0.7, 0.06], [Math.PI / 2, 0, i * 1.05])).concat([0, 1, 2, 3, 4, 5, 6].map(i => part(GEM, 0x6d6a76, [Math.cos(i * 0.9) * 0.45, 0.06, Math.sin(i * 0.9) * 0.45], [0.12]))), [part(SPIKE, 0xff8a2d, [0, 0.36, 0], [0.2, 0.6, 0.2]), part(SPIKE, 0xffc34d, [0.05, 0.28, 0.05], [0.13, 0.42, 0.13]), part(SPIKE, 0xfff1b0, [0, 0.2, 0.06], [0.07, 0.24, 0.07])]),
    lamp: used => mergedMesh([part(ROD, 0x5b4a28, [0, 0.04, 0], [0.24, 0.08, 0.24]), part(ROD, 0x8a6a2c, [0, 0.55, 0], [0.035, 1, 0.035]), part(new THREE.CylinderGeometry(0.1, 0.24, 0.2, 10), used ? 0xe8c04a : 0x3f5a4a, [0, 1.14, 0])], used ? [part(BALL, 0xfff1b0, [0, 1.02, 0], [0.12]), part(ROD, 0xffe9a0, [0, 0.02, 0], [0.75, 0.01, 0.75])] : []),
    lost: () => mergedMesh([part(ROD, 0x5b5866, [0, 0.02, 0], [0.1, 0.04, 0.1])]),
    gong: used => mergedMesh([part(ROD, 0x5b5866, [0, 0.06, 0], [0.5, 0.12, 0.5]), part(BOX, WOOD2, [-0.36, 0.62, 0], [0.09, 1.1, 0.09]), part(BOX, WOOD2, [0.36, 0.62, 0], [0.09, 1.1, 0.09]), part(BOX, WOOD, [0, 1.18, 0], [0.92, 0.1, 0.13]), ...(used ? [part(pipe(0.13, 0.24), 0x7a6334, [0.1, 0.2, 0.14], [1, 0.3, 1], [1.3, 0, 0.5])] : [part(pipe(0.12, 0.24), 0xc79a45, [0, 0.9, 0], [1, 0.34, 1]), part(ROD, 0x8a6a2c, [0, 0.73, 0], [0.26, 0.04, 0.26]), part(ROD, 0x7d6d55, [0, 0.5, 0], [0.015, 0.42, 0.015])])], used ? [] : [part(BALL, 0xffe9a0, [0, 0.7, 0], [0.05])]),
    torch: color => mergedMesh([part(ROD, WOOD2, [0, 0.72, 0.08], [0.03, 0.34, 0.03], [0.4, 0, 0]), part(ROD, IRON2, [0, 0.86, 0.14], [0.06, 0.07, 0.06])], [part(SPIKE, color, [0, 1, 0.15], [0.07, 0.24, 0.07])]),
  };
  // What stands round somebody who is lost.
  const TASKS = {
    cage: () => mergedMesh([part(BOX, IRON2, [0, 0.03, 0], [1.1, 0.06, 1.1]), part(BOX, IRON2, [0, 1.62, 0], [1.1, 0.07, 1.1]), part(HOOP, IRON2, [0, 1.76, 0], [0.12, 0.12, 0.3]), ...[-2, -1, 0, 1, 2].flatMap(i => [[i * 0.25, 0.5], [i * 0.25, -0.5], [0.5, i * 0.25], [-0.5, i * 0.25]]).map(([x, z]) => part(ROD, 0x5b6270, [x, 0.82, z], [0.022, 1.6, 0.022]))], [part(BOX, 0xffc34d, [0.12, 0.8, 0.53], [0.1, 0.12, 0.03])]),
    walk: () => mergedMesh([part(ROD, IRON2, [0.42, 0.04, 0.2], [0.1, 0.06, 0.1])], [part(BALL, 0xffd76a, [0.42, 0.18, 0.2], [0.09])]),
    thaw: () => { const m = mergedMesh([part(GEM, 0xe4eff6, [0.5, 0.1, 0.4], [0.25, 0.16, 0.2]), part(GEM, 0xe4eff6, [-0.55, 0.1, 0.25], [0.22, 0.14, 0.2])]); put(m, BOX, new THREE.MeshLambertMaterial({ color: 0x9fdcff, transparent: true, opacity: 0.55, depthWrite: false }), [0, 0.8, 0], [0.95, 1.65, 0.75], [0, 0.2, 0]); return m; },
    lamps: () => mergedMesh([part(BOX, 0x5f3d2a, [0, 0.12, 0.42], [0.7, 0.24, 0.3]), part(BOX, 0x7a2f2f, [-0.15, 0.27, 0.42], [0.26, 0.07, 0.2]), part(BOX, 0x2f5d62, [0.2, 0.28, 0.42], [0.22, 0.09, 0.2])]),
  };
  // Two shelves of books, one cell wide, against a wall behind them.
  const booksModel = () => [0.32, 0.78].flatMap((y, k) => {
    const out = [part(BOX, 0x3a2418, [0, y - 0.21, 0.04], [1, 0.05, 0.12])];
    for (let i = 0, x = -0.46; x < 0.42; i++) {
      const w = 0.07 + ((i * 7 + k * 3) % 4) * 0.018, h = 0.26 + ((i * 5 + k * 2) % 4) * 0.035;
      if ((i + k * 4) % 7 !== 5) out.push(part(BOX, [0x7a2f2f, 0x2f5d62, 0xc9a34a, 0x4a3a6a, 0x5f6b35, 0xb87850][(i * 5 + k * 2) % 6], [x + w / 2, y - 0.185 + h / 2, 0.035], [w * 0.92, h, 0.1]));
      x += w;
    }
    return out;
  });
  const PROPS = {
    well: () => mergedMesh([part(pipe(0.85, 0.9), 0x7d7a86, [0, 0.35, 0], [1, 0.7, 1]), part(ROD, 0x0a0810, [0, 0.705, 0], [0.66, 0.02, 0.66]), part(BOX, WOOD2, [0.75, 1, 0], [0.12, 1.4, 0.12]), part(BOX, WOOD2, [-0.75, 1, 0], [0.12, 1.4, 0.12]), part(ROD, WOOD, [0, 1.35, 0], [0.07, 1.5, 0.07], [0, 0, Math.PI / 2]), part(BOX, 0x4d3a36, [0, 1.85, 0.32], [1.9, 0.08, 0.8], [0.6, 0, 0]), part(BOX, 0x57423a, [0, 1.85, -0.32], [1.9, 0.08, 0.8], [-0.6, 0, 0]), part(ROD, 0x8a6a3a, [0.2, 1.05, 0], [0.13, 0.22, 0.13])]),
    cart: () => mergedMesh([part(BOX, WOOD, [0, 0.55, 0], [1.6, 0.1, 0.9]), part(BOX, WOOD2, [0, 0.72, 0.43], [1.6, 0.26, 0.06]), part(BOX, WOOD2, [0, 0.72, -0.43], [1.6, 0.26, 0.06]), part(HOOP, WOOD2, [0.35, 0.38, 0.52], [0.34, 0.34, 0.5]), part(HOOP, WOOD2, [0.35, 0.38, -0.52], [0.34, 0.34, 0.5]), part(ROD, WOOD, [-1.05, 0.45, 0.25], [0.04, 0.9, 0.04], [0, 0, 1.9]), part(BALL, 0xb8433a, [0.35, 0.8, 0.05], [0.3, 0.24, 0.3]), part(BALL, 0x2f5d62, [-0.2, 0.78, -0.1], [0.28, 0.24, 0.26]), part(BOX, 0xc27a2c, [-0.35, 0.72, 0.22], [0.35, 0.28, 0.25])]),
  };

  return {
    ...Assets.each('crypt-', THINGS),
    ...Assets.each('crypt-task-', TASKS),
    ...Assets.each('village-', PROPS),
    'crypt-books': booksModel,
  };
});
