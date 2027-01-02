// Kit: low, round shapes for a giant garden. Made for Bee Line, and used by its packs.
Assets.kit('bee-line', () => {
  const ROUND = new THREE.IcosahedronGeometry(1, 1);
  const SMOOTH = new THREE.SphereGeometry(1, 12, 8);
  const TINY = new THREE.IcosahedronGeometry(1, 0);
  const INK = 0x33202e, HONEY = 0xffc21a;
  const merge = (...parts) => THREE.mergeGeometries(parts);

  return { ROUND, SMOOTH, TINY, INK, HONEY, merge };
});
