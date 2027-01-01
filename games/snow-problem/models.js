// Everything one sees, apart from the snow. Models stand on y = 0. What drives looks towards -z. Buildings face +z.

const group = (parent, x = 0, y = 0, z = 0, turn = 0) => {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = turn;
  parent?.add(g);
  return g;
};
const NUT = new THREE.CylinderGeometry(1, 1, 1, 6), FAT = new THREE.CapsuleGeometry(1, 1, 5, 12), RING = new THREE.TorusGeometry(1, 0.14, 8, 24);

// Like put() in shared/scene.js, but boxes and rods keep their pictures' size in metres, and share their shapes.
const shapes = new Map();
function fix(parent, shape, material, at, size = [1], turn) {
  if (shape !== BOX && shape !== ROD) return put(parent, shape, material, at, size, turn);
  const [w, h = w, d = w] = size.map(v => Math.round(v * 1000) / 1000), key = [shape === BOX, w, h, d].join();
  if (!shapes.has(key)) {
    const small = Math.min(w, h, d);
    // Soft edges only where somebody could come close enough to see them.
    const g = shape === ROD ? new THREE.CylinderGeometry(w, w, h, w < 0.05 ? 8 : 18).scale(1, 1, d / w) : small > 0.03 && Math.max(w, h, d) < 9 ? new RoundedBoxGeometry(w, h, d, 1, Math.min(small * 0.2, 0.05)) : new THREE.BoxGeometry(w, h, d);
    const { position: p, normal: n, uv } = g.attributes;
    for (let i = 0; i < uv.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), nx = Math.abs(n.getX(i)), ny = Math.abs(n.getY(i)), nz = Math.abs(n.getZ(i));
      const [a, b] = shape === ROD ? (ny > 0.9 ? [x, z] : [uv.getX(i) * w * 6.283, y]) : nx > ny && nx > nz ? [z, y] : ny > nz ? [x, z] : [x, y];
      uv.setXY(i, a, b);
    }
    shapes.set(key, g);
  }
  return put(parent, shapes.get(key), material, at, [1], turn);
}
const along = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
// A rod from one point to another.
function strut(parent, material, a, b, r, shape = ROD) {
  along.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const long = along.length(), mid = a.map((v, i) => (v + b[i]) / 2);
  const m = shape === ROD ? fix(parent, ROD, material, mid, [r, long, r]) : put(parent, new THREE.CapsuleGeometry(r, long, 5, 12), material, mid);
  m.quaternion.setFromUnitVectors(UP, along.normalize());
  return m;
}
// A round thing from its outline: [radius, height] from the bottom up.
const turned = (outline, sides = 20) => new THREE.LatheGeometry(outline.map(([r, y]) => new THREE.Vector2(r, y)), sides);
// A flat outline made `deep` thick along z.
const slab = (points, deep) => new THREE.ExtrudeGeometry(new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y))), { depth: deep, bevelEnabled: false }).translate(0, 0, -deep / 2);

// Joins everything in a group that shares a material, whatever groups it is in, so that detail costs little to draw.
function bake(root) {
  root.updateMatrixWorld(true);
  const back = root.matrixWorld.clone().invert(), kinds = new Map();
  root.traverse(m => { if (m.isMesh) { const key = `${m.material.uuid}${m.castShadow}`; kinds.set(key, [...(kinds.get(key) ?? []), m]); } });
  const out = [...kinds.values()].map(list => {
    const all = mergeGeometries(list.map(m => {
      const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
      for (const name of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(name)) g.deleteAttribute(name);
      return g.applyMatrix4(along4.multiplyMatrices(back, m.matrixWorld));
    }));
    const mesh = new THREE.Mesh(all, list[0].material);
    mesh.castShadow = list[0].castShadow;
    mesh.receiveShadow = !list[0].material.transparent;
    return mesh;
  });
  root.clear();
  if (out.length) root.add(...out);
  return root;
}
const along4 = new THREE.Matrix4();

// A board with words, `w` wide, facing +z.
function sign(parent, lines, w, h, back, ink, at, turn) {
  const map = canvasTexture(512, Math.round(512 * h / w), (c, cw, ch) => {
    c.fillStyle = back;
    c.fillRect(0, 0, cw, ch);
    c.strokeStyle = c.fillStyle = ink;
    c.lineWidth = 6;
    c.strokeRect(10, 10, cw - 20, ch - 20);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    let size = ch * 0.7 / lines.length;
    const font = () => { c.font = `700 ${size}px "Helvetica Neue", Arial, sans-serif`; };
    font();
    size *= Math.min(1, (cw - 70) / Math.max(...lines.map(l => c.measureText(l).width)));
    font();
    lines.forEach((l, i) => c.fillText(l, cw / 2, ch * (0.53 + (i - (lines.length - 1) / 2) * 0.4)));
  });
  return put(parent, new THREE.PlaneGeometry(w, h), standard({ map, roughness: 0.55 }), at, [1], turn);
}

// ---- people. Hoods, scarves and goggles: no faces to be seen ----
const COATS = [0xb5342c, 0x2c5f94, 0x3f7a4c, 0xc08a25, 0x6b4a86, 0x2b8088];
// `hands` is where they hold something: [x, y, z] for the left and the right. `sit` bends the knees.
function kidModel(color, hands, sit = false) {
  const g = group(), coat = cloth(color), dark = cloth(0x252c38), boot = rubber(0x3a2f28), fur = cloth(0xd9cfbd);
  const legs = [-1, 1].map(s => {
    const leg = group(g, s * 0.1, 0.5, 0);
    strut(leg, dark, [0, 0, 0], [0, -0.28, 0], 0.085, FAT);
    put(leg, BALL, boot, [0, -0.42, -0.05], [0.085, 0.08, 0.14]);
    put(leg, ROD, boot, [0, -0.34, 0.005], [0.088, 0.14, 0.088]);
    if (sit) leg.rotation.x = 1.25;
    bake(leg);
    return leg;
  });
  const body = group(g);
  put(body, turned([[0, 0.42], [0.19, 0.43], [0.205, 0.5], [0.19, 0.7], [0.175, 0.86], [0.12, 0.96], [0, 0.98]]), coat);
  put(body, RING, cloth(0x2a2f38), [0, 0.455, 0], [0.195, 0.195, 0.22], [Math.PI / 2, 0, 0]);
  put(body, RING, cloth(0xd8b23c), [0, 0.965, -0.02], [0.105, 0.105, 0.36], [Math.PI / 2, 0, 0]);
  put(body, BALL, coat, [0, 1.12, 0.02], [0.155, 0.17, 0.16]);
  put(body, RING, fur, [0, 1.11, -0.085], [0.108, 0.125, 0.2]);
  put(body, BALL, dark, [0, 1.11, -0.06], [0.1, 0.115, 0.07]);
  put(body, BALL, glass(), [0, 1.135, -0.1], [0.085, 0.04, 0.05]);
  const arms = group(g), mitt = cloth(0x7a2b27);
  hands.forEach((h, i) => {
    const s = i ? 1 : -1, shoulder = [s * 0.19, 0.86, 0], elbow = [mix(shoulder[0], h[0], 0.5) + s * 0.08, mix(shoulder[1], h[1], 0.5) - 0.07, mix(0, h[2], 0.5) + 0.06];
    strut(arms, coat, shoulder, elbow, 0.062, FAT);
    strut(arms, coat, elbow, mix3(elbow, h, 0.82), 0.055, FAT);
    put(arms, BALL, mitt, h, [0.052, 0.05, 0.06]);
  });
  bake(body);
  bake(arms);
  return { group: g, legs, arms, body };
}
const mix3 = (a, b, k) => a.map((v, i) => mix(v, b[i], k));

