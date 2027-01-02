// Actors: a little beetle with parts that move, and the neighbours it meets in a garden. They face +z and stand on y = 0. A beetle is 1 long. First made for Undergrowth. How to use it: ../README.md.
// Needs: basics.js, scene.js.
Assets.pack('actors/garden-neighbours', {
  'shell-beetle': { title: 'Beetle hero. { group, body, head, cases, wings, legs, feelers, boots, claws }', tags: 'insect bug hero shell wings', looks: { Green: [0x3fae62, 0x2a8450], Gold: [0xffc933, 0xfff3b0], Flying: [0x4a78e0, 0xa9d2ff, true] } },
  'lost-ladybird': { title: 'Little ladybird. { group, left, right }', tags: 'ladybug insect bug small red' },
  'mother-ladybird': { title: 'Ladybird in a shawl. { group, head }', tags: 'ladybug insect mother' },
  'sock-spider': { title: 'Spider who knits. { group, head, arms }', tags: 'insect bug knitting friendly' },
  'lamp-moth': { title: 'Moth. { group, left, right }', tags: 'insect butterfly wings flying' },
  'pond-toad': { title: 'Toad. { group, throat }', tags: 'frog animal pond' },
  'earth-worm': { title: 'Worm coming out of the ground. { group, head }', tags: 'animal soil' },
  'busy-ant': { title: 'Ant with a crumb. { group, head }', tags: 'insect bug' },
}, () => {
  const INK = 0x2a2230, shiny = (color, more) => new THREE.MeshPhongMaterial({ color, shininess: 70, specular: 0x777777, ...more });
  const half = once(() => new THREE.SphereGeometry(1, 20, 14, 0, Math.PI));
  const joint = (parent, at) => { const g = new THREE.Group(); g.position.set(...at); parent.add(g); return g; };
  // Big friendly eyes that look ahead and a little to the sides.
  const eyes = (parent, x, y, z, r, lid) => {
    for (const s of [-1, 1]) {
      put(parent, BALL, shiny(0xffffff), [s * x, y, z], [r]);
      put(parent, BALL, shiny(INK), [s * (x + r * 0.16), y, z + r * 0.5], [r * 0.62]);
      put(parent, BALL, paint(0xffffff, { glow: 1 }), [s * (x + r * 0.3), y + r * 0.3, z + r * 0.98], [r * 0.18]);
      if (lid) put(parent, BALL, paint(lid), [s * x, y + r * 0.42, z - r * 0.1], [r * 1.08, r * 0.72, r * 1.04]);
    }
  };

  function beetle(color, mark = color, open = false) {
    const group = new THREE.Group(), body = joint(group, [0, 0.16, 0]), shell = shiny(color), line = shiny(mark), dark = paint(0x3a2b3d), skin = shiny(0x55405a), cases = [], wings = [], legs = [], boots = [], claws = [];
    put(body, BALL, dark, [0, 0.14, -0.1], [0.3, 0.17, 0.36]);
    const veil = new THREE.MeshLambertMaterial({ color: 0xe9f8ff, transparent: true, opacity: 0.72, side: THREE.DoubleSide, depthWrite: false });
    for (const s of [-1, 1]) {
      // A wing case swings out from its shoulder.
      const hinge = joint(body, [s * 0.05, 0.2, 0.18]), dome = put(hinge, half(), shell, [-s * 0.05, -0.03, -0.3], [0.37, 0.33, 0.47], [0, s * Math.PI / 2, 0]);
      dome.rotation.set(0, s > 0 ? Math.PI / 2 : -Math.PI / 2, 0);
      dome.scale.set(0.47, 0.34, 0.37);
      shell.side = THREE.DoubleSide;
      for (const [x, y, z, r] of [[0.2, 0.24, -0.14, 0.07], [0.25, 0.18, -0.42, 0.06], [0.1, 0.27, -0.46, 0.05]]) put(hinge, BALL, line, [s * x - s * 0.05, y - 0.02, z], [r, r * 0.55, r], [0, 0, -s * 0.6]);
      cases.push(hinge);
      const wing = joint(body, [s * 0.08, 0.26, 0.1]);
      put(wing, BALL, veil, [s * 0.5, 0, -0.16], [0.52, 0.012, 0.22], [0, s * 0.35, 0]);
      wing.visible = false;
      wings.push(wing);
      for (const z of [0.16, -0.08, -0.32]) {
        const leg = joint(body, [s * 0.22, 0.06, z]);
        put(leg, ROD, dark, [s * 0.07, -0.07, 0], [0.032, 0.2, 0.032], [0, 0, s * 0.75]);
        put(leg, BALL, dark, [s * 0.14, -0.16, 0.03], [0.055, 0.045, 0.08]);
        const boot = put(leg, BALL, paint(0xfff0f6), [s * 0.14, -0.15, 0.035], [0.075, 0.065, 0.1]);
        boots.push(boot, put(leg, ROD, paint(0xff8fb8), [s * 0.13, -0.095, 0.015], [0.058, 0.05, 0.058]));
        legs.push(leg);
      }
    }
    const head = joint(body, [0, 0.17, 0.3]);
    put(body, BALL, skin, [0, 0.16, 0.2], [0.27, 0.22, 0.16]);
    put(head, BALL, skin, [0, 0.03, 0.08], [0.22, 0.2, 0.19]);
    eyes(head, 0.1, 0.09, 0.19, 0.095);
    put(head, BALL, paint(0xff9fb4), [0.16, -0.03, 0.16], [0.045, 0.03, 0.03]);
    put(head, BALL, paint(0xff9fb4), [-0.16, -0.03, 0.16], [0.045, 0.03, 0.03]);
    const feelers = [-1, 1].map(s => {
      const f = joint(head, [s * 0.08, 0.2, 0.08]);
      put(f, ROD, dark, [s * 0.05, 0.1, 0.03], [0.016, 0.24, 0.016], [0.25, 0, -s * 0.45]);
      put(f, BALL, line, [s * 0.1, 0.21, 0.06], [0.042]);
      return f;
    });
    for (const s of [-1, 1]) claws.push(put(head, SPIKE, shiny(0xe8dcc8), [s * 0.1, -0.1, 0.27], [0.05, 0.2, 0.05], [1.9, 0, s * 0.25]));
    if (open) { cases.forEach((c, i) => { c.rotation.set(0.5, i ? 0.9 : -0.9, i ? 0.5 : -0.5); }); for (const w of wings) w.visible = true; }
    return { group, body, head, cases, wings, legs, feelers, boots, claws, shell, line };
  }

  function bird(size = 1) {
    const group = new THREE.Group(), red = shiny(0xe8392f, { side: THREE.DoubleSide }), black = paint(INK), sides = [];
    put(group, BALL, black, [0, 0.13, 0], [0.2, 0.12, 0.24]);
    for (const s of [-1, 1]) {
      const hinge = joint(group, [0, 0.16, 0.12]), dome = put(hinge, half(), red, [0, -0.02, -0.13], [0.28, 0.25, 0.25]);
      dome.rotation.y = s * Math.PI / 2;
      for (const [x, y, z] of [[0.13, 0.19, -0.04], [0.17, 0.13, -0.24], [0.06, 0.2, -0.27]]) put(hinge, BALL, black, [s * x, y - 0.01, z], [0.048, 0.03, 0.048], [0, 0, -s * 0.7]);
      sides.push(hinge);
    }
    const head = joint(group, [0, 0.16, 0.2]);
    put(head, BALL, black, [0, 0, 0.03], [0.15, 0.13, 0.11]);
    eyes(head, 0.07, 0.05, 0.1, 0.062);
    for (const s of [-1, 1]) { put(head, ROD, black, [s * 0.07, 0.16, 0.04], [0.01, 0.14, 0.01], [0, 0, -s * 0.5]); put(head, BALL, black, [s * 0.105, 0.23, 0.04], [0.024]); }
    group.children.forEach(c => { c.position.multiplyScalar(size); c.scale.multiplyScalar(size); });
    return { group, left: sides[0], right: sides[1], head };
  }
  function mother() {
    const made = bird(2.5), shawl = paint(0x6fc3b8);
    put(made.group, new THREE.TorusGeometry(0.3, 0.085, 8, 22), shawl, [0, 0.42, 0.36], [1, 0.95, 1], [0.35, 0, 0]);
    put(made.group, SPIKE, shawl, [0.2, 0.2, 0.52], [0.12, 0.34, 0.07], [Math.PI, 0, 0.35]);
    put(made.head, lathe([[0.13, 0], [0.135, 0.05], [0.09, 0.1], [0, 0.115]], 16), paint(0xfff3e0), [0, 0.1, 0.0], [1.15]);
    return made;
  }

  function spider() {
    const group = new THREE.Group(), fur = paint(0x6a4a8c), pale = paint(0x9a78c0), arms = [];
    put(group, BALL, fur, [0, 0.72, -0.36], [0.5, 0.46, 0.52]);
    for (const [x, y, z] of [[0, 1.13, -0.45], [0.28, 1.0, -0.4], [-0.28, 1.0, -0.4], [0, 0.98, -0.8]]) put(group, BALL, pale, [x, y, z], [0.12, 0.06, 0.12]);
    const head = joint(group, [0, 0.66, 0.2]);
    put(head, BALL, fur, [0, 0, 0], [0.34, 0.3, 0.28]);
    eyes(head, 0.13, 0.08, 0.2, 0.12);
    eyes(head, 0.24, 0.2, 0.1, 0.055);
    // Round glasses.
    for (const s of [-1, 1]) put(head, new THREE.TorusGeometry(0.14, 0.017, 6, 20), paint(0xffd35a), [s * 0.14, 0.08, 0.31]);
    put(head, BOX, paint(0xffd35a), [0, 0.09, 0.32], [0.05, 0.02, 0.02]);
    for (const s of [-1, 1]) for (const [i, z] of [0.2, 0, -0.2].entries()) {
      put(group, ROD, fur, [s * 0.52, 0.72, z * 1.6], [0.045, 0.62, 0.045], [0, 0, s * (1.15 + i * 0.05)]);
      put(group, ROD, fur, [s * 0.86, 0.42, z * 2.3], [0.036, 0.9, 0.036], [0, 0, -s * -0.16]);
    }
    for (const s of [-1, 1]) {
      const arm = joint(group, [s * 0.26, 0.5, 0.34]);
      put(arm, ROD, fur, [0, 0, 0.16], [0.04, 0.4, 0.04], [1.4, 0, 0]);
      put(arm, ROD, paint(0xf4e2c0), [-s * 0.1, 0.06, 0.36], [0.018, 0.56, 0.018], [0.5, 0, s * 0.9]);
      arms.push(arm);
    }
    // The sock she is at.
    put(group, ROD, paint(0xff8fb8), [0, 0.36, 0.72], [0.09, 0.26, 0.07]);
    put(group, BALL, paint(0xfff0f6), [0, 0.22, 0.79], [0.09, 0.08, 0.15]);
    put(group, BALL, paint(0xff8fb8), [0.62, 0.17, 0.72], [0.17]);
    return { group, head, arms };
  }

  function moth() {
    const group = new THREE.Group(), fur = paint(0xf3e7d2), sides = [], wing = paint(0xd9b48a, { both: true }), rim = paint(0xa9754f, { both: true }), dot = paint(0x5a78b8, { both: true });
    put(group, BALL, fur, [0, 0.55, 0], [0.22, 0.38, 0.22]);
    put(group, BALL, paint(0xe2cda8), [0, 0.36, -0.04], [0.18, 0.34, 0.18]);
    put(group, BALL, fur, [0, 0.98, 0.04], [0.23, 0.21, 0.21]);
    eyes(group, 0.1, 1.0, 0.17, 0.1);
    for (const s of [-1, 1]) {
      const side = joint(group, [s * 0.14, 0.7, -0.08]);
      put(side, BALL, rim, [s * 0.44, 0.2, 0], [0.5, 0.38, 0.018], [0, 0, s * 0.5]);
      put(side, BALL, wing, [s * 0.42, 0.18, 0.012], [0.42, 0.31, 0.02], [0, 0, s * 0.5]);
      put(side, BALL, rim, [s * 0.32, -0.26, 0], [0.34, 0.3, 0.016], [0, 0, -s * 0.5]);
      put(side, BALL, wing, [s * 0.3, -0.25, 0.012], [0.27, 0.24, 0.018], [0, 0, -s * 0.5]);
      put(side, BALL, dot, [s * 0.52, 0.24, 0.03], [0.12, 0.12, 0.016]);
      sides.push(side);
      for (let i = 0; i < 5; i++) put(group, ROD, rim, [s * (0.1 + i * 0.045), 1.2 + i * 0.05, 0.05], [0.012, 0.16 - i * 0.018, 0.012], [0, 0, -s * 1.1]);
      put(group, ROD, rim, [s * 0.19, 1.25, 0.05], [0.014, 0.32, 0.014], [0, 0, -s * 0.75]);
    }
    return { group, left: sides[0], right: sides[1] };
  }

  function toad() {
    const group = new THREE.Group(), skin = paint(0x7c9a45), dark = paint(0x5d7a33), belly = paint(0xe9e0a8);
    put(group, BALL, skin, [0, 0.75, -0.1], [0.95, 0.72, 0.9]);
    put(group, BALL, belly, [0, 0.56, 0.3], [0.74, 0.5, 0.6]);
    put(group, BALL, skin, [0, 1.15, 0.4], [0.72, 0.42, 0.55]);
    put(group, BALL, paint(0x4b3a30), [0, 1.03, 0.68], [0.56, 0.02, 0.3]);
    for (const s of [-1, 1]) {
      put(group, BALL, skin, [s * 0.42, 1.48, 0.42], [0.25]);
      put(group, BALL, shiny(0xffd24a), [s * 0.45, 1.5, 0.52], [0.19]);
      put(group, BALL, shiny(INK), [s * 0.47, 1.5, 0.64], [0.13, 0.08, 0.09]);
      put(group, BALL, dark, [s * 0.86, 0.36, -0.2], [0.34, 0.36, 0.6]);
      put(group, BALL, skin, [s * 0.66, 0.26, 0.62], [0.17, 0.3, 0.18]);
      put(group, BALL, skin, [s * 0.72, 0.07, 0.8], [0.27, 0.07, 0.22]);
    }
    for (const [x, y, z] of [[0.3, 1.4, -0.3], [-0.35, 1.36, -0.4], [0.6, 1.1, -0.3], [-0.68, 1.02, -0.2], [0, 1.44, -0.5]]) put(group, BALL, dark, [x, y, z], [0.1]);
    const throat = put(group, BALL, belly, [0, 0.88, 0.66], [0.42, 0.25, 0.28]);
    return { group, throat };
  }

  function worm() {
    const group = new THREE.Group(), pink = shiny(0xe8938c, { shininess: 30 }), band = shiny(0xf3b6a8, { shininess: 30 }), head = new THREE.Group();
    for (let i = 0; i < 12; i++) { const t = i / 11; put(group, BALL, i === 5 || i === 6 ? band : pink, [Math.sin(t * 4) * 0.12, t * 1.15, Math.sin(t * 2.6) * 0.26 - 0.1], [0.19 - t * 0.02, 0.12, 0.19 - t * 0.02]); }
    head.position.set(-0.09, 1.24, 0.06);
    group.add(head);
    put(head, BALL, pink, [0, 0.03, 0.03], [0.21, 0.2, 0.22]);
    eyes(head, 0.1, 0.11, 0.15, 0.085, 0xd97f7a);
    put(head, BALL, paint(0x8a3a44), [0, -0.06, 0.22], [0.07, 0.025, 0.03]);
    for (let i = 0; i < 9; i++) { const a = i * 0.7; put(group, BALL, paint(i % 2 ? 0x6a4630 : 0x7d5539), [Math.cos(a) * 0.3, 0.05, Math.sin(a) * 0.3 - 0.1], [0.17, 0.12, 0.17]); }
    return { group, head };
  }

  function ant() {
    const group = new THREE.Group(), red = shiny(0xa9432a), dark = paint(0x5c2418), head = joint(group, [0, 0.5, 0.36]);
    put(group, BALL, red, [0, 0.42, -0.36], [0.22, 0.2, 0.3]);
    put(group, BALL, red, [0, 0.38, 0.05], [0.14, 0.14, 0.2]);
    put(head, BALL, red, [0, 0, 0], [0.2, 0.18, 0.18]);
    eyes(head, 0.1, 0.05, 0.12, 0.075);
    for (const s of [-1, 1]) {
      for (const z of [0.18, 0.02, -0.14]) { put(group, ROD, dark, [s * 0.24, 0.3, z], [0.024, 0.32, 0.024], [0, 0, s * 1.0]); put(group, ROD, dark, [s * 0.38, 0.11, z * 1.4], [0.02, 0.24, 0.02]); }
      put(head, ROD, dark, [s * 0.1, 0.22, 0.08], [0.014, 0.24, 0.014], [0.4, 0, -s * 0.5]);
    }
    put(group, BOX, paint(0xf2cf8f), [0, 0.78, -0.12], [0.5, 0.36, 0.42], [0.1, 0.4, 0.12]);
    put(group, BOX, paint(0xc98a4a), [0.02, 0.96, -0.12], [0.5, 0.05, 0.42], [0.1, 0.4, 0.12]);
    return { group, head };
  }

  return { 'shell-beetle': beetle, 'lost-ladybird': () => bird(), 'mother-ladybird': mother, 'sock-spider': spider, 'lamp-moth': moth, 'pond-toad': toad, 'earth-worm': worm, 'busy-ant': ant };
});
