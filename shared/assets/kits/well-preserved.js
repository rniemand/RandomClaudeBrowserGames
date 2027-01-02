// Kit: wood, copper, cream and jam, and `join` for the parts of a shape. Made for Well Preserved, and used by its packs.
// Needs: random.js.
Assets.kit('well-preserved', () => {
  const PEBBLE = new THREE.IcosahedronGeometry(1, 0);
  const LUMP = new THREE.IcosahedronGeometry(1, 1);
  const RING = new THREE.TorusGeometry(1, 0.22, 6, 16);
  const LID = new THREE.CylinderGeometry(1, 1, 1, 10);

  const join = parts => THREE.mergeGeometries(parts);
  const seeded = seed => { const d = dice(seed); return (low, high) => low + d.fraction() * (high - low); };

  const WOOD = 0xb97a45, WOOD2 = 0x8f5a33, IRON = 0x59606e, STEEL = 0xaeb8c2, COPPER = 0xd4793f, CREAM = 0xfff0d2, GOLD = 0xf2b632, JAM = 0xc92a52, LEAF = 0x4f9a45, LEAF2 = 0x3c7f3c;

  return { PEBBLE, LUMP, RING, LID, join, seeded, WOOD, WOOD2, IRON, STEEL, COPPER, CREAM, GOLD, JAM, LEAF, LEAF2 };
});