// ---- what clears the snow ----
const TYRE = turned([[0.62, -0.5], [0.95, -0.5], [1, -0.4], [1, 0.4], [0.95, 0.5], [0.62, 0.5]], 26).rotateZ(Math.PI / 2);
const HUB = turned([[0, -0.3], [0.25, -0.34], [0.3, -0.2], [0.64, -0.44], [0.64, 0.44], [0.3, 0.2], [0.25, 0.34], [0, 0.3]], 18).rotateZ(Math.PI / 2);
// A wheel with its tread. It rolls about x.
function wheel(parent, x, z, r, wide, rim = steel(0xb9bec3)) {
  const g = group(parent, x, r, z);
  put(g, TYRE, rubber(), [0, 0, 0], [wide, r, r]);
  put(g, HUB, rim, [0, 0, 0], [wide, r, r]);
  for (let i = 0; i < 16; i++) {
    const a = i / 16 * Math.PI * 2;
    fix(g, BOX, rubber(0x232427), [(i % 2 - 0.5) * wide * 0.45, Math.cos(a) * r * 0.985, Math.sin(a) * r * 0.985], [wide * 0.5, r * 0.06, r * 0.13], [a, 0, 0]);
  }
  bake(g);
  g.r = r;
  return g;
}
// A bent plate, `w` wide and `h` high, hollow towards -z.
function plate(w, h, bend = 0.3) {
  const back = [], front = [], n = 9;
  for (let i = 0; i <= n; i++) {
    const t = i / n, z = Math.cos((t - 0.38) * 2.3) * bend * h;
    back.push([z, t * h]);
    front.unshift([z - 0.03 * h - 0.008, t * h]);
  }
  // The outline is drawn along x, so turn it round to run across.
  return slab([...back, ...front], w).rotateY(-Math.PI / 2).translate(0, 0, -bend * h * 0.9);
}
// The heap in front of the blade, 1 wide, 1 high and 1 deep when full.
const HEAP = (() => {
  const g = new THREE.SphereGeometry(0.5, 30, 14), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + (Math.sin(x * 21 + y * 9) + Math.sin(z * 17 - x * 11) + Math.sin(y * 23 + z * 7)) * 0.045;
    // Blunt at the ends, as wide as the blade.
    p.setXYZ(i, Math.sign(x) * (Math.abs(x) * 2) ** 0.6 / 2 * k, Math.max(0, y * 2 * k), z * k * 1.3);
  }
  g.computeVertexNormals();
  return g;
})();

