// Actors: a child in a winter coat. First made for Snow Problem. How to use it: ../README.md.
// Needs: basics.js, scene.js, kits/snow-problem.js.
Assets.pack('actors/snow-kids', {
  'snow-kid': { title: 'Child in a winter coat', tags: 'person child winter', looks: { Standing: [0xd8432f, [[-0.2, 0.7, -0.4], [0.2, 0.7, -0.4]]], Sitting: [0x2f6fb0, [[-0.2, 0.7, -0.4], [0.2, 0.7, -0.4]], true] } },
}, () => {
  const { group, cloth, rubber, strut, FAT, bake, RING, glass } = Assets.kit('snow-problem');

  // `hands` is where they hold something: [x, y, z] for the left and the right. `sit` bends the knees.
  function kidModel(color, hands, sit = false) {
    const g = group(), coat = cloth(color), dark = cloth(0x252c38), boot = rubber(0x3a2f28), fur = cloth(0xd9cfbd);
    const legs = [-1, 1].map(s => {
      const leg = group(g, s * 0.1, 0.5, 0);
      strut(leg, dark, [0, 0, 0], [0, -0.28, 0], 0.085, FAT);
      put(leg, BALL, boot, [0, -0.42, -0.05], [0.085, 0.08, 0.14]);
      put(leg, ROD, boot, [0, -0.34, 0.005], [0.088, 0.14, 0.088]);
      if (sit) leg.rotation.x = 1.25;
      bake(leg);
      return leg;
    });
    const body = group(g);
    put(body, lathe([[0, 0.42], [0.19, 0.43], [0.205, 0.5], [0.19, 0.7], [0.175, 0.86], [0.12, 0.96], [0, 0.98]], 20), coat);
    put(body, RING, cloth(0x2a2f38), [0, 0.455, 0], [0.195, 0.195, 0.22], [Math.PI / 2, 0, 0]);
    put(body, RING, cloth(0xd8b23c), [0, 0.965, -0.02], [0.105, 0.105, 0.36], [Math.PI / 2, 0, 0]);
    put(body, BALL, coat, [0, 1.12, 0.02], [0.155, 0.17, 0.16]);
    put(body, RING, fur, [0, 1.11, -0.085], [0.108, 0.125, 0.2]);
    put(body, BALL, dark, [0, 1.11, -0.06], [0.1, 0.115, 0.07]);
    put(body, BALL, glass(), [0, 1.135, -0.1], [0.085, 0.04, 0.05]);
    const arms = group(g), mitt = cloth(0x7a2b27);
    hands.forEach((h, i) => {
      const s = i ? 1 : -1, shoulder = [s * 0.19, 0.86, 0], elbow = [mix(shoulder[0], h[0], 0.5) + s * 0.08, mix(shoulder[1], h[1], 0.5) - 0.07, mix(0, h[2], 0.5) + 0.06];
      strut(arms, coat, shoulder, elbow, 0.062, FAT);
      strut(arms, coat, elbow, mix3(elbow, h, 0.82), 0.055, FAT);
      put(arms, BALL, mitt, h, [0.052, 0.05, 0.06]);
    });
    bake(body);
    bake(arms);
    return { group: g, legs, arms, body };
  }
  const mix3 = (a, b, k) => a.map((v, i) => mix(v, b[i], k));

  return {
    'snow-kid': kidModel,
  };
});
