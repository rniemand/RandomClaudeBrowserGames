// Actors: passengers, one shape each. First made for Running Late. How to use it: ../README.md.
// Needs: basics.js, scene.js, kits/running-late.js.
Assets.pack('actors/passengers', {
  'passenger': { title: 'Passenger', tags: 'person', looks: { One: [0], Two: [1], Three: [2], Four: [3], Five: [4], Six: [5], Seven: [6], Eight: [7] } },
}, () => {
  const { merge, lit } = Assets.kit('running-late');

  // ---- people ----
  const COATS = [0xd8573a, 0x3f8fa8, 0xe0a83c, 0x7a5aa0, 0x5f9a58, 0xc25a86, 0x4a63a8, 0xb06a3a];
  const personShape = i => keep(`person ${i % COATS.length}`, () => merge([
    part(ROD, COATS[i % COATS.length], [0, 0.55, 0], [0.2, 0.62, 0.16]), part(BALL, [0xe8b48c, 0x8a5a3c, 0xc98a5c, 0x5f3d2a][i % 4], [0, 1.02, 0], [0.17]),
    part(ROD, 0x33303a, [-0.08, 0.16, 0], [0.07, 0.3, 0.07]), part(ROD, 0x33303a, [0.08, 0.16, 0], [0.07, 0.3, 0.07]),
    i % 3 ? part(ROD, lit(COATS[(i + 3) % COATS.length], 0.7), [0, 1.16, 0], [0.18, 0.1, 0.18]) : part(BALL, 0x4a2f22, [0, 1.1, -0.03], [0.175, 0.13, 0.17]),
  ]));

  return {
    'passenger': personShape,
  };
});