// How one sees from each machine: how high the eyes are, how far back, and how far down they look.
const VIEWS = [
  [1.5, 0.5, -0.46], [1.52, 0.5, -0.44], [1.58, 0.55, -0.42], [1.95, 0.6, -0.38], [2.15, 0.35, -0.27],
  [3.1, 0.3, -0.3], [4.3, 0.9, -0.36], [3.7, 0.2, -0.26], [5, 0.6, -0.27], [5.6, 0.6, -0.27],
];
// Makes the machine with this number: { group, blade, heap, hide (not drawn from within), wheels, spin, kid, high }.
// `blade` is in the middle of the snow it takes. `high` is the height of the blade.
function toolModel(n, coat = COATS[0]) {
  const { w, ahead } = MACHINES[n], g = group(), out = { group: g, wheels: [], spin: [], hide: group(g) }, body = group(g), blade = out.blade = group(g, 0, 0, -ahead), fixed = group(blade);
  const edge = (color, high, bend) => {
    out.high = high;
    put(fixed, plate(w, high, bend), worn(color, 0.42), [0, 0.01, high * 0.34]);
    fix(fixed, BOX, steel(0x6d7378), [0, high * 0.05, high * 0.14], [w, high * 0.1, 0.02 + high * 0.02]);
  };
  const handle = timber(0xb98d5a);
  if (n === 0) {
    edge(0xb5342c, 0.3, 0.3);
    strut(body, handle, [0, 0.1, -0.82], [0, 0.86, -0.3], 0.016);
    strut(body, worn(0xb5342c), [0, 0.12, -0.84], [0, 0.26, -0.72], 0.024);
    for (const s of [-1, 1]) strut(body, rubber(0x26282c), [0, 0.84, -0.315], [s * 0.06, 0.93, -0.25], 0.011);
    strut(body, rubber(0x26282c), [-0.06, 0.93, -0.25], [0.06, 0.93, -0.25], 0.015);
    out.kid = kidModel(coat, [[-0.02, 0.56, -0.5], [0.0, 0.93, -0.25]]);
  } else if (n === 1) {
    edge(0x2c5f94, 0.42, 0.42);
    for (const s of [-1, 1]) fix(fixed, BOX, worn(0x2c5f94), [s * w / 2, 0.15, -0.06], [0.02, 0.3, 0.4]);
    for (const s of [-1, 1]) strut(body, steel(), [s * 0.3, 0.16, -0.94], [s * 0.24, 0.88, -0.34], 0.015);
    strut(body, steel(), [-0.28, 0.45, -0.7], [0.28, 0.45, -0.7], 0.012);
    strut(body, rubber(0x26282c), [-0.25, 0.88, -0.34], [0.25, 0.88, -0.34], 0.02);
    out.kid = kidModel(coat, [[-0.19, 0.89, -0.34], [0.19, 0.89, -0.34]]);
  } else if (n === 2) {
    const red = worn(0xc4511f);
    out.high = 0.5;
    // The mouth, with an auger turning in it.
    put(fixed, plate(w, 0.56, 0.45), red, [0, 0.01, 0.3]);
    for (const s of [-1, 1]) fix(fixed, BOX, red, [s * w / 2, 0.27, -0.02], [0.025, 0.54, 0.5]);
    const auger = group(blade, 0, 0.2, 0.02);
    strut(auger, steel(), [-w / 2, 0, 0], [w / 2, 0, 0], 0.03);
    for (let i = 0; i < 18; i++) fix(auger, BOX, worn(0x2b2d31), [(i / 17 - 0.5) * w * 0.94, Math.cos(i * 0.75) * 0.1, Math.sin(i * 0.75) * 0.1], [0.045, 0.17, 0.05], [i * 0.75, 0, 0]);
    out.spin.push(bake(auger));
    fix(body, BOX, red, [0, 0.42, -0.78], [0.5, 0.34, 0.5]);
    fix(body, BOX, worn(0x24272b), [0, 0.66, -0.74], [0.4, 0.2, 0.36]);
    fix(body, ROD, steel(), [0.15, 0.8, -0.7], [0.045, 0.14, 0.045]);
    strut(body, red, [-0.06, 0.6, -1.06], [-0.1, 1.02, -1.1], 0.075);
    fix(body, BOX, red, [-0.14, 1.07, -1.13], [0.15, 0.1, 0.22], [0.5, 0.4, 0]);
    for (const s of [-1, 1]) {
      strut(body, steel(0x3a3d42), [s * 0.22, 0.5, -0.6], [s * 0.25, 0.9, -0.34], 0.016);
      strut(body, rubber(0x26282c), [s * 0.25, 0.9, -0.4], [s * 0.25, 0.9, -0.24], 0.022);
      out.wheels.push(wheel(g, s * 0.3, -0.62, 0.21, 0.13));
    }
    strut(body, steel(0x3a3d42), [-0.25, 0.84, -0.4], [0.25, 0.84, -0.4], 0.013);
    fix(body, BOX, worn(0x24272b), [0, 0.86, -0.42], [0.34, 0.03, 0.1], [0.5, 0, 0]);
    out.kid = kidModel(coat, [[-0.25, 0.92, -0.32], [0.25, 0.92, -0.32]]);
  } else if (n === 3) {
    const green = worn(0x3f6b34);
    edge(0xd0a021, 0.55, 0.34);
    fix(body, BOX, green, [0, 0.72, -0.72], [0.62, 0.42, 1]);
    fix(body, BOX, worn(0x24272b), [0, 0.68, -1.235], [0.5, 0.28, 0.04]);
    for (const s of [-1, 1]) {
      put(body, BALL, lamp(0xfff0cf), [s * 0.2, 0.82, -1.24], [0.055, 0.055, 0.03]);
      fix(body, BOX, green, [s * 0.5, 0.86, 0.34], [0.28, 0.06, 0.95]);
      strut(body, steel(0x4b4f55), [s * 0.3, 0.3, -1.9 + 0.2], [s * 0.3, 0.42, -0.7], 0.035);
      out.wheels.push(wheel(g, s * 0.5, 0.35, 0.44, 0.27, worn(0xd0a021)), wheel(g, s * 0.42, -0.85, 0.27, 0.18, worn(0xd0a021)));
    }
    fix(body, BOX, green, [0, 0.52, 0.2], [0.62, 0.2, 1]);
    fix(body, BOX, rubber(0xb58a1d), [0, 0.72, 0.36], [0.46, 0.1, 0.42]);
    fix(body, BOX, rubber(0xb58a1d), [0, 0.95, 0.6], [0.46, 0.4, 0.09], [0.15, 0, 0]);
    strut(body, steel(0x3a3d42), [0, 0.85, -0.2], [0, 1.05, -0.08], 0.018);
    put(body, RING, rubber(), [0, 1.06, -0.07], [0.17, 0.17, 0.17], [1.1, 0, 0]);
    const kid = out.kid = kidModel(coat, [[-0.15, 0.76, -0.38], [0.15, 0.76, -0.38]], true);
    kid.group.position.set(0, 0.28, 0.32);
  } else {
    truck(n, out, body, fixed, edge);
  }
  bake(body);
  bake(fixed);
  bake(out.hide);
  if (out.kid) g.add(out.kid.group);
  out.heap = put(blade, HEAP, drift(), [0, 0, -out.high * 0.1]);
  return out;
}
// The big ones: bonnet, cab, back, wheels and the arms of the blade.
function truck(n, out, body, fixed, edge) {
  const g = out.group, { w, ahead } = MACHINES[n], { hide } = out, dark = worn(0x24272b), [eye, seat] = VIEWS[n];
  const look = {
    4: { color: 0x8f2a26, wide: 1.95, r: 0.42, front: -2.35, back: 2.5, deck: 0.55, hood: 1.18, roof: 1.95, blade: [0xd0a021, 0.95] },
    5: { color: 0xc96a1c, wide: 2.4, r: 0.55, front: -3.3, back: 3.6, deck: 0.8, hood: 1.85, roof: 3, blade: [0xc96a1c, 1.25] },
    6: { color: 0xc99a1e, wide: 2.9, r: 1, front: -2.6, back: 3, deck: 1.3, hood: 1.9, roof: 4.3, blade: [0x2c5f94, 1.8] },
    7: { color: 0xc9571a, wide: 2.7, r: 0.6, front: -4.2, back: 4.8, deck: 0.9, hood: 2.25, roof: 3.6, blade: [0xd0a021, 1.7] },
    8: { color: 0xc99a1e, wide: 3.6, r: 0.9, front: -5, back: 6, deck: 1.2, hood: 2.9, roof: 4.9, blade: [0xc99a1e, 2.2] },
    9: { color: 0xa8261f, wide: 4, r: 1, front: -5.4, back: 6.6, deck: 1.3, hood: 3.1, roof: 5.5, blade: [0xa8261f, 2.6] },
  }[n], { color, wide, r, front, back, deck, hood, roof } = look, paintwork = worn(color, 0.36), cabBack = seat + 0.75 + n * 0.05, cabFront = seat - 0.95 - n * 0.06;
  edge(...look.blade, 0.32);
  // The edge of the blade is striped, so that it is seen at night.
  for (const s of [-1, 1]) fix(fixed, BOX, hazard(), [s * (w / 2 - 0.1), out.high * 0.62, out.high * 0.1], [0.2, out.high * 0.75, 0.06]);
  fix(body, BOX, dark, [0, deck, (front + back) / 2], [wide * 0.45, 0.22 + n * 0.02, back - front]);
  for (const s of [-1, 1]) strut(body, steel(0x50555b), [s * wide * 0.28, deck * 0.8, front + 0.3], [s * Math.min(w * 0.25, wide * 0.5), out.high * 0.45, -ahead + out.high * 0.36], 0.05 + n * 0.012);
  const hoodLong = cabFront - front;
  fix(body, BOX, paintwork, [0, (deck + hood) / 2, front + hoodLong / 2], [wide * (n === 6 ? 0.62 : 0.84), hood - deck, hoodLong]);
  if (n !== 6) for (const s of [-1, 1]) fix(body, BOX, paintwork, [s * wide * 0.43, r * 1.75 + 0.14, front + r * 1.5], [wide * 0.16, 0.12, r * 2.7]);
  fix(body, BOX, dark, [0, (deck + hood) / 2 - 0.04, front - 0.02], [wide * 0.5, (hood - deck) * 0.6, 0.08]);
  for (const s of [-1, 1]) {
    put(body, BALL, lamp(0xfff0cf), [s * wide * 0.33, (deck + hood) / 2, front - 0.04], [0.1 + n * 0.008, 0.1 + n * 0.008, 0.05]);
    strut(body, dark, [s * wide * 0.44, hood, cabFront], [s * wide * 0.62, hood + 0.25, cabFront - 0.1], 0.02);
    fix(body, BOX, dark, [s * wide * 0.64, hood + 0.4, cabFront - 0.1], [0.14, 0.38, 0.08]);
  }
  // What the driver sees: the dash and the wheel.
  fix(body, BOX, dark, [0, eye - 0.62, cabFront + 0.05], [wide * 0.86, 0.16, 0.3]);
  put(body, RING, rubber(), [0, eye - 0.55, cabFront + 0.38], [0.2], [1.05, 0, 0]);
  strut(body, dark, [0, eye - 0.75, cabFront + 0.2], [0, eye - 0.56, cabFront + 0.37], 0.03);
  // The cab is not drawn when one sits in it.
  const mid = (cabFront + cabBack) / 2, long = cabBack - cabFront;
  fix(hide, BOX, paintwork, [0, mix(deck, hood, 0.5), mid], [wide * 0.9, hood - deck, long]);
  fix(hide, BOX, glass(), [0, mix(hood, roof, 0.45), mid], [wide * 0.84, (roof - hood) * 0.92, long * 0.95]);
  fix(hide, BOX, paintwork, [0, roof, mid], [wide * 0.9, 0.12, long * 1.05]);
  fix(hide, BOX, drift(), [0, roof + 0.1, mid], [wide * 0.8, 0.1, long * 0.9]);
  for (const s of [-1, 1]) for (const z of [cabFront + 0.06, cabBack - 0.06]) fix(hide, BOX, paintwork, [s * wide * 0.42, mix(hood, roof, 0.5), z], [0.1, roof - hood, 0.1]);
  const axles = n === 6 ? [front + 0.9, back - 1] : n < 6 ? [front + r * 1.5, back - r * 2] : [front + r * 1.5, back - r * 3.6, back - r * 1.3];
  for (const z of axles) for (const s of [-1, 1]) out.wheels.push(wheel(g, s * (wide / 2 - r * 0.2), z, n === 6 ? 1 : r, r * (n === 6 ? 0.75 : 0.62)));
  // What is behind the cab.
  const rear = back - cabBack, rearMid = (back + cabBack) / 2;
  if (n === 4) {
    for (const s of [-1, 1]) fix(hide, BOX, paintwork, [s * wide * 0.43, 0.95, rearMid], [0.12, 0.55, rear]);
    fix(hide, BOX, paintwork, [0, 0.95, back], [wide * 0.9, 0.55, 0.08]);
    fix(hide, BOX, drift(), [0, 0.95, rearMid], [wide * 0.76, 0.3, rear * 0.95]);
  } else if (n === 6) {
    fix(hide, BOX, paintwork, [0, 1.95, rearMid + 0.1], [wide * 0.6, 1.2, rear]);
    fix(hide, ROD, steel(), [0.5, 2.9, rearMid], [0.09, 0.9, 0.09]);
  } else if (n === 9) {
    // The jet engine, blowing out over the cab.
    fix(hide, BOX, dark, [0, deck + 0.4, rearMid], [wide * 0.85, 0.5, rear]);
    const jet = group(hide, 0, deck + 2.1, rearMid);
    put(jet, turned([[0.9, -2.4], [1.25, -2.1], [1.35, -0.8], [1.2, 1.2], [0.85, 2.3], [0.78, 2.35], [0.7, 1.6], [0, 1.5]], 26).rotateX(-Math.PI / 2), steel(0xc3c8cc));
    put(jet, ROD, lamp(0xff7a2a, 2), [0, 0, -1.7], [0.7, 0.1, 0.7], [Math.PI / 2, 0, 0]);
    for (const z of [-1, 1]) fix(jet, BOX, dark, [0, -1.25, z], [1.6, 0.9, 0.3]);
  } else {
    // A hopper full of salt.
    const tall = roof * 0.86 - deck;
    fix(hide, BOX, n === 8 ? paintwork : worn(0x8d9399), [0, deck + 0.15 + tall / 2, rearMid + 0.1], [wide * 0.92, tall, rear * 0.96]);
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) fix(hide, BOX, dark, [s * wide * 0.465, deck + 0.15 + tall / 2, cabBack + 0.3 + i * rear * 0.22], [0.06, tall, 0.1]);
    fix(hide, BOX, drift(), [0, deck + tall + 0.2, rearMid + 0.1], [wide * 0.8, 0.25, rear * 0.86]);
  }
  fix(hide, BOX, hazard(), [0, deck + 0.05, back + 0.12], [wide * 0.9, 0.22, 0.06]);
  for (const s of [-1, 1]) fix(hide, BOX, lamp(0xc4231c, 0.9), [s * wide * 0.36, deck + 0.3, back + 0.12], [0.2, 0.12, 0.06]);
  if (n > 4) {
    const light = out.beacon = group(g, 0, roof + 0.25, mid);
    put(light, ROD, lamp(0xff8c1a, 2.4), [0, 0, 0], [0.14, 0.2, 0.14]);
  }
  if (n === 7) {
    // The wing.
    fix(fixed, BOX, worn(0xd0a021), [w * 0.43, 0.8, 1.9], [0.1, 1.4, 4], [0, 0.35, 0]);
  }
  if (n >= 8) {
    // Rotors in the blade, and the chutes they blow through.
    const drum = group(out.blade, 0, out.high * 0.4, -0.1);
    strut(drum, steel(0x6d7378), [-w * 0.48, 0, 0], [w * 0.48, 0, 0], 0.2);
    for (let i = 0; i < 46; i++) fix(drum, BOX, worn(0x2b2d31), [(i / 45 - 0.5) * w * 0.95, Math.cos(i * 0.7) * 0.5, Math.sin(i * 0.7) * 0.5], [0.2, 0.7, 0.16], [i * 0.7, 0, 0]);
    out.spin.push(bake(drum));
    for (const s of [-1, 1]) strut(fixed, paintwork, [s * w * 0.2, out.high * 0.8, 0.5], [s * w * 0.22, out.high * 1.6, 0.35], 0.4);
  }
}

