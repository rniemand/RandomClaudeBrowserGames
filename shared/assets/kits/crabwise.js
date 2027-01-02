// Kit: `part` for coloured shapes whose legs can step, and the parts that crabs are made of. Made for Crabwise, and used by its packs.
Assets.kit('crabwise', () => {
  // Glues coloured parts into one geometry. `step` makes a part move like a leg; its value sets the timing.
  function part(geometry, color, { at = [0, 0, 0], turn = [0, 0, 0], size = [1, 1, 1], step = 0 } = {}) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry;
    g.deleteAttribute('uv');
    g.applyMatrix4(
      new THREE.Matrix4().compose(
        new THREE.Vector3(...at),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)),
        new THREE.Vector3(...size),
      ),
    );
    const n = g.attributes.position.count;
    const c = new THREE.Color(color);
    const colors = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) colors.set([c.r, c.g, c.b], i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    g.setAttribute('aStep', new THREE.BufferAttribute(new Float32Array(n).fill(step), 1));
    return g;
  }
  const box = (x, y, z) => new THREE.BoxGeometry(x, y, z);
  const ball = (r, w = 8, h = 6) => new THREE.SphereGeometry(r, w, h);
  const tube = (top, bottom, h, n = 8) => new THREE.CylinderGeometry(top, bottom, h, n);

  // `up` tips the pincers from pointing ahead (0) towards the sky (1), which suits the big ones.
  const clawParts = (side, c, k = 1, up = 0) => [
    part(tube(0.07, 0.09, 0.45, 5), c.dark, { at: [side * 0.55, 0.32, 0.38], turn: [1.2, 0, side * -0.5] }),
    part(ball(0.2 * k, 7, 5), c.shell, { at: [side * 0.68, 0.42, 0.66], size: [0.95, 0.8, 1.25] }),
    part(new THREE.ConeGeometry(0.11 * k, 0.4 * k, 5), c.shell, {
      at: [side * (0.76 + up * 0.06), 0.46 + up * 0.3 * k, 0.96 - up * 0.2],
      turn: [1.5 - up, 0, side * (0.35 - up * 0.6)],
    }),
    part(new THREE.ConeGeometry(0.08 * k, 0.34 * k, 5), c.pale, {
      at: [side * 0.58, 0.42 + up * 0.3 * k, 0.94 - up * 0.2],
      turn: [1.5 - up, 0, side * (up * 0.5 - 0.25)],
    }),
  ];
  const legParts = c =>
    [-1, 1].flatMap(side =>
      [0, 1, 2].flatMap(i => {
        const step = 1 + i * 2.1 + (side > 0 ? 3.1 : 0);
        const z = 0.22 - i * 0.26;
        return [
          part(box(0.42, 0.08, 0.09), c.shell, { at: [side * 0.62, 0.34, z], turn: [0, 0, side * 0.35], step }),
          part(box(0.08, 0.4, 0.07), c.dark, { at: [side * 0.86, 0.2, z - 0.03], turn: [0, 0, side * 0.35], step }),
        ];
      }),
    );
  const eyeParts = (c, y = 0.6, z = 0.36) =>
    [-1, 1].flatMap(side => [
      part(tube(0.03, 0.03, 0.2, 4), c.dark, { at: [side * 0.15, y, z] }),
      part(ball(0.075, 6, 5), '#1b1b22', { at: [side * 0.15, y + 0.13, z] }),
    ]);
  const crabParts = (c, claws = true) => [
    part(ball(0.5, 9, 6), c.shell, { at: [0, 0.38, 0], size: [1.15, 0.56, 0.86] }),
    part(ball(0.44, 8, 5), c.pale, { at: [0, 0.29, 0.06], size: [1.1, 0.45, 0.85] }),
    ...eyeParts(c),
    ...legParts(c),
    ...(claws ? [...clawParts(-1, c), ...clawParts(1, c, 1.3)] : []),
  ];
  const spiralShell = (color, band, k = 1) =>
    [0, 1, 2, 3].map(i =>
      part(ball(0.62 - i * 0.14, 9, 6), i % 2 ? band : color, {
        at: [i * 0.13 * k, (0.72 + i * 0.3) * k, (-0.28 - i * 0.17) * k],
        size: [k, 0.82 * k, k],
        turn: [0, 0, -0.25],
      }),
    );
  const lobsterParts = c => [
    part(ball(0.4, 8, 6), c.shell, { at: [0, 0.42, 0.15], size: [0.9, 0.75, 1.3] }),
    ...[0, 1, 2].map(i =>
      part(ball(0.34 - i * 0.06, 7, 5), i % 2 ? c.dark : c.shell, {
        at: [0, 0.36, -0.4 - i * 0.32],
        size: [1, 0.7, 0.8],
      }),
    ),
    part(box(0.7, 0.06, 0.34), c.dark, { at: [0, 0.32, -1.4] }),
    ...[-1, 1].map(s =>
      part(tube(0.015, 0.03, 1.3, 4), c.dark, { at: [s * 0.3, 0.85, 0.95], turn: [0.9, 0, s * -0.35] }),
    ),
    ...eyeParts(c, 0.68, 0.5),
    ...legParts(c),
  ];

  const TINTS = {
    crab: { shell: '#e2502c', dark: '#a8321f', pale: '#f6a878' },
    ghost: { shell: '#f3e9d6', dark: '#c9a98c', pale: '#ffffff' },
    hermit: { shell: '#c8553b', dark: '#7e2f2a', pale: '#eeb08c' },
    lobster: { shell: '#8f2347', dark: '#5c1636', pale: '#e58a86' },
    king: { shell: '#c93a26', dark: '#7c1d1c', pale: '#f0a070' },
  };
  const merge = parts => THREE.mergeGeometries(parts);

  return { part, merge, box, ball, tube, clawParts, crabParts, spiralShell, lobsterParts, eyeParts, legParts, TINTS };
});
