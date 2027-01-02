// Actors: sailors seen from behind, with what they fight with. Shapes for crowds. `aStep` in them says when a leg steps. First made for Crabwise. How to use it: ../README.md.
// Needs: kits/crabwise.js.
Assets.pack('actors/harbour-crew', {
  'sailor-hand': { title: 'Deck hand in a yellow coat', tags: 'person sea' },
  'sailor-harpooner': { title: 'Harpooner', tags: 'person sea' },
  'sailor-stoker': { title: 'Stoker with a boiler', tags: 'person sea fire' },
  'sailor-gunner': { title: 'Gunner with a mortar', tags: 'person sea' },
}, () => {
  const { part, merge, box, ball, tube } = Assets.kit('crabwise');

  // The crew faces away from the camera, so backs and hats matter most.
  const sailor = (coat, trim, extra) => [
    ...[-1, 1].map(s => part(box(0.15, 0.34, 0.18), '#22344f', { at: [s * 0.11, 0.17, 0], step: s > 0 ? 1 : 4.14 })),
    part(tube(0.17, 0.29, 0.58, 8), coat, { at: [0, 0.58, 0] }),
    part(tube(0.295, 0.3, 0.07, 8), trim, { at: [0, 0.36, 0] }),
    part(ball(0.155, 8, 6), '#e9b48f', { at: [0, 0.98, -0.02] }),
    ...extra,
  ];
  const souwester = color => [
    part(tube(0.12, 0.19, 0.17, 8), color, { at: [0, 1.1, 0] }),
    part(tube(0.2, 0.28, 0.05, 8), color, { at: [0, 1.02, 0.05], turn: [0.25, 0, 0] }),
  ];
  const CREW_PARTS = {
    hand: () =>
      sailor('#f2a516', '#22344f', [
        ...souwester('#ffd84d'),
        part(tube(0.125, 0.195, 0.05, 8), '#22344f', { at: [0, 1.055, 0] }),
        part(box(0.12, 0.12, 0.34), '#f7b71d', { at: [0.2, 0.68, -0.2] }),
        part(tube(0.035, 0.045, 0.7, 6), '#3a3f49', { at: [0.14, 0.72, -0.5], turn: [1.57, 0, 0] }),
      ]),
    harpooner: () =>
      sailor('#f4f1e6', '#c8362f', [
        part(ball(0.17, 8, 5), '#c8362f', { at: [0, 1.06, 0.01], size: [1, 0.8, 1] }),
        part(tube(0.175, 0.17, 0.08, 8), '#f4f1e6', { at: [0, 0.74, 0] }),
        part(tube(0.025, 0.025, 1.7, 5), '#7a5a3a', { at: [0.27, 0.85, -0.35], turn: [1.45, 0, 0] }),
        part(new THREE.ConeGeometry(0.07, 0.24, 4), '#dfe6ea', { at: [0.27, 0.95, -1.25], turn: [-1.65, 0, 0] }),
      ]),
    stoker: () =>
      sailor('#2f8f86', '#1d5c5a', [
        part(ball(0.18, 8, 6), '#2b3a44', { at: [0, 1.02, 0] }),
        part(tube(0.17, 0.17, 0.5, 9), '#c96a2b', { at: [0, 0.66, 0.29] }),
        part(tube(0.175, 0.175, 0.05, 9), '#f0c26a', { at: [0, 0.78, 0.29] }),
        part(tube(0.05, 0.05, 0.3, 6), '#5b3a26', { at: [0.1, 1.02, 0.33] }),
        part(tube(0.11, 0.05, 0.5, 7), '#c9a24b', { at: [0.17, 0.62, -0.4], turn: [-1.57, 0, 0] }),
      ]),
    gunner: () =>
      sailor('#2d4674', '#e9e2cf', [
        part(tube(0.2, 0.17, 0.09, 8), '#f4f1e6', { at: [0, 1.12, 0] }),
        part(tube(0.17, 0.17, 0.06, 8), '#1d2c4a', { at: [0, 1.06, 0] }),
        part(tube(0.2, 0.13, 0.6, 9), '#b98a36', { at: [0.05, 0.98, -0.32], turn: [-0.9, 0, 0] }),
        part(tube(0.22, 0.22, 0.06, 9), '#e0b75c', { at: [0.05, 1.17, -0.55], turn: [-0.9, 0, 0] }),
      ]),
  };

  return Assets.each('sailor-', Object.fromEntries(Object.entries(CREW_PARTS).map(([id, parts]) => [id, () => merge(parts())])));
});