// ---- what stands in the way ----
const CARS = [0x2f5d8a, 0x7d2b28, 0xb9bdc0, 0x3c4a40, 0xc9a13a, 0x23282f];
const THING_MODELS = {
  car(g, k) {
    const c = worn(CARS[k % CARS.length], 0.3);
    fix(g, BOX, c, [0, 0.62, 0], [1.8, 0.52, 4.3]);
    fix(g, BOX, glass(), [0, 1.05, 0.2], [1.55, 0.5, 2.1]);
    fix(g, BOX, c, [0, 1.32, 0.25], [1.45, 0.08, 1.7]);
    fix(g, BOX, drift(), [0, 1.43, 0.25], [1.42, 0.2, 1.75]);
    fix(g, BOX, drift(), [0, 0.95, -1.45], [1.6, 0.16, 1.15]);
    fix(g, BOX, drift(), [0, 0.94, 1.72], [1.55, 0.14, 0.7]);
    for (const s of [-1, 1]) {
      fix(g, BOX, lamp(0xe9e6da, 0.3), [s * 0.66, 0.68, -2.16], [0.34, 0.14, 0.05]);
      fix(g, BOX, lamp(0xa3201a, 0.5), [s * 0.7, 0.72, 2.16], [0.28, 0.14, 0.05]);
      for (const z of [-1.35, 1.35]) put(g, TYRE, rubber(), [s * 0.82, 0.33, z], [0.22, 0.33, 0.33]), put(g, HUB, steel(), [s * 0.82, 0.33, z], [0.22, 0.33, 0.33]);
    }
  },
  bus(g) {
    const c = worn(0xd69a1a, 0.4);
    fix(g, BOX, c, [0, 1.65, 0.6], [2.45, 2.2, 9.6]);
    fix(g, BOX, c, [0, 1.05, -4.7], [2.1, 1, 1.5]);
    fix(g, BOX, drift(), [0, 2.85, 0.6], [2.3, 0.22, 9.4]);
    for (const s of [-1, 1]) {
      for (let i = 0; i < 8; i++) fix(g, BOX, glass(), [s * 1.22, 2.1, -3.4 + i * 1.12], [0.04, 0.66, 0.9]);
      for (const y of [1.2, 1.55]) fix(g, BOX, rubber(), [s * 1.23, y, 0.6], [0.03, 0.07, 9.5]);
      for (const z of [-3.8, 3.4]) put(g, TYRE, rubber(), [s * 1.02, 0.48, z], [0.32, 0.48, 0.48]), put(g, HUB, steel(), [s * 1.02, 0.48, z], [0.32, 0.48, 0.48]);
    }
    fix(g, BOX, glass(), [0, 2.1, -4.22], [2.1, 0.9, 0.05]);
  },
  plane(g, k) {
    const white = plain(0xdfe4e8, 0.35), tail = worn([0xa8261f, 0x2c5f94, 0x3f7a4c][k % 3], 0.35);
    put(g, turned([[0, -18], [0.5, -17.6], [1.3, -16.4], [1.95, -14], [2.1, -11], [2.1, 8], [1.7, 12], [0.9, 15.5], [0.25, 17]], 24).rotateX(Math.PI / 2), white, [0, 3.6, 0]);
    put(g, slab([[0, 0], [17, 6.5], [17, 8.5], [0, 6]], 0.35).rotateX(Math.PI / 2), white, [1.2, 3.2, -4]);
    put(g, slab([[0, 0], [-17, 6.5], [-17, 8.5], [0, 6]], 0.35).rotateX(Math.PI / 2), white, [-1.2, 3.2, -4]);
    put(g, slab([[0, 0], [5.5, 2.4], [5.5, 3.8], [-5.5, 3.8], [-5.5, 2.4]], 0.22).rotateX(Math.PI / 2), white, [0, 4.4, 12.6]);
    put(g, slab([[0, 0], [4.4, 0], [5.6, 6.5], [3.6, 6.5]], 0.3).rotateY(-Math.PI / 2), tail, [0, 5, 11.6]);
    fix(g, BOX, drift(), [0, 5.68, -1], [1.5, 0.2, 19]);
    for (const s of [-1, 1]) {
      put(g, turned([[0.7, -1.7], [0.95, -1.5], [1, 0], [0.6, 1.8], [0, 1.7]], 20).rotateX(Math.PI / 2), tail, [s * 6, 2, -2.6]);
      for (let i = 0; i < 22; i++) fix(g, BOX, glass(), [s * 2.06, 4.1, -11 + i * 0.95], [0.08, 0.4, 0.3]);
      for (const z of [1, 2]) put(g, TYRE, rubber(), [s * 2.4, 0.5, z], [0.4, 0.5, 0.5]);
      strut(g, steel(), [s * 2.4, 0.5, 1.5], [s * 2, 3, 1.5], 0.16);
    }
    fix(g, BOX, glass(), [0, 4.55, -16.2], [1.9, 0.42, 1], [0.35, 0, 0]);
    put(g, TYRE, rubber(), [0, 0.45, -13], [0.4, 0.45, 0.45]);
    strut(g, steel(), [0, 0.5, -13], [0, 2.4, -13], 0.14);
  },
  post(g) { fix(g, ROD, timber(), [0, 0.6, 0], [0.07, 1.2, 0.07]); },
  lamp(g, k, size) {
    const tall = 4 * size;
    fix(g, ROD, worn(0x2d3338), [0, tall / 2, 0], [0.06 * size, tall, 0.06 * size]);
    fix(g, ROD, worn(0x2d3338), [0, 0.2 * size, 0], [0.13 * size, 0.4 * size, 0.13 * size]);
    put(g, BALL, lamp(0xffe2ad, 1.8), [0, tall + 0.12 * size, 0], [0.2 * size]);
    put(g, SPIKE, drift(), [0, tall + 0.36 * size, 0], [0.24 * size, 0.2 * size, 0.24 * size]);
  },
  hydrant(g) {
    const c = worn(0xb5342c);
    put(g, turned([[0.16, 0], [0.16, 0.06], [0.11, 0.08], [0.11, 0.5], [0.15, 0.52], [0.13, 0.62], [0.05, 0.7], [0, 0.72]]), c);
    for (const t of [0, 1]) fix(g, ROD, c, [0, 0.4, 0], [0.055, 0.34, 0.055], [Math.PI / 2, 0, t * 1.57]);
    put(g, BALL, drift(), [0, 0.68, 0], [0.13, 0.07, 0.13]);
  },
  mailbox(g) {
    fix(g, BOX, timber(), [0, 0.5, 0], [0.09, 1, 0.09]);
    fix(g, BOX, worn(0x2c5f94), [0, 1.08, 0], [0.24, 0.24, 0.46]);
    fix(g, BOX, lamp(0xb5342c, 0.2), [0.14, 1.2, 0.05], [0.02, 0.2, 0.05]);
    fix(g, BOX, drift(), [0, 1.23, 0], [0.23, 0.08, 0.44]);
  },
  pot(g) {
    put(g, turned([[0, 0], [0.13, 0], [0.19, 0.3], [0.22, 0.3], [0.22, 0.36], [0, 0.36]]), plaster(0xa8593a));
    put(g, SPIKE, cloth(0x2f4a33), [0, 0.68, 0], [0.19, 0.7, 0.19]);
    put(g, SPIKE, drift(), [0, 0.85, 0], [0.12, 0.38, 0.12]);
  },
  hoop(g) {
    fix(g, ROD, worn(0x2d3338), [0, 1.7, 0], [0.06, 3.4, 0.06]);
    fix(g, BOX, plain(0xdfe2e4), [0, 3.3, 0.24], [1.5, 0.95, 0.05]);
    strut(g, worn(0x2d3338), [0, 3.2, 0], [0, 3.2, 0.24], 0.04);
    put(g, RING, worn(0xc96a1c), [0, 3.02, 0.55], [0.24, 0.24, 0.16], [Math.PI / 2, 0, 0]);
    fix(g, BOX, drift(), [0, 3.81, 0.24], [1.5, 0.08, 0.09]);
  },
  bench(g) {
    for (const z of [-0.14, 0.02, 0.18]) fix(g, BOX, timber(), [0, 0.45, z], [1.8, 0.05, 0.13]);
    for (const y of [0.66, 0.84]) fix(g, BOX, timber(), [0, y, -0.25], [1.8, 0.12, 0.04]);
    for (const s of [-1, 1]) fix(g, BOX, worn(0x2d3338), [s * 0.75, 0.24, 0], [0.06, 0.46, 0.5]);
    fix(g, BOX, drift(), [0, 0.53, 0.02], [1.7, 0.12, 0.44]);
  },
  booth(g) {
    fix(g, BOX, plaster(0xb9bdb9), [0, 0.3, 0], [2.3, 0.6, 9]);
    fix(g, BOX, worn(0x2c5f94), [0, 1.2, 0], [1.7, 1.2, 3]);
    fix(g, BOX, glass(), [0, 2.15, 0], [1.6, 0.8, 2.9]);
    for (const z of [-4.3, 4.3]) fix(g, BOX, hazard(), [0, 0.85, z], [1.9, 0.7, 0.3]);
    fix(g, BOX, worn(0xa9afb5), [0, 5.3, 0], [14, 0.5, 7]);
    fix(g, BOX, drift(), [0, 5.7, 0], [13.9, 0.35, 6.8]);
    for (const z of [-2.5, 2.5]) fix(g, BOX, steel(0x7d848a), [0, 3, z], [0.3, 4.6, 0.3]);
    for (const z of [-3.52, 3.52]) put(g, BALL, lamp(0x46d37a, 2), [3.5, 5.3, z], [0.3, 0.3, 0.1]);
  },
  tree(g) { pineShape(g, 5); },
  snowman(g) {
    for (const [y, r] of [[0.35, 0.42], [0.95, 0.3], [1.38, 0.2]]) put(g, BALL, drift(), [0, y, 0], [r]);
    put(g, SPIKE, plain(0xd0701f), [0, 1.38, 0.3], [0.035, 0.24, 0.035], [Math.PI / 2, 0, 0]);
  },
  present(g, k) {
    const c = cloth([0xa8261f, 0x2f6b45, 0x2c5f94][k % 3]), band = plain(0xd9b24a, 0.3);
    fix(g, BOX, c, [0, 2.5, 0], [6.6, 5, 6.6]);
    fix(g, BOX, c, [0, 5.1, 0], [7, 0.9, 7]);
    fix(g, BOX, band, [0, 2.8, 0], [1, 5.56, 7.06]);
    fix(g, BOX, band, [0, 2.8, 0], [7.06, 5.55, 1]);
    for (const s of [-1, 1]) put(g, RING, band, [s * 0.9, 6.3, 0], [0.9, 0.7, 1.6], [0, 0, s * 0.5]);
  },
  cane(g) {
    const path = new THREE.CatmullRomCurve3([[0, 0, 0], [0, 7, 0], [0.3, 9, 0], [1.6, 10.2, 0], [3, 9.3, 0], [3.3, 7.8, 0]].map(p => new THREE.Vector3(...p))), tube = new THREE.TubeGeometry(path, 30, 0.42, 12), { uv } = tube.attributes;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i) * 2, uv.getX(i) * 12);
    put(g, tube, striped());
    put(g, BALL, lamp(0xffe2ad, 2), [3.3, 7.2, 0], [0.55]);
    put(g, turned([[1.3, 0], [1.1, 0.5], [0, 0.7]]), drift());
  },
};
const thingModel = (what, k, size = 1) => { const g = group(); THING_MODELS[what](g, k, size); return g; };

