// Kit: boxes, cones, balls and roofs in one call each, for shapes coloured by vertex. Its `part` is its own, not the shared one. Made for Every Crumb, and used by its packs.
Assets.kit('every-crumb', () => {
  // One coloured, flat-shaded part. y is the height of its underside, or its middle for balls.
  function part(g, color, x, y, z, { rx = 0, ry = 0, rz = 0 } = {}) {
    if (g.index) g = g.toNonIndexed();
    g.deleteAttribute('uv');
    g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)));
    g.translate(x, y, z);
    g.computeVertexNormals();
    const c = new THREE.Color(color);
    const n = g.attributes.position.count;
    const colors = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) colors.set([c.r, c.g, c.b], i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return g;
  }
  const B = (w, h, d, color, x = 0, y = 0, z = 0, turn) => part(new THREE.BoxGeometry(w, h, d), color, x, y + h / 2, z, turn);
  const C = (top, bottom, h, n, color, x = 0, y = 0, z = 0, turn) => part(new THREE.CylinderGeometry(top, bottom, h, n), color, x, y + h / 2, z, turn);
  const S = (r, color, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, detail = 1, turn) => part(new THREE.IcosahedronGeometry(r, detail).scale(sx, sy, sz), color, x, y, z, turn);
  const each = (n, fn) => Array.from({ length: n }, (_, i) => fn(i, (i / n) * Math.PI * 2)).flat();

  return { part, B, C, S, each };
});
