// Kit: walls, decks, pipes and lamps of a train that is a home. Made for Running Late, and used by its packs.
// Needs: scene.js.
Assets.kit('running-late', () => {
  const CELL = { w: 2.4, h: 2.15, d: 2.7 };
  const merge = parts => THREE.mergeGeometries(parts);
  const ICO = new THREE.IcosahedronGeometry(1, 0);

  const lit = (color, by) => new THREE.Color(color).multiplyScalar(by).getHex();
  const pipe = (color, at, long, r = 0.06, turn = [0, 0, 0]) => part(ROD, color, at, [r, long, r], turn);
  const FLAT = [0, 0, Math.PI / 2], DEEPWISE = [Math.PI / 2, 0, 0];

  // ---- scenery ----
  // Each region has three stretches of country, drawn over and over. They repeat every WIDE.
  const WIDE = 120, BACK = -95, FRONT = 110;

  return { CELL, merge, ICO, lit, pipe, FLAT, DEEPWISE, WIDE, BACK, FRONT };
});
