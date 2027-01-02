// Things: eight needles to find in a haystack, about 1 high. Cleopatra's is 21. First made for The Last Straw. How to use it: ../README.md.
// Needs: basics.js, random.js, textures.js, scene.js, kits/last-straw.js.
Assets.pack('things/needles', {
  'needle-plain': { title: 'Needle: plain', tags: 'needle find' },
  'needle-pin': { title: 'Needle: pin', tags: 'needle find' },
  'needle-baton': { title: 'Needle: baton', tags: 'needle find' },
  'needle-compass': { title: 'Needle: compass', tags: 'needle find' },
  'needle-pine': { title: 'Needle: pine', tags: 'needle find' },
  'needle-quill': { title: 'Needle: quill', tags: 'needle find' },
  'needle-gauge': { title: 'Needle: gauge', tags: 'needle find' },
  'needle-obelisk': { title: 'Needle: obelisk', tags: 'needle find' },
}, () => {
  const { group, rod, metal, RING, plain, ROUND, SOFT, PI, TUBE, lamp, bake } = Assets.kit('last-straw');

  // ---- needles, standing up, about 1 high. Cleopatra's is 21 ----
  const needleShape = (color, thick = 0.028) => { const g = group(); rod(g, metal(color, 0.18), [0, 0, 0], [0, 0.94, 0], 0.003, thick); put(g, RING, metal(color, 0.18), [0, 0.93, 0], [thick * 0.9, 0.075, 0.05]); return g; };
  const glyphs = once(() => standard({ roughness: 0.75, color: 0xe2b184, map: canvasTexture(256, 1024, (c, w, h) => {
    c.fillStyle = '#f4ead8';
    c.fillRect(0, 0, w, h);
    c.fillStyle = c.strokeStyle = '#8a5f3c';
    c.lineWidth = 7;
    // Eight pictures down each side. Most of them are about cats.
    const draw = [
      () => { c.beginPath(); c.arc(0, 0, 26, 0, 7); c.fill(); for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 25, -44); c.lineTo(s * 26, 0); c.lineTo(s * 3, -18); c.fill(); } },
      () => { for (const y of [-18, 0, 18]) { c.beginPath(); c.moveTo(-45, y); for (let i = 0; i < 6; i++) c.lineTo(-45 + i * 18, y + (i % 2 ? -8 : 8)); c.stroke(); } },
      () => { c.beginPath(); c.ellipse(-6, 0, 36, 15, 0, 0, 7); c.fill(); c.beginPath(); c.moveTo(24, 0); c.lineTo(50, -18); c.lineTo(50, 18); c.fill(); },
      () => { c.beginPath(); c.ellipse(0, 0, 42, 20, 0, 0, 7); c.stroke(); c.beginPath(); c.arc(0, 0, 11, 0, 7); c.fill(); c.beginPath(); c.moveTo(-6, 20); c.lineTo(-16, 46); c.stroke(); },
      () => { c.beginPath(); c.arc(0, -24, 17, 0, 7); c.stroke(); c.fillRect(-4, -8, 8, 50); c.fillRect(-26, 2, 52, 9); },
      () => { c.beginPath(); c.moveTo(-45, 30); c.lineTo(0, -38); c.lineTo(45, 30); c.fill(); },
    ];
    for (let i = 0; i < 9; i++) { c.save(); c.translate(w / 2, 70 + i * 112); draw[(i * 5 + 0) % 6](); c.restore(); }
    c.strokeRect(38, 10, w - 76, h - 20);
  }) }));
  const NEEDLES = [
    () => needleShape(0xd9dee4),
    () => { const g = group(); rod(g, plain(0x3fa7a0, 0.35), [0, 0, 0], [0, 0.95, 0], 0.006, 0.026); put(g, ROUND, plain(0xd94a5b), [0, 0.97, 0], [0.065]); return g; },
    () => { const g = group(); rod(g, metal(0xe0b23f), [0, 0, 0], [0, 0.25, 0], 0.004, 0.03); put(g, SOFT, plain(0x2b2d33), [0, 0.36, 0], [0.15, 0.3, 0.13]); rod(g, metal(), [0, 0.5, 0], [0.28, 0.95, 0], 0.035); return g; },
    () => { const g = group(); for (const [s, color] of [[-1, 0xd33a2f], [1, 0xe8ecef]]) put(g, new THREE.ConeGeometry(1, 1, 4), metal(color, 0.35), [0, 0.5 - s * 0.23, 0], [0.1, 0.46, 0.03], [s < 0 ? 0 : PI, 0, 0]); put(g, TUBE, metal(0xe0b23f), [0, 0.5, 0], [0.05, 0.08, 0.05], [PI / 2, 0, 0]); return g; },
    () => { const g = group(); for (const s of [-1, 1]) rod(g, plain(0x4f9a4c), [0, 0.08, 0], [s * 0.1, 0.95, 0], 0.024, 0.005); rod(g, plain(0x7a5433), [0, 0, 0], [0, 0.13, 0], 0.035); return g; },
    () => { const g = group(), c = [0xe8d9bb, 0x7d624b, 0xe8d9bb, 0x5b4636]; for (let i = 0; i < 4; i++) rod(g, plain(c[i]), [0, i * 0.24, 0], [0, (i + 1) * 0.24, 0], 0.045 - i * 0.011, 0.045 - (i + 1) * 0.011 + 0.0005); return g; },
    () => { const g = group(); rod(g, lamp(0xff4a2e, 0.5), [0, 0.1, 0], [0, 0.98, 0], 0.045, 0.006); put(g, TUBE, metal(0x555b63), [0, 0.12, 0], [0.11, 0.06, 0.11], [PI / 2, 0, 0]); put(g, ROUND, metal(0xe0b23f), [0, 0.12, 0.04], [0.05]); return g; },
    () => {
      const g = group(), side = new THREE.CylinderGeometry(0.72, 1.08, 18.6, 4, 1, true).toNonIndexed(), uv = side.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * 4);
      side.computeVertexNormals();
      const map = glyphs();
      map.map.wrapS = THREE.RepeatWrapping;
      put(g, side, map, [0, 10.4, 0], [1.35, 1, 1.35], [0, PI / 4, 0]);
      put(g, new THREE.ConeGeometry(0.72, 1.3, 4), metal(0xf0c24b, 0.25), [0, 20.35, 0], [1.35, 1, 1.35], [0, PI / 4, 0]);
      put(g, BOX, plain(0xc99a72), [0, 0.55, 0], [2.9, 1.1, 2.9]);
      return g;
    },
  ];

  const needleModel = n => bake(NEEDLES[n]());

  return {
    'needle-plain': (...args) => needleModel(0, ...args),
    'needle-pin': (...args) => needleModel(1, ...args),
    'needle-baton': (...args) => needleModel(2, ...args),
    'needle-compass': (...args) => needleModel(3, ...args),
    'needle-pine': (...args) => needleModel(4, ...args),
    'needle-quill': (...args) => needleModel(5, ...args),
    'needle-gauge': (...args) => needleModel(6, ...args),
    'needle-obelisk': (...args) => needleModel(7, ...args),
  };
});
