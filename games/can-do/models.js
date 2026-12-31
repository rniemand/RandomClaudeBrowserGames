// Everything in the yard, from simple shapes. Models face +z and stand on y = 0 unless they say otherwise.

const LABELS = [0xe5312b, 0x1f7ae0, 0x18a558, 0xff8a1f, 0x8a3fd1, 0xffd02e, 0xf23f8c, 0x18b9c9];
const STEEL = 0xc9d1d9, DARK = 0x2a303c, WOOD = 0xb8804a, RED = 0xe2322d, YELLOW = 0xffc91f;

const group = (parent, x = 0, y = 0, z = 0) => {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  parent?.add(g);
  return g;
};
const RING = new THREE.TorusGeometry(1, 0.12, 8, 24);
const TUB = new THREE.CylinderGeometry(1, 0.8, 1, 16, 1, true);
const shiny = (color, glow = 0) => new THREE.MeshPhongMaterial({ color, shininess: 90, specular: 0x999999, emissive: color, emissiveIntensity: glow });
const GOLD = shiny(0xffc21a, 0.25);
// Painted on both sides, for tubs one can see into.
const both = color => new THREE.MeshLambertMaterial({ color, side: THREE.DoubleSide });

function canvasTexture(w, h, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
// A board with words, `w` wide.
function sign(lines, w, h, back, ink) {
  const map = canvasTexture(512, Math.round(512 * h / w), (c, cw, ch) => {
    c.fillStyle = back;
    c.fillRect(0, 0, cw, ch);
    c.strokeStyle = ink;
    c.lineWidth = 12;
    c.strokeRect(14, 14, cw - 28, ch - 28);
    c.fillStyle = ink;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    let size = ch * 0.72 / lines.length;
    c.font = `900 ${size}px "Arial Black", Arial, sans-serif`;
    size *= Math.min(1, (cw - 80) / Math.max(...lines.map(l => c.measureText(l).width)));
    c.font = `900 ${size}px "Arial Black", Arial, sans-serif`;
    lines.forEach((l, i) => c.fillText(l, cw / 2, ch * (0.54 + (i - (lines.length - 1) / 2) * 0.4)));
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map, side: THREE.DoubleSide }));
  m.castShadow = true;
  return m;
}
// Heaps of cans seen from far away. It repeats without seams.
function heapTexture() {
  const { fraction } = dice(7);
  const t = canvasTexture(512, 512, c => {
    c.fillStyle = '#59616e';
    c.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 620; i++) {
      const x = fraction() * 512, y = fraction() * 512, a = fraction() * Math.PI, color = LABELS[Math.floor(fraction() * LABELS.length)];
      for (const ox of [-512, 0, 512]) for (const oy of [-512, 0, 512]) {
        if (Math.abs(x + ox - 256) > 300 || Math.abs(y + oy - 256) > 300) continue;
        c.save();
        c.translate(x + ox, y + oy);
        c.rotate(a);
        c.fillStyle = 'rgba(20,24,34,.45)';
        c.fillRect(-19, -8, 42, 23);
        c.fillStyle = '#d5dbe1';
        c.fillRect(-21, -10, 42, 20);
        c.fillStyle = `#${color.toString(16).padStart(6, '0')}`;
        c.fillRect(-16, -11, 32, 22);
        c.fillStyle = 'rgba(255,255,255,.45)';
        c.fillRect(-16, -8, 32, 5);
        c.restore();
      }
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

// ---- cans ----
// A can is 1 high and 0.6 wide, centred on its middle.
const CAN_LABEL = new THREE.CylinderGeometry(0.3, 0.3, 0.84, 14, 1, true);
const CAN_METAL = mergeGeometries([
  new THREE.CylinderGeometry(0.24, 0.3, 0.08, 14).translate(0, 0.46, 0),
  new THREE.CylinderGeometry(0.3, 0.24, 0.08, 14).translate(0, -0.46, 0),
]);
let canPaints = null;
function canPaint() {
  canPaints ??= [new THREE.MeshPhongMaterial({
    shininess: 70, specular: 0x777777,
    // Grey, as each can is tinted with its own colour.
    map: canvasTexture(128, 64, c => {
      c.fillStyle = '#e4e4e4';
      c.fillRect(0, 0, 128, 64);
      c.fillStyle = '#fff';
      c.beginPath();
      c.moveTo(0, 40);
      c.bezierCurveTo(40, 5, 80, 70, 128, 25);
      c.lineTo(128, 38);
      c.bezierCurveTo(80, 84, 40, 20, 0, 54);
      c.fill();
      c.fillStyle = '#9a9a9a';
      c.fillRect(0, 0, 128, 4);
      c.fillRect(0, 60, 128, 4);
    }),
  }), new THREE.MeshPhongMaterial({ color: 0xdfe5ea, shininess: 110, specular: 0xaaaaaa })];
  return canPaints;
}
// Many cans drawn at once. begin(), then add() each, then end().
class CanField {
  constructor(parent, most) {
    this.most = most;
    this.label = new THREE.InstancedMesh(CAN_LABEL, canPaint()[0], most);
    this.metal = new THREE.InstancedMesh(CAN_METAL, canPaint()[1], most);
    this.metal.instanceMatrix = this.label.instanceMatrix;
    this.o = new THREE.Object3D();
    this.c = new THREE.Color();
    for (const m of [this.label, this.metal]) {
      m.frustumCulled = false;
      m.castShadow = m.receiveShadow = true;
      parent.add(m);
    }
    for (let i = 0; i < most; i++) this.label.setColorAt(i, this.c.set(0xffffff));
    this.n = 0;
  }
  begin() { this.n = 0; }
  // `size` is the height, `flat` from 0 (whole) to 1 (crushed).
  add(x, y, z, size, k, flat = 0, rx = 0, ry = 0, rz = 0) {
    if (this.n >= this.most) return;
    const { o } = this, wide = size * (1 + flat * 0.25);
    o.position.set(x, y, z);
    o.scale.set(wide, size * (1 - flat * 0.85), wide);
    o.rotation.set(rx, ry, rz);
    o.updateMatrix();
    this.label.setMatrixAt(this.n, o.matrix);
    this.label.setColorAt(this.n, this.c.set(LABELS[k % LABELS.length]));
    this.n++;
  }
  end() {
    this.label.count = this.metal.count = this.n;
    this.label.instanceMatrix.needsUpdate = this.label.instanceColor.needsUpdate = true;
  }
}
function oneCan(color, material) {
  const g = group();
  const label = new THREE.Mesh(CAN_LABEL, material ?? new THREE.MeshPhongMaterial({ color, map: canPaint()[0].map, shininess: 70 }));
  const metal = new THREE.Mesh(CAN_METAL, material ?? canPaint()[1]);
  label.castShadow = metal.castShadow = true;
  g.add(label, metal);
  return g;
}

// ---- the press ----
const PRESS_COLORS = [WOOD, 0x7d8a99, 0x1f7ae0, 0x18a558, 0xff8a1f, 0x8a3fd1, 0xe2322d, 0x18b9c9, 0x5b4bd6, 0x8a5a3a, 0xd9381e, 0xffc21a];
const ANVIL = 0.92; // The height the cans stand on.
function pressModel(level) {
  const g = group(), wide = 0.42 + 0.03 * level, color = PRESS_COLORS[level], frame = paint(color), steel = paint(STEEL), dark = paint(DARK);
  put(g, BOX, paint(0x8a5c33), [0, 0.78, 0], [wide * 2 + 0.5, 0.12, 1]);
  for (const x of [-1, 1]) for (const z of [-0.38, 0.38]) put(g, BOX, paint(0x6f4726), [x * (wide + 0.12), 0.36, z], [0.12, 0.72, 0.12]);
  put(g, BOX, dark, [0, ANVIL - 0.04, 0], [wide * 1.8, 0.08, 0.78]);
  for (const x of [-1, 1]) {
    put(g, BOX, frame, [x * (wide + 0.06), 1.36, 0], [0.12, 1.1, 0.22]);
    put(g, BALL, steel, [x * (wide + 0.06), 1.95, 0], [0.07]);
  }
  put(g, BOX, frame, [0, 1.86, 0], [wide * 2 + 0.26, 0.16, 0.26]);
  const ram = group(g, 0, 1.6, 0);
  put(ram, ROD, steel, [0, 0.36, 0], [0.07, 0.7, 0.07]);
  put(ram, BOX, frame, [0, 0.06, 0], [wide * 1.76, 0.12, 0.76]);
  put(ram, BOX, steel, [0, 0.01, 0], [wide * 1.7, 0.04, 0.7]);
  // Every press has something of its own on top.
  const top = group(g, 0, 1.94, 0), bulb = (x, y, c, r = 0.06) => put(top, BALL, paint(c, { glow: 0.9 }), [x, y, 0.05], [r]);
  const sides = make => [-1, 1].forEach(x => make(x * wide * 0.72, x));
  if (level === 1) sides(x => put(top, ROD, steel, [x, 0.05, 0], [0.07, 0.1, 0.07]));
  if (level === 2) for (let i = 0; i < 5; i++) put(top, BALL, paint(0xffffff), [(i - 2) * wide * 0.4, 0, 0.14], [0.035]);
  if (level === 3) sides(x => put(top, RING, dark, [x, 0.12, 0], [0.13, 0.13, 0.3]));
  if (level === 4) for (let i = 0; i < 6; i++) if (i !== 2 && i !== 3) bulb((i - 2.5) * wide * 0.36, 0.06, LABELS[i]);
  if (level === 5) sides(x => { put(top, ROD, steel, [x, 0.14, 0], [0.09, 0.3, 0.09]); put(top, BALL, steel, [x, 0.29, 0], [0.09]); });
  if (level === 6) sides(x => [0, 1, 2].forEach(i => put(top, BOX, paint([YELLOW, 0xffffff, YELLOW][i]), [x, 0.05 + i * 0.09, 0], [0.28 - i * 0.07, 0.08, 0.2])));
  if (level === 7) sides(x => { put(top, ROD, dark, [x, 0.17, 0], [0.07, 0.36, 0.07]); put(top, RING, steel, [x, 0.35, 0], [0.08, 0.08, 0.2], [Math.PI / 2, 0, 0]); });
  if (level === 8) sides((x, s) => { for (let i = 0; i < 3; i++) put(top, BOX, paint(YELLOW, { glow: 0.7 }), [x + (i % 2 ? 0.05 : -0.05) * s, 0.36 - i * 0.12, 0], [0.07, 0.17, 0.05], [0, 0, (i % 2 ? 0.6 : -0.6) * s]); });
  if (level === 9) sides(x => { for (let i = 0; i < 3; i++) put(top, new THREE.DodecahedronGeometry(1), paint([0x8f8578, 0x6f665b, 0xa39a8c][i], { flat: true }), [x + (i - 1) * 0.12, 0.05 + (i % 2) * 0.09, 0], [0.1]); });
  if (level === 10) sides(x => { put(top, SPIKE, paint(0x5b3a33), [x, 0.12, 0], [0.19, 0.3, 0.19]); put(top, BALL, paint(0xff7a1a, { glow: 1 }), [x, 0.25, 0], [0.075, 0.05, 0.075]); bulb(x, 0.34, 0xffd02e, 0.035); });
  if (level === 11) for (let i = 0; i < 5; i++) if (i !== 2) { put(top, SPIKE, GOLD, [(i - 2) * wide * 0.42, 0.12, 0], [0.1, 0.26, 0.1]); bulb((i - 2) * wide * 0.42, 0.27, LABELS[i], 0.045); }
  // The lever turns about the side of the frame.
  const lever = group(g, wide + 0.2, 1.45, 0);
  put(lever, ROD, dark, [0, 0, 0], [0.11, 0.14, 0.11], [0, 0, Math.PI / 2]);
  put(lever, ROD, steel, [0, 0, 0.45], [0.035, 0.95, 0.035], [Math.PI / 2, 0, 0]);
  const grip = put(lever, ROD, paint(RED), [0, 0, 0.95], [0.055, 0.28, 0.055], [Math.PI / 2, 0, 0]);
  const motor = group(g, -wide - 0.3, 1.5, 0);
  put(motor, BOX, paint(YELLOW), [0, 0, 0], [0.3, 0.34, 0.36]);
  const wheel = put(motor, ROD, dark, [0, 0, 0.22], [0.13, 0.06, 0.13], [Math.PI / 2, 0, 0]);
  put(wheel, BOX, steel, [0, 0.6, 0], [1.6, 0.3, 0.3]);
  return { group: g, ram, lever, grip, motor, wheel, wide };
}
function tubModel(color, r, h) {
  const g = group();
  const wall = put(g, TUB, both(color), [0, h / 2, 0], [r, h, r]);
  wall.castShadow = true;
  put(g, ROD, both(color), [0, 0.02, 0], [r * 0.8, 0.03, r * 0.8]);
  put(g, RING, paint(DARK), [0, h, 0], [r, r, r * 0.6], [Math.PI / 2, 0, 0]);
  return g;
}

// ---- what cans are carried in ----
// `at` is the middle of the cans in it and `r` how far they spread. `held` ones hang from the hands, others roll in front.
function carryModel(level) {
  const g = group(), dark = paint(DARK), steel = paint(STEEL);
  const wheel = (x, z, r = 0.14) => put(g, ROD, dark, [x, r, z], [r, 0.09, r], [0, 0, Math.PI / 2]);
  const bag = (x, color, s = 1) => {
    put(g, TUB, both(color), [x, -0.3 * s, 0], [0.2 * s, 0.4 * s, 0.13 * s]);
    put(g, RING, paint(color), [x, -0.08 * s, 0], [0.1, 0.14, 0.1]);
  };
  const box = (color, w, h, d, y) => {
    const m = both(color);
    put(g, BOX, m, [0, y, 0], [w, 0.05, d]);
    for (const x of [-1, 1]) put(g, BOX, m, [x * w / 2, y + h / 2, 0], [0.05, h, d], [0, 0, -x * 0.1]);
    for (const z of [-1, 1]) put(g, BOX, m, [0, y + h / 2, z * d / 2], [w, h, 0.05], [z * 0.1, 0, 0]);
  };
  if (level === 0) return { group: g, held: true, at: [0, -0.02, 0], r: 0.13 };
  if (level === 1) return bag(0.2, 0xff8a1f), { group: g, held: true, at: [0.2, -0.15, 0], r: 0.1 };
  if (level === 2) return bag(-0.3, 0x1f7ae0), bag(0.3, 0xff8a1f), { group: g, held: true, at: [0.3, -0.15, 0], r: 0.1, twin: true };
  if (level === 3) {
    [[-0.42, 0x18a558], [-0.24, 0xf23f8c], [0.24, 0xffd02e], [0.42, 0x8a3fd1]].forEach(([x, c]) => bag(x, c, 1.1));
    return { group: g, held: true, at: [0.3, -0.13, 0], r: 0.14, twin: true };
  }
  if (level === 9 || level === 10 || level === 11) {
    for (const x of level === 11 ? [-0.27, 0.27] : [0]) {
      if (level === 9) {
        put(g, BALL, paint(0x7a4be0, { glow: 0.3 }), [x, -0.22, 0], [0.21, 0.24, 0.18]);
        put(g, RING, paint(YELLOW), [x, -0.01, 0], [0.12, 0.12, 0.2], [Math.PI / 2, 0, 0]);
      } else {
        put(g, TUB, both(STEEL), [x, -0.24, 0], [0.22, 0.3, 0.22]);
        put(g, BALL, paint(0x07040f), [x, -0.09, 0], [0.18, 0.12, 0.18]);
        put(g, RING, paint(0xb46bff, { glow: 1 }), [x, -0.07, 0], [0.21, 0.21, 0.3], [Math.PI / 2, 0, 0]);
      }
    }
    return { group: g, held: true, at: [0, 0, 0], r: 0.1, hole: true };
  }
  if (level === 4) {
    box(0x18a558, 0.62, 0.3, 0.8, 0.38);
    wheel(0, -0.5, 0.2);
    for (const x of [-1, 1]) {
      put(g, ROD, paint(WOOD), [x * 0.28, 0.44, 0.45], [0.025, 1.3, 0.025], [Math.PI / 2 - 0.14, 0, 0]);
      put(g, BOX, dark, [x * 0.24, 0.18, 0.3], [0.05, 0.36, 0.05]);
    }
    return { group: g, at: [0, 0.55, 0], r: 0.3 };
  }
  if (level === 5) {
    for (let i = 0; i < 5; i++) for (const x of [-1, 1]) put(g, BOX, steel, [x * 0.33, 0.52 + i * 0.1, 0], [0.02, 0.02, 0.95]);
    for (let i = 0; i < 5; i++) for (const z of [-1, 1]) put(g, BOX, steel, [0, 0.52 + i * 0.1, z * 0.47], [0.66, 0.02, 0.02]);
    for (let i = 0; i < 7; i++) for (const x of [-1, 1]) put(g, BOX, steel, [x * 0.33, 0.72, -0.45 + i * 0.15], [0.02, 0.44, 0.02]);
    put(g, BOX, steel, [0, 0.48, 0], [0.66, 0.03, 0.95]);
    put(g, ROD, paint(RED), [0, 1.02, 0.58], [0.035, 0.7, 0.035], [0, 0, Math.PI / 2]);
    for (const x of [-0.28, 0.28]) for (const z of [-0.4, 0.4]) {
      wheel(x, z, 0.08);
      put(g, BOX, steel, [x, 0.3, z], [0.03, 0.36, 0.03]);
    }
    return { group: g, at: [0, 0.68, 0], r: 0.3 };
  }
  if (level === 6) {
    box(0x2f8f4e, 0.66, 0.85, 0.66, 0.16);
    wheel(-0.3, 0.3);
    wheel(0.3, 0.3);
    put(g, ROD, dark, [0, 1, 0.42], [0.03, 0.6, 0.03], [0, 0, Math.PI / 2]);
    return { group: g, at: [0, 0.85, 0], r: 0.26 };
  }
  if (level === 7) {
    put(g, TUB, both(0xffffff), [0, 0.52, 0], [0.45, 0.5, 0.75]);
    put(g, ROD, both(0xffffff), [0, 0.28, 0], [0.36, 0.04, 0.6]);
    put(g, RING, paint(0xffffff), [0, 0.77, 0], [0.46, 0.76, 0.6], [Math.PI / 2, 0, 0]);
    put(g, ROD, GOLD, [0, 0.95, -0.68], [0.03, 0.35, 0.03]);
    put(g, ROD, GOLD, [0, 1.1, -0.6], [0.03, 0.2, 0.03], [Math.PI / 2, 0, 0]);
    for (const x of [-0.3, 0.3]) for (const z of [-0.45, 0.45]) wheel(x, z, 0.13);
    return { group: g, at: [0, 0.68, 0], r: 0.33 };
  }
  box(YELLOW, 0.95, 0.65, 1.1, 0.25);
  for (const x of [-0.42, 0.42]) for (const z of [-0.45, 0.45]) wheel(x, z, 0.14);
  for (const x of [-0.5, 0.5]) put(g, BOX, dark, [x, 0.6, 0], [0.04, 0.12, 0.9]);
  return { group: g, at: [0, 0.75, 0], r: 0.4 };
}
function handModel(side) {
  const g = group(), glove = paint(0xffc91f), sleeve = paint(0x2f6fd0);
  put(g, BALL, glove, [0, 0, 0], [0.075, 0.06, 0.09]);
  put(g, BALL, glove, [-side * 0.06, 0.03, 0.01], [0.028, 0.03, 0.05]);
  put(g, ROD, paint(0xe0a80f), [0, -0.02, 0.1], [0.07, 0.05, 0.07], [Math.PI / 2 - 0.3, 0, 0]);
  put(g, ROD, sleeve, [0, -0.09, 0.32], [0.075, 0.42, 0.075], [Math.PI / 2 - 0.3, 0, 0]);
  g.traverse(m => { m.castShadow = false; });
  return g;
}

// ---- the truck and the magpie who buys ----
function magpieModel() {
  const g = group(), black = paint(0x1c2233), white = paint(0xffffff);
  put(g, BALL, black, [0, 0.42, 0], [0.24, 0.27, 0.3]);
  put(g, BALL, white, [0, 0.36, 0.1], [0.2, 0.2, 0.22]);
  const head = group(g, 0, 0.75, 0.1);
  put(head, BALL, black, [0, 0, 0], [0.18]);
  put(head, SPIKE, paint(0xffa51f), [0, -0.02, 0.24], [0.06, 0.2, 0.06], [Math.PI / 2, 0, 0]);
  for (const x of [-1, 1]) {
    put(head, BALL, white, [x * 0.09, 0.05, 0.12], [0.055]);
    put(head, BALL, paint(0x000000), [x * 0.095, 0.05, 0.165], [0.026]);
    put(g, ROD, paint(0xffa51f), [x * 0.09, 0.09, 0], [0.02, 0.18, 0.02]);
  }
  put(head, ROD, paint(RED), [0, 0.15, 0], [0.17, 0.1, 0.17]);
  put(head, BOX, paint(RED), [0, 0.11, 0.17], [0.24, 0.03, 0.18]);
  const wings = [-1, 1].map(x => {
    const w = group(g, x * 0.21, 0.52, 0);
    put(w, BALL, paint(0x2b4fa8), [x * 0.03, -0.1, -0.05], [0.05, 0.18, 0.2]);
    return w;
  });
  put(g, BOX, black, [0, 0.4, -0.42], [0.12, 0.04, 0.5], [0.4, 0, 0]);
  return { group: g, head, wings };
}
const PERCH = 2.52; // On top of the sign.
function truckModel() {
  const g = group(), body = paint(0x2f8fd8), dark = paint(DARK), steel = paint(STEEL);
  // The bed faces +z, where the player stands. The cab is on the right.
  put(g, BOX, dark, [0, 0.55, 0], [3.6, 0.18, 1.5]);
  put(g, BOX, body, [-0.6, 0.72, 0], [2.4, 0.16, 1.7]);
  put(g, BOX, body, [-0.6, 1.05, -0.8], [2.4, 0.6, 0.1]);
  put(g, BOX, body, [-1.78, 1.05, 0], [0.1, 0.6, 1.7]);
  put(g, BOX, body, [-0.6, 0.88, 0.8], [2.4, 0.26, 0.1]);
  put(g, BOX, body, [1.25, 1.1, 0], [1.2, 1.1, 1.7]);
  put(g, BOX, body, [1.2, 1.95, 0], [0.95, 0.65, 1.5]);
  put(g, BOX, paint(0xbfeaff), [1.2, 1.95, 0], [0.99, 0.42, 1.3]);
  put(g, BOX, paint(0xbfeaff), [1.2, 1.95, 0], [0.7, 0.42, 1.54]);
  put(g, BALL, paint(0xfff3b0, { glow: 0.6 }), [1.84, 1.1, 0.55], [0.12]);
  for (const x of [-1.1, 1.2]) for (const z of [-0.8, 0.8]) {
    put(g, ROD, dark, [x, 0.42, z], [0.42, 0.26, 0.42], [Math.PI / 2, 0, 0]);
    put(g, ROD, steel, [x, 0.42, z * 1.08], [0.2, 0.14, 0.2], [Math.PI / 2, 0, 0]);
  }
  const board = sign(['CASH', 'FOR CANS'], 2.1, 0.95, '#ffd02e', '#1e2430');
  board.position.set(-0.6, 2.1, -0.82);
  g.add(board);
  for (const x of [-1.5, 0.3]) put(g, ROD, dark, [x, 1.6, -0.86], [0.04, 1.2, 0.04]);
  const bird = magpieModel();
  bird.group.position.set(-0.6, PERCH, -0.82);
  g.add(bird.group);
  return { group: g, bird };
}

// ---- the helpers ----
// Each has move(t, beat): `t` in seconds, and `beat` from 0 to 1 over one crush, which lands at 0.
const down = beat => Math.max(0, Math.sin(beat * Math.PI)); // 0 on the ground, 1 at the top.
const HELPER_MODELS = {
  raccoon() {
    const g = group(), b = group(g), grey = paint(0x8b93a3), dark = paint(0x39404f), pale = paint(0xe9edf2);
    put(b, BALL, grey, [0, 0.42, 0], [0.27, 0.32, 0.24]);
    put(b, BALL, pale, [0, 0.38, 0.1], [0.19, 0.22, 0.17]);
    put(b, BALL, grey, [0, 0.86, 0.04], [0.27, 0.23, 0.23]);
    put(b, BALL, dark, [0, 0.88, 0.14], [0.24, 0.09, 0.15]);
    put(b, BALL, pale, [0, 0.79, 0.22], [0.1, 0.07, 0.1]);
    put(b, BALL, paint(0x000000), [0, 0.82, 0.32], [0.035]);
    for (const x of [-1, 1]) {
      put(b, BALL, paint(0xffffff), [x * 0.1, 0.89, 0.27], [0.045]);
      put(b, BALL, paint(0x000000), [x * 0.1, 0.89, 0.305], [0.024]);
      put(b, SPIKE, grey, [x * 0.17, 1.08, 0], [0.08, 0.16, 0.06]);
      put(b, BALL, dark, [x * 0.12, 0.08, 0.05], [0.09, 0.08, 0.14]);
      put(b, BALL, dark, [x * 0.27, 0.52, 0.06], [0.07, 0.15, 0.07]);
    }
    for (let i = 0; i < 5; i++) put(b, BALL, i % 2 ? dark : grey, [0, 0.3 + i * 0.11, -0.26 - i * 0.07], [0.12 - i * 0.01]);
    return { group: g, move: (t, beat) => { b.position.y = 0.12 + down(beat) * 0.8; b.rotation.y = Math.sin(t * 2) * 0.4; } };
  },
  hammer() {
    const g = group(), dark = paint(DARK), body = paint(0xff8a1f);
    put(g, BOX, dark, [0, 0.15, -0.6], [0.8, 0.3, 0.7]);
    put(g, BOX, body, [0, 0.8, -0.6], [0.6, 1, 0.5]);
    put(g, BOX, paint(0xbfeaff, { glow: 0.4 }), [0, 1.05, -0.34], [0.42, 0.22, 0.03]);
    for (const x of [-0.1, 0.1]) put(g, BALL, paint(0x1c2233), [x, 1.05, -0.32], [0.045]);
    const arm = group(g, 0, 1.4, -0.5);
    put(arm, BOX, paint(STEEL), [0, 0, 0.55], [0.13, 0.13, 1.2]);
    put(arm, ROD, paint(RED), [0, -0.1, 1.1], [0.24, 0.6, 0.24]);
    return { group: g, move: (t, beat) => { arm.rotation.x = 0.72 - down(beat) * 1.5; } };
  },
  elephant() {
    const g = group(), b = group(g), skin = paint(0x8fa3bd), pale = paint(0xb4c4d8);
    put(b, BALL, skin, [0, 1.5, -0.3], [0.85, 0.8, 1.1]);
    put(b, BALL, skin, [0, 1.85, 0.85], [0.6, 0.6, 0.55]);
    for (const x of [-1, 1]) {
      put(b, BALL, pale, [x * 0.72, 1.9, 0.7], [0.42, 0.55, 0.09], [0, x * 0.4, 0]);
      put(b, BALL, paint(0xffffff), [x * 0.25, 2.02, 1.32], [0.1]);
      put(b, BALL, paint(0x000000), [x * 0.25, 2.02, 1.4], [0.05]);
      put(b, SPIKE, paint(0xfffbe8), [x * 0.27, 1.5, 1.4], [0.07, 0.4, 0.07], [Math.PI / 2 + 0.3, 0, 0]);
      put(b, ROD, skin, [x * 0.45, 0.45, -0.9], [0.24, 0.9, 0.24]);
    }
    for (let i = 0; i < 6; i++) put(b, BALL, skin, [0, 1.65 - i * 0.2, 1.36 + Math.sin(i * 0.7) * 0.14], [0.2 - i * 0.02]);
    put(b, ROD, paint(0xf23f8c), [0, 2.36, -0.2], [0.35, 0.08, 0.35]);
    const legs = [-1, 1].map(x => {
      const l = group(b, x * 0.45, 0, 0.45);
      put(l, ROD, skin, [0, 0.45, 0], [0.26, 0.9, 0.26]);
      put(l, ROD, pale, [0, 0.05, 0.02], [0.29, 0.1, 0.29]);
      return l;
    });
    return { group: g, move: (t, beat) => { legs[0].position.y = down(beat) * 0.7; legs[1].position.y = down((beat + 0.5) % 1) * 0.7; b.rotation.z = Math.sin(beat * Math.PI * 2) * 0.05; } };
  },
  roller() {
    const g = group(), b = group(g), dark = paint(DARK), body = paint(YELLOW);
    const drum = put(b, ROD, paint(STEEL), [0, 0.7, 1.2], [0.7, 1.7, 0.7], [0, 0, Math.PI / 2]);
    for (const a of [0, 1, 2]) put(drum, BOX, dark, [0, 0, 0], [1.99, 0.8, 0.06], [0, a * Math.PI / 3, 0]);
    put(b, BOX, body, [0, 1.15, -0.5], [1.2, 0.7, 1.9]);
    for (const x of [-1, 1]) {
      put(b, BOX, body, [x * 0.92, 0.95, 0.8], [0.12, 0.2, 1.4]);
      put(b, ROD, dark, [x * 0.65, 0.65, -1], [0.65, 0.3, 0.65], [0, 0, Math.PI / 2]);
      for (const z of [-0.2, -1.2]) put(b, BOX, dark, [x * 0.5, 2, z], [0.08, 1.1, 0.08]);
    }
    put(b, BOX, paint(RED), [0, 2.6, -0.7], [1.3, 0.12, 1.3]);
    put(b, ROD, dark, [0.35, 1.8, 0.25], [0.09, 0.7, 0.09]);
    return { group: g, move: t => { b.position.z = Math.sin(t * 0.8) * 2.2; drum.rotation.x = Math.sin(t * 0.8) * 3.1; } };
  },
  dinosaur() {
    const g = group(), b = group(g), skin = paint(0x45b052), pale = paint(0xc6ea8c), spikes = paint(0xff8a1f);
    put(b, BALL, skin, [0, 3, 0], [1.1, 1.5, 1.1]);
    put(b, BALL, pale, [0, 2.8, 0.45], [0.8, 1.2, 0.75]);
    const head = group(b, 0, 5, 0.7);
    put(b, BALL, skin, [0, 4.2, 0.3], [0.65, 0.9, 0.6]);
    put(head, BALL, skin, [0, 0, 0.1], [0.75, 0.62, 0.9]);
    put(head, BALL, skin, [0, -0.1, 0.8], [0.6, 0.36, 0.7]);
    const jaw = put(head, BALL, pale, [0, -0.38, 0.7], [0.5, 0.18, 0.65]);
    for (const x of [-1, 1]) {
      put(head, BALL, paint(0xffffff), [x * 0.42, 0.4, 0.45], [0.2]);
      put(head, BALL, paint(0x000000), [x * 0.45, 0.42, 0.61], [0.09]);
      for (let i = 0; i < 3; i++) put(head, SPIKE, paint(0xffffff), [x * (0.42 - i * 0.12), -0.3, 0.95 + i * 0.2], [0.07, 0.2, 0.07], [Math.PI, 0, 0]);
      put(b, BALL, skin, [x * 0.95, 3.5, 0.75], [0.16, 0.18, 0.5], [0.5, 0, 0]);
    }
    for (let i = 0; i < 6; i++) {
      put(b, BALL, skin, [0, 2.4 - i * 0.32, -0.9 - i * 0.55], [0.75 - i * 0.11]);
      put(b, SPIKE, spikes, [0, 4.6 - i * 0.55, -0.55 - i * 0.32], [0.18, 0.5, 0.18], [-0.8, 0, 0]);
    }
    const legs = [-1, 1].map(x => {
      const l = group(b, x * 0.75, 0, 0.1);
      put(l, BALL, skin, [0, 1.4, 0], [0.5, 1, 0.6]);
      put(l, BALL, skin, [0, 0.25, 0.3], [0.5, 0.28, 0.75]);
      return l;
    });
    return { group: g, move: (t, beat) => { legs[0].position.y = down(beat) * 1.1; legs[1].position.y = down((beat + 0.5) % 1) * 1.1; b.rotation.z = Math.sin(beat * Math.PI * 2) * 0.07; head.rotation.y = Math.sin(t * 0.7) * 0.4; jaw.position.y = -0.45 - Math.abs(Math.sin(t * 1.3)) * 0.15; } };
  },
  robot() {
    const g = group(), b = group(g), red = paint(0xd63a3a), steel = paint(0xb8c4d2), dark = paint(DARK), glow = paint(0x7ff6ff, { glow: 1 });
    put(b, BOX, red, [0, 8.2, 0], [4, 3.6, 2.6]);
    put(b, BOX, steel, [0, 5.9, 0], [3, 1, 2]);
    put(b, BALL, glow, [0, 8.4, 1.3], [0.6, 0.6, 0.2]);
    const head = group(b, 0, 11.2, 0);
    put(head, BOX, steel, [0, 0, 0], [2.4, 1.8, 2]);
    put(head, BOX, dark, [0, 0.15, 1], [2, 0.7, 0.1]);
    for (const x of [-1, 1]) {
      put(head, BALL, glow, [x * 0.5, 0.15, 1.05], [0.24]);
      put(head, ROD, dark, [x * 1.3, 0.2, 0], [0.35, 0.3, 0.35], [0, 0, Math.PI / 2]);
    }
    put(head, ROD, dark, [0, 1.3, 0], [0.07, 0.9, 0.07]);
    put(head, BALL, paint(YELLOW, { glow: 0.8 }), [0, 1.8, 0], [0.25]);
    const arms = [-1, 1].map(x => {
      const a = group(b, x * 2.5, 9.4, 0);
      put(a, BALL, steel, [0, 0, 0], [0.8]);
      put(a, BOX, red, [x * 0.2, -1.9, 0], [0.9, 3, 1]);
      put(a, BALL, dark, [x * 0.2, -3.7, 0], [0.7]);
      return a;
    });
    const legs = [-1, 1].map(x => {
      const l = group(b, x * 1.1, 0, 0);
      put(l, BOX, steel, [0, 3.2, 0], [1, 4.6, 1.1]);
      put(l, BOX, red, [0, 0.6, 0.4], [1.8, 1.2, 2.8]);
      return l;
    });
    return { group: g, move: (t, beat) => { legs[0].position.y = down(beat) * 1.7; legs[1].position.y = down((beat + 0.5) % 1) * 1.7; arms.forEach((a, i) => { a.rotation.x = Math.sin(beat * Math.PI * 2) * (i ? 0.5 : -0.5); }); head.rotation.y = Math.sin(t * 0.5) * 0.5; } };
  },
  moon() {
    const g = group(), b = group(g), pale = paint(0xfff1b8, { glow: 0.45 }), dent = paint(0xe6cf86, { glow: 0.3 }), dark = paint(0x3a3350);
    put(b, BALL, pale, [0, 9, 0], [9]);
    for (const [x, y, z, r] of [[-5, 13.5, 5.6, 1.6], [5.6, 4.6, 5.4, 1.9], [4, 15.4, 4.6, 1.1], [-5.6, 4.2, 5, 1.1]]) put(b, BALL, dent, [x, y, z], [r, r, r * 0.5]);
    for (const x of [-1, 1]) {
      put(b, BALL, dark, [x * 2.5, 10.5, 8.4], [0.75, 1.1, 0.4]);
      put(b, BALL, paint(0xffa3a3, { glow: 0.3 }), [x * 4.6, 8, 7.4], [1.2, 0.8, 0.5]);
    }
    for (let i = -4; i <= 4; i++) put(b, BALL, dark, [i * 0.5, 7.6 + i * i * 0.06, 8.85], [0.32]);
    put(b, ROD, paint(0xc79a5b), [0, 78, 0], [0.4, 122, 0.4]);
    return { group: g, move: (t, beat) => { b.position.y = down(beat) * 15; b.rotation.y = Math.sin(t * 0.4) * 0.3; } };
  },
};
// Where they stand, how large they are drawn, seconds for one crush, how wide the cans under them lie, and where friends of the same kind go.
const HELPER_SPOTS = {
  raccoon: { at: [-5.6, 0, -8.4], beat: 0.9, wide: 0.5, more: [[-7, 0, -7.8], [-6.7, 0, -9.7]] },
  hammer: { at: [5.4, 0, -9], beat: 0.8, wide: 0.6, front: 0.55, more: [[6.9, 0, -8.6], [8.4, 0, -8.2]] },
  elephant: { at: [-10, 0, -13], beat: 1.4, wide: 1.3, front: 0.5, more: [[-13.8, 0, -12], [-6.4, 0, -15]] },
  roller: { at: [9.5, 0, -14], beat: 1, wide: 2.4, front: 1, more: [[13, 0, -13], [6.4, 0, -16]] },
  dinosaur: { at: [-16.5, 0, -21], beat: 1.5, wide: 2, front: 0.5, more: [[-24, 0, -19], [-9.5, 0, -23]] },
  robot: { at: [18, 0, -27], beat: 1.9, wide: 3.5, front: 0.6, more: [[29, 0, -25], [8, 0, -30]] },
  moon: { at: [0, 24, -62], beat: 3.6, wide: 0, more: [] },
};

// ---- things that sound like cans but are not ----
// Each is about half a metre high.
const FIND_MODELS = {
  candle(g) {
    put(g, ROD, paint(0xd8b06a), [0, 0.03, 0], [0.2, 0.05, 0.2]);
    put(g, ROD, paint(0xfff3dc), [0, 0.22, 0], [0.08, 0.36, 0.08]);
    put(g, BALL, paint(0xffb01f, { glow: 1 }), [0, 0.48, 0], [0.045, 0.09, 0.045]);
  },
  candy(g) {
    for (let i = 0; i < 9; i++) put(g, BALL, paint(i % 2 ? 0xffffff : RED), [0, 0.05 + i * 0.045, 0], [0.05]);
    for (let i = 0; i < 7; i++) put(g, BALL, paint(i % 2 ? RED : 0xffffff), [0.1 - Math.cos(i * 0.5) * 0.1, 0.45 + Math.sin(i * 0.5) * 0.1, 0], [0.05]);
  },
  canary(g) {
    const y = paint(0xffd92e), o = paint(0xff8a1f);
    put(g, BALL, y, [0, 0.24, 0], [0.15, 0.17, 0.18]);
    put(g, BALL, y, [0, 0.42, 0.06], [0.11]);
    put(g, SPIKE, o, [0, 0.41, 0.19], [0.03, 0.08, 0.03], [Math.PI / 2, 0, 0]);
    put(g, BOX, y, [0, 0.24, -0.2], [0.08, 0.03, 0.2], [0.4, 0, 0]);
    for (const x of [-1, 1]) {
      put(g, BALL, paint(0), [x * 0.06, 0.45, 0.145], [0.018]);
      put(g, ROD, o, [x * 0.05, 0.05, 0], [0.012, 0.1, 0.012]);
      put(g, BALL, paint(0xf0b800), [x * 0.14, 0.25, -0.02], [0.03, 0.1, 0.12]);
    }
  },
  cannon(g) {
    put(g, ROD, paint(0x39404f), [0, 0.27, 0.05], [0.1, 0.5, 0.1], [1.2, 0, 0]);
    put(g, BALL, paint(0x39404f), [0, 0.18, -0.2], [0.12]);
    put(g, RING, paint(0x596273), [0, 0.355, 0.28], [0.1, 0.1, 0.2], [-0.37, 0, 0]);
    for (const x of [-1, 1]) put(g, ROD, paint(WOOD), [x * 0.15, 0.15, 0], [0.15, 0.05, 0.15], [0, 0, Math.PI / 2]);
  },
  cantaloupe(g) {
    put(g, BALL, paint(0xe9b872), [0, 0.22, 0], [0.24, 0.22, 0.24]);
    for (let i = 0; i < 4; i++) put(g, RING, paint(0xc9d08a), [0, 0.22, 0], [0.237, 0.217, 0.08], [0, i * Math.PI / 4, 0]);
    put(g, ROD, paint(0x4f8a3a), [0, 0.46, 0], [0.02, 0.08, 0.02]);
    for (const x of [-1, 1]) put(g, BALL, paint(0xffffff), [x * 0.08, 0.27, 0.21], [0.05]), put(g, BALL, paint(0), [x * 0.08, 0.27, 0.25], [0.022]);
    put(g, BALL, paint(0x5a2b1c), [0, 0.15, 0.23], [0.035, 0.045, 0.02]);
  },
  toucan(g) {
    const k = paint(0x1c2233);
    put(g, BALL, k, [0, 0.24, 0], [0.13, 0.19, 0.14]);
    put(g, BALL, k, [0, 0.45, 0.03], [0.11]);
    put(g, BALL, paint(0xffffff), [0, 0.39, 0.09], [0.08, 0.1, 0.06]);
    put(g, BALL, paint(0xff8a1f), [0, 0.45, 0.24], [0.05, 0.065, 0.17]);
    put(g, BALL, paint(0x1c2233), [0, 0.42, 0.39], [0.035, 0.04, 0.04]);
    for (const x of [-1, 1]) put(g, BALL, paint(0x4fb8ff), [x * 0.09, 0.49, 0.08], [0.035]), put(g, BALL, paint(0), [x * 0.115, 0.49, 0.095], [0.016]);
    put(g, BOX, k, [0, 0.12, -0.14], [0.09, 0.03, 0.22], [0.7, 0, 0]);
  },
  canoe(g) {
    put(g, BALL, paint(0xb5552d), [0, 0.18, 0], [0.42, 0.13, 0.13]);
    put(g, BALL, paint(0x6d2f16), [0, 0.25, 0], [0.34, 0.08, 0.1]);
    for (const x of [-1, 1]) put(g, SPIKE, paint(0xb5552d), [x * 0.37, 0.27, 0], [0.06, 0.18, 0.04], [0, 0, -x * 0.4]);
    put(g, ROD, paint(0xe8c48a), [0.05, 0.32, 0.05], [0.015, 0.6, 0.015], [0, 0, 1.1]);
    put(g, BOX, paint(0xe8c48a), [-0.24, 0.18, 0.05], [0.1, 0.06, 0.02], [0, 0, 1.1]);
  },
  pelican(g) {
    const w = paint(0xffffff), o = paint(0xff9f2e);
    put(g, BALL, w, [0, 0.24, -0.04], [0.15, 0.15, 0.2]);
    put(g, ROD, w, [0, 0.38, 0.06], [0.04, 0.22, 0.04]);
    put(g, BALL, w, [0, 0.5, 0.08], [0.08]);
    put(g, BALL, o, [0, 0.49, 0.25], [0.03, 0.02, 0.17]);
    put(g, BALL, paint(0xffc566), [0, 0.43, 0.23], [0.05, 0.08, 0.13]);
    for (const x of [-1, 1]) put(g, BALL, paint(0), [x * 0.06, 0.53, 0.13], [0.016]), put(g, ROD, o, [x * 0.06, 0.05, -0.02], [0.013, 0.12, 0.013]);
  },
  candelabra(g) {
    put(g, ROD, GOLD, [0, 0.02, 0], [0.14, 0.04, 0.14]);
    put(g, ROD, GOLD, [0, 0.2, 0], [0.025, 0.36, 0.025]);
    put(g, ROD, GOLD, [0, 0.27, 0], [0.02, 0.44, 0.02], [0, 0, Math.PI / 2]);
    for (const x of [-0.21, 0, 0.21]) {
      const y = x ? 0.29 : 0.38;
      put(g, ROD, GOLD, [x, y, 0], [0.045, 0.03, 0.045]);
      put(g, ROD, paint(0xfff3dc), [x, y + 0.08, 0], [0.025, 0.14, 0.025]);
      put(g, BALL, paint(0xffb01f, { glow: 1 }), [x, y + 0.19, 0], [0.02, 0.045, 0.02]);
    }
  },
  cancan(g) {
    const skin = paint(0xb87850);
    put(g, SPIKE, paint(RED), [0, 0.27, 0], [0.2, 0.24, 0.2]);
    put(g, RING, paint(0xffffff), [0, 0.16, 0], [0.19, 0.19, 0.3], [Math.PI / 2, 0, 0]);
    put(g, BALL, skin, [0, 0.45, 0], [0.075]);
    put(g, BALL, paint(0x3b1d2b), [0, 0.49, -0.02], [0.08, 0.06, 0.08]);
    put(g, SPIKE, paint(0xffd02e), [0.04, 0.58, 0], [0.025, 0.12, 0.025]);
    put(g, ROD, paint(0x1c2233), [-0.05, 0.07, 0], [0.02, 0.15, 0.02]);
    put(g, ROD, paint(0x1c2233), [0.17, 0.3, 0.1], [0.022, 0.28, 0.022], [0.4, 0, -1.1]);
    for (const x of [-1, 1]) put(g, ROD, skin, [x * 0.12, 0.4, 0], [0.014, 0.2, 0.014], [0, 0, x * 0.9]);
  },
};
const findModel = id => {
  const g = group();
  FIND_MODELS[id](g);
  return g;
};

// ---- what the mountain hides ----
function machineModel() {
  const g = group(), red = paint(0xe2322d), dark = paint(0x20242f), glass = paint(0x9fe8ff, { glow: 0.5 });
  put(g, BOX, red, [0, 23, 0], [28, 46, 18]);
  put(g, BOX, paint(0xb3211d), [0, 1, 0], [30, 2, 20]);
  put(g, BOX, glass, [-4, 27, 9.1], [17, 24, 0.4]);
  for (let y = 0; y < 4; y++) {
    put(g, BOX, dark, [-4, 17 + y * 6, 9.5], [17, 0.5, 0.6]);
    for (let x = 0; x < 5; x++) {
      const c = oneCan(LABELS[(x + y * 3) % 8]);
      pose(c, [-10.6 + x * 3.3, 19.6 + y * 6, 9.8], [4.3]);
      g.add(c);
    }
  }
  const name = sign(['ENDLESS FIZZ'], 24, 5.4, '#ffd02e', '#e2322d');
  name.position.set(0, 42.4, 9.2);
  g.add(name);
  put(g, BOX, dark, [9.4, 27, 9.1], [6, 24, 0.5]);
  for (let i = 0; i < 4; i++) put(g, BOX, paint(LABELS[i], { glow: 0.5 }), [9.4, 35 - i * 4, 9.5], [4, 2.4, 0.6]);
  put(g, BOX, paint(0x07080c), [0, 8, 9], [20, 7, 0.8]);
  put(g, BOX, paint(STEEL), [0, 4.2, 10], [22, 0.8, 3]);
  const stuck = put(g, BALL, paint(0xff2a2a, { glow: 1 }), [9.4, 18.2, 9.4], [1.6, 1.6, 0.8]);
  return { group: g, stuck };
}

// ---- pictures for the shop ----
const PICTURES = {
  press: level => pressModel(level).group,
  carry: level => {
    if (level) return carryModel(level).group;
    const g = group();
    g.add(pose(handModel(-1), [-0.12, 0, 0]), pose(handModel(1), [0.12, 0, 0]));
    return g;
  },
  speed() {
    const g = group();
    put(g, ROD, paint(RED), [0, 0.3, 0], [0.3, 0.6, 0.3]);
    put(g, SPIKE, paint(STEEL), [0, 0.75, 0], [0.3, 0.35, 0.3]);
    put(g, ROD, paint(STEEL), [0.16, 1, 0], [0.03, 0.5, 0.03], [0, 0, -0.7]);
    put(g, BALL, paint(0xffc91f), [0.42, 0.95, 0], [0.07, 0.11, 0.07]);
    return g;
  },
  shoes() {
    const g = group();
    for (const x of [-0.2, 0.2]) {
      put(g, BALL, paint(0xffffff), [x, 0.07, 0.02], [0.16, 0.08, 0.42]);
      put(g, BALL, paint(RED), [x, 0.17, 0.12], [0.14, 0.13, 0.27]);
      put(g, BALL, paint(RED), [x, 0.24, -0.17], [0.135, 0.19, 0.2]);
      put(g, ROD, paint(0xffffff), [x, 0.41, -0.17], [0.09, 0.07, 0.1]);
      for (const z of [0.02, 0.12]) put(g, BOX, paint(0xffffff), [x, 0.31 - z * 0.5, z], [0.13, 0.025, 0.04], [0.5, 0, 0]);
      // Little wings, as they are quick.
      for (let i = 0; i < 3; i++) put(g, BALL, paint(YELLOW), [x + Math.sign(x) * 0.14, 0.24 + i * 0.07, -0.24 - i * 0.05], [0.025, 0.035, 0.14 - i * 0.02], [0.4, 0, 0]);
    }
    return g;
  },
  shine() {
    const g = group();
    g.add(pose(oneCan(0x18b9c9), [0, 0.5, 0], [1], [0.15, 0, -0.2]));
    for (const [x, y, s] of [[0.45, 0.9, 0.17], [-0.42, 0.65, 0.11], [0.4, 0.2, 0.09]]) for (const r of [0, Math.PI / 2]) put(g, BALL, paint(0xfff3a0, { glow: 1 }), [x, y, 0.2], [s * 0.22, s, s * 0.22], [0, 0, r]);
    return g;
  },
  lucky() {
    const g = group();
    put(g, new THREE.TorusGeometry(0.35, 0.12, 10, 20, Math.PI), paint(RED), [0, 0.45, 0]);
    for (const x of [-0.35, 0.35]) put(g, ROD, paint(RED), [x, 0.35, 0], [0.12, 0.22, 0.12]), put(g, ROD, paint(STEEL), [x, 0.17, 0], [0.125, 0.16, 0.125]);
    g.add(pose(oneCan(0, GOLD), [0, 0.2, 0], [0.4], [0, 0, 0.5]));
    return g;
  },
  chute() {
    const g = group();
    put(g, BOX, paint(0x1f7ae0), [0, 0.5, 0], [0.5, 0.05, 1.4], [0.6, 0, 0]);
    for (const x of [-0.27, 0.27]) put(g, BOX, paint(YELLOW), [x, 0.56, 0], [0.05, 0.16, 1.4], [0.6, 0, 0]);
    for (const z of [-0.4, 0.2]) g.add(pose(oneCan(z > 0 ? RED : 0x18a558), [0, 0.6 - z * 0.66, z], [0.4, 0.07, 0.4], [0.6, 0, 0]));
    return g;
  },
  motor() {
    const g = pressModel(1).motor;
    g.position.set(0, 0.3, 0);
    return g;
  },
  belt() {
    const g = group();
    put(g, BOX, paint(DARK), [0, 0.5, 0], [1.7, 0.08, 0.5]);
    for (const x of [-0.85, 0, 0.85]) put(g, ROD, paint(STEEL), [x, 0.45, 0], [0.1, 0.56, 0.1], [Math.PI / 2, 0, 0]), put(g, BOX, paint(YELLOW), [x * 0.8, 0.2, 0], [0.06, 0.4, 0.4]);
    [-0.5, 0, 0.5].forEach((x, i) => g.add(pose(oneCan(LABELS[i]), [x, 0.75, 0], [0.42])));
    return g;
  },
};
