// Scenery: places at the edge of a small town where birds gather at dusk. One shape each, about 1 to 3 wide, to go with roll-places. First made for Murmuration. How to use it: ../README.md.
// Needs: basics.js, scene.js.
Assets.pack('scenery/evening-places', {
  'dusk-pylon': { title: 'Pylon with its wires', tags: 'electricity power tower steel landscape' },
  'dusk-water-tower': { title: 'Water tower', tags: 'building tank landscape' },
  'dusk-bandstand': { title: 'Bandstand', tags: 'building music park pavilion' },
  'dusk-stones': { title: 'Ring of standing stones', tags: 'rock circle henge ruin landscape' },
  'dusk-greenhouse': { title: 'Greenhouse', tags: 'building glass garden' },
  'dusk-reeds': { title: 'Reeds', tags: 'plant water marsh bulrush cattail' },
  'dusk-barge': { title: 'Canal barge', tags: 'boat ship narrowboat water' },
}, () => {
  const Q = Math.PI / 2, join = parts => THREE.mergeGeometries(parts);
  const TILE = new THREE.CylinderGeometry(1, 1, 1, 8), ROOF = new THREE.ConeGeometry(1, 1, 8);
  const bar = (color, [x, y, z], [u, v, w], thick) => {
    const dx = u - x, dy = v - y, dz = w - z, far = Math.hypot(dx, dy, dz);
    // Turned about x and then z, which takes the y axis to the way the bar goes.
    return part(BOX, color, [(x + u) / 2, (y + v) / 2, (z + w) / 2], [thick, far, thick], [Math.atan2(dz, dy), 0, -Math.asin(clamp(dx / far, -1, 1))]);
  };

  function pylon() {
    const steel = 0x9fb0c2, dark = 0x7e8fa3, parts = [], wide = y => 0.5 * (1 - y / 3.3) + 0.05, corner = (i, y) => [[-1, -1], [1, -1], [1, 1], [-1, 1]][i % 4].map(s => s * wide(y));
    const floors = [0, 0.75, 1.4, 1.95, 2.4, 2.8];
    for (let f = 0; f < floors.length - 1; f++) for (let i = 0; i < 4; i++) {
      const [a, b] = [floors[f], floors[f + 1]], [x, z] = corner(i, a), [u, w] = corner(i, b), [s, t] = corner(i + 1, b), [m, n] = corner(i + 1, a);
      parts.push(bar(steel, [x, a, z], [u, b, w], 0.05), bar(dark, [x, a, z], [s, b, t], 0.028), bar(dark, [m, a, n], [u, b, w], 0.028));
    }
    parts.push(part(SPIKE, steel, [0, 2.98, 0], [0.08, 0.4, 0.08]));
    for (const [y, far] of [[1.95, 1.05], [2.4, 0.85], [2.78, 0.6]]) for (const s of [-1, 1]) {
      parts.push(bar(steel, [0, y + 0.12, 0], [s * far, y, 0], 0.045), bar(steel, [0, y, 0], [s * far, y, 0], 0.045), part(ROD, 0xd9f0ea, [s * far, y - 0.1, 0], [0.035, 0.2, 0.035]));
      // Each wire hangs, in a few straight pieces.
      const hang = z => y - 0.2 - 0.28 * (1 - ((Math.abs(z) - 2.1) / 2.1) ** 2);
      for (let z = -2.1; z < 2; z += 0.7) parts.push(bar(0x5a6676, [s * far, hang(z), z], [s * far, hang(z + 0.7), z + 0.7], 0.014));
    }
    return join(parts);
  }
  function tower() {
    const parts = [part(TILE, 0xc9584a, [0, 2, 0], [0.72, 0.85, 0.72]), part(TILE, 0xf3e6d0, [0, 2.02, 0], [0.735, 0.2, 0.735]), part(ROOF, 0x8c3f3a, [0, 2.68, 0], [0.82, 0.5, 0.82]), part(ROOF, 0x8c3f3a, [0, 1.47, 0], [0.7, 0.22, 0.7], [Math.PI, 0, 0]),
      part(BALL, 0xffd257, [0, 2.96, 0], [0.06]), part(ROD, 0x8f9aa8, [0, 0.75, 0], [0.09, 1.5, 0.09])];
    for (let i = 0; i < 4; i++) {
      const a = i * Q + 0.4, b = a + Q, at = (t, r, y) => [Math.sin(t) * r, y, Math.cos(t) * r];
      parts.push(bar(0x6c5a50, at(a, 0.72, 0), at(a, 0.56, 1.6), 0.09), bar(0x85705f, at(a, 0.66, 0.5), at(b, 0.6, 1.2), 0.035), bar(0x85705f, at(b, 0.66, 0.5), at(a, 0.6, 1.2), 0.035));
    }
    return join(parts);
  }
  function bandstand() {
    const parts = [part(TILE, 0xb9a58c, [0, 0.14, 0], [1.15, 0.28, 1.15]), part(TILE, 0xe9dcc4, [0, 0.3, 0], [1.05, 0.06, 1.05]), part(ROOF, 0x3f8f8a, [0, 1.72, 0], [1.3, 0.56, 1.3]), part(ROOF, 0x52aba4, [0, 2.06, 0], [0.55, 0.42, 0.55]),
      part(TILE, 0xf7f0e0, [0, 1.42, 0], [1.14, 0.1, 1.14]), part(BALL, 0xffd257, [0, 2.32, 0], [0.09]), part(BOX, 0xb9a58c, [0, 0.1, 1.25], [0.55, 0.2, 0.3])];
    for (let i = 0; i < 8; i++) {
      const a = (i + 0.5) * Math.PI / 4, b = a + Math.PI / 4, x = Math.sin(a), z = Math.cos(a);
      parts.push(part(ROD, 0xf7f0e0, [x, 0.87, z], [0.04, 1.1, 0.04]));
      if (i !== 7) parts.push(bar(0xf7f0e0, [x, 0.62, z], [Math.sin(b), 0.62, Math.cos(b)], 0.04), bar(0xf7f0e0, [x, 0.46, z], [Math.sin(b), 0.46, Math.cos(b)], 0.025));
    }
    return join(parts);
  }
  function stones() {
    const parts = [], greys = [0x9aa0a6, 0x8b9299, 0xa9aba8, 0x7f868f];
    for (let i = 0; i < 9; i++) {
      const a = i / 9 * Math.PI * 2, h = 0.85 + ((i * 7) % 5) * 0.11, lean = ((i * 3) % 4 - 1.5) * 0.06;
      parts.push(part(ROD, greys[i % 4], [Math.sin(a) * 1.25, h / 2 - 0.05, Math.cos(a) * 1.25], [0.2, h, 0.12], [lean, a, lean]), part(BALL, greys[i % 4], [Math.sin(a) * 1.25 - Math.sin(lean) * h / 2, h - 0.06, Math.cos(a) * 1.25], [0.2, 0.12, 0.125], [0, a, 0]));
      // Three pairs still carry a stone across.
      if (i % 3 === 0) {
        const b = (i + 0.5) / 9 * Math.PI * 2;
        parts.push(part(BOX, 0xb3b5b0, [Math.sin(b) * 1.2, 1.33, Math.cos(b) * 1.2], [1.05, 0.16, 0.28], [0, b, 0]));
      }
    }
    parts.push(part(BOX, 0x8b9299, [0, 0.12, 0], [0.7, 0.24, 0.36], [0, 0.4, 0]));
    for (let i = 0; i < 9; i += 3) for (const j of [i, i + 1]) {
      const a = j / 9 * Math.PI * 2;
      parts.push(part(ROD, 0xa9aba8, [Math.sin(a) * 1.25, 0.64, Math.cos(a) * 1.25], [0.19, 1.28, 0.13], [0, a, 0]));
    }
    return join(parts);
  }
  function greenhouse() {
    const parts = [part(BOX, 0xa85f48, [0, 0.15, 0], [2, 0.3, 1.2]), part(BOX, 0xa9dcd3, [0, 0.62, 0], [1.9, 0.64, 1.1])], white = 0xf6f8f4;
    for (const s of [-1, 1]) parts.push(part(BOX, 0xbfeae0, [0, 1.17, s * 0.28], [1.9, 0.04, 0.74], [s * 0.72, 0, 0]));
    parts.push(part(new THREE.CylinderGeometry(1, 1, 1, 3), 0xa9dcd3, [0, 1.07, 0], [0.33, 1.88, 0.62], [Q, 0, Q]), part(BOX, white, [0, 1.43, 0], [2, 0.06, 0.06]));
    for (let x = -0.96; x < 1; x += 0.48) for (const s of [-1, 1]) parts.push(part(BOX, white, [x, 0.62, s * 0.56], [0.045, 0.68, 0.045]), part(BOX, white, [x, 1.19, s * 0.28], [0.045, 0.05, 0.78], [s * 0.72, 0, 0]));
    for (const s of [-1, 1]) parts.push(part(BOX, white, [0, 0.96, s * 0.57], [2, 0.05, 0.05]), part(BOX, white, [s * 0.97, 0.62, 0], [0.04, 0.7, 0.34]));
    for (let i = 0; i < 6; i++) parts.push(part(BALL, [0xff8f5a, 0x62b84e, 0xf2545b][i % 3], [-0.75 + i * 0.3, 0.2, 0.72], [0.1, 0.12, 0.1]));
    return join(parts);
  }
  function reeds() {
    const parts = [];
    for (let i = 0; i < 34; i++) {
      const a = i * 2.4, r = 0.17 * Math.sqrt(i), h = 0.75 + ((i * 5) % 7) * 0.09, lean = ((i * 3) % 5 - 2) * 0.05, x = Math.sin(a) * r, z = Math.cos(a) * r;
      parts.push(part(SPIKE, [0xb9a558, 0x9c9a4c, 0xcdb86a][i % 3], [x, h / 2, z], [0.022, h, 0.022], [lean, 0, lean]));
      if (i % 3 === 0) parts.push(part(ROD, 0x6e4a2c, [x - Math.sin(lean) * h * 0.45, h * 0.95, z + Math.sin(lean) * h * 0.45], [0.035, 0.2, 0.035], [lean, 0, lean]));
    }
    return join(parts);
  }
  function barge() {
    const parts = [part(BOX, 0x2f4f6e, [0, 0.13, 0], [0.62, 0.34, 2.5]), part(BOX, 0xd8483f, [0, 0.28, 0], [0.66, 0.06, 2.54]), part(BOX, 0x2f8f6a, [0, 0.5, -0.2], [0.5, 0.42, 1.6]), part(BOX, 0xf0e2c2, [0, 0.73, -0.2], [0.56, 0.06, 1.68]),
      part(ROD, 0x3a3a44, [0.1, 0.92, 0.3], [0.05, 0.36, 0.05]), part(ROD, 0xffd257, [0.1, 1.06, 0.3], [0.056, 0.05, 0.056])];
    for (const [z, s] of [[1.25, 1], [-1.25, -1]]) parts.push(part(ROD, 0x2f4f6e, [0, 0.13, z], [0.31, 0.34, 0.31]), part(ROD, 0xd8483f, [0, 0.28, z], [0.33, 0.06, 0.33 * Math.abs(s)]));
    for (const x of [-1, 1]) for (const z of [-0.75, -0.3, 0.15]) parts.push(part(ROD, 0xfff0b8, [x * 0.25, 0.53, z], [0.1, 0.03, 0.1], [0, 0, Q]));
    for (let i = 0; i < 4; i++) parts.push(part(BALL, [0xf2545b, 0xffc93c, 0xf27fb2, 0xffffff][i], [i % 2 ? 0.13 : -0.13, 0.82, -0.85 + i * 0.16], [0.08]));
    return join(parts);
  }
  return { 'dusk-pylon': pylon, 'dusk-water-tower': tower, 'dusk-bandstand': bandstand, 'dusk-stones': stones, 'dusk-greenhouse': greenhouse, 'dusk-reeds': reeds, 'dusk-barge': barge };
});
