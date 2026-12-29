// Branch Line: the land, track, stations, signals and trains, built from simple shapes. Uses shared/scene.js and random.js.
// The map's x is x here and its y is z. One map unit is one unit.

const SIGNS = {
  ring: { color: '#30343b', path: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18zM12 8a4 4 0 1 1 0 8a4 4 0 1 1 0-8z' },
  disc: { color: '#d8352a', path: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18z' },
  square: { color: '#1d5fc9', path: 'M4 4h16v16H4z' },
  peak: { color: '#e8a200', path: 'M12 2.5L22 20.5H2z' },
  gem: { color: '#8b3fb3', path: 'M12 1.5L22.5 12L12 22.5L1.5 12z' },
  star: { color: '#0c8f7d', path: 'M12 1.6l3.1 6.9 7.5.8-5.6 5 1.6 7.4L12 17.9l-6.6 3.8L7 14.3l-5.6-5 7.5-.8z' },
};
const signSvg = sign => `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" fill="${SIGNS[sign].color}" d="${SIGNS[sign].path}"/></svg>`;
const tint = sign => new THREE.Color(SIGNS[sign].color).getHex();

const LUMP = new THREE.SphereGeometry(1, 8, 5);
const FIR = new THREE.ConeGeometry(1, 1, 6);
// A roof: its ridge along x, half a unit below its middle to one above, and 1.73 wide.
const GABLE = new THREE.CylinderGeometry(1, 1, 1, 3).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2);
const PLATE = new THREE.CylinderGeometry(1, 1, 1, 40);
const COLORED = new THREE.MeshLambertMaterial({ vertexColors: true });

// Flat strips along the track, as one shape. `strips` holds [points, half width, height, colour], points being [x, y, dx, dy].
function ribbon(strips) {
  const at = [], colors = [];
  for (const [pts, half, height, color] of strips) {
    const { r, g, b } = new THREE.Color(color);
    for (let i = 1; i < pts.length; i++) {
      const [p, q] = [pts[i - 1], pts[i]];
      const [a, c, d, e] = [[p, 1], [p, -1], [q, 1], [q, -1]].map(([[x, y, dx, dy, w = 1], s]) => [x - dy * half * w * s, height, y + dx * half * w * s]);
      at.push(...a, ...d, ...c, ...c, ...d, ...e);
      for (let k = 0; k < 6; k++) colors.push(r, g, b);
    }
  }
  const shape = new THREE.BufferGeometry(), normals = new Float32Array(at.length);
  for (let i = 1; i < normals.length; i += 3) normals[i] = 1;
  shape.setAttribute('position', new THREE.BufferAttribute(new Float32Array(at), 3));
  shape.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  shape.setAttribute('color', new THREE.BufferAttribute(new Float32Array(colors), 3));
  return shape;
}
// Points along an edge, from `from` to `to`, moved sideways by `off`.
function along(line, edge, dir, from, to, off = 0, width = null) {
  const n = Math.max(1, Math.ceil((to - from) / 0.25)), list = [];
  for (let i = 0; i <= n; i++) {
    const p = line.at(edge, dir, from + (to - from) * i / n);
    list.push([p.x - p.dy * off, p.y + p.dx * off, p.dx, p.dy, width ? width(i / n) : 1]);
  }
  return list;
}

function trackShape(line) {
  const strips = [], sleepers = [];
  for (const e of line.edges) {
    strips.push([along(line, e, 1, 0, e.len), 0.52, 0.05, 0xb9ab93]);
    for (let s = 0.2; s < e.len; s += 0.42) {
      const p = line.at(e, 1, s);
      sleepers.push([[[p.x - p.dx * 0.08, p.y - p.dy * 0.08, p.dx, p.dy], [p.x + p.dx * 0.08, p.y + p.dy * 0.08, p.dx, p.dy]], 0.4, 0.075, 0x6b4f3a]);
    }
    for (const off of [-0.23, 0.23]) strips.push([along(line, e, 1, 0, e.len, off), 0.045, 0.11, 0x4b515b]);
  }
  return ribbon([...strips, ...sleepers]);
}

// Everything that does not move, as one shape.
function landShape(line) {
  const { look, id } = line.valley, chance = dice(hash(`${id} land`)), parts = [];
  const between = (a, b) => a + (b - a) * chance.fraction();
  const dots = line.edges.flatMap(e => e.pts.filter((_, i) => i % 3 === 0));
  const wet = (x, y, r) => look.water.some(([cx, cy, w, h]) => ((x - cx) / (w + r)) ** 2 + ((y - cy) / (h + r)) ** 2 < 1);
  const free = (x, y, r) => !wet(x, y, r) && !dots.some(([a, b]) => Math.hypot(a - x, b - y) < r + 0.95) && !line.places.some(p => Math.hypot(p.x - x, p.y - y) < r + 2.6) && !line.controls.some(c => Math.hypot(c.x - x, c.y - y) < r + 1.7);
  parts.push(part(BOX, look.ground, [14, -0.5, 7.5], [150, 1, 130]));
  for (let i = 0; i < 46; i++) {
    const x = between(-16, 44), y = between(-14, 28), w = between(2.5, 6.5), h = between(2, 4.5), turn = between(-0.4, 0.4);
    parts.push(part(BOX, chance.pick(look.field), [x, 0.004 + i * 0.0006, y], [w, 0.01, h], [0, turn, 0]));
  }
  for (const [x, y, w, h] of look.water) {
    parts.push(part(PLATE, 0xeee0b0, [x, 0.02, y], [w + 0.35, 0.03, h + 0.35]));
    parts.push(part(PLATE, 0x57a9c9, [x, 0.03, y], [w, 0.035, h]));
    if (w < 9) for (let i = 0; i < 4; i++) parts.push(part(BOX, 0x9fd3e2, [x + between(-0.6, 0.6) * w, 0.05, y + between(-0.6, 0.6) * h], [between(0.4, 1), 0.01, 0.06]));
  }
  const tree = (x, y, size) => {
    const color = chance.pick(look.tree);
    parts.push(part(BOX, 0x6e4e35, [x, size * 0.3, y], [size * 0.16, size * 0.6, size * 0.16]));
    if (chance.upTo(3)) parts.push(part(LUMP, color, [x, size * 0.95, y], [size * 0.52, size * 0.6, size * 0.52], [0, between(0, 3), 0]));
    else parts.push(part(FIR, color, [x, size * 1.05, y], [size * 0.5, size * 1.5, size * 0.5]));
  };
  // Woods grow in clumps.
  for (let i = 0; i < 60; i++) {
    const cx = between(-12, 40), cy = between(-11, 25);
    for (let k = chance.between(2, 6); k > 0; k--) {
      const x = cx + between(-1.6, 1.6), y = cy + between(-1.4, 1.4), size = between(0.7, 1.25);
      if (free(x, y, 0.45)) tree(x, y, size);
    }
  }
  for (let i = 0; i < 26; i++) {
    const x = between(-6, 34), y = between(-4, 19), turn = between(-0.6, 0.6);
    if (!free(x, y, 1)) continue;
    parts.push(part(BOX, chance.pick([0xf6eedd, 0xeed9bb, 0xe8e4da]), [x, 0.35, y], [1.1, 0.7, 0.8], [0, turn, 0]));
    parts.push(part(GABLE, chance.pick([0xb8503a, 0x8a5a44, 0x5e6a78]), [x, 0.85, y], [1.25, 0.34, 0.56], [0, turn, 0]));
    parts.push(part(BOX, 0x8a5a44, [x + 0.3, 1.1, y], [0.16, 0.5, 0.16], [0, turn, 0]));
  }
  for (let i = 0; i < 50; i++) {
    const x = between(-4, 32), y = between(-3, 18);
    if (!free(x, y, 0.3)) continue;
    parts.push(part(LUMP, 0xfbf8ee, [x, 0.26, y], [0.26, 0.18, 0.17], [0, between(0, 3), 0]));
    parts.push(part(BOX, 0x3a3532, [x + 0.24, 0.3, y], [0.13, 0.13, 0.12]));
  }
  for (let i = 0; i < 26; i++) {
    const x = between(-24, 52), far = between(9, 15), y = chance.upTo(3) ? -far : 15 + far;
    if (!wet(x, y, 2)) parts.push(part(LUMP, chance.pick([look.ground, ...look.field]), [x, -0.3, y], [between(4, 8), between(1.4, 3), between(3, 5)]));
  }
  for (const c of line.controls) if (c.type === 'points') parts.push(part(PLATE, 0xffffff, [c.x, 0.03, c.y], [1.02, 0.03, 1.02]), part(PLATE, 0x2c4a86, [c.x, 0.034, c.y], [0.86, 0.03, 0.86]));
  for (const c of line.crossings) parts.push(part(BOX, 0x7d6a55, [c.x, 0.05, c.y], [1.5, 0.05, 1.5]));
  for (const n of line.places) parts.push(...hall(n));
  return mergeGeometries(parts);
}

// A station hall, or a tunnel, with the track leading out of it.
function hall(n) {
  const { sign, hall: kind } = n.place, angle = Math.atan2(n.dy, n.dx), parts = [];
  const place = (shape, color, [out, up, side], size) => {
    parts.push(part(shape, color, [n.x + n.dx * out - n.dy * side, up, n.y + n.dy * out + n.dx * side], size, [0, -angle, 0]));
  };
  if (kind === 'tunnel') {
    const { ground, field } = n.look;
    place(LUMP, field[1], [-2.2, -0.1, 0], [2.9, 2.3, 2.6]);
    place(LUMP, ground, [-3.2, -0.1, 1.8], [3, 1.7, 2.2]);
    place(BOX, 0x9a8f86, [0.1, 0.62, 0], [0.5, 1.5, 1.9]);
    place(BOX, 0xb8ada3, [0.1, 1.42, 0], [0.62, 0.18, 2.1]);
    place(BOX, 0x1c1b22, [0.2, 0.5, 0], [0.42, 1, 1]);
    return parts;
  }
  const color = tint(sign), side = n.dx > 0.5 || n.dy < -0.5 ? -1 : 1; // the platform
  place(BOX, 0xf4ead6, [-0.85, 0.5, 0.72], [2.7, 1, 0.16]);
  place(BOX, 0xf4ead6, [-0.85, 0.5, -0.72], [2.7, 1, 0.16]);
  place(GABLE, color, [-0.85, 1.22, 0], [2.9, 0.44, 1.12]);
  place(BOX, 0xffffff, [-0.85, 1.66, 0], [2.94, 0.08, 0.16]);
  place(BOX, 0x1c1b22, [-2.1, 0.5, 0], [0.1, 1, 1.3]);
  place(BOX, 0xd8cdb8, [1.2, 0.1, 0.95 * side], [2.6, 0.2, 0.6]);
  place(BOX, 0xffffff, [1.2, 0.205, 0.7 * side], [2.6, 0.02, 0.07]);
  for (const out of [0.7, 1.7]) place(LUMP, [0xd8352a, 0x1d5fc9, 0x30343b, 0xe8a200][(n.x + out * 10 | 0) % 4], [out, 0.42, 1.02 * side], [0.1, 0.24, 0.1]);
  return parts;
}

// ---------------------------------------------------------------- what the player works

// Which way points lie: a yellow arrow along each way on, of which one shows.
function pointsModel(line, control) {
  const { node } = control, group = new THREE.Group();
  group.ways = node.sides[node.legs].map(({ edge, dir }) => {
    const far = Math.min(2.3, edge.len * 0.8);
    const arrow = ribbon([[along(line, edge, dir, 0, far - 0.55), 0.17, 0.16, 0xffd21f], [along(line, edge, dir, far - 0.6, far, 0, t => 1 - t), 0.42, 0.161, 0xffd21f]]);
    const mesh = new THREE.Mesh(arrow, new THREE.MeshBasicMaterial({ vertexColors: true }));
    group.add(mesh);
    return mesh;
  });
  return group;
}
// Where a signal's post stands, and where to press for it.
function postOf(line, s) {
  const p = line.at(s.edge, s.dir, s.place ? 1.35 : s.at), side = s.place ? 1.2 : 0.95;
  // On the outside of a passing loop, where there is room.
  const probe = k => {
    const x = p.x - p.dy * side * k, y = p.y + p.dx * side * k;
    let near = 9;
    for (const e of line.edges) for (const [a, b] of e.pts) near = Math.min(near, Math.hypot(a - x, b - y));
    return { x, y, near, dx: p.dx, dy: p.dy };
  };
  const [a, b] = [probe(-1), probe(1)];
  // The platform and the name are on the other side, however the map lies.
  if (s.place) return (Math.abs(p.dx) > 0.5 ? a.y > b.y : a.x > b.x) ? a : b;
  return a.near >= b.near - 0.05 ? a : b;
}
function signalModel(line, s) {
  const group = new THREE.Group(), post = postOf(line, s), white = paint(0xffffff);
  put(group, PLATE, paint(0xffffff), [post.x, 0.05, post.y], [0.66, 0.08, 0.66]);
  // An arrow on its foot shows which way the trains go that it stops.
  const { dx, dy } = post;
  const arrow = ribbon([[[[post.x - dx * 0.42, post.y - dy * 0.42, dx, dy], [post.x + dx * 0.05, post.y + dy * 0.05, dx, dy]], 0.1, 0.1, 0x12336e], [[[post.x + dx * 0.02, post.y + dy * 0.02, dx, dy, 1], [post.x + dx * 0.5, post.y + dy * 0.5, dx, dy, 0]], 0.34, 0.1, 0x12336e]]);
  group.own = arrow;
  group.add(new THREE.Mesh(arrow, COLORED));
  put(group, ROD, white, [post.x, 0.75, post.y], [0.07, 1.4, 0.07]);
  group.red = put(group, BALL, paint(0xe3261b, { glow: 0.55 }), [post.x, 1.5, post.y], [0.42]);
  group.green = put(group, BALL, paint(0x1fb45a, { glow: 0.45 }), [post.x, 1.5, post.y], [0.3]);
  // A red bar lies across the track that is shut.
  const p = line.at(s.edge, s.dir, s.place ? 0.75 : s.at + 0.1);
  group.bar = put(group, BOX, paint(0xe3261b, { glow: 0.4 }), [p.x, 0.2, p.y], [0.2, 0.16, 1.15], [0, -Math.atan2(p.dy, p.dx), 0]);
  return group;
}

// ---------------------------------------------------------------- trains

const SPACE = 0.95; // from one wagon to the next
function engineModel(engine, kind) {
  const g = new THREE.Group(), body = paint(engine.body), trim = paint(engine.trim), dark = paint(0x23252b);
  put(g, BOX, dark, [0, 0.24, 0], [1, 0.16, 0.46]);
  put(g, ROD, body, [0.14, 0.52, 0], [0.24, 0.72, 0.24], [0, 0, Math.PI / 2]);
  put(g, ROD, trim, [0.5, 0.52, 0], [0.25, 0.06, 0.25], [0, 0, Math.PI / 2]);
  put(g, BOX, body, [-0.32, 0.6, 0], [0.36, 0.56, 0.54]);
  put(g, BOX, trim, [-0.32, 0.92, 0], [0.48, 0.07, 0.64]);
  put(g, ROD, dark, [0.36, 0.85, 0], [0.08, 0.32, 0.08]);
  put(g, ROD, trim, [0.36, 1.0, 0], [0.11, 0.07, 0.11]);
  put(g, BALL, trim, [0.06, 0.76, 0], [0.11]);
  if (kind === 'express') put(g, BOX, paint(0xffffff), [0.55, 0.3, 0], [0.12, 0.14, 0.56]);
  return g;
}
function wagonModel(sign, kind) {
  const g = new THREE.Group(), body = paint(tint(sign));
  put(g, BOX, paint(0x23252b), [0, 0.22, 0], [0.8, 0.12, 0.42]);
  if (kind === 'goods') {
    put(g, BOX, body, [0, 0.42, 0], [0.82, 0.32, 0.54]);
    put(g, LUMP, paint(0x59616e, { flat: true }), [0, 0.56, 0], [0.36, 0.2, 0.23]);
  } else {
    put(g, BOX, body, [0, 0.48, 0], [0.84, 0.44, 0.52]);
    put(g, BOX, paint(0xfff3c4), [0, 0.55, 0], [0.62, 0.15, 0.54]);
    put(g, BOX, body, [0, 0.74, 0], [0.88, 0.09, 0.56]);
    put(g, BOX, paint(0xffffff), [0, 0.8, 0], kind === 'express' ? [0.9, 0.04, 0.14] : [0.3, 0.05, 0.2]);
  }
  return g;
}
