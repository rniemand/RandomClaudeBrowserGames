// Kit: short names for coloured parts, faces and feet, and the colours of the kitchen. Made for Loaf and Order, and used by its packs.
// Needs: scene.js.
Assets.kit('loaf-and-order', () => {
  const LOW = new THREE.SphereGeometry(1, 9, 6), TINY = new THREE.SphereGeometry(1, 5, 4), HOOP = new THREE.TorusGeometry(1, 0.42, 6, 12), THIN = new THREE.TorusGeometry(1, 0.14, 5, 16), LUMP = new THREE.IcosahedronGeometry(1, 0), PIPE = new THREE.CylinderGeometry(1, 1, 1, 9);
  const cube = (color, at, size, turn) => part(BOX, color, at, size, turn), blob = (color, at, size, turn) => part(LOW, color, at, size, turn), dot = (color, at, size, turn) => part(TINY, color, at, size, turn);
  const rod = (color, at, size, turn) => part(PIPE, color, at, size, turn), cone = (color, at, size, turn) => part(SPIKE, color, at, size, turn), hoop = (color, at, size, turn) => part(HOOP, color, at, size, turn), ring = (color, at, size, turn) => part(THIN, color, at, size, turn), lump = (color, at, size, turn) => part(LUMP, color, at, size, turn);
  const LIE = [Math.PI / 2, 0, 0], ACROSS = [0, 0, Math.PI / 2];
  const INK = 0x2a1a20, WHITE = 0xffffff, STEEL = 0xb9c4cf, DARK = 0x3b3f4a, WOOD = 0xc08a52, RED = 0xe0483a, GOLD = 0xf0b32e, CREAM = 0xfff1cf, BLUE = 0x3f83d6, CRUST = 0xc77a34;

  // ---- buns ---- White is the dough, which the crowd colours from pale to golden brown.
  const face = (y, z, r, apart = 1.5) => [-1, 1].map(s => [dot(WHITE, [s * r * apart, y, z], [r, r * 1.15, r * 0.6]), dot(INK, [s * r * apart * 0.92, y, z + r * 0.45], [r * 0.52, r * 0.68, r * 0.35])]);

  return { cube, blob, dot, rod, cone, hoop, ring, lump, LIE, ACROSS, INK, WHITE, STEEL, DARK, WOOD, RED, GOLD, BLUE, face };
});
