// Scenery: a garden after a storm, as big as a beetle sees it. Ledges hang from y = 0 with their top there, and go `w` along x. All else stands on y = 0. First made for Undergrowth. How to use it: ../README.md.
// Needs: basics.js, random.js, scene.js.
Assets.pack('scenery/storm-garden', {
  'storm-lamp': { title: 'Glowing bellflower lamp. { group, bell, light }', tags: 'light flower lantern checkpoint' },
  'storm-house': { title: 'House in an upturned flower pot', tags: 'home pot door window' },
  'storm-leaf': { title: 'Big leaf to stand on', tags: 'platform ledge plant', looks: { Short: [3], Long: [5] } },
  'storm-pad': { title: 'Lily pad', tags: 'water lily pond platform leaf', looks: { Plain: [3], Flower: [3, true] } },
  'storm-shelf': { title: 'Shelf of bracket fungus', tags: 'mushroom platform ledge tree', looks: { Short: [3], Long: [5] } },
  'storm-root': { title: 'Root to stand on', tags: 'platform ledge wood', looks: { Short: [2], Long: [4] } },
  'storm-basket': { title: 'Hanging basket', tags: 'platform ledge plant greenhouse', looks: { One: [4] } },
  'storm-sunflower': { title: 'Head of a sunflower, face to the front', tags: 'flower yellow big' },
  'storm-cap': { title: 'Springy toadstool', tags: 'mushroom bounce trampoline' },
  'storm-thorns': { title: 'Brambles', tags: 'thorn spike danger', looks: { One: [3, 1] } },
  'storm-cactus': { title: 'Row of little cactuses', tags: 'thorn spike danger plant', looks: { One: [3, 1] } },
  'storm-bulrush': { title: 'Head of a bulrush', tags: 'reed cattail pond' },
  'storm-glow-shrooms': { title: 'Glowing mushrooms', tags: 'fungus light cave', looks: { Blue: [0x6fd8ff, 1], Pink: [0xff9be0, 2] } },
  'storm-crystals': { title: 'Crystals', tags: 'gem stone cave', looks: { Amber: [0xffb84a, 1], Violet: [0xb18aff, 2] } },
  'storm-fern': { title: 'Fern', tags: 'plant leaf', looks: { One: [1], Two: [2] } },
  'storm-heater': { title: 'Warm pipe with a grille', tags: 'heater greenhouse metal' },
  'storm-lens': { title: 'Lost reading glass', tags: 'lens monocle glass' },
  'storm-buried': { title: 'Toy lost in the earth long ago', tags: 'toy fossil buried old', looks: { Marble: ['marble'], Soldier: ['robot'], Spoon: ['spoon'], Key: ['key'], Shell: ['ammonite'], Bone: ['bone'] } },
}, () => {
  const all = (parts, options) => { const g = new THREE.Group(); g.add(Object.assign(new THREE.Mesh(THREE.mergeGeometries(parts), skin(options)), { castShadow: true, receiveShadow: true })); return g; };
  const skins = {}, skin = (glow = 0) => (skins[glow] ??= new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, ...(glow && { emissive: 0xffffff, emissiveIntensity: glow }) }));
  const petal = once(() => new THREE.SphereGeometry(1, 10, 6)), ring = (r, t) => new THREE.TorusGeometry(r, t, 7, 22);
  // A flat shape from an outline, thin, lying in x and z, bent down at its rim.
  const blade = (w, d, color, { bend = 0.18, notch = 0, rim = 0 } = {}) => {
    const g = new THREE.CircleGeometry(1, 40, notch, Math.PI * 2 - notch * 2), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getY(i), r = x * x + z * z; p.setXYZ(i, x * w, -bend * r + rim * (r > 0.9 ? 1 : 0), z * d); }
    g.computeVertexNormals();
    return part(g, color);
  };

  function lamp() {
    const group = new THREE.Group(), green = paint(0x4d8f4a), bell = new THREE.Group();
    for (let i = 0; i < 9; i++) { const a = i / 8 * 2.5; put(group, BALL, green, [0.42 - Math.cos(a) * 0.42 - 0.42, 1.25 + Math.sin(a) * 0.42, 0], [0.05]); }
    put(group, ROD, green, [-0.42, 0.62, 0], [0.05, 1.26, 0.05]);
    for (const s of [-1, 1]) put(group, petal(), green, [-0.42 + s * 0.24, 0.24, 0.06], [0.3, 0.05, 0.11], [0, 0, s * 0.75]);
    bell.position.set(0.32, 1.42, 0);
    const light = new THREE.MeshLambertMaterial({ color: 0xffd98a, emissive: 0xffb640, emissiveIntensity: 0.15, side: THREE.DoubleSide });
    put(bell, lathe([[0.02, 0], [0.13, -0.05], [0.2, -0.2], [0.23, -0.36], [0.31, -0.46]], 18), light);
    put(bell, BALL, light, [0, -0.36, 0], [0.1]);
    put(bell, BALL, green, [0, 0, 0], [0.1, 0.07, 0.1]);
    group.add(bell);
    return { group, bell, light };
  }
  function house() {
    const g = new THREE.Group(), clay = paint(0xcf7448), dark = paint(0xa8532f), wood = paint(0x4f8f8a), warm = paint(0xffd98a, { glow: 0.85 }), wall = lathe([[2.15, 0], [1.72, 2.6], [1.55, 2.62], [0, 2.66]], 40);
    put(g, wall, clay);
    put(g, lathe([[2.28, 0], [2.34, 0.05], [2.24, 0.62], [2.05, 0.66]], 40), dark);
    for (const [r, h, x, y, z, m] of [[0.56, 0.2, 0, 0.84, 2.28, wood], [0.07, 0.1, 0.34, 0.76, 2.42, warm]]) put(g, ROD, m, [x, y, z], [r, h, r], [Math.PI / 2 - 0.16, 0, 0]);
    put(g, BOX, wood, [0, 0.42, 2.3], [1.11, 0.84, 0.2], [-0.16, 0, 0]);
    put(g, new THREE.TorusGeometry(0.6, 0.07, 7, 16, Math.PI), dark, [0, 0.84, 2.34], [1], [-0.16, 0, 0]);
    for (const s of [-1, 1]) put(g, ROD, dark, [s * 0.6, 0.42, 2.4], [0.07, 0.86, 0.07], [-0.16, 0, 0]);
    for (const [x, y] of [[-1.05, 1.5], [1.05, 1.5]]) { const a = Math.atan2(x, 1.6); put(g, ROD, warm, [Math.sin(a) * 1.93, y, Math.cos(a) * 1.93], [0.3, 0.1, 0.3], [Math.PI / 2, 0, -a]); put(g, ring(0.32, 0.05), dark, [Math.sin(a) * 1.96, y, Math.cos(a) * 1.96], [1], [0, a, 0]); }
    put(g, ROD, paint(0x7a5236), [0.55, 3.05, -0.1], [0.17, 1, 0.17], [0, 0, -0.14]);
    put(g, lathe([[0, 0.34], [0.2, 0.28], [0.34, 0.06], [0.3, 0]], 16), paint(0x9a6a3c), [0.62, 3.52, -0.1]);
    for (let i = 0; i < 5; i++) put(g, petal(), paint(0x6faa4e), [-1.4 + i * 0.3, 2.62 - i * 0.05, 1.1 - (i % 2) * 0.3], [0.3, 0.06, 0.2], [0.5, i, 0.2]);
    return g;
  }
  const leaf = w => all([
    blade(w / 2 + 0.25, 0.95, 0x6fb84a), part(BOX, 0xa6d872, [0, -0.045, 0], [w * 0.92, 0.04, 0.07]),
    ...Array.from({ length: Math.ceil(w) * 2 }, (_, i) => { const x = (i - w + 0.5) * 0.48; return [-1, 1].map(s => part(BOX, 0x8cc95c, [x + 0.12, -0.05 - 0.05 * Math.abs(x) / w, s * 0.38], [0.03, 0.03, 0.72], [s * 0.1, s * 0.5, 0])); }).flat(),
    part(ROD, 0x5a9a42, [0, -0.5, -1.5], [0.07, 2.3, 0.07], [1.2, 0, 0]),
  ]);
  function pad(w, flower = false) {
    const parts = [blade(w / 2 + 0.1, 1.15, 0x3f9a63, { bend: 0.03, notch: 0.16, rim: 0.07 }), part(ROD, 0x2f7a50, [0, -0.13, 0], [w / 2 - 0.05, 0.14, 1])];
    for (let i = 0; i < 9; i++) { const a = 0.5 + i * 0.66; parts.push(part(BOX, 0x7cc98a, [Math.cos(a) * w * 0.22, 0.0, Math.sin(a) * 0.5], [w * 0.4, 0.02, 0.04], [0, -a, 0])); }
    if (flower) for (let k = 0; k < 2; k++) for (let i = 0; i < 9 - k * 2; i++) { const a = i / (9 - k * 2) * 6.283 + k; parts.push(part(petal(), k ? 0xffe3ef : 0xff9cc0, [-w * 0.3 + Math.cos(a) * (0.3 - k * 0.14), 0.2 + k * 0.12, -0.8 + Math.sin(a) * (0.3 - k * 0.14)], [0.24, 0.07, 0.11], [0, -a, 0.6 + k * 0.4])); }
    if (flower) parts.push(part(BALL, 0xffcf4a, [-w * 0.3, 0.33, -0.8], [0.12]));
    return all(parts);
  }
  const shelf = w => all([0, 1, 2, 3].flatMap(i => [part(lathe([[1, 0], [0.98, -0.07], [0.5, -0.28], [0, -0.34]], 26), [0xe9c48a, 0xc98a52, 0xa8643a, 0xf3e0bb][i], [0, -i * 0.012 - (i === 3 ? 0.06 : 0), 0], [(w / 2 + 0.15) * [1, 0.78, 0.5, 0.985][i], i === 3 ? 0.9 : 0.06, [1.05, 0.8, 0.5, 1.03][i]])]).concat(
    part(lathe([[0, 0], [1, 0]], 26), 0xd9a264, [0, 0, 0], [w / 2 + 0.1, 1, 1]), part(lathe([[0, 0], [1, 0]], 26), 0xb9773f, [0, 0.006, -0.2], [w / 2 - 0.3, 1, 0.66]), part(lathe([[0, 0], [1, 0]], 26), 0xe5bb80, [0, 0.012, -0.4], [w / 2 - 0.75, 1, 0.36])));
  function root(w) {
    const parts = [], chance = dice(w * 77), n = w * 4;
    for (let k = 0; k < 3; k++) for (let i = 0; i < n; i++) { const x = (i / (n - 1) - 0.5) * (w + 0.5); parts.push(part(BALL, k === 1 ? 0xa07850 : 0x84603f, [x, -0.16 - k * 0.03 + Math.sin(i * 0.7 + k * 2) * 0.03, (k - 1) * 0.5 + Math.sin(i * 0.5 + k) * 0.12], [0.22, 0.15, 0.26])); }
    for (let i = 0; i < w * 2; i++) parts.push(part(ROD, 0x84603f, [(chance.fraction() - 0.5) * w, -0.5, (chance.fraction() - 0.5) * 1.2], [0.018, 0.5 + chance.fraction() * 0.5, 0.018], [0.1, 0, (chance.fraction() - 0.5) * 0.5]));
    return all(parts);
  }
  function basket(w) {
    const parts = [part(lathe([[1, 0], [0.96, -0.3], [0.7, -0.62], [0, -0.74]], 22), 0x8a6238, [0, 0, 0], [w / 2 + 0.05, 1, 1.1]), part(lathe([[0, 0], [1, 0]], 22), 0x5b4030, [0, -0.02, 0], [w / 2, 1, 1.05])];
    for (const s of [-1, 1]) parts.push(part(ROD, 0xd8d2c0, [s * w * 0.26, 2.7, -0.4], [0.025, 5.6, 0.025], [0, 0, s * 0.17]));
    for (let i = 0; i < 14; i++) { const a = i * 0.449; parts.push(part(petal(), i % 3 ? 0x62a84e : 0x7fc062, [Math.cos(a) * (w / 2 + 0.05), -0.16 - (i % 4) * 0.13, Math.sin(a) * 1.1], [0.26, 0.2, 0.08], [0, -a + 1.57, 0.3])); }
    for (let i = 0; i < 6; i++) parts.push(part(BALL, [0xff6f8a, 0xffb347, 0xffffff][i % 3], [Math.cos(i * 1.05) * (w / 2 + 0.16), -0.12 - (i % 2) * 0.2, Math.sin(i * 1.05) * 1.18], [0.13]));
    return all(parts);
  }
  function sunflower() {
    const parts = [part(BALL, 0x7a4a24, [0, 0, 0.1], [2.1, 2.1, 0.5])];
    for (let i = 0; i < 90; i++) { const a = i * 2.39996, r = Math.sqrt(i / 90) * 1.9; parts.push(part(BALL, i % 2 ? 0x5a3418 : 0xa8692e, [Math.cos(a) * r, Math.sin(a) * r, 0.58 - r * r * 0.07], [0.12])); }
    for (let k = 0; k < 2; k++) for (let i = 0; i < 20; i++) { const a = (i + k / 2) / 20 * 6.2832; parts.push(part(petal(), k ? 0xffb81f : 0xffd535, [Math.cos(a) * (2.95 - k * 0.1), Math.sin(a) * (2.95 - k * 0.1), -k * 0.16], [1.25, 0.36, 0.08], [0, 0, a])); }
    return all(parts);
  }
  const cap = () => { const g = all([
    part(ROD, 0xf6e8d0, [0, 0.3, 0], [0.22, 0.62, 0.22]), part(lathe([[0.2, 0.42], [0.62, 0.5], [0.66, 0.6], [0.55, 0.8], [0.3, 0.95], [0, 1]], 26), 0xff7d5c),
    ...[[0, 1, 0.05, 0.13], [0.34, 0.9, 0.1, 0.1], [-0.33, 0.9, 0.16, 0.11], [0.12, 0.86, 0.42, 0.1], [-0.52, 0.72, -0.1, 0.08], [0.55, 0.7, -0.1, 0.08], [-0.2, 0.84, -0.42, 0.1]].map(([x, y, z, r]) => part(BALL, 0xfff6e6, [x, y - 0.02, z], [r, r * 0.45, r])),
  ]); return g; };
  function thorns(w, seed = 1) {
    const chance = dice(seed * 31 + w), parts = [], u = () => chance.fraction();
    for (let k = 0; k < w * 1.6; k++) {
      const x0 = -w / 2 + u() * w, z0 = (u() - 0.5) * 1.5, r = 0.5 + u() * 0.5, turn = (u() - 0.5) * 1.6, n = 11;
      for (let i = 0; i <= n; i++) { const a = i / n * Math.PI, x = x0 + Math.cos(a) * r * Math.cos(turn), z = z0 + Math.cos(a) * r * Math.sin(turn), y = Math.sin(a) * r * 0.85; parts.push(part(BALL, k % 2 ? 0x7c3f52 : 0x5f3446, [clamp(x, -w / 2, w / 2), y, z], [0.075, 0.075, 0.075])); if (i % 2) parts.push(part(SPIKE, 0xf0d9c0, [clamp(x, -w / 2, w / 2) + Math.cos(a) * 0.12, y + Math.sin(a) * 0.14, z], [0.045, 0.24, 0.045], [0, 0, a - Math.PI / 2])); }
    }
    return all(parts);
  }
  function cactus(w, seed = 1) {
    const chance = dice(seed * 17 + w), parts = [];
    for (let i = 0; i < w * 1.5; i++) {
      const x = -w / 2 + 0.35 + i * 0.66, z = (i % 2) * 0.7 - 0.3, h = 0.34 + chance.fraction() * 0.26;
      if (x > w / 2 - 0.1) break;
      parts.push(part(BALL, i % 2 ? 0x4f9a6a : 0x67b07a, [x, h * 0.9, z], [0.32, h, 0.32]));
      for (let k = 0; k < 22; k++) { const a = k * 2.4, t = k / 22 * 1.5, r = Math.cos(t - 0.3) * 0.32; parts.push(part(SPIKE, 0xfff4d8, [x + Math.cos(a) * r, h * 0.9 + Math.sin(t - 0.3) * h, z + Math.sin(a) * r], [0.014, 0.17, 0.014], [Math.sin(a) * (1.5 - t), 0, -Math.cos(a) * (1.5 - t)])); }
      if (i % 2) parts.push(part(BALL, 0xff6f9c, [x, h * 1.9, z], [0.13, 0.09, 0.13]));
    }
    return all(parts);
  }
  const bulrush = () => all([part(new THREE.CapsuleGeometry(0.42, 2, 6, 14), 0x7a4a2a, [0, 1.5, 0]), part(SPIKE, 0xc9b070, [0, 3.4, 0], [0.09, 1, 0.09])]);
  function shrooms(color, seed = 1) {
    const g = new THREE.Group(), chance = dice(seed * 13), stem = paint(0xe8e0f0), glow = new THREE.MeshLambertMaterial({ color, emissive: color, emissiveIntensity: 0.75 }), top = lathe([[1, 0], [0.9, 0.25], [0.5, 0.55], [0, 0.65]], 16);
    for (let i = 0; i < 5; i++) { const h = 0.3 + chance.fraction() * 0.75, x = (i - 2) * 0.32, z = (chance.fraction() - 0.5) * 0.6; put(g, ROD, stem, [x, h / 2, z], [0.05, h, 0.05]); put(g, top, glow, [x, h - 0.04, z], [0.14 + h * 0.18]); }
    return g;
  }
  function crystals(color, seed = 1) {
    const g = new THREE.Group(), chance = dice(seed * 19), glass = new THREE.MeshPhongMaterial({ color, emissive: color, emissiveIntensity: 0.35, flatShading: true, shininess: 90 }), six = new THREE.CylinderGeometry(0, 1, 1, 6), rod = new THREE.CylinderGeometry(1, 0.8, 1, 6);
    for (let i = 0; i < 6; i++) { const a = (i - 2.5) * 0.28, h = 0.5 + chance.fraction() * 0.8, r = 0.1 + chance.fraction() * 0.1, c = new THREE.Group(); put(c, rod, glass, [0, h / 2, 0], [r, h, r]); put(c, six, glass, [0, h + r, 0], [r, r * 2, r]); c.position.set((i - 2.5) * 0.17, 0, (chance.fraction() - 0.5) * 0.3); c.rotation.z = -a; g.add(c); }
    return g;
  }
  function fern(seed = 1) {
    const parts = [], chance = dice(seed * 23);
    for (let k = 0; k < 7; k++) {
      const a = k * 2.4, lean = 0.5 + chance.fraction() * 0.5, long = 1.5 + chance.fraction() * 0.9;
      for (let i = 1; i < 10; i++) { const t = i / 10, r = t * long * lean, y = long * (t - t * t * 0.45), s = (1 - t) * 0.42 + 0.06; for (const side of [-1, 1]) parts.push(part(petal(), i % 2 ? 0x4f9a52 : 0x62b060, [Math.cos(a) * r - Math.sin(a) * side * s * 0.6, y, Math.sin(a) * r + Math.cos(a) * side * s * 0.6], [0.07, 0.02, s * 0.62], [0, -a + side * 0.3, 0])); }
    }
    return all(parts);
  }
  const heater = () => all([part(BOX, 0x8b8f98, [0, 0.12, 0], [2.6, 0.24, 1.5]), ...[0, 1, 2, 3, 4, 5, 6].map(i => part(BOX, 0xff8a4a, [-1.05 + i * 0.35, 0.25, 0], [0.16, 0.03, 1.2])), part(ROD, 0xb8643c, [0, 0.16, -1], [0.2, 4.4, 0.2], [0, 0, Math.PI / 2])]);
  function lens() {
    const g = new THREE.Group(), gold = new THREE.MeshPhongMaterial({ color: 0xffcc4a, shininess: 80 });
    put(g, ring(0.3, 0.05), gold, [0, 0.45, 0]);
    put(g, ROD, paint(0xbfeaff, { clear: 0.5 }), [0, 0.45, 0], [0.29, 0.03, 0.29], [Math.PI / 2, 0, 0]);
    put(g, ROD, gold, [0.3, 0.13, 0], [0.035, 0.34, 0.035], [0, 0, 0.75]);
    return g;
  }
  const buried = kind => all({
    marble: () => [part(BALL, 0x5fb6d8, [0, 1.4, 0], [1.4]), part(petal(), 0xffe27a, [0, 1.4, 1.1], [0.35, 1, 0.35], [0, 0, 0.6]), part(petal(), 0xffffff, [-0.5, 2.1, 1.05], [0.25, 0.16, 0.1])],
    robot: () => [part(BOX, 0x9fb0b8, [0, 1.5, 0], [1.9, 2, 1]), part(BOX, 0xb8c6cc, [0, 3.1, 0], [1.4, 1, 0.9]), ...[-0.35, 0.35].map(x => part(ROD, 0xffd35a, [x, 3.2, 0.46], [0.2, 0.08, 0.2], [1.57, 0, 0])), part(BOX, 0x3a444a, [0, 2.8, 0.46], [0.7, 0.12, 0.05]), ...[0, 1, 2].map(i => part(ROD, [0xe2574c, 0xf2b53c, 0x5cb86a][i], [-0.5 + i * 0.5, 1.9, 0.52], [0.15, 0.08, 0.15], [1.57, 0, 0])), ...[-1, 1].map(s => part(ROD, 0x7f9098, [s * 1.25, 1.5, 0], [0.2, 1.7, 0.2], [0, 0, s * 0.35])), part(ROD, 0x7f9098, [0, 3.9, 0], [0.05, 0.7, 0.05]), part(BALL, 0xe2574c, [0, 4.3, 0], [0.17])],
    spoon: () => [part(petal(), 0xc9ced6, [0, 4.6, 0], [0.95, 1.35, 0.16]), part(petal(), 0x9aa2ae, [0, 4.6, 0.1], [0.72, 1.08, 0.1]), part(ROD, 0xc9ced6, [0, 1.8, 0], [0.16, 3.8, 0.1]), part(petal(), 0xc9ced6, [0, 0.1, 0], [0.34, 0.55, 0.12])],
    key: () => [part(ring(0.9, 0.24), 0xc9973f, [0, 4, 0]), part(ROD, 0xc9973f, [0, 1.6, 0], [0.22, 3.2, 0.22]), part(BOX, 0xc9973f, [0.55, 0.35, 0], [0.9, 0.36, 0.3]), part(BOX, 0xc9973f, [0.45, 1, 0], [0.7, 0.36, 0.3])],
    ammonite: () => Array.from({ length: 46 }, (_, i) => { const t = i / 46, a = t * 17, r = 1.9 * (1 - t) ** 0.85; return part(BALL, i % 4 ? 0xd8c49a : 0xb59c70, [Math.cos(a) * r, 2.2 + Math.sin(a) * r, 0], [0.42 * (1 - t) + 0.12]); }),
    bone: () => [part(ROD, 0xe9dfc4, [0, 0.6, 0], [0.24, 3.4, 0.24], [0, 0, 1.4]), ...[[-1.75, 0.55], [-1.65, 0.1], [1.7, 1.15], [1.8, 0.7]].map(([x, y]) => part(BALL, 0xf2e9d0, [x, y, 0], [0.42]))],
  }[kind]());

  return {
    'storm-lamp': lamp, 'storm-house': house, 'storm-leaf': leaf, 'storm-pad': pad, 'storm-shelf': shelf, 'storm-root': root, 'storm-basket': basket, 'storm-sunflower': sunflower, 'storm-cap': cap, 'storm-thorns': thorns,
    'storm-cactus': cactus, 'storm-bulrush': bulrush, 'storm-glow-shrooms': shrooms, 'storm-crystals': crystals, 'storm-fern': fern, 'storm-heater': heater, 'storm-lens': lens, 'storm-buried': buried,
  };
});
