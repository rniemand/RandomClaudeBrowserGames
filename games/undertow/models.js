// Undertow: the boats and creatures, all built from simple shapes.
// Boats face +x and creatures face -x. Each is centred on its own middle and has `move(t)` to keep it alive.

const paints = new Map();
function paint(color, { glow = 0, flat = false, clear = 1 } = {}) {
  const key = [color, glow, flat, clear].join();
  if (!paints.has(key)) {
    paints.set(key, new THREE.MeshLambertMaterial({
      color, flatShading: flat, emissive: glow ? color : 0, emissiveIntensity: glow,
      transparent: clear < 1, opacity: clear, depthWrite: clear === 1, side: clear < 1 ? THREE.DoubleSide : THREE.FrontSide,
    }));
  }
  return paints.get(key);
}
function put(parent, geometry, material, [x = 0, y = 0, z = 0] = [], [sx = 1, sy = sx, sz = sx] = [], [rx = 0, ry = 0, rz = 0] = []) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.scale.set(sx, sy, sz);
  mesh.rotation.set(rx, ry, rz);
  parent.add(mesh);
  return mesh;
}
const BALL = new THREE.SphereGeometry(1, 20, 14);
const LUMP = new THREE.IcosahedronGeometry(1, 1);
const BOX = new THREE.BoxGeometry(1, 1, 1);
const ROD = new THREE.CylinderGeometry(1, 1, 1, 14);
const SPIKE = new THREE.ConeGeometry(1, 1, 8);
const RING = new THREE.TorusGeometry(1, 0.12, 8, 24);
const DOME = new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2);

function eye(parent, at, size = 0.14, color = 0xf4f1d8, glow = 0.5) {
  put(parent, BALL, paint(color, { glow }), at, [size]);
  put(parent, BALL, paint(0x0b1013), [at[0] - size * 0.72, at[1], at[2] + (at[2] >= 0 ? 0.3 : -0.3) * size], [size * 0.5]);
}
// A string of joints that can bend: tentacles, tails and weed. It hangs along -y.
function chain(parent, at, { joints = 6, radius = 0.12, length = 0.3, color, turn = [0, 0, 0], glow = 0, tip = 0.25 }) {
  const all = [];
  let from = new THREE.Group();
  from.position.set(...at);
  from.rotation.set(...turn);
  parent.add(from);
  for (let i = 0; i < joints; i++) {
    const joint = new THREE.Group();
    if (i) joint.position.y = -length;
    const r = radius * (1 - ((1 - tip) * i) / joints);
    put(joint, BALL, paint(color, { glow }), [0, -length / 2, 0], [r, length * 0.72, r]);
    from.add(joint);
    all.push(joint);
    from = joint;
  }
  return (t, bend = 0.18, speed = 1.6) => all.forEach((joint, i) => {
    joint.rotation.z = Math.sin(t * speed - i * 0.7) * bend;
    joint.rotation.x = Math.cos(t * speed * 0.8 - i * 0.6) * bend * 0.5;
  });
}
function teeth(parent, n, radius, y, down, size = 0.1, color = 0xf3ecd2) {
  for (let i = 0; i < n; i++) {
    const a = Math.PI * (0.62 + (0.76 * i) / (n - 1));
    put(parent, SPIKE, paint(color), [Math.cos(a) * radius, y, Math.sin(a) * radius], [size * 0.4, size * 2, size * 0.4], [down ? Math.PI : 0, 0, 0]);
  }
}
const model = (build, height) => ({ build, height });

