// Kit: groups, capsules, hoops, eyes and smiles of the birthday party. Made for A Million Candles, and used by its packs.
// Needs: scene.js.
Assets.kit('a-million-candles', () => {
  const INK = 0x3b1d2b;
  const CAPSULE = new THREE.CapsuleGeometry(1, 2, 4, 10);
  const HOOP = new THREE.TorusGeometry(1, 0.09, 8, 32);
  const DOME = new THREE.SphereGeometry(1, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2);
  const group = (parent, at, size, turn) => {
    const g = pose(new THREE.Group(), at, size, turn);
    parent?.add(g);
    return g;
  };
  const WHITE = paint(0xffffff), DARK = paint(INK), GLASS = paint(0xbfeaff, { clear: 0.45 });
  const both = fn => [-1, 1].map(fn);

  // ---- characters ----
  const eyes = (g, y, z, apart = 0.13, size = 1) => both(s => {
    put(g, BALL, WHITE, [s * apart, y, z], [0.085 * size, 0.1 * size, 0.05 * size]);
    put(g, BALL, DARK, [s * apart * 0.94, y, z + 0.035 * size], [0.045 * size, 0.06 * size, 0.03 * size]);
  });
  const smile = (g, y, z, c = INK) => put(g, BALL, paint(c), [0, y, z], [0.075, 0.035, 0.03]);

  const JELLIES = [0xff4d8d, 0x6fdc4a, 0xffa51f, 0x4db8ff, 0xb46bff, 0xff5a43];

  return { INK, CAPSULE, HOOP, DOME, group, WHITE, DARK, GLASS, both, eyes, smile, JELLIES };
});
