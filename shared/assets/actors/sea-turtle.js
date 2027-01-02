// Actors: the turtle that carries a city. `head`, `front` and `back` flippers move by themselves. First made for High and Dry. How to use it: ../README.md.
// Needs: scene.js, kits/high-and-dry.js.
Assets.pack('actors/sea-turtle', {
  'city-turtle': { title: 'Giant turtle, in parts', tags: 'animal sea creature' },
}, () => {
  const { TAU, bit, BLOB, join, DRUM, DARK, LEAF2, LEAF } = Assets.kit('high-and-dry');

  // What it all stands on. The head looks along x. `flippers` and `head` move by themselves.
  const SKIN = 0x4f8f86, SKIN2 = 0x6db39f, SHELL = 0x6e6f58, BELLY = 0xd9cf9f;
  function makeTurtle(RIM = 48.55, FLOOR = -28.9) {
    const plates = [];
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * TAU;
      plates.push(bit(new THREE.CylinderGeometry(0.75, 1, 1, 6), i % 2 ? 0x7d8060 : SHELL, [Math.cos(a) * (RIM + 1), FLOOR - 1.6, Math.sin(a) * (RIM + 1)], [7.4, 4.2, 7.4], [0, -a, 0.42 * 0]));
    }
    const spots = Array.from({ length: 14 }, (_, i) => bit(BLOB, SKIN2, [16 + Math.cos(i * 2.4) * (3 + (i % 4) * 2), 7.6 - (i % 4) * 0.6, Math.sin(i * 2.4) * (3 + (i % 4) * 1.6)], [1.6, 0.7, 1.4]));
    const flipper = (long, wide) => join([bit(BLOB, SKIN, [long * 0.5, 0, 0], [long * 0.62, 1.7, wide]), bit(BLOB, SKIN2, [long * 0.62, 0.8, 0], [long * 0.42, 1.3, wide * 0.6]), ...[0, 1, 2, 3, 4].map(i => bit(BLOB, SKIN2, [long * (0.25 + i * 0.16), 1.5, (i % 2 ? 1 : -1) * wide * 0.3], [1.3, 0.5, 1.1]))]);
    return {
      shell: join([bit(DRUM, SHELL, [0, FLOOR - 2.4, 0], [RIM + 1, 3, RIM + 1]), ...plates]),
      head: join([bit(BLOB, SKIN, [-3, -3, 0], [15, 6.5, 7.5]), bit(new THREE.IcosahedronGeometry(1, 2), SKIN, [16, 1.2, 0], [12, 7.4, 9]), bit(new THREE.IcosahedronGeometry(1, 2), SKIN2, [23.5, -0.6, 0], [7, 4.8, 6.2]), bit(BLOB, BELLY, [18, -3.6, 0], [10, 3.4, 6.8]), ...spots, ...[1, -1].flatMap(s => [bit(BALL, DARK, [29, 1.6, s * 1.7], [0.5]), bit(BLOB, SKIN2, [20, 4.6, s * 6.3], [3.4, 2.5, 2]), bit(BLOB, LEAF2, [9, 7.4, s * 2.5], [2.6, 1, 2]), bit(BLOB, LEAF, [6, 7, -s * 4], [2, 1.2, 1.6])])]),
      eye: join([bit(BALL, 0x2a1d2e, [0, 0, 0], [1.75, 1.75, 1.05]), bit(BALL, 0xffb84a, [0.1, 0, 0.22], [1.45, 1.45, 0.95], undefined, -0.9), bit(BALL, 0x1a1020, [0.2, 0, 0.6], [0.6, 1, 0.65]), bit(BALL, 0xffffff, [0.55, 0.55, 1.12], [0.26], undefined, -2)]),
      front: flipper(40, 9),
      back: flipper(20, 8),
    };
  }

  return {
    'city-turtle': makeTurtle,
    show: {
      'city-turtle': ({ shell, head, eye, front, back }) => { const all = new THREE.Group(), add = (g, parent = all) => { const m = Assets.toObject(g); parent.add(m); return m; }; add(shell); const top = add(new THREE.Group()); top.position.set(50.5, -26.9, 0); add(head, top); for (const s of [1, -1]) pose(add(eye, top), [23, 3.4, s * 6.1], [1], [0, s > 0 ? 0.35 : Math.PI - 0.35, 0]); for (const [a, shape] of [[-0.75, front], [0.75, front], [-2.35, back], [2.35, back]]) pose(add(shape), [Math.cos(a) * 47.5, -29.9, Math.sin(a) * 47.5], [1], [0, -a, -0.1]); return all; },
    },
  };
});
