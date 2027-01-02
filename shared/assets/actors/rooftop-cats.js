// Actors: cats on cushions that wake in the light. First made for Lamplighter. How to use it: ../README.md.
// Needs: scene.js.
Assets.pack('actors/rooftop-cats', {
  'cushion-cat': { title: 'Cat on a cushion', tags: 'cat animal sleeping', looks: { Ginger: [0], Grey: [1], Black: [2] } },
}, () => {
  const ARC = new THREE.TorusGeometry(1, 0.22, 8, 18, Math.PI * 1.2);

  const FURS = [[0xe08a3c, 0xf6dcb4], [0x6f7391, 0xe6e6f0], [0x33304a, 0xf1ece2]];
  function buildCat(which) {
    const g = new THREE.Group();
    const [fur, pale] = FURS[which % FURS.length].map(c => paint(c));
    put(g, ROD, paint(0xb53f58), [0, 0.03, 0], [0.38, 0.06, 0.38]);
    put(g, ROD, paint(0xe9b7a4), [0, 0.065, 0], [0.3, 0.02, 0.3]);
    const head = (parent, at, eyes) => {
      const h = new THREE.Group();
      h.position.set(...at);
      parent.add(h);
      put(h, BALL, fur, [0, 0, 0], [0.13, 0.115, 0.12]);
      put(h, BALL, pale, [0, -0.035, 0.085], [0.06, 0.04, 0.045]);
      for (const x of [-1, 1]) {
        put(h, SPIKE, fur, [x * 0.075, 0.115, 0], [0.045, 0.1, 0.035], [0, 0, -x * 0.2]);
        if (eyes) put(h, BALL, paint(0xc9ff8a, { glow: 1 }), [x * 0.055, 0.025, 0.1], [0.032, 0.038, 0.02]);
      }
    };
    const asleep = new THREE.Group(), awake = new THREE.Group();
    g.add(asleep, awake);
    const body = put(asleep, BALL, fur, [0.02, 0.17, -0.03], [0.26, 0.14, 0.21]);
    head(asleep, [-0.15, 0.17, 0.13], false);
    put(asleep, ARC, fur, [0.03, 0.12, 0], [0.24, 0.24, 0.24], [Math.PI / 2, 0, -0.9]);
    put(awake, BALL, fur, [0, 0.26, 0], [0.15, 0.22, 0.15]);
    put(awake, BALL, pale, [0, 0.27, 0.07], [0.09, 0.14, 0.09]);
    head(awake, [0, 0.52, 0.05], true);
    put(awake, ARC, fur, [0.16, 0.24, -0.05], [0.13, 0.17, 0.13], [0, 0, -0.8]);
    awake.visible = false;
    g.userData.wake = on => { asleep.visible = !on; awake.visible = on; };
    g.userData.move = (t, since) => {
      body.scale.y = 0.14 + Math.sin(t * 1.5 + which) * 0.009;
      awake.position.y = since < 0.4 ? Math.sin((since / 0.4) * Math.PI) * 0.35 : 0;
    };
    return g;
  }

  return {
    'cushion-cat': buildCat,
  };
});
