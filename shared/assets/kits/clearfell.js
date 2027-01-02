// Kit: `build` joins coloured parts into one flat-shaded shape that is darker below, and the shapes for it. Made for Clearfell, and used by its packs.
// Needs: basics.js.
Assets.kit('clearfell', () => {
  const TAU = Math.PI * 2;
  const PAINT = '#ff5a1f'; // marking paint
  // Joins coloured shapes into one flat-shaded geometry. Lower parts are drawn darker.
  function build(parts, { shade = 0.45, height = 1.6 } = {}) {
    const list = parts.map(([geometry, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0]) => {
      const g = geometry.index ? geometry.toNonIndexed() : geometry;
      g.deleteAttribute('uv');
      g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)));
      g.translate(x, y, z);
      g.computeVertexNormals();
      const c = new THREE.Color(color);
      const at = g.attributes.position;
      const colors = new Float32Array(at.count * 3);
      for (let i = 0; i < at.count; i++) {
        const k = 1 - shade + shade * clamp(at.getY(i) / height, 0, 1);
        colors.set([c.r * k, c.g * k, c.b * k], i * 3);
      }
      g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      return g;
    });
    return THREE.mergeGeometries(list);
  }
  const cone = (r, h, n = 6) => new THREE.ConeGeometry(r, h, n);
  const rod = (a, b, h, n = 5) => new THREE.CylinderGeometry(a, b, h, n);
  const ball = (r, d = 0) => new THREE.IcosahedronGeometry(r, d);
  const box = (x, y, z) => new THREE.BoxGeometry(x, y, z);

  return { build, cone, rod, ball, box, PAINT, TAU };
});
