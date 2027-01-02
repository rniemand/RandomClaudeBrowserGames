// Buildings: a town under snow. First made for Snow Problem. How to use it: ../README.md.
// Needs: basics.js, random.js, textures.js, scene.js, kits/snow-problem.js.
Assets.pack('buildings/snow-town', {
  'snow-town-house': { title: 'House', tags: 'building town winter snow', looks: { 'Kind 1': [0], 'Kind 2': [1], 'Kind 3': [2] } },
  'snow-town-shop': { title: 'Shop', tags: 'building town winter snow', looks: { 'Kind 1': [0], 'Kind 2': [1], 'Kind 3': [2] } },
  'snow-town-block': { title: 'Block', tags: 'building town winter snow', looks: { 'Kind 1': [0], 'Kind 2': [1], 'Kind 3': [2] } },
  'snow-town-school': { title: 'School', tags: 'building town winter snow' },
  'snow-town-store': { title: 'Store', tags: 'building town winter snow', looks: { 'Kind 1': [0], 'Kind 2': [1], 'Kind 3': [2] } },
  'snow-town-hangar': { title: 'Hangar', tags: 'building town winter snow', looks: { 'Kind 1': [0], 'Kind 2': [1], 'Kind 3': [2] } },
  'snow-town-terminal': { title: 'Terminal', tags: 'building town winter snow' },
  'snow-town-lodge': { title: 'Lodge', tags: 'building town winter snow', looks: { 'Kind 1': [0], 'Kind 2': [1], 'Kind 3': [2] } },
}, () => {
  const { pixels, FINE, fix, plain, lamp, glass, drift, slab, worn, steel, group, plaster, sign, rubber, timber } = Assets.kit('snow-problem');

  // Clapboard: each board throws a thin shadow on the one below.
  const boardMap = once(() => pixels((i, x, y) => { const k = (y % 32) / 32, v = (k < 0.09 ? 0.55 : 0.88 + k * 0.08) + FINE[i] * 0.05; return [v, v, v]; }, { repeat: 0.62 }));
  const brickMap = once(() => pixels((i, x, y) => {
    const row = Math.floor(y / 16), gap = y % 16 < 2 || (x + (row % 2) * 16) % 32 < 2, k = Math.floor((x + (row % 2) * 16) / 32) * 7 + row * 13, v = 0.72 + (k * 37 % 17) / 17 * 0.25 + FINE[i] * 0.08;
    return gap ? [1.1, 1.3, 1.4].map(c => c * 0.62) : [v, v, v];
  }, { repeat: 0.55 }));

  const boards = color => keep(`boards${color}`, () => standard({ color, map: boardMap(), roughness: 0.8 }));
  const bricks = color => keep(`bricks${color}`, () => standard({ color, map: brickMap(), roughness: 0.92 }));

  // A window with its frame, on a wall looking to +z.
  function pane(g, x, y, z, w, h, lit, frame = 0xe7e5de) {
    fix(g, BOX, plain(frame, 0.7), [x, y, z], [w + 0.16, h + 0.16, 0.06]);
    fix(g, BOX, lit ? lamp(0xffcf82, 0.75) : glass(), [x, y, z + 0.02], [w, h, 0.06]);
    fix(g, BOX, plain(frame, 0.7), [x, y, z + 0.04], [0.05, h, 0.06]);
    fix(g, BOX, drift(), [x, y - h / 2 - 0.05, z + 0.08], [w + 0.2, 0.07, 0.14]);
  }
  function gable(g, w, h, d, y, wall) {
    // The roof runs along x. Snow lies on it.
    const rise = h;
    put(g, slab([[-d / 2, 0], [d / 2, 0], [0, rise]], w - 0.1).rotateY(Math.PI / 2), wall, [0, y, 0]);
    const long = Math.hypot(d / 2, rise) + 0.5, a = Math.atan2(rise, d / 2);
    for (const s of [-1, 1]) {
      const m = [0, y + rise / 2 - 0.02, s * d / 4];
      fix(g, BOX, plain(0x3b3f45, 0.9), m, [w + 0.7, 0.14, long], [s * a, 0, 0]);
      fix(g, BOX, drift(), [0, m[1] + 0.2 * Math.cos(a), m[2] + s * 0.2 * Math.sin(a)], [w + 0.6, 0.3, long - 0.1], [s * a, 0, 0]);
    }
  }
  const WALLS = [0xb9c4cc, 0xd8cfba, 0x9fb0a0, 0xc7a58e, 0x8fa3b8, 0xd9d6cf];
  const BUILDINGS = {
    // `door` is where the door is along the front. `garage` is how wide the garage door is.
    house(g, k, { door = -1.6, garage = 0 } = {}) {
      const wall = k % 3 === 2 ? bricks(0x9a5a45) : boards(WALLS[k % WALLS.length]), w = 9, d = 7, lit = k % 2;
      fix(g, BOX, wall, [0, 2.6, 0], [w, 5.2, d]);
      gable(g, w, 2.6, d, 5.2, wall);
      fix(g, BOX, bricks(0x8a5140), [2.6, 7.2, -1], [0.8, 2.6, 0.8]);
      fix(g, BOX, drift(), [2.6, 8.55, -1], [0.85, 0.15, 0.85]);
      fix(g, BOX, plain(0xe7e5de, 0.7), [door, 1.3, d / 2], [1.25, 2.5, 0.1]);
      fix(g, BOX, worn([0xa8261f, 0x2f5d4a, 0x2c4f74][k % 3]), [door, 1.25, d / 2 + 0.04], [1, 2.2, 0.08]);
      put(g, BALL, steel(0xc9a13a), [door + 0.38, 1.2, d / 2 + 0.11], [0.05]);
      fix(g, BOX, plain(0xe7e5de, 0.7), [door, 2.85, d / 2 + 0.6], [2.2, 0.12, 1.3]);
      fix(g, BOX, drift(), [door, 3, d / 2 + 0.6], [2.1, 0.2, 1.25]);
      for (const s of [-1, 1]) fix(g, BOX, plain(0xe7e5de, 0.7), [door + s, 1.4, d / 2 + 1.15], [0.12, 2.8, 0.12]);
      put(g, BALL, lamp(0xffd894, 1.6), [door + 0.8, 2, d / 2 + 0.12], [0.1]);
      if (!garage) pane(g, door > 0 ? door - 3.2 : door + 3.6, 1.6, d / 2, 1.9, 1.3, lit);
      for (const x of [-2.6, 0.2, 3]) pane(g, x, 4.1, d / 2, 1.1, 1.2, (k + Math.round(x)) % 2);
      for (const z of [-1.6, 1.6]) for (const s of [-1, 1]) for (const y of [1.6, 4.1]) { const p = group(g, s * w / 2, 0, z, s * Math.PI / 2); pane(p, 0, y, 0, 1.1, 1.2, (k + z > 1) === lit); }
      if (garage) {
        const a = group(g, door > 0 ? door - 2.2 - garage / 2 : door + 2.2 + garage / 2, 0, 1.4);
        fix(a, BOX, wall, [0, 1.6, 0], [garage + 1, 3.2, d]);
        fix(a, BOX, drift(), [0, 3.32, 0], [garage + 1.2, 0.3, d + 0.3]);
        fix(a, BOX, plain(0xe7e5de, 0.7), [0, 1.3, d / 2], [garage + 0.2, 2.6, 0.1]);
        for (let i = 0; i < 4; i++) fix(a, BOX, plain(0xd3d2cb, 0.6), [0, 0.35 + i * 0.6, d / 2 + 0.06], [garage, 0.55, 0.06]);
      }
    },
    shop(g, k) {
      const wall = [bricks(0x9a5a45), bricks(0x7d6a58), plaster(0xcdbfa6), bricks(0xa37a5a)][k % 4], tall = 7 + k * 7 % 4, trim = worn([0x2f5d4a, 0xa8261f, 0x2c4f74, 0xb07a1f, 0x5b3c6b][k % 5]);
      fix(g, BOX, wall, [0, tall / 2, 0], [10, tall, 9]);
      fix(g, BOX, trim, [0, tall, 4.4], [10.2, 0.4, 0.5]);
      fix(g, BOX, drift(), [0, tall + 0.15, 0], [10.1, 0.35, 9.2]);
      fix(g, BOX, trim, [0, 1.6, 4.46], [9.6, 3.2, 0.2]);
      for (const x of [-3, 3]) fix(g, BOX, lamp(0xffcf82, 0.85), [x, 1.6, 4.55], [3.2, 2.1, 0.12]);
      fix(g, BOX, glass(), [0, 1.3, 4.56], [1.3, 2.5, 0.12]);
      sign(g, [['BAKERY', 'TOYS', 'SKATES', 'COCOA', 'BOOKS', 'BOOTS', 'MAPLE SYRUP', 'MITTENS'][k % 8]], 5, 0.75, ['#22453a', '#7d1f1b', '#213f5e', '#6b4a14', '#3f2b4c'][k % 5], '#f2e8cf', [0, 3.65, 4.6]);
      fix(g, BOX, trim, [0, 3.1, 5.2], [9.4, 0.1, 1.5], [0.25, 0, 0]);
      fix(g, BOX, drift(), [0, 3.24, 5.2], [9.3, 0.16, 1.4], [0.25, 0, 0]);
      for (let y = 5.3; y < tall - 1; y += 2.4) for (const x of [-3.3, 0, 3.3]) pane(g, x, y, 4.5, 1.3, 1.5, (k + x + y) % 2 > 1);
    },
    block(g, k) {
      const tall = 16 + k * 11 % 17, wall = plaster([0x9aa3aa, 0xb3a894, 0x87919c][k % 3]);
      fix(g, BOX, wall, [0, tall / 2, 0], [15, tall, 13]);
      fix(g, BOX, drift(), [0, tall + 0.2, 0], [15.3, 0.5, 13.3]);
      for (let y = 2; y < tall - 1.5; y += 3) { fix(g, BOX, glass(), [0, y, 6.5], [13.6, 1.5, 0.12]); fix(g, BOX, glass(), [0, y, 0], [15.1, 1.5, 11.6]); for (let i = 0; i < 2; i++) fix(g, BOX, lamp(0xffcf82, 0.7), [((k * 5 + y * 3 + i * 7) % 12) - 6, y, 6.55], [1.6, 1.4, 0.12]); }
    },
    school(g) {
      const wall = bricks(0x9a5a45);
      fix(g, BOX, wall, [0, 3.8, 0], [44, 7.6, 12]);
      fix(g, BOX, wall, [0, 5, 2], [9, 10, 12]);
      for (const [w, x, y, z] of [[44.5, 0, 7.75, 0], [9.5, 0, 10.15, 2]]) fix(g, BOX, drift(), [x, y, z], [w, 0.4, 12.6]);
      for (let i = 0; i < 12; i++) if (Math.abs(i - 5.5) > 1.2) for (const y of [2, 5.5]) pane(g, (i - 5.5) * 3.6, y, 6, 2.2, 1.7, (i + y) % 3 < 1);
      fix(g, BOX, glass(), [0, 1.7, 8.02], [4, 3.2, 0.1]);
      sign(g, ['MAPLE HILL SCHOOL'], 8, 1, '#22453a', '#f2e8cf', [0, 4.4, 8.1]);
      put(g, ROD, plain(0xe7e5de), [0, 7.4, 8], [1, 0.1, 1], [Math.PI / 2, 0, 0]);
      for (const [a, l] of [[0, 0.6], [2, 0.75]]) fix(g, BOX, rubber(), [Math.sin(a) * l / 2, 7.4 + Math.cos(a) * l / 2, 8.08], [0.07, l, 0.03], [0, 0, -a]);
    },
    store(g, k) {
      const wide = 52;
      fix(g, BOX, plaster(0xc9c3b4), [0, 4.5, 0], [wide, 9, 24]);
      fix(g, BOX, worn([0xa8261f, 0x2c5f94, 0x2f6b45][k % 3]), [0, 7.6, 12.1], [wide + 0.2, 1.8, 0.3]);
      fix(g, BOX, drift(), [0, 9.2, 0], [wide + 0.4, 0.5, 24.4]);
      fix(g, BOX, lamp(0xfff0cf, 0.6), [0, 1.9, 12.1], [24, 3.2, 0.2]);
      for (let i = 0; i < 9; i++) fix(g, BOX, worn(0x2d3338), [(i - 4) * 3, 1.9, 12.2], [0.2, 3.4, 0.2]);
      sign(g, [['GROCERIES', 'ICE RINK', 'NORTHERN MALL'][k % 3]], 15, 2.4, ['#a8261f', '#2c5f94', '#2f6b45'][k % 3], '#ffffff', [0, 7.5, 12.35]);
    },
    hangar(g, k) {
      const shell = new THREE.CylinderGeometry(15, 15, 34, 30, 1, false, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2).rotateZ(0);
      put(g, shell, worn([0x8d9aa5, 0x7c8f86][k % 2]), [0, 0, 0], [1, 0.75, 1]);
      put(g, new THREE.CylinderGeometry(15.2, 15.2, 33, 24, 1, true, -0.9, 1.8).rotateX(-Math.PI / 2), drift(), [0, 0.1, 0], [1, 0.75, 1]);
      for (let i = 0; i < 6; i++) fix(g, BOX, worn(0x5d666e), [-9.2 + i * 3.7, 3.8, 17.1], [3.5, 7.6, 0.2]);
      sign(g, [`HANGAR ${k + 1}`], 8, 1.5, '#2b3540', '#e9e9e4', [0, 9, 17.3]);
    },
    terminal(g) {
      fix(g, BOX, plaster(0xaeb5ba), [0, 2.5, 0], [90, 5, 22]);
      fix(g, BOX, glass(), [0, 8, 0.5], [88, 6, 21]);
      for (let i = 0; i < 23; i++) fix(g, BOX, plain(0xdfe2e4), [-44 + i * 4, 8, 11.1], [0.3, 6, 0.3]);
      fix(g, BOX, plain(0xdfe2e4), [0, 11.3, 1], [94, 0.7, 26]);
      fix(g, BOX, drift(), [0, 11.9, 1], [93, 0.6, 25.5]);
      sign(g, ['DEPARTURES'], 18, 2.6, '#2b3540', '#ffd25e', [0, 13.4, 13.6]);
      fix(g, ROD, plaster(0xc9ccd0), [55, 14, 0], [3, 28, 3]);
      fix(g, ROD, glass(), [55, 30, 0], [5.4, 4, 5.4]);
      fix(g, ROD, plain(0xdfe2e4), [55, 32.4, 0], [6, 0.8, 6]);
      put(g, BALL, lamp(0xc4231c, 2), [55, 34, 0], [0.5]);
    },
    lodge(g, k) {
      const wall = timber(0x7a5638), lit = lamp(0xffc76b, 1.2);
      fix(g, BOX, wall, [0, 3, 0], [14, 6, 10]);
      gable(g, 14, 5.5, 10, 6, wall);
      for (let i = 0; i < 8; i++) fix(g, BOX, timber(0x5f422b), [0, 0.5 + i * 0.75, 0], [14.3, 0.12, 10.3]);
      fix(g, BOX, worn(0xa8261f), [0, 1.6, 5.1], [2, 3.2, 0.15]);
      for (const x of [-4.6, 4.6]) { fix(g, BOX, lit, [x, 2.8, 5.1], [2, 1.9, 0.12]); fix(g, BOX, timber(0x5f422b), [x, 2.8, 5.16], [0.14, 1.9, 0.1]); }
      for (let i = 0; i < 15; i++) put(g, BALL, lamp([0xd9372c, 0xe7b73d, 0x46b36a, 0x4a8fd6][(i + k) % 4], 2), [-7 + i, 5.8 - Math.abs(Math.sin(i * 1.57)) * 0.3, 5.4], [0.16]);
      fix(g, BOX, bricks(0x8a5140), [4, 10.5, -1.5], [1.6, 4, 1.6]);
    },
  };
  const buildingModel = (what, k, options) => { const g = group(); BUILDINGS[what](g, k, options); return g; };

  return {
    ...Assets.each('snow-town-', BUILDINGS, buildingModel),
  };
});
