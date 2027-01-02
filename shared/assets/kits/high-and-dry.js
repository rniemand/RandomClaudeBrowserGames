// Kit: stone, bronze and blossom, and `bit` and `join` for shapes that also glow. Made for High and Dry, and used by its packs.
// Needs: scene.js.
Assets.kit('high-and-dry', () => {
  const TAU = Math.PI * 2;

  const STONE = 0xf3e6d0, STONE2 = 0xe2cdaa, ROOF = 0xe06a45, TEAL = 0x2f9c9a, GOLD = 0xf5b93d, LEAF = 0x6aa84a, LEAF2 = 0x3f8453, BLOSSOM = 0xf49ab0, WOOD = 0x8a5a3c, BLUE = 0x3b6fb5, LAMP = 0xffc977, WHITE = 0xfffaf0, BRONZE = 0x58a893, DARK = 0x4a3a4c;
  const BLOB = new THREE.IcosahedronGeometry(1, 1);
  const DRUM = new THREE.CylinderGeometry(1, 1, 1, 10);
  const TAPER = new THREE.CylinderGeometry(0.72, 1, 1, 8);
  const CONE = new THREE.ConeGeometry(1, 1, 8);
  const DOME = new THREE.SphereGeometry(1, 14, 6, 0, TAU, 0, Math.PI / 2);
  const HOOP = new THREE.TorusGeometry(1, 0.05, 5, 40);

  // Glow above 0 lights up at night. Below 0 it always shines.
  const bit = (shape, color, at, size, turn, glow = 0) => {
    const g = part(shape, color, at, size, turn);
    g.setAttribute('glow', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(glow), 1));
    return g;
  };
  const join = bits => THREE.mergeGeometries(bits);

  const window8 = (y, r, h = 0.3, w = 0.16, n = 8) => Array.from({ length: n }, (_, i) => bit(BOX, LAMP, [Math.cos((i / n) * TAU) * r, y, Math.sin((i / n) * TAU) * r], [0.08, h, w], [0, (-i / n) * TAU, 0], 1.8));
  const column = (x, z, h, r = 0.09) => [bit(DRUM, WHITE, [x, h / 2, z], [r, h, r]), bit(BOX, STONE, [x, h, z], [r * 3, 0.07, r * 3])];

  return { TAU, STONE, STONE2, ROOF, TEAL, GOLD, LEAF, LEAF2, BLOSSOM, WOOD, BLUE, LAMP, WHITE, BRONZE, DARK, BLOB, DRUM, TAPER,
    CONE, DOME, HOOP, bit, join, window8, column };
});
