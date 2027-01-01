// Animals, needles, things to find, tools, and the farm. Animals face +z and stand on the floor. Tools point to -z, held at the origin.

const group = (...inside) => { const g = new THREE.Group(); if (inside.length) g.add(...inside); return g; };
const RING = new THREE.TorusGeometry(1, 0.16, 10, 28), PILL = new THREE.CapsuleGeometry(0.5, 1, 6, 14), ROUND = new THREE.SphereGeometry(1, 28, 20), TUBE = new THREE.CylinderGeometry(1, 1, 1, 28), TAPER = new THREE.CylinderGeometry(0.7, 1, 1, 20), SOFT = new RoundedBoxGeometry(1, 1, 1, 3, 0.1);
const BLACK = 0x1c1917, PI = Math.PI;

// Joins everything that stands still and is made of the same stuff, so that it draws at once.
const along4 = new THREE.Matrix4();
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
  root.add(...out);
  return root;
}
// A rod from one point to another.
const from3 = new THREE.Vector3(), to3 = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
function rod(parent, paintwork, a, b, thick, end = thick) {
  from3.set(...a);
  to3.set(...b).sub(from3);
  const long = to3.length(), m = put(parent, thick === end ? TUBE : new THREE.CylinderGeometry(end / thick, 1, 1, 16), paintwork, [0, 0, 0], [thick, long, thick]);
  m.quaternion.setFromUnitVectors(UP, to3.normalize());
  m.position.copy(from3).addScaledVector(to3, long / 2);
  return m;
}
const lathe = (points, paintwork, parts = 28) => { const m = new THREE.Mesh(new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), parts), paintwork); m.castShadow = m.receiveShadow = true; return m; };

