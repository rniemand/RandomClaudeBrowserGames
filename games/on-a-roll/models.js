// Everything that stands on the ground, from simple shapes joined into one mesh each. They stand on y = 0 and face +z.

const LOW = new THREE.SphereGeometry(1, 12, 9), DOME = new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2);
const RING = new THREE.TorusGeometry(1, 0.16, 8, 22), PRISM = new THREE.CylinderGeometry(1, 1, 1, 3), PEAK = new THREE.ConeGeometry(1, 1, 9, 5);
// Rough versions of a shape, for leaves, rock and cloud.
const rough = (shape, much, seed) => {
  const g = shape.clone(), p = g.attributes.position, { fraction } = dice(seed), seen = new Map();
  for (let i = 0; i < p.count; i++) {
    const key = [p.getX(i), p.getY(i), p.getZ(i)].map(v => v.toFixed(3)).join();
    if (!seen.has(key)) seen.set(key, 1 + (fraction() - 0.5) * much);
    const k = seen.get(key);
    p.setXYZ(i, p.getX(i) * k, p.getY(i) * (1 + (k - 1) * 0.6), p.getZ(i) * k);
  }
  g.computeVertexNormals();
  return g;
};
// Bumps upon bumps, as smooth as the shape is fine.
const lumpy = (shape, much, seed) => {
  const g = shape.clone(), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), wave = f => Math.sin(x * f + seed) * Math.sin(y * f * 1.1 + seed * 2.3) * Math.sin(z * f * 0.9 + seed * 3.1);
    const k = 1 + much * (wave(4.2) + wave(9) * 0.6 + wave(17) * 0.3);
    p.setXYZ(i, x * k, y * k, z * k);
  }
  g.computeVertexNormals();
  return g;
};
const LEAVES = [1, 2, 3].map(s => lumpy(new THREE.SphereGeometry(1, 24, 16), 0.3, s)), BUSH = [1, 2, 3].map(s => lumpy(LOW, 0.34, s)), PUFF = lumpy(new THREE.SphereGeometry(1, 18, 12), 0.2, 6);
const ROCK = [4, 5].map(s => rough(PEAK, 0.55, s)), CRAG = [7, 8].map(s => rough(new THREE.ConeGeometry(1, 1, 15, 8), 0.34, s));
// Gives a part another colour above some height, with a ragged edge.
const capped = (g, color, from) => {
  const p = g.attributes.position, { r, g: green, b } = new THREE.Color(color);
  for (let i = 0; i < p.count; i++) if (p.getY(i) + Math.sin(p.getX(i) * 23) * 0.05 + Math.sin(p.getZ(i) * 19) * 0.05 > from) g.attributes.color.setXYZ(i, r, green, b);
  return g;
};
// Darker below, as light hardly gets under leaves.
const shaded = (g, low, high) => {
  const p = g.attributes.position, c = g.attributes.color;
  for (let i = 0; i < p.count; i++) {
    const k = 0.55 + 0.6 * Math.max(0, Math.min(1, (p.getY(i) - low) / (high - low)));
    c.setXYZ(i, c.getX(i) * k, c.getY(i) * k, c.getZ(i) * k);
  }
  return g;
};
const SKIN = new THREE.MeshLambertMaterial({ vertexColors: true });
const join = parts => mergeGeometries(parts);
const T = Math.PI, Q = Math.PI / 2;

