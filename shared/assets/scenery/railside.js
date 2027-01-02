// Scenery: country along a railway, a platform, and goods to pick up. Stretches repeat every `WIDE` metres. First made for Running Late. How to use it: ../README.md.
// Needs: basics.js, random.js, scene.js, kits/running-late.js.
Assets.pack('scenery/railside', {
  'railside-goods': { title: 'Goods beside the line', tags: 'scrap crate barrel rock', looks: { Scrap: ['scrap', 0], Parts: ['parts', 0], Logs: ['fuel', 0], Coal: ['fuel', 1], Ice: ['ice', 0], Food: ['food', 0], Rock: ['rock', 0] } },
  'railside-platform': { title: 'Station platform', tags: 'station building' },
  'railside-platform-glow': { title: 'Lights of the station platform', tags: 'station light' },
  'railside-land': { title: 'Stretch of country', tags: 'landscape ground hills', looks: { Desert: [0, 0], Fields: [1, 0], City: [2, 0], Sea: [3, 0], Mountains: [4, 0] } },
  'railside-horizon': { title: 'Far horizon', tags: 'landscape mountains', looks: { Desert: [0], Fields: [1], City: [2], Sea: [3], Mountains: [4] } },
}, () => {
  const { merge, pipe, ICO, FLAT, WIDE, BACK, FRONT, lit } = Assets.kit('running-late');

  const goodsShape = (kind, look) => keep(`goods ${kind} ${look}`, () => merge({
    scrap: () => [part(BOX, 0x9a5a3a, [0, 0.3, 0], [1.1, 0.12, 0.8], [0.3, look, 0.2]), part(BOX, 0x7f868d, [0.25, 0.45, 0.1], [0.9, 0.1, 0.5], [-0.5, 1 + look, 0.4]), part(ROD, 0xb06a42, [-0.35, 0.35, 0.1], [0.36, 0.12, 0.36], [1.2, 0, 0.4]), pipe(0x8a4a30, [0.1, 0.6, -0.1], 1.3, 0.07, [0.6, 0, 0.9]), part(BOX, 0x6a4c3a, [-0.1, 0.16, -0.3], [0.7, 0.3, 0.4], [0, look * 2, 0])],
    parts: () => [part(BOX, 0x3f6fae, [0, 0.38, 0], [0.95, 0.68, 0.7]), part(BOX, 0x27456e, [0, 0.38, 0], [1, 0.12, 0.74]), part(BOX, 0xe9e2cc, [0, 0.74, 0], [0.98, 0.07, 0.73]), part(ROD, 0xc9a24b, [0.1, 0.84, 0], [0.24, 0.12, 0.24]), part(ROD, 0x9aa0a6, [0.1, 0.92, 0], [0.1, 0.1, 0.1])],
    fuel: () => (look ? [part(SPIKE, 0x26242a, [0, 0.35, 0], [0.75, 0.7, 0.65]), ...[0, 1, 2, 3, 4].map(i => part(ICO, i % 2 ? 0x3a3740 : 0x1d1b20, [Math.cos(i * 1.3) * 0.55, 0.2, Math.sin(i * 1.3) * 0.45], [0.24, 0.2, 0.22]))]
      : [[0, 0.2, -0.24], [0, 0.2, 0.24], [0, 0.58, 0]].flatMap(([x, y, z]) => [part(ROD, 0x7a5236, [x, y, z], [0.22, 1.25, 0.22], FLAT), part(ROD, 0xe0bd8a, [x + 0.02, y, z], [0.17, 1.27, 0.17], FLAT)])),
    ice: () => [part(ICO, 0xc9efff, [0, 0.45, 0], [0.62, 0.6, 0.5], [0, look, 0.3]), part(ICO, 0x9fdcf5, [0.45, 0.25, 0.2], [0.34, 0.3, 0.3]), part(ICO, 0xe8faff, [-0.42, 0.22, 0.2], [0.3, 0.26, 0.28])],
    food: () => [part(BOX, 0xb08850, [0, 0.26, 0], [1, 0.45, 0.7]), part(BOX, 0x7a5a38, [0, 0.27, 0.36], [1.04, 0.1, 0.04]), ...[0, 1, 2, 3, 4, 5].map(i => part(BALL, [0xe05a3a, 0xe8a030, 0x7ac050][(i + look) % 3], [-0.32 + (i % 3) * 0.32, 0.55, i < 3 ? -0.15 : 0.17], [0.18])), part(SPIKE, 0x5da548, [0.1, 0.8, 0], [0.12, 0.3, 0.12])],
    rock: () => [part(ICO, 0x8a7a70, [0, 0.8, 0.1], [1.15, 1, 1.2], [look, look * 2, 0]), part(ICO, 0x6f625a, [0.7, 0.5, 0.8], [0.7, 0.6, 0.6]), part(ICO, 0x9a8a7e, [-0.4, 0.5, -0.9], [0.8, 0.6, 0.7])],
  }[kind]()));

  const platformShape = () => keep('platform', () => merge([
    part(BOX, 0x8f8478, [0, 0.5, -4.6], [26, 1, 4]), part(BOX, 0xe9e2cc, [0, 1.02, -2.75], [26, 0.05, 0.25]), ...[-9, -3, 3, 9].map(x => pipe(0x3a5a52, [x, 2.5, -4], 3, 0.1)),
    part(BOX, 0x3f7a6a, [0, 4.1, -4.2], [22, 0.16, 3.4], [0.12, 0, 0]), part(BOX, 0xa8694a, [0, 2.4, -6.2], [16, 2.8, 1.6]), part(BOX, 0x5a3f2c, [-6, 1.4, -4.6], [2.4, 0.12, 0.6]), part(BOX, 0x5a3f2c, [6, 1.4, -4.6], [2.4, 0.12, 0.6]), part(BOX, 0x26405a, [0, 3.2, -3.4], [4, 0.7, 0.1]),
  ]));
  const platformGlow = () => keep('platform glow', () => merge([...[-9, -3, 3, 9].map(x => part(BALL, 0xffe2a8, [x, 3.7, -3.6], [0.2])), ...[-5, -1.7, 1.7, 5].map(x => part(BOX, 0xffcf80, [x, 2.5, -5.38], [1.3, 1.2, 0.05]))]));

  const LANDS = [
    { ground: [0xd9c3a0, 0xb8a184, 0xefe0c4], hill: 5, far: [0x9a7f8a, 8] },
    { ground: [0xa89a4c, 0x7f8440, 0xc9b25e], hill: 6, far: [0x6f7a62, 12] },
    { ground: [0x7d6a62, 0x5d5250, 0x94806f], hill: 3, far: [0x5a4a58, 26] },
    { ground: [0x3f7f94, 0x35708a, 0x5f9aa6], hill: 0, far: [0x5f7f94, 7] },
    { ground: [0xc4d2de, 0x93a3b5, 0xf4f8fb], hill: 17, far: [0xa9bccd, 34] },
  ];
  const wave = (x, z, k) => {
    const t = x / WIDE * Math.PI * 2;
    return Math.sin(t * 2 + z * 0.11 + k) * 0.5 + Math.sin(t * 5 - z * 0.17 + k * 2) * 0.28 + Math.sin(t * 9 + z * 0.31 + k * 3) * 0.14;
  };
  const lift = (land, x, z) => {
    const off = z < 0 ? Math.max(0, -z - 9) / 60 : Math.max(0, z - 17) / 60;
    const near = Math.abs(z) < 3 ? 0 : -0.35;
    if (land === 3) return Math.abs(z) < 11 ? near : -3.2;
    return near + (z < 0 ? 1 : -0.6) * LANDS[land].hill * off * (1.1 + wave(x, z, land)) + wave(x * 3, z * 2, land) * Math.min(0.5, off * 4);
  };
  const landShape = (land, v) => {
    const { ground } = LANDS[land], { fraction, pick } = dice(land * 10 + v + 5);
    const xs = 40, zs = [BACK, -78, -64, -52, -43, -35, -28, -22, -17, -13, -10.5, -8, -5.5, -3.2, -2.6, 2.6, 3.2, 6, 9, 10.8, 13, 17, 22, 28, 38, 60, FRONT];
    const at = [], colors = [], [a, b, c] = ground.map(g => new THREE.Color(g)), stone = new THREE.Color(0x8a7c70), col = new THREE.Color();
    const corner = (i, j) => { const x = i / xs * WIDE, z = zs[j]; return [x, lift(land, x, z), z]; };
    for (let i = 0; i < xs; i++) for (let j = 0; j < zs.length - 1; j++) {
      const p = corner(i, j), q = corner(i, j + 1), r = corner(i + 1, j + 1), s = corner(i + 1, j);
      for (const tri of [[p, q, r], [p, r, s]]) {
        const n = wave(tri[0][0] * 2, tri[1][2] * 3, land + 4) * 0.5 + fraction() * 0.35 + 0.35, z = (tri[0][2] + tri[1][2] + tri[2][2]) / 3;
        col.copy(a).lerp(n > 0.5 ? c : b, Math.min(1, Math.abs(n - 0.5) * 1.5));
        if (Math.abs(z) < 3.1 || (land === 3 && Math.abs(z) < 10.9)) col.lerp(stone, land === 3 ? 0.9 : 0.65).multiplyScalar(0.85 + fraction() * 0.2);
        for (const v3 of tri) at.push(...v3), colors.push(col.r, col.g, col.b);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(at), 3));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(colors), 3));
    g.computeVertexNormals();
    const parts = [g];
    const spot = (near, far, side) => { const x = fraction() * WIDE, z = side * (near + fraction() ** 1.4 * (far - near)); return [x, lift(land, x, z), z]; };
    const add = (n, near, far, make, side = -1) => { for (let i = 0; i < n; i++) { const [x, y, z] = spot(near, far, side); parts.push(...make(x, y, z, fraction)); } };
    // On the viewer's side only low things, which cannot hide the train.
    const low = { 0: [0xf4ead4, 0xcbb592], 1: [0x8a9a3f, 0xb5862f], 2: [0x6f5f58, 0x8a5a44], 4: [0xf4f8fb, 0x7f8c9c] }[land];
    if (low) add(16, 15, 60, (x, y, z, f) => [part(land === 1 ? SPIKE : ICO, low[f() > 0.5 ? 1 : 0], [x, y + 0.2, z], [0.3 + f() * 0.7, 0.25 + f() * 0.5, 0.3 + f() * 0.6], [0, f() * 3, 0])], 1);
    if (land === 0) {
      add(12, 9, 60, (x, y, z, f) => [part(ICO, 0xf4ead4, [x, y, z], [1 + f() * 2, 0.6 + f(), 1 + f()], [0, f() * 3, 0])]);
      add(v === 1 ? 2 : 1, 20, 45, (x, y, z, f) => { const t = f() * 0.5 - 0.25, s = 1 + f() * 0.5; return [part(BOX, 0x7a3f34, [x, y + 2.2 * s, z], [16 * s, 4 * s, 4.5 * s], [0.3, t, 0.12]), part(BOX, 0x9a8a78, [x, y + 4.4 * s, z], [15 * s, 0.4, 4.2 * s], [0.3, t, 0.12]), part(BOX, 0xd8cdb8, [x - 4 * s, y + 6 * s, z], [3.5 * s, 3 * s, 3 * s], [0.3, t, 0.12]), part(ROD, 0xb5523a, [x - 4 * s, y + 8.6 * s, z], [0.7 * s, 2.5 * s, 0.7 * s], [0.3, t, 0.12])]; });
      add(5, 10, 30, (x, y, z, f) => [pipe(0x8a6a4a, [x, y + 1.3, z], 3, 0.12, [f() * 0.5, 0, f() * 0.6 - 0.3])]);
      if (v === 2) for (let i = 0; i < 6; i++) parts.push(part(new THREE.TorusGeometry(3.4 - Math.abs(i - 2.5) * 0.5, 0.2, 5, 9, Math.PI), 0xefe6d2, [40 + i * 2.4, lift(0, 40, -16), -16], [1], [0, 1.45, 0]));
    } else if (land === 1) {
      for (let r = 0; r < 4; r++) for (let i = 0; i < 9; i++) { const x = i * 13 + r * 4 + fraction() * 3, z = -(11 + r * 8 + fraction() * 2), y = lift(1, x, z), s = 0.8 + fraction() * 0.6; parts.push(pipe(0x5f4632, [x, y + 0.9 * s, z], 2 * s, 0.17 * s), part(ICO, pick([0x6f8a3a, 0x8a9a3f, 0xb5862f, 0xa8602c]), [x, y + 2.7 * s, z], [1.6 * s, 1.3 * s, 1.5 * s], [0, fraction() * 3, 0])); }
      add(1, 24, 40, (x, y, z) => [part(BOX, 0x9a4a38, [x, y + 2, z], [7, 4, 5]), part(ROD, 0x5a4a44, [x, y + 4.2, z], [3.2, 7.2, 1.6], FLAT), part(ROD, 0xb8bdc4, [x + 6, y + 3.6, z], [1.4, 7.6, 1.4]), part(BALL, 0x9aa0a6, [x + 6, y + 7.4, z], [1.4, 0.8, 1.4])]);
      add(12, 9, 26, (x, y, z, f) => [part(SPIKE, 0xc9b25e, [x, y + 0.4, z], [0.7, 1 + f() * 0.7, 0.7])]);
    } else if (land === 2) {
      add(11, 16, 80, (x, y, z, f) => { const h = 5 + f() * 15, w = 4 + f() * 5; return [part(BOX, pick([0x6a5650, 0x7c5a4a, 0x57525e]), [x, y + h / 2, z], [w, h, 4 + f() * 3]), part(BOX, 0x3f3a40, [x + w * 0.2, y + h, z], [w * 0.5, 1.6, 2]), ...[0, 1, 2].map(k => part(BOX, k ? 0x33303a : 0x8a6a4a, [x - w * 0.3 + k * w * 0.3, y + h * 0.6, z + 3.6], [0.9, 1.3, 0.1]))]; });
      add(4, 18, 60, (x, y, z, f) => { const h = 18 + f() * 16; return [part(new THREE.CylinderGeometry(0.75, 1.25, 1, 10), 0x9a5a44, [x, y + h / 2, z], [1.2, h, 1.2]), part(ROD, 0xe0d2bc, [x, y + h * 0.9, z], [1.1, 1.2, 1.1])]; });
      add(8, 9, 16, (x, y, z, f) => [part(BOX, 0x7a665c, [x, y + 0.3, z], [1.5 + f(), 0.8, 1], [f(), f() * 3, 0.2])]);
    } else if (land === 3) {
      add(6, 18, 70, (x, y, z, f) => { const h = 2 + f() * 5; return [part(BOX, pick([0x9a7a6a, 0x8a8f98, 0xb09a7a]), [x, -3.2 + h / 2, z], [4 + f() * 3, h, 4]), part(SPIKE, 0x7a3f34, [x, -3.2 + h + 1, z], [3.6, 2.4, 3.6], [0, 0.785, 0])]; });
      add(5, 15, 50, (x, y, z, f) => [pipe(0x5a4a40, [x, -1.6, z], 4, 0.18), part(BALL, f() > 0.5 ? 0xd8573a : 0xe9c46a, [x + 4, -2.9, z], [0.7])]);
      add(1, 28, 45, (x, y, z) => [part(ROD, 0xe9e2cc, [x, 1.5, z], [1.6, 10, 1.6]), part(ROD, 0xb8452f, [x, 2.5, z], [1.65, 2, 1.65]), part(ROD, 0x33303a, [x, 7, z], [1.2, 1.4, 1.2]), part(SPIKE, 0xb8452f, [x, 8.5, z], [1.7, 1.6, 1.7])]);
      for (let i = 0; i < 12; i++) for (const z of [-11, 11]) parts.push(part(BOX, 0x7d7268, [i * 10 + 5, -1.6, z], [2.4, 3.2, 1.4]));
    } else {
      add(26, 9, 50, (x, y, z, f) => { const s = 0.8 + f() * 1.1; return [pipe(0x5a4538, [x, y + 0.4 * s, z], 1.2 * s, 0.15 * s), part(SPIKE, 0x3f6a62, [x, y + 1.7 * s, z], [1.2 * s, 2.4 * s, 1.2 * s]), part(SPIKE, 0xeaf3f8, [x, y + 2.7 * s, z], [0.8 * s, 1.5 * s, 0.8 * s])]; });
      add(8, 14, 70, (x, y, z, f) => [part(ICO, 0x7f8c9c, [x, y + 1, z], [2 + f() * 3, 2 + f() * 4, 2 + f() * 2], [0, f() * 3, 0]), part(ICO, 0xf4f8fb, [x, y + 2.5, z], [1.8 + f() * 2, 1.8 + f() * 2, 1.6], [0, f() * 3, 0])]);
    }
    return merge(parts);
  };
  const farShape = land => {
    const [color, high] = LANDS[land].far, { fraction } = dice(land + 77), parts = [];
    for (let i = 0; i < 34; i++) {
      const h = high * (0.5 + fraction() * 0.9), x = i / 34 * 480;
      parts.push(land === 2 ? part(BOX, lit(color, 0.7 + fraction() * 0.4), [x, h / 2 - 3, -150 - fraction() * 30], [6 + fraction() * 12, h, 8]) : part(SPIKE, lit(color, 0.75 + fraction() * 0.35), [x, h / 2 - 4, -150 - fraction() * 40], [14 + fraction() * 18, h * 1.3, 16], [0, fraction() * 3, 0]));
    }
    return merge(parts);
  };

  return {
    'railside-goods': goodsShape,
    'railside-platform': platformShape,
    'railside-platform-glow': platformGlow,
    'railside-land': landShape,
    'railside-horizon': farShape,
  };
});
