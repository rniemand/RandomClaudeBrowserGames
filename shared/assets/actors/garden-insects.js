// Actors: bees, the insects they fight, and three bosses. Shapes for crowds. First made for Bee Line. How to use it: ../README.md.
// Needs: scene.js, kits/bee-line.js.
Assets.pack('actors/garden-insects', {
  'bee': { title: 'Bee', tags: 'bee insect crowd' },
  'bee-wings': { title: 'Wings of a bee', tags: 'wings insect' },
  'bee-crown': { title: 'Crown of the queen', tags: 'crown gold queen' },
  'garden-ant': { title: 'Ant', tags: 'ant insect enemy crowd' },
  'garden-beetle': { title: 'Beetle', tags: 'beetle insect enemy crowd' },
  'garden-wasp': { title: 'Wasp', tags: 'wasp insect enemy crowd' },
  'garden-snail': { title: 'Snail', tags: 'snail enemy crowd' },
  'garden-boss': { title: 'Boss of the garden', tags: 'boss insect spider mantis enemy giant', looks: { Toad: ['toad'], Hornet: ['hornet'], Mower: ['mower'] } },
}, () => {
  const { merge, ROUND, HONEY, INK, SMOOTH, TINY } = Assets.kit('bee-line');

  const beeShape = () => merge(
    part(ROUND, HONEY, [0, 0, 0.02], [0.2, 0.18, 0.28]),
    part(ROUND, INK, [0, 0, 0.1], [0.202, 0.182, 0.055]),
    part(ROUND, INK, [0, 0, -0.06], [0.206, 0.186, 0.05]),
    part(ROUND, 0x5a3a2a, [0, 0.01, -0.25], [0.14, 0.13, 0.12]),
    part(SPIKE, INK, [0, 0, 0.32], [0.035, 0.12, 0.035], [Math.PI / 2, 0, 0]),
  );
  const crownShape = () => merge(
    part(ROD, HONEY, [0, 0, 0], [0.12, 0.06, 0.12]),
    ...[0, 1, 2, 3, 4].map(i => part(SPIKE, 0xffe27a, [Math.cos(i * 1.257) * 0.1, 0.08, Math.sin(i * 1.257) * 0.1], [0.04, 0.12, 0.04])),
  );
  const wingShape = () => merge(...[-1, 1].map(s => part(SMOOTH, 0xffffff, [s * 0.2, 0.17, 0.02], [0.2, 0.015, 0.11], [0, s * 0.5, s * 0.5])));

  const antShape = () => merge(
    part(ROUND, 0xa8381f, [0, 0.24, 0.26], [0.16, 0.15, 0.17]),
    part(ROUND, 0x8c2a1a, [0, 0.22, 0.02], [0.12, 0.11, 0.14]),
    part(ROUND, 0x74201a, [0, 0.27, -0.28], [0.2, 0.18, 0.25]),
    part(TINY, 0xffffff, [-0.08, 0.3, 0.38], [0.05]), part(TINY, 0xffffff, [0.08, 0.3, 0.38], [0.05]),
    ...[-1, 1].flatMap(s => [-0.12, 0.03, 0.18].map((z, i) => part(BOX, 0x4a1512, [s * 0.22, 0.12, z], [0.28, 0.035, 0.035], [0, s * (i - 1) * 0.5, s * -0.6]))),
    ...[-1, 1].map(s => part(BOX, 0x4a1512, [s * 0.08, 0.4, 0.42], [0.025, 0.18, 0.025], [0.7, 0, s * -0.4])),
  );
  const beetleShape = () => merge(
    part(SMOOTH, 0x2f6fb8, [0, 0.36, -0.1], [0.58, 0.46, 0.64]),
    part(BOX, 0x173a66, [0, 0.55, -0.12], [0.04, 0.56, 1.06]),
    ...[[-0.25, 0.1], [0.25, 0.1], [-0.28, -0.35], [0.28, -0.35]].map(([x, z]) => part(SMOOTH, 0x9fd8ff, [x, 0.7 - Math.abs(z) * 0.12, z], [0.11, 0.05, 0.11])),
    part(ROUND, INK, [0, 0.3, 0.55], [0.3, 0.24, 0.22]),
    part(TINY, 0xffffff, [-0.13, 0.4, 0.72], [0.08]), part(TINY, 0xffffff, [0.13, 0.4, 0.72], [0.08]),
    part(SPIKE, INK, [0, 0.52, 0.76], [0.09, 0.42, 0.09], [0.7, 0, 0]),
    ...[-1, 1].flatMap(s => [-0.35, 0, 0.35].map(z => part(BOX, INK, [s * 0.6, 0.12, z], [0.36, 0.07, 0.07], [0, 0, s * -0.5]))),
  );
  const waspShape = () => merge(
    part(ROUND, 0xff8a1a, [0, 0, -0.3], [0.24, 0.22, 0.42]),
    part(ROUND, INK, [0, 0, -0.18], [0.25, 0.23, 0.06]), part(ROUND, INK, [0, 0, -0.42], [0.21, 0.2, 0.06]),
    part(SPIKE, INK, [0, -0.02, -0.82], [0.06, 0.34, 0.06], [-Math.PI / 2, 0, 0]),
    part(ROUND, INK, [0, 0, 0.12], [0.18]), part(ROUND, 0xff8a1a, [0, 0.03, 0.36], [0.19, 0.17, 0.15]),
    part(TINY, 0xd81c2c, [-0.11, 0.09, 0.46], [0.08]), part(TINY, 0xd81c2c, [0.11, 0.09, 0.46], [0.08]),
  );
  const snailShape = () => merge(
    part(SMOOTH, 0xd9b98a, [0, 0.26, 0.2], [0.5, 0.28, 1.45]),
    part(SMOOTH, 0xc4553a, [0, 1.05, -0.25], [0.62, 1, 1.02]),
    part(SMOOTH, 0xf0a05a, [0, 1.05, -0.25], [0.68, 0.66, 0.68]), part(SMOOTH, 0xc4553a, [0, 1.05, -0.25], [0.74, 0.32, 0.34]),
    ...[-1, 1].flatMap(s => [part(ROD, 0xd9b98a, [s * 0.2, 0.75, 1.4], [0.05, 0.7, 0.05], [0.25, 0, s * -0.2]), part(ROUND, 0xffffff, [s * 0.27, 1.12, 1.5], [0.13]), part(TINY, INK, [s * 0.27, 1.12, 1.61], [0.06])]),
  );

  // The bosses. `skin` flashes, and the other parts move.
  const makeBoss = id => {
    const group = new THREE.Group(), skin = new THREE.MeshLambertMaterial({ vertexColors: true }), parts = {};
    const mesh = (name, shape, at = [0, 0, 0]) => {
      const m = new THREE.Mesh(shape, skin);
      m.position.set(...at);
      group.add(m);
      parts[name] = m;
    };
    const eyes = (x, y, z, r, white = 0xfff4c8) => [-1, 1].flatMap(s => [part(SMOOTH, white, [s * x, y, z], [r]), part(SMOOTH, INK, [s * x, y, z + r * 0.62], [r * 0.6, r * 0.5, r * 0.5])]);
    if (id === 'toad') {
      mesh('body', merge(
        part(SMOOTH, 0x6d9a3e, [0, 1.3, -0.3], [2.1, 1.4, 1.9]), part(SMOOTH, 0x7dad49, [0, 2.1, 0.6], [1.6, 0.95, 1.2]),
        part(BOX, 0x3d2a30, [0, 1.75, 1.72], [2, 0.09, 0.2]),
        ...eyes(0.85, 2.95, 0.9, 0.42, 0xffd23a),
        ...[[-1.3, 2.1, -0.6], [1.1, 2.4, -0.8], [0, 2.6, -1], [-0.5, 2.5, -1.2], [1.5, 1.7, 0.2]].map(p => part(ROUND, 0x587f30, p, [0.26])),
        ...[-1, 1].flatMap(s => [part(SMOOTH, 0x5f8a36, [s * 1.9, 0.7, -0.6], [0.8, 0.75, 1.3]), part(SMOOTH, 0x6d9a3e, [s * 1.5, 0.3, 1.2], [0.4, 0.35, 0.8]), part(SMOOTH, 0x7dad49, [s * 1.6, 0.14, 1.9], [0.6, 0.14, 0.4])]),
      ));
      mesh('throat', merge(part(SMOOTH, 0xf0dc8a, [0, 0, 0], [1.1, 0.8, 0.8])), [0, 1.2, 1.05]);
    } else if (id === 'hornet') {
      mesh('body', merge(
        part(SMOOTH, 0xe05a1a, [0, 1.7, -1.3], [0.95, 0.9, 1.5]), ...[-0.6, -1.3, -2].map(z => part(SMOOTH, INK, [0, 1.7, z], [0.98 - Math.abs(z + 1.2) * 0.12, 0.93 - Math.abs(z + 1.2) * 0.12, 0.2])),
        part(SPIKE, INK, [0, 1.6, -3], [0.16, 1, 0.16], [-Math.PI / 2, 0, 0]),
        part(SMOOTH, INK, [0, 1.8, 0.3], [0.75]), part(SMOOTH, 0xffa01a, [0, 1.9, 1.15], [0.72, 0.66, 0.55]),
        ...eyes(0.42, 2.1, 1.35, 0.32, 0xd81c2c),
        ...[-1, 1].flatMap(s => [part(SPIKE, INK, [s * 0.22, 1.4, 1.65], [0.12, 0.55, 0.12], [2.6, 0, s * 0.3]), part(BOX, INK, [s * 0.35, 2.75, 1.4], [0.07, 0.9, 0.07], [0.5, 0, s * -0.5]), ...[0, 0.5].map(z => part(BOX, INK, [s * 0.8, 1, z], [0.09, 1, 0.09], [0, 0, s * 0.6]))]),
      ), [0, 0.3, 0]);
      const wings = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, depthWrite: false });
      for (const s of [-1, 1]) {
        const wing = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 6), wings);
        wing.scale.set(1.5, 0.05, 0.6);
        wing.position.set(s * 1.7, 2.9, 0);
        group.add(wing);
        parts[s < 0 ? 'left' : 'right'] = wing;
      }
    } else {
      mesh('body', merge(
        part(BOX, 0xd8322c, [0, 0.95, 0], [5, 0.7, 3]), part(BOX, 0xb02420, [0, 0.55, 0], [5.2, 0.25, 3.2]),
        part(BOX, 0xf0efe8, [0, 0.95, 1.52], [4.2, 0.14, 0.05]),
        part(ROD, 0x3a3a46, [0, 1.75, -0.2], [0.95, 0.9, 0.95]), part(ROD, 0x5a5a68, [0, 2.3, -0.2], [0.6, 0.24, 0.6]), part(BOX, 0x9a9aa8, [1.05, 1.7, 0.2], [0.5, 0.35, 0.4]),
        ...eyes(0.9, 1.5, 1.35, 0.36),
        ...[-1, 1].flatMap(s => [part(ROD, INK, [s * 2.7, 0.6, 1.1], [0.62, 0.35, 0.62], [0, 0, Math.PI / 2]), part(ROD, INK, [s * 2.7, 0.75, -1.2], [0.78, 0.35, 0.78], [0, 0, Math.PI / 2]), part(ROD, 0xf0c030, [s * 2.9, 0.6, 1.1], [0.26, 0.1, 0.26], [0, 0, Math.PI / 2]), part(ROD, 0x3a3a46, [s * 1.5, 2.7, -3], [0.1, 4.4, 0.1], [-0.75, 0, 0])]),
        part(ROD, INK, [0, 4.3, -4.5], [0.13, 3.1, 0.13], [0, 0, Math.PI / 2]),
      ));
      mesh('blade', merge(...[0, 1, 2, 3, 4, 5].map(i => part(SPIKE, 0xdfe6ee, [-2 + i * 0.8, 0.22, 1.75], [0.24, 0.7, 0.1], [Math.PI / 2, 0, 0]))));
    }
    return { id, group, skin, parts };
  };

  return {
    'bee': beeShape,
    'bee-wings': wingShape,
    'bee-crown': crownShape,
    'garden-ant': antShape,
    'garden-beetle': beetleShape,
    'garden-wasp': waspShape,
    'garden-snail': snailShape,
    'garden-boss': makeBoss,
  };
});