// ---- trees and buildings ----
function pineShape(g, tall, bark = timber(0x6f5a48)) {
  fix(g, ROD, bark, [0, tall * 0.1, 0], [tall * 0.03, tall * 0.2, tall * 0.03]);
  for (let i = 0; i < 4; i++) {
    const r = tall * (0.25 - i * 0.05), y = tall * (0.27 + i * 0.2);
    put(g, SPIKE, cloth(0x24402f), [0, y, 0], [r, tall * 0.34, r], [0, i, 0]);
    put(g, SPIKE, drift(), [0, y + tall * 0.045, 0], [r * 0.8, tall * 0.27, r * 0.8], [0, i + 0.4, 0]);
  }
}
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
// A gantry with road signs, `w` between its feet, for those who drive towards -z.
function gantryModel(w, lines) {
  const g = group(), iron = steel(0x7d848a);
  for (const s of [-1, 1]) fix(g, BOX, iron, [s * w / 2, 3.7, 0], [0.4, 7.4, 0.4]);
  for (const y of [6.3, 7.4]) fix(g, BOX, iron, [0, y, 0], [w, 0.25, 0.25]);
  lines.forEach((l, i) => sign(g, l, 6.4, 2.6, '#1d5c3c', '#f2f2ee', [(i - (lines.length - 1) / 2) * 7.4, 6.9, 0.3]));
  fix(g, BOX, drift(), [0, 7.6, 0], [w, 0.16, 0.35]);
  return g;
}

