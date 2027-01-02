// Which models of the shared library Loaf and Order uses. They live in shared/assets/: change or add them there.
const { blob } = Assets.kit('loaf-and-order');
const BUN_SHAPES = Assets.table('bun-', ['dough', 'roll', 'cob', 'crusty', 'doughnut', 'hole', 'pretzel', 'boss0', 'boss1',
  'boss2', 'boss3', 'boss4', 'boss5']);
const TOOL_SHAPES = Assets.made('kitchen-', ['toaster', 'butter', 'torch', 'fridge', 'popcorn', 'pepper', 'pin', 'kettle']);
const SMALL_SHAPES = Assets.table('kitchen-shot-', ['toast', 'pat', 'corn', 'roller', 'coin', 'bit', 'puff']);
const PROP_SHAPES = Assets.table('worktop-', ['egg', 'flour', 'milk', 'jam', 'berry', 'cloth', 'spoon', 'bowl', 'biscuit']);
const propShape = (id, ...args) => Assets.make('worktop-' + Assets.slug(id), ...args);
const FIND_SHAPES = Assets.table('dough-find-', ['spoon', 'button', 'marble', 'whistle', 'sock', 'spring', 'comb', 'shoelace',
  'tooth', 'glasses', 'match', 'signet', 'letter', 'thermometer', 'magnet', 'locket', 'kernel', 'hanky', 'glove', 'monocle',
  'watch', 'bell', 'compass', 'crown']);

// The shapes of Loaf and Order, all built in code. Buns and tools stand on y = 0 and face +z. Finds have their middle at 0.

const merge = parts => THREE.mergeGeometries(parts.flat(9));

// Draws tools, buns and finds once each and returns their pictures by id.
function takePictures(renderer) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(28, 1, 0.1, 30), pics = {}, material = new THREE.MeshLambertMaterial({ vertexColors: true }), sun = new THREE.DirectionalLight(0xfff2dd, 3.2), size = new THREE.Vector3(), middle = new THREE.Vector3(), box = new THREE.Box3();
  sun.position.set(2, 4, 4);
  scene.add(sun, new THREE.HemisphereLight(0xffffff, 0xa890a0, 2));
  renderer.setPixelRatio(1);
  renderer.setClearColor(0, 0);
  renderer.setSize(112, 112, false);
  const snap = (id, parts, yaw = 0.5, high = 0.45) => {
    const mesh = new THREE.Mesh(merge([parts]), material);
    mesh.rotation.y = yaw;
    scene.add(mesh);
    box.setFromObject(mesh).getCenter(middle);
    const far = box.getSize(size).length() / 2 / Math.tan(0.2443) * 0.92;
    camera.position.set(middle.x, middle.y + Math.sin(high) * far, middle.z + Math.cos(high) * far);
    camera.lookAt(middle);
    renderer.render(scene, camera);
    pics[id] = renderer.domElement.toDataURL();
    scene.remove(mesh);
    mesh.geometry.dispose();
  };
  for (const id in TOOL_SHAPES) snap(id, TOOL_SHAPES[id].map(f => f()));
  const baked = parts => { const g = merge([parts]), c = g.attributes.color; for (let i = 0; i < c.count; i++) if (c.getX(i) > 0.99 && c.getY(i) > 0.99 && c.getZ(i) > 0.99) c.setXYZ(i, 1, 0.84, 0.6); return g; };
  for (const id in BUN_SHAPES) snap(`bun-${id}`, baked(BUN_SHAPES[id]()), 0.35, 0.3);
  for (const id in FIND_SHAPES) snap(`find-${id}`, FIND_SHAPES[id](), 0.25, 0.25);
  material.dispose();
  return pics;
}

