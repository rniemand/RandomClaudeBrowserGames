// Actors: a low-poly skeleton horde, the soldiers against it, and its boss. Shapes for crowds. First made for As Advertised. How to use it: ../README.md.
// Needs: scene.js.
Assets.pack('actors/advert-crowd', {
  'horde-skeleton': { title: 'Skeleton', tags: 'skeleton undead enemy crowd low' },
  'horde-skeleton-far': { title: 'Skeleton, for far away', tags: 'skeleton undead enemy crowd tiny' },
  'horde-skull': { title: 'Flying skull', tags: 'skull bone enemy' },
  'blue-soldier': { title: 'Little soldier', tags: 'soldier person gun crowd low' },
  'horde-boss': { title: 'Skeleton king in armour', tags: 'boss skeleton giant enemy arms', looks: { Red: [0x9c2438], Blue: [0x2c5fae], Green: [0x1f7a6a], Purple: [0x7a22c0], Black: [0x2b2b38] } },
}, () => {
  const ROUND = new THREE.IcosahedronGeometry(1, 1);
  const PEBBLE = new THREE.IcosahedronGeometry(1, 0);
  const DISC = new THREE.CylinderGeometry(1, 1, 0.01, 8);
  const DOME = new THREE.SphereGeometry(1, 9, 4, 0, Math.PI * 2, 0, Math.PI / 2);

  const BONE = 0xffffff, DARK = 0x17101c;
  const skull = y => [
    part(ROUND, BONE, [0, y, 0], [0.27, 0.25, 0.26]),
    part(BOX, BONE, [0, y - 0.21, 0.09], [0.24, 0.13, 0.2]),
    part(PEBBLE, DARK, [-0.1, y, 0.2], [0.075, 0.085, 0.07]),
    part(PEBBLE, DARK, [0.1, y, 0.2], [0.075, 0.085, 0.07]),
  ];
  // For near ones, for far ones in the crowd, and for skulls that fly off.
  const skeletonShape = () => THREE.mergeGeometries([
    ...skull(0.84),
    part(DISC, DARK, [0, 0.015, 0], [0.27, 1, 0.22]),
    part(BOX, 0xd9d0c4, [0, 0.5, 0], [0.28, 0.06, 0.18]),
    part(BOX, 0xd9d0c4, [0, 0.41, 0], [0.24, 0.06, 0.16]),
    part(BOX, 0xb8aea4, [0, 0.42, -0.02], [0.07, 0.36, 0.07]),
    part(BOX, 0xd9d0c4, [0, 0.27, 0], [0.22, 0.07, 0.14]),
    part(BOX, BONE, [-0.08, 0.13, 0.03], [0.07, 0.26, 0.07], [-0.35, 0, 0]),
    part(BOX, BONE, [0.08, 0.13, -0.03], [0.07, 0.26, 0.07], [0.35, 0, 0]),
    part(BOX, BONE, [-0.21, 0.48, 0.13], [0.06, 0.06, 0.34], [-0.25, 0.2, 0]),
    part(BOX, BONE, [0.21, 0.42, 0.13], [0.06, 0.06, 0.34], [0.2, -0.2, 0]),
  ]);
  const farShape = () => THREE.mergeGeometries([...skull(0.84).filter((_, i) => i !== 1), part(BOX, 0x9c9088, [0, 0.35, -0.02], [0.3, 0.6, 0.2])]);
  const skullShape = () => THREE.mergeGeometries(skull(0));

  const soldierShape = () => THREE.mergeGeometries([
    part(DISC, DARK, [0, 0.015, 0], [0.24, 1, 0.24]),
    part(BOX, 0x24356e, [-0.09, 0.13, 0], [0.13, 0.26, 0.15]),
    part(BOX, 0x24356e, [0.09, 0.13, 0], [0.13, 0.26, 0.15]),
    part(BOX, 0x2f63d8, [0, 0.42, 0], [0.36, 0.36, 0.24]),
    part(BOX, 0x1c2748, [0, 0.44, 0.15], [0.24, 0.24, 0.1]),
    part(ROUND, 0xf2b98c, [0, 0.72, 0], [0.18]),
    part(DOME, 0x3f8cff, [0, 0.74, 0], [0.24, 0.23, 0.25]),
    part(DISC, 0x2a68d0, [0, 0.745, -0.02], [0.27, 3, 0.29]),
    part(BOX, 0x2f63d8, [0.19, 0.46, -0.12], [0.1, 0.11, 0.3]),
    part(BOX, 0x23232c, [0.1, 0.49, -0.34], [0.08, 0.1, 0.46]),
  ]);

  // The boss. `arms` turn, and `skin` is made anew for each, as it flashes.
  const makeBoss = color => {
    const boss = new THREE.Group(), body = new THREE.Group();
    const skin = new THREE.MeshLambertMaterial({ vertexColors: true });
    const plate = color, bone = 0xf3e6d0, gold = 0xffc53a;
    const mesh = (...parts) => new THREE.Mesh(THREE.mergeGeometries(parts), skin);
    body.add(mesh(
      part(BOX, bone, [-0.45, 0.45, 0], [0.32, 0.9, 0.34]), part(BOX, bone, [0.45, 0.45, 0], [0.32, 0.9, 0.34]),
      part(BOX, plate, [-0.45, 0.35, 0.05], [0.44, 0.5, 0.46]), part(BOX, plate, [0.45, 0.35, 0.05], [0.44, 0.5, 0.46]),
      part(BOX, plate, [0, 1.05, 0], [1.3, 0.4, 0.7]), part(BOX, gold, [0, 1.05, 0.34], [0.36, 0.3, 0.1]),
      part(BOX, bone, [0, 1.45, 0], [0.34, 0.5, 0.3]),
      ...[1.42, 1.62, 1.82].map((y, i) => part(BOX, bone, [0, y, 0.08], [1 + i * 0.14, 0.12, 0.56])),
      part(BOX, plate, [0, 2.02, -0.08], [1.7, 0.4, 0.7]),
      part(ROUND, plate, [-0.95, 2.08, 0], [0.45, 0.4, 0.45]), part(ROUND, plate, [0.95, 2.08, 0], [0.45, 0.4, 0.45]),
      part(SPIKE, gold, [-1.05, 2.6, 0], [0.14, 0.5, 0.14]), part(SPIKE, gold, [1.05, 2.6, 0], [0.14, 0.5, 0.14]),
      part(ROUND, bone, [0, 2.72, 0.1], [0.62, 0.56, 0.58]), part(BOX, bone, [0, 2.27, 0.3], [0.56, 0.26, 0.42]),
      part(PEBBLE, 0xff3a1a, [-0.23, 2.74, 0.56], [0.15]), part(PEBBLE, 0xff3a1a, [0.23, 2.74, 0.56], [0.15]),
      part(SPIKE, plate, [-0.62, 3.2, 0], [0.18, 0.95, 0.18], [0, 0, 0.5]), part(SPIKE, plate, [0.62, 3.2, 0], [0.18, 0.95, 0.18], [0, 0, -0.5]),
      ...[-0.3, 0, 0.3].map(x => part(SPIKE, gold, [x, 3.3 - Math.abs(x) * 0.4, 0.2], [0.13, 0.42, 0.13])),
      part(DISC, DARK, [0, 0.02, 0], [1.4, 1, 1]),
    ));
    const arms = [-1, 1].map(side => {
      const arm = mesh(
        part(BOX, bone, [0, -0.4, 0], [0.24, 0.8, 0.26]), part(BOX, plate, [0, -0.85, 0.02], [0.38, 0.4, 0.4]),
        part(ROUND, bone, [0, -1.2, 0.05], [0.26]),
      );
      arm.position.set(side * 1.08, 1.98, 0);
      body.add(arm);
      return arm;
    });
    boss.add(body);
    return { group: boss, body, arms, skin };
  };

  return {
    'horde-skeleton': skeletonShape,
    'horde-skeleton-far': farShape,
    'horde-skull': skullShape,
    'blue-soldier': soldierShape,
    'horde-boss': makeBoss,
  };
});