// ---- lost things ----
const FIND_MODELS = {
  mitten(g) { const c = cloth(0xa8261f); put(g, FAT, c, [0, 0.3, 0], [0.16, 0.2, 0.09]); put(g, FAT, c, [0.17, 0.26, 0], [0.055, 0.09, 0.06], [0, 0, -0.6]); put(g, ROD, cloth(0xe7e5de), [0, 0.06, 0], [0.15, 0.13, 0.095]); for (const s of [-1, 1]) fix(g, BOX, cloth(0xe7e5de), [0, 0.32, 0.09], [0.16, 0.03, 0.02], [0, 0, s * 0.78]); },
  gnome(g) { put(g, turned([[0, 0], [0.18, 0], [0.19, 0.12], [0.13, 0.36], [0, 0.4]]), plaster(0x2c5f94)); put(g, BALL, plaster(0xc99b7d), [0, 0.43, 0.02], [0.09]); put(g, SPIKE, plaster(0xe7e5de), [0, 0.33, 0.1], [0.1, 0.26, 0.06], [Math.PI, 0, 0]); put(g, SPIKE, plaster(0xa8261f), [0, 0.64, 0], [0.13, 0.36, 0.13]); put(g, BALL, plaster(0xb5745a), [0, 0.43, 0.12], [0.03]); },
  skate(g) { const c = plain(0xe3e3df); fix(g, BOX, c, [0, 0.24, 0], [0.15, 0.13, 0.44]); fix(g, BOX, c, [0, 0.42, 0.13], [0.15, 0.32, 0.18]); for (const z of [-0.13, 0.13]) fix(g, BOX, steel(), [0, 0.13, z], [0.03, 0.12, 0.06]); fix(g, BOX, steel(0xdfe2e4), [0, 0.05, 0], [0.018, 0.06, 0.52]); for (let i = 0; i < 4; i++) fix(g, BOX, cloth(0x23282f), [0, 0.32 + i * 0.07, 0.03], [0.1, 0.018, 0.03]); },
  stick(g) { strut(g, timber(0xc39a62), [-0.5, 1.15, 0], [0.12, 0.05, 0], 0.022); fix(g, BOX, timber(0x3a3d42), [0.28, 0.05, 0], [0.36, 0.1, 0.03], [0, 0, 0.1]); put(g, ROD, rubber(), [0.55, 0.03, 0.15], [0.09, 0.05, 0.09]); },
  lunch(g) { fix(g, BOX, worn(0x2f6b45), [0, 0.2, 0], [0.52, 0.34, 0.22]); fix(g, BOX, worn(0xd0a021), [0, 0.3, 0], [0.53, 0.03, 0.23]); put(g, new THREE.TorusGeometry(0.1, 0.02, 8, 16, Math.PI), rubber(), [0, 0.37, 0]); for (const x of [-0.15, 0.15]) fix(g, BOX, steel(), [x, 0.29, 0.12], [0.05, 0.08, 0.02]); },
  cone(g) { fix(g, BOX, rubber(0x2a2b2e), [0, 0.03, 0], [0.5, 0.06, 0.5]); put(g, turned([[0.19, 0.05], [0.035, 0.75], [0, 0.75]]), plain(0xd9541c, 0.6)); put(g, turned([[0.145, 0.28], [0.1, 0.48]]), plain(0xf1f1ec)); },
  cart(g) { const m = steel(0xb9bec3); for (let i = 0; i < 7; i++) for (const s of [-1, 1]) strut(g, m, [s * 0.25, 0.42, -0.4 + i * 0.13], [s * 0.3, 0.85, -0.45 + i * 0.15], 0.008); for (const y of [0.42, 0.62, 0.85]) for (const s of [-1, 1]) strut(g, m, [s * 0.28, y, -0.45], [s * 0.28, y, 0.45], 0.012); for (const z of [-0.42, 0.42]) for (let i = 0; i < 6; i++) strut(g, m, [-0.25 + i * 0.1, 0.42, z], [-0.25 + i * 0.1, 0.85, z], 0.008); strut(g, plain(0xa8261f), [-0.28, 0.98, 0.6], [0.28, 0.98, 0.6], 0.024); for (const s of [-1, 1]) { strut(g, m, [s * 0.28, 0.85, 0.45], [s * 0.28, 0.98, 0.6], 0.012); for (const z of [-0.35, 0.35]) { strut(g, m, [s * 0.25, 0.42, z], [s * 0.25, 0.1, z], 0.012); put(g, TYRE, rubber(), [s * 0.25, 0.07, z], [0.05, 0.07, 0.07]); } } },
  antler(g) { const c = plaster(0xa98a64); put(g, BALL, c, [0.3, 0.5, 0], [0.32, 0.18, 0.05], [0, 0, 0.7]); strut(g, c, [0, 0.05, 0], [0.15, 0.35, 0], 0.045, FAT); for (let i = 0; i < 6; i++) { const a = 0.1 + i * 0.36; strut(g, c, [0.3 + Math.cos(a) * 0.2, 0.52 + Math.sin(a) * 0.15, 0], [0.33 + Math.cos(a) * 0.46, 0.55 + Math.sin(a) * 0.4, 0.05], 0.026, FAT); } },
  suitcase(g) { fix(g, BOX, worn(0x8a5a33), [0, 0.3, 0], [0.8, 0.54, 0.24]); for (const x of [-0.25, 0.25]) fix(g, BOX, worn(0x4f331d), [x, 0.3, 0], [0.06, 0.56, 0.26]); put(g, new THREE.TorusGeometry(0.1, 0.022, 8, 16, Math.PI), worn(0x4f331d), [0, 0.57, 0]); fix(g, BOX, plain(0x2b8088), [0.02, 0.36, 0.122], [0.2, 0.13, 0.01], [0, 0, 0.2]); fix(g, BOX, plain(0xd0a021), [-0.03, 0.18, 0.122], [0.13, 0.13, 0.01], [0, 0, -0.3]); },
  bell(g) { const m = standard({ color: 0xe0ab3a, roughness: 0.22, metalness: 1 }); put(g, BALL, m, [0, 0.3, 0], [0.26]); put(g, RING, m, [0, 0.3, 0], [0.265, 0.265, 0.3], [Math.PI / 2, 0, 0]); fix(g, BOX, rubber(), [0, 0.1, 0.2], [0.3, 0.02, 0.1]); put(g, RING, cloth(0xa8261f), [0, 0.63, 0], [0.09]); },
};
const findModel = id => { const g = group(); FIND_MODELS[id](g); return g; };
const GOLD = standard({ color: 0xffc640, roughness: 0.28, metalness: 0.9, emissive: 0xb87400, emissiveIntensity: 0.55 });
// The golden snowflake, about 1 across.
function flakeModel() {
  const g = group();
  for (let i = 0; i < 6; i++) {
    const arm = group(g);
    arm.rotation.z = i * Math.PI / 3;
    fix(arm, BOX, GOLD, [0, 0.28, 0], [0.07, 0.56, 0.06]);
    for (const [y, l] of [[0.26, 0.2], [0.42, 0.15]]) for (const s of [-1, 1]) fix(arm, BOX, GOLD, [s * l * 0.38, y + l * 0.3, 0], [0.05, l, 0.05], [0, 0, -s * 0.95]);
  }
  return bake(g);
}

