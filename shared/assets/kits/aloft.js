// Kit: boxes, drums, balls and trees in one call each, as shapes coloured by vertex. Their `aGlow` says what shines: above 0 at night, below 0 always. Made for Aloft, and used by its packs.
Assets.kit('aloft', () => {
  const col = new THREE.Color();
  function paint(g, color, glow = 0) {
    if (g.index) g = g.toNonIndexed();
    g.deleteAttribute('uv');
    g.computeVertexNormals();
    const n = g.attributes.position.count,
      c = new Float32Array(n * 3);
    col.set(color);
    for (let i = 0; i < n; i++) col.toArray(c, i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    g.setAttribute('aGlow', new THREE.BufferAttribute(new Float32Array(n).fill(glow), 1));
    return g;
  }
  const box = (w, h, d, x, y, z, c, glow, ry = 0) =>
    paint(new THREE.BoxGeometry(w, h, d).rotateY(ry).translate(x, y + h / 2, z), c, glow);
  const cyl = (a, b, h, x, y, z, c, seg = 8, glow, ry = 0) =>
    paint(new THREE.CylinderGeometry(a, b, h, seg).rotateY(ry).translate(x, y + h / 2, z), c, glow);
  const ball = (r, x, y, z, c, glow, sy = 1, d = 1) =>
    paint(new THREE.IcosahedronGeometry(r, d).scale(1, sy, 1).translate(x, y, z), c, glow);
  const LAMP = '#ffc562';

  const spots = [
    [0, 0],
    ...[0, 1, 2, 3, 4, 5].map(i => [Math.cos((i * Math.PI) / 3) * 0.54, Math.sin((i * Math.PI) / 3) * 0.54]),
  ];
  const pick = (R, a) => a[Math.floor(R() * a.length)];
  const tree = (x, y, z, s, c) => [
    cyl(0.03, 0.04, 0.12 * s, x, y, z, '#6b4a34', 5),
    cyl(0, 0.17 * s, 0.4 * s, x, y + 0.1 * s, z, c, 6),
  ];
  // How large a building of a level is, about 1 more per doubling, and what its moving parts go by.
  const sizeOf = lv => Math.log2(lv + 1);
  const sailH = size => 0.85 + size * 0.11;
  // [x, z, height] of each. There are more at levels 10, 25 and 50.
  const chimneys = (size, lv) =>
    [[0.33, -0.3], [-0.33, 0.3], [0.33, 0.3], [-0.33, -0.3]]
      .slice(0, 1 + (lv < 10 ? 0 : lv < 25 ? 1 : lv < 50 ? 2 : 3))
      .map(([x, z], i) => [x, z, 0.7 + size * 0.07 - i * 0.08]);

  return { paint, box, cyl, ball, LAMP, spots, pick, tree, sizeOf, sailH, chimneys };
});