function buildBoat(id) {
  const boat = new THREE.Group();
  const looks = {
    dogfish: { body: 0xb7402c, top: 0xe9dfc4, trim: 0xc79a45, long: 1.05, fat: 0.62 },
    cuttle: { body: 0x2f7f78, top: 0xe4e0cd, trim: 0xd98a3d, long: 0.62, fat: 0.82 },
    marigold: { body: 0xe39b22, top: 0x38434a, trim: 0xe9dfc4, long: 1.3, fat: 0.46 },
  }[id];
  const { long, fat } = looks;
  const body = paint(looks.body);
  const top = paint(looks.top);
  const trim = paint(looks.trim);
  const steel = paint(0x47535a);
  put(boat, new THREE.CapsuleGeometry(fat, long * 2, 10, 24), body, [0, 0, 0], [1], [0, 0, Math.PI / 2]);
  // A second shell, a hair larger, paints the upper half.
  const upper = new THREE.CapsuleGeometry(fat * 1.015, long * 2, 10, 24, 1);
  const lid = put(boat, upper, top, [0, fat * 0.2, 0], [0.86, 1.0, 0.94], [0, 0, Math.PI / 2]);
  lid.renderOrder = 1;
  put(boat, ROD, top, [0.1, fat + 0.18, 0], [0.32, 0.46, 0.26]);
  put(boat, ROD, trim, [0.1, fat + 0.42, 0], [0.36, 0.06, 0.3]);
  put(boat, ROD, steel, [0.2, fat + 0.72, 0], [0.035, 0.6, 0.035]);
  put(boat, BOX, steel, [0.27, fat + 1.0, 0], [0.2, 0.08, 0.08]);
  for (const x of [-long * 0.7, 0, long * 0.7]) {
    put(boat, RING, trim, [x, 0.08, fat * 0.99], [0.17, 0.17, 0.3]);
    put(boat, BALL, paint(0xffd98a, { glow: 0.9 }), [x, 0.08, fat * 0.95], [0.15, 0.15, 0.05]);
  }
  const back = -long - fat;
  for (const turn of [0, Math.PI / 2]) put(boat, BOX, body, [back + 0.12, 0, 0], [0.42, fat * 2.1, 0.06], [turn, 0, 0]);
  const screw = new THREE.Group();
  screw.position.x = back - 0.16;
  boat.add(screw);
  put(screw, BALL, trim, [0, 0, 0], [0.09]);
  for (let i = 0; i < 4; i++) put(screw, BOX, trim, [0, Math.sin((i * Math.PI) / 2) * 0.2, Math.cos((i * Math.PI) / 2) * 0.2], [0.04, i % 2 ? 0.34 : 0.13, i % 2 ? 0.13 : 0.34], [0, i % 2 ? 0.5 : 0, i % 2 ? 0 : 0.5]);
  put(boat, ROD, steel, [long + fat * 0.72, -fat * 0.62, 0], [0.13, 0.26, 0.13], [0, 0, Math.PI / 2]);
  put(boat, BALL, paint(0xfff0b8, { glow: 1 }), [long + fat * 0.72 + 0.14, -fat * 0.62, 0], [0.12]);
  if (id === 'cuttle') for (const z of [0.55, -0.55]) {
    put(boat, ROD, steel, [0.9, -0.5, z], [0.05, 0.9, 0.05], [0, 0, 1.1]);
    put(boat, SPIKE, trim, [1.42, -0.28, z], [0.12, 0.3, 0.12], [0, 0, -1.2]);
  }
  if (id === 'marigold') for (const z of [0.5, -0.5]) put(boat, new THREE.CapsuleGeometry(0.17, 1.5, 6, 12), paint(0xc8ced0), [-0.2, -0.36, z], [1], [0, 0, Math.PI / 2]);
  boat.userData.lamp = [long + fat * 0.8, -fat * 0.62, 0];
  boat.userData.move = t => { screw.rotation.x = t * 9; };
  return boat;
}