// ---- animals ----
function eyes(head, x, y, z, r, white = false) {
  for (const s of [-1, 1]) {
    if (white) put(head, ROUND, plain(0xfffdf6, 0.25), [s * x, y, z - r * 0.35], [r * 1.5]);
    put(head, ROUND, plain(BLACK, 0.12), [s * x, y, z + (white ? r * 0.55 : 0)], [r]);
    put(head, ROUND, lamp(0xffffff, 0.8), [s * x - r * 0.3, y + r * 0.4, z + r * (white ? 1.35 : 0.8)], [r * 0.28]);
  }
}
// Four legs, a body and a head. The legs hang in groups, so that they can walk.
function beast({ coat, leg = coat, long = 1, fat = 0.5, tall = 0.5, thin = 0.1, head = [0, 0.95, 0.75], size = 0.3, face }) {
  const g = group(), legs = [], f = fur(coat);
  put(g, PILL, f, [0, tall + fat * 0.7, 0], [fat * 1.7, long * 0.62, fat * 1.6], [PI / 2, 0, 0]);
  for (const [x, z] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
    const l = group();
    l.position.set(x * fat * 0.5, tall + fat * 0.35, z * long * 0.36);
    put(l, TAPER, fur(leg), [0, -(tall + fat * 0.35) / 2, 0], [thin, tall + fat * 0.35, thin], [PI, 0, 0]);
    put(l, ROUND, plain(0x3a302a), [0, -tall - fat * 0.35 + thin * 0.5, thin * 0.15], [thin * 1.05, thin * 0.6, thin * 1.15]);
    legs.push(l);
    g.add(l);
  }
  const h = group();
  h.position.set(...head);
  put(h, ROUND, f, [0, 0, 0], [size, size * 0.95, size]);
  face(h, size, g);
  g.add(bake(h));
  for (const l of legs) bake(l);
  g.userData = { legs, head: h };
  return g;
}
const ears = (h, color, x, y, z, w, l, roll, inner) => { for (const s of [-1, 1]) { put(h, ROUND, fur(color), [s * x, y, z], [w, l, w * 0.35], [0, 0, -s * roll]); if (inner) put(h, ROUND, plain(inner), [s * x, y, z + w * 0.2], [w * 0.6, l * 0.7, w * 0.25], [0, 0, -s * roll]); } };
const whiskers = (h, s) => { for (const a of [-1, 1]) for (const k of [-1, 0, 1]) rod(h, plain(0xf5efe2), [a * s * 0.3, -s * 0.22, s * 0.95], [a * s * 1.3, -s * 0.22 + k * s * 0.22, s * 0.8], s * 0.02); };
function bird({ coat, wing = coat, beak = 0xf0a32c, flat = false, comb = 0, tail = coat, neck = 0.32, extra }) {
  const g = group(), f = fur(coat), legs = [];
  put(g, ROUND, f, [0, 0.42, 0], [0.27, 0.25, 0.36]);
  put(g, PILL, f, [0, 0.42 + neck * 0.8, 0.24], [0.26, neck * 0.85, 0.26], [0.18, 0, 0]);
  for (const s of [-1, 1]) {
    put(g, ROUND, fur(wing), [s * 0.25, 0.45, -0.04], [0.07, 0.17, 0.28], [0.15, 0, 0]);
    const l = group();
    l.position.set(s * 0.1, 0.25, 0);
    rod(l, plain(beak), [0, 0, 0], [0, -0.23, 0], 0.02);
    put(l, ROUND, plain(beak), [0, -0.235, 0.05], [flat ? 0.08 : 0.06, 0.018, 0.1]);
    legs.push(bake(l));
    g.add(l);
  }
  for (const a of [-0.35, 0, 0.35]) put(g, ROUND, fur(tail), [a * 0.25, 0.58, -0.38], [0.05, 0.2, 0.09], [-0.7, 0, -a]);
  const h = group();
  h.position.set(0, 0.5 + neck * 1.45, 0.29);
  put(h, ROUND, f, [0, 0, 0], [0.155]);
  if (flat) put(h, ROUND, plain(beak), [0, -0.03, 0.19], [0.085, 0.03, 0.13]);
  else put(h, SPIKE, plain(beak), [0, -0.02, 0.2], [0.05, 0.16, 0.05], [PI / 2, 0, 0]);
  if (comb) { for (const [z, r] of [[0.07, 0.05], [0, 0.065], [-0.07, 0.05]]) put(h, ROUND, plain(0xd8342b), [0, 0.15, z], [0.022, r * comb, r]); put(h, ROUND, plain(0xd8342b), [0, -0.12, 0.13], [0.03, 0.06 * comb, 0.03]); }
  eyes(h, 0.095, 0.04, 0.1, 0.028);
  extra?.(h, g);
  g.add(bake(h));
  g.userData = { legs, head: h };
  return g;
}
const ANIMALS = {
  goose: () => bird({ coat: 0xf6f2e8, flat: true, neck: 0.55, extra: (h, g) => {
    // A headscarf, glasses and a shawl.
    put(h, ROUND, plain(0xc8413a), [0, 0.045, -0.03], [0.172, 0.15, 0.165]);
    put(h, ROUND, plain(0xc8413a), [0, -0.15, 0.1], [0.05, 0.05, 0.04]);
    for (const s of [-1, 1]) put(h, RING, metal(0xd6a23c), [s * 0.075, 0.03, 0.15], [0.055, 0.055, 0.05]);
    put(g, TAPER, fur(0x6a87b8), [0, 0.6, 0.12], [0.25, 0.17, 0.28], [0.3, 0, 0]);
  } }),
  rooster: () => bird({ coat: 0xb4532a, wing: 0x7c3a22, tail: 0x1f5a4c, comb: 1.6, neck: 0.4, extra: h => {
    rod(h, plain(0x26282d), [-0.17, 0.03, 0], [-0.17, 0.05, 0], 0.07);
    for (const s of [-1, 1]) put(h, TUBE, plain(0xf0c337), [s * 0.165, 0.02, 0], [0.065, 0.06, 0.065], [0, 0, PI / 2]);
    put(h, RING, plain(0x26282d), [0, 0.03, 0], [0.17, 0.2, 0.12]);
  } }),
  hen: () => bird({ coat: 0xe9dcc2, wing: 0xcfb489, comb: 1 }),
  duck: () => bird({ coat: 0xf3d64e, wing: 0xe2bd35, flat: true, neck: 0.24, extra: h => {
    put(h, TUBE, plain(0xf7f5ef), [0, 0.15, -0.01], [0.15, 0.07, 0.15]);
    put(h, ROUND, plain(0xf7f5ef), [0, 0.19, -0.01], [0.18, 0.045, 0.18]);
    put(h, TUBE, plain(0x20324f), [0, 0.125, 0.0], [0.157, 0.035, 0.157]);
    put(h, ROUND, plain(0x20324f), [0, 0.115, 0.15], [0.12, 0.014, 0.08]);
    put(h, ROUND, metal(0xe5b53a), [0, 0.165, 0.145], [0.03, 0.03, 0.015]);
  } }),
  pig: () => beast({ coat: 0xf0a8a0, long: 0.95, fat: 0.46, tall: 0.22, thin: 0.085, head: [0, 0.68, 0.66], size: 0.29, face: (h, s, g) => {
    put(h, TUBE, plain(0xe58d88), [0, -0.05, 0.3], [0.12, 0.1, 0.1], [PI / 2, 0, 0]);
    for (const a of [-1, 1]) put(h, ROUND, plain(0x8f4a4a), [a * 0.045, -0.05, 0.35], [0.022, 0.035, 0.01]);
    ears(h, 0xf0a8a0, 0.17, 0.25, 0.04, 0.1, 0.13, 0.5, 0xe58d88);
    eyes(h, 0.12, 0.09, 0.24, 0.032);
    put(g, RING, fur(0xf0a8a0), [0, 0.68, -0.73], [0.07, 0.07, 0.2], [0, 0.5, 0]);
  } }),
  sheep: () => beast({ coat: 0x4a3d38, leg: 0x4a3d38, long: 0.85, fat: 0.42, tall: 0.35, thin: 0.065, head: [0, 0.98, 0.68], size: 0.22, face: (h, s, g) => {
    const { fraction } = dice(4);
    for (let i = 0; i < 46; i++) { const u = fraction() * 2 - 1, a = fraction() * 2 * PI, r = Math.sqrt(1 - u * u); put(g, ROUND, fur(0xf6efdf), [Math.cos(a) * r * 0.36, 0.72 + Math.sin(a) * r * 0.3, u * 0.5], [0.17 + fraction() * 0.05]); }
    for (let i = 0; i < 9; i++) put(h, ROUND, fur(0xf6efdf), [(fraction() - 0.5) * 0.26, 0.17 + fraction() * 0.08, (fraction() - 0.6) * 0.24], [0.1]);
    put(h, ROUND, fur(0x4a3d38), [0, -0.07, 0.15], [0.13, 0.12, 0.14]);
    ears(h, 0x4a3d38, 0.25, 0.03, 0, 0.06, 0.13, 1.7);
    eyes(h, 0.1, 0.03, 0.19, 0.035, true);
  } }),
  goat: () => beast({ coat: 0xd9d2c4, leg: 0xb4a78f, long: 0.9, fat: 0.34, tall: 0.45, thin: 0.06, head: [0, 1.05, 0.66], size: 0.2, face: h => {
    put(h, ROUND, fur(0xd9d2c4), [0, -0.08, 0.16], [0.12, 0.11, 0.17]);
    put(h, SPIKE, fur(0xf2ede0), [0, -0.27, 0.2], [0.06, 0.22, 0.06], [PI, 0, 0]);
    for (const s of [-1, 1]) { rod(h, plain(0x6d5d49), [s * 0.08, 0.15, 0], [s * 0.14, 0.38, -0.08], 0.035, 0.022); rod(h, plain(0x6d5d49), [s * 0.14, 0.37, -0.08], [s * 0.18, 0.44, -0.25], 0.022, 0.006); }
    ears(h, 0xb4a78f, 0.23, 0.04, -0.02, 0.05, 0.13, 1.8);
    eyes(h, 0.1, 0.04, 0.16, 0.032, true);
  } }),
  donkey: () => beast({ coat: 0x8b8580, leg: 0x6f6964, long: 1.15, fat: 0.42, tall: 0.62, thin: 0.075, head: [0, 1.5, 0.95], size: 0.21, face: (h, s, g) => {
    put(h, ROUND, fur(0x8b8580), [0, -0.1, 0.17], [0.15, 0.15, 0.25], [0.4, 0, 0]);
    put(h, ROUND, fur(0xe4ddd0), [0, -0.19, 0.32], [0.13, 0.12, 0.12]);
    ears(h, 0x8b8580, 0.13, 0.38, -0.06, 0.07, 0.25, 0.25, 0xc9a59a);
    eyes(h, 0.15, 0.05, 0.15, 0.038);
    rod(g, fur(0x8b8580), [0, 1.0, 0.5], [0, 1.45, 0.85], 0.2, 0.15);
    for (let i = 0; i < 6; i++) put(g, ROUND, fur(0x3c3734), [0, 1.22 + i * 0.085, 0.4 + i * 0.085], [0.05, 0.11, 0.09]);
    for (const x of [-1, 1]) put(g, SOFT, timber(0xa9743e), [x * 0.48, 0.95, -0.05], [0.3, 0.38, 0.55]);
  } }),
  cow: () => beast({ coat: 0xf4efe6, long: 1.45, fat: 0.58, tall: 0.58, thin: 0.1, head: [0, 1.4, 1.1], size: 0.27, face: (h, s, g) => {
    put(h, ROUND, plain(0xe9a79e), [0, -0.14, 0.24], [0.2, 0.15, 0.17]);
    for (const a of [-1, 1]) { put(h, ROUND, plain(0x8d4f4b), [a * 0.08, -0.12, 0.39], [0.03, 0.04, 0.02]); rod(h, plain(0xe6d9b8), [a * 0.15, 0.2, 0], [a * 0.25, 0.38, 0.03], 0.045, 0.01); }
    ears(h, 0x2c2725, 0.32, 0.07, 0, 0.08, 0.15, 1.7);
    eyes(h, 0.15, 0.06, 0.22, 0.045, true);
    for (const [x, y, z, r] of [[0.42, 1.15, 0.25, 0.3], [-0.42, 1.0, -0.2, 0.34], [0.38, 0.9, -0.5, 0.24], [0.05, 1.4, -0.3, 0.3], [-0.38, 1.25, 0.5, 0.2]]) put(g, ROUND, fur(0x2c2725), [x, y, z], [Math.abs(x) > 0.2 ? 0.1 : r, Math.abs(x) > 0.2 ? r : 0.1, r]);
  } }),
  elephant: () => beast({ coat: 0x9a9ba5, long: 2.2, fat: 1, tall: 0.75, thin: 0.25, head: [0, 1.95, 1.6], size: 0.62, face: h => {
    let [y, z, r] = [-0.1, 0.5, 0.23];
    for (let i = 0; i < 9; i++) { put(h, ROUND, fur(0x9a9ba5), [0, y, z], [r]); z += 0.11 - i * 0.004; y -= 0.16 - i * 0.012; r *= 0.93; }
    for (const s of [-1, 1]) { put(h, ROUND, fur(0x9a9ba5), [s * 0.78, 0.1, -0.1], [0.5, 0.62, 0.09], [0, -s * 0.35, 0]); put(h, ROUND, plain(0xd9a5a3), [s * 0.78, 0.08, -0.03], [0.36, 0.47, 0.06], [0, -s * 0.35, 0]); rod(h, plain(0xfaf3de), [s * 0.28, -0.25, 0.45], [s * 0.34, -0.5, 0.85], 0.065, 0.02); }
    eyes(h, 0.3, 0.17, 0.5, 0.07, true);
  } }),
  mole: () => beast({ coat: 0x4b4450, long: 0.7, fat: 0.36, tall: 0.06, thin: 0.08, head: [0, 0.38, 0.45], size: 0.23, face: (h, s, g) => {
    put(h, SPIKE, fur(0x4b4450), [0, -0.03, 0.24], [0.15, 0.3, 0.13], [PI / 2, 0, 0]);
    put(h, ROUND, plain(0xf08c96), [0, -0.03, 0.39], [0.05]);
    for (const a of [-1, 1]) { put(h, RING, plain(0x2b2b30), [a * 0.09, 0.08, 0.17], [0.065, 0.065, 0.08]); put(h, ROUND, plain(0x1d2b33, 0.1), [a * 0.09, 0.08, 0.16], [0.06, 0.06, 0.03]); put(g, ROUND, plain(0xf0a6a0), [a * 0.33, 0.14, 0.42], [0.14, 0.05, 0.16], [0, a * 0.5, 0]); }
    put(h, ROUND, plain(0xf0b92f), [0, 0.13, -0.04], [0.22, 0.15, 0.22]);
    put(h, TUBE, lamp(0xfff2b0), [0, 0.2, 0.16], [0.05, 0.05, 0.05], [PI / 2, 0, 0]);
  } }),
  hedgehog: () => beast({ coat: 0xcfa577, long: 0.62, fat: 0.38, tall: 0.07, thin: 0.055, head: [0, 0.33, 0.42], size: 0.2, face: (h, s, g) => {
    put(h, SPIKE, fur(0xcfa577), [0, -0.04, 0.2], [0.13, 0.26, 0.12], [PI / 2, 0, 0]);
    put(h, ROUND, plain(BLACK, 0.2), [0, -0.03, 0.34], [0.05]);
    ears(h, 0xcfa577, 0.14, 0.15, 0, 0.07, 0.07, 0.4);
    eyes(h, 0.1, 0.06, 0.16, 0.035);
    put(g, ROUND, fur(0x5b4636), [0, 0.38, -0.06], [0.39, 0.34, 0.42]);
    for (let i = 0; i < 230; i++) {
      const u = 1 - (i + 0.5) / 230 * 1.25, a = i * 2.4, r = Math.sqrt(1 - u * u), x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (z > 0.55 - u * 0.3) continue;
      const at = [x * 0.38, 0.38 + u * 0.33, z * 0.42 - 0.06];
      rod(g, plain(i % 3 ? 0x7d624b : 0xe8d9bb), at, [at[0] + x * 0.16, at[1] + u * 0.14 + 0.02, at[2] + z * 0.16 - 0.06], 0.016, 0.003);
    }
  } }),
  hamster: () => beast({ coat: 0xe2a35c, leg: 0xf4f4f2, long: 0.45, fat: 0.36, tall: 0.07, thin: 0.08, head: [0, 0.78, 0.12], size: 0.25, face: (h, s, g) => {
    put(g, ROUND, plain(0xf4f4f2), [0, 0.36, 0], [0.33, 0.34, 0.3]);
    put(g, SOFT, plain(0xd6dade), [0, 0.42, -0.32], [0.36, 0.42, 0.18]);
    put(g, SOFT, plain(0x3b6fb5), [0, 0.4, 0.28], [0.18, 0.12, 0.06]);
    put(g, TUBE, metal(), [0, 0.6, 0.06], [0.25, 0.07, 0.25]);
    for (const a of [-1, 1]) { put(h, ROUND, fur(0xfaeedb), [a * 0.12, -0.07, 0.15], [0.13, 0.11, 0.12]); put(g, PILL, plain(0xf4f4f2), [a * 0.34, 0.42, 0.1], [0.14, 0.13, 0.14], [0.6, 0, a * 0.5]); }
    put(h, ROUND, plain(0xe98b8b), [0, -0.01, 0.26], [0.03]);
    ears(h, 0xe2a35c, 0.17, 0.2, 0, 0.08, 0.08, 0.5, 0xefb9a8);
    eyes(h, 0.1, 0.06, 0.2, 0.04);
    put(g, ROUND, glassy(0xbfe2f5, 0.22), [0, 0.8, 0.13], [0.38]);
  } }),
  cat: () => beast({ coat: 0x3a3532, long: 0.6, fat: 0.27, tall: 0.4, thin: 0.05, head: [0, 0.98, 0.42], size: 0.2, face: (h, s, g) => {
    ears(h, 0x3a3532, 0.12, 0.2, 0, 0.065, 0.13, 0.15, 0xc98f88);
    put(h, ROUND, plain(0xe29a94), [0, -0.04, 0.2], [0.025]);
    for (const a of [-1, 1]) { put(h, ROUND, lamp(0xf2c838, 0.35), [a * 0.085, 0.04, 0.17], [0.045, 0.04, 0.03]); put(h, ROUND, plain(BLACK, 0.1), [a * 0.085, 0.04, 0.195], [0.013, 0.035, 0.012]); }
    whiskers(h, 0.18);
    put(h, TUBE, metal(0xe7b93e), [0, 0.13, 0.0], [0.205, 0.04, 0.205]);
    rod(h, metal(0xe7b93e), [0, 0.13, 0.2], [0, 0.26, 0.24], 0.022, 0.012);
    for (let i = 0; i < 3; i++) put(g, RING, i % 2 ? plain(0x2b6cb0) : metal(0xe7b93e), [0, 0.8 - i * 0.05, 0.33 - i * 0.01], [0.15 + i * 0.035, 0.15 + i * 0.035, 0.18], [1.15, 0, 0]);
    rod(g, fur(0x3a3532), [0, 0.65, -0.42], [0.05, 1.05, -0.62], 0.035); rod(g, fur(0x3a3532), [0.05, 1.05, -0.62], [0.1, 1.2, -0.48], 0.035);
  } }),
  mouse: () => beast({ coat: 0xa89a90, long: 0.3, fat: 0.17, tall: 0.05, thin: 0.03, head: [0, 0.27, 0.2], size: 0.13, face: (h, s, g) => {
    ears(h, 0xa89a90, 0.12, 0.12, -0.02, 0.085, 0.085, 0.5, 0xefb9a8);
    put(h, ROUND, plain(0xe98b8b), [0, -0.02, 0.14], [0.02]);
    eyes(h, 0.055, 0.03, 0.11, 0.02);
    whiskers(h, 0.13);
    put(h, TUBE, plain(0xd94a35), [0, 0.15, 0], [0.065, 0.09, 0.065]);
    put(h, TUBE, plain(0xd94a35), [0, 0.11, 0.01], [0.1, 0.014, 0.1]);
    rod(g, plain(0xe0a59a), [0, 0.12, -0.2], [0.12, 0.05, -0.5], 0.014, 0.006);
  } }),
  tree: () => {
    const g = group(), leaf = fur(0x2f6b3f);
    rod(g, timber(0x6b4a2e), [0, 0, 0], [0, 0.6, 0], 0.16);
    for (let i = 0; i < 5; i++) put(g, new THREE.ConeGeometry(1, 1, 14), leaf, [0, 0.72 + i * 0.36, 0], [0.82 - i * 0.14, 0.62, 0.82 - i * 0.14], [0, i, 0]);
    const h = group();
    h.position.set(0, 1.05, 0.47);
    eyes(h, 0.13, 0.06, 0.08, 0.055, true);
    put(h, ROUND, plain(0x1f4a2b), [0, -0.1, 0.12], [0.1, 0.025, 0.03]);
    g.add(h);
    g.userData = { legs: [], head: h };
    return g;
  },
};
ANIMALS.hens = ANIMALS.hen;

