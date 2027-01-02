// Things: what stands about in a barn and beside a haystack, in metres. First made for The Last Straw. How to use it: ../README.md.
// Needs: basics.js, scene.js, textures.js, kits/last-straw.js.
Assets.pack('things/barn-things', {
  'barn-ladder': { title: 'Ladder that leans', tags: 'wood farm' },
  'barn-wheel': { title: 'Cart wheel', tags: 'wood farm' },
  'barn-horseshoe': { title: 'Horseshoe', tags: 'metal farm horse' },
  'barn-barrel': { title: 'Barrel with two hoops', tags: 'wood farm' },
  'tall-speaker': { title: 'Tall loudspeaker', tags: 'music party' },
  'golden-cat-idol': { title: 'Golden cat on a block', tags: 'statue egypt treasure animal' },
  'red-toadstool': { title: 'Toadstool', tags: 'mushroom forest plant', looks: { Small: [0.3], Tall: [0.5] } },
}, () => {
  const { plain, metal, timber, group, RING, ROUND, TUBE, SOFT, PI, rod } = Assets.kit('last-straw');

  // It leans back by 1.3 over 5.4.
  function ladder() {
    const g = group();
    for (const x of [-0.4, 0.4]) rod(g, timber(0xb8935e), [x, 0, 0], [x, 5.4, -1.3], 0.05);
    for (let i = 1; i < 9; i++) rod(g, timber(0xb8935e), [-0.4, i * 0.58, -i * 0.14], [0.4, i * 0.58, -i * 0.14], 0.035);
    return g;
  }
  function wheel() {
    const g = group();
    put(g, RING, timber(0x8a5c34), [0, 0, 0], [1.05, 1.05, 0.8]);
    for (let i = 0; i < 4; i++) put(g, BOX, timber(0x8a5c34), [0, 0, 0], [0.09, 2, 0.09], [0, 0, i * PI / 4]);
    return g;
  }
  // In a group, as a game that hangs it up sets the rotation of what it gets.
  function horseshoe() {
    const g = group();
    put(g, new THREE.TorusGeometry(0.28, 0.06, 8, 20, PI * 1.4), metal(0x6b6f75), [0, 0, 0], [1], [0, 0, PI * 1.3]);
    return g;
  }
  function barrel() {
    const k = group();
    put(k, TUBE, timber(0x8a5c34), [0, 0.45, 0], [0.4, 0.9, 0.4]); for (const y of [0.15, 0.75]) put(k, RING, metal(0x6b6f75), [0, y, 0], [0.4, 0.4, 0.25], [PI / 2, 0, 0]);
    return k;
  }
  function speaker() {
    const g = group();
    put(g, SOFT, plain(0x2b2d33), [0, 0.9, 0], [0.75, 1.8, 0.6]);
    for (const y of [0.5, 1.25]) {
      put(g, TUBE, plain(0x54565c), [0, y, 0.31], [0.27, 0.05, 0.27], [PI / 2, 0, 0]);
      put(g, ROUND, plain(0x1c1d20), [0, y, 0.33], [0.12, 0.12, 0.05]);
    }
    return g;
  }
  function idol() {
    const g = group(), gold = metal(0xf0c24b, 0.3);
    put(g, BOX, timber(0xf0cf8a), [0, 0.5, 0], [1.5, 1, 1.5]);
    put(g, SOFT, gold, [0, 1.3, 0], [0.55, 0.9, 0.8]);
    put(g, ROUND, gold, [0, 1.95, 0.2], [0.34]);
    for (const e of [-1, 1]) put(g, SPIKE, gold, [e * 0.2, 2.3, 0.2], [0.11, 0.3, 0.08]);
    return g;
  }
  function toadstool(high) {
    const g = group();
    rod(g, plain(0xf3ead6), [0, 0, 0], [0, high, 0], 0.08);
    put(g, ROUND, plain(0xcf3a30), [0, high + 0.04, 0], [0.25, 0.16, 0.25]);
    return g;
  }

  return {
    'barn-ladder': ladder, 'barn-wheel': wheel, 'barn-barrel': barrel, 'tall-speaker': speaker, 'golden-cat-idol': idol, 'red-toadstool': toadstool,
    'barn-horseshoe': horseshoe,
  };
});
