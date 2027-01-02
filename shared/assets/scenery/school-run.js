// Scenery: the edge of a street: houses, trees, hedges, bus stops and lamps. First made for Fare Fight. How to use it: ../README.md.
// Needs: random.js, scene.js, kits/fare-fight.js.
Assets.pack('scenery/school-run', {
  'school-street': { title: 'Street of houses round a square', tags: 'street houses trees bus stop' },
}, () => {
  const { PLACES, rod, CRUMB, LOW, cube, ROAD, WHITE, BLUE, ball, INK, merge } = Assets.kit('fare-fight');

  // Everything that stands round the edge, as one shape.
  function sceneryShape(place = PLACES[0], chance = dice(28), ARENA = { w: 20, h: 13.5 }, SPOTS = [[-16, -9.5], [0, -11], [16, -9.5], [16, 9.5], [0, 11], [-16, 9.5]]) {
    const parts = [], r = chance.fraction, leaf = () => place.leaf[chance.upTo(3)], snow = 0xf6faff;
    const tree = (x, z, s) => {
      parts.push(rod(0x6d4a30, [x, 0.9 * s, z], [0.2 * s, 1.8 * s, 0.2 * s]));
      for (const [dx, y, dz, w] of [[0, 2.5, 0, 1.15], [0.6, 2.1, 0.3, 0.8], [-0.6, 2.2, -0.2, 0.85], [0.1, 3.2, -0.1, 0.8], [-0.2, 2, 0.6, 0.7]]) parts.push(part(CRUMB, leaf(), [x + dx * s, y * s, z + dz * s], [w * s, w * 0.9 * s, w * s], [r() * 3, r() * 3, 0]));
      if (place.snow) parts.push(part(LOW, snow, [x, 3.55 * s, z], [0.75 * s, 0.35 * s, 0.75 * s]));
    };
    const hedge = (x, z, w, d) => { parts.push(cube(leaf(), [x, 0.42, z], [w, 0.84, d])); for (let i = 0; i < 3; i++) parts.push(part(CRUMB, leaf(), [x + (r() - 0.5) * w * 0.8, 0.75 + r() * 0.15, z + (r() - 0.5) * d * 0.4], [0.5, 0.32, 0.45], [r() * 3, r() * 3, 0])); if (place.snow) parts.push(cube(snow, [x, 0.9, z], [w * 0.98, 0.14, d * 0.9])); };
    for (let x = -21; x <= 21; x += 2) for (const s of [-1, 1]) if (Math.abs(x) > 1) hedge(x, s * (ARENA.h + 1.3), 2.02, 0.9);
    for (let z = -13; z <= 13; z += 2) for (const s of [-1, 1]) if (Math.abs(z) > ROAD + 1.6) hedge(s * (ARENA.w + 1.4), z, 0.9, 2.02);
    for (let i = 0; i < 14; i++) tree(-25 + i * 3.8 + r(), -ARENA.h - 3.4 - r() * 1.6, 0.9 + r() * 0.4);
    for (const s of [-1, 1]) for (const z of [-11.5, -8.5, 8.5, 11.5]) tree(s * (ARENA.w + 3.6 + r() * 1.5), z + r(), 0.8 + r() * 0.35);
    // Houses behind the trees.
    [[-21, 0xd98a6a, 0x8a4038], [-12.5, 0xe8d3a8, 0x5f6b78], [-5, 0x9cc0d4, 0x7a4a3a], [5.5, 0xf0e2c8, 0xa04a34], [13.5, 0xb9cf9a, 0x5a5f74], [22, 0xe0a0a4, 0x6d4a3a]].forEach(([x, wall, roof]) => {
      const z = -ARENA.h - 7.6, glass = place.night ? 0xffd98a : 0x6b8fa8;
      parts.push(cube(wall, [x, 1.7, z], [5.6, 3.4, 4]), part(new THREE.CylinderGeometry(1, 1, 1, 3), place.snow ? snow : roof, [x, 4.1, z], [2.7, 6.1, 1.6], [Math.PI / 2, Math.PI / 2, 0]), cube(0x8a5a4a, [x + 1.6, 5.2, z], [0.6, 1.4, 0.6]), cube(roof, [x, 1.05, z + 2.02], [0.95, 2.1, 0.08]));
      for (const [dx, y] of [[-1.8, 1.3], [1.8, 1.3], [-1.6, 2.75], [0, 2.75], [1.6, 2.75]]) parts.push(cube(WHITE, [x + dx, y, z + 2.01], [1.05, 0.95, 0.06]), cube(glass, [x + dx, y, z + 2.04], [0.87, 0.77, 0.06]));
    });
    // Bus stops, where children wait, and lamps.
    for (const [x, z] of SPOTS) parts.push(rod(0x59636d, [x + 0.9, 1, z - 0.5], [0.05, 2, 0.05]), cube(BLUE, [x + 0.9, 2, z - 0.47], [0.62, 0.62, 0.06]), cube(WHITE, [x + 0.9, 2, z - 0.43], [0.4, 0.24, 0.02]), cube(BLUE, [x + 0.9, 1.94, z - 0.42], [0.32, 0.05, 0.02]));
    for (const x of [-16, -8, 8, 16]) for (const s of [-1, 1]) { const z = s * (ROAD + 1.5); if (s < 0) parts.push(rod(0x3c4650, [x, 1.7, z], [0.06, 3.4, 0.06]), cube(0x3c4650, [x, 3.4, z + 0.35], [0.08, 0.08, 0.8]), ball(place.night ? 0xfff2b0 : 0xf2f0e2, [x, 3.32, z + 0.7], [0.2, 0.1, 0.24])); }
    parts.push(rod(0x9c2f2a, [-3.4, 0.6, ROAD + 1.3], [0.24, 1.2, 0.24]), ball(0x9c2f2a, [-3.4, 1.2, ROAD + 1.3], [0.27, 0.14, 0.27]), cube(INK, [-3.4, 0.95, ROAD + 1.55], [0.24, 0.05, 0.04]));
    return merge(parts);
  }

  return {
    'school-street': sceneryShape,
  };
});
