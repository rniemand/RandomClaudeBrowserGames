// Actors: who works in the harbour. First made for Deadweight. How to use it: ../README.md.
// Needs: scene.js, kits/deadweight.js.
Assets.pack('actors/harbour-birds', {
  'crane-driver': { title: 'Crane driver, who is a crane', tags: 'bird animal crane' },
}, () => {
  const { PAINT } = Assets.kit('deadweight');

  function buildDriver() {
    const g = new THREE.Group();
    for (const x of [-0.12, 0.12]) put(g, ROD, PAINT.ink, [x, 0.35, 0], [0.03, 0.7, 0.03]);
    put(g, BALL, PAINT.white, [0, 0.95, 0], [0.46, 0.32, 0.3], [0, 0, 0.2]);
    put(g, SPIKE, PAINT.ink, [-0.5, 0.86, 0], [0.16, 0.5, 0.12], [0, 0, 1.75]);
    const neck = new THREE.Group();
    neck.position.set(0.34, 1.1, 0);
    put(neck, ROD, PAINT.ink, [0.06, 0.38, 0], [0.07, 0.8, 0.07], [0, 0, -0.12]);
    put(neck, BALL, PAINT.white, [0.13, 0.84, 0], [0.17]);
    put(neck, BALL, PAINT.rhubarb, [0.12, 0.95, 0], [0.12, 0.08, 0.12]);
    put(neck, SPIKE, PAINT.brass, [0.47, 0.8, 0], [0.05, 0.5, 0.05], [0, 0, -1.65]);
    for (const z of [-0.14, 0.14]) put(neck, BALL, PAINT.ink, [0.2, 0.88, z], [0.035]);
    g.add(neck);
    g.neck = neck;
    return g;
  }

  return {
    'crane-driver': buildDriver,
  };
});