const tree = (x, z, h, w, green, seed = 0, leaves = BUSH) => [
  part(ROD, 0x5b4632, [x, h * 0.2, z], [w * 0.09, h * 0.42, w * 0.09]),
  ...[[0, 0.62, 0, 0.6, 0.35, 0], [0.24, 0.8, 0.12, 0.4, 0.23, 0x0a0c04], [-0.3, 0.52, 0.18, 0.4, 0.22, -0x0a0c06]].map(([dx, y, dz, r, up, tint], i) =>
    shaded(part(leaves[(seed + i) % 3], green + tint, [x + w * dx, h * y, z + w * dz], [w * r, h * up, w * r]), h * 0.3, h)),
];
// `across` turns it a quarter.
const house = (x, z, w, h, d, wall, roof, across = 0) => [
  part(BOX, wall, [x, h / 2, z], [w, h, d], [0, across ? Q : 0, 0]),
  part(PRISM, roof, [x, h + w * 0.24, z], [w * 0.68, d * 1.12, w * 0.5], [-Q, 0, across ? Q : 0]),
];
const THINGS = {
  daisy: () => join([[0, 0, 0.62, 1], [0.24, 0.12, 0.46, 0.8], [-0.22, 0.16, 0.4, 0.8], [0.06, -0.26, 0.5, 0.9]].flatMap(([x, z, h, s]) => [
    part(ROD, 0x5c8038, [x, h / 2, z], [0.018, h, 0.018]),
    ...[0, 1, 2, 3, 4, 5, 6].map(i => part(LOW, 0xf4f1e8, [x + Math.cos(i * 0.9) * 0.11 * s, h, z + Math.sin(i * 0.9) * 0.11 * s], [0.075 * s, 0.02, 0.05 * s], [0, -i * 0.9, 0])),
    part(LOW, 0xe6b32c, [x, h + 0.02, z], [0.065 * s, 0.045, 0.065 * s]),
  ])),
  mushroom: () => join([[0, 0, 1], [0.34, 0.16, 0.62], [-0.24, 0.26, 0.48]].flatMap(([x, z, s]) => [
    part(ROD, 0xe9e0cc, [x, 0.17 * s, z], [0.09 * s, 0.34 * s, 0.09 * s]),
    part(DOME, 0xb23a2c, [x, 0.3 * s, z], [0.3 * s, 0.24 * s, 0.3 * s]),
    ...[0, 1.3, 2.5, 3.9, 5.1].map(a => part(LOW, 0xf2ead9, [x + Math.cos(a) * 0.19 * s, 0.47 * s, z + Math.sin(a) * 0.19 * s], [0.045 * s, 0.03 * s, 0.045 * s])),
  ])),
  gnome: () => join([
    part(ROD, 0x3d5d86, [0, 0.27, 0], [0.24, 0.42, 0.22]), part(ROD, 0x2e2822, [0, 0.27, 0], [0.25, 0.07, 0.23]), part(BOX, 0xd3a53a, [0, 0.27, 0.23], [0.1, 0.08, 0.03]),
    part(LOW, 0x3a2c22, [-0.11, 0.05, 0.08], [0.11, 0.07, 0.17]), part(LOW, 0x3a2c22, [0.11, 0.05, 0.08], [0.11, 0.07, 0.17]),
    part(LOW, 0xd9a583, [0, 0.58, 0.02], [0.17, 0.17, 0.16]), part(LOW, 0xeeeae0, [0, 0.45, 0.11], [0.17, 0.22, 0.12]), part(LOW, 0xcf8f70, [0, 0.58, 0.19], [0.05, 0.045, 0.05]),
    part(SPIKE, 0xad352b, [0, 0.86, -0.02], [0.2, 0.46, 0.2], [-0.12, 0, 0]), part(LOW, 0x3d5d86, [-0.27, 0.32, 0.04], [0.08, 0.17, 0.09]), part(LOW, 0x3d5d86, [0.27, 0.32, 0.04], [0.08, 0.17, 0.09]),
  ]),
  oak: () => join(tree(0, 0, 1.75, 1.15, 0x56702f, 0, LEAVES)),
  sheep: () => join([
    ...[[-0.14, 0.2], [0.14, 0.2], [-0.14, -0.2], [0.14, -0.2]].map(([x, z]) => part(ROD, 0x37322e, [x, 0.12, z], [0.035, 0.24, 0.035])),
    part(PUFF, 0xe4dccb, [0, 0.4, 0], [0.27, 0.23, 0.38]), part(PUFF, 0xece5d6, [0, 0.45, -0.05], [0.25, 0.2, 0.33]),
    part(LOW, 0x3c3632, [0, 0.5, 0.42], [0.1, 0.11, 0.16], [0.4, 0, 0]), part(LOW, 0x3c3632, [-0.13, 0.55, 0.36], [0.07, 0.03, 0.04]), part(LOW, 0x3c3632, [0.13, 0.55, 0.36], [0.07, 0.03, 0.04]),
  ]),
  bale: () => join([part(ROD, 0xc7a552, [0, 0.42, 0], [0.42, 0.62, 0.42], [0, 0, Q]), ...[0.12, 0.22, 0.32].flatMap(r => [-0.315, 0.315].map(x => part(RING, 0x94752f, [x, 0.42, 0], [r, r, 0.05], [0, Q, 0])))]),
  cottage: () => join([
    ...house(0, 0, 0.8, 0.5, 1.1, 0xe0d5bd, 0x8c4a36), part(BOX, 0x8a5a46, [0.2, 0.86, -0.3], [0.13, 0.4, 0.13]), part(BOX, 0x4b5f4a, [0, 0.17, 0.555], [0.17, 0.34, 0.03]),
    part(BOX, 0x44586a, [-0.26, 0.28, 0.555], [0.14, 0.16, 0.03]), part(BOX, 0x44586a, [0.26, 0.28, 0.555], [0.14, 0.16, 0.03]), part(BOX, 0x44586a, [0.405, 0.28, 0.2], [0.03, 0.16, 0.18]), part(BOX, 0x44586a, [-0.405, 0.28, 0.2], [0.03, 0.16, 0.18]),
    ...tree(0.72, -0.45, 0.7, 0.5, 0x55702f, 1),
  ]),
  church: () => join([
    ...house(0, -0.35, 0.75, 0.62, 1.2, 0xb9ae9a, 0x59606a), part(BOX, 0xc2b8a4, [0, 0.62, 0.42], [0.46, 1.24, 0.46]), part(new THREE.ConeGeometry(1, 1, 4), 0x59606a, [0, 1.62, 0.42], [0.36, 0.8, 0.36], [0, T / 4, 0]),
    part(BOX, 0x5b4632, [0, 0.2, 0.655], [0.18, 0.38, 0.03]), part(BOX, 0x3d4752, [0, 0.94, 0.655], [0.13, 0.2, 0.03]), part(LOW, 0xd9ab3c, [0, 2.05, 0.42], [0.05, 0.05, 0.05]),
  ]),
  wood: () => join([[0, 0, 0.75, 0], [0.45, 0.2, 0.62, 1], [-0.42, 0.25, 0.6, 2], [0.15, -0.45, 0.66, 1], [-0.35, -0.3, 0.7, 0], [0.1, 0.5, 0.5, 2]].flatMap(([x, z, h, s]) => tree(x, z, h, 0.62, [0x46632a, 0x506c30, 0x3d5a2a][s], s))),
  barn: () => join([
    ...house(0, 0, 0.8, 0.5, 1.15, 0x96392c, 0x5d5751), part(BOX, 0xe6decd, [0, 0.2, 0.585], [0.36, 0.38, 0.02]), part(BOX, 0x7d2f25, [0, 0.19, 0.6], [0.3, 0.33, 0.02]),
    part(ROD, 0xb9bdbd, [0.68, 0.5, -0.25], [0.2, 1, 0.2]), part(DOME, 0x8d9496, [0.68, 1, -0.25], [0.2, 0.14, 0.2]),
  ]),
  windmill: () => join([
    part(new THREE.CylinderGeometry(0.62, 1, 1, 10), 0xe4dccb, [0, 0.55, 0], [0.38, 1.1, 0.38]), part(DOME, 0x5b4a3c, [0, 1.1, 0], [0.26, 0.2, 0.26]), part(BOX, 0x5b4632, [0, 0.18, 0.36], [0.16, 0.34, 0.05]),
    ...[0.5, 0.5 + Q, 0.5 + T, 0.5 + T + Q].map(a => part(BOX, 0xd8cdb4, [Math.sin(a) * 0.42, 1.12 + Math.cos(a) * 0.42, 0.34], [0.13, 0.78, 0.02], [0, 0, -a])), part(LOW, 0x5b4632, [0, 1.12, 0.33], [0.06, 0.06, 0.08]),
  ]),
  town: () => join(Array.from({ length: 13 }, (_, i) => {
    const a = i * 2.4, r = 0.2 * Math.sqrt(i) + 0.05;
    return house(Math.cos(a) * r, Math.sin(a) * r, 0.17, 0.1 + (i * 7 % 5) * 0.025, 0.22, [0xddd2ba, 0xcfc0a4, 0xe6dccb][i % 3], [0x91503b, 0x7c4636, 0x5f6266][i * 5 % 3], i % 2);
  }).flat().concat(part(BOX, 0xb9ae9a, [0, 0.24, 0], [0.1, 0.48, 0.1]), part(SPIKE, 0x59606a, [0, 0.62, 0], [0.09, 0.3, 0.09]))),
  castle: () => join([
    part(BOX, 0xa9a08e, [0, 0.22, 0], [0.8, 0.44, 0.8]), part(BOX, 0xb6ad9a, [0, 0.45, -0.1], [0.42, 0.9, 0.42]), part(new THREE.ConeGeometry(1, 1, 4), 0x7d4436, [0, 1.06, -0.1], [0.34, 0.34, 0.34], [0, T / 4, 0]), part(BOX, 0x4d3b2c, [0, 0.14, 0.405], [0.2, 0.28, 0.02]),
    ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].flatMap(([x, z]) => [part(ROD, 0xb6ad9a, [x * 0.4, 0.36, z * 0.4], [0.13, 0.72, 0.13]), part(SPIKE, 0x7d4436, [x * 0.4, 0.86, z * 0.4], [0.17, 0.3, 0.17])]),
  ]),
  mountain: () => join([[0, 0, 0.8, 1.15, 0], [0.55, 0.25, 0.5, 0.7, 1], [-0.5, 0.3, 0.52, 0.62, 1]].map(([x, z, r, h, s]) => capped(part(CRAG[s], 0x7f766a, [x, h / 2, z], [r, h, r], [0, x * 5, 0]), 0xeef1f4, h * 0.6))),
  city: () => join(Array.from({ length: 17 }, (_, i) => {
    const a = i * 2.4, r = 0.17 * Math.sqrt(i), h = 0.85 * Math.exp(-r * 1.7) * (0.5 + (i * 7 % 6) * 0.12) + 0.08;
    return part(BOX, [0xb4bcc2, 0x8f9ba5, 0xc9c3b6, 0x74838f][i * 3 % 4], [Math.cos(a) * r, h / 2, Math.sin(a) * r], [0.13, h, 0.13]);
  })),
  lighthouse: () => join([
    part(ROCK[1], 0x7f766a, [0, 0.08, 0], [0.4, 0.2, 0.4]), ...[0, 1, 2, 3].map(i => part(ROD, i % 2 ? 0xb03a2e : 0xeee8dc, [0, 0.27 + i * 0.22, 0], [0.18 - i * 0.022, 0.22, 0.18 - i * 0.022])),
    part(ROD, 0xf4dc8a, [0, 1.1, 0], [0.09, 0.16, 0.09]), part(DOME, 0x3b3f44, [0, 1.17, 0], [0.13, 0.11, 0.13]),
  ]),
  cloud: () => join([[0, 0.75, 0, 0.55], [0.55, 0.68, 0.05, 0.4], [-0.55, 0.68, 0, 0.42], [0.2, 0.9, 0.1, 0.4], [-0.25, 0.88, -0.05, 0.38]].map(([x, y, z, r]) => part(PUFF, 0xf6f8fa, [x, y, z], [r, r * 0.55, r * 0.8]))),
  volcano: () => join([part(rough(new THREE.CylinderGeometry(0.28, 1, 1, 12, 4), 0.3, 9), 0x6b5348, [0, 0.42, 0], [0.85, 0.84, 0.85]), part(ROD, 0xe8742a, [0, 0.83, 0], [0.2, 0.03, 0.2]), ...[[0, 1.05, 0.14], [0.1, 1.28, 0.2], [0.02, 1.56, 0.26]].map(([x, y, r]) => part(PUFF, 0xc9c4bf, [x, y, 0], [r, r * 0.8, r]))]),
  iceberg: () => join([part(ROCK[0], 0xe6f1f7, [0, 0.4, 0], [0.5, 0.8, 0.42]), part(ROCK[1], 0xcfe4ef, [0.38, 0.22, 0.12], [0.34, 0.44, 0.3])]),
  whale: () => join([
    part(LOW, 0x44617a, [0, 0.2, 0], [0.3, 0.27, 0.62]), part(LOW, 0xc9d4da, [0, 0.12, 0.1], [0.26, 0.2, 0.5]), part(LOW, 0x44617a, [0, 0.3, -0.62], [0.09, 0.08, 0.26], [0.5, 0, 0]),
    part(LOW, 0x44617a, [-0.17, 0.46, -0.84], [0.2, 0.03, 0.1], [0, 0.5, 0]), part(LOW, 0x44617a, [0.17, 0.46, -0.84], [0.2, 0.03, 0.1], [0, -0.5, 0]), part(LOW, 0x16202a, [-0.265, 0.22, 0.34], [0.025, 0.025, 0.025]), part(LOW, 0x16202a, [0.265, 0.22, 0.34], [0.025, 0.025, 0.025]),
    part(ROD, 0xdcebf2, [0, 0.6, 0.1], [0.025, 0.28, 0.025]), part(PUFF, 0xe8f2f6, [0, 0.76, 0.1], [0.15, 0.07, 0.12]),
  ]),
};

