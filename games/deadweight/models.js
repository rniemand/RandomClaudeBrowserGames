// Deadweight: cargo, ships, the crane and its driver, built from simple shapes. Uses shared/scene.js.
// What is drawn must have the same outline, seen from the front, as the shapes in sim.js.

const DEEP = 1.8; // how far cargo reaches from front to back
const PAINT = {
  oak: paint(0xa9744a), dark: paint(0x5d4037), pale: paint(0xe3c9a0), brass: paint(0xd9a53c), iron: paint(0x46525c), white: paint(0xf4f6f3),
  rhubarb: paint(0xcf2f62), sea: paint(0x2d7d7b), slate: paint(0x51606b), stone: paint(0xb9bfb8), ink: paint(0x1d2b3a), blush: paint(0xf0b7b5),
  cheese: paint(0xf0b840), rind: paint(0xe08a2c), sage: paint(0x86a58c), mauve: paint(0x8d7aa0), sky: paint(0x9cc7cf), orange: paint(0xee8434),
  ice: paint(0xc9eef5, { clear: 0.78 }), glass: paint(0xffe9a8, { glow: 0.5 }), copper: paint(0x5fa394),
};

// A box given by its left, bottom, right and top, as `slab()` in sim.js, with its depth and how far forward it is.
const block = (g, mat, [l, b, r, t], deep = DEEP, z = 0) => put(g, BOX, mat, [(l + r) / 2, (b + t) / 2, z], [r - l, t - b, deep]);
// Any flat outline, given a depth.
const prisms = new Map();
const prism = (g, mat, corners, deep = DEEP, z = 0) => {
  const key = JSON.stringify([corners, deep]);
  if (!prisms.has(key)) {
    const shape = new THREE.Shape();
    corners.forEach(([x, y], i) => (i ? shape.lineTo(x, y) : shape.moveTo(x, y)));
    prisms.set(key, new THREE.ExtrudeGeometry(shape, { depth: deep, bevelEnabled: false }).translate(0, 0, -deep / 2));
  }
  return put(g, prisms.get(key), mat, [0, 0, z]);
};
const DRUM = new THREE.CylinderGeometry(0.55, 1, 1.5, 20); // the bell
const FRONT = DEEP / 2;

