// Buildings: what stands on the hexes of a hamlet. First made for Hexwright. How to use it: ../README.md.
// Needs: scene.js, kits/hexwright.js.
Assets.pack('buildings/hex-hamlet', {
  'hamlet-house': { title: 'Thatched house', tags: 'house cottage village', looks: { One: [0], Two: [1], Three: [2] } },
  'hamlet-well': { title: 'Well', tags: 'well water village' },
  'bone-hedge': { title: 'Thorn hedge', tags: 'hedge wall barrier' },
  'dark-mound': { title: 'Mound', tags: 'hill earth' },
  'hamlet-ruin': { title: 'Ruin of a house', tags: 'ruin burnt house' },
}, () => {
  const { BONE, EMBER, fuse } = Assets.kit('hexwright');

  const ROOF = new THREE.ConeGeometry(1, 1, 4);
  ROOF.rotateY(Math.PI / 4);

  function wellModel() {
    const g = new THREE.Group(), stone = paint(0x9d95ab), dark = paint(0x0d0a1a), wood = paint(0x6b3f2a);
    put(g, ROD, dark, [0, 0.02, 0], [0.56, 0.05, 0.56]);
    for (let i = 0; i < 9; i++) {
      const a = i / 9 * Math.PI * 2;
      put(g, BOX, i % 2 ? stone : paint(0x857d96), [Math.cos(a) * 0.62, 0.13, Math.sin(a) * 0.62], [0.2, 0.26, 0.4], [0, -a, 0]);
    }
    for (const s of [-0.66, 0.66]) put(g, BOX, wood, [s, 0.5, 0], [0.09, 1, 0.09]);
    put(g, ROD, wood, [0, 0.92, 0], [0.06, 1.3, 0.06], [0, 0, Math.PI / 2]);
    return g;
  }
  function hedgeModel() {
    const g = new THREE.Group(), leaf = [paint(0x2f6b45, { flat: true }), paint(0x3d7f4c, { flat: true })], berry = paint(0xe8402f);
    for (let i = 0; i < 7; i++) {
      const a = i / 6 * Math.PI * 2, d = i === 6 ? 0 : 0.48;
      put(g, BALL, leaf[i % 2], [Math.cos(a) * d, 0.3 + (i === 6) * 0.2, Math.sin(a) * d], [0.42, 0.42, 0.42]);
      put(g, BALL, berry, [Math.cos(a + 0.5) * 0.66, 0.5, Math.sin(a + 0.5) * 0.66], [0.07]);
      put(g, SPIKE, paint(BONE), [Math.cos(a + 0.2) * 0.8, 0.4, Math.sin(a + 0.2) * 0.8], [0.04, 0.26, 0.04], [Math.sin(a) * 1.2, 0, -Math.cos(a) * 1.2]);
    }
    return g;
  }
  function moundModel() {
    const g = new THREE.Group();
    put(g, BALL, paint(0x5b3a2f), [0, 0, 0], [0.62, 0.2, 0.62]);
    put(g, BALL, paint(0x1a1026), [0, 0.13, 0], [0.36, 0.1, 0.36]);
    g.eyes = [-0.11, 0.11].map(x => put(g, BALL, paint(0xfff1b8, { glow: 1 }), [x, 0.23, 0.12], [0.055]));
    return g;
  }
  function houseModel(n) {
    const g = new THREE.Group(), roof = paint([0xb4532d, 0x8c4a6b, 0xc0702c][n % 3]);
    put(g, BOX, paint(0xf6ead2), [0, 0.34, 0], [0.92, 0.68, 0.8]);
    for (const s of [-0.44, 0.44]) put(g, BOX, paint(0x6b3f2a), [s, 0.34, 0.41], [0.07, 0.68, 0.05]);
    put(g, ROOF, roof, [0, 0.98, 0], [0.86, 0.72, 0.8]);
    put(g, BOX, paint(0x8d8398), [0.3, 1.05, -0.12], [0.16, 0.5, 0.16]);
    put(g, BOX, paint(0x5a3324), [-0.2, 0.22, 0.41], [0.2, 0.42, 0.04]);
    put(g, BOX, paint(EMBER, { glow: 1 }), [0.18, 0.36, 0.41], [0.24, 0.24, 0.04]);
    put(g, BOX, paint(EMBER, { glow: 1 }), [0.47, 0.36, 0], [0.03, 0.22, 0.24]);
    g.rotation.y = [0.25, -0.2, 0.1][n % 3];
    return g;
  }
  function ruinModel() {
    const g = new THREE.Group(), char = paint(0x4a3a4a);
    put(g, BOX, char, [-0.3, 0.16, 0.2], [0.12, 0.32, 0.5]);
    put(g, BOX, char, [0.1, 0.1, -0.3], [0.7, 0.2, 0.12]);
    put(g, BOX, paint(0x8d8398), [0.3, 0.3, -0.12], [0.16, 0.6, 0.16]);
    put(g, BOX, paint(0x6b3f2a), [0.1, 0.08, 0.2], [0.7, 0.09, 0.09], [0, 0.7, 0.1]);
    return g;
  }

  const hamletHouse = n => fuse(`house${n % 3}`, houseModel(n));

  return {
    'hamlet-house': hamletHouse,
    'hamlet-well': wellModel,
    'bone-hedge': hedgeModel,
    'dark-mound': moundModel,
    'hamlet-ruin': ruinModel,
  };
});
