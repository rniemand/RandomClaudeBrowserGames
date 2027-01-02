// Kit: low, round shapes of the vegetable patch. Made for Mulch Ado, and used by its packs.
Assets.kit('mulch-ado', () => {
  const ROUND = new THREE.SphereGeometry(1, 10, 7);
  const KNOB = new THREE.IcosahedronGeometry(1, 1);
  const TINY = new THREE.IcosahedronGeometry(1, 0);
  const TUBE = new THREE.CylinderGeometry(1, 1, 1, 8);
  const CONE = new THREE.ConeGeometry(1, 1, 9);
  const INK = 0x2a1830, WHITE = 0xfff8ea, WOOD = 0x8a5a3a, STEEL = 0xaeb6c8;
  const merge = (...parts) => THREE.mergeGeometries(parts.flat());

  return { ROUND, KNOB, TINY, TUBE, CONE, INK, WHITE, WOOD, STEEL, merge };
});
