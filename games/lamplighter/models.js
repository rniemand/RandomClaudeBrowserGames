// Lamplighter: everything that stands in the town, built from simple shapes. One square is one unit wide.

const paints = new Map();
function paint(color, { glow = 0, flat = false, clear = 1 } = {}) {
  const key = [color, glow, flat, clear].join();
  if (!paints.has(key)) {
    paints.set(key, new THREE.MeshLambertMaterial({
      color, flatShading: flat, emissive: glow ? color : 0, emissiveIntensity: glow, transparent: clear < 1, opacity: clear, depthWrite: clear === 1,
    }));
  }
  return paints.get(key);
}
function put(parent, geometry, material, [x = 0, y = 0, z = 0] = [], [sx = 1, sy = sx, sz = sx] = [], [rx = 0, ry = 0, rz = 0] = []) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.scale.set(sx, sy, sz);
  mesh.rotation.set(rx, ry, rz);
  mesh.castShadow = mesh.receiveShadow = !material.transparent;
  parent.add(mesh);
  return mesh;
}
const BOX = new THREE.BoxGeometry(1, 1, 1);
const BALL = new THREE.SphereGeometry(1, 18, 12);
const ROD = new THREE.CylinderGeometry(1, 1, 1, 14);
const SPIKE = new THREE.ConeGeometry(1, 1, 10);
const HIP = new THREE.ConeGeometry(Math.SQRT1_2, 1, 4).rotateY(Math.PI / 4).translate(0, 0.5, 0);
const HEAD = new THREE.CylinderGeometry(1, 0.68, 1, 4).rotateY(Math.PI / 4);
const WEDGE = new THREE.CylinderGeometry(1, 1, 1, 3);
// A roof one unit wide, high and long, with its ridge along z and its foot at y = 0.
const GABLE = new THREE.CylinderGeometry(1, 1, 1, 3).rotateX(-Math.PI / 2).translate(0, 0.5, 0).scale(1 / Math.sqrt(3), 1 / 1.5, 1);
const ARC = new THREE.TorusGeometry(1, 0.22, 8, 18, Math.PI * 1.2);

const BEAM_Y = 0.5; // how high the light travels, which is also the middle of every mirror and lantern
const WALLS = [0xe2b48e, 0xc98a78, 0xb9a3bd, 0xead2a4, 0x93aab0, 0xd99c80];
const ROOFS = [0x7d3b4c, 0x4b4a75, 0x8f5140, 0x3d5f6c, 0x6b3f63];
const DARK_WINDOW = paint(0x39375a);
const LIT_WINDOW = paint(0xffcf6b, { glow: 0.95 });

// `chance` gives a whole number below its argument.
function buildHouse(chance) {
  const g = new THREE.Group();
  const wall = paint(WALLS[chance(WALLS.length)]);
  const roof = paint(ROOFS[chance(ROOFS.length)], { flat: true });
  const high = 0.5 + chance(4) * 0.06;
  const windows = [];
  const window = (x, y, z, turn = 0) => windows.push(put(g, BOX, DARK_WINDOW, [x, y, z], [0.13, 0.17, 0.03], [0, turn, 0]));
  put(g, BOX, wall, [0, high / 2, 0], [0.8, high, 0.8]);
  if (chance(4) === 0) put(g, HIP, roof, [0, high, 0], [0.92, 0.42, 0.92]);
  else {
    const across = chance(2);
    put(g, GABLE, wall, [0, high - 0.01, 0], [0.8, 0.34, 0.79], [0, across ? Math.PI / 2 : 0, 0]);
    // Two sloping slabs leave the gable end showing.
    const slabs = new THREE.Group();
    slabs.rotation.y = across ? Math.PI / 2 : 0;
    g.add(slabs);
    for (const side of [-1, 1]) put(slabs, BOX, roof, [side * 0.225, high + 0.185, 0], [0.61, 0.06, 0.94], [0, 0, -side * 0.705]);
  }
  put(g, BOX, paint(0x74505a), [chance(2) ? 0.2 : -0.2, high + 0.34, -0.18], [0.12, 0.3, 0.12]);
  const door = chance(3) - 1;
  put(g, BOX, paint(ROOFS[chance(ROOFS.length)]), [door * 0.22, 0.15, 0.4], [0.16, 0.3, 0.03]);
  for (const x of [-0.22, 0, 0.22]) if (Math.abs(x - door * 0.22) > 0.1) window(x, high * 0.62, 0.405);
  for (const x of [-1, 1]) for (const z of [-0.18, 0.18]) window(x * 0.405, high * 0.62, z, Math.PI / 2);
  g.userData.light = on => { for (const w of windows) w.material = on ? LIT_WINDOW : DARK_WINDOW; };
  return g;
}

function buildLantern() {
  const g = new THREE.Group();
  const iron = paint(0x2b2840), gilt = paint(0xd6a445, { glow: 0.12 });
  put(g, ROD, paint(0x6e6788), [0, 0.03, 0], [0.3, 0.06, 0.3]);
  put(g, ROD, iron, [0, 0.18, 0], [0.045, 0.28, 0.045]);
  put(g, ROD, gilt, [0, 0.31, 0], [0.14, 0.04, 0.14]);
  const glass = put(g, HEAD, new THREE.MeshBasicMaterial({ color: 0x59658c }), [0, BEAM_Y, 0], [0.23, 0.34, 0.23]);
  for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) put(g, BOX, iron, [x * 0.142, BEAM_Y, z * 0.142], [0.03, 0.36, 0.03], [z * 0.07 * 1.4, 0, -x * 0.07 * 1.4]);
  put(g, HIP, gilt, [0, 0.67, 0], [0.33, 0.13, 0.33]);
  put(g, BALL, gilt, [0, 0.81, 0], [0.035]);
  glass.castShadow = false;
  const [cold, warm] = [new THREE.Color(0x59658c), new THREE.Color(0xfff0bf)];
  g.userData.glow = n => glass.material.color.lerpColors(cold, warm, n);
  return g;
}