// ---- needles, standing up, about 1 high. Cleopatra's is 21 ----
const needleShape = (color, thick = 0.028) => { const g = group(); rod(g, metal(color, 0.18), [0, 0, 0], [0, 0.94, 0], 0.003, thick); put(g, RING, metal(color, 0.18), [0, 0.93, 0], [thick * 0.9, 0.075, 0.05]); return g; };
const glyphs = once(() => standard({ roughness: 0.75, color: 0xe2b184, map: canvasTexture(256, 1024, (c, w, h) => {
  c.fillStyle = '#f4ead8';
  c.fillRect(0, 0, w, h);
  c.fillStyle = c.strokeStyle = '#8a5f3c';
  c.lineWidth = 7;
  // Eight pictures down each side. Most of them are about cats.
  const draw = [
    () => { c.beginPath(); c.arc(0, 0, 26, 0, 7); c.fill(); for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 25, -44); c.lineTo(s * 26, 0); c.lineTo(s * 3, -18); c.fill(); } },
    () => { for (const y of [-18, 0, 18]) { c.beginPath(); c.moveTo(-45, y); for (let i = 0; i < 6; i++) c.lineTo(-45 + i * 18, y + (i % 2 ? -8 : 8)); c.stroke(); } },
    () => { c.beginPath(); c.ellipse(-6, 0, 36, 15, 0, 0, 7); c.fill(); c.beginPath(); c.moveTo(24, 0); c.lineTo(50, -18); c.lineTo(50, 18); c.fill(); },
    () => { c.beginPath(); c.ellipse(0, 0, 42, 20, 0, 0, 7); c.stroke(); c.beginPath(); c.arc(0, 0, 11, 0, 7); c.fill(); c.beginPath(); c.moveTo(-6, 20); c.lineTo(-16, 46); c.stroke(); },
    () => { c.beginPath(); c.arc(0, -24, 17, 0, 7); c.stroke(); c.fillRect(-4, -8, 8, 50); c.fillRect(-26, 2, 52, 9); },
    () => { c.beginPath(); c.moveTo(-45, 30); c.lineTo(0, -38); c.lineTo(45, 30); c.fill(); },
  ];
  for (let i = 0; i < 9; i++) { c.save(); c.translate(w / 2, 70 + i * 112); draw[(i * 5 + 0) % 6](); c.restore(); }
  c.strokeRect(38, 10, w - 76, h - 20);
}) }));
const NEEDLES = [
  () => needleShape(0xd9dee4),
  () => { const g = group(); rod(g, plain(0x3fa7a0, 0.35), [0, 0, 0], [0, 0.95, 0], 0.006, 0.026); put(g, ROUND, plain(0xd94a5b), [0, 0.97, 0], [0.065]); return g; },
  () => { const g = group(); rod(g, metal(0xe0b23f), [0, 0, 0], [0, 0.25, 0], 0.004, 0.03); put(g, SOFT, plain(0x2b2d33), [0, 0.36, 0], [0.15, 0.3, 0.13]); rod(g, metal(), [0, 0.5, 0], [0.28, 0.95, 0], 0.035); return g; },
  () => { const g = group(); for (const [s, color] of [[-1, 0xd33a2f], [1, 0xe8ecef]]) put(g, new THREE.ConeGeometry(1, 1, 4), metal(color, 0.35), [0, 0.5 - s * 0.23, 0], [0.1, 0.46, 0.03], [s < 0 ? 0 : PI, 0, 0]); put(g, TUBE, metal(0xe0b23f), [0, 0.5, 0], [0.05, 0.08, 0.05], [PI / 2, 0, 0]); return g; },
  () => { const g = group(); for (const s of [-1, 1]) rod(g, plain(0x4f9a4c), [0, 0.08, 0], [s * 0.1, 0.95, 0], 0.024, 0.005); rod(g, plain(0x7a5433), [0, 0, 0], [0, 0.13, 0], 0.035); return g; },
  () => { const g = group(), c = [0xe8d9bb, 0x7d624b, 0xe8d9bb, 0x5b4636]; for (let i = 0; i < 4; i++) rod(g, plain(c[i]), [0, i * 0.24, 0], [0, (i + 1) * 0.24, 0], 0.045 - i * 0.011, 0.045 - (i + 1) * 0.011 + 0.0005); return g; },
  () => { const g = group(); rod(g, lamp(0xff4a2e, 0.5), [0, 0.1, 0], [0, 0.98, 0], 0.045, 0.006); put(g, TUBE, metal(0x555b63), [0, 0.12, 0], [0.11, 0.06, 0.11], [PI / 2, 0, 0]); put(g, ROUND, metal(0xe0b23f), [0, 0.12, 0.04], [0.05]); return g; },
  () => {
    const g = group(), side = new THREE.CylinderGeometry(0.72, 1.08, 18.6, 4, 1, true).toNonIndexed(), uv = side.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * 4);
    side.computeVertexNormals();
    const map = glyphs();
    map.map.wrapS = THREE.RepeatWrapping;
    put(g, side, map, [0, 10.4, 0], [1.35, 1, 1.35], [0, PI / 4, 0]);
    put(g, new THREE.ConeGeometry(0.72, 1.3, 4), metal(0xf0c24b, 0.25), [0, 20.35, 0], [1.35, 1, 1.35], [0, PI / 4, 0]);
    put(g, BOX, plain(0xc99a72), [0, 0.55, 0], [2.9, 1.1, 2.9]);
    return g;
  },
];

