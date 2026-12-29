// Nightshift: the building, the cat, the guards and the exhibits, all from simple shapes. Uses shared/scene.js.
// A tile is 1 wide. x is right, z is down the map, y is up. Everything that turns faces +x at rest.

const INK = 0x2a2d45, CREAM = 0xf1e6cf, CORAL = 0xe8674f, GOLD = 0xf2c14b, OAK = 0xa8714a;
const WALL = 0.95; // how high the walls are: low, so that they hide little
// Two shades of floor for each storey, in order.
const FLOORING = [[0x6f97a0, 0x678e98], [0x8d86ad, 0x857ea6], [0x7ba08b, 0x739882], [0xa58c80, 0x9d8478], [0x7491b5, 0x6c89ad], [0x9a9d7c, 0x929574], [0x5f93a3, 0x588b9b], [0xa98398, 0xa17b90], [0x8792a0, 0x7f8a98], [0x6d9f9a, 0x659792]];

// Everything that never moves. Tables are apart, as they go see-through over the cat.
function building(floor) {
  const parts = [], tables = [], group = new THREE.Group();
  const [light, dark] = FLOORING[FLOORS.indexOf(floor)];
  const { map } = floor, h = map.length, w = map[0].length;
  const is = (x, y, set) => set.includes(map[y]?.[x] ?? '#');
  parts.push(part(BOX, INK, [w / 2, -0.32, h / 2], [w + 0.5, 0.4, h + 0.5]));
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const c = map[y][x], cx = x + 0.5, cz = y + 0.5;
    if (c === '#') {
      parts.push(part(BOX, INK, [cx, WALL / 2 - 0.1, cz], [1, WALL, 1]));
      parts.push(part(BOX, CREAM, [cx, WALL - 0.08, cz], [1, 0.05, 1]));
      continue;
    }
    parts.push(part(BOX, (x + y) % 2 ? light : dark, [cx, -0.06, cz], [1, 0.1, 1]));
    if (c === 'C') {
      parts.push(part(BOX, 0x4b3f6b, [cx, 0.65, cz], [1, 1.3, 1]), part(BOX, 0x7568a3, [cx, 1.32, cz], [1, 0.06, 1]));
    } else if (c === ',') {
      for (const at of [-0.32, 0, 0.32]) parts.push(part(BOX, 0xf0c64a, [cx, 0.01, cz + at], [0.94, 0.04, 0.27], [0, at * 0.25, 0]));
      for (const at of [-0.32, 0.32]) for (const side of [-0.38, 0.38]) parts.push(part(BOX, INK, [cx + side, 0.035, cz + at], [0.07, 0.02, 0.07]));
    } else if (c === '=') {
      const across = is(x - 1, y, '#C') && is(x + 1, y, '#C'); // whether the wall runs left to right
      const post = across ? [0.16, 0.72, 0.7] : [0.7, 0.72, 0.16];
      for (const s of [-0.43, 0.43]) parts.push(part(BOX, CORAL, across ? [cx + s, 0.32, cz] : [cx, 0.32, cz + s], post));
      parts.push(part(BOX, 0xffc9a8, [cx, 0, cz], [1, 0.03, 1]));
    } else if (c === 't') {
      tables.push(part(BOX, OAK, [cx, 0.6, cz], [1, 0.08, 1]));
      // A cloth's edge and legs only where the table ends.
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!is(x + dx, y + dy, 't')) tables.push(part(BOX, 0xf0d9b0, [cx + dx * 0.47, 0.645, cz + dy * 0.47], dx ? [0.06, 0.02, 1] : [1, 0.02, 0.06]));
      for (const dx of [-1, 1]) for (const dy of [-1, 1]) if (!is(x + dx, y, 't') && !is(x, y + dy, 't')) tables.push(part(BOX, 0x7a4e33, [cx + dx * 0.4, 0.28, cz + dy * 0.4], [0.1, 0.56, 0.1]));
    } else if (c === 'v' || c === 'p') {
      parts.push(part(BOX, CREAM, [cx, 0.09, cz], [0.94, 0.18, 0.94]), part(BOX, 0xffffff, [cx, 0.2, cz], [0.76, 0.06, 0.76]));
      if (c === 'p') parts.push(part(BOX, GOLD, [cx, 0.1, cz + 0.475], [0.36, 0.1, 0.02]));
    } else if (c === 'E') {
      parts.push(part(BOX, 0xdff3ff, [cx, 0, cz], [0.94, 0.04, 0.94]));
      for (const s of [-0.2, 0.2]) parts.push(part(BOX, 0x9cc7e0, [cx + s * 2.2, 0.03, cz], [0.06, 0.03, 0.94]), part(BOX, 0x9cc7e0, [cx, 0.03, cz + s * 2.2], [0.94, 0.03, 0.06]));
      parts.push(part(BOX, 0x9cc7e0, [cx, 0.03, cz], [0.05, 0.03, 0.9]), part(BOX, 0x9cc7e0, [cx, 0.03, cz], [0.9, 0.03, 0.05]));
    } else if (c === '*') {
      parts.push(part(ROD, 0x8f2f45, [cx, 0.05, cz], [0.4, 0.12, 0.4]), part(ROD, GOLD, [cx, 0.02, cz], [0.45, 0.08, 0.45]));
    }
  }
  const mesh = (list, material) => {
    const m = new THREE.Mesh(mergeGeometries(list), material);
    m.castShadow = m.receiveShadow = true;
    group.add(m);
    return m;
  };
  mesh(parts, new THREE.MeshLambertMaterial({ vertexColors: true }));
  group.tables = tables.length ? mesh(tables, new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true })) : null;
  return group;
}