// ---- what pushes the roll. It works at the roll in front of it, so it stands behind z = 0. ----
const glove = (x, color, cuff, big = 1) => [
  part(LOW, color, [x, 0.66 * big, -0.1 * big], [0.17 * big, 0.11 * big, 0.2 * big], [0.5, 0, 0]),
  ...[-0.12, -0.04, 0.04, 0.12].map((d, i) => part(LOW, color, [x + d * big, 0.62 * big, (0.1 + (i === 1 || i === 2 ? 0.03 : 0)) * big], [0.038 * big, 0.05 * big, 0.13 * big], [0.9, 0, 0])),
  part(LOW, color, [x - Math.sign(x) * 0.18 * big, 0.62 * big, -0.02 * big], [0.05 * big, 0.05 * big, 0.12 * big], [0.6, -Math.sign(x) * 0.7, 0]),
  part(ROD, cuff, [x, 0.79 * big, -0.32 * big], [0.13 * big, 0.12 * big, 0.12 * big], [-1, 0, 0]),
  part(ROD, 0x46618a, [x * 1.08, 1.0 * big, -0.66 * big], [0.115 * big, 0.72 * big, 0.105 * big], [-1, 0, 0]),
];
const wheel = (x, z, r, w = 0.16) => [part(ROD, 0x26282a, [x, r, z], [r, w, r], [0, 0, Q]), part(ROD, 0xc9b458, [x, r, z], [r * 0.5, w * 1.1, r * 0.5], [0, 0, Q])];
const arms = (x, y, z, color) => [-x, x].map(s => part(BOX, color, [s, y, z / 2], [0.07, 0.08, Math.abs(z)]));
const MACHINES = [
  () => join([...glove(-0.36, 0xc99a58, 0x8a6236), ...glove(0.36, 0xc99a58, 0x8a6236)]),
  () => join([
    part(ROD, 0xc08a52, [0, 0.52, -0.16], [0.19, 1.3, 0.19], [0, 0, Q]), ...[-0.72, 0.72].flatMap(x => [part(ROD, 0x8c5a34, [x, 0.52, -0.16], [0.07, 0.3, 0.07], [0, 0, Q]), part(LOW, 0x8c5a34, [x * 1.2, 0.52, -0.16], [0.09, 0.08, 0.08])]),
    ...glove(-0.74, 0xe7e2d6, 0xb0483e).slice(0, 7), ...glove(0.74, 0xe7e2d6, 0xb0483e).slice(0, 7), ...[-1, 1].map(s => part(ROD, 0x9c6f8c, [s * 0.8, 0.96, -0.66], [0.12, 0.72, 0.11], [-1, 0, 0])),
  ]),
  () => join([
    ...arms(0.52, 0.42, -0.7, 0x3a3f42), part(BOX, 0x3f7a3c, [0, 0.62, -0.95], [0.5, 0.36, 0.86]), part(BOX, 0x24282a, [0, 0.62, -0.51], [0.4, 0.26, 0.03]), part(ROD, 0x24282a, [0.14, 0.98, -0.75], [0.035, 0.4, 0.035]),
    ...wheel(-0.4, -1.5, 0.42, 0.24), ...wheel(0.4, -1.5, 0.42, 0.24), ...wheel(-0.36, -0.72, 0.24), ...wheel(0.36, -0.72, 0.24), part(BOX, 0x2d2f30, [0, 0.72, -1.5], [0.34, 0.12, 0.34]), part(BOX, 0x2d2f30, [0, 0.9, -1.68], [0.34, 0.34, 0.06]),
    part(BOX, 0x3f7a3c, [0, 1.52, -1.45], [0.66, 0.05, 0.6]), ...[[-0.3, -1.2], [0.3, -1.2], [-0.3, -1.7], [0.3, -1.7]].map(([x, z]) => part(ROD, 0x2d2f30, [x, 1.15, z], [0.022, 0.72, 0.022])),
  ]),
  () => join([
    ...arms(0.62, 0.5, -0.7, 0xb98a2c), part(ROD, 0x8d9294, [0, 0.42, -0.78], [0.42, 1.05, 0.42], [0, 0, Q]), part(BOX, 0xd2a03a, [0, 0.86, -1.35], [0.8, 0.5, 1]), ...wheel(-0.5, -1.7, 0.46, 0.26), ...wheel(0.5, -1.7, 0.46, 0.26),
    part(ROD, 0x2d2f30, [0, 1.35, -0.98], [0.08, 0.6, 0.08]), part(ROD, 0x2d2f30, [0, 1.66, -0.98], [0.12, 0.06, 0.12]), part(BOX, 0x7a2f25, [0, 1.78, -1.6], [0.9, 0.06, 0.8]), ...[[-0.38, -1.28], [0.38, -1.28], [-0.38, -1.92], [0.38, -1.92]].map(([x, z]) => part(ROD, 0x2d2f30, [x, 1.42, z], [0.025, 0.72, 0.025])),
  ]),
  () => join([
    ...arms(0.66, 0.46, -0.6, 0x3a3f42), part(BOX, 0xc06a2c, [0, 0.72, -1.3], [0.9, 0.44, 1.3]), part(BOX, 0x33424c, [0, 1.1, -0.95], [0.6, 0.36, 0.5]), part(BOX, 0xc06a2c, [0, 1.31, -0.95], [0.68, 0.06, 0.58]),
    ...[-0.58, 0.58].flatMap(x => [part(BOX, 0x26282a, [x, 0.27, -1.3], [0.26, 0.42, 1.4]), ...[-1.85, -1.48, -1.12, -0.75].map(z => part(ROD, 0x8d9294, [x * 1.02, 0.25, z], [0.15, 0.28, 0.15], [0, 0, Q]))]), ...[-0.25, 0.25].map(x => part(ROD, 0x2d2f30, [x, 1.1, -1.75], [0.06, 0.6, 0.06])),
  ]),
  () => join([
    ...arms(0.72, 0.5, -0.6, 0x3a3f42), part(BOX, 0x9a5742, [0, 0.62, -1.35], [1.25, 0.8, 1.3]), ...[-0.4, 0, 0.4].map(z => part(PRISM, 0x59606a, [0, 1.08, -1.35 + z], [0.24, 1.27, 0.2], [-Q, 0, Q])),
    ...[[-0.42, 1.5], [0, 1.72], [0.42, 1.5]].flatMap(([x, h]) => [part(new THREE.CylinderGeometry(0.75, 1, 1, 12), 0xa8624c, [x, h * 0.62, -1.8], [0.11, h, 0.11]), part(ROD, 0xe0d8c8, [x, h * 0.62 + h * 0.42, -1.8], [0.1, 0.1, 0.1])]),
    ...[-0.45, -0.15, 0.15, 0.45].map(x => part(BOX, 0xf0d27a, [x, 0.6, -0.69], [0.16, 0.3, 0.02])), ...[-0.55, 0.55].flatMap(x => [-1.75, -1.35, -0.95].flatMap(z => wheel(x, z, 0.24, 0.2))),
  ]),
  () => join([
    part(LOW, 0xd9d3c4, [0, 1.75, -1], [0.62, 0.6, 1.3]), ...[0, 1, 2, 3].map(i => part(RING, 0xb0483e, [0, 1.75, -1.75 + i * 0.5], [[0.5, 0.6, 0.6, 0.5][i], [0.48, 0.585, 0.585, 0.48][i], 0.2])), part(BOX, 0x6a4a34, [0, 1.02, -0.95], [0.34, 0.24, 0.8]), part(BOX, 0x33424c, [0, 1.05, -0.54], [0.3, 0.14, 0.03]),
    part(BOX, 0xb0483e, [0, 1.75, -2.2], [1, 0.05, 0.36]), part(BOX, 0xb0483e, [0, 1.75, -2.2], [0.05, 1, 0.36]), ...[-0.6, 0.6].map(x => part(ROD, 0x4a4238, [x * 0.8, 0.85, -0.32], [0.02, 0.95, 0.02], [0.6, 0, x * 0.4])),
  ]),
  () => join([...glove(-0.62, 0x3e4a86, 0xe0b64a, 1.5), ...glove(0.62, 0x3e4a86, 0xe0b64a, 1.5)]),
];

