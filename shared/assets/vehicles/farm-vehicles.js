// Vehicles: a tractor, a baler, a rocket and a boat. First made for The Last Straw. How to use it: ../README.md.
// Needs: basics.js, random.js, textures.js, scene.js, kits/last-straw.js.
Assets.pack('vehicles/farm-vehicles', {
  'farm-tractor': { title: 'Tractor', tags: 'tractor farm car' },
  'hay-baler': { title: 'Hay baler', tags: 'farm machine' },
  'farm-rocket': { title: 'Rocket', tags: 'spaceship rocket' },
  'farm-boat': { title: 'Small sailing boat', tags: 'boat sail' },
}, () => {
  const { group, plain, SOFT, PI, TUBE, rod, metal, bake, ROUND, lamp, spun, RING, TAPER, timber } = Assets.kit('last-straw');

  function balerModel() {
    const g = group(), red = plain(0xc23a2c, 0.4), dark = plain(0x3a3d42);
    put(g, SOFT, red, [0, 0.95, 0], [1.3, 1, 1.9]);
    put(g, new THREE.CylinderGeometry(0.95, 0.5, 0.6, 4, 1, true), keep('hopper', () => standard({ color: 0xe2b43c, side: THREE.DoubleSide, roughness: 0.5 })), [0, 1.72, 0], [1, 1, 1], [0, PI / 4, 0]);
    for (const s of [-1, 1]) for (const z of [-0.6, 0.6]) { put(g, TUBE, dark, [s * 0.72, 0.38, z], [0.38, 0.18, 0.38], [0, 0, PI / 2]); put(g, TUBE, plain(0xe2b43c), [s * 0.82, 0.38, z], [0.17, 0.04, 0.17], [0, 0, PI / 2]); }
    put(g, BOX, dark, [0, 0.85, -1.05], [0.95, 0.65, 0.4]);
    rod(g, metal(0x555b63), [0.45, 1.4, 0.7], [0.45, 2.2, 0.7], 0.06);
    return bake(g);
  }
  function tractor() {
    const g = group(), green = plain(0x2f7d46, 0.35), tyre = plain(0x25272a, 0.9), rim = plain(0xf0c337, 0.4);
    put(g, SOFT, green, [0, 1.25, 0.9], [0.9, 0.8, 1.9]);
    put(g, SOFT, green, [0, 1.1, -0.5], [1.2, 0.6, 1.2]);
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 0.1], [1, 0.1]]) put(g, BOX, green, [x * 0.55, 2.1, z], [0.08, 1.5, 0.08]);
    put(g, SOFT, green, [0, 2.9, -0.45], [1.5, 0.12, 1.6]);
    for (const s of [-1, 1]) { put(g, TUBE, tyre, [s * 0.9, 0.95, -0.6], [0.95, 0.45, 0.95], [0, 0, PI / 2]); put(g, TUBE, rim, [s * 1.1, 0.95, -0.6], [0.5, 0.1, 0.5], [0, 0, PI / 2]); put(g, TUBE, tyre, [s * 0.65, 0.5, 1.4], [0.5, 0.28, 0.5], [0, 0, PI / 2]); put(g, TUBE, rim, [s * 0.77, 0.5, 1.4], [0.25, 0.08, 0.25], [0, 0, PI / 2]); put(g, ROUND, lamp(0xfff0b8, 0.5), [s * 0.28, 1.35, 1.86], [0.12, 0.12, 0.05]); }
    rod(g, metal(0x3a3d42), [0.25, 1.6, 1.2], [0.25, 2.5, 1.2], 0.05);
    return g;
  }
  function rocket() {
    const g = group();
    g.add(spun([[0, 15], [0.7, 13.6], [1.5, 11], [1.9, 8], [1.9, 4.5], [1.35, 1.8], [0, 1.8]], plain(0xf6f3ec, 0.25), 36));
    g.add(spun([[0, 15.05], [0.72, 13.6], [1.2, 12.1], [0, 12.1]], plain(0xd83a2d, 0.3), 36));
    for (let i = 0; i < 3; i++) { const f = group(); f.rotation.y = i * 2 * PI / 3 + 0.5; const s = new THREE.Shape([[0, 0], [2.6, -3.6], [2.6, -5], [1.1, -3.4], [0, -2.6]].map(([x, y]) => new THREE.Vector2(x, y))); put(f, new THREE.ExtrudeGeometry(s, { depth: 0.25, bevelEnabled: false }), plain(0xd83a2d, 0.3), [1.4, 5, -0.12]); g.add(f); }
    put(g, RING, metal(0xe0b23f), [0, 9, 1.82], [0.72, 0.72, 0.8]);
    put(g, ROUND, plain(0x2b4a66, 0.08), [0, 9, 1.72], [0.66, 0.66, 0.2]);
    put(g, TAPER, metal(0x555b63), [0, 1.4, 0], [1, 1, 1]);
    return bake(g);
  }
  function boat() {
    const g = group(), hull = new THREE.Shape([[-1.6, 0.7], [1.9, 0.7], [1.2, 0], [-1.3, 0]].map(([x, y]) => new THREE.Vector2(x, y)));
    put(g, new THREE.ExtrudeGeometry(hull, { depth: 1, bevelSize: 0.12, bevelThickness: 0.15 }), timber(0xb0683a), [0, 0, -0.5]);
    rod(g, timber(0x8a6440), [0.1, 0.6, 0], [0.1, 3.4, 0], 0.06);
    const sail = new THREE.Shape([[0, 0], [0, 2.3], [-1.5, 0]].map(([x, y]) => new THREE.Vector2(x, y)));
    put(g, new THREE.ExtrudeGeometry(sail, { depth: 0.04, bevelEnabled: false }), plain(0xfaf3e2), [0, 1, 0]);
    return g;
  }

  return {
    'farm-tractor': tractor,
    'hay-baler': balerModel,
    'farm-rocket': rocket,
    'farm-boat': boat,
  };
});