const VASES = [0x3d7ea6, 0xc9543f, 0x4f8a5b, 0xd8a03a];
function vaseModel(n) {
  const g = new THREE.Group(), color = paint(VASES[n % VASES.length]), band = paint(CREAM);
  put(g, BALL, color, [0, 0.25, 0], [0.25, 0.27, 0.25]);
  put(g, ROD, band, [0, 0.27, 0], [0.252, 0.05, 0.252]);
  put(g, ROD, color, [0, 0.52, 0], [0.09, 0.16, 0.09]);
  put(g, ROD, band, [0, 0.61, 0], [0.14, 0.04, 0.14]);
  return g;
}

function catModel({ coat, belly, collar }) {
  const g = new THREE.Group(), fur = paint(coat), pale = paint(belly), dark = paint(0x1b1a22);
  const body = new THREE.Group();
  g.add(body);
  put(body, BALL, fur, [-0.05, 0.24, 0], [0.29, 0.17, 0.165]);
  put(body, BALL, pale, [0.15, 0.2, 0], [0.13, 0.13, 0.12]);
  g.head = new THREE.Group();
  g.head.position.set(0.27, 0.36, 0);
  body.add(g.head);
  put(g.head, BALL, fur, [0, 0, 0], [0.155, 0.14, 0.165]);
  put(g.head, BALL, pale, [0.11, -0.045, 0], [0.07, 0.05, 0.08]);
  put(g.head, BALL, paint(0xe58a8a), [0.18, -0.02, 0], [0.02]);
  for (const s of [-1, 1]) {
    put(g.head, SPIKE, fur, [-0.02, 0.15, s * 0.1], [0.062, 0.14, 0.05], [s * 0.25, 0, 0]);
    put(g.head, BALL, paint(0xffe27a, { glow: 0.7 }), [0.125, 0.035, s * 0.07], [0.034]);
    put(g.head, BALL, dark, [0.15, 0.036, s * 0.072], [0.014, 0.026, 0.012]);
  }
  put(body, ROD, paint(collar), [0.17, 0.285, 0], [0.115, 0.045, 0.115], [0, 0, -0.7]);
  g.legs = [[0.12, 0.09], [0.12, -0.09], [-0.2, 0.09], [-0.2, -0.09]].map(([x, z], i) => put(g, ROD, i < 2 ? pale : fur, [x, 0.08, z], [0.045, 0.17, 0.045]));
  // The tail is a chain, so it can wave.
  g.tail = [];
  let end = body;
  for (let i = 0; i < 5; i++) {
    const joint = new THREE.Group();
    joint.position.set(i ? 0 : -0.31, i ? 0.1 : 0.27, 0);
    end.add(joint);
    put(joint, BALL, i === 4 ? pale : fur, [0, 0.05, 0], [0.042, 0.075, 0.042]);
    g.tail.push(joint);
    end = joint;
  }
  g.body = body;
  g.pack = new THREE.Group(); // where the loot rides
  g.pack.position.set(-0.08, 0.47, 0);
  g.pack.scale.setScalar(0.55);
  body.add(g.pack);
  return g;
}