// ---- things to find, about half a metre ----
const FINDS = {
  sock: g => { rod(g, fur(0x4f8fd0), [0, 0.2, 0], [0, 0.5, 0], 0.09); put(g, PILL, fur(0x4f8fd0), [0, 0.12, 0.1], [0.18, 0.16, 0.18], [PI / 2 - 0.2, 0, 0]); for (const y of [0.3, 0.42]) put(g, TUBE, fur(0xf7e7c4), [0, y, 0], [0.094, 0.05, 0.094]); put(g, ROUND, fur(0xe0574a), [0, 0.1, 0.22], [0.093]); },
  penny: g => { put(g, TUBE, metal(0xd08a4a), [0, 0.25, 0], [0.24, 0.05, 0.24], [PI / 2, 0, 0]); put(g, RING, metal(0xe5a566), [0, 0.25, 0.02], [0.21, 0.21, 0.1]); put(g, SPIKE, metal(0xe5a566), [0, 0.25, 0.03], [0.1, 0.18, 0.02]); },
  button: g => { put(g, TUBE, plain(0x2c5fa8, 0.25), [0, 0.25, 0], [0.24, 0.06, 0.24], [PI / 2, 0, 0]); put(g, RING, plain(0x3c77c8, 0.25), [0, 0.25, 0.02], [0.21, 0.21, 0.25]); for (const [x, y] of [[-1, -1], [1, 1], [-1, 1], [1, -1]]) put(g, TUBE, plain(0x14233c), [x * 0.06, 0.25 + y * 0.06, 0.01], [0.03, 0.06, 0.03], [PI / 2, 0, 0]); },
  remote: g => { put(g, SOFT, plain(0x2b2d33), [0, 0.28, 0], [0.2, 0.55, 0.08]); for (let i = 0; i < 12; i++) put(g, ROUND, plain(i ? [0xe8e3d8, 0x58a65c, 0xe3b33a][i % 3] : 0xdd3b30), [(i % 3 - 1) * 0.055, 0.46 - Math.floor(i / 3) * 0.09, 0.04], [0.02, 0.02, 0.014]); },
  yarn: g => { put(g, ROUND, fur(0xd9577b), [0, 0.24, 0], [0.22]); for (let i = 0; i < 9; i++) put(g, RING, fur(i % 2 ? 0xe87795 : 0xc24468), [0, 0.24, 0], [0.222, 0.222, 0.12], [i * 0.7, i * 1.1, 0]); },
  biscuit: g => { const shape = new THREE.Shape(); shape.absarc(0, 0, 0.25, 0.35, PI + 0.1); for (let i = 1; i < 7; i++) shape.lineTo(-0.25 + i * 0.07, i % 2 ? 0.05 : -0.03); put(g, new THREE.ExtrudeGeometry(shape, { depth: 0.07, bevelSize: 0.01, bevelThickness: 0.01 }), fur(0xd7a05a), [0, 0.1, 0]); for (const [x, y] of [[-0.1, 0.08], [0.06, 0.15], [-0.02, 0.19], [0.13, 0.08]]) put(g, ROUND, plain(0x4a2c1c), [x, 0.1 + y, 0.08], [0.03]); },
  bell: g => { put(g, new THREE.CylinderGeometry(0.13, 0.22, 0.34, 4), metal(0xd6a23c), [0, 0.25, 0], [1, 1, 0.75], [0, PI / 4, 0]); put(g, RING, metal(0xa97c28), [0, 0.46, 0], [0.07, 0.07, 0.1]); put(g, ROUND, plain(0x4a3a24), [0, 0.07, 0], [0.05]); },
  disco: g => { const m = material('disco', () => standard({ color: 0xe6ecf5, metalness: 1, roughness: 0.12, flatShading: true })); put(g, new THREE.SphereGeometry(0.25, 14, 10), m, [0, 0.26, 0]); rod(g, plain(0x333333), [0, 0.5, 0], [0, 0.62, 0], 0.015); },
  banana: g => { const c = new THREE.CatmullRomCurve3([[-0.2, 0.42], [-0.14, 0.2], [0.05, 0.1], [0.26, 0.17]].map(([x, y]) => new THREE.Vector3(x, y, 0))); put(g, new THREE.TubeGeometry(c, 16, 0.07, 6), plain(0xf5cf3a), []); rod(g, plain(0x6b4d22), [-0.2, 0.41, 0], [-0.21, 0.52, 0], 0.03); put(g, ROUND, plain(0x6b4d22), [0.26, 0.17, 0], [0.065]); },
  bottle: g => { g.add(lathe([[0, 0], [0.12, 0], [0.13, 0.04], [0.13, 0.3], [0.045, 0.42], [0.045, 0.53], [0, 0.53]], glassy(0x6fb98f, 0.5))); rod(g, plain(0xf6ecd2), [0.02, 0.05, 0], [-0.03, 0.34, 0], 0.05); rod(g, timber(0xc49a68), [0, 0.5, 0], [0, 0.6, 0], 0.045); },
  rubberduck: g => { put(g, ROUND, plain(0xffd23e, 0.3), [0, 0.18, 0], [0.19, 0.16, 0.24]); put(g, ROUND, plain(0xffd23e, 0.3), [0, 0.42, 0.1], [0.13]); put(g, ROUND, plain(0xf0812c, 0.3), [0, 0.4, 0.24], [0.06, 0.025, 0.07]); put(g, SPIKE, plain(0xffd23e, 0.3), [0, 0.27, -0.24], [0.08, 0.16, 0.06], [-0.9, 0, 0]); eyes(g, 0.06, 0.46, 0.2, 0.018); },
  map: g => { put(g, BOX, plain(0xecd9a8), [0, 0.28, 0], [0.5, 0.36, 0.012]); for (const s of [-1, 1]) put(g, TUBE, plain(0xdcc389), [s * 0.25, 0.28, 0], [0.03, 0.4, 0.03]); for (const a of [-1, 1]) put(g, BOX, plain(0xc43328), [0.1, 0.3, 0.01], [0.12, 0.025, 0.01], [0, 0, a * 0.8]); for (let i = 0; i < 5; i++) put(g, BOX, plain(0x7a5a30), [-0.18 + i * 0.05, 0.18 + Math.sin(i) * 0.03, 0.01], [0.03, 0.012, 0.01], [0, 0, 0.5]); },
  bauble: g => { put(g, ROUND, metal(0xd83a3a, 0.12), [0, 0.23, 0], [0.22]); put(g, TUBE, metal(0xe7bd4b), [0, 0.46, 0], [0.06, 0.07, 0.06]); put(g, RING, metal(0xe7bd4b), [0, 0.53, 0], [0.035, 0.035, 0.05]); put(g, RING, metal(0xf3e3b0), [0, 0.23, 0], [0.215, 0.215, 0.12], [PI / 2, 0, 0]); },
  cane: g => { for (let i = 0; i < 9; i++) rod(g, plain(i % 2 ? 0xdb2f35 : 0xffffff, 0.25), [0, i * 0.045, 0], [0, (i + 1) * 0.045, 0], 0.035); for (let i = 0; i < 8; i++) put(g, TUBE, plain(i % 2 ? 0xffffff : 0xdb2f35, 0.25), [0.1 - Math.cos(i * 0.42 + 0.15) * 0.1, 0.42 + Math.sin(i * 0.42 + 0.15) * 0.1, 0], [0.035, 0.05, 0.035], [0, 0, -i * 0.42]); },
  cone: g => { for (let j = 0; j < 7; j++) for (let i = 0; i < 8; i++) { const a = (i + j / 2) / 8 * 2 * PI, r = 0.15 * Math.sin((j + 1.6) / 8.5 * PI); put(g, ROUND, timber(j % 2 ? 0x8a5c34 : 0xa5713f), [Math.cos(a) * r, 0.06 + j * 0.06, Math.sin(a) * r], [0.055, 0.03, 0.055], [Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5]); } },
  balloon: g => { put(g, ROUND, plain(0xe23b4e, 0.15), [0, 0.5, 0], [0.19, 0.23, 0.19]); put(g, SPIKE, plain(0xe23b4e, 0.15), [0, 0.26, 0], [0.04, 0.06, 0.04]); rod(g, plain(0xf2ead8), [0, 0, 0], [0, 0.25, 0], 0.007); },
  apple: g => { for (const a of [0, 1, 2, 3, 4]) put(g, ROUND, plain(0xcf2f2b, 0.25), [Math.cos(a * 1.257) * 0.07, 0.2, Math.sin(a * 1.257) * 0.07], [0.15, 0.18, 0.15]); rod(g, timber(0x6b4a2e), [0, 0.32, 0], [0.03, 0.47, 0], 0.014); put(g, ROUND, plain(0x5a9a3c), [0.1, 0.43, 0], [0.08, 0.012, 0.04], [0, 0, 0.4]); },
  umbrella: g => { for (let i = 0; i < 8; i++) { const s = new THREE.SphereGeometry(0.34, 6, 8, i * PI / 4, PI / 4, 0, PI / 2.3); put(g, s, material(`brolly${i % 2}`, () => standard({ color: i % 2 ? 0xf4ead5 : 0x2f79b8, side: THREE.DoubleSide, roughness: 0.6 })), [0, 0.25, 0]); } rod(g, timber(0x8a5c34), [0, 0, 0], [0, 0.64, 0], 0.014); put(g, RING, timber(0x8a5c34), [0.04, 0.0, 0], [0.04, 0.04, 0.08]); },
  helmet: g => { put(g, ROUND, plain(0xf4f4f2, 0.25), [0, 0.28, 0], [0.24]); put(g, ROUND, metal(0xe2a93b, 0.08), [0, 0.3, 0.09], [0.18, 0.15, 0.17]); put(g, TUBE, metal(), [0, 0.06, 0], [0.19, 0.06, 0.19]); rod(g, plain(0xd83a3a), [0.24, 0.28, 0], [0.27, 0.56, 0], 0.012); put(g, ROUND, plain(0xd83a3a), [0.27, 0.57, 0], [0.03]); },
  moonrock: g => { put(g, new THREE.DodecahedronGeometry(0.24, 1), fur(0xb9b8b0), [0, 0.23, 0], [1.1, 0.9, 1]); for (const [x, y, z, r] of [[0.1, 0.34, 0.16, 0.06], [-0.13, 0.27, 0.17, 0.045], [0.02, 0.15, 0.22, 0.05]]) put(g, ROUND, fur(0x85847e), [x, y, z], [r, r, r * 0.5]); },
  alien: g => { put(g, PILL, fur(0x7cc255), [0, 0.16, 0], [0.18, 0.15, 0.16]); put(g, ROUND, fur(0x7cc255), [0, 0.42, 0], [0.2, 0.16, 0.16]); for (const s of [-1, 1]) { put(g, ROUND, plain(BLACK, 0.05), [s * 0.08, 0.42, 0.13], [0.055, 0.075, 0.04], [0, 0, s * 0.5]); rod(g, fur(0x7cc255), [s * 0.07, 0.55, 0], [s * 0.12, 0.68, 0], 0.01); put(g, ROUND, lamp(0xf5e04a), [s * 0.12, 0.69, 0], [0.03]); put(g, PILL, fur(0x7cc255), [s * 0.14, 0.2, 0.02], [0.06, 0.1, 0.06], [0, 0, s * 0.7]); } },
  bandage: g => { for (let i = 0; i < 6; i++) put(g, RING, plain(0xf0e5cc), [0, 0.07 + i * 0.045, 0], [0.16 - (i % 2) * 0.01, 0.16, 0.25], [PI / 2, 0, 0]); put(g, TUBE, plain(0xe2d3b2), [0, 0.18, 0], [0.13, 0.27, 0.13]); put(g, BOX, plain(0xf0e5cc), [0.17, 0.03, 0.2], [0.09, 0.012, 0.4], [0, 0.4, 0]); },
  scarab: g => { const gold = metal(0xf0c24b, 0.2), blue = metal(0x2f86b8, 0.25); put(g, ROUND, blue, [0, 0.14, -0.03], [0.18, 0.12, 0.23]); put(g, ROUND, gold, [0, 0.14, 0.2], [0.12, 0.09, 0.09]); put(g, BOX, gold, [0, 0.25, -0.05], [0.015, 0.03, 0.36]); for (const s of [-1, 1]) for (const z of [-0.15, 0, 0.15]) rod(g, gold, [s * 0.14, 0.12, z], [s * 0.3, 0.01, z * 1.5], 0.016); },
  pyramid: g => { for (let i = 0; i < 6; i++) put(g, BOX, timber(0xf0cf8a), [0, 0.04 + i * 0.075, 0], [0.52 - i * 0.085, 0.07, 0.52 - i * 0.085]); },
};
const egg = () => { const g = group(); put(g, ROUND, metal(0xffc83a, 0.16), [0, 0.2, 0], [0.16, 0.21, 0.16]); return g; };
const findModel = id => { const g = group(); FINDS[id](g); return bake(g); };
const needleModel = n => bake(NEEDLES[n]());

