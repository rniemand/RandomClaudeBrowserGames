// Actors: a mouse in parts to be tinted, drawn many at a time, and a snail. First made for Rubble and Squeak. How to use it: ../README.md.
// Needs: scene.js, kits/rubble-and-squeak.js.
Assets.pack('actors/garden-mice', {
  'mouse-parts': { title: 'Mouse in a coat, in parts', tags: 'animal mouse person' },
  'shiny-snail': { title: 'Snail', tags: 'animal' },
}, () => {
  const { tint, metric, placed, matter, WOOD } = Assets.kit('rubble-and-squeak');

  // ---- mice ----
  const mouseParts = () => {
    const fur = 0xffffff, pink = 0xf2b0a4, black = 0x14100e, ball = new THREE.SphereGeometry(1, 10, 7);
    const p = (at, size, color, turn) => tint(metric(placed(ball, at, turn, size)), color);
    const tail = [], q = [];
    for (let i = 0; i < 9; i++) { const t = i / 8; q.push([Math.sin(t * 3) * 0.09, 0.13 + t * t * 0.36, -0.2 - t * 0.42]); }
    for (let i = 0; i < 8; i++) { const [a, b] = [q[i], q[i + 1]], d = b.map((v, n) => v - a[n]); tail.push(tint(metric(placed(new THREE.CylinderGeometry(0.022 - i * 0.0018, 0.024 - i * 0.0018, Math.hypot(...d) * 1.15, 5), a.map((v, n) => (v + b[n]) / 2), [Math.atan2(d[2], d[1]), 0, -d[0] * 2])), pink)); }
    const body = THREE.mergeGeometries([
      p([0, 0.34, 0], [0.19, 0.25, 0.17], fur), p([0, 0.68, 0.03], [0.17, 0.155, 0.17], fur), p([0, 0.64, 0.18], [0.085, 0.075, 0.12], fur), p([0, 0.655, 0.3], [0.026, 0.022, 0.022], pink),
      ...[-1, 1].flatMap(s => [p([s * 0.155, 0.86, -0.02], [0.12, 0.125, 0.03], fur, [0, s * 0.25, 0]), p([s * 0.152, 0.86, 0.004], [0.088, 0.092, 0.024], pink, [0, s * 0.25, 0]), p([s * 0.085, 0.715, 0.163], [0.028, 0.034, 0.022], black), p([s * 0.079, 0.728, 0.183], [0.009, 0.009, 0.007], 0xffffff)]),
      ...tail,
    ]);
    const coat = THREE.mergeGeometries([p([0, 0.33, 0.004], [0.205, 0.2, 0.19], 0xffffff), p([0, 0.5, 0.005], [0.15, 0.06, 0.14], 0xe0e0e0), ...[0.28, 0.36, 0.43].map(y => p([0, y, 0.19 - Math.abs(y - 0.33) * 0.25], [0.016, 0.016, 0.01], 0x3a2a1c))]);
    // Both hang from the joint at their top.
    const arm = THREE.mergeGeometries([p([0, -0.09, 0], [0.046, 0.12, 0.046], 0xffffff), p([0, -0.2, 0.01], [0.042, 0.042, 0.042], pink)]);
    const leg = THREE.mergeGeometries([p([0, -0.06, 0], [0.065, 0.09, 0.065], 0xffffff), p([0, -0.14, 0.05], [0.055, 0.03, 0.1], pink)]);
    return { body, coat, arm, leg };
  };

  function snailModel() {
    const g = new THREE.Group(), skin = matter({ color: 0xb79a72, roughness: 0.42 }), shell = matter({ color: 0xa9683a, roughness: 0.3 }), pale = matter({ color: 0xe0b987, roughness: 0.35 });
    put(g, BALL, skin, [0, 0.13, 0.05], [0.2, 0.14, 0.72]);
    g.head = new THREE.Group();
    g.head.position.set(0, 0.16, 0.62);
    put(g.head, BALL, skin, [0, 0.13, 0.04], [0.14, 0.2, 0.15]);
    for (const s of [-1, 1]) { put(g.head, ROD, skin, [s * 0.08, 0.38, 0.08], [0.02, 0.24, 0.02], [0.25, 0, -s * 0.25]); put(g.head, BALL, matter({ color: 0x1b1512, roughness: 0.1 }), [s * 0.115, 0.5, 0.115], [0.036]); }
    g.add(g.head);
    for (let i = 0; i < 40; i++) { const t = i / 40, a = t * 14.5, r = 0.36 * (1 - t) ** 0.8; put(g, BALL, i % 5 === 4 ? pale : shell, [0, 0.5 + Math.sin(a) * r * 0.75, -0.06 + Math.cos(a) * r * 0.75], [0.14 + 0.1 * t, 0.22 * (1 - t) + 0.06, 0.22 * (1 - t) + 0.06]); }
    // The basket sits on top.
    const cane = matter({ color: 0xc99a5b, map: WOOD, roughness: 0.8 });
    for (let i = 0; i < 4; i++) put(g, new THREE.TorusGeometry(0.42 + i * 0.02, 0.035, 5, 22), cane, [0, 0.98 + i * 0.065, -0.06], [1], [Math.PI / 2, 0, 0]);
    put(g, ROD, cane, [0, 0.96, -0.06], [0.42, 0.03, 0.42]);
    return g;
  }

  return {
    'mouse-parts': mouseParts,
    'shiny-snail': snailModel,
  };
});