const JACKETS = [0x35558f, 0x7a3e63, 0x2f7466, 0x8a5a2b];
const HAIR = [0x5b3a24, 0xb7b2a8, 0x2a211d, 0xc07a35], SKIN = [0xe6b390, 0x8f5b3e, 0xf0cba6, 0xc08a62];
function guardModel(n, sleeps) {
  const g = new THREE.Group(), jacket = paint(JACKETS[n % 4]), skin = paint(SKIN[n % 4]), dark = paint(0x20233a);
  const body = new THREE.Group();
  g.add(body);
  g.feet = [-1, 1].map(s => put(g, BALL, dark, [0.06, 0.07, s * 0.12], [0.15, 0.08, 0.09]));
  put(body, BALL, jacket, [0, 0.44, 0], [0.27, 0.36, 0.3]);
  put(body, ROD, dark, [0, 0.36, 0], [0.285, 0.06, 0.31]);
  put(body, BOX, paint(GOLD), [0.275, 0.36, 0], [0.05, 0.07, 0.08]);
  put(body, BALL, skin, [0.02, 0.9, 0], [0.2, 0.2, 0.2]);
  put(body, BALL, paint(HAIR[n % 4]), [-0.05, 0.92, 0], [0.19, 0.18, 0.205]);
  put(body, BALL, skin, [0.22, 0.88, 0], [0.05]);
  if (n % 2) put(body, BALL, paint(HAIR[n % 4]), [0.19, 0.82, 0], [0.05, 0.03, 0.11]);
  for (const s of [-1, 1]) put(body, BALL, dark, [0.185, 0.94, s * 0.075], [0.022]);
  put(body, ROD, jacket, [-0.01, 1.06, 0], [0.225, 0.1, 0.225]);
  put(body, ROD, dark, [0.1, 1.02, 0], [0.22, 0.025, 0.2]);
  put(body, BALL, paint(GOLD), [0.215, 1.07, 0], [0.035]);
  g.arm = new THREE.Group();
  g.arm.position.set(0.05, 0.58, 0.27);
  body.add(g.arm);
  put(g.arm, ROD, jacket, [0.13, -0.04, 0], [0.065, 0.3, 0.065], [0, 0, Math.PI / 2 - 0.2]);
  put(g.arm, BALL, skin, [0.29, -0.07, 0], [0.07]);
  put(g.arm, ROD, dark, [0.38, -0.07, 0], [0.045, 0.2, 0.045], [0, 0, Math.PI / 2]);
  put(g.arm, ROD, paint(0xfff3b8, { glow: 1 }), [0.49, -0.07, 0], [0.07, 0.03, 0.07], [0, 0, Math.PI / 2]);
  put(body, ROD, jacket, [0.02, 0.45, -0.3], [0.065, 0.32, 0.065], [0.25, 0, 0]);
  if (sleeps) {
    g.chair = new THREE.Group();
    put(g.chair, BOX, paint(OAK), [-0.05, 0.2, 0], [0.5, 0.07, 0.55]);
    put(g.chair, BOX, paint(OAK), [-0.3, 0.45, 0], [0.07, 0.55, 0.55]);
  }
  g.body = body;
  return g;
}