// ---- tools ----
const SLEEVE = 0x3f6f9f, SKIN = 0xe9b48d, GLOVE = 0xd08b3a;
function hand(parent, [x, y, z], side = 1, turn = [0, 0, 0]) {
  const h = group(), glove = fur(GLOVE);
  h.position.set(x, y, z);
  h.rotation.set(...turn);
  put(h, ROUND, glove, [0, 0, 0], [0.055, 0.042, 0.065]);
  for (let i = 0; i < 4; i++) put(h, PILL, glove, [(i - 1.5) * 0.026, -0.008 - Math.abs(i - 1.5) * 0.003, -0.075], [0.026, 0.032, 0.026], [PI / 2 + 0.35, 0, 0]);
  put(h, PILL, glove, [-side * 0.062, -0.005, -0.02], [0.028, 0.026, 0.028], [PI / 2, 0, side * 0.7]);
  rod(h, fur(SLEEVE), [0, 0, 0.055], [side * 0.05, -0.09, 0.42], 0.05, 0.075);
  put(h, TUBE, fur(0xf0e2c4), [0, -0.004, 0.065], [0.055, 0.035, 0.055], [PI / 2, 0, 0]);
  parent.add(h);
}
const TOOL_MODELS = [
  g => { hand(g, [0.1, 0, -0.1], 1, [0.1, 0.25, -0.3]); hand(g, [-0.38, 0, -0.1], -1, [0.1, -0.25, 0.3]); },
  g => { rod(g, timber(0xc69352), [0, -0.05, 0.25], [0, 0.03, -0.95], 0.016); put(g, BOX, plain(0xc43a2c), [0, 0.03, -0.96], [0.42, 0.03, 0.03]); for (let i = 0; i < 9; i++) rod(g, metal(), [-0.2 + i * 0.05, 0.03, -0.97], [-0.2 + i * 0.05, -0.07, -1.01], 0.007); hand(g, [0, -0.03, 0.05], 1, [0, 0, 0.3]); hand(g, [0, 0, -0.38], -1, [0, 0, -0.4]); },
  g => { rod(g, timber(0xb98243), [0, -0.05, 0.25], [0, 0.03, -0.75], 0.018); put(g, BOX, metal(0x7d858d), [0, 0.03, -0.76], [0.25, 0.025, 0.03]); for (const x of [-0.12, -0.04, 0.04, 0.12]) rod(g, metal(0x9aa2aa), [x, 0.03, -0.76], [x * 1.05, 0.06, -1.15], 0.009, 0.003); hand(g, [0, -0.03, 0.05], 1, [0, 0, 0.3]); hand(g, [0, 0, -0.38], -1, [0, 0, -0.4]); },
  g => { rod(g, plain(0x2b2d33), [0, 0, 0.1], [0, 0, -0.5], 0.05); rod(g, plain(0x2b2d33), [0, 0, -0.5], [0, 0, -0.75], 0.05, 0.075); put(g, SOFT, plain(0xf07d24, 0.35), [0, 0, 0.1], [0.19, 0.2, 0.3]); put(g, RING, plain(0x2b2d33), [0, 0.13, 0.1], [0.07, 0.05, 0.09], [0, PI / 2, 0]); hand(g, [0, 0.16, 0.12], 1); },
  g => { rod(g, metal(), [0, -0.05, 0.2], [0, 0, -0.65], 0.028); put(g, SOFT, plain(0xb02f4f, 0.3), [0, 0, -0.72], [0.38, 0.08, 0.16]); put(g, RING, plain(0x3a3d44), [0.02, -0.13, 0.28], [0.13, 0.13, 0.2], [0, PI / 2, 0]); hand(g, [0, -0.02, 0], 1, [0, 0, 0.2]); put(g, ROUND, plain(0xb02f4f, 0.3), [0.25, -0.22, 0.2], [0.17]); },
  g => { rod(g, metal(0xd9dde2, 0.2), [0, 0, 0.25], [0, 0, -0.5], 0.14, 0.17); put(g, RING, plain(0xd83a2d, 0.3), [0, 0, -0.5], [0.165, 0.165, 0.2]); for (let i = 0; i < 9; i++) put(g, BOX, metal(0x59616a), [Math.cos(i * 0.698) * 0.075, Math.sin(i * 0.698) * 0.075, -0.485], [0.14, 0.03, 0.008], [0.5, 0, i * 0.698]); put(g, SPIKE, metal(0x30353b), [0, 0, -0.5], [0.04, 0.09, 0.04], [-PI / 2, 0, 0]); rod(g, lamp(0xff8a2c, 1.4), [0, 0, 0.25], [0, 0, 0.3], 0.1); hand(g, [0.05, 0.17, 0], 1); },
  g => { const jar = group(); jar.add(lathe([[0, 0], [0.12, 0], [0.13, 0.03], [0.13, 0.26], [0.09, 0.32], [0.09, 0.35]], glassy(0xcfeaf5, 0.4))); for (let i = 0; i < 6; i++) put(jar, RING, lamp(0x8fb6c9, 0.25), [Math.sin(i * 2) * 0.012, 0.04 + i * 0.045, 0], [0.018 + i * 0.014, 0.018 + i * 0.014, 0.05], [PI / 2, 0, 0]); jar.rotation.x = -1; jar.position.set(-0.02, 0.0, -0.22); g.add(jar); hand(g, [0.05, -0.08, -0.15], 1, [0.2, 0, -0.5]); },
  g => { rod(g, plain(0xf4f4f2, 0.25), [0, 0, 0.2], [0, 0, -0.35], 0.085, 0.06); put(g, ROUND, plain(0x57b947, 0.25), [0, 0, 0.18], [0.12]); for (let i = 0; i < 3; i++) put(g, RING, lamp(0x76f05a, 1), [0, 0, -0.38 - i * 0.07], [0.15 - i * 0.04, 0.15 - i * 0.04, 0.1]); put(g, ROUND, lamp(0xb6ff8a, 1.6), [0, 0, -0.56], [0.03]); hand(g, [0.02, -0.11, 0.08], 1, [0.1, 0, -0.1]); },
];
const toolModel = n => { const g = group(); TOOL_MODELS[n](g); return bake(g); };

