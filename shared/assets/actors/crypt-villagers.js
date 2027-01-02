// Actors: villagers, in parts for `makeRig`, as the heroes are. First made for Dead Ringer. How to use it: ../README.md.
// Needs: scene.js, kits/dead-ringer.js.
Assets.pack('actors/crypt-villagers', {
  'villager-hobb': { title: 'Villager: Hobb', tags: 'person villager shopkeeper' },
  'villager-nell': { title: 'Villager: Nell', tags: 'person villager shopkeeper' },
  'villager-maud': { title: 'Villager: Maud', tags: 'person villager shopkeeper' },
  'villager-wat': { title: 'Villager: Wat', tags: 'person villager shopkeeper' },
  'villager-ida': { title: 'Villager: Ida', tags: 'person villager shopkeeper' },
  'villager-agnes': { title: 'Villager: Agnes', tags: 'person villager shopkeeper' },
  'villager-cuthbert': { title: 'Villager: Cuthbert', tags: 'person villager shopkeeper' },
}, () => {
  const { big, human, WOOD2, WOOD, IRON2, DOME, HOOP, GEM, makeRig } = Assets.kit('dead-ringer');

  const PERSONS = {
    hobb: () => big(human({ skin: 0xb87850, cloth: 0x6b5a4a, trim: WOOD2, w: 1.45 }), m => { m.body.push(part(BOX, 0x3a2a1c, [0, 0.52, 0.17], [0.34, 0.5, 0.03])); m.head.push(part(BOX, 0x8a8580, [0, 0.02, 0.09], [0.2, 0.16, 0.12])); m.armR.push(part(ROD, WOOD, [0, -0.36, 0.1], [0.025, 0.5, 0.025], [Math.PI / 2, 0, 0]), part(BOX, IRON2, [0, -0.36, 0.33], [0.1, 0.2, 0.1])); }),
    nell: () => big(human({ skin: 0x9a6a48, cloth: 0xc27a2c, trim: 0x2f5d62, skirt: 0x2f5d62 }), m => { m.body.push(part(BOX, WOOD, [0, 0.72, -0.27], [0.44, 0.5, 0.26]), part(ROD, 0xb8433a, [0, 1.02, -0.27], [0.1, 0.46, 0.1], [0, 0, Math.PI / 2])); m.head.push(part(BALL, 0xb8433a, [0, 0.18, -0.02], [0.17, 0.13, 0.17])); }),
    maud: () => big(human({ skin: 0xe2b592, cloth: 0x3a3f55, trim: 0xe9dfc8, skirt: 0x343950 }), m => { m.head.push(part(BALL, 0x3a3f55, [0, 0.16, -0.04], [0.18, 0.18, 0.17])); m.head[0] = part(BALL, 0xe2b592, [0, 0.12, 0.05], [0.13]); m.body.push(part(BOX, 0xe9dfc8, [0, 0.79, 0.05], [0.26, 0.08, 0.22])); m.armL.push(part(ROD, IRON2, [0, -0.44, 0.04], [0.015, 0.14, 0.015])); m.lit.armL = [part(BALL, 0xffd76a, [0, -0.55, 0.04], [0.075])]; }),
  };
  // Those who are found below, and move in once they are saved.
  Object.assign(PERSONS, {
    wat: () => big(human({ skin: 0xd99a78, cloth: 0x8a5f34, trim: 0xe9dfc8, w: 1.5 }), m => { m.body.push(part(BOX, 0xe9dfc8, [0, 0.56, 0.18], [0.36, 0.42, 0.03])); m.head.push(part(BALL, 0xb8622c, [0, 0.03, 0.08], [0.13, 0.11, 0.1]), part(DOME, 0x5b7a3a, [0, 0.19, 0], [0.16, 0.1, 0.16])); m.armR.push(part(ROD, 0x8a6a45, [0, -0.38, 0.12], [0.08, 0.16, 0.08]), part(ROD, 0xf4ecd4, [0, -0.28, 0.12], [0.075, 0.05, 0.075])); }),
    ida: () => big(human({ skin: 0xf0c8a0, cloth: 0xb1457a, trim: 0xffd24a, skirt: 0x7a3a5c, w: 0.85 }), m => { m.head.push(part(BALL, 0x5a3320, [0, 0.18, -0.04], [0.16, 0.13, 0.15]), part(BALL, 0x5a3320, [0.16, 0.08, -0.05], [0.06, 0.14, 0.06]), part(BALL, 0x5a3320, [-0.16, 0.08, -0.05], [0.06, 0.14, 0.06])); m.armL.push(part(BALL, 0xd98a3a, [0, -0.32, 0.14], [0.11, 0.1, 0.16]), part(BALL, 0xd98a3a, [0, -0.24, 0.27], [0.08]), part(SPIKE, 0xd98a3a, [0.04, -0.15, 0.27], [0.025, 0.06, 0.02]), part(SPIKE, 0xd98a3a, [-0.04, -0.15, 0.27], [0.025, 0.06, 0.02])); m.size = 0.92; }),
    agnes: () => big(human({ skin: 0xd8c8c8, cloth: 0x3a5a7a, trim: 0xd8eef8, skirt: 0x2f4a66 }), m => { m.head.push(part(BALL, 0xe6e6ee, [0, 0.19, -0.03], [0.16, 0.12, 0.15]), part(BALL, 0xe6e6ee, [0, 0.33, -0.05], [0.08]), part(HOOP, 0xc9a34a, [0.055, 0.14, 0.14], [0.05, 0.05, 0.1])); m.body.push(part(ROD, 0xf4f8fa, [0, 0.82, 0], [0.24, 0.1, 0.2]), part(GEM, 0xff7a4d, [0, 0.72, 0.15], [0.05])); m.armR.push(part(BOX, 0x8a5f34, [0, -0.44, 0.05], [0.12, 0.18, 0.26])); }),
    cuthbert: () => big(human({ skin: 0xc49a70, cloth: 0x4a6a4a, trim: 0x2f4630, w: 0.9, thin: true }), m => { m.head.push(part(BALL, 0xd8d2c4, [0, 0.02, 0.07], [0.1, 0.12, 0.08]), part(BALL, 0xd8d2c4, [0.13, 0.12, -0.02], [0.05, 0.08, 0.08]), part(BALL, 0xd8d2c4, [-0.13, 0.12, -0.02], [0.05, 0.08, 0.08]), part(HOOP, 0x2a2733, [0.06, 0.14, 0.14], [0.055, 0.055, 0.1]), part(HOOP, 0x2a2733, [-0.06, 0.14, 0.14], [0.055, 0.055, 0.1])); m.armL.push(part(BOX, 0x7a2f2f, [0.02, -0.26, 0.06], [0.08, 0.26, 0.2])); m.lit.armR = [part(GEM, 0xff6a8a, [0, -0.42, 0.04], [0.06])]; m.size = 1.08; }),
  });

  return {
    ...Assets.each('villager-', PERSONS),
    show: {
      'villager-hobb': parts => makeRig('villager-hobb', () => parts),
      'villager-nell': parts => makeRig('villager-nell', () => parts),
      'villager-maud': parts => makeRig('villager-maud', () => parts),
      'villager-wat': parts => makeRig('villager-wat', () => parts),
      'villager-ida': parts => makeRig('villager-ida', () => parts),
      'villager-agnes': parts => makeRig('villager-agnes', () => parts),
      'villager-cuthbert': parts => makeRig('villager-cuthbert', () => parts),
    },
  };
});
