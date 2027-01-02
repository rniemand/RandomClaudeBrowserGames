// Vehicles: what to push or carry scrap in, and a scrap lorry. { group, and the parts that move }. First made for Can Do. How to use it: ../README.md.
// Needs: scene.js, kits/can-do.js, actors/can-helpers.js.
Assets.pack('vehicles/can-carriers', {
  'can-carrier': { title: 'Things to carry with, from a bag to black holes', tags: 'bag wheelbarrow trolley bathtub skip cart', looks: { 'Carrier bag': [1], 'Two bags': [2], 'Lots of bags': [3], 'Wheelbarrow': [4], 'Shopping trolley': [5], 'Wheelie bin': [6], 'Bathtub on wheels': [7], 'Skip on wheels': [8], 'Shrinking bag': [9], 'Black hole in a bucket': [10], 'Two black holes': [11] } },
  'scrap-truck': { title: 'Scrap lorry with a magpie', tags: 'truck lorry car' },
}, () => {
  const { group, worn, DARK, steel, wheelAt, plain, hose, fix, bake, RING, zinc, lamp, strut, rubber, chrome, rusty, timber, slab,
    glass, sign, bolts, PERCH } = Assets.kit('can-do');
  const magpieModel = Assets.maker('magpie');

  const TUB = new THREE.CylinderGeometry(1, 0.8, 1, 28, 1, true);

  // A thin plastic bag that sags, open at the top.
  const BAG = (() => {
    const g = lathe([[0, -0.5], [0.6, -0.49], [0.92, -0.38], [1.02, -0.12], [0.95, 0.2], [0.84, 0.5]], 26), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), k = 1 + Math.sin(a * 5 + y * 7) * 0.045 + Math.sin(a * 11 - y * 5) * 0.03;
      p.setXYZ(i, x * k, y + Math.sin(a * 4) * 0.02 * (y + 0.5), z * k);
    }
    g.computeVertexNormals();
    return g;
  })();
  // `at` is the middle of the cans in it and `r` how far they spread. `held` ones hang from the hands, others roll in front.
  function carryModel(level) {
    const g = group(), dark = worn(DARK), metal = steel(0xa9adb1, 0.45);
    const wheel = (x, z, r = 0.14) => wheelAt(g, x, r, z, r, r * 0.55);
    const bag = (x, color, s = 1) => {
      const m = plain(color, { roughness: 0.38, both: true });
      put(g, BAG, m, [x, -0.3 * s, 0], [0.19 * s, 0.42 * s, 0.13 * s]);
      for (const z of [-0.09, 0.09]) hose(g, m, [[x - 0.09 * s, -0.12 * s, z * s], [x - 0.06 * s, 0.01, z * s * 0.4], [x + 0.06 * s, 0.01, z * s * 0.4], [x + 0.09 * s, -0.12 * s, z * s]], 0.0045);
    };
    const box = (m, w, h, d, y, lean = 0.1) => {
      fix(g, BOX, m, [0, y, 0], [w, 0.03, d]);
      for (const x of [-1, 1]) fix(g, BOX, m, [x * (w / 2 + h * lean / 2), y + h / 2, 0], [0.028, h, d + h * lean], [0, 0, -x * lean]), fix(g, BOX, m, [x * (w / 2 + h * lean), y + h, 0], [0.06, 0.03, d + h * lean * 2 + 0.05]);
      for (const z of [-1, 1]) fix(g, BOX, m, [0, y + h / 2, z * (d / 2 + h * lean / 2)], [w + h * lean, h, 0.028], [z * lean, 0, 0]), fix(g, BOX, m, [0, y + h, z * (d / 2 + h * lean)], [w + h * lean * 2 + 0.05, 0.03, 0.06]);
    };
    const out = more => (bake(g), { group: g, ...more });
    if (level === 0) return out({ held: true, at: [0, -0.02, 0], r: 0.13 });
    if (level === 1) return bag(0.2, 0xc9cbca), out({ held: true, at: [0.2, -0.13, 0], r: 0.075 });
    if (level === 2) return bag(-0.3, 0x47607a), bag(0.3, 0xc9cbca), out({ held: true, at: [0.3, -0.13, 0], r: 0.075, twin: true });
    if (level === 3) {
      [[-0.42, 0x4d6b57], [-0.24, 0xc9cbca], [0.24, 0x47607a], [0.42, 0x2a2b2e]].forEach(([x, c]) => bag(x, c, 1.1));
      return out({ held: true, at: [0.3, -0.12, 0], r: 0.12, twin: true });
    }
    if (level >= 9) {
      const rings = [];
      for (const x of level === 11 ? [-0.27, 0.27] : [0]) {
        if (level === 9) {
          put(g, BAG, plain(0x4a3a2a, { roughness: 0.75, both: true }), [x, -0.22, 0], [0.21, 0.4, 0.17]);
          put(g, RING, plain(0x2e241a, { roughness: 0.7 }), [x, -0.03, 0], [0.18, 0.145, 0.12], [Math.PI / 2, 0, 0]);
        } else {
          put(g, TUB, zinc(0xd5d8da), [x, -0.24, 0], [0.22, 0.3, 0.22]);
          put(g, RING, metal, [x, -0.09, 0], [0.22, 0.22, 0.07], [Math.PI / 2, 0, 0]);
          put(g, ROD, new THREE.MeshBasicMaterial({ color: 0 }), [x, -0.1, 0], [0.214, 0.002, 0.214]);
          // Light going round the edge, slowly drawn in.
          const ring = group(g, x, -0.085, 0);
          put(ring, new THREE.TorusGeometry(0.175, 0.012, 6, 40, 4.9), lamp(0xffb36b, 1.6), [0, 0, 0], [1, 1, 0.4], [Math.PI / 2, 0, 0]);
          put(ring, new THREE.TorusGeometry(0.13, 0.007, 6, 40, 3.8), lamp(0x9fc4ff, 1.2), [0, 0.012, 0], [1, 1, 0.4], [Math.PI / 2, 0, 1]);
          rings.push(ring);
        }
      }
      return out({ held: true, at: [0, 0, 0], r: 0.1, hole: true, rings });
    }
    if (level === 4) {
      box(worn(0x2f5a45), 0.56, 0.28, 0.72, 0.38, 0.16);
      wheelAt(g, 0, 0.2, -0.56, 0.2, 0.1);
      for (const x of [-1, 1]) {
        strut(g, dark, [x * 0.12, 0.2, -0.56], [x * 0.24, 0.36, 0.1], 0.018);
        strut(g, dark, [x * 0.24, 0.36, 0.1], [x * 0.29, 0.56, 0.95], 0.018);
        strut(g, rubber(), [x * 0.288, 0.55, 0.92], [x * 0.3, 0.59, 1.1], 0.026);
        strut(g, dark, [x * 0.25, 0.38, 0.2], [x * 0.25, 0.02, 0.34], 0.016);
      }
      return out({ at: [0, 0.5, 0], r: 0.25, hold: [0.58, 1.04, 0.298] });
    }
    if (level === 5) {
      const wire = (a, b, r = 0.005) => strut(g, chrome(), a, b, r);
      for (let i = 0; i < 6; i++) { const y = 0.5 + i * 0.085; for (const x of [-0.33, 0.33]) wire([x, y, -0.48], [x, y, 0.48]); for (const z of [-0.48, 0.48]) wire([-0.33, y, z], [0.33, y, z]); }
      for (let i = 0; i < 13; i++) for (const x of [-0.33, 0.33]) wire([x, 0.5, -0.48 + i * 0.08], [x, 0.93, -0.48 + i * 0.08]);
      for (let i = 0; i < 9; i++) for (const z of [-0.48, 0.48]) wire([-0.32 + i * 0.08, 0.5, z], [-0.32 + i * 0.08, 0.93, z]);
      for (let i = 0; i < 9; i++) wire([-0.32 + i * 0.08, 0.5, -0.48], [-0.32 + i * 0.08, 0.5, 0.48]);
      for (const x of [-0.33, 0.33]) { wire([x, 0.94, -0.48], [x, 0.94, 0.48], 0.011); wire([x, 0.94, 0.48], [x, 1.02, 0.6], 0.012); }
      for (const z of [-0.48, 0.48]) wire([-0.33, 0.94, z], [0.33, 0.94, z], 0.011);
      strut(g, plain(0x8d1f1b), [-0.33, 1.02, 0.6], [0.33, 1.02, 0.6], 0.018);
      for (const x of [-0.26, 0.26]) {
        strut(g, metal, [x, 0.17, -0.42], [x, 0.22, 0.42], 0.014);
        strut(g, metal, [x, 0.22, 0.42], [x * 1.2, 0.5, 0.3], 0.014);
        strut(g, metal, [x, 0.17, -0.42], [x * 1.2, 0.5, -0.4], 0.014);
        for (const z of [-0.4, 0.4]) wheel(x, z, 0.07);
      }
      return out({ at: [0, 0.6, 0], r: 0.27, hold: [1.02, 0.6, 0.22] });
    }
    if (level === 6) {
      const m = plain(0x2b4233, { roughness: 0.62 });
      box(m, 0.56, 0.85, 0.6, 0.16, 0.055);
      for (const x of [-0.2, 0, 0.2]) fix(g, BOX, m, [x, 0.55, 0.335], [0.03, 0.7, 0.03], [0.055, 0, 0]);
      wheel(-0.27, 0.3);
      wheel(0.27, 0.3);
      strut(g, m, [-0.28, 1.04, 0.44], [0.28, 1.04, 0.44], 0.02);
      for (const x of [-0.28, 0.28]) strut(g, m, [x, 1.0, 0.34], [x, 1.04, 0.44], 0.02);
      return out({ at: [0, 0.8, 0], r: 0.24, hold: [1.04, 0.44, 0.19] });
    }
    if (level === 7) {
      const enamel = plain(0xe4e2da, { roughness: 0.16, both: true });
      put(g, lathe([[0, 0.25], [0.55, 0.26], [0.8, 0.34], [0.93, 0.55], [1, 0.78], [1.06, 0.8], [1.07, 0.775], [1.02, 0.75]], 36), enamel, [0, 0, 0], [0.42, 1, 0.72]);
      strut(g, chrome(), [0, 0.6, -0.72], [0, 1.02, -0.72], 0.02);
      hose(g, chrome(), [[0, 1, -0.72], [0, 1.1, -0.69], [0, 1.1, -0.58], [0, 1.03, -0.55]], 0.018);
      for (const x of [-0.08, 0.08]) strut(g, chrome(), [x, 0.93, -0.72], [x * 1.8, 0.93, -0.72], 0.014);
      fix(g, BOX, rusty(), [0, 0.24, 0], [0.5, 0.05, 1.05]);
      for (const x of [-0.27, 0.27]) for (const z of [-0.42, 0.42]) wheel(x, z, 0.12);
      return out({ at: [0, 0.55, 0], r: 0.27, hold: [0.79, 0.73, 0.16] });
    }
    box(worn(0x9a7a22), 0.86, 0.6, 1, 0.26, 0.12);
    for (const x of [-0.4, 0.4]) for (const z of [-0.42, 0.42]) wheel(x, z, 0.13);
    for (const x of [-1, 1]) for (const z of [-0.3, 0, 0.3]) fix(g, BOX, worn(0x9a7a22), [x * 0.5, 0.56, z], [0.035, 0.56, 0.06], [0, 0, -x * 0.12]);
    strut(g, dark, [-0.4, 0.95, 0.62], [0.4, 0.95, 0.62], 0.02);
    for (const x of [-0.4, 0.4]) strut(g, dark, [x, 0.84, 0.56], [x, 0.95, 0.62], 0.02);
    return out({ at: [0, 0.62, 0], r: 0.36, hold: [0.95, 0.62, 0.26] });
  }

  // A mudguard: part of a hoop, 1 wide.
  const ARCH = new THREE.CylinderGeometry(1, 1, 1, 18, 1, true, Math.PI - 1.25, 2.5).rotateX(Math.PI / 2);
  function truckModel() {
    const g = group(), body = worn(0x35566b), dark = worn(DARK), black = plain(0x17191b, { roughness: 0.6 });
    // The bed faces +z, where the player stands. The cab is on the right.
    for (const z of [-0.38, 0.38]) fix(g, BOX, dark, [0, 0.6, z], [3.5, 0.14, 0.09]);
    for (let i = 0; i < 6; i++) fix(g, BOX, timber(i % 2 ? 0x9c8b78 : 0x8d7d6b), [-0.6, 0.75, -0.7 + i * 0.28], [2.36, 0.05, 0.27]);
    fix(g, BOX, dark, [-0.6, 0.7, 0], [2.4, 0.06, 1.72]);
    for (const x of [-1.4, -0.6, 0.2]) fix(g, BOX, dark, [x, 0.66, 0], [0.07, 0.07, 1.6]);
    const side = (x, y, z, w, h, turned) => {
      fix(g, BOX, body, [x, y, z], turned ? [0.045, h, w] : [w, h, 0.045]);
      for (const e of [-1, 1]) fix(g, BOX, body, turned ? [x, y + e * h / 2, z] : [x, y + e * h / 2, z], turned ? [0.075, 0.04, w] : [w, 0.04, 0.075]);
      for (let i = 0; i < 5; i++) { const o = (i / 4 - 0.5) * (w - 0.08); fix(g, BOX, body, turned ? [x, y, z + o] : [x + o, y, z], turned ? [0.075, h, 0.05] : [0.05, h, 0.075]); }
    };
    side(-0.6, 1.02, -0.84, 2.4, 0.5);
    side(-1.79, 1.02, 0, 1.7, 0.5, true);
    side(0.58, 1.12, 0, 1.7, 0.7, true);
    side(-0.6, 0.87, 0.84, 2.4, 0.2);
    // The cab, seen from the side.
    put(g, slab([[0.68, 0.62], [0.68, 2.2], [0.76, 2.28], [1.46, 2.28], [1.56, 2.2], [1.84, 1.45], [1.95, 1.32], [1.97, 0.62]], 1.7, 0.045), body);
    for (const z of [-1, 1]) {
      put(g, slab([[0.86, 1.46], [0.86, 2.08], [1.44, 2.08], [1.67, 1.46]], 0.03, 0.008), glass(), [0, 0, z * 0.848]);
      fix(g, BOX, black, [1.25, 1.38, z * 0.856], [0.9, 0.02, 0.015]);
      for (const x of [0.78, 1.72]) fix(g, BOX, black, [x, 1.05, z * 0.853], [0.012, 0.78, 0.012]);
      fix(g, BOX, chrome(), [0.92, 1.28, z * 0.875], [0.13, 0.025, 0.025]);
      strut(g, black, [1.72, 1.5, z * 0.84], [1.8, 1.62, z * 1.02], 0.014);
      fix(g, BOX, black, [1.8, 1.72, z * 1.03], [0.05, 0.28, 0.15]);
      fix(g, ROD, chrome(), [1.985, 0.98, z * 0.6], [0.125, 0.05, 0.125], [0, 0, Math.PI / 2]);
      fix(g, ROD, lamp(0xf3efe0, 0.25), [2.008, 0.98, z * 0.6], [0.105, 0.03, 0.105], [0, 0, Math.PI / 2]);
      fix(g, BOX, lamp(0xd9780f, 0.3), [1.985, 0.98, z * 0.78], [0.03, 0.12, 0.07]);
    }
    put(g, slab([[-0.62, -0.31], [-0.62, 0.31], [0.62, 0.31], [0.62, -0.31]], 0.03, 0.008), glass(), [1.728, 1.79, 0], [1], [0, Math.PI / 2, 0]).rotation.set(0, Math.PI / 2, 0);
    g.children.at(-1).rotateX(-0.36);
    fix(g, BOX, black, [1.975, 0.98, 0], [0.03, 0.3, 0.86]);
    for (let i = 0; i < 5; i++) fix(g, BOX, steel(0x7f8387), [1.992, 0.86 + i * 0.06, 0], [0.02, 0.018, 0.84]);
    fix(g, BOX, steel(0x7f8387), [2.02, 0.6, 0], [0.12, 0.18, 1.74]);
    const plate = sign(['CR4 NNN'], 0.4, 0.1, '#d8d6cc', '#1a1a1a');
    plate.position.set(2.09, 0.6, 0);
    plate.rotation.y = Math.PI / 2;
    g.add(plate);
    for (const x of [-1.1, 1.3]) for (const z of [-0.74, 0.74]) {
      wheelAt(g, x, 0.42, z, 0.42, 0.26, [z > 0 ? Math.PI / 2 : -Math.PI / 2, 0, 0], steel(0x9a9c9c));
      bolts(g, Array.from({ length: 6 }, (_, i) => [x + Math.cos(i * 1.047) * 0.09, 0.42 + Math.sin(i * 1.047) * 0.09, z + Math.sign(z) * -0.018]), 0.014);
      put(g, ARCH, plain(0x17191b, { roughness: 0.6, both: true }), [x, 0.42, z * 1.02], [0.5, 0.5, 0.3]);
    }
    fix(g, ROD, dark, [0.1, 0.5, 0.62], [0.17, 0.6, 0.17], [0, 0, Math.PI / 2]);
    const board = sign(['CASH', 'FOR CANS'], 2.1, 0.95, '#c8b98f', '#23211c');
    board.position.set(-0.6, 2.1, -0.8);
    g.add(board);
    fix(g, BOX, timber(0x8d7d6b), [-0.6, 2.1, -0.835], [2.16, 1.01, 0.04]);
    for (const x of [-1.5, 0.3]) fix(g, BOX, dark, [x, 1.6, -0.88], [0.05, 2, 0.05]);
    const bird = magpieModel();
    bird.group.position.set(-0.6, PERCH, -0.82);
    g.add(bird.group);
    bake(g);
    return { group: g, bird };
  }

  return {
    'can-carrier': carryModel,
    'scrap-truck': truckModel,
  };
});