// ---- pictures for the shop that are not things in the game ----
const PICTURES = {
  grease: () => { const g = group(); g.add(lathe([[0, 0], [0.2, 0], [0.2, 0.28], [0.05, 0.4], [0.05, 0.46], [0, 0.46]], plain(0x3c8f55, 0.3))); rod(g, metal(0xe7bd4b), [0, 0.44, 0], [0.22, 0.62, 0], 0.03, 0.01); return g; },
  wide: () => { const g = group(); hand(g, [0, 0.3, 0], 1, [1, 0.4, 0]); return g; },
  boots: () => { const g = group(); for (const x of [-0.16, 0.16]) { rod(g, plain(0xe2b72e, 0.25), [x, 0.16, 0], [x, 0.5, 0], 0.1); put(g, PILL, plain(0xe2b72e, 0.25), [x, 0.15, 0.1], [0.2, 0.18, 0.18], [PI / 2, 0, 0]); for (const y of [0, 0.04, 0.08]) put(g, RING, metal(), [x, y - 0.06, 0.05], [0.09, 0.09, 0.08], [PI / 2, 0, 0]); } return g; },
  pepper: () => { const g = group(); g.add(lathe([[0, 0], [0.16, 0], [0.16, 0.06], [0.09, 0.2], [0.13, 0.34], [0.08, 0.42], [0, 0.42]], timber(0x9c5a2e))); put(g, ROUND, metal(), [0, 0.47, 0], [0.07]); return g; },
  nose: () => { const g = group(); put(g, TUBE, fur(0xd94a5b), [0, 0.2, 0], [0.19, 0.24, 0.19], [PI / 2, 0, 0]); put(g, TUBE, fur(0xf7e7c4), [0, 0.2, 0.05], [0.195, 0.05, 0.195], [PI / 2, 0, 0]); put(g, TUBE, plain(0xe58d88), [0, 0.2, 0.09], [0.16, 0.12, 0.13], [PI / 2, 0, 0]); for (const a of [-1, 1]) put(g, ROUND, plain(0x8f4a4a), [a * 0.06, 0.2, 0.155], [0.03, 0.045, 0.012]); return g; },
  baler: () => balerModel(),
  egg,
  straw: () => lastStraw(),
};
const lastStraw = () => { const g = group(); rod(g, lamp(0xffc93a, 0.35), [0, 0, 0], [0.05, 0.5, 0], 0.022); rod(g, lamp(0xffc93a, 0.35), [0.05, 0.5, 0], [0.2, 0.9, 0.04], 0.022, 0.014); return g; };