const MONSTERS = {
  gaper: model(g => {
    const skin = paint(0x7d9a5b), belly = paint(0xd9d3a0);
    put(g, BALL, skin, [0.2, 0.05, 0], [0.95, 0.72, 0.55]);
    const jaw = new THREE.Group();
    jaw.position.set(-0.2, -0.12, 0);
    g.add(jaw);
    put(jaw, BALL, belly, [-0.2, -0.2, 0], [0.66, 0.26, 0.48]);
    teeth(jaw, 7, 0.5, -0.02, false, 0.09);
    put(g, BALL, paint(0x541f23), [-0.32, -0.08, 0], [0.46, 0.22, 0.42]);
    const tail = put(g, SPIKE, skin, [1.35, 0.05, 0], [0.5, 0.7, 0.08], [0, 0, Math.PI / 2]);
    put(g, SPIKE, paint(0x5d7a44), [0.3, 0.8, 0], [0.5, 0.5, 0.06]);
    for (const z of [0.4, -0.4]) eye(g, [-0.42, 0.36, z], 0.15);
    return t => { jaw.rotation.z = 0.12 + Math.sin(t * 1.6) * 0.14; tail.rotation.y = Math.sin(t * 5) * 0.4; };
  }, 0.95),
  needle: model(g => {
    const skin = paint(0x9fc4d3);
    put(g, BALL, skin, [0.1, 0, 0], [0.8, 0.2, 0.15]);
    put(g, SPIKE, paint(0xe8e3c9), [-0.98, 0, 0], [0.07, 0.75, 0.07], [0, 0, Math.PI / 2]);
    const tail = put(g, SPIKE, paint(0x5f93ab), [1.0, 0, 0], [0.24, 0.4, 0.04], [0, 0, Math.PI / 2]);
    put(g, SPIKE, paint(0x5f93ab), [0.3, 0.24, 0], [0.2, 0.28, 0.03], [0, 0, -0.5]);
    for (const z of [0.12, -0.12]) eye(g, [-0.44, 0.06, z], 0.075);
    return t => { tail.rotation.y = Math.sin(t * 11) * 0.5; g.rotation.y = Math.sin(t * 5.5) * 0.06; };
  }, 0.55),
  weed: model(g => {
    const bends = [];
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      bends.push(chain(g, [Math.cos(a) * 0.3, 0.75, Math.sin(a) * 0.25], { joints: 6, radius: 0.15, length: 0.32, color: i % 2 ? 0x4b7a3a : 0x6d8f35, turn: [0, 0, Math.cos(a) * 0.22] }));
    }
    put(g, LUMP, paint(0x3f6431, { flat: true }), [0, 0.75, 0], [0.55, 0.48, 0.45]);
    put(g, BOX, paint(0x8a6a42), [-0.38, 0.72, 0.1], [0.22, 0.36, 0.42], [0, 0, 0.1]);
    for (const z of [0.2, -0.04]) eye(g, [-0.5, 0.78, z], 0.08, 0xffe48a, 0.8);
    return t => bends.forEach((bend, i) => bend(t + i, 0.16));
  }, 1.2),
  parson: model(g => {
    const shell = paint(0x2f3540, { flat: true }), leg = paint(0x59616d);
    put(g, DOME, shell, [0, -0.1, 0], [0.85, 0.75, 0.62]);
    put(g, BALL, paint(0x8c93a0), [0, -0.12, 0], [0.8, 0.18, 0.58]);
    put(g, BOX, paint(0xeeeadb), [-0.62, -0.02, 0], [0.12, 0.14, 0.3]);
    const legs = [];
    for (let i = 0; i < 6; i++) legs.push(put(g, SPIKE, leg, [-0.45 + (i % 3) * 0.45, -0.5, i < 3 ? 0.5 : -0.5], [0.08, 0.75, 0.08], [i < 3 ? Math.PI - 0.5 : Math.PI + 0.5, 0, 0]));
    const claws = [0.42, -0.42].map(z => {
      const claw = new THREE.Group();
      claw.position.set(-0.75, -0.2, z);
      g.add(claw);
      put(claw, BALL, leg, [-0.2, 0, 0], [0.3, 0.2, 0.14]);
      put(claw, SPIKE, shell, [-0.52, 0.09, 0], [0.09, 0.4, 0.09], [0, 0, 1.4]);
      put(claw, SPIKE, shell, [-0.5, -0.08, 0], [0.08, 0.34, 0.08], [0, 0, 1.75]);
      return claw;
    });
    for (const z of [0.18, -0.18]) { put(g, ROD, leg, [-0.6, 0.24, z], [0.03, 0.34, 0.03]); eye(g, [-0.62, 0.42, z], 0.09); }
    return t => { legs.forEach((l, i) => { l.rotation.z = Math.sin(t * 3 + i * 1.7) * 0.15; }); claws.forEach((c, i) => { c.rotation.z = Math.sin(t * 1.7 + i * 2) * 0.25; }); };
  }, 0.95),
  boilerback: model(g => {
    const rust = paint(0x8f4a26), iron = paint(0x54504c), flesh = paint(0xd07a58);
    put(g, ROD, rust, [0.55, 0.45, 0], [0.98, 2.1, 0.98], [0, 0, Math.PI / 2 - 0.16]);
    for (const x of [-0.35, 0.5, 1.35]) put(g, RING, iron, [x, 0.45 + (0.5 - x) * -0.16, 0], [1.0, 1.0, 1.4], [0, Math.PI / 2, 0]);
    put(g, ROD, iron, [0.9, 1.7, 0], [0.24, 0.9, 0.24], [0, 0, -0.14]);
    const fire = put(g, BALL, paint(0xff8a3c, { glow: 1 }), [0.4, 0.5, 0.95], [0.32, 0.32, 0.08]);
    put(g, RING, iron, [0.4, 0.5, 0.97], [0.36]);
    put(g, BALL, flesh, [-0.75, -0.05, 0], [0.62, 0.5, 0.6]);
    const legs = [];
    for (let i = 0; i < 6; i++) legs.push(put(g, SPIKE, flesh, [-0.8 + (i % 3) * 0.55, -0.85, i < 3 ? 0.6 : -0.6], [0.14, 1.2, 0.14], [i < 3 ? Math.PI - 0.45 : Math.PI + 0.45, 0, 0]));
    const claws = [[0.62, 1.25], [-0.62, 0.85]].map(([z, size]) => {
      const claw = new THREE.Group();
      claw.position.set(-1.15, -0.2, z);
      claw.scale.setScalar(size);
      g.add(claw);
      put(claw, BALL, flesh, [-0.35, 0, 0], [0.5, 0.36, 0.26]);
      put(claw, SPIKE, paint(0xf0d3ae), [-0.95, 0.16, 0], [0.16, 0.75, 0.16], [0, 0, 1.35]);
      put(claw, SPIKE, paint(0xf0d3ae), [-0.9, -0.15, 0], [0.14, 0.6, 0.14], [0, 0, 1.8]);
      return claw;
    });
    for (const z of [0.26, -0.26]) { put(g, ROD, flesh, [-1.1, 0.5, z], [0.05, 0.5, 0.05]); eye(g, [-1.13, 0.78, z], 0.14); }
    return t => {
      fire.scale.setScalar(0.3 + Math.sin(t * 7) * 0.02);
      fire.scale.z = 0.08;
      legs.forEach((l, i) => { l.rotation.z = Math.sin(t * 2 + i * 1.7) * 0.12; });
      claws.forEach((c, i) => { c.rotation.z = Math.sin(t * 1.4 + i * 2) * 0.22; });
    };
  }, 1.8),
  lantern: model(g => {
    const skin = paint(0x4a3b52), fin = paint(0x7b5a78);
    put(g, BALL, skin, [0.25, 0, 0], [1.0, 0.92, 0.75]);
    put(g, BALL, paint(0x260f1c), [-0.4, -0.18, 0], [0.45, 0.42, 0.55]);
    const jaw = new THREE.Group();
    jaw.position.set(-0.1, -0.45, 0);
    g.add(jaw);
    put(jaw, BALL, skin, [-0.3, -0.18, 0], [0.75, 0.24, 0.62]);
    teeth(jaw, 9, 0.68, 0.06, false, 0.17);
    teeth(g, 7, 0.62, 0.16, true, 0.13);
    const tail = put(g, SPIKE, fin, [1.4, 0.05, 0], [0.55, 0.7, 0.06], [0, 0, Math.PI / 2]);
    const rod = new THREE.Group();
    rod.position.set(-0.1, 0.85, 0);
    g.add(rod);
    put(rod, ROD, fin, [-0.3, 0.28, 0], [0.03, 0.85, 0.03], [0, 0, 0.85]);
    const bulb = put(rod, BALL, paint(0x9dffe0, { glow: 1.2 }), [-0.66, 0.5, 0], [0.17]);
    put(rod, BALL, paint(0x9dffe0, { glow: 0.7, clear: 0.2 }), [-0.66, 0.5, 0], [0.4]);
    for (const z of [0.5, -0.5]) eye(g, [-0.42, 0.42, z], 0.12, 0xe8ffd8, 0.6);
    return t => { jaw.rotation.z = 0.1 + Math.sin(t * 1.2) * 0.12; tail.rotation.y = Math.sin(t * 3) * 0.4; rod.rotation.z = Math.sin(t * 1.4) * 0.12; bulb.scale.setScalar(0.17 + Math.sin(t * 5) * 0.015); };
  }, 1.25),
  vesper: model(g => {
    const skin = paint(0xa8466a), pale = paint(0xe5a3a6);
    put(g, SPIKE, skin, [0.75, 0.25, 0], [0.45, 1.5, 0.4], [0, 0, -Math.PI / 2 + 0.25]);
    put(g, BALL, skin, [0.05, 0.05, 0], [0.5, 0.42, 0.42]);
    const fins = [1, -1].map(z => put(g, SPIKE, pale, [1.05, 0.33, z * 0.28], [0.35, 0.5, 0.04], [z * 1.2, 0, -1.2]));
    const bends = [];
    for (let i = 0; i < 8; i++) bends.push(chain(g, [-0.25, -0.05 + Math.sin(i * 0.8) * 0.18, Math.cos(i * 0.8) * 0.25], { joints: 6, radius: 0.09, length: 0.22 + (i % 4 === 0 ? 0.08 : 0), color: i % 2 ? 0xa8466a : 0xe5a3a6, turn: [0, 0, -1.25 - Math.sin(i * 0.8) * 0.4] }));
    for (const z of [0.36, -0.36]) eye(g, [-0.08, 0.12, z], 0.17, 0xffe9a8, 0.7);
    return t => { bends.forEach((bend, i) => bend(t + i * 0.5, 0.2)); fins.forEach((f, i) => { f.rotation.x = (i ? -1 : 1) * (1.2 + Math.sin(t * 4) * 0.3); }); };
  }, 1.0),
  jelly: model(g => {
    const bell = new THREE.Group();
    bell.position.y = 0.35;
    g.add(bell);
    put(bell, DOME, paint(0x8fd0ff, { glow: 0.35, clear: 0.55 }), [0, 0, 0], [0.68, 0.72, 0.68]);
    put(bell, DOME, paint(0xffb3e6, { glow: 0.6 }), [0, 0.02, 0], [0.32, 0.4, 0.32]);
    put(bell, RING, paint(0xd4f1ff, { glow: 0.6 }), [0, 0, 0], [0.66, 0.66, 0.5], [Math.PI / 2, 0, 0]);
    const bends = [];
    for (let i = 0; i < 8; i++) bends.push(chain(g, [Math.cos(i * 0.785) * 0.45, 0.32, Math.sin(i * 0.785) * 0.45], { joints: 6, radius: 0.045, length: 0.24, color: i % 2 ? 0xffb3e6 : 0x9fdcff, glow: 0.5 }));
    return t => { const beat = Math.sin(t * 2.4); bell.scale.set(1 + beat * 0.07, 1 - beat * 0.09, 1 + beat * 0.07); bends.forEach((bend, i) => bend(t + i * 0.4, 0.22, 2.4)); };
  }, 1.15),
  gulper: model(g => {
    const skin = paint(0x2c4a4f);
    const bend = chain(g, [0.45, 0.1, 0], { joints: 9, radius: 0.24, length: 0.24, color: 0x2c4a4f, turn: [0, 0, 1.45], tip: 0.12 });
    put(g, BALL, paint(0xff6a88, { glow: 0.7 }), [1.9, 0.35, 0], [0.07]);
    const upper = new THREE.Group(), lower = new THREE.Group();
    for (const [part, y] of [[upper, 1], [lower, -1]]) {
      part.position.set(0.5, 0.05, 0);
      g.add(part);
      put(part, BALL, skin, [-0.65, y * 0.12, 0], [0.8, 0.13, 0.5]);
      put(part, BALL, paint(0x7c2740), [-0.62, y * 0.03, 0], [0.7, 0.08, 0.43]);
    }
    put(g, BALL, paint(0x3b6066, { clear: 0.85 }), [0.35, -0.3, 0], [0.55, 0.5, 0.42]);
    for (const z of [0.24, -0.24]) eye(upper, [-1.1, 0.28, z], 0.1, 0xfff2a8, 0.8);
    return t => { bend(t, 0.13, 2); const open = 0.38 + Math.sin(t * 1.3) * 0.16; upper.rotation.z = -open * 0.7; lower.rotation.z = open; };
  }, 1.1),
  widow: model(g => {
    const skin = paint(0x5b2f6d);
    put(g, BALL, skin, [0.35, 0.75, 0], [0.95, 1.15, 0.9]);
    put(g, BALL, paint(0x7a4390), [-0.2, 0.1, 0], [0.75, 0.55, 0.75]);
    const bends = [];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.2;
      bends.push(chain(g, [Math.cos(a) * 0.55 - 0.1, -0.15, Math.sin(a) * 0.55], { joints: 8, radius: 0.24, length: 0.36, color: i % 2 ? 0x5b2f6d : 0x7a4390, turn: [Math.sin(a) * -0.7, 0, Math.cos(a) * 0.95 - 0.15], tip: 0.2 }));
    }
    // Snapped telegraph cable, wound round the head like a veil.
    for (let i = 0; i < 6; i++) put(g, RING, paint(i % 2 ? 0x1b1f22 : 0xb5793a), [0.33, 0.35 + i * 0.25, 0], [1.02 - Math.abs(i - 1.5) * 0.09, 1.0 - Math.abs(i - 1.5) * 0.09, 0.5], [Math.PI / 2 + Math.sin(i * 2) * 0.22, Math.cos(i * 3) * 0.2, 0]);
    const wires = [0, 1, 2].map(i => chain(g, [0.5 + i * 0.25, 1.5, 0.5 - i * 0.5], { joints: 8, radius: 0.035, length: 0.3, color: 0xb5793a, turn: [0, 0, 1.1 + i * 0.3], tip: 0.9 }));
    for (const z of [0.5, -0.5]) eye(g, [-0.62, 0.42, z], 0.2, 0xffd34d, 0.9);
    return t => { bends.forEach((bend, i) => bend(t + i * 0.8, 0.2, 1.1)); wires.forEach((w, i) => w(t + i, 0.12, 0.9)); };
  }, 2.0),
  glass: model(g => {
    const clear = paint(0xa9e4ee, { glow: 0.22, clear: 0.42 }), bone = paint(0xf2f7ee, { glow: 0.35 });
    put(g, BALL, clear, [0, 0, 0], [1.5, 0.5, 0.42]);
    put(g, SPIKE, clear, [0.1, 0.62, 0], [0.42, 0.7, 0.06], [0, 0, -0.45]);
    const tail = put(g, SPIKE, clear, [1.65, 0.12, 0], [0.75, 0.7, 0.05], [0, 0, Math.PI / 2]);
    for (const z of [1, -1]) put(g, SPIKE, clear, [-0.2, -0.32, z * 0.55], [0.3, 0.8, 0.05], [z * 1.9, 0, -0.4]);
    for (let i = 0; i < 11; i++) {
      const x = -0.75 + i * 0.2;
      put(g, BALL, bone, [x, 0.05, 0], [0.07]);
      if (i < 9) put(g, RING, bone, [x, -0.03, 0], [0.34 - Math.abs(i - 3) * 0.03, 0.3 - Math.abs(i - 3) * 0.03, 0.25], [0, Math.PI / 2, 0]);
    }
    put(g, BALL, bone, [-1.05, 0.06, 0], [0.32, 0.2, 0.22]);
    teeth(g, 9, 0.3, -0.08, true, 0.09);
    put(g, BALL, paint(0xff4d4d, { glow: 0.9 }), [0.1, -0.1, 0], [0.12]);
    for (const z of [0.2, -0.2]) eye(g, [-1.15, 0.14, z], 0.09, 0xff6b5a, 1);
    return t => { tail.rotation.y = Math.sin(t * 4) * 0.4; g.rotation.y = Math.sin(t * 2) * 0.08; };
  }, 0.95),
  choir: model(g => {
    put(g, LUMP, paint(0x3d3a3f, { flat: true }), [0, -0.95, 0], [0.6, 0.35, 0.5]);
    const heads = [];
    for (const [x, z, h, color] of [[-0.25, 0.15, 1.2, 0xe0493d], [0.22, 0.2, 0.85, 0xf0705c], [0.1, -0.22, 1.5, 0xc9352f]]) {
      const worm = new THREE.Group();
      worm.position.set(x, -0.9, z);
      g.add(worm);
      put(worm, ROD, paint(0xe9e2cf), [0, h * 0.42, 0], [0.13, h * 0.85, 0.13]);
      put(worm, BALL, paint(color, { glow: 0.3 }), [0, h * 0.95, 0], [0.18, 0.32, 0.18]);
      const mouth = put(worm, BALL, paint(0x2a0708), [-0.15, h * 0.97, 0], [0.06, 0.1, 0.08]);
      heads.push([worm, mouth]);
    }
    return t => heads.forEach(([worm, mouth], i) => { worm.rotation.z = Math.sin(t * 1.5 + i) * 0.12; mouth.scale.y = 0.07 + Math.max(0, Math.sin(t * 3 + i * 1.3)) * 0.1; });
  }, 1.15),
  suit: model(g => {
    const cloth = paint(0x8a7a58), brass = paint(0xc08b3a), boot = paint(0x3a3630);
    put(g, new THREE.CapsuleGeometry(0.42, 0.55, 6, 14), cloth, [0, -0.05, 0], [1, 1, 0.8]);
    put(g, ROD, brass, [0, 0.48, 0], [0.42, 0.14, 0.36]);
    const head = new THREE.Group();
    head.position.y = 0.85;
    g.add(head);
    put(head, BALL, brass, [0, 0, 0], [0.4]);
    put(head, RING, brass, [-0.36, 0.02, 0], [0.22, 0.22, 0.5], [0, Math.PI / 2, 0]);
    const light = put(head, BALL, paint(0x7dffc4, { glow: 1 }), [-0.3, 0.02, 0], [0.12, 0.2, 0.2]);
    for (const z of [0.38, -0.38]) put(head, RING, brass, [0, 0.02, z], [0.16, 0.16, 0.4]);
    const arms = [0.45, -0.45].map(z => {
      const arm = new THREE.Group();
      arm.position.set(0, 0.32, z);
      g.add(arm);
      put(arm, new THREE.CapsuleGeometry(0.15, 0.7, 5, 10), cloth, [-0.4, 0, 0], [1], [0, 0, Math.PI / 2]);
      put(arm, BALL, boot, [-0.92, 0, 0], [0.17]);
      return arm;
    });
    const legs = [0.2, -0.2].map(z => {
      const leg = new THREE.Group();
      leg.position.set(0, -0.5, z);
      g.add(leg);
      put(leg, new THREE.CapsuleGeometry(0.17, 0.45, 5, 10), cloth, [0, -0.32, 0]);
      put(leg, BOX, boot, [-0.08, -0.72, 0], [0.42, 0.18, 0.24]);
      return leg;
    });
    const hose = chain(g, [0.3, 1.0, 0], { joints: 9, radius: 0.05, length: 0.22, color: 0x2c2a28, turn: [0, 0, 2.3], tip: 0.9 });
    return t => { hose(t, 0.14, 1); arms.forEach((a, i) => { a.rotation.z = Math.sin(t * 1.2 + i * 1.5) * 0.3 - 0.1; }); legs.forEach((l, i) => { l.rotation.z = Math.sin(t * 1.2 + i * 3) * 0.2; }); head.rotation.x = Math.sin(t * 0.7) * 0.2; light.scale.y = 0.2 + Math.sin(t * 6) * 0.015; };
  }, 1.35),
  isopod: model(g => {
    const plates = [];
    for (let i = 0; i < 7; i++) plates.push(put(g, DOME, paint(i % 2 ? 0xb9b3a8 : 0x9a948c, { flat: true }), [-0.6 + i * 0.2, -0.2, 0], [0.24, 0.62 - Math.abs(i - 3) * 0.07, 0.62 - Math.abs(i - 3) * 0.06]));
    put(g, BALL, paint(0x807a72), [0, -0.22, 0], [0.85, 0.1, 0.55]);
    const legs = [];
    for (let i = 0; i < 10; i++) legs.push(put(g, SPIKE, paint(0xd8cfbd), [-0.55 + (i % 5) * 0.27, -0.45, i < 5 ? 0.42 : -0.42], [0.05, 0.5, 0.05], [i < 5 ? Math.PI - 0.6 : Math.PI + 0.6, 0, 0]));
    for (const z of [0.25, -0.25]) { eye(g, [-0.76, 0.0, z], 0.1, 0xb8ffea, 0.8); put(g, ROD, paint(0xd8cfbd), [-1.0, 0.05, z], [0.02, 0.6, 0.02], [0, z, 1.2]); }
    return t => { legs.forEach((l, i) => { l.rotation.z = Math.sin(t * 5 + i * 1.2) * 0.25; }); plates.forEach((p, i) => { p.position.y = -0.2 + Math.sin(t * 2 - i * 0.6) * 0.03; }); };
  }, 0.75),
  toller: model(g => {
    // A thing that has worn a drowned church bell for so long that it is mostly bell.
    const bronze = paint(0x6f7a4c), dark = paint(0x3c4630);
    const bell = new THREE.Group();
    bell.position.y = 1.7;
    g.add(bell);
    const outline = [[0.02, 0], [0.5, -0.02], [0.72, -0.25], [0.82, -0.8], [0.95, -1.5], [1.25, -2.05], [1.5, -2.3], [1.42, -2.4], [1.1, -2.1]].map(([x, y]) => new THREE.Vector2(x, y));
    const cast = paint(0x6f7a4c).clone();
    cast.side = THREE.DoubleSide;
    put(bell, new THREE.LatheGeometry(outline, 32), cast);
    for (const [y, r] of [[-0.35, 0.78], [-1.55, 1.0], [-2.1, 1.32]]) put(bell, RING, dark, [0, y, 0], [r, r, 0.6], [Math.PI / 2, 0, 0]);
    put(bell, RING, bronze, [0, 0.2, 0], [0.26, 0.26, 1.2]);
    const face = new THREE.Group();
    face.position.y = -2.42;
    bell.add(face);
    put(face, BALL, paint(0x2a1c2e), [0, 0, 0], [1.12, 0.62, 1.12]);
    for (const [z, y, r] of [[0.36, 0.0, 0.22], [-0.3, 0.0, 0.22], [0.78, -0.08, 0.14], [-0.7, -0.08, 0.14], [0.05, -0.28, 0.15]]) eye(face, [-Math.sqrt(Math.max(0, 1.2 - z * z)) + 0.02, y, z], r, 0xffb347, 1);
    const bends = [];
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      bends.push(chain(g, [Math.cos(a) * 0.75 + 0.25, -0.75, Math.sin(a) * 0.7], { joints: 7, radius: 0.2, length: 0.3, color: i % 2 ? 0x3b2742 : 0x553560, turn: [Math.sin(a) * -0.45, 0, Math.cos(a) * 0.45], tip: 0.15 }));
    }
    for (let i = 0; i < 9; i++) put(bell, LUMP, paint(0xc9c2ad, { flat: true }), [Math.cos(i * 2.1) * (0.9 + i * 0.05), -1.1 - (i % 4) * 0.3, Math.sin(i * 2.1) * (0.9 + i * 0.05)], [0.09 + (i % 3) * 0.03]);
    return t => { bell.rotation.z = Math.sin(t * 1.1) * 0.13; bends.forEach((bend, i) => bend(t + i * 0.6, 0.2, 1.2)); };
  }, 2.3),
};
function buildMonster(id) {
  const group = new THREE.Group();
  const inner = new THREE.Group();
  group.add(inner);
  const { build, height } = MONSTERS[id];
  group.userData = { move: build(inner), inner, height };
  return group;
}
