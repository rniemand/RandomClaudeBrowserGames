// Actors: birds in flight, in flat colours that read from far off. They face +z, with the middle of the body at 0, and a starling spans 1.6. First made for Murmuration. How to use it: ../README.md.
// Needs: basics.js, scene.js.
Assets.pack('actors/evening-birds', {
  'dusk-starling': { title: 'Starling in flight. { group, left, right }', tags: 'bird flying wings flock murmuration' },
  'dusk-starling-far': { title: 'Starling for a flock, in few triangles', tags: 'bird flying crowd swarm murmuration' },
  'dusk-falcon': { title: 'Falcon in flight. { group, left, right }', tags: 'bird flying wings hawk peregrine hunter' },
  'dusk-gull': { title: 'Gull in flight. { group, left, right }', tags: 'bird flying wings seagull sea' },
  'dusk-goose': { title: 'Goose in flight. { group, left, right }', tags: 'bird flying wings' },
  'dusk-owl': { title: 'Barn owl in flight. { group, left, right }', tags: 'bird flying wings night' },
  'dusk-parakeet': { title: 'Parakeet in flight. { group, left, right }', tags: 'bird flying wings parrot green' },
  'dusk-swan': { title: 'Swan in flight. { group, left, right }', tags: 'bird flying wings white' },
  'dusk-flamingo': { title: 'Flamingo in flight. { group, left, right }', tags: 'bird flying wings pink legs' },
  'dusk-toucan': { title: 'Toucan in flight. { group, left, right }', tags: 'bird flying wings beak' },
  'dusk-pelican': { title: 'Pelican in flight. { group, left, right }', tags: 'bird flying wings beak sea' },
  'dusk-hen': { title: 'Hen with flying goggles. { group, left, right }', tags: 'bird flying wings chicken funny' },
  'dusk-penguin': { title: 'Penguin under three balloons. { group, left, right }', tags: 'bird flying wings balloon funny' },
}, () => {
  // `size` is half the span. `chord` is how deep a wing is, `neck` how long, `legs` trail behind.
  const KINDS = {
    starling: { size: 0.8, body: 0x2b2a3d, belly: 0x3d3a55, wing: 0x35324a, tip: 0x232233, beak: 0xe8b84a, chord: 0.36, fat: 0.14, long: 0.34, tail: 0.24 },
    falcon: { size: 0.95, body: 0x5f6b80, belly: 0xf0e2c8, wing: 0x55617a, tip: 0x2c3344, beak: 0xf2c14e, chord: 0.38, fat: 0.17, long: 0.42, tail: 0.38, head: 0x39435a },
    gull: { size: 1.4, body: 0xf7f6f2, belly: 0xffffff, wing: 0xb9c3cf, tip: 0x3a3f4a, beak: 0xf5b82e, chord: 0.42, fat: 0.2, long: 0.5, tail: 0.3 },
    goose: { size: 1.6, body: 0x8d7a66, belly: 0xe2d5c0, wing: 0x77644f, tip: 0x453a30, beak: 0xf08a3c, chord: 0.58, fat: 0.28, long: 0.66, tail: 0.3, neck: 0.75, head: 0x6e5c4b },
    owl: { size: 1.15, body: 0xe3b878, belly: 0xfff6e6, wing: 0xd9a763, tip: 0xb98548, beak: 0xe9c9a0, chord: 0.58, fat: 0.22, long: 0.4, tail: 0.24, face: 0xfffaf0, head: 0xe3b878, big: 1.35 },
    parakeet: { size: 0.85, body: 0x58c04c, belly: 0x9be05c, wing: 0x3f9f46, tip: 0x2b6f8f, beak: 0xe8484a, chord: 0.36, fat: 0.15, long: 0.36, tail: 0.75 },
    swan: { size: 2, body: 0xfbfbff, belly: 0xffffff, wing: 0xf2f4fb, tip: 0xdfe4f2, beak: 0xf0852e, chord: 0.7, fat: 0.33, long: 0.8, tail: 0.3, neck: 1.25 },
    flamingo: { size: 1.45, body: 0xff8fae, belly: 0xffb3c6, wing: 0xff6f96, tip: 0x3b2a35, beak: 0xfff0e0, chord: 0.5, fat: 0.22, long: 0.5, tail: 0.18, neck: 1.1, legs: 1.15, leg: 0xff6f96 },
    toucan: { size: 1, body: 0x25242e, belly: 0xfff3c9, wing: 0x1e1d28, tip: 0x14131c, beak: 0xff9a2e, chord: 0.44, fat: 0.19, long: 0.42, tail: 0.38, bill: 0.62 },
    pelican: { size: 1.8, body: 0xf6f0e6, belly: 0xffffff, wing: 0xece4d8, tip: 0x38343c, beak: 0xf7b04a, chord: 0.64, fat: 0.32, long: 0.66, tail: 0.24, neck: 0.35, bill: 0.95, pouch: 0xffcf7a },
    hen: { size: 0.85, body: 0xc8703a, belly: 0xe89a58, wing: 0xb35f2e, tip: 0x8c4522, beak: 0xf6c445, chord: 0.5, fat: 0.3, long: 0.42, tail: 0.3, perk: 0.5, comb: 0xe0342f, goggles: true },
    penguin: { size: 0.62, body: 0x2a3346, belly: 0xffffff, wing: 0x2a3346, tip: 0x1d2433, beak: 0xf6a53a, chord: 0.26, fat: 0.28, long: 0.46, tail: 0.12, balloons: true, leg: 0xf6a53a, legs: 0.16 },
  };
  const material = once(() => new THREE.MeshLambertMaterial({ vertexColors: true }));
  // A flat piece that narrows from one end to the other: [x, how deep, how far back] at each.
  const blade = (color, from, to, thick) => {
    const g = BOX.clone(), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const [x, deep, back] = p.getX(i) < 0 ? from : to;
      p.setXYZ(i, x, p.getY(i) * thick, p.getZ(i) * deep - back);
    }
    g.computeVertexNormals();
    return part(g, color);
  };
  function bird(kind) {
    const k = KINDS[kind], { size, fat, long, chord } = k, neck = k.neck ?? 0, head = fat * 0.72 * (k.big ?? 1), group = new THREE.Group();
    const front = long + neck + head * 0.5, up = neck * 0.12 + fat * 0.25, parts = [
      part(BALL, k.body, [0, 0, 0], [fat, fat * 0.9, long]),
      part(BALL, k.belly, [0, -fat * 0.28, 0.02], [fat * 0.86, fat * 0.72, long * 0.86]),
      part(BALL, k.head ?? k.body, [0, up, front], [head, head, head * 1.1]),
      part(SPIKE, k.beak, [0, up - head * 0.1, front + head + (k.bill ?? fat * 0.9) * 0.45], [head * (k.bill ? 0.5 : 0.34), k.bill ?? fat * 0.95, head * (k.bill ? 0.62 : 0.34)], [Math.PI / 2, 0, 0]),
      // The tail is a fan.
      part(SPIKE, k.tip, [0, 0.02 + (k.perk ?? 0) * 0.3, -long - k.tail * 0.3], [fat * 1.15, k.tail * 1.5, 0.05], [Math.PI / 2 - (k.perk ?? 0), 0, 0]),
    ];
    for (const x of [-1, 1]) parts.push(part(BALL, 0x14121c, [x * head * 0.72, up + head * 0.25, front + head * 0.55], [head * 0.2]));
    if (neck) parts.push(part(ROD, k.head ?? k.body, [0, up * 0.6, long * 0.75 + neck * 0.5], [fat * 0.36, neck + fat, fat * 0.36], [Math.PI / 2 - 0.08, 0, 0]));
    if (k.face) parts.push(part(BALL, k.face, [0, up, front + head * 0.5], [head * 0.86, head * 0.9, head * 0.62]));
    if (k.pouch) parts.push(part(BALL, k.pouch, [0, up - head * 0.8, front + head + k.bill * 0.35], [head * 0.45, head * 0.6, k.bill * 0.42]));
    if (k.legs) for (const x of [-1, 1]) parts.push(part(ROD, k.leg, [x * fat * 0.4, -fat * 0.35, -long - k.legs * 0.4], [0.03, k.legs, 0.03], [Math.PI / 2, 0, 0]));
    if (k.comb) for (const [z, r] of [[0.5, 0.26], [0, 0.34], [-0.5, 0.26]]) parts.push(part(BALL, k.comb, [0, up + head * 1.05, front + z * head], [head * 0.16, head * r * 1.3, head * r]));
    if (k.goggles) {
      for (const x of [-1, 1]) parts.push(part(ROD, 0x5b4632, [x * head * 0.45, up + head * 0.3, front + head * 0.9], [head * 0.42, head * 0.3, head * 0.42], [Math.PI / 2, 0, 0]), part(ROD, 0xa9ecff, [x * head * 0.45, up + head * 0.3, front + head * 1.02], [head * 0.32, head * 0.3, head * 0.32], [Math.PI / 2, 0, 0]));
      parts.push(part(ROD, 0x5b4632, [0, up + head * 0.3, front], [head * 1.06, head * 0.3, head * 1.14]));
    }
    if (k.balloons) [[-0.42, 1.75, 0xf2545b], [0.42, 1.85, 0xffc93c], [0, 2.2, 0x4fc3f7]].forEach(([x, y, color]) => {
      parts.push(part(BALL, color, [x, y, 0], [0.34, 0.42, 0.34]), part(SPIKE, color, [x, y - 0.44, 0], [0.08, 0.1, 0.08]));
      const far = Math.hypot(x, y - 0.65);
      parts.push(part(ROD, 0xf4f0e6, [x / 2, 0.2 + (y - 0.65) / 2 + 0.1, 0], [0.012, far, 0.012], [0, 0, -Math.atan2(x, y - 0.65)]));
    });
    put(group, THREE.mergeGeometries(parts), material());
    const wing = side => {
      const from = fat * 0.5 * side, mid = size * 0.48 * side, end = size * side, holder = new THREE.Group();
      // A box whose ends are swapped shows its inside, so each side goes from left to right.
      const inner = [[from, chord, 0], [mid, chord * 0.86, -chord * 0.08]], outer = [[mid, chord * 0.86, -chord * 0.08], [end, chord * 0.16, chord * 0.5]];
      if (side < 0) for (const pair of [inner, outer]) pair.reverse();
      const shape = THREE.mergeGeometries([blade(k.wing, ...inner, 0.05), blade(k.tip, ...outer, 0.035)]);
      holder.position.set(0, fat * 0.35, long * 0.15);
      put(holder, shape, material());
      group.add(holder);
      return holder;
    };
    const left = wing(-1), right = wing(1), speed = 15 / Math.sqrt(size);
    group.userData.move = t => {
      const flap = Math.sin(t * speed) * 0.55 + 0.12;
      right.rotation.z = flap;
      left.rotation.z = -flap;
    };
    return { group, left, right };
  }
  // The same size as the starling, and light enough for thousands. Move the corners by how far they are from the middle to flap it.
  function far() {
    const sheet = corners => {
      const g = new THREE.BufferGeometry(), at = [];
      // Both sides, as a wing is seen from above and below.
      for (let i = 1; i < corners.length - 1; i++) at.push(...corners[0], ...corners[i], ...corners[i + 1], ...corners[0], ...corners[i + 1], ...corners[i]);
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(at), 3));
      g.computeVertexNormals();
      return g;
    };
    const { starling: k } = KINDS, NOSE = new THREE.ConeGeometry(1, 1, 5);
    const parts = [part(NOSE, k.body, [0, 0, 0.28], [0.13, 0.5, 0.12], [Math.PI / 2, 0, 0]), part(NOSE, k.belly, [0, 0, -0.2], [0.13, 0.46, 0.12], [-Math.PI / 2, 0, 0]), part(sheet([[0, 0, -0.25], [0.15, 0, -0.62], [-0.15, 0, -0.62]]), k.tip)];
    for (const s of [-1, 1]) parts.push(part(sheet([[0, 0.03, 0.22], [s * 0.4, 0.03, 0.27], [s * 0.4, 0.03, -0.05], [0, 0.03, -0.14]]), k.wing), part(sheet([[s * 0.4, 0.03, 0.27], [s * 0.8, 0.03, -0.22], [s * 0.4, 0.03, -0.05]]), k.tip));
    return THREE.mergeGeometries(parts);
  }
  return { ...Assets.each('dusk-', KINDS, kind => bird(kind)), 'dusk-starling-far': far };
});
