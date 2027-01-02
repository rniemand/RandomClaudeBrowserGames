// Actors: helpers about the house. First made for Knock Knock. How to use it: ../README.md.
// Needs: scene.js, kits/knock-knock.js.
Assets.pack('actors/house-helpers', {
  'robot-vacuum': { title: 'Robot vacuum cleaner', tags: 'robot machine cleaner' },
  'woodpecker': { title: 'Woodpecker with a helmet', tags: 'bird animal' },
}, () => {
  const { group, stuff, bake, crate } = Assets.kit('knock-knock');

  // ---- helpers ----
  function vacuumModel() {
    const g = group();
    put(g, ROD, stuff(0xe6e6e2, 0.3), [0, 0.07, 0], [0.22, 0.09, 0.22]);
    put(g, ROD, stuff(0x2f3438, 0.4), [0, 0.118, 0], [0.13, 0.012, 0.13]);
    put(g, BALL, stuff(0x49c27a, 0.4, 0, 1.5), [0, 0.13, 0.1], [0.018]);
    put(g, ROD, stuff(0x2f3438, 0.6), [0, 0.03, 0], [0.2, 0.05, 0.2]);
    return bake(g);
  }
  // It clings to what is at -z.
  function peckerModel() {
    const g = group(), black = stuff(0x23262b, 0.8), white = stuff(0xe9e5da, 0.85);
    const body = group(g);
    put(body, BALL, black, [0, 0, 0.1], [0.07, 0.15, 0.075], [0.3, 0, 0]);
    put(body, BALL, white, [0, -0.01, 0.06], [0.055, 0.12, 0.06], [0.3, 0, 0]);
    for (const s of [-1, 1]) { put(body, BALL, black, [s * 0.055, -0.02, 0.12], [0.025, 0.13, 0.055], [0.3, 0, 0]); for (let i = 0; i < 3; i++) crate(body, white, [s * 0.078, -0.06 + i * 0.04, 0.12], [0.012, 0.012, 0.05]); }
    crate(body, black, [0, -0.2, 0.1], [0.05, 0.16, 0.02], [-0.35, 0, 0]);
    const head = group(g, 0, 0.15, 0.13);
    put(head, BALL, black, [0, 0, 0], [0.055, 0.055, 0.06]);
    put(head, BALL, stuff(0xb3261f, 0.8), [0, 0.035, 0.015], [0.042, 0.035, 0.06]);
    for (const s of [-1, 1]) { put(head, BALL, white, [s * 0.035, -0.008, -0.015], [0.022]); put(head, BALL, stuff(0x0b0b0c, 0.1), [s * 0.048, 0.004, -0.018], [0.01]); }
    put(head, SPIKE, stuff(0x6e675c, 0.4), [0, -0.005, -0.09], [0.016, 0.1, 0.016], [-Math.PI / 2, 0, 0]);
    bake(body);
    bake(head);
    return { group: g, head };
  }

  return {
    'robot-vacuum': vacuumModel,
    'woodpecker': peckerModel,
  };
});