// ---- the kitchen ----
const PLACES = [
  { top: '#8a5a3a', line: '#744829', kind: 'wood', back: 0x3b2530, sky: 0xffe9d2, ground: 0x7a4a5a, rim: 0xe9eef5, wall: 0x7f8da3, floor: 0x3d4454 },
  { top: '#3f6f78', line: '#4b8089', kind: 'check', back: 0x1d3540, sky: 0xe6f6ff, ground: 0x3d5f70, rim: 0xffd9a8, wall: 0xa0664a, floor: 0x46303a },
  { top: '#c9a2a8', line: '#dcbcc0', kind: 'check', back: 0x5c3947, sky: 0xffeef0, ground: 0x8a5a6a, rim: 0xffffff, wall: 0x5b8fb5, floor: 0x2f4560 },
  { top: '#5a3f6e', line: '#6a4d80', kind: 'wood', back: 0x2a1d3b, sky: 0xffe6fa, ground: 0x5b3f78, rim: 0xffb3c6, wall: 0xc44f6b, floor: 0x54263a },
  { top: '#3c6b46', line: '#4a7f55', kind: 'check', back: 0x1b3524, sky: 0xfff4d8, ground: 0x3f6b4a, rim: 0xffe0a0, wall: 0xa9773c, floor: 0x4a3322 },
  { top: '#2d3a66', line: '#37477a', kind: 'wood', back: 0x141a38, sky: 0xe4ebff, ground: 0x3c4a86, rim: 0xffe58a, wall: 0x8a7cc4, floor: 0x2e2a52 },
];
const tablePicture = p => {
  const c = document.createElement('canvas'), g = c.getContext('2d'), chance = dice(5);
  c.width = c.height = 256;
  g.fillStyle = p.top;
  g.fillRect(0, 0, 256, 256);
  if (p.kind === 'wood') {
    for (let i = 0; i < 4; i++) { g.globalAlpha = 0.12 + chance.fraction() * 0.25; g.fillStyle = p.line; g.fillRect(0, i * 64, 256, 64); g.globalAlpha = 0.9; g.fillRect(0, i * 64, 256, 3); g.globalAlpha = 0.4; for (let k = 0; k < 7; k++) g.fillRect(chance.upTo(200), i * 64 + 6 + chance.upTo(54), 30 + chance.upTo(90), 2); }
  } else { g.fillStyle = p.line; g.globalAlpha = 0.75; g.fillRect(0, 0, 128, 128); g.fillRect(128, 128, 128, 128); }
  g.globalAlpha = 1;
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1 / 9, 1 / 9);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
};
const outline = (loop, out = 0) => loop.map(p => new THREE.Vector2(p.x + p.nx * out, -(p.z + p.nz * out)));
// A band that runs along the rim through `section`, a list of [outwards, height].
const band = (loop, section, color) => {
  const at = [], n = loop.length;
  for (let i = 0; i < n; i++) for (let k = 0; k < section.length - 1; k++) {
    const P = (j, s) => { const p = loop[j % n], [o, y] = section[s]; return [p.x + p.nx * o, y, p.z + p.nz * o]; }, a = P(i, k), b = P(i + 1, k), c = P(i + 1, k + 1), d = P(i, k + 1);
    at.push(...a, ...b, ...c, ...a, ...c, ...d);
  }
  const g = new THREE.BufferGeometry(), { r, g: green, b } = new THREE.Color(color), colors = new Float32Array(at.length);
  for (let i = 0; i < colors.length; i += 3) colors.set([r, green, b], i);
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(at), 3));
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  g.computeVertexNormals();
  return g;
};
const flatten = (loop, y, color, out = 0, holes = []) => {
  const s = new THREE.Shape(outline(loop, out));
  for (const h of holes) s.holes.push(new THREE.Path(outline(h, out)));
  return part(new THREE.ShapeGeometry(s), color, [0, y, 0], [1], [-Math.PI / 2, 0, 0]);
};
// Everything in a tin that never moves, and what lies round about it.
function buildPlace(index) {
  const tray = trayOf(index), p = PLACES[index], group = new THREE.Group(), solid = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), [outer, ...islands] = tray.loops;
  const add = (g, material = solid, cast = false) => { const m = new THREE.Mesh(g, material); m.receiveShadow = true; m.castShadow = cast; group.add(m); return m; };
  const big = new THREE.Shape([[-70, -70], [70, -70], [70, 70], [-70, 70]].map(([x, y]) => new THREE.Vector2(x, y)));
  big.holes.push(new THREE.Path(outline(outer, 0.1)));
  const top = new THREE.MeshLambertMaterial({ map: tablePicture(p) });
  add(new THREE.ShapeGeometry(big).rotateX(-Math.PI / 2), top);
  const lip = [[0.34, 0], [0.3, 0.2], [0.05, 0.26], [-0.12, 0.16], [-0.12, -0.1]], parts = [flatten(outer, -DEPTH, p.floor, 0.1)];
  for (const l of tray.loops) parts.push(band(l, [[-0.05, 0.1], [-0.32, -DEPTH]], p.wall), band(l, lip, p.rim));
  for (const l of islands) parts.push(flatten([...l].reverse(), 0.02, p.rim, 0.2));
  const steep = Math.hypot(BOARD.length, DEPTH), lean = Math.atan2(DEPTH, BOARD.length);
  tray.boards.forEach((b, i) => {
    const yaw = Math.atan2(b.nx, b.nz), at = (along, side, up) => { const y = -DEPTH + along * Math.sin(lean) + up * Math.cos(lean), a = BOARD.length - along * Math.cos(lean) + up * Math.sin(lean); return [b.x - b.nx * a + b.nz * side, y, b.z - b.nz * a - b.nx * side]; };
    const slab = (color, along, side, up, size, turn = 0) => { const g = part(BOX, color, [0, 0, 0], size, [0, turn, 0]), o = new THREE.Object3D(); o.rotation.order = 'YXZ'; o.rotation.set(-lean, yaw, 0); o.position.set(...at(along, side, up)); o.updateMatrix(); return g.applyMatrix4(o.matrix); };
    const tone = [0xd99a5b, 0xe0a768, 0xcf8f52][i % 3];
    parts.push(slab(tone, steep / 2, 0, -0.1, [BOARD.width, 0.2, steep + 0.5]));
    for (const s of [-1, 1]) parts.push(slab(0xb0713a, steep / 2, s * (BOARD.width / 2 - 0.08), 0.03, [0.16, 0.14, steep + 0.5]));
    for (const k of [0.25, 0.5, 0.75]) for (const s of [-1, 1]) parts.push(slab(0xfff0cf, steep * k, s * 0.36, 0.015, [1, 0.04, 0.22], s * 0.7));
  });
  for (const [x, z] of tray.tin.bubbles) parts.push(blob(0xf6e6c2, [x, -DEPTH, z], [1.45, 0.16, 1.45]), blob(0xffe9b8, [x, -DEPTH + 0.05, z], [1.1, 0.18, 1.1]));
  // Things on the worktop, kept clear of the rim.
  const chance = dice(index * 31 + 9), kinds = Object.keys(PROP_SHAPES), taken = [], props = [];
  for (let n = 0; n < 260 && taken.length < 26; n++) {
    const x = (chance.fraction() - 0.5) * 62, z = (chance.fraction() - 0.5) * 54, f = tray.tin.shape(x, z);
    if (f < 4.4 || taken.some(t => len(t[0] - x, t[1] - z) < 4.4)) continue;
    taken.push([x, z]);
    const g = merge([propShape(kinds[taken.length % kinds.length], chance)]), o = new THREE.Object3D();
    o.position.set(x, 0, z);
    o.rotation.y = chance.fraction() * 6.28;
    o.scale.setScalar(1.15);
    o.updateMatrix();
    props.push(g.applyMatrix4(o.matrix));
  }
  add(merge(parts.map(g => { if (!g.index) { g.deleteAttribute('uv'); return g; } return g; })));
  add(merge(props), solid, true);
  return group;
}
