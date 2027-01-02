// Buildings: what stands along a mountain road. First made for Switchback. How to use it: ../README.md.
// Needs: kits/switchback.js.
Assets.pack('buildings/hill-village', {
  'hill-house': { title: 'House with a pitched roof', tags: 'house village', looks: { Cream: [0xf6e3bf, 0x9c4a33], Bakery: [0xf6e3bf, 0x9c4a33, 7, 4, 8], Blue: [0xbcd3dc, 0x5a4a5e] } },
  'finish-banner': { title: 'Banner over a road', tags: 'sign race start finish', looks: { Plain: [4] } },
}, () => {
  const { put, BOX, paint, ROD, BALL } = Assets.kit('switchback');

  const ROOF = new THREE.CylinderGeometry(0.5, 0.5, 1, 3).rotateX(-Math.PI / 2).rotateY(Math.PI / 2); // a ridge along x

  function buildHouse(walls, roof, wide = 5, tall = 3.4, deep = 6) {
    const g = new THREE.Group();
    put(g, BOX, paint(walls), [0, tall / 2 - 1.5, 0], [wide, tall + 3, deep]);
    put(g, ROOF, paint(roof, true), [0, tall + 0.62, 0], [deep + 0.9, 2.6, wide * 1.32], [0, Math.PI / 2, 0]);
    put(g, BOX, paint(0xd8c5a8), [wide * 0.25, tall + 1.8, deep * 0.2], [0.7, 1.8, 0.7]);
    for (const s of [-1, 1]) for (const z of [-0.25, 0.25]) {
      put(g, BOX, paint(0x7d4a2b), [(s * wide) / 2, tall * 0.55, z * deep], [0.12, 1.2, 1.1]);
      put(g, BOX, paint(0xffe3a0), [(s * wide) / 2 + s * 0.05, tall * 0.55, z * deep], [0.08, 0.9, 0.8]);
      put(g, BOX, paint(0xc8463c), [(s * wide) / 2 + s * 0.12, tall * 0.55 - 0.7, z * deep], [0.3, 0.25, 1.2]);
    }
    return g;
  }

  // Two poles with a cloth between them, `half` metres either side of the middle.
  function buildBanner(half, texture = null, pole = 0xf7f0e0) {
    const g = new THREE.Group();
    for (const s of [-1, 1]) {
      put(g, ROD, paint(pole), [s * half, 2.4, 0], [0.22, 7, 0.22]);
      put(g, BALL, paint(0xffc94d), [s * half, 6, 0], [0.45, 0.45, 0.45]);
    }
    const cloth = put(g, BOX, new THREE.MeshLambertMaterial({ map: texture }), [0, 5, 0], [half * 2, 1.5, 0.08]);
    cloth.userData.own = true;
    return g;
  }

  return {
    'hill-house': buildHouse,
    'finish-banner': buildBanner,
  };
});
