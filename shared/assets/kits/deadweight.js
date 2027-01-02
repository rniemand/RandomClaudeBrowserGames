// Kit: the paints of the harbour, and blocks and flat outlines given a depth. Made for Deadweight, and used by its packs.
// Needs: scene.js.
Assets.kit('deadweight', () => {
  const DEEP = 1.8; // how far cargo reaches from front to back
  const PAINT = {
    oak: paint(0xa9744a), dark: paint(0x5d4037), pale: paint(0xe3c9a0), brass: paint(0xd9a53c), iron: paint(0x46525c), white: paint(0xf4f6f3),
    rhubarb: paint(0xcf2f62), sea: paint(0x2d7d7b), slate: paint(0x51606b), stone: paint(0xb9bfb8), ink: paint(0x1d2b3a), blush: paint(0xf0b7b5),
    cheese: paint(0xf0b840), rind: paint(0xe08a2c), sage: paint(0x86a58c), mauve: paint(0x8d7aa0), sky: paint(0x9cc7cf), orange: paint(0xee8434),
    ice: paint(0xc9eef5, { clear: 0.78 }), glass: paint(0xffe9a8, { glow: 0.5 }), copper: paint(0x5fa394),
  };

  // A box given by its left, bottom, right and top, as `slab()` in sim.js, with its depth and how far forward it is.
  const block = (g, mat, [l, b, r, t], deep = DEEP, z = 0) => put(g, BOX, mat, [(l + r) / 2, (b + t) / 2, z], [r - l, t - b, deep]);
  // Any flat outline, given a depth.
  const prisms = new Map();
  const prism = (g, mat, corners, deep = DEEP, z = 0) => {
    const key = JSON.stringify([corners, deep]);
    if (!prisms.has(key)) {
      const shape = new THREE.Shape();
      corners.forEach(([x, y], i) => (i ? shape.lineTo(x, y) : shape.moveTo(x, y)));
      prisms.set(key, new THREE.ExtrudeGeometry(shape, { depth: deep, bevelEnabled: false }).translate(0, 0, -deep / 2));
    }
    return put(g, prisms.get(key), mat, [0, 0, z]);
  };

  const RING = new THREE.TorusGeometry(1, 0.12, 6, 24);

  return { DEEP, PAINT, block, prism, RING };
});
