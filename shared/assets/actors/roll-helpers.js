// Actors: a mole and a hare who help. First made for On a Roll. How to use it: ../README.md.
// Needs: scene.js, kits/on-a-roll.js.
Assets.pack('actors/roll-helpers', {
  'helmet-mole': { title: 'Mole with a helmet', tags: 'animal helper' },
  'white-hare': { title: 'Hare', tags: 'animal rabbit helper' },
}, () => {
  const { join, LOW, DOME, PUFF } = Assets.kit('on-a-roll');

  const moleShape = () => join([
    part(LOW, 0x3b3536, [0, 0.27, -0.1], [0.24, 0.26, 0.33]), part(LOW, 0x453e3f, [0, 0.33, 0.2], [0.16, 0.16, 0.2]), part(LOW, 0xd98f8c, [0, 0.31, 0.4], [0.05, 0.045, 0.05]), part(LOW, 0x111111, [-0.08, 0.41, 0.33], [0.02, 0.02, 0.02]), part(LOW, 0x111111, [0.08, 0.41, 0.33], [0.02, 0.02, 0.02]),
    part(DOME, 0xe3b02f, [0, 0.42, 0.14], [0.17, 0.15, 0.18]), part(ROD, 0xe3b02f, [0, 0.42, 0.17], [0.2, 0.02, 0.23]), part(LOW, 0xd98f8c, [-0.21, 0.22, 0.3], [0.08, 0.045, 0.11]), part(LOW, 0xd98f8c, [0.21, 0.22, 0.3], [0.08, 0.045, 0.11]), part(ROD, 0xd98f8c, [0, 0.12, -0.5], [0.025, 0.22, 0.025], [1.2, 0, 0]),
  ]);
  const hareShape = () => join([
    part(LOW, 0xcfcac2, [0, 0.3, -0.06], [0.2, 0.26, 0.26]), part(LOW, 0xdad5cd, [0, 0.62, 0.08], [0.15, 0.15, 0.17]), ...[-0.07, 0.07].flatMap(x => [part(LOW, 0xcfcac2, [x, 0.95, 0], [0.045, 0.25, 0.035], [-0.15, 0, -x * 2]), part(LOW, 0xd9a09a, [x, 0.95, 0.025], [0.025, 0.19, 0.02], [-0.15, 0, -x * 2]), part(LOW, 0x1a1a1a, [x * 1.5, 0.66, 0.2], [0.02, 0.025, 0.02])]),
    part(LOW, 0xd98f8c, [0, 0.61, 0.25], [0.025, 0.02, 0.02]), part(PUFF, 0xf6f3ee, [0, 0.24, -0.32], [0.09, 0.09, 0.09]), part(LOW, 0xe2ded6, [-0.12, 0.05, 0.12], [0.07, 0.05, 0.17]), part(LOW, 0xe2ded6, [0.12, 0.05, 0.12], [0.07, 0.05, 0.17]),
  ]);

  return {
    'helmet-mole': moleShape,
    'white-hare': hareShape,
  };
});
