// Nature: what grows and crawls about a mouse, in mouse metres: toadstools, a flower, an ant, and the paws and hat of the mouse. First made for Rubble and Squeak. How to use it: ../README.md.
// Needs: basics.js, random.js, textures.js, scene.js, kits/rubble-and-squeak.js.
Assets.pack('nature/mouse-garden', {
  'tall-toadstool': { title: 'Spotted toadstool', tags: 'mushroom plant garden', looks: { Small: [1.5], Tall: [3.4] } },
  'garden-daisy': { title: 'Head of a flower, its petals to be tinted', tags: 'plant garden' },
  'tiny-ant': { title: 'Ant', tags: 'insect animal' },
  'mouse-paw': { title: 'Paw of a mouse, palm up', tags: 'hand animal first person' },
  'mouse-hat': { title: 'Hat for a mouse', tags: 'clothes' },
}, () => {
  const { matter, tint, metric, placed, DOT } = Assets.kit('rubble-and-squeak');
  const skins = once(() => {
    const cap = lathe([[0, 0.9], [0.5, 0.82], [0.95, 0.45], [1.08, 0.08], [0.95, 0], [0.2, 0.1]], 26), foot = matter({ color: 0xeee3cc, roughness: 0.8 }), red = matter({ color: 0xc23a2c, roughness: 0.35, side: THREE.DoubleSide }), spot = matter({ color: 0xf6efe0 });
    return { cap, foot, red, spot };
  });

  function toadstool(h) {
    const g = new THREE.Group(), { cap, foot, red, spot } = skins();
    put(g, ROD, foot, [0, h / 2, 0], [h * 0.13, h, h * 0.13]);
    put(g, cap, red, [0, h * 0.86, 0], [h * 0.52]);
    for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.25 + i * 0.08; put(g, BALL, spot, [Math.sin(a) * r * h * 0.52, h * 0.86 + (0.9 - r * r * 0.75) * h * 0.51, Math.cos(a) * r * h * 0.52], [h * 0.045, h * 0.018, h * 0.045]); }
    return g;
  }
  function daisy() {
    const petals = [], petal = new THREE.SphereGeometry(1, 5, 3);
    for (let i = 0; i < 18; i++) petals.push(tint(placed(petal, [Math.sin(i * 0.349) * 0.62, 0.02, Math.cos(i * 0.349) * 0.62], [0, i * 0.349, 0], [0.13, 0.025, 0.42]), 0xffffff));
    petals.push(tint(placed(DOT, [0, 0.04, 0], [], [0.27, 0.13, 0.27]), 0xf0b020));
    return THREE.mergeGeometries(petals);
  }
  function paw() {
    const g = new THREE.Group(), furry = matter({ color: 0xa98262, roughness: 0.95 }), pad = matter({ color: 0xe7a79a, roughness: 0.6 });
    put(g, BALL, furry, [0, 0, 0.16], [0.055, 0.05, 0.2]);
    put(g, BALL, pad, [0, 0.005, -0.04], [0.06, 0.035, 0.065]);
    for (let i = -1; i <= 1; i++) put(g, BALL, pad, [i * 0.036, 0.012, -0.1], [0.017, 0.017, 0.035]);
    return g;
  }

  return {
    'tall-toadstool': toadstool, 'garden-daisy': daisy, 'mouse-paw': paw,
    'tiny-ant': () => THREE.mergeGeometries([[0, 0, 0.06, 0.05], [0, 0.01, 0, 0.035], [0, 0, -0.08, 0.06]].map(([x, y, z, r]) => placed(BALL, [x, y, z], [], [r, r * 0.8, r * 1.25]))),
    'mouse-hat': () => tint(metric(lathe([[0.22, 0], [0.22, 0.02], [0.16, 0.03], [0.145, 0.1], [0.09, 0.15], [0, 0.165]], 16).toNonIndexed()), 0xd8452f),
  };
});
