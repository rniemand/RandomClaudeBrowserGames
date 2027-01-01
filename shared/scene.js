// Shared: three.js models built from simple shapes. Load it, with `defer`, before models.js and world.js.
//
//   const cart = new THREE.Group();
//   put(cart, BOX, paint(0xb07a45), [0, 0.4, 0], [1, 0.1, 2]);                       position, size, turn (each optional)
//   put(cart, BALL, paint(0xffcf6b, { glow: 0.9 }), [0, 1, 0], [0.3]);               one number sizes all three ways
//   const { w, h } = fitView(renderer, camera);                                      on every resize
//
// paint(color, { glow, flat, clear, both })  a matt material. `glow` is how much it shines by itself, `flat` shows the facets,
//                                      `clear` below 1 is see-through and `both` shows the inside too. The same request
//                                      returns the same material, so never change or dispose of one: make your own for that.
// put(parent, shape, material, ...)    adds a mesh and returns it. It casts and catches shadows unless see-through.
// part(shape, color, ...)              for crowds: a coloured copy of a shape, placed like put(). Join parts with
//                                      mergeGeometries() and draw them with one material that has `vertexColors: true`.
//                                      It takes the same position, size and turn.
// fitView(renderer, camera)            fits the drawing to the element around the canvas. Returns its size in CSS pixels.
//                                      Only for a PerspectiveCamera.
// onScreen(point, camera, { w, h })    where a THREE.Vector3 is on a drawing of that size, in CSS pixels: { x, y }. `behind`
//                                      is true if the camera looks the other way. It changes the vector.
// drawMany(mesh, count)                after filling in an InstancedMesh: draws the first `count`, and sends only those
// lathe(outline, sides)                a shape turned on a lathe, from a list of [distance from the middle, height]
// It also declares `paints` and `pose`, so a game cannot use those names.
// BOX is 1 wide. BALL, ROD and SPIKE have a radius of 1; ROD and SPIKE are 1 high. All are centred on their middle.
//
// index.html must name these three.js classes, in both lists:
//   always   BoxGeometry, ConeGeometry, CylinderGeometry, SphereGeometry
//   paint    MeshLambertMaterial, and DoubleSide for `both`
//   put      Mesh
//   lathe    LatheGeometry, Vector2
//   part     BufferAttribute, Color, Object3D (and mergeGeometries, from three/addons/utils/BufferGeometryUtils.js)

const BOX = new THREE.BoxGeometry(1, 1, 1);
const BALL = new THREE.SphereGeometry(1, 18, 12);
const ROD = new THREE.CylinderGeometry(1, 1, 1, 14);
const SPIKE = new THREE.ConeGeometry(1, 1, 10);

const paints = new Map();
const paint = (color, { glow = 0, flat = false, clear = 1, both = false } = {}) => {
  const key = [color, glow, flat, clear, both].join();
  if (!paints.has(key)) {
    paints.set(key, new THREE.MeshLambertMaterial({
      color, flatShading: flat, emissive: glow ? color : 0, emissiveIntensity: glow, transparent: clear < 1, opacity: clear, depthWrite: clear === 1,
      ...(both && { side: THREE.DoubleSide }),
    }));
  }
  return paints.get(key);
};

const pose = (object, [x = 0, y = 0, z = 0] = [], [sx = 1, sy = sx, sz = sx] = [], [rx = 0, ry = 0, rz = 0] = []) => {
  object.position.set(x, y, z);
  object.scale.set(sx, sy, sz);
  object.rotation.set(rx, ry, rz);
  return object;
};
const put = (parent, shape, material, at, size, turn) => {
  const mesh = pose(new THREE.Mesh(shape, material), at, size, turn);
  mesh.castShadow = mesh.receiveShadow = !material.transparent;
  parent.add(mesh);
  return mesh;
};
const part = (shape, color, at, size, turn) => {
  // Only shapes without an index and with the same attributes can be merged.
  const g = shape.index ? shape.toNonIndexed() : shape.clone();
  g.deleteAttribute('uv');
  const placed = pose(new THREE.Object3D(), at, size, turn);
  placed.updateMatrix();
  g.applyMatrix4(placed.matrix);
  const { r, g: green, b } = new THREE.Color(color);
  const colors = new Float32Array(g.attributes.position.count * 3);
  for (let i = 0; i < colors.length; i += 3) colors.set([r, green, b], i);
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return g;
};

const onScreen = (point, camera, { w, h }) => {
  point.project(camera);
  return { x: (point.x + 1) / 2 * w, y: (1 - point.y) / 2 * h, behind: point.z > 1 };
};
const drawMany = (mesh, count) => {
  mesh.count = count;
  for (const [data, each] of [[mesh.instanceMatrix, 16], [mesh.instanceColor, 3]]) {
    if (!data) continue;
    data.clearUpdateRanges();
    data.addUpdateRange(0, count * each);
    data.needsUpdate = true;
  }
};
const lathe = (outline, sides = 24) => new THREE.LatheGeometry(outline.map(([r, y]) => new THREE.Vector2(r, y)), sides);

const fitView = (renderer, camera) => {
  const box = renderer.domElement.parentElement;
  const w = Math.max(1, box.clientWidth), h = Math.max(1, box.clientHeight);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  return { w, h };
};
