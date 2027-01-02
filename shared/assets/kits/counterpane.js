// Kit: small round shapes of the sewing box. They are placed by the middle of their underside, and turned by { rx, ry, rz }. Made for Counterpane, and used by its packs.
Assets.kit('counterpane', () => {
  function part(g, color, x = 0, y = 0, z = 0, { rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1 } = {}) {
    if (g.index) g = g.toNonIndexed();
    g.deleteAttribute('uv');
    g.scale(sx, sy, sz);
    g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)));
    g.translate(x, y, z);
    const c = new THREE.Color(color);
    const n = g.attributes.position.count;
    const colors = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) colors.set([c.r, c.g, c.b], i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return g;
  }
  // Boxes and tubes are placed by the middle of their underside, balls and rings by their centre.
  const slab = (w, h, d, color, x = 0, y = 0, z = 0, turn) => part(new THREE.BoxGeometry(w, h, d), color, x, y + h / 2, z, turn);
  const tube = (top, bottom, h, color, x = 0, y = 0, z = 0, turn, n = 14) => part(new THREE.CylinderGeometry(top, bottom, h, n), color, x, y + h / 2, z, turn);
  const ball = (r, color, x = 0, y = 0, z = 0, turn, n = 14) => part(new THREE.SphereGeometry(r, n, Math.ceil(n * 0.7)), color, x, y, z, turn);
  const hoop = (r, thick, color, x = 0, y = 0, z = 0, turn) => part(new THREE.TorusGeometry(r, thick, 7, 20), color, x, y, z, turn);
  const around = (n, make, from = 0) => Array.from({ length: n }, (_, i) => make((i / n) * Math.PI * 2 + from, i)).flat();
  const flat = { rx: Math.PI / 2 };
  const star = (r, color, x, y, z, turn = {}) =>
    around(5, a => part(new THREE.ConeGeometry(r * 0.42, r, 4).translate(0, r * 0.5, 0).scale(1, 1, 0.55).rotateZ(a), color, x, y, z, turn));

  return { part, slab, tube, ball, hoop, around, flat, star };
});
