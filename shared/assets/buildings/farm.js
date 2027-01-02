// Buildings: a farm. First made for The Last Straw. How to use it: ../README.md.
// Needs: basics.js, random.js, textures.js, scene.js, kits/last-straw.js.
Assets.pack('buildings/farm', {
  'farm-barn': { title: 'Barn with open doors', tags: 'barn house', looks: { Small: [12, 4.5, 15], Large: [22, 5.5, 22, { open: 0.42 }] } },
  'farm-silo': { title: 'Silo', tags: 'tower' },
  'farm-windmill': { title: 'Windmill', tags: 'mill tower' },
  'gramophone': { title: 'Gramophone', tags: 'music' },
  'farm-fence': { title: 'Fence in a ring', tags: 'fence wood', looks: { Ring: [6] } },
}, () => {
  const { group, planks, plain, PI, TUBE, metal, RING, ROUND, TAPER, SOFT, bake, timber, spun } = Assets.kit('last-straw');

  function barnHouse(w, h, d, { open = 0.45 } = {}) {
    const g = group(), red = planks(0xb2402f, w / 2, 1), t = 0.25, side = planks(0xb2402f, d / 2, 1), white = plain(0xf2eadb), top = h * 0.62;
    const gable = new THREE.Shape([[-w / 2, h], [w / 2, h], [w * 0.3, h + top * 0.62], [0, h + top], [-w * 0.3, h + top * 0.62]].map(([x, y]) => new THREE.Vector2(x, y)));
    put(g, BOX, red, [0, h / 2, -d / 2], [w, h, t]);
    const door = w * open;
    for (const s of [-1, 1]) {
      put(g, BOX, side, [s * w / 2, h / 2, 0], [d, h, t], [0, PI / 2, 0]);
      put(g, BOX, red, [s * (w / 4 + door / 4), h / 2, d / 2], [(w - door) / 2, h, t]);
      put(g, BOX, white, [s * door / 2, h * 0.44, d / 2 + 0.05], [0.25, h * 0.88, t + 0.08]);
      put(g, BOX, white, [s * w / 2, h / 2, d / 2], [0.3, h, 0.35]);
      put(g, new THREE.ExtrudeGeometry(gable, { depth: t, bevelEnabled: false }), plain(0xb2402f), [0, 0, s * d / 2 - t / 2]);
      const slab = (x0, y0, x1, y1) => { const long = Math.hypot(x1 - x0, y1 - y0) + 0.15; put(g, BOX, planks(0x6b6258, d / 3, 1), [s * (x0 + x1) / 2, (y0 + y1) / 2, 0], [long, 0.2, d + 1], [0, 0, s * Math.atan2(y1 - y0, x1 - x0)]); };
      slab(w / 2 + 0.3, h - 0.2, w * 0.3, h + top * 0.66);
      slab(w * 0.3, h + top * 0.66, 0, h + top + 0.05);
    }
    put(g, BOX, red, [0, h * 0.94, d / 2], [door, h * 0.12, t]);
    put(g, BOX, white, [0, h * 0.88, d / 2 + 0.05], [door, 0.25, t + 0.08]);
    return g;
  }
  function silo() {
    const g = group();
    put(g, TUBE, metal(0xc3c8cb, 0.55), [0, 5, 0], [2, 10, 2]);
    for (let i = 1; i < 8; i++) put(g, RING, metal(0x9aa0a5, 0.5), [0, i * 1.25, 0], [2, 2, 0.5], [PI / 2, 0, 0]);
    put(g, ROUND, plain(0xb2402f), [0, 10, 0], [2.05, 1.5, 2.05]);
    return g;
  }
  function windmill() {
    const g = group(), arms = group();
    put(g, TAPER, plain(0xf3ead6), [0, 4.5, 0], [2.6, 9, 2.6]);
    put(g, SPIKE, planks(0x6b4a3a), [0, 10, 0], [2.3, 2, 2.3]);
    put(g, SOFT, planks(0x7a4b30), [0, 1.2, 2.45], [1.3, 2.4, 0.3]);
    for (const y of [4, 6.5]) put(g, SOFT, plain(0x3c5568, 0.2), [0, y, 2.45 - y * 0.09], [0.7, 0.9, 0.3]);
    bake(g);
    arms.position.set(0, 8.6, 2.4);
    for (let i = 0; i < 4; i++) { const a = group(); a.rotation.z = i * PI / 2; put(a, BOX, timber(0x8a6440), [0, 2.9, 0], [0.16, 5.8, 0.12]); put(a, BOX, plain(0xfaf3e2), [0.5, 3.6, 0], [0.9, 4, 0.04]); arms.add(a); }
    put(arms, ROUND, plain(0xb2402f), [0, 0, 0.1], [0.4]);
    bake(arms);
    g.add(arms);
    g.userData.arms = arms;
    return g;
  }
  function gramophone() {
    const g = group();
    put(g, SOFT, timber(0x8a5230), [0, 0.75, 0], [0.95, 0.35, 0.95]);
    put(g, TUBE, plain(0x1d1d20, 0.25), [0, 0.95, 0], [0.42, 0.03, 0.42]);
    put(g, TUBE, plain(0xd94a35), [0, 0.96, 0], [0.13, 0.03, 0.13]);
    put(g, TUBE, timber(0x6b4a2e), [0, 0.3, 0], [0.6, 0.6, 0.6]);
    const horn = spun([[0.05, 0], [0.08, 0.5], [0.2, 0.85], [0.55, 1.1]], keep('horn', () => standard({ color: 0xe7b93e, metalness: 0.9, roughness: 0.25, side: THREE.DoubleSide })));
    horn.position.set(-0.35, 0.95, -0.35);
    horn.rotation.set(0.75, 0.4, 0);
    g.add(horn);
    return g;
  }
  const post = (g, x, z, h = 1.1) => put(g, BOX, timber(0x9c8364), [x, h / 2, z], [0.14, h, 0.14]);
  // A fence round the edge of the place, with a gap for the view here and there.
  function fence(r) {
    const g = group(), n = Math.max(12, Math.round(r * 2 * PI / 2.6));
    for (let i = 0; i < n; i++) {
      const a = i / n * 2 * PI, b = (i + 1) / n * 2 * PI, [x0, z0, x1, z1] = [Math.cos(a) * r, Math.sin(a) * r, Math.cos(b) * r, Math.sin(b) * r];
      post(g, x0, z0);
      for (const y of [0.45, 0.88]) put(g, BOX, timber(0xab9270), [(x0 + x1) / 2, y, (z0 + z1) / 2], [Math.hypot(x1 - x0, z1 - z0), 0.1, 0.05], [0, -Math.atan2(z1 - z0, x1 - x0), 0]);
    }
    return g;
  }

  return {
    'farm-barn': barnHouse,
    'farm-silo': silo,
    'farm-windmill': windmill,
    'gramophone': gramophone,
    'farm-fence': fence,
  };
});
