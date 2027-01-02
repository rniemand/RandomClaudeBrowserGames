// Which models of the shared library Nightshift uses. They live in shared/assets/: change or add them there.
const { INK, CREAM, CORAL, GOLD, OAK, VASES } = Assets.kit('nightshift');
const vaseModel = Assets.maker('museum-vase');
const catModel = Assets.maker('burglar-cat');
const guardModel = Assets.maker('museum-guard');
const cameraModel = Assets.maker('security-camera');
const lootModel = (id, ...args) => Assets.make('loot-' + Assets.slug(id), ...args);

// Nightshift: the building, the cat, the guards and the exhibits, all from simple shapes. Uses shared/scene.js.
// A tile is 1 wide. x is right, z is down the map, y is up. Everything that turns faces +x at rest.

const WALL = 0.95; // how high the walls are: low, so that they hide little
// Two shades of floor for each storey, in order.
const FLOORING = [[0x6f97a0, 0x678e98], [0x8d86ad, 0x857ea6], [0x7ba08b, 0x739882], [0xa58c80, 0x9d8478], [0x7491b5, 0x6c89ad], [0x9a9d7c, 0x929574], [0x5f93a3, 0x588b9b], [0xa98398, 0xa17b90], [0x8792a0, 0x7f8a98], [0x6d9f9a, 0x659792]];

// Everything that never moves. Tables are apart, as they go see-through over the cat.
function building(floor) {
  const parts = [], tables = [], group = new THREE.Group();
  const [light, dark] = FLOORING[FLOORS.indexOf(floor)];
  const { map } = floor, h = map.length, w = map[0].length;
  const is = (x, y, set) => set.includes(map[y]?.[x] ?? '#');
  parts.push(part(BOX, INK, [w / 2, -0.32, h / 2], [w + 0.5, 0.4, h + 0.5]));
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const c = map[y][x], cx = x + 0.5, cz = y + 0.5;
    if (c === '#') {
      parts.push(part(BOX, INK, [cx, WALL / 2 - 0.1, cz], [1, WALL, 1]));
      parts.push(part(BOX, CREAM, [cx, WALL - 0.08, cz], [1, 0.05, 1]));
      continue;
    }
    parts.push(part(BOX, (x + y) % 2 ? light : dark, [cx, -0.06, cz], [1, 0.1, 1]));
    if (c === 'C') {
      parts.push(part(BOX, 0x4b3f6b, [cx, 0.65, cz], [1, 1.3, 1]), part(BOX, 0x7568a3, [cx, 1.32, cz], [1, 0.06, 1]));
    } else if (c === ',') {
      for (const at of [-0.32, 0, 0.32]) parts.push(part(BOX, 0xf0c64a, [cx, 0.01, cz + at], [0.94, 0.04, 0.27], [0, at * 0.25, 0]));
      for (const at of [-0.32, 0.32]) for (const side of [-0.38, 0.38]) parts.push(part(BOX, INK, [cx + side, 0.035, cz + at], [0.07, 0.02, 0.07]));
    } else if (c === '=') {
      const across = is(x - 1, y, '#C') && is(x + 1, y, '#C'); // whether the wall runs left to right
      const post = across ? [0.16, 0.72, 0.7] : [0.7, 0.72, 0.16];
      for (const s of [-0.43, 0.43]) parts.push(part(BOX, CORAL, across ? [cx + s, 0.32, cz] : [cx, 0.32, cz + s], post));
      parts.push(part(BOX, 0xffc9a8, [cx, 0, cz], [1, 0.03, 1]));
    } else if (c === 't') {
      tables.push(part(BOX, OAK, [cx, 0.6, cz], [1, 0.08, 1]));
      // A cloth's edge and legs only where the table ends.
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!is(x + dx, y + dy, 't')) tables.push(part(BOX, 0xf0d9b0, [cx + dx * 0.47, 0.645, cz + dy * 0.47], dx ? [0.06, 0.02, 1] : [1, 0.02, 0.06]));
      for (const dx of [-1, 1]) for (const dy of [-1, 1]) if (!is(x + dx, y, 't') && !is(x, y + dy, 't')) tables.push(part(BOX, 0x7a4e33, [cx + dx * 0.4, 0.28, cz + dy * 0.4], [0.1, 0.56, 0.1]));
    } else if (c === 'v' || c === 'p') {
      parts.push(part(BOX, CREAM, [cx, 0.09, cz], [0.94, 0.18, 0.94]), part(BOX, 0xffffff, [cx, 0.2, cz], [0.76, 0.06, 0.76]));
      if (c === 'p') parts.push(part(BOX, GOLD, [cx, 0.1, cz + 0.475], [0.36, 0.1, 0.02]));
    } else if (c === 'E') {
      parts.push(part(BOX, 0xdff3ff, [cx, 0, cz], [0.94, 0.04, 0.94]));
      for (const s of [-0.2, 0.2]) parts.push(part(BOX, 0x9cc7e0, [cx + s * 2.2, 0.03, cz], [0.06, 0.03, 0.94]), part(BOX, 0x9cc7e0, [cx, 0.03, cz + s * 2.2], [0.94, 0.03, 0.06]));
      parts.push(part(BOX, 0x9cc7e0, [cx, 0.03, cz], [0.05, 0.03, 0.9]), part(BOX, 0x9cc7e0, [cx, 0.03, cz], [0.9, 0.03, 0.05]));
    } else if (c === '*') {
      parts.push(part(ROD, 0x8f2f45, [cx, 0.05, cz], [0.4, 0.12, 0.4]), part(ROD, GOLD, [cx, 0.02, cz], [0.45, 0.08, 0.45]));
    }
  }
  const mesh = (list, material) => {
    const m = new THREE.Mesh(mergeGeometries(list), material);
    m.castShadow = m.receiveShadow = true;
    group.add(m);
    return m;
  };
  mesh(parts, new THREE.MeshLambertMaterial({ vertexColors: true }));
  group.tables = tables.length ? mesh(tables, new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true })) : null;
  return group;
}