function buildMirror(bolted = false) {
  const g = new THREE.Group();
  const frame = paint(bolted ? 0x4c8f80 : 0xd6a445, { glow: 0.12 });
  if (bolted) {
    put(g, BOX, paint(0x6e6788), [0, 0.08, 0], [0.72, 0.16, 0.5]);
    for (const x of [-0.29, 0.29]) for (const z of [-0.18, 0.18]) put(g, ROD, paint(0x2b2840), [x, 0.18, z], [0.045, 0.05, 0.045]);
  } else put(g, ROD, paint(0x3a3557), [0, 0.03, 0], [0.24, 0.06, 0.24]);
  put(g, ROD, frame, [0, 0.14, 0], [0.04, 0.2, 0.04]);
  const [y, w, h] = [BEAM_Y + 0.02, 0.86, 0.54];
  for (const s of [-1, 1]) {
    put(g, BOX, frame, [0, y + s * h / 2, 0], [w + 0.06, 0.06, 0.09]);
    put(g, BOX, frame, [s * w / 2, y, 0], [0.06, h, 0.09]);
  }
  const glass = put(g, BOX, paint(0xc4d8ec, { glow: 0.35 }), [0, y, 0], [w, h, 0.05]);
  g.userData.glow = on => { glass.material = on ? paint(0xffeebc, { glow: 0.75 }) : paint(0xc4d8ec, { glow: 0.35 }); };
  return g;
}

function buildPrism() {
  const g = new THREE.Group();
  put(g, ROD, paint(0x3a3557), [0, 0.03, 0], [0.24, 0.06, 0.24]);
  put(g, ROD, paint(0xd6a445, { glow: 0.12 }), [0, 0.13, 0], [0.09, 0.18, 0.09]);
  put(g, WEDGE, paint(0xd6a445, { glow: 0.12 }), [0, 0.23, 0], [0.34, 0.05, 0.34]);
  const glass = put(g, WEDGE, paint(0xbfe9f5, { glow: 0.4, flat: true, clear: 0.8 }), [0, BEAM_Y + 0.02, 0], [0.3, 0.52, 0.3]);
  g.userData.glow = on => { glass.material = paint(on ? 0xfff1cc : 0xbfe9f5, { glow: on ? 0.8 : 0.4, flat: true, clear: 0.8 }); };
  return g;
}

const FURS = [[0xe08a3c, 0xf6dcb4], [0x6f7391, 0xe6e6f0], [0x33304a, 0xf1ece2]];
function buildCat(which) {
  const g = new THREE.Group();
  const [fur, pale] = FURS[which % FURS.length].map(c => paint(c));
  put(g, ROD, paint(0xb53f58), [0, 0.03, 0], [0.38, 0.06, 0.38]);
  put(g, ROD, paint(0xe9b7a4), [0, 0.065, 0], [0.3, 0.02, 0.3]);
  const head = (parent, at, eyes) => {
    const h = new THREE.Group();
    h.position.set(...at);
    parent.add(h);
    put(h, BALL, fur, [0, 0, 0], [0.13, 0.115, 0.12]);
    put(h, BALL, pale, [0, -0.035, 0.085], [0.06, 0.04, 0.045]);
    for (const x of [-1, 1]) {
      put(h, SPIKE, fur, [x * 0.075, 0.115, 0], [0.045, 0.1, 0.035], [0, 0, -x * 0.2]);
      if (eyes) put(h, BALL, paint(0xc9ff8a, { glow: 1 }), [x * 0.055, 0.025, 0.1], [0.032, 0.038, 0.02]);
    }
  };
  const asleep = new THREE.Group(), awake = new THREE.Group();
  g.add(asleep, awake);
  const body = put(asleep, BALL, fur, [0.02, 0.17, -0.03], [0.26, 0.14, 0.21]);
  head(asleep, [-0.15, 0.17, 0.13], false);
  put(asleep, ARC, fur, [0.03, 0.12, 0], [0.24, 0.24, 0.24], [Math.PI / 2, 0, -0.9]);
  put(awake, BALL, fur, [0, 0.26, 0], [0.15, 0.22, 0.15]);
  put(awake, BALL, pale, [0, 0.27, 0.07], [0.09, 0.14, 0.09]);
  head(awake, [0, 0.52, 0.05], true);
  put(awake, ARC, fur, [0.16, 0.24, -0.05], [0.13, 0.17, 0.13], [0, 0, -0.8]);
  awake.visible = false;
  g.userData.wake = on => { asleep.visible = !on; awake.visible = on; };
  g.userData.move = (t, since) => {
    body.scale.y = 0.14 + Math.sin(t * 1.5 + which) * 0.009;
    awake.position.y = since < 0.4 ? Math.sin((since / 0.4) * Math.PI) * 0.35 : 0;
  };
  return g;
}