function cameraModel() {
  const g = new THREE.Group();
  put(g, BOX, paint(CREAM), [0, 0, 0], [0.42, 0.24, 0.26]);
  put(g, ROD, paint(0x20233a), [0.24, 0, 0], [0.1, 0.12, 0.1], [0, 0, Math.PI / 2]);
  g.lamp = put(g, BALL, new THREE.MeshBasicMaterial({ color: 0x59e0d0 }), [-0.1, 0.16, 0], [0.06]);
  return g;
}

// What is stolen, by floor. About half a tile wide, standing on 0.
const gold = () => paint(GOLD, { glow: 0.3 }), glass = c => paint(c, { glow: 0.35, flat: true });
const LOOT = {
  shop(g) { put(g, BOX, gold(), [0, 0.13, 0], [0.5, 0.16, 0.32]); put(g, BALL, paint(0x5f93a3), [0, 0.22, 0], [0.18, 0.02, 0.07]); },
  spoons(g) { put(g, SPIKE, gold(), [0, 0.3, 0], [0.24, 0.9, 0.24]); put(g, ROD, gold(), [0, 0.05, 0], [0.24, 0.07, 0.24]); },
  busts(g) { put(g, BALL, paint(0xffffff, { glow: 0.3 }), [0, 0.24, 0], [0.22]); put(g, BALL, paint(0x3d9a7c, { glow: 0.4 }), [0.12, 0.3, 0.06], [0.12]); put(g, BALL, paint(0x1b1a22), [0.19, 0.33, 0.09], [0.06]); },
  clocks(g) { put(g, ROD, gold(), [0, 0.26, 0], [0.24, 0.09, 0.24], [Math.PI / 2, 0, 0]); put(g, ROD, paint(0xffffff, { glow: 0.3 }), [0, 0.26, 0], [0.19, 0.1, 0.19], [Math.PI / 2, 0, 0]); put(g, BALL, gold(), [0, 0.54, 0], [0.06]); },
  maps(g) { put(g, ROD, gold(), [0, 0.1, 0], [0.27, 0.1, 0.27]); put(g, ROD, paint(CREAM), [0, 0.15, 0], [0.22, 0.02, 0.22]); put(g, BOX, paint(CORAL, { glow: 0.4 }), [0, 0.19, 0], [0.36, 0.04, 0.06], [0, 0.6, 0]); },
  kitchen(g) { const silver = paint(0xdfe6ee, { glow: 0.25 }); put(g, BALL, silver, [0, 0.12, 0.12], [0.18, 0.12, 0.18]); put(g, ROD, silver, [0, 0.3, -0.08], [0.035, 0.6, 0.035], [-0.6, 0, 0]); },
  whale(g) { put(g, BALL, paint(0xfff3f0, { glow: 0.5 }), [0, 0.24, 0], [0.15]); put(g, BALL, paint(0x8f7fb0), [0, 0.08, 0], [0.28, 0.08, 0.22]); },
  mirrors(g) { put(g, ROD, gold(), [0, 0.1, 0], [0.2, 0.05, 0.2]); put(g, SPIKE, glass(0xbfeaff), [0, 0.25, 0], [0.18, 0.26, 0.18], [Math.PI, 0, 0]); },
  arms(g) { put(g, ROD, gold(), [0, 0.12, 0], [0.24, 0.14, 0.24]); for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; put(g, SPIKE, gold(), [Math.cos(a) * 0.19, 0.27, Math.sin(a) * 0.19], [0.06, 0.2, 0.06]); } },
  vault(g) { for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; put(g, SPIKE, glass(0xffe58a), [Math.cos(a) * 0.17, 0.3 + Math.sin(a) * 0.17, 0], [0.09, 0.26, 0.07], [0, 0, a - Math.PI / 2]); } put(g, BALL, glass(0xffffff), [0, 0.3, 0], [0.12]); },
};
function lootModel(id) { const g = new THREE.Group(); LOOT[id](g); return g; }
