// Vehicles: what pushes a roll of ground, from two hands to a giant. Each works at what is in front of z = 0. First made for On a Roll. How to use it: ../README.md.
// Needs: scene.js, kits/on-a-roll.js.
Assets.pack('vehicles/roll-machines', {
  'roll-machine-hands': { title: 'Hands', tags: 'machine roller vehicle hands' },
  'roll-machine-rolling-pin': { title: 'Rolling pin', tags: 'machine roller vehicle hands' },
  'roll-machine-turf-roller': { title: 'Turf roller', tags: 'machine roller vehicle hands' },
  'roll-machine-steamroller': { title: 'Steamroller', tags: 'machine roller vehicle hands' },
  'roll-machine-land-crawler': { title: 'Land crawler', tags: 'machine roller vehicle hands' },
  'roll-machine-rolling-factory': { title: 'Rolling factory', tags: 'machine roller vehicle hands' },
  'roll-machine-sky-tug': { title: 'Sky tug', tags: 'machine roller vehicle hands' },
  'roll-machine-giant-hands': { title: 'Giant hands', tags: 'machine roller vehicle hands' },
  'carpet-rocket': { title: 'Rocket for carpets', tags: 'rocket spaceship' },
}, () => {
  const { LOW, Q, join, PRISM, RING, T } = Assets.kit('on-a-roll');

  // ---- what pushes the roll. It works at the roll in front of it, so it stands behind z = 0. ----
  const glove = (x, color, cuff, big = 1) => [
    part(LOW, color, [x, 0.66 * big, -0.1 * big], [0.17 * big, 0.11 * big, 0.2 * big], [0.5, 0, 0]),
    ...[-0.12, -0.04, 0.04, 0.12].map((d, i) => part(LOW, color, [x + d * big, 0.62 * big, (0.1 + (i === 1 || i === 2 ? 0.03 : 0)) * big], [0.038 * big, 0.05 * big, 0.13 * big], [0.9, 0, 0])),
    part(LOW, color, [x - Math.sign(x) * 0.18 * big, 0.62 * big, -0.02 * big], [0.05 * big, 0.05 * big, 0.12 * big], [0.6, -Math.sign(x) * 0.7, 0]),
    part(ROD, cuff, [x, 0.79 * big, -0.32 * big], [0.13 * big, 0.12 * big, 0.12 * big], [-1, 0, 0]),
    part(ROD, 0x46618a, [x * 1.08, 1.0 * big, -0.66 * big], [0.115 * big, 0.72 * big, 0.105 * big], [-1, 0, 0]),
  ];
  const wheel = (x, z, r, w = 0.16) => [part(ROD, 0x26282a, [x, r, z], [r, w, r], [0, 0, Q]), part(ROD, 0xc9b458, [x, r, z], [r * 0.5, w * 1.1, r * 0.5], [0, 0, Q])];
  const arms = (x, y, z, color) => [-x, x].map(s => part(BOX, color, [s, y, z / 2], [0.07, 0.08, Math.abs(z)]));
  const MACHINES = [
    () => join([...glove(-0.36, 0xc99a58, 0x8a6236), ...glove(0.36, 0xc99a58, 0x8a6236)]),
    () => join([
      part(ROD, 0xc08a52, [0, 0.52, -0.16], [0.19, 1.3, 0.19], [0, 0, Q]), ...[-0.72, 0.72].flatMap(x => [part(ROD, 0x8c5a34, [x, 0.52, -0.16], [0.07, 0.3, 0.07], [0, 0, Q]), part(LOW, 0x8c5a34, [x * 1.2, 0.52, -0.16], [0.09, 0.08, 0.08])]),
      ...glove(-0.74, 0xe7e2d6, 0xb0483e).slice(0, 7), ...glove(0.74, 0xe7e2d6, 0xb0483e).slice(0, 7), ...[-1, 1].map(s => part(ROD, 0x9c6f8c, [s * 0.8, 0.96, -0.66], [0.12, 0.72, 0.11], [-1, 0, 0])),
    ]),
    () => join([
      ...arms(0.52, 0.42, -0.7, 0x3a3f42), part(BOX, 0x3f7a3c, [0, 0.62, -0.95], [0.5, 0.36, 0.86]), part(BOX, 0x24282a, [0, 0.62, -0.51], [0.4, 0.26, 0.03]), part(ROD, 0x24282a, [0.14, 0.98, -0.75], [0.035, 0.4, 0.035]),
      ...wheel(-0.4, -1.5, 0.42, 0.24), ...wheel(0.4, -1.5, 0.42, 0.24), ...wheel(-0.36, -0.72, 0.24), ...wheel(0.36, -0.72, 0.24), part(BOX, 0x2d2f30, [0, 0.72, -1.5], [0.34, 0.12, 0.34]), part(BOX, 0x2d2f30, [0, 0.9, -1.68], [0.34, 0.34, 0.06]),
      part(BOX, 0x3f7a3c, [0, 1.52, -1.45], [0.66, 0.05, 0.6]), ...[[-0.3, -1.2], [0.3, -1.2], [-0.3, -1.7], [0.3, -1.7]].map(([x, z]) => part(ROD, 0x2d2f30, [x, 1.15, z], [0.022, 0.72, 0.022])),
    ]),
    () => join([
      ...arms(0.62, 0.5, -0.7, 0xb98a2c), part(ROD, 0x8d9294, [0, 0.42, -0.78], [0.42, 1.05, 0.42], [0, 0, Q]), part(BOX, 0xd2a03a, [0, 0.86, -1.35], [0.8, 0.5, 1]), ...wheel(-0.5, -1.7, 0.46, 0.26), ...wheel(0.5, -1.7, 0.46, 0.26),
      part(ROD, 0x2d2f30, [0, 1.35, -0.98], [0.08, 0.6, 0.08]), part(ROD, 0x2d2f30, [0, 1.66, -0.98], [0.12, 0.06, 0.12]), part(BOX, 0x7a2f25, [0, 1.78, -1.6], [0.9, 0.06, 0.8]), ...[[-0.38, -1.28], [0.38, -1.28], [-0.38, -1.92], [0.38, -1.92]].map(([x, z]) => part(ROD, 0x2d2f30, [x, 1.42, z], [0.025, 0.72, 0.025])),
    ]),
    () => join([
      ...arms(0.66, 0.46, -0.6, 0x3a3f42), part(BOX, 0xc06a2c, [0, 0.72, -1.3], [0.9, 0.44, 1.3]), part(BOX, 0x33424c, [0, 1.1, -0.95], [0.6, 0.36, 0.5]), part(BOX, 0xc06a2c, [0, 1.31, -0.95], [0.68, 0.06, 0.58]),
      ...[-0.58, 0.58].flatMap(x => [part(BOX, 0x26282a, [x, 0.27, -1.3], [0.26, 0.42, 1.4]), ...[-1.85, -1.48, -1.12, -0.75].map(z => part(ROD, 0x8d9294, [x * 1.02, 0.25, z], [0.15, 0.28, 0.15], [0, 0, Q]))]), ...[-0.25, 0.25].map(x => part(ROD, 0x2d2f30, [x, 1.1, -1.75], [0.06, 0.6, 0.06])),
    ]),
    () => join([
      ...arms(0.72, 0.5, -0.6, 0x3a3f42), part(BOX, 0x9a5742, [0, 0.62, -1.35], [1.25, 0.8, 1.3]), ...[-0.4, 0, 0.4].map(z => part(PRISM, 0x59606a, [0, 1.08, -1.35 + z], [0.24, 1.27, 0.2], [-Q, 0, Q])),
      ...[[-0.42, 1.5], [0, 1.72], [0.42, 1.5]].flatMap(([x, h]) => [part(new THREE.CylinderGeometry(0.75, 1, 1, 12), 0xa8624c, [x, h * 0.62, -1.8], [0.11, h, 0.11]), part(ROD, 0xe0d8c8, [x, h * 0.62 + h * 0.42, -1.8], [0.1, 0.1, 0.1])]),
      ...[-0.45, -0.15, 0.15, 0.45].map(x => part(BOX, 0xf0d27a, [x, 0.6, -0.69], [0.16, 0.3, 0.02])), ...[-0.55, 0.55].flatMap(x => [-1.75, -1.35, -0.95].flatMap(z => wheel(x, z, 0.24, 0.2))),
    ]),
    () => join([
      part(LOW, 0xd9d3c4, [0, 1.75, -1], [0.62, 0.6, 1.3]), ...[0, 1, 2, 3].map(i => part(RING, 0xb0483e, [0, 1.75, -1.75 + i * 0.5], [[0.5, 0.6, 0.6, 0.5][i], [0.48, 0.585, 0.585, 0.48][i], 0.2])), part(BOX, 0x6a4a34, [0, 1.02, -0.95], [0.34, 0.24, 0.8]), part(BOX, 0x33424c, [0, 1.05, -0.54], [0.3, 0.14, 0.03]),
      part(BOX, 0xb0483e, [0, 1.75, -2.2], [1, 0.05, 0.36]), part(BOX, 0xb0483e, [0, 1.75, -2.2], [0.05, 1, 0.36]), ...[-0.6, 0.6].map(x => part(ROD, 0x4a4238, [x * 0.8, 0.85, -0.32], [0.02, 0.95, 0.02], [0.6, 0, x * 0.4])),
    ]),
    () => join([...glove(-0.62, 0x3e4a86, 0xe0b64a, 1.5), ...glove(0.62, 0x3e4a86, 0xe0b64a, 1.5)]),
  ];

  const rocketShape = () => join([
    part(new THREE.LatheGeometry([[0, 0.3], [0.42, 0.3], [0.56, 0.7], [0.6, 1.2], [0.52, 1.8], [0.34, 2.3], [0.02, 2.72]].map(p => new THREE.Vector2(...p)), 20), 0xe9e3d6),
    part(new THREE.LatheGeometry([[0.36, 2.28], [0.2, 2.56], [0, 2.8]].map(p => new THREE.Vector2(...p)), 20), 0xb0402f), part(ROD, 0x54595e, [0, 0.24, 0], [0.32, 0.2, 0.32]),
    ...[0, 1, 2].flatMap(i => { const a = i * T * 2 / 3 + 0.5; return [part(BOX, 0xb0402f, [Math.cos(a) * 0.68, 0.45, Math.sin(a) * 0.68], [0.5, 0.62, 0.07], [0, -a, -0.35])]; }),
    part(RING, 0xb58c3e, [0, 1.5, 0.55], [0.17, 0.17, 0.3], [-0.12, 0, 0]), part(LOW, 0x33506a, [0, 1.5, 0.53], [0.16, 0.16, 0.05]),
  ]);

  return {
    'roll-machine-hands': MACHINES[0],
    'roll-machine-rolling-pin': MACHINES[1],
    'roll-machine-turf-roller': MACHINES[2],
    'roll-machine-steamroller': MACHINES[3],
    'roll-machine-land-crawler': MACHINES[4],
    'roll-machine-rolling-factory': MACHINES[5],
    'roll-machine-sky-tug': MACHINES[6],
    'roll-machine-giant-hands': MACHINES[7],
    'carpet-rocket': rocketShape,
  };
});
