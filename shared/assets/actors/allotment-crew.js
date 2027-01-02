// Actors: neighbours who hold the gate, seen from behind. Shapes for crowds. First made for Mulch Ado. How to use it: ../README.md.
// Needs: scene.js, kits/mulch-ado.js.
Assets.pack('actors/allotment-crew', {
  'neighbour-pea': { title: 'Neighbour with a pea shooter', tags: 'person gardener helper crowd' },
  'neighbour-hose': { title: 'Neighbour with a hose', tags: 'person gardener helper crowd' },
  'neighbour-fork': { title: 'Neighbour with a fork', tags: 'person gardener helper crowd' },
  'neighbour-mortar': { title: 'Neighbour with a mortar', tags: 'person gardener helper crowd' },
  'neighbour-bees': { title: 'Neighbour with bees', tags: 'person gardener helper crowd' },
}, () => {
  const { merge, TUBE, ROUND, INK, KNOB, CONE, WOOD, STEEL } = Assets.kit('mulch-ado');

  // A neighbour from behind: boots, coat, head and something on it.
  const person = (coat, trousers, skin, ...more) => merge(
    ...[-1, 1].map(s => part(TUBE, trousers, [s * 0.2, 0.32, 0], [0.16, 0.64, 0.16])), ...[-1, 1].map(s => part(ROUND, INK, [s * 0.2, 0.08, -0.06], [0.19, 0.12, 0.28])),
    part(TUBE, coat, [0, 1.02, 0], [0.4, 0.85, 0.3]), part(ROUND, coat, [0, 1.42, 0], [0.42, 0.22, 0.32]),
    ...[-1, 1].map(s => part(TUBE, coat, [s * 0.4, 1.2, -0.25], [0.12, 0.66, 0.12], [-1.15, 0, s * 0.25])), ...[-1, 1].map(s => part(KNOB, skin, [s * 0.3, 1.08, -0.56], [0.13])),
    part(ROUND, skin, [0, 1.85, 0], [0.34, 0.36, 0.34]), ...more,
  );
  const CREW_SHAPES = {
    pea: () => person(0xe86aa0, 0x6a4a8a, 0xf0bf98, part(ROUND, 0xe8e4f0, [0, 1.98, 0.07], [0.38, 0.33, 0.36]), part(KNOB, 0xe8e4f0, [0, 2.32, 0.16], [0.2]), part(TUBE, 0x5fbf4a, [0, 1.72, -0.75], [0.07, 0.95, 0.07], [Math.PI / 2, 0, 0])),
    hose: () => person(0x3f7ad8, 0x2f5aa8, 0xb9825a, part(ROUND, 0xffd23a, [0, 2.02, 0.02], [0.38, 0.22, 0.38]), part(BOX, 0xffd23a, [0, 1.98, -0.38], [0.5, 0.06, 0.34]), part(TUBE, 0x3f9a5a, [0, 1.1, -0.85], [0.1, 0.7, 0.1], [Math.PI / 2, 0, 0]), part(new THREE.TorusGeometry(0.3, 0.09, 6, 14), 0x3f9a5a, [0.45, 0.9, 0.2], [1], [0, 1.2, 0])),
    fork: () => person(0x3f9a6a, 0x7a5236, 0xe8b088, part(ROUND, 0xe0402e, [0, 1.97, 0.04], [0.38, 0.32, 0.38]), part(CONE, 0xe0402e, [0, 1.62, 0.38], [0.22, 0.4, 0.12]), part(TUBE, WOOD, [0.42, 1.5, -0.2], [0.05, 1.9, 0.05], [-0.5, 0, 0]), ...[-0.14, 0, 0.14].map(x => part(TUBE, STEEL, [0.42 + x, 2.5, -0.75], [0.03, 0.5, 0.03], [-0.5, 0, 0]))),
    mortar: () => person(0x7a8a4a, 0x5a5a3a, 0xf0c8a8, part(ROUND, 0xb0303a, [0.08, 2.1, 0], [0.42, 0.15, 0.4], [0, 0, -0.2]), part(TUBE, 0x6a7088, [0.1, 1, -0.85], [0.28, 1.2, 0.28], [-0.7, 0, 0]), part(TUBE, INK, [0.1, 1.44, -1.22], [0.24, 0.08, 0.24], [-0.7, 0, 0])),
    bees: () => person(0xf6f0dc, 0xf6f0dc, 0xd8c8a0, part(TUBE, 0xf0d98a, [0, 2.12, 0], [0.62, 0.07, 0.62]), part(ROUND, 0xf0d98a, [0, 2.16, 0], [0.34, 0.24, 0.34]), part(BOX, 0xe0a030, [0, 1.12, -0.7], [0.62, 0.5, 0.42]), part(BOX, INK, [0, 1.12, -0.92], [0.3, 0.09, 0.02])),
  };

  return {
    ...Assets.each('neighbour-', CREW_SHAPES),
  };
});
