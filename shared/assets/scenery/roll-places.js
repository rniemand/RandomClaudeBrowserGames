// Scenery: what stands on the ground, from a daisy to a whale. One shape each, about 1 to 3 wide. First made for On a Roll. How to use it: ../README.md.
// Needs: basics.js, random.js, scene.js, kits/on-a-roll.js.
Assets.pack('scenery/roll-places', {
  'roll-daisy': { title: 'Daisy', tags: 'scenery landscape flower nature' },
  'roll-mushroom': { title: 'Mushroom', tags: 'scenery landscape nature' },
  'roll-gnome': { title: 'Gnome', tags: 'scenery landscape figure garden' },
  'roll-oak': { title: 'Oak', tags: 'scenery landscape tree nature' },
  'roll-sheep': { title: 'Sheep', tags: 'scenery landscape animal' },
  'roll-bale': { title: 'Bale', tags: 'scenery landscape' },
  'roll-cottage': { title: 'Cottage', tags: 'scenery landscape house building' },
  'roll-church': { title: 'Church', tags: 'scenery landscape building' },
  'roll-wood': { title: 'Wood', tags: 'scenery landscape tree forest nature' },
  'roll-barn': { title: 'Barn', tags: 'scenery landscape building' },
  'roll-windmill': { title: 'Windmill', tags: 'scenery landscape building' },
  'roll-town': { title: 'Town', tags: 'scenery landscape building' },
  'roll-castle': { title: 'Castle', tags: 'scenery landscape building' },
  'roll-mountain': { title: 'Mountain', tags: 'scenery landscape nature' },
  'roll-city': { title: 'City', tags: 'scenery landscape building' },
  'roll-lighthouse': { title: 'Lighthouse', tags: 'scenery landscape building' },
  'roll-cloud': { title: 'Cloud', tags: 'scenery landscape' },
  'roll-volcano': { title: 'Volcano', tags: 'scenery landscape nature' },
  'roll-iceberg': { title: 'Iceberg', tags: 'scenery landscape nature sea' },
  'roll-whale': { title: 'Whale', tags: 'scenery landscape animal sea' },
}, () => {
  const { PEAK, BUSH, Q, PRISM, join, LOW, DOME, LEAVES, PUFF, RING, T } = Assets.kit('on-a-roll');

  // Rough versions of a shape, for leaves, rock and cloud.
  const rough = (shape, much, seed) => {
    const g = shape.clone(), p = g.attributes.position, { fraction } = dice(seed), seen = new Map();
    for (let i = 0; i < p.count; i++) {
      const key = [p.getX(i), p.getY(i), p.getZ(i)].map(v => v.toFixed(3)).join();
      if (!seen.has(key)) seen.set(key, 1 + (fraction() - 0.5) * much);
      const k = seen.get(key);
      p.setXYZ(i, p.getX(i) * k, p.getY(i) * (1 + (k - 1) * 0.6), p.getZ(i) * k);
    }
    g.computeVertexNormals();
    return g;
  };
  const ROCK = [4, 5].map(s => rough(PEAK, 0.55, s)), CRAG = [7, 8].map(s => rough(new THREE.ConeGeometry(1, 1, 15, 8), 0.34, s));
  // Gives a part another colour above some height, with a ragged edge.
  const capped = (g, color, from) => {
    const p = g.attributes.position, { r, g: green, b } = new THREE.Color(color);
    for (let i = 0; i < p.count; i++) if (p.getY(i) + Math.sin(p.getX(i) * 23) * 0.05 + Math.sin(p.getZ(i) * 19) * 0.05 > from) g.attributes.color.setXYZ(i, r, green, b);
    return g;
  };
  // Darker below, as light hardly gets under leaves.
  const shaded = (g, low, high) => {
    const p = g.attributes.position, c = g.attributes.color;
    for (let i = 0; i < p.count; i++) {
      const k = 0.55 + 0.6 * clamp((p.getY(i) - low) / (high - low));
      c.setXYZ(i, c.getX(i) * k, c.getY(i) * k, c.getZ(i) * k);
    }
    return g;
  };

  const tree = (x, z, h, w, green, seed = 0, leaves = BUSH) => [
    part(ROD, 0x5b4632, [x, h * 0.2, z], [w * 0.09, h * 0.42, w * 0.09]),
    ...[[0, 0.62, 0, 0.6, 0.35, 0], [0.24, 0.8, 0.12, 0.4, 0.23, 0x0a0c04], [-0.3, 0.52, 0.18, 0.4, 0.22, -0x0a0c06]].map(([dx, y, dz, r, up, tint], i) =>
      shaded(part(leaves[(seed + i) % 3], green + tint, [x + w * dx, h * y, z + w * dz], [w * r, h * up, w * r]), h * 0.3, h)),
  ];
  // `across` turns it a quarter.
  const house = (x, z, w, h, d, wall, roof, across = 0) => [
    part(BOX, wall, [x, h / 2, z], [w, h, d], [0, across ? Q : 0, 0]),
    part(PRISM, roof, [x, h + w * 0.24, z], [w * 0.68, d * 1.12, w * 0.5], [-Q, 0, across ? Q : 0]),
  ];
  const THINGS = {
    daisy: () => join([[0, 0, 0.62, 1], [0.24, 0.12, 0.46, 0.8], [-0.22, 0.16, 0.4, 0.8], [0.06, -0.26, 0.5, 0.9]].flatMap(([x, z, h, s]) => [
      part(ROD, 0x5c8038, [x, h / 2, z], [0.018, h, 0.018]),
      ...[0, 1, 2, 3, 4, 5, 6].map(i => part(LOW, 0xf4f1e8, [x + Math.cos(i * 0.9) * 0.11 * s, h, z + Math.sin(i * 0.9) * 0.11 * s], [0.075 * s, 0.02, 0.05 * s], [0, -i * 0.9, 0])),
      part(LOW, 0xe6b32c, [x, h + 0.02, z], [0.065 * s, 0.045, 0.065 * s]),
    ])),
    mushroom: () => join([[0, 0, 1], [0.34, 0.16, 0.62], [-0.24, 0.26, 0.48]].flatMap(([x, z, s]) => [
      part(ROD, 0xe9e0cc, [x, 0.17 * s, z], [0.09 * s, 0.34 * s, 0.09 * s]),
      part(DOME, 0xb23a2c, [x, 0.3 * s, z], [0.3 * s, 0.24 * s, 0.3 * s]),
      ...[0, 1.3, 2.5, 3.9, 5.1].map(a => part(LOW, 0xf2ead9, [x + Math.cos(a) * 0.19 * s, 0.47 * s, z + Math.sin(a) * 0.19 * s], [0.045 * s, 0.03 * s, 0.045 * s])),
    ])),
    gnome: () => join([
      part(ROD, 0x3d5d86, [0, 0.27, 0], [0.24, 0.42, 0.22]), part(ROD, 0x2e2822, [0, 0.27, 0], [0.25, 0.07, 0.23]), part(BOX, 0xd3a53a, [0, 0.27, 0.23], [0.1, 0.08, 0.03]),
      part(LOW, 0x3a2c22, [-0.11, 0.05, 0.08], [0.11, 0.07, 0.17]), part(LOW, 0x3a2c22, [0.11, 0.05, 0.08], [0.11, 0.07, 0.17]),
      part(LOW, 0xd9a583, [0, 0.58, 0.02], [0.17, 0.17, 0.16]), part(LOW, 0xeeeae0, [0, 0.45, 0.11], [0.17, 0.22, 0.12]), part(LOW, 0xcf8f70, [0, 0.58, 0.19], [0.05, 0.045, 0.05]),
      part(SPIKE, 0xad352b, [0, 0.86, -0.02], [0.2, 0.46, 0.2], [-0.12, 0, 0]), part(LOW, 0x3d5d86, [-0.27, 0.32, 0.04], [0.08, 0.17, 0.09]), part(LOW, 0x3d5d86, [0.27, 0.32, 0.04], [0.08, 0.17, 0.09]),
    ]),
    oak: () => join(tree(0, 0, 1.75, 1.15, 0x56702f, 0, LEAVES)),
    sheep: () => join([
      ...[[-0.14, 0.2], [0.14, 0.2], [-0.14, -0.2], [0.14, -0.2]].map(([x, z]) => part(ROD, 0x37322e, [x, 0.12, z], [0.035, 0.24, 0.035])),
      part(PUFF, 0xe4dccb, [0, 0.4, 0], [0.27, 0.23, 0.38]), part(PUFF, 0xece5d6, [0, 0.45, -0.05], [0.25, 0.2, 0.33]),
      part(LOW, 0x3c3632, [0, 0.5, 0.42], [0.1, 0.11, 0.16], [0.4, 0, 0]), part(LOW, 0x3c3632, [-0.13, 0.55, 0.36], [0.07, 0.03, 0.04]), part(LOW, 0x3c3632, [0.13, 0.55, 0.36], [0.07, 0.03, 0.04]),
    ]),
    bale: () => join([part(ROD, 0xc7a552, [0, 0.42, 0], [0.42, 0.62, 0.42], [0, 0, Q]), ...[0.12, 0.22, 0.32].flatMap(r => [-0.315, 0.315].map(x => part(RING, 0x94752f, [x, 0.42, 0], [r, r, 0.05], [0, Q, 0])))]),
    cottage: () => join([
      ...house(0, 0, 0.8, 0.5, 1.1, 0xe0d5bd, 0x8c4a36), part(BOX, 0x8a5a46, [0.2, 0.86, -0.3], [0.13, 0.4, 0.13]), part(BOX, 0x4b5f4a, [0, 0.17, 0.555], [0.17, 0.34, 0.03]),
      part(BOX, 0x44586a, [-0.26, 0.28, 0.555], [0.14, 0.16, 0.03]), part(BOX, 0x44586a, [0.26, 0.28, 0.555], [0.14, 0.16, 0.03]), part(BOX, 0x44586a, [0.405, 0.28, 0.2], [0.03, 0.16, 0.18]), part(BOX, 0x44586a, [-0.405, 0.28, 0.2], [0.03, 0.16, 0.18]),
      ...tree(0.72, -0.45, 0.7, 0.5, 0x55702f, 1),
    ]),
    church: () => join([
      ...house(0, -0.35, 0.75, 0.62, 1.2, 0xb9ae9a, 0x59606a), part(BOX, 0xc2b8a4, [0, 0.62, 0.42], [0.46, 1.24, 0.46]), part(new THREE.ConeGeometry(1, 1, 4), 0x59606a, [0, 1.62, 0.42], [0.36, 0.8, 0.36], [0, T / 4, 0]),
      part(BOX, 0x5b4632, [0, 0.2, 0.655], [0.18, 0.38, 0.03]), part(BOX, 0x3d4752, [0, 0.94, 0.655], [0.13, 0.2, 0.03]), part(LOW, 0xd9ab3c, [0, 2.05, 0.42], [0.05, 0.05, 0.05]),
    ]),
    wood: () => join([[0, 0, 0.75, 0], [0.45, 0.2, 0.62, 1], [-0.42, 0.25, 0.6, 2], [0.15, -0.45, 0.66, 1], [-0.35, -0.3, 0.7, 0], [0.1, 0.5, 0.5, 2]].flatMap(([x, z, h, s]) => tree(x, z, h, 0.62, [0x46632a, 0x506c30, 0x3d5a2a][s], s))),
    barn: () => join([
      ...house(0, 0, 0.8, 0.5, 1.15, 0x96392c, 0x5d5751), part(BOX, 0xe6decd, [0, 0.2, 0.585], [0.36, 0.38, 0.02]), part(BOX, 0x7d2f25, [0, 0.19, 0.6], [0.3, 0.33, 0.02]),
      part(ROD, 0xb9bdbd, [0.68, 0.5, -0.25], [0.2, 1, 0.2]), part(DOME, 0x8d9496, [0.68, 1, -0.25], [0.2, 0.14, 0.2]),
    ]),
    windmill: () => join([
      part(new THREE.CylinderGeometry(0.62, 1, 1, 10), 0xe4dccb, [0, 0.55, 0], [0.38, 1.1, 0.38]), part(DOME, 0x5b4a3c, [0, 1.1, 0], [0.26, 0.2, 0.26]), part(BOX, 0x5b4632, [0, 0.18, 0.36], [0.16, 0.34, 0.05]),
      ...[0.5, 0.5 + Q, 0.5 + T, 0.5 + T + Q].map(a => part(BOX, 0xd8cdb4, [Math.sin(a) * 0.42, 1.12 + Math.cos(a) * 0.42, 0.34], [0.13, 0.78, 0.02], [0, 0, -a])), part(LOW, 0x5b4632, [0, 1.12, 0.33], [0.06, 0.06, 0.08]),
    ]),
    town: () => join(Array.from({ length: 13 }, (_, i) => {
      const a = i * 2.4, r = 0.2 * Math.sqrt(i) + 0.05;
      return house(Math.cos(a) * r, Math.sin(a) * r, 0.17, 0.1 + (i * 7 % 5) * 0.025, 0.22, [0xddd2ba, 0xcfc0a4, 0xe6dccb][i % 3], [0x91503b, 0x7c4636, 0x5f6266][i * 5 % 3], i % 2);
    }).flat().concat(part(BOX, 0xb9ae9a, [0, 0.24, 0], [0.1, 0.48, 0.1]), part(SPIKE, 0x59606a, [0, 0.62, 0], [0.09, 0.3, 0.09]))),
    castle: () => join([
      part(BOX, 0xa9a08e, [0, 0.22, 0], [0.8, 0.44, 0.8]), part(BOX, 0xb6ad9a, [0, 0.45, -0.1], [0.42, 0.9, 0.42]), part(new THREE.ConeGeometry(1, 1, 4), 0x7d4436, [0, 1.06, -0.1], [0.34, 0.34, 0.34], [0, T / 4, 0]), part(BOX, 0x4d3b2c, [0, 0.14, 0.405], [0.2, 0.28, 0.02]),
      ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].flatMap(([x, z]) => [part(ROD, 0xb6ad9a, [x * 0.4, 0.36, z * 0.4], [0.13, 0.72, 0.13]), part(SPIKE, 0x7d4436, [x * 0.4, 0.86, z * 0.4], [0.17, 0.3, 0.17])]),
    ]),
    mountain: () => join([[0, 0, 0.8, 1.15, 0], [0.55, 0.25, 0.5, 0.7, 1], [-0.5, 0.3, 0.52, 0.62, 1]].map(([x, z, r, h, s]) => capped(part(CRAG[s], 0x7f766a, [x, h / 2, z], [r, h, r], [0, x * 5, 0]), 0xeef1f4, h * 0.6))),
    city: () => join(Array.from({ length: 17 }, (_, i) => {
      const a = i * 2.4, r = 0.17 * Math.sqrt(i), h = 0.85 * Math.exp(-r * 1.7) * (0.5 + (i * 7 % 6) * 0.12) + 0.08;
      return part(BOX, [0xb4bcc2, 0x8f9ba5, 0xc9c3b6, 0x74838f][i * 3 % 4], [Math.cos(a) * r, h / 2, Math.sin(a) * r], [0.13, h, 0.13]);
    })),
    lighthouse: () => join([
      part(ROCK[1], 0x7f766a, [0, 0.08, 0], [0.4, 0.2, 0.4]), ...[0, 1, 2, 3].map(i => part(ROD, i % 2 ? 0xb03a2e : 0xeee8dc, [0, 0.27 + i * 0.22, 0], [0.18 - i * 0.022, 0.22, 0.18 - i * 0.022])),
      part(ROD, 0xf4dc8a, [0, 1.1, 0], [0.09, 0.16, 0.09]), part(DOME, 0x3b3f44, [0, 1.17, 0], [0.13, 0.11, 0.13]),
    ]),
    cloud: () => join([[0, 0.75, 0, 0.55], [0.55, 0.68, 0.05, 0.4], [-0.55, 0.68, 0, 0.42], [0.2, 0.9, 0.1, 0.4], [-0.25, 0.88, -0.05, 0.38]].map(([x, y, z, r]) => part(PUFF, 0xf6f8fa, [x, y, z], [r, r * 0.55, r * 0.8]))),
    volcano: () => join([part(rough(new THREE.CylinderGeometry(0.28, 1, 1, 12, 4), 0.3, 9), 0x6b5348, [0, 0.42, 0], [0.85, 0.84, 0.85]), part(ROD, 0xe8742a, [0, 0.83, 0], [0.2, 0.03, 0.2]), ...[[0, 1.05, 0.14], [0.1, 1.28, 0.2], [0.02, 1.56, 0.26]].map(([x, y, r]) => part(PUFF, 0xc9c4bf, [x, y, 0], [r, r * 0.8, r]))]),
    iceberg: () => join([part(ROCK[0], 0xe6f1f7, [0, 0.4, 0], [0.5, 0.8, 0.42]), part(ROCK[1], 0xcfe4ef, [0.38, 0.22, 0.12], [0.34, 0.44, 0.3])]),
    whale: () => join([
      part(LOW, 0x44617a, [0, 0.2, 0], [0.3, 0.27, 0.62]), part(LOW, 0xc9d4da, [0, 0.12, 0.1], [0.26, 0.2, 0.5]), part(LOW, 0x44617a, [0, 0.3, -0.62], [0.09, 0.08, 0.26], [0.5, 0, 0]),
      part(LOW, 0x44617a, [-0.17, 0.46, -0.84], [0.2, 0.03, 0.1], [0, 0.5, 0]), part(LOW, 0x44617a, [0.17, 0.46, -0.84], [0.2, 0.03, 0.1], [0, -0.5, 0]), part(LOW, 0x16202a, [-0.265, 0.22, 0.34], [0.025, 0.025, 0.025]), part(LOW, 0x16202a, [0.265, 0.22, 0.34], [0.025, 0.025, 0.025]),
      part(ROD, 0xdcebf2, [0, 0.6, 0.1], [0.025, 0.28, 0.025]), part(PUFF, 0xe8f2f6, [0, 0.76, 0.1], [0.15, 0.07, 0.12]),
    ]),
  };

  return {
    ...Assets.each('roll-', THINGS),
  };
});