// What the shop shows for each upgrade.
const PICTURES = {
  boots: () => { const g = group(); for (const s of [-1, 1]) { put(g, FAT, rubber(0x5b3f2b), [s * 0.14, 0.34, 0.05], [0.1, 0.22, 0.1]); put(g, BALL, rubber(0x5b3f2b), [s * 0.14, 0.12, 0.17], [0.11, 0.11, 0.2]); fix(g, BOX, rubber(), [s * 0.14, 0.03, 0.13], [0.22, 0.05, 0.46]); put(g, RING, cloth(0xe7e5de), [s * 0.14, 0.62, 0.05], [0.095, 0.095, 0.3], [Math.PI / 2, 0, 0]); } return g; },
  blade: () => { const g = group(); put(g, plate(1.6, 0.5, 0.34), worn(0xd0a021), [0, 0, 0], [1], [0, Math.PI, 0]); fix(g, BOX, steel(0x6d7378), [0, 0.03, 0.04], [1.6, 0.06, 0.04]); return g; },
  scoop: () => { const g = group(); put(g, plate(0.9, 0.5, 0.4), worn(0x2c5f94), [0, 0, 0], [1], [0, Math.PI, 0]); for (const s of [-1, 1]) fix(g, BOX, worn(0x2c5f94), [s * 0.45, 0.2, 0.12], [0.03, 0.4, 0.5]); put(g, HEAP, drift(), [0, 0.02, 0.15], [0.85, 0.5, 0.55]); return g; },
  arm: () => { const g = group(); for (const [x, y, r] of [[-0.45, 0.15, 0.15], [-0.15, 0.45, 0.12], [0.18, 0.55, 0.1], [0.48, 0.4, 0.08], [0.66, 0.12, 0.06]]) put(g, BALL, drift(), [x, y, 0], [r]); return g; },
  salt: () => { const g = group(); strut(g, timber(0xb98d5a), [-0.35, 0.9, 0], [0.2, 0.2, 0], 0.025); fix(g, BOX, steel(), [0.27, 0.12, 0], [0.3, 0.24, 0.03], [0, 0, 0.66]); put(g, NUT, standard({ color: 0x8fc3de, roughness: 0.1 }), [0.35, 0.04, 0.2], [0.18, 0.12, 0.14], [0.2, 0.3, 0]); return g; },
  tips: () => { const g = group(); for (let i = 0; i < 6; i++) put(g, ROD, GOLD, [Math.sin(i * 2) * 0.03, 0.04 + i * 0.07, 0], [0.24, 0.06, 0.24]); put(g, ROD, GOLD, [0.33, 0.24, 0.1], [0.24, 0.05, 0.24], [1.3, 0, -0.3]); return g; },
  cocoa: () => { const g = group(); put(g, turned([[0, 0], [0.25, 0], [0.27, 0.05], [0.27, 0.55], [0.24, 0.55], [0.23, 0.46], [0, 0.46]]), plain(0xa8261f, 0.25)); put(g, RING, plain(0xa8261f, 0.25), [0.32, 0.29, 0], [0.14, 0.17, 0.22]); put(g, ROD, plain(0x4a2a1a), [0, 0.46, 0], [0.235, 0.02, 0.235]); for (const [x, z] of [[-0.07, 0.04], [0.08, 0.08], [0.02, -0.09]]) fix(g, BOX, drift(), [x, 0.5, z], [0.11, 0.09, 0.11], [0, x * 9, 0.1]); return g; },
  friends: () => { const g = toolModel(0, COATS[1]).group; g.rotation.y = Math.PI * 0.82; const p = group(); p.add(g); return p; },
  auto: () => { const g = group(); for (const s of [-1, 1]) { const pts = Array.from({ length: 60 }, (_, i) => new THREE.Vector3(s * 0.28 + Math.cos(i * 0.6) * 0.1, 0.06 + i * 0.009, Math.sin(i * 0.6) * 0.1)); put(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 160, 0.018, 6), steel()); } fix(g, BOX, worn(0xd0a021), [0, 0.64, 0], [1, 0.08, 0.3]); fix(g, BOX, worn(0x24272b), [0, 0.03, 0], [1, 0.06, 0.3]); return g; },
  flake: () => flakeModel(),
};
