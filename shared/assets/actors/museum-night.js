// Actors: a cat burglar and the guards. They face +x. First made for Nightshift. How to use it: ../README.md.
// Needs: scene.js, kits/nightshift.js.
Assets.pack('actors/museum-night', {
  'burglar-cat': { title: 'Cat burglar', tags: 'cat animal hero thief', looks: { Soot: [{ coat: 0x3d3a4d, belly: 0xe9e4dc, collar: 0xff6b57 }], Marmalade: [{ coat: 0xd9803b, belly: 0xf6e2c2, collar: 0x3fa08c }], Fog: [{ coat: 0x9aa4b1, belly: 0xf2f4f5, collar: 0x7d5ba6 }], Magpie: [{ coat: 0x23222b, belly: 0xffffff, collar: 0x46b7d9 }] } },
  'museum-guard': { title: 'Museum guard', tags: 'person guard security enemy', looks: { Blue: [0, false], Plum: [1, false], Green: [2, false], Asleep: [3, true] } },
}, () => {
  const { GOLD, OAK } = Assets.kit('nightshift');

  function catModel({ coat, belly, collar }) {
    const g = new THREE.Group(), fur = paint(coat), pale = paint(belly), dark = paint(0x1b1a22);
    const body = new THREE.Group();
    g.add(body);
    put(body, BALL, fur, [-0.05, 0.24, 0], [0.29, 0.17, 0.165]);
    put(body, BALL, pale, [0.15, 0.2, 0], [0.13, 0.13, 0.12]);
    g.head = new THREE.Group();
    g.head.position.set(0.27, 0.36, 0);
    body.add(g.head);
    put(g.head, BALL, fur, [0, 0, 0], [0.155, 0.14, 0.165]);
    put(g.head, BALL, pale, [0.11, -0.045, 0], [0.07, 0.05, 0.08]);
    put(g.head, BALL, paint(0xe58a8a), [0.18, -0.02, 0], [0.02]);
    for (const s of [-1, 1]) {
      put(g.head, SPIKE, fur, [-0.02, 0.15, s * 0.1], [0.062, 0.14, 0.05], [s * 0.25, 0, 0]);
      put(g.head, BALL, paint(0xffe27a, { glow: 0.7 }), [0.125, 0.035, s * 0.07], [0.034]);
      put(g.head, BALL, dark, [0.15, 0.036, s * 0.072], [0.014, 0.026, 0.012]);
    }
    put(body, ROD, paint(collar), [0.17, 0.285, 0], [0.115, 0.045, 0.115], [0, 0, -0.7]);
    g.legs = [[0.12, 0.09], [0.12, -0.09], [-0.2, 0.09], [-0.2, -0.09]].map(([x, z], i) => put(g, ROD, i < 2 ? pale : fur, [x, 0.08, z], [0.045, 0.17, 0.045]));
    // The tail is a chain, so it can wave.
    g.tail = [];
    let end = body;
    for (let i = 0; i < 5; i++) {
      const joint = new THREE.Group();
      joint.position.set(i ? 0 : -0.31, i ? 0.1 : 0.27, 0);
      end.add(joint);
      put(joint, BALL, i === 4 ? pale : fur, [0, 0.05, 0], [0.042, 0.075, 0.042]);
      g.tail.push(joint);
      end = joint;
    }
    g.body = body;
    g.pack = new THREE.Group(); // where the loot rides
    g.pack.position.set(-0.08, 0.47, 0);
    g.pack.scale.setScalar(0.55);
    body.add(g.pack);
    return g;
  }

  const JACKETS = [0x35558f, 0x7a3e63, 0x2f7466, 0x8a5a2b];
  const HAIR = [0x5b3a24, 0xb7b2a8, 0x2a211d, 0xc07a35], SKIN = [0xe6b390, 0x8f5b3e, 0xf0cba6, 0xc08a62];
  function guardModel(n, sleeps) {
    const g = new THREE.Group(), jacket = paint(JACKETS[n % 4]), skin = paint(SKIN[n % 4]), dark = paint(0x20233a);
    const body = new THREE.Group();
    g.add(body);
    g.feet = [-1, 1].map(s => put(g, BALL, dark, [0.06, 0.07, s * 0.12], [0.15, 0.08, 0.09]));
    put(body, BALL, jacket, [0, 0.44, 0], [0.27, 0.36, 0.3]);
    put(body, ROD, dark, [0, 0.36, 0], [0.285, 0.06, 0.31]);
    put(body, BOX, paint(GOLD), [0.275, 0.36, 0], [0.05, 0.07, 0.08]);
    put(body, BALL, skin, [0.02, 0.9, 0], [0.2, 0.2, 0.2]);
    put(body, BALL, paint(HAIR[n % 4]), [-0.05, 0.92, 0], [0.19, 0.18, 0.205]);
    put(body, BALL, skin, [0.22, 0.88, 0], [0.05]);
    if (n % 2) put(body, BALL, paint(HAIR[n % 4]), [0.19, 0.82, 0], [0.05, 0.03, 0.11]);
    for (const s of [-1, 1]) put(body, BALL, dark, [0.185, 0.94, s * 0.075], [0.022]);
    put(body, ROD, jacket, [-0.01, 1.06, 0], [0.225, 0.1, 0.225]);
    put(body, ROD, dark, [0.1, 1.02, 0], [0.22, 0.025, 0.2]);
    put(body, BALL, paint(GOLD), [0.215, 1.07, 0], [0.035]);
    g.arm = new THREE.Group();
    g.arm.position.set(0.05, 0.58, 0.27);
    body.add(g.arm);
    put(g.arm, ROD, jacket, [0.13, -0.04, 0], [0.065, 0.3, 0.065], [0, 0, Math.PI / 2 - 0.2]);
    put(g.arm, BALL, skin, [0.29, -0.07, 0], [0.07]);
    put(g.arm, ROD, dark, [0.38, -0.07, 0], [0.045, 0.2, 0.045], [0, 0, Math.PI / 2]);
    put(g.arm, ROD, paint(0xfff3b8, { glow: 1 }), [0.49, -0.07, 0], [0.07, 0.03, 0.07], [0, 0, Math.PI / 2]);
    put(body, ROD, jacket, [0.02, 0.45, -0.3], [0.065, 0.32, 0.065], [0.25, 0, 0]);
    if (sleeps) {
      g.chair = new THREE.Group();
      put(g.chair, BOX, paint(OAK), [-0.05, 0.2, 0], [0.5, 0.07, 0.55]);
      put(g.chair, BOX, paint(OAK), [-0.3, 0.45, 0], [0.07, 0.55, 0.55]);
    }
    g.body = body;
    return g;
  }

  return {
    'burglar-cat': catModel,
    'museum-guard': guardModel,
  };
});
