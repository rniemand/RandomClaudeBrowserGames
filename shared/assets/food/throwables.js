// Food: a turnip and a cream pie to throw, and the flower that comes up where a zombie fell asleep. First made for Rest in Paint. How to use it: ../README.md.
// Needs: scene.js, kits/rest-in-paint.js.
Assets.pack('food/throwables', {
  turnip: { title: 'Turnip', tags: 'vegetable food' },
  'cream-pie': { title: 'Cream pie with a cherry', tags: 'food cake' },
  'sleep-flower': { title: 'Little flower. { stem, petals }, the petals to be tinted', tags: 'plant' },
}, () => {
  const { solid, Kit } = Assets.kit('rest-in-paint');

  return {
    turnip: () => new Kit().add(BALL, solid(0xd9a9c4, 0.5), [0, 0, 0], [0.13, 0.12, 0.13]).add(SPIKE, solid(0xeadfe0, 0.6), [0, -0.15, 0], [0.04, 0.14, 0.04], [Math.PI, 0, 0]).add(SPIKE, solid(0x5f9a3c, 0.8), [0, 0.17, 0], [0.05, 0.18, 0.02]).build(),
    'cream-pie': () => new Kit().rod(solid(0xc98a45, 0.7), 0.17, 0.08, [0, 0, 0], [], 0.21, 22).add(BALL, solid(0xfff3de, 0.7), [0, 0.04, 0], [0.18, 0.08, 0.18]).add(BALL, solid(0xd0253a, 0.3), [0, 0.13, 0], [0.04]).build(),
    'sleep-flower': () => ({
      stem: THREE.mergeGeometries([part(ROD, 0x4f8a3a, [0, 0.12, 0], [0.008, 0.24, 0.008]), part(BALL, 0x5f9a44, [0.05, 0.07, 0], [0.05, 0.008, 0.02], [0, 0, 0.6]), part(BALL, 0x5f9a44, [-0.045, 0.1, 0.01], [0.045, 0.008, 0.02], [0, 0.4, -0.6]), part(BALL, 0xf2c83a, [0, 0.25, 0.012], [0.024])]),
      petals: THREE.mergeGeometries(Array.from({ length: 7 }, (_, i) => part(BALL, 0xffffff, [Math.cos(i * 0.9) * 0.05, 0.25 + Math.sin(i * 0.9) * 0.05, 0], [0.033, 0.022, 0.008], [0, 0, i * 0.9]))),
    }),
  };
});