// ---- the farm ----
const BALE = new RoundedBoxGeometry(1.35, 0.75, 0.75, 2, 0.06);
const balePaint = once(() => standard({ map: strawMap(), bumpMap: strawMap(), bumpScale: 2, roughness: 0.85 }));
function balerModel() {
  const g = group(), red = plain(0xc23a2c, 0.4), dark = plain(0x3a3d42);
  put(g, SOFT, red, [0, 0.95, 0], [1.3, 1, 1.9]);
  put(g, new THREE.CylinderGeometry(0.95, 0.5, 0.6, 4, 1, true), material('hopper', () => standard({ color: 0xe2b43c, side: THREE.DoubleSide, roughness: 0.5 })), [0, 1.72, 0], [1, 1, 1], [0, PI / 4, 0]);
  for (const s of [-1, 1]) for (const z of [-0.6, 0.6]) { put(g, TUBE, dark, [s * 0.72, 0.38, z], [0.38, 0.18, 0.38], [0, 0, PI / 2]); put(g, TUBE, plain(0xe2b43c), [s * 0.82, 0.38, z], [0.17, 0.04, 0.17], [0, 0, PI / 2]); }
  put(g, BOX, dark, [0, 0.85, -1.05], [0.95, 0.65, 0.4]);
  rod(g, metal(0x555b63), [0.45, 1.4, 0.7], [0.45, 2.2, 0.7], 0.06);
  return bake(g);
}
function barnHouse(w, h, d, { open = 0.45 } = {}) {
  const g = group(), red = planks(0xb2402f, w / 2, 1), t = 0.25, side = planks(0xb2402f, d / 2, 1), white = plain(0xf2eadb), top = h * 0.62;
  const gable = new THREE.Shape([[-w / 2, h], [w / 2, h], [w * 0.3, h + top * 0.62], [0, h + top], [-w * 0.3, h + top * 0.62]].map(([x, y]) => new THREE.Vector2(x, y)));
  put(g, BOX, red, [0, h / 2, -d / 2], [w, h, t]);
  const door = w * open;
  for (const s of [-1, 1]) {
    put(g, BOX, side, [s * w / 2, h / 2, 0], [d, h, t], [0, PI / 2, 0]);
    put(g, BOX, red, [s * (w / 4 + door / 4), h / 2, d / 2], [(w - door) / 2, h, t]);
    put(g, BOX, white, [s * door / 2, h * 0.44, d / 2 + 0.05], [0.25, h * 0.88, t + 0.08]);
    put(g, BOX, white, [s * w / 2, h / 2, d / 2], [0.3, h, 0.35]);
    put(g, new THREE.ExtrudeGeometry(gable, { depth: t, bevelEnabled: false }), plain(0xb2402f), [0, 0, s * d / 2 - t / 2]);
    const slab = (x0, y0, x1, y1) => { const long = Math.hypot(x1 - x0, y1 - y0) + 0.15; put(g, BOX, planks(0x6b6258, d / 3, 1), [s * (x0 + x1) / 2, (y0 + y1) / 2, 0], [long, 0.2, d + 1], [0, 0, s * Math.atan2(y1 - y0, x1 - x0)]); };
    slab(w / 2 + 0.3, h - 0.2, w * 0.3, h + top * 0.66);
    slab(w * 0.3, h + top * 0.66, 0, h + top + 0.05);
  }
  put(g, BOX, red, [0, h * 0.94, d / 2], [door, h * 0.12, t]);
  put(g, BOX, white, [0, h * 0.88, d / 2 + 0.05], [door, 0.25, t + 0.08]);
  return g;
}
function silo() {
  const g = group();
  put(g, TUBE, metal(0xc3c8cb, 0.55), [0, 5, 0], [2, 10, 2]);
  for (let i = 1; i < 8; i++) put(g, RING, metal(0x9aa0a5, 0.5), [0, i * 1.25, 0], [2, 2, 0.5], [PI / 2, 0, 0]);
  put(g, ROUND, plain(0xb2402f), [0, 10, 0], [2.05, 1.5, 2.05]);
  return g;
}
function windmill() {
  const g = group(), arms = group();
  put(g, TAPER, plain(0xf3ead6), [0, 4.5, 0], [2.6, 9, 2.6]);
  put(g, SPIKE, planks(0x6b4a3a), [0, 10, 0], [2.3, 2, 2.3]);
  put(g, SOFT, planks(0x7a4b30), [0, 1.2, 2.45], [1.3, 2.4, 0.3]);
  for (const y of [4, 6.5]) put(g, SOFT, plain(0x3c5568, 0.2), [0, y, 2.45 - y * 0.09], [0.7, 0.9, 0.3]);
  bake(g);
  arms.position.set(0, 8.6, 2.4);
  for (let i = 0; i < 4; i++) { const a = group(); a.rotation.z = i * PI / 2; put(a, BOX, timber(0x8a6440), [0, 2.9, 0], [0.16, 5.8, 0.12]); put(a, BOX, plain(0xfaf3e2), [0.5, 3.6, 0], [0.9, 4, 0.04]); arms.add(a); }
  put(arms, ROUND, plain(0xb2402f), [0, 0, 0.1], [0.4]);
  bake(arms);
  g.add(arms);
  g.userData.arms = arms;
  return g;
}
function tractor() {
  const g = group(), green = plain(0x2f7d46, 0.35), tyre = plain(0x25272a, 0.9), rim = plain(0xf0c337, 0.4);
  put(g, SOFT, green, [0, 1.25, 0.9], [0.9, 0.8, 1.9]);
  put(g, SOFT, green, [0, 1.1, -0.5], [1.2, 0.6, 1.2]);
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 0.1], [1, 0.1]]) put(g, BOX, green, [x * 0.55, 2.1, z], [0.08, 1.5, 0.08]);
  put(g, SOFT, green, [0, 2.9, -0.45], [1.5, 0.12, 1.6]);
  for (const s of [-1, 1]) { put(g, TUBE, tyre, [s * 0.9, 0.95, -0.6], [0.95, 0.45, 0.95], [0, 0, PI / 2]); put(g, TUBE, rim, [s * 1.1, 0.95, -0.6], [0.5, 0.1, 0.5], [0, 0, PI / 2]); put(g, TUBE, tyre, [s * 0.65, 0.5, 1.4], [0.5, 0.28, 0.5], [0, 0, PI / 2]); put(g, TUBE, rim, [s * 0.77, 0.5, 1.4], [0.25, 0.08, 0.25], [0, 0, PI / 2]); put(g, ROUND, lamp(0xfff0b8, 0.5), [s * 0.28, 1.35, 1.86], [0.12, 0.12, 0.05]); }
  rod(g, metal(0x3a3d42), [0.25, 1.6, 1.2], [0.25, 2.5, 1.2], 0.05);
  return g;
}
function rocket() {
  const g = group();
  g.add(lathe([[0, 15], [0.7, 13.6], [1.5, 11], [1.9, 8], [1.9, 4.5], [1.35, 1.8], [0, 1.8]], plain(0xf6f3ec, 0.25), 36));
  g.add(lathe([[0, 15.05], [0.72, 13.6], [1.2, 12.1], [0, 12.1]], plain(0xd83a2d, 0.3), 36));
  for (let i = 0; i < 3; i++) { const f = group(); f.rotation.y = i * 2 * PI / 3 + 0.5; const s = new THREE.Shape([[0, 0], [2.6, -3.6], [2.6, -5], [1.1, -3.4], [0, -2.6]].map(([x, y]) => new THREE.Vector2(x, y))); put(f, new THREE.ExtrudeGeometry(s, { depth: 0.25, bevelEnabled: false }), plain(0xd83a2d, 0.3), [1.4, 5, -0.12]); g.add(f); }
  put(g, RING, metal(0xe0b23f), [0, 9, 1.82], [0.72, 0.72, 0.8]);
  put(g, ROUND, plain(0x2b4a66, 0.08), [0, 9, 1.72], [0.66, 0.66, 0.2]);
  put(g, TAPER, metal(0x555b63), [0, 1.4, 0], [1, 1, 1]);
  return bake(g);
}
function gramophone() {
  const g = group();
  put(g, SOFT, timber(0x8a5230), [0, 0.75, 0], [0.95, 0.35, 0.95]);
  put(g, TUBE, plain(0x1d1d20, 0.25), [0, 0.95, 0], [0.42, 0.03, 0.42]);
  put(g, TUBE, plain(0xd94a35), [0, 0.96, 0], [0.13, 0.03, 0.13]);
  put(g, TUBE, timber(0x6b4a2e), [0, 0.3, 0], [0.6, 0.6, 0.6]);
  const horn = lathe([[0.05, 0], [0.08, 0.5], [0.2, 0.85], [0.55, 1.1]], material('horn', () => standard({ color: 0xe7b93e, metalness: 0.9, roughness: 0.25, side: THREE.DoubleSide })));
  horn.position.set(-0.35, 0.95, -0.35);
  horn.rotation.set(0.75, 0.4, 0);
  g.add(horn);
  return g;
}
function boat() {
  const g = group(), hull = new THREE.Shape([[-1.6, 0.7], [1.9, 0.7], [1.2, 0], [-1.3, 0]].map(([x, y]) => new THREE.Vector2(x, y)));
  put(g, new THREE.ExtrudeGeometry(hull, { depth: 1, bevelSize: 0.12, bevelThickness: 0.15 }), timber(0xb0683a), [0, 0, -0.5]);
  rod(g, timber(0x8a6440), [0.1, 0.6, 0], [0.1, 3.4, 0], 0.06);
  const sail = new THREE.Shape([[0, 0], [0, 2.3], [-1.5, 0]].map(([x, y]) => new THREE.Vector2(x, y)));
  put(g, new THREE.ExtrudeGeometry(sail, { depth: 0.04, bevelEnabled: false }), plain(0xfaf3e2), [0, 1, 0]);
  return g;
}
const post = (g, x, z, h = 1.1) => put(g, BOX, timber(0x9c8364), [x, h / 2, z], [0.14, h, 0.14]);
// A fence round the edge of the place, with a gap for the view here and there.
function fence(r) {
  const g = group(), n = Math.max(12, Math.round(r * 2 * PI / 2.6));
  for (let i = 0; i < n; i++) {
    const a = i / n * 2 * PI, b = (i + 1) / n * 2 * PI, [x0, z0, x1, z1] = [Math.cos(a) * r, Math.sin(a) * r, Math.cos(b) * r, Math.sin(b) * r];
    post(g, x0, z0);
    for (const y of [0.45, 0.88]) put(g, BOX, timber(0xab9270), [(x0 + x1) / 2, y, (z0 + z1) / 2], [Math.hypot(x1 - x0, z1 - z0), 0.1, 0.05], [0, -Math.atan2(z1 - z0, x1 - x0), 0]);
  }
  return g;
}
// Many trees at once: [x, z, size]. Two kinds.
function forest(places, kind) {
  const shape = mergeGeometries(kind === 'fir'
    ? [part(ROD, 0x6b4a2e, [0, 0.6, 0], [0.2, 1.2, 0.2]), ...[0, 1, 2, 3].map(i => part(SPIKE, [0x2c5f38, 0x336b3e, 0x3a7745, 0x42824c][i], [0, 1.9 + i * 1.05, 0], [1.6 - i * 0.33, 1.9, 1.6 - i * 0.33]))]
    : [part(ROD, 0x7a5838, [0, 1, 0], [0.24, 2, 0.24]), ...[[0, 3.2, 0, 1.5], [0.9, 2.7, 0.3, 1], [-0.8, 2.8, -0.4, 1.1], [0.2, 2.6, -0.9, 1], [-0.1, 4, 0.2, 1]].map(([x, y, z, r], i) => part(BALL, [0x5c8f3c, 0x528436, 0x649944, 0x4d7c33, 0x74a84e][i], [x, y, z], [r, r * 0.9, r]))]);
  const mesh = new THREE.InstancedMesh(shape, material('forest', () => new THREE.MeshLambertMaterial({ vertexColors: true })), places.length), o = new THREE.Object3D();
  places.forEach(([x, z, s], i) => { o.position.set(x, 0, z); o.rotation.y = i * 2.4; o.scale.setScalar(s); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix); });
  mesh.castShadow = true;
  mesh.frustumCulled = false;
  return mesh;
}