const MODELS = {
  chest(g) {
    block(g, PAINT.pale, [-0.7, 0, 0.7, 1.3]);
    for (const x of [-0.62, 0.62]) block(g, PAINT.oak, [x - 0.08, 0, x + 0.08, 1.3], 0.06, FRONT);
    for (const y of [0.08, 1.22]) block(g, PAINT.oak, [-0.7, y - 0.08, 0.7, y + 0.08], 0.05, FRONT);
    put(g, BALL, PAINT.sea, [0, 0.68, FRONT], [0.22, 0.16, 0.03]);
    put(g, BOX, PAINT.sea, [0.24, 0.68, FRONT], [0.14, 0.08, 0.04]);
  },
  mattress(g) {
    block(g, PAINT.blush, [-1.4, 0, 1.4, 0.5]);
    for (let i = 0; i < 6; i++) block(g, PAINT.white, [-1.25 + i * 0.44, 0.02, -1.08 + i * 0.44, 0.48], 0.04, FRONT);
  },
  wardrobe(g) {
    block(g, PAINT.oak, [-0.65, 0, 0.65, 2.4]);
    for (const x of [-0.31, 0.31]) block(g, PAINT.pale, [x - 0.25, 0.25, x + 0.25, 2.2], 0.05, FRONT);
    for (const x of [-0.1, 0.1]) put(g, BALL, PAINT.brass, [x, 1.2, FRONT + 0.05], [0.05]);
  },
  table(g) {
    block(g, PAINT.sage, [-1.5, 1, 1.5, 1.28]);
    for (const l of [-1.4, 1.08]) for (const z of [-0.7, 0.7]) block(g, PAINT.white, [l, 0, l + 0.32, 1], 0.32, z);
  },
  cheese(g) {
    put(g, ROD, PAINT.rind, [0, 0.7, 0], [0.7, DEEP, 0.7], [Math.PI / 2, 0, 0]);
    put(g, ROD, PAINT.cheese, [0, 0.7, 0], [0.63, DEEP + 0.04, 0.63], [Math.PI / 2, 0, 0]);
    for (const [x, y, r] of [[0.2, 0.95, 0.1], [-0.25, 0.8, 0.13], [0.1, 0.45, 0.12], [-0.2, 0.42, 0.06]]) put(g, BALL, PAINT.brass, [x, y, FRONT + 0.02], [r, r, 0.02]);
  },
  bath(g) {
    block(g, PAINT.white, [-1.3, 0, 1.3, 0.3]);
    for (const x of [-1.15, 1.15]) block(g, PAINT.white, [x - 0.15, 0.3, x + 0.15, 1]);
    block(g, PAINT.sky, [-1, 0.3, 1, 0.9], 0.08, -FRONT + 0.04);
    for (const x of [-0.9, 0.9]) put(g, BALL, PAINT.brass, [x, 0.13, FRONT], [0.16, 0.12, 0.08]);
    put(g, ROD, PAINT.brass, [1.15, 0.8, FRONT], [0.06, 0.1, 0.06], [Math.PI / 2, 0, 0]);
  },
  piano(g) {
    block(g, PAINT.dark, [-0.8, 0, 0.1, 1.8]);
    block(g, PAINT.dark, [0.1, 0, 0.9, 0.95]);
    block(g, PAINT.white, [0.12, 0.86, 0.88, 0.95], DEEP - 0.1).position.y += 0.005;
    for (let i = 0; i < 6; i++) block(g, PAINT.ink, [0.14, 0.93, 0.5, 0.96], 0.1, -0.65 + i * 0.26);
    block(g, PAINT.brass, [-0.7, 1.15, 0, 1.25], 0.05, FRONT);
    put(g, BALL, PAINT.brass, [-0.35, 0.2, FRONT], [0.1, 0.05, 0.08]);
  },
  postbox(g) {
    put(g, ROD, PAINT.rhubarb, [0, 0.9, 0], [0.43, 1.8, 0.7]);
    put(g, ROD, PAINT.ink, [0, 0.1, 0], [0.45, 0.2, 0.74]);
    put(g, ROD, PAINT.rhubarb, [0, 1.88, 0], [0.45, 0.24, 0.74]);
    block(g, PAINT.ink, [-0.22, 1.45, 0.22, 1.55], 0.08, 0.68);
    block(g, PAINT.white, [-0.16, 0.95, 0.16, 1.25], 0.06, 0.69);
  },
  canoe(g) {
    const [mid, right, left] = kindOf('canoe').shapes;
    for (const shape of [mid, right, left]) prism(g, PAINT.copper, shape, 1.1);
    block(g, PAINT.pale, [-1.5, 0.3, 1.5, 0.385], 1.16);
  },
  bell(g) {
    put(g, DRUM, PAINT.brass, [0, 0.75, 0], [1, 1, 0.9]);
    put(g, ROD, PAINT.oak, [0, 0.12, 0], [1, 0.1, 0.92]);
    put(g, ROD, PAINT.dark, [0, 1.46, 0], [0.4, 0.08, 0.4]);
  },
  ice(g) {
    block(g, PAINT.ice, [-0.9, 0, 0.9, 1.1]);
    put(g, BALL, PAINT.orange, [0.1, 0.5, 0], [0.32, 0.16, 0.12]);
    put(g, SPIKE, PAINT.orange, [-0.3, 0.5, 0], [0.16, 0.24, 0.08], [0, 0, -Math.PI / 2]);
  },
  goose(g) {
    for (const y of [0.09, 1.06]) block(g, PAINT.oak, [-0.65, y - 0.09, 0.65, y + 0.09]);
    for (const x of [-0.56, 0, 0.56]) block(g, PAINT.oak, [x - 0.09, 0, x + 0.09, 1.15], 0.1, FRONT - 0.05);
    for (const x of [-0.56, 0.56]) block(g, PAINT.oak, [x - 0.09, 0, x + 0.09, 1.15], 0.1, -FRONT + 0.05);
    put(g, BALL, PAINT.white, [0.05, 0.42, 0], [0.42, 0.26, 0.4]);
    put(g, ROD, PAINT.white, [-0.28, 0.65, 0.2], [0.08, 0.5, 0.08]);
    put(g, BALL, PAINT.white, [-0.28, 0.88, 0.24], [0.13]);
    put(g, SPIKE, PAINT.orange, [-0.28, 0.86, 0.46], [0.07, 0.26, 0.05], [Math.PI / 2, 0, 0]);
  },
  clock(g) {
    block(g, PAINT.dark, [-0.45, 0, 0.45, 2.3], 1.3);
    prism(g, PAINT.oak, [[-0.6, 2.3], [0.6, 2.3], [0, 2.75]], 1.4);
    put(g, ROD, PAINT.white, [0, 1.85, 0.66], [0.32, 0.05, 0.32], [Math.PI / 2, 0, 0]);
    block(g, PAINT.ink, [-0.02, 1.85, 0.02, 2.08], 0.05, 0.7);
    block(g, PAINT.ink, [0, 1.83, 0.17, 1.87], 0.05, 0.7);
    block(g, PAINT.glass, [-0.2, 0.4, 0.2, 1.35], 0.04, 0.65);
    put(g, BALL, PAINT.brass, [0.05, 0.6, 0.69], [0.11, 0.11, 0.03]);
  },
  roof(g) {
    prism(g, PAINT.copper, [[-1.7, 0], [1.7, 0], [0, 1.2]]);
    block(g, PAINT.white, [-1.66, 0, 1.66, 0.09], DEEP + 0.06);
    for (const x of [-0.8, 0, 0.8]) prism(g, PAINT.white, [[x - 0.13, 0.09], [x + 0.13, 0.09], [x * 0.35, x ? 0.75 : 1.1]], DEEP + 0.03);
  },
  anchor(g) {
    const [shank, stock, right, left] = kindOf('anchor').shapes;
    for (const shape of [shank, right, left]) prism(g, PAINT.iron, shape, 0.6);
    prism(g, PAINT.oak, stock, 0.7);
    put(g, BALL, PAINT.rhubarb, [0, 2.05, 0.36], [0.1]);
  },
  founder(g) {
    block(g, PAINT.stone, [-0.75, 0, 0.75, 0.7]);
    block(g, PAINT.brass, [-0.4, 0.22, 0.4, 0.48], 0.05, FRONT);
    block(g, PAINT.copper, [-0.35, 0.7, 0.35, 1.98], 0.8);
    put(g, BALL, PAINT.copper, [0, 2.14, 0], [0.24, 0.26, 0.24]);
    block(g, PAINT.copper, [-0.35, 2.3, 0.35, 2.37], 0.7);
    block(g, PAINT.copper, [0.35, 1.7, 1.2, 1.98], 0.3);
  },
  hall(g) {
    block(g, PAINT.blush, [-1.9, 0, 1.9, 1.7]);
    prism(g, PAINT.slate, [[-2.1, 1.7], [2.1, 1.7], [0, 2.7]], DEEP + 0.1);
    block(g, PAINT.dark, [-0.3, 0, 0.3, 0.95], 0.06, FRONT);
    for (const x of [-1.4, -0.8, 0.8, 1.4]) for (const y of [0.45, 1.2]) block(g, PAINT.glass, [x - 0.17, y - 0.2, x + 0.17, y + 0.2], 0.06, FRONT);
    put(g, ROD, PAINT.white, [0, 2.12, FRONT + 0.05], [0.24, 0.06, 0.24], [Math.PI / 2, 0, 0]);
    block(g, PAINT.ink, [-0.02, 2.1, 0.02, 2.3], 0.05, FRONT + 0.09);
  },
};
// Built about the point the body turns about.
function buildCargo(kind, body) {
  const g = new THREE.Group(), inside = new THREE.Group();
  MODELS[kind.id](inside);
  inside.position.set(-body.middle.x, -body.middle.y, 0);
  g.add(inside);
  return g;
}

