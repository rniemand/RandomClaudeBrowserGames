// Actors: three heroes in parts: body, head, arms and legs. `Assets.kit('dead-ringer').makeRig(key, maker)` turns any of them into a figure with joints. First made for Dead Ringer. How to use it: ../README.md.
// Needs: scene.js, kits/dead-ringer.js.
Assets.pack('actors/crypt-heroes', {
  'hero-reeve': { title: 'Hero: reeve', tags: 'person hero fighter knight axe', looks: { Plain: [0x8c2f2f], Green: [0x4d6b3a], Violet: [0x54346e] } },
  'hero-poacher': { title: 'Hero: poacher', tags: 'person hero fighter archer bow hood', looks: { Plain: [0x8c2f2f], Green: [0x4d6b3a], Violet: [0x54346e] } },
  'hero-witch': { title: 'Hero: witch', tags: 'person hero fighter mage wand hat', looks: { Plain: [0x8c2f2f], Green: [0x4d6b3a], Violet: [0x54346e] } },
  'hero-double': { title: 'The dark double of a hero', tags: 'person boss enemy shadow', looks: { Reeve: ['reeve'], Poacher: ['poacher'], Witch: ['witch'] } },
}, () => {
  const { human, GOLD, IRON2, DOME, IRON, WOOD, big, eyes, makeRig } = Assets.kit('dead-ringer');

  const HEROES = {
    reeve: (cloth = 0x8c2f2f) => {
      const m = human({ skin: 0xd9a27c, cloth, trim: GOLD, w: 1.2, legs: IRON2 });
      m.head.push(part(DOME, IRON, [0, 0.15, 0], [0.17, 0.17, 0.17]), part(ROD, IRON2, [0, 0.155, 0], [0.235, 0.025, 0.235]), part(BOX, 0x6b3f22, [0, 0.03, 0.1], [0.17, 0.11, 0.1]));
      m.body.push(part(BOX, 0xe9dfc8, [0, 0.6, 0.145], [0.15, 0.26, 0.02]), part(BOX, cloth, [0, 0.62, 0.158], [0.05, 0.17, 0.01]), part(BOX, cloth, [0, 0.64, 0.16], [0.11, 0.05, 0.01]));
      for (const s of ['armL', 'armR']) m[s].push(part(BALL, IRON, [0, 0, 0], [0.12, 0.1, 0.12]), part(BOX, IRON2, [0, -0.24, 0], [0.13, 0.1, 0.13]));
      return m;
    },
    poacher: (cloth = 0x4d6b3a) => {
      const m = human({ skin: 0xc98f68, cloth, trim: 0x3a2a1c, w: 0.95, legs: 0x5a452f });
      m.head.push(part(BALL, 0x35492a, [0, 0.16, -0.03], [0.17, 0.17, 0.17]), part(SPIKE, 0x35492a, [0, 0.22, -0.18], [0.1, 0.24, 0.1], [-1.9, 0, 0]));
      m.head[0] = part(BALL, 0xc98f68, [0, 0.12, 0.04], [0.13, 0.13, 0.13]);
      m.body.push(part(ROD, WOOD, [0.08, 0.66, -0.17], [0.07, 0.36, 0.07], [0, 0, -0.35]), ...[0, 1, 2].map(i => part(BOX, 0xf1ead8, [0.13 + i * 0.035, 0.87 - i * 0.015, -0.17], [0.02, 0.11, 0.05], [0, 0, -0.35])), part(BOX, 0x35492a, [0, 0.8, -0.02], [0.4, 0.1, 0.28]));
      return m;
    },
    witch: (cloth = 0x54346e) => {
      const m = human({ skin: 0xe2b592, cloth, trim: 0xc7a64a, w: 0.92, skirt: cloth });
      m.head.push(part(ROD, 0x2b2036, [0, 0.21, 0], [0.29, 0.025, 0.29]), part(SPIKE, 0x2b2036, [0, 0.42, -0.02], [0.16, 0.42, 0.16], [-0.12, 0, 0]), part(ROD, 0xc7a64a, [0, 0.24, 0], [0.155, 0.05, 0.155]), part(BOX, 0xb4552d, [0, 0.03, -0.1], [0.24, 0.26, 0.12]));
      return m;
    },
  };

  // The last one looks like whoever is playing.
  const lookalike = cls => big(HEROES[cls](0x2a2733), m => { m.head[0] = part(BALL, 0x15121a, [0, 0.12, 0.03], [0.14]); m.lit.head = eyes(0xfff1b0, 0.17, 0.14, 0.055, 0.03); m.armL.push(part(new THREE.CylinderGeometry(0.06, 0.13, 0.2, 10), GOLD, [0, -0.48, 0])); m.size = 1.45; });

  return {
    ...Assets.each('hero-', HEROES),
    'hero-double': lookalike,
    show: {
      'hero-reeve': parts => makeRig('hero-reeve', () => parts),
      'hero-poacher': parts => makeRig('hero-poacher', () => parts),
      'hero-witch': parts => makeRig('hero-witch', () => parts),
      'hero-double': parts => makeRig('hero-double', () => parts),
    },
  };
});
