// Actors: six witches known by their hats, and the creatures of the wood that come at night. They face +x. First made for Hexwright. How to use it: ../README.md.
// Needs: scene.js, kits/hexwright.js.
Assets.pack('actors/hedge-witches', {
  'witch-sorrel': { title: 'Witch Sorrel', tags: 'witch person hat hero magic' },
  'witch-bryony': { title: 'Witch Bryony', tags: 'witch person hat hero magic' },
  'witch-damson': { title: 'Witch Damson', tags: 'witch person hat hero magic' },
  'witch-nettle': { title: 'Witch Nettle', tags: 'witch person hat hero magic' },
  'witch-tansy': { title: 'Witch Tansy', tags: 'witch person hat hero magic' },
  'witch-yarrow': { title: 'Witch Yarrow', tags: 'witch person hat hero magic' },
  'wood-bogle': { title: 'Creature of the wood: bogle', tags: 'creature animal enemy monster' },
  'wood-newt': { title: 'Creature of the wood: newt', tags: 'creature animal enemy monster' },
  'wood-bat': { title: 'Creature of the wood: bat', tags: 'creature animal enemy monster' },
  'wood-tusker': { title: 'Creature of the wood: tusker', tags: 'creature animal enemy monster' },
  'wood-puff': { title: 'Creature of the wood: puff', tags: 'creature animal enemy monster' },
  'wood-stump': { title: 'Creature of the wood: stump', tags: 'creature animal enemy monster' },
  'wood-moth': { title: 'Creature of the wood: moth', tags: 'creature animal enemy monster' },
  'wood-stag': { title: 'Creature of the wood: stag', tags: 'creature animal enemy monster' },
  'wood-oak': { title: 'Creature of the wood: oak', tags: 'creature animal enemy monster' },
  'wood-toad': { title: 'Creature of the wood: toad', tags: 'creature animal enemy monster' },
}, () => {
  const { INK, BONE, EMBER, fuse } = Assets.kit('hexwright');

  const HAT = { sorrel: 0x14a39a, bryony: 0xe0402f, damson: 0x8e4fd6, nettle: 0x5cab2f, tansy: 0xf6b91f, yarrow: 0x5fb4f0 };
  const SKIN = { sorrel: 0xe9b58f, bryony: 0x8a5637, damson: 0xc98a5e, nettle: 0xf2c9a8, tansy: 0x6f4329, yarrow: 0xe5b896 };

  function witchModel(id) {
    const g = new THREE.Group(), cloth = paint(HAT[id]), skin = paint(SKIN[id]), wood = paint(0x8a5a34);
    // She sits on her broom and never touches the ground.
    put(g, ROD, wood, [0.05, 0.36, 0], [0.045, 1.35, 0.045], [0, 0, Math.PI / 2]);
    put(g, SPIKE, paint(0xe2b75c), [-0.72, 0.36, 0], [0.17, 0.42, 0.17], [0, 0, -Math.PI / 2]);
    put(g, SPIKE, cloth, [-0.05, 0.62, 0], [0.32, 0.75, 0.32]);
    put(g, BALL, skin, [0, 1.02, 0], [0.2]);
    for (const s of [-1, 1]) {
      put(g, BALL, paint(INK), [0.17, 1.03, s * 0.08], [0.03]);
      put(g, ROD, cloth, [0.17, 0.62, s * 0.17], [0.055, 0.4, 0.055], [0, 0, 1]);
      put(g, BALL, skin, [0.35, 0.44, s * 0.14], [0.07]);
    }
    put(g, BALL, paint(0x3a2430), [-0.09, 0.96, 0], [0.19, 0.22, 0.22]);
    put(g, ROD, cloth, [0, 1.17, 0], [0.42, 0.045, 0.42]);
    put(g, ROD, paint(INK), [0, 1.23, 0], [0.225, 0.08, 0.225]);
    put(g, SPIKE, cloth, [-0.02, 1.46, 0], [0.225, 0.5, 0.225], [0, 0, 0.08]);
    put(g, SPIKE, cloth, [-0.13, 1.72, 0], [0.09, 0.3, 0.09], [0, 0, 0.85]);
    return g;
  }

  const eyes = (g, x, y, gap, size = 0.07, color = 0xfff1b8) => { for (const s of [-1, 1]) put(g, BALL, paint(color, { glow: 1 }), [x, y, s * gap], [size]); };
  const limb = (g, color, [x, y, z], [X, Y, Z], thick) => {
    const m = put(g, ROD, paint(color), [(x + X) / 2, (y + Y) / 2, (z + Z) / 2], [thick, Math.hypot(X - x, Y - y, Z - z), thick]);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(X - x, Y - y, Z - z).normalize());
    return m;
  };
  const CREATURES = {
    bogle(g) {
      put(g, BALL, paint(INK), [0, 0.45, 0], [0.36, 0.42, 0.36]);
      for (const s of [-1, 1]) {
        limb(g, INK, [0, 0.55, s * 0.3], [0.32, 0.16, s * 0.5], 0.07);
        for (const k of [-0.08, 0, 0.08]) put(g, SPIKE, paint(BONE), [0.44, 0.12, s * 0.5 + k], [0.03, 0.2, 0.03], [0, 0, -1.6]);
        put(g, SPIKE, paint(BONE), [0, 0.92, s * 0.2], [0.07, 0.32, 0.07], [s * 0.4, 0, 0]);
      }
      eyes(g, 0.31, 0.58, 0.13);
    },
    newt(g) {
      put(g, BALL, paint(INK), [0, 0.24, 0], [0.42, 0.2, 0.26]);
      put(g, BALL, paint(INK), [0.42, 0.34, 0], [0.24, 0.2, 0.24]);
      put(g, BALL, paint(0xb8e04a, { glow: 0.5 }), [0.5, 0.25, 0], [0.17, 0.12, 0.2]);
      put(g, SPIKE, paint(INK), [-0.62, 0.2, 0], [0.14, 0.7, 0.14], [0, 0, Math.PI / 2]);
      for (let i = 0; i < 4; i++) put(g, SPIKE, paint(0xb8e04a, { glow: 0.5 }), [0.2 - i * 0.18, 0.46, 0], [0.06, 0.18, 0.04]);
      for (const s of [-1, 1]) for (const x of [-0.22, 0.24]) limb(g, INK, [x, 0.2, s * 0.15], [x + 0.08, 0.03, s * 0.42], 0.055);
      eyes(g, 0.5, 0.52, 0.16, 0.08);
    },
    bat(g) {
      const body = new THREE.Group();
      body.position.y = 0.55;
      g.add(body);
      put(body, BALL, paint(INK), [0, 0.1, 0], [0.24, 0.26, 0.24]);
      g.wings = [-1, 1].map(s => {
        const w = new THREE.Group();
        w.position.set(0, 0.15, s * 0.16);
        put(w, SPIKE, paint(0x6a3f86), [-0.03, 0, s * 0.36], [0.3, 0.75, 0.05], [s * Math.PI / 2, 0, 0]);
        body.add(w);
        return w;
      });
      for (const s of [-1, 1]) put(body, SPIKE, paint(INK), [0, 0.42, s * 0.12], [0.09, 0.26, 0.07]);
      eyes(body, 0.2, 0.14, 0.1, 0.065, 0xff7a5c);
    },
    tusker(g) {
      put(g, BALL, paint(INK), [-0.08, 0.45, 0], [0.52, 0.38, 0.36]);
      put(g, BALL, paint(INK), [0.4, 0.4, 0], [0.26, 0.26, 0.24]);
      put(g, ROD, paint(0xd8745a), [0.65, 0.35, 0], [0.12, 0.08, 0.12], [0, 0, Math.PI / 2]);
      for (let i = 0; i < 5; i++) put(g, SPIKE, paint(0xd8745a), [0.25 - i * 0.16, 0.84 - i * i * 0.012, 0], [0.07, 0.26, 0.05]);
      for (const s of [-1, 1]) {
        put(g, SPIKE, paint(BONE), [0.62, 0.42, s * 0.2], [0.065, 0.42, 0.065], [0, 0, -0.5]);
        for (const x of [-0.35, 0.2]) put(g, ROD, paint(INK), [x, 0.12, s * 0.2], [0.08, 0.26, 0.08]);
      }
      eyes(g, 0.56, 0.54, 0.13, 0.055);
    },
    puff(g) {
      put(g, ROD, paint(BONE), [0, 0.22, 0], [0.2, 0.44, 0.2]);
      put(g, BALL, paint(0x6b2d5e), [0, 0.56, 0], [0.5, 0.36, 0.5]);
      for (let i = 0; i < 6; i++) { const a = i * 1.05; put(g, BALL, paint(0xf7a8d8, { glow: 0.4 }), [Math.cos(a) * 0.36, 0.74, Math.sin(a) * 0.36], [0.09]); }
      put(g, BALL, paint(0xf7a8d8, { glow: 0.4 }), [0, 0.9, 0], [0.12]);
      eyes(g, 0.19, 0.24, 0.08, 0.05, INK);
    },
    stump(g) {
      put(g, ROD, paint(INK), [0, 0.45, 0], [0.4, 0.9, 0.4]);
      put(g, ROD, paint(0xc79a62), [0, 0.91, 0], [0.34, 0.04, 0.34]);
      put(g, ROD, paint(0x8a5a34), [0, 0.93, 0], [0.18, 0.03, 0.18]);
      for (let i = 0; i < 6; i++) { const a = i * 1.05 + 0.5; limb(g, INK, [Math.cos(a) * 0.3, 0.2, Math.sin(a) * 0.3], [Math.cos(a) * 0.62, 0, Math.sin(a) * 0.62], 0.08); }
      for (const s of [-1, 1]) {
        limb(g, INK, [0, 0.6, s * 0.35], [0.4, 0.8, s * 0.62], 0.08);
        put(g, BALL, paint(0x7fae3c), [0.44, 0.86, s * 0.64], [0.15]);
      }
      eyes(g, 0.37, 0.6, 0.15, 0.075);
    },
    moth(g) {
      const body = new THREE.Group();
      body.position.y = 0.6;
      g.add(body);
      put(body, BALL, paint(INK), [0, 0, 0], [0.3, 0.12, 0.12]);
      g.wings = [-1, 1].map(s => {
        const w = new THREE.Group();
        put(w, BALL, paint(0xffe08a, { glow: 0.7 }), [0.08, 0, s * 0.36], [0.24, 0.03, 0.34]);
        put(w, BALL, paint(0xffb85c, { glow: 0.7 }), [-0.2, 0, s * 0.26], [0.18, 0.03, 0.22]);
        body.add(w);
        return w;
      });
      put(body, BALL, paint(0xfff6d0, { glow: 1 }), [-0.3, 0, 0], [0.12]);
      eyes(body, 0.27, 0.05, 0.07, 0.04);
    },
    stag(g) {
      put(g, BALL, paint(INK), [-0.05, 0.85, 0], [0.55, 0.3, 0.28]);
      limb(g, INK, [0.35, 0.9, 0], [0.55, 1.35, 0], 0.14);
      put(g, BALL, paint(INK), [0.68, 1.42, 0], [0.25, 0.15, 0.14]);
      for (const s of [-1, 1]) {
        for (const x of [-0.4, 0.3]) limb(g, INK, [x, 0.75, s * 0.16], [x + 0.05, 0, s * 0.18], 0.06);
        limb(g, BONE, [0.55, 1.5, s * 0.08], [0.4, 1.95, s * 0.42], 0.045);
        limb(g, BONE, [0.4, 1.95, s * 0.42], [0.6, 2.3, s * 0.55], 0.04);
        limb(g, BONE, [0.45, 1.85, s * 0.35], [0.8, 2.0, s * 0.45], 0.035);
        limb(g, BONE, [0.4, 1.95, s * 0.42], [0.15, 2.25, s * 0.62], 0.035);
      }
      eyes(g, 0.8, 1.48, 0.1, 0.05, 0x8ff0ff);
    },
    oak(g) {
      put(g, ROD, paint(INK), [0, 0.75, 0], [0.45, 1.5, 0.45]);
      for (let i = 0; i < 7; i++) { const a = i * 0.9; limb(g, INK, [Math.cos(a) * 0.3, 0.25, Math.sin(a) * 0.3], [Math.cos(a) * 0.8, 0, Math.sin(a) * 0.8], 0.1); }
      for (let i = 0; i < 6; i++) { const a = i * 1.05; put(g, BALL, paint(i % 2 ? 0xa8452c : 0xc9622c, { flat: true }), [Math.cos(a) * 0.55, 1.7 + (i % 2) * 0.16, Math.sin(a) * 0.55], [0.42]); }
      put(g, BALL, paint(0xd9772f, { flat: true }), [0, 2.05, 0], [0.5]);
      put(g, BALL, paint(EMBER, { glow: 1 }), [0.4, 0.62, 0], [0.12, 0.2, 0.17]);
      eyes(g, 0.42, 1.05, 0.17, 0.09, EMBER);
    },
    toad(g) {
      put(g, BALL, paint(0x6fae3a), [0, 0.2, 0], [0.32, 0.22, 0.3]);
      for (const s of [-1, 1]) {
        put(g, BALL, paint(0x6fae3a), [0.16, 0.4, s * 0.15], [0.1]);
        put(g, BALL, paint(INK), [0.24, 0.42, s * 0.16], [0.045]);
        put(g, BALL, paint(0x558c2a), [-0.12, 0.12, s * 0.28], [0.17, 0.12, 0.1]);
      }
    },
  };
  const hatWitch = id => fuse(id, witchModel(id));
  function creatureModel(type) {
    const g = new THREE.Group();
    CREATURES[type](g);
    for (const inner of g.children.filter(c => !c.isMesh)) if (!inner.children.some(c => !c.isMesh)) fuse(`${type} inner`, inner);
    return fuse(type, g);
  }

  return {
    ...Assets.each('witch-', HAT, hatWitch),
    ...Assets.each('wood-', CREATURES, creatureModel),
  };
});