// ---------------------------------------------------------------- ships

// The outline of each hull, seen from the front and cut open where there is a hold.
const HULLS = {
  patience: { color: 'rhubarb', outlines: [[[-5.8, 0.22], [-5.35, -2.9], [5.35, -2.9], [5.8, 0.22], [5.6, 0.22], [5.6, 0], [-5.6, 0], [-5.6, 0.22]]], sign: -3.6 },
  tureen: { color: 'copper', outlines: [[[-5.2, 0], [-4.6, -1.5], [-3.2, -2.9], [3.2, -2.9], [4.6, -1.5], [5.2, 0], [2.7, 0], [2.7, -1.7], [-2.7, -1.7], [-2.7, 0]]], hold: [-2.7, -1.7, 2.7, 0], sign: -3.6 },
  sisters: { color: 'mauve', outlines: [-1, 1].map(n => [[-6.4, 0.22], [-5.9, -2.9], [-1.6, -2.9], [-0.95, 0], [-6.2, 0], [-6.2, 0.22]].map(([x, y]) => [x * n, y])), sign: -3.6 },
  landing: { color: 'sea', outlines: [[[-5.6, 0.22], [-5.1, -2.9], [5.1, -2.9], [5.6, 0], [5.6, 1.52], [5.4, 1.52], [5.4, 1.3], [0, 1.3], [0, 0], [-5.4, 0], [-5.4, 0.22]]], sign: -3 },
  agatha: { color: 'ink', outlines: [[[-5.1, 0.22], [-4.5, -2.9], [4.5, -2.9], [5.1, 0.22], [4.9, 0.22], [4.9, 0], [-4.9, 0], [-4.9, 0.22]]], funnel: true, sign: -3.1 },
};
const signPaint = (text, color) => {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 80;
  const c = canvas.getContext('2d');
  c.fillStyle = color;
  c.font = '700 62px "Franklin Gothic Medium", "Arial Narrow", Arial, sans-serif';
  c.textBaseline = 'middle';
  c.letterSpacing = '6px';
  c.fillText(text.toUpperCase(), 4, 44, 500);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshBasicMaterial({ map, transparent: true });
};
const SHIP_DEEP = 4.4, SHIP_BACK = -1; // she reaches further back than forward
function buildShip(ship) {
  const g = new THREE.Group(), inside = new THREE.Group();
  const { color, outlines, hold, funnel, sign } = HULLS[ship.id];
  const face = SHIP_BACK + SHIP_DEEP / 2;
  for (const outline of outlines) {
    prism(inside, PAINT[color], outline, SHIP_DEEP, SHIP_BACK);
    // Planks on every level stretch, and a pale band along her side.
    outline.forEach(([x, y], i) => {
      const [nx, ny] = outline[(i + 1) % outline.length];
      if (y === ny && Math.abs(nx - x) > 1 && y > -2) block(inside, PAINT.pale, [Math.min(x, nx), y - 0.07, Math.max(x, nx), y + 0.004], SHIP_DEEP + 0.02, SHIP_BACK);
    });
    const xs = outline.map(p => p[0]), l = Math.min(...xs) + 0.3, r = Math.max(...xs) - 0.3;
    if (!hold) block(inside, PAINT.white, [l - 0.07, -0.62, r + 0.07, -0.5], 0.03, face + 0.01);
    for (let x = l + 0.9; x < r - 0.4; x += 1.35) if (!hold || Math.abs(x) > 3.2) put(inside, ROD, PAINT.glass, [x, -0.34, face], [0.13, 0.06, 0.13], [Math.PI / 2, 0, 0]);
  }
  if (hold) { block(inside, PAINT.dark, hold, 0.1, SHIP_BACK - SHIP_DEEP / 2 + 0.1); block(inside, PAINT.white, [-4.6, -0.62, -3, -0.5], 0.03, face + 0.01); block(inside, PAINT.white, [3, -0.62, 4.6, -0.5], 0.03, face + 0.01); }
  if (funnel) {
    put(inside, ROD, PAINT.rhubarb, [0, 1.2, 0], [0.58, 2.4, 0.9]);
    put(inside, ROD, PAINT.white, [0, 1.75, 0], [0.6, 0.35, 0.93]);
    put(inside, ROD, PAINT.ink, [0, 2.3, 0], [0.6, 0.2, 0.93]);
  }
  const name = new THREE.Mesh(new THREE.PlaneGeometry(2.9, 0.45), signPaint(ship.name, '#f4f6f3'));
  name.position.set(sign + 0.2 + 0.4, hold ? -2.2 : -0.93, face + 0.03);
  if (hold) name.position.x = 0;
  inside.add(name);
  // Her load lines: the circle, and the winter, summer and tropical marks.
  const at = hold ? 3.6 : 3.2;
  const ring = put(inside, RING, PAINT.white, [at, -1.1, face + 0.02], [0.24]);
  ring.castShadow = false;
  block(inside, PAINT.white, [at - 0.34, -1.13, at + 0.34, -1.07], 0.03, face + 0.02);
  [-1.25, -1.1, -0.95].forEach(y => block(inside, PAINT.white, [at + 0.5, y - 0.025, at + 0.85, y + 0.025], 0.03, face + 0.02));
  // A flag, low and behind the deck so that it never looks like something in the way.
  put(inside, ROD, PAINT.dark, [-ship.half + 0.25, 0.7, -2.9], [0.05, 1.4, 0.05]);
  g.flag = put(inside, BOX, PAINT.white, [-ship.half - 0.15, 1.18, -2.9], [0.8, 0.42, 0.03]);
  inside.position.y = KEEL;
  g.add(inside);
  return g;
}

// ---------------------------------------------------------------- the crane, and the crane who drives it

const RING = new THREE.TorusGeometry(1, 0.12, 6, 24);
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