const rocketShape = () => join([
  part(new THREE.LatheGeometry([[0, 0.3], [0.42, 0.3], [0.56, 0.7], [0.6, 1.2], [0.52, 1.8], [0.34, 2.3], [0.02, 2.72]].map(p => new THREE.Vector2(...p)), 20), 0xe9e3d6),
  part(new THREE.LatheGeometry([[0.36, 2.28], [0.2, 2.56], [0, 2.8]].map(p => new THREE.Vector2(...p)), 20), 0xb0402f), part(ROD, 0x54595e, [0, 0.24, 0], [0.32, 0.2, 0.32]),
  ...[0, 1, 2].flatMap(i => { const a = i * T * 2 / 3 + 0.5; return [part(BOX, 0xb0402f, [Math.cos(a) * 0.68, 0.45, Math.sin(a) * 0.68], [0.5, 0.62, 0.07], [0, -a, -0.35])]; }),
  part(RING, 0xb58c3e, [0, 1.5, 0.55], [0.17, 0.17, 0.3], [-0.12, 0, 0]), part(LOW, 0x33506a, [0, 1.5, 0.53], [0.16, 0.16, 0.05]),
]);
const moleShape = () => join([
  part(LOW, 0x3b3536, [0, 0.27, -0.1], [0.24, 0.26, 0.33]), part(LOW, 0x453e3f, [0, 0.33, 0.2], [0.16, 0.16, 0.2]), part(LOW, 0xd98f8c, [0, 0.31, 0.4], [0.05, 0.045, 0.05]), part(LOW, 0x111111, [-0.08, 0.41, 0.33], [0.02, 0.02, 0.02]), part(LOW, 0x111111, [0.08, 0.41, 0.33], [0.02, 0.02, 0.02]),
  part(DOME, 0xe3b02f, [0, 0.42, 0.14], [0.17, 0.15, 0.18]), part(ROD, 0xe3b02f, [0, 0.42, 0.17], [0.2, 0.02, 0.23]), part(LOW, 0xd98f8c, [-0.21, 0.22, 0.3], [0.08, 0.045, 0.11]), part(LOW, 0xd98f8c, [0.21, 0.22, 0.3], [0.08, 0.045, 0.11]), part(ROD, 0xd98f8c, [0, 0.12, -0.5], [0.025, 0.22, 0.025], [1.2, 0, 0]),
]);
const hareShape = () => join([
  part(LOW, 0xcfcac2, [0, 0.3, -0.06], [0.2, 0.26, 0.26]), part(LOW, 0xdad5cd, [0, 0.62, 0.08], [0.15, 0.15, 0.17]), ...[-0.07, 0.07].flatMap(x => [part(LOW, 0xcfcac2, [x, 0.95, 0], [0.045, 0.25, 0.035], [-0.15, 0, -x * 2]), part(LOW, 0xd9a09a, [x, 0.95, 0.025], [0.025, 0.19, 0.02], [-0.15, 0, -x * 2]), part(LOW, 0x1a1a1a, [x * 1.5, 0.66, 0.2], [0.02, 0.025, 0.02])]),
  part(LOW, 0xd98f8c, [0, 0.61, 0.25], [0.025, 0.02, 0.02]), part(PUFF, 0xf6f3ee, [0, 0.24, -0.32], [0.09, 0.09, 0.09]), part(LOW, 0xe2ded6, [-0.12, 0.05, 0.12], [0.07, 0.05, 0.17]), part(LOW, 0xe2ded6, [0.12, 0.05, 0.12], [0.07, 0.05, 0.17]),
]);
// A roll lying across, for the shop and the pile by the rocket.
const rug = (r, w, x = 0, y = r, z = 0) => [part(ROD, 0x6b4a31, [x, y, z], [r, w, r], [0, 0, Q]), ...[0.85, 0.6, 0.35].flatMap(k => [-1, 1].map(s => part(ROD, k === 0.6 ? 0x55392a : 0x7d9a45, [x + s * w / 2, y, z], [r * k, 0.02 + (1 - k) * 0.03, r * k], [0, 0, Q])))];
const FOUND = {
  sock: () => [part(ROD, 0xb0483e, [0, 0.55, 0], [0.16, 0.6, 0.16]), part(ROD, 0xece4d4, [0, 0.66, 0], [0.165, 0.1, 0.165]), part(ROD, 0xece4d4, [0, 0.88, 0], [0.175, 0.1, 0.175]), part(LOW, 0xb0483e, [0, 0.2, 0.16], [0.16, 0.16, 0.34]), part(LOW, 0xece4d4, [0, 0.19, 0.4], [0.135, 0.13, 0.13])],
  key: () => [part(RING, 0xc79a3c, [0, 0.85, 0], [0.2, 0.2, 0.3]), part(ROD, 0xc79a3c, [0, 0.36, 0], [0.045, 0.62, 0.045]), part(BOX, 0xc79a3c, [0.1, 0.12, 0], [0.18, 0.07, 0.06]), part(BOX, 0xc79a3c, [0.08, 0.25, 0], [0.13, 0.06, 0.06])],
  spoon: () => [part(LOW, 0xb9bec3, [0, 0.95, 0], [0.18, 0.26, 0.06]), part(ROD, 0xb9bec3, [0, 0.4, 0], [0.04, 0.8, 0.03]), part(LOW, 0x6b4a31, [0, 1.02, 0.05], [0.13, 0.15, 0.06])],
  ball: () => [part(BALL, 0xb8342a, [0, 0.45, 0], [0.45]), part(RING, 0xf0e8d8, [0, 0.45, 0], [0.445, 0.445, 0.2], [0.3, 0.5, 0])],
  letter: () => [part(BOX, 0xeee4cc, [0, 0.45, 0], [1.1, 0.72, 0.04], [-0.2, 0, 0]), part(BOX, 0xcdbf9f, [-0.27, 0.6, 0.05], [0.66, 0.02, 0.02], [-0.2, 0, -0.55]), part(BOX, 0xcdbf9f, [0.27, 0.6, 0.05], [0.66, 0.02, 0.02], [-0.2, 0, 0.55]), part(LOW, 0xa8322a, [0, 0.42, 0.06], [0.09, 0.09, 0.03])],
  tooth: () => [part(SPIKE, 0xe9dfc6, [0, 0.62, 0], [0.3, 1.2, 0.22], [0, 0, 0.14]), part(ROD, 0x9a7b56, [0, 0.08, 0], [0.32, 0.18, 0.25])],
  button: () => [part(ROD, 0x3f6f8c, [0, 0.5, 0], [0.5, 0.1, 0.5], [Q - 0.2, 0, 0]), part(RING, 0x558cab, [0, 0.5, 0.05], [0.44, 0.44, 0.3], [-0.2, 0, 0]), ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, y]) => part(ROD, 0x182a36, [x * 0.12, 0.5 + y * 0.12, 0.07 + y * -0.02], [0.05, 0.04, 0.05], [Q - 0.2, 0, 0]))],
  jigsaw: () => [part(BOX, 0x4d8f6a, [0, 0.45, 0], [0.6, 0.6, 0.12]), part(ROD, 0x4d8f6a, [0, 0.85, 0], [0.13, 0.12, 0.13], [Q, 0, 0]), part(ROD, 0x4d8f6a, [0.4, 0.45, 0], [0.13, 0.12, 0.13], [Q, 0, 0]), part(ROD, 0x20382b, [-0.22, 0.45, 0.01], [0.12, 0.125, 0.12], [Q, 0, 0])],
  crown: () => [part(ROD, 0xd9ab3c, [0, 0.2, 0], [0.45, 0.24, 0.45]), ...[0, 1, 2, 3, 4, 5].flatMap(i => [part(SPIKE, 0xd9ab3c, [Math.cos(i * 1.05) * 0.38, 0.5, Math.sin(i * 1.05) * 0.38], [0.12, 0.5, 0.1]), part(LOW, [0xb0342c, 0x2f6fa8, 0x3c8a4c][i % 3], [Math.cos(i * 1.05) * 0.38, 0.78, Math.sin(i * 1.05) * 0.38], [0.06, 0.06, 0.06])])],
  teapot: () => [part(LOW, 0x5b86a0, [0, 0.4, 0], [0.42, 0.38, 0.42]), part(LOW, 0x6f9ab4, [0, 0.76, 0], [0.2, 0.07, 0.2]), part(LOW, 0xe0d8c8, [0, 0.87, 0], [0.06, 0.06, 0.06]), part(ROD, 0x5b86a0, [0.52, 0.52, 0], [0.06, 0.44, 0.06], [0, 0, -0.8]), part(RING, 0x5b86a0, [-0.46, 0.42, 0], [0.2, 0.22, 0.3])],
  remote: () => [part(BOX, 0x2a2d31, [0, 0.55, 0], [0.42, 1.1, 0.14], [-0.15, 0, 0]), part(LOW, 0xc2382e, [0, 0.97, 0.02], [0.06, 0.06, 0.04]), ...Array.from({ length: 9 }, (_, i) => part(LOW, 0xb9bec3, [(i % 3 - 1) * 0.12, 0.25 + Math.floor(i / 3) * 0.17, 0.13 - Math.floor(i / 3) * 0.025], [0.04, 0.04, 0.03]))],
  boot: () => [part(ROD, 0x6b4630, [0, 0.62, -0.08], [0.2, 0.66, 0.22]), part(LOW, 0x6b4630, [0, 0.22, 0.14], [0.2, 0.2, 0.4]), part(BOX, 0x2a211b, [0, 0.05, 0.1], [0.38, 0.1, 0.8]), part(ROD, 0x8a6244, [0, 0.93, -0.08], [0.22, 0.08, 0.24])],
  plug: () => [part(ROD, 0x2a2d31, [0, 0.2, 0], [0.42, 0.24, 0.42]), part(ROD, 0x3a3e43, [0, 0.36, 0], [0.5, 0.1, 0.5]), part(RING, 0xb9bec3, [0, 0.55, 0], [0.12, 0.12, 0.2]), ...[0, 1, 2, 3, 4].map(i => part(LOW, 0xb9bec3, [0.08 + i * 0.1, 0.72 + i * 0.07, 0], [0.045, 0.045, 0.045]))],
  coin: () => [part(ROD, 0xb9793f, [0, 0.5, 0], [0.5, 0.09, 0.5], [Q - 0.15, 0, 0]), part(RING, 0xd2935a, [0, 0.5, 0.04], [0.44, 0.44, 0.25], [-0.15, 0, 0]), part(LOW, 0xd2935a, [0, 0.54, 0.05], [0.16, 0.2, 0.05])],
  label: () => [part(BOX, 0xf0eadc, [0, 0.55, 0], [0.7, 1.05, 0.04]), part(BOX, 0x8c4a5a, [0, 1, 0.03], [0.7, 0.1, 0.02]), part(RING, 0x4a5668, [0, 0.7, 0.03], [0.13, 0.13, 0.1]), part(BOX, 0x4a5668, [0, 0.42, 0.03], [0.4, 0.04, 0.02]), part(BOX, 0x4a5668, [0, 0.3, 0.03], [0.4, 0.04, 0.02]), part(BOX, 0x4a5668, [-0.07, 0.18, 0.03], [0.26, 0.04, 0.02])],
  slipper: () => [part(LOW, 0x8c4a5a, [0, 0.2, 0.2], [0.27, 0.2, 0.36]), part(BOX, 0x5e3340, [0, 0.05, -0.05], [0.44, 0.08, 1]), part(LOW, 0xd9b8a8, [0, 0.12, -0.25], [0.22, 0.05, 0.3]), part(PUFF, 0xf3ede2, [0, 0.38, 0.3], [0.13, 0.13, 0.13])],
};
// The pictures on the cards of the shop.
const CARDS = {
  wide: () => join(rug(0.34, 1.9)), long: () => join(rug(0.62, 1)), fast: () => join([...rug(0.36, 1.1), ...[0.2, 0.42, 0.64].map(y => part(BOX, 0xe9dfc6, [0, y, -0.85 - y * 0.2], [0.9, 0.05, 0.7]))]),
  cart: rocketShape, moles: moleShape, hares: hareShape,
  fringe: () => join([part(BOX, 0x7d9a45, [0, 0.06, 0], [1.1, 0.08, 1.5]), part(BOX, 0xb0483e, [0, 0.105, 0], [0.8, 0.02, 1.2]), part(BOX, 0xe6c66a, [0, 0.12, 0], [0.45, 0.02, 0.8]), ...Array.from({ length: 9 }, (_, i) => [-1, 1].map(s => part(BOX, 0xf0e6cc, [(i - 4) * 0.13, 0.05, s * 0.88], [0.06, 0.04, 0.28]))).flat()]),
  boots: () => join([-0.26, 0.26].flatMap(x => [part(ROD, 0xc79a2f, [x, 0.5, -0.1], [0.17, 0.6, 0.18]), part(LOW, 0xc79a2f, [x, 0.17, 0.08], [0.17, 0.17, 0.32]), part(BOX, 0x3a2f20, [x, 0.04, 0.05], [0.32, 0.08, 0.62])])),
  sun: () => join([part(BALL, 0xf0bf3a, [0, 0.8, 0], [0.42]), ...Array.from({ length: 10 }, (_, i) => part(SPIKE, 0xf0a52a, [Math.cos(i * 0.628) * 0.66, 0.8 + Math.sin(i * 0.628) * 0.66, 0], [0.09, 0.3, 0.09], [0, 0, i * 0.628 - Q]))]),
};

