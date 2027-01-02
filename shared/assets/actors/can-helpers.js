// Actors: friends who help to crush cans. { group, and how it moves }. First made for Can Do. How to use it: ../README.md.
// Needs: basics.js, random.js, textures.js, scene.js, kits/can-do.js.
Assets.pack('actors/can-helpers', {
  'can-helper-raccoon': { title: 'Helper: raccoon', tags: 'helper animal' },
  'can-helper-hammer': { title: 'Helper: hammer', tags: 'helper machine' },
  'can-helper-elephant': { title: 'Helper: elephant', tags: 'helper animal' },
  'can-helper-roller': { title: 'Helper: roller', tags: 'helper vehicle' },
  'can-helper-dinosaur': { title: 'Helper: dinosaur', tags: 'helper animal' },
  'can-helper-robot': { title: 'Helper: robot', tags: 'helper machine' },
  'can-helper-moon': { title: 'Helper: moon', tags: 'helper planet face' },
  'magpie': { title: 'Magpie', tags: 'bird animal' },
  'work-glove': { title: 'Hand in a leather work glove', tags: 'hand glove person', looks: { Left: [-1], Right: [1] } },
}, () => {
  const { rustMaps, pixels, BROAD, FINE, group, along, UP, bake, plain, fix, strut, worn, DARK, steel, chrome, RED, gauge, hose,
    rubber, slab, bolts, RING, NUT, hazard, wheelAt, lamp, glass, rusty, stone, sign, GRAIN } = Assets.kit('can-do');

  // A fine grain without colour, for leather and cloth.
  const rustGrain = () => ({ bumpMap: rustMaps().bumpMap, bumpScale: 0.8 });
  const leather = () => ({
    bumpScale: 1.4, bumpMap: rustMaps().bumpMap,
    map: pixels(i => { const v = 0.55 + BROAD[i] * 0.55 + FINE[i] * 0.2; return [v, v * 0.97, v * 0.92]; }, { repeat: 1.5 }),
  });

  // A leather work glove, half closed, and a sleeve.
  function handModel(side) {
    const g = group(), hide = keep('hide', () => standard({ color: 0x7d5c3c, ...leather(), roughness: 0.9 })), cuff = keep('cuff', () => standard({ color: 0x2f3a48, ...rustGrain(), roughness: 0.95 }));
    const bone = (a, b, r) => {
      along.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
      const m = put(g, new THREE.CapsuleGeometry(r, along.length(), 6, 14), hide, a.map((v, i) => (v + b[i]) / 2));
      m.quaternion.setFromUnitVectors(UP, along.normalize());
    };
    put(g, BALL, hide, [0, 0.004, 0.025], [0.052, 0.032, 0.066]);
    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * 0.0255, far = [0.0, 0.008, 0.006, -0.006][side > 0 ? 3 - i : i];
      bone([x, 0.012, -0.02], [x, 0.014, -0.066 - far], 0.0145);
      bone([x, 0.014, -0.066 - far], [x, -0.018, -0.088 - far], 0.0138);
      bone([x, -0.018, -0.088 - far], [x, -0.04, -0.066 - far], 0.013);
    }
    bone([-side * 0.04, 0, 0.03], [-side * 0.066, -0.012, -0.012], 0.0185);
    bone([-side * 0.066, -0.012, -0.012], [-side * 0.052, -0.026, -0.05], 0.016);
    const arm = group(g, 0, -0.01, 0.07);
    arm.rotation.x = Math.PI / 2 - 0.28;
    put(arm, lathe([[0.04, -0.03], [0.047, 0.02], [0.056, 0.08], [0.059, 0.085], [0.054, 0.09]], 20), hide);
    put(arm, lathe([[0.046, 0.07], [0.05, 0.09], [0.052, 0.2], [0.058, 0.3], [0.066, 0.6], [0.075, 1.15]], 20), cuff);
    bake(g);
    g.scale.setScalar(1.18);
    g.traverse(m => { m.castShadow = false; });
    return g;
  }

  // ---- the truck and the magpie who buys ----
  function magpieModel() {
    const g = group(), black = plain(0x0d0f14, { roughness: 0.36 }), white = plain(0xe3e2dc, { roughness: 0.8 }), leg = plain(0x15161a, { roughness: 0.6 });
    // The body leans, from the tail up to the neck.
    const body = group(g, 0, 0.27, 0);
    body.rotation.x = 0.62;
    put(body, lathe([[0, -0.2], [0.05, -0.16], [0.095, -0.07], [0.112, 0.02], [0.1, 0.1], [0.07, 0.17], [0, 0.22]], 22), black);
    put(body, BALL, white, [0, -0.02, 0.035], [0.099, 0.13, 0.092]);
    fix(body, BOX, black, [0, -0.36, -0.045], [0.062, 0.42, 0.012], [0.05, 0, 0]);
    fix(body, BOX, plain(0x123a34, { roughness: 0.25, metalness: 0.4 }), [0, -0.33, -0.054], [0.04, 0.36, 0.01], [0.05, 0, 0]);
    const head = group(g, 0, 0.47, 0.12);
    put(head, BALL, black, [0, 0, 0], [0.068, 0.066, 0.078]);
    put(head, SPIKE, black, [0, -0.012, 0.11], [0.021, 0.1, 0.021], [Math.PI / 2 + 0.08, 0, 0]);
    for (const x of [-1, 1]) {
      put(head, BALL, plain(0x050505, { roughness: 0.05 }), [x * 0.056, 0.014, 0.036], [0.012]);
      strut(g, leg, [x * 0.045, 0.2, 0.02], [x * 0.045, 0.01, 0.03], 0.007);
      for (const a of [-0.5, 0, 0.5]) strut(g, leg, [x * 0.045, 0.008, 0.03], [x * 0.045 + Math.sin(a) * 0.05, 0.004, 0.03 + Math.cos(a) * 0.05], 0.005);
    }
    const wings = [-1, 1].map(x => {
      const w = group(g, x * 0.09, 0.35, 0.04);
      put(w, BALL, plain(0x16305e, { roughness: 0.22, metalness: 0.45 }), [x * 0.012, -0.1, -0.075], [0.016, 0.06, 0.18], [-0.75, 0, 0]);
      put(w, BALL, white, [x * 0.016, -0.015, -0.01], [0.016, 0.035, 0.07], [-0.75, 0, 0]);
      return w;
    });
    bake(g);
    g.scale.setScalar(1.35);
    return { group: g, head, wings };
  }

  // ---- the helpers ----
  // Each has move(t, beat): `t` in seconds, and `beat` from 0 to 1 over one crush, which lands at 0.
  const down = beat => Math.max(0, Math.sin(beat * Math.PI)); // 0 on the ground, 1 at the top.
  // Lifted slowly and then let go.
  const drop = beat => (beat < 0.78 ? smooth(0, 0.62, beat) : 1 - ((beat - 0.78) / 0.22) ** 2);
  const HELPER_MODELS = {
    // A small stamper on compressed air.
    raccoon() {
      const g = group(), frame = worn(0x2f5a45), dark = worn(DARK);
      fix(g, BOX, steel(0x8b8f93), [0, 0.012, 0], [0.5, 0.024, 0.5]);
      fix(g, BOX, frame, [0, 0.03, -0.42], [0.56, 0.06, 0.42]);
      fix(g, BOX, frame, [0, 0.62, -0.42], [0.18, 1.2, 0.2]);
      fix(g, BOX, frame, [0, 1.2, -0.2], [0.2, 0.16, 0.62]);
      for (const x of [-0.07, 0.07]) fix(g, BOX, frame, [x, 1.0, -0.28], [0.02, 0.3, 0.12], [0.75, 0, 0]);
      fix(g, ROD, steel(0xa9adb1), [0, 1.24, 0], [0.09, 0.46, 0.09]);
      for (const y of [1.02, 1.46]) fix(g, BOX, dark, [0, y, 0], [0.21, 0.04, 0.21]);
      for (const x of [-0.08, 0.08]) for (const z of [-0.08, 0.08]) fix(g, ROD, chrome(), [x, 1.24, z], [0.008, 0.46, 0.008]);
      // The air tank beside it.
      fix(g, ROD, worn(RED), [0.52, 0.28, -0.4], [0.17, 0.62, 0.17], [Math.PI / 2, 0, 0]);
      for (const z of [-0.71, -0.09]) put(g, BALL, worn(RED), [0.52, 0.28, z], [0.17, 0.17, 0.07]);
      for (const z of [-0.6, -0.2]) fix(g, BOX, dark, [0.52, 0.06, z], [0.26, 0.12, 0.05]);
      gauge(g, [0.52, 0.52, -0.22], 0.05);
      hose(g, rubber(), [[0.52, 0.45, -0.4], [0.5, 0.95, -0.45], [0.25, 1.35, -0.25], [0.07, 1.44, -0.05]], 0.014);
      const ram = group(g);
      fix(ram, ROD, chrome(), [0, 0.52, 0], [0.028, 0.9, 0.028]);
      fix(ram, ROD, steel(0x9b9fa3), [0, 0.09, 0], [0.2, 0.05, 0.2]);
      return { group: bake(g), move: (t, beat) => { ram.position.y = down(beat) * 0.42; } };
    },
    // A blacksmith's power hammer.
    hammer() {
      const g = group(), iron = worn(0x39434b), dark = worn(DARK);
      fix(g, BOX, iron, [0, 0.12, -0.75], [0.95, 0.24, 1]);
      put(g, slab([[-1.2, 0.2], [-1.2, 1.9], [-0.95, 2.2], [0.75, 2.2], [0.85, 2.1], [0.85, 1.7], [0.7, 1.55], [-0.1, 1.5], [-0.42, 1.25], [-0.42, 0.5], [-0.25, 0.2]], 0.44, 0.05), iron, [0, 0, 0], [1], [0, -Math.PI / 2, 0]);
      fix(g, BOX, iron, [0, 1.85, 0.55], [0.5, 0.78, 0.44]);
      bolts(g, [-0.18, 0.18].flatMap(x => [1.55, 1.85, 2.15].map(y => [x, y, 0.775])), 0.028);
      fix(g, ROD, dark, [0, 2.3, 0.55], [0.2, 0.2, 0.2]);
      fix(g, BOX, worn(0x3c5a6e), [0, 0.5, -1.35], [0.5, 0.5, 0.4]);
      fix(g, BOX, steel(0x8b8f93), [0, 0.012, 0.55], [0.7, 0.024, 0.6]);
      const wheel = group(g, 0.3, 1.5, -0.85);
      put(wheel, RING, dark, [0, 0, 0], [0.42, 0.42, 0.8], [0, Math.PI / 2, 0]);
      fix(wheel, ROD, dark, [-0.02, 0, 0], [0.07, 0.18, 0.07], [0, 0, Math.PI / 2]);
      for (let i = 0; i < 3; i++) fix(wheel, BOX, dark, [0, 0, 0], [0.05, 0.82, 0.07], [i * Math.PI / 3, 0, 0]);
      const ram = group(g, 0, 0, 0.55);
      fix(ram, BOX, steel(0xb1b5b8, 0.4), [0, 0.95, 0], [0.26, 1.3, 0.24]);
      fix(ram, BOX, steel(0x7d8185), [0, 0.18, 0], [0.62, 0.24, 0.5]);
      return { group: bake(g), move: (t, beat) => { ram.position.y = down(beat) * 0.62; wheel.rotation.x = t * 7; } };
    },
    // A hydraulic press with four posts.
    elephant() {
      const g = group(), frame = worn(0xa8791c), dark = worn(DARK);
      fix(g, BOX, frame, [0, 0.06, 0.5], [2.5, 0.12, 2]);
      fix(g, BOX, steel(0x85898c), [0, 0.125, 0.5], [1.9, 0.02, 1.4]);
      for (const x of [-1.05, 1.05]) for (const z of [-0.3, 1.3]) {
        fix(g, ROD, chrome(), [x, 1.6, z], [0.085, 3.1, 0.085]);
        for (const y of [0.16, 2.78, 3.36]) put(g, NUT, dark, [x, y, z], [0.16, 0.1, 0.16]);
      }
      fix(g, BOX, frame, [0, 3.05, 0.5], [2.5, 0.5, 2]);
      fix(g, ROD, frame, [0, 3.65, 0.5], [0.42, 0.75, 0.42]);
      fix(g, ROD, dark, [0, 4.04, 0.5], [0.46, 0.08, 0.46]);
      put(g, NUT, steel(0x85898c), [0, 4.12, 0.5], [0.12, 0.1, 0.12]);
      // The pump behind it.
      fix(g, BOX, worn(0x39434b), [0, 0.7, -1.2], [1.5, 1.2, 0.8]);
      fix(g, ROD, worn(0x3c5a6e), [-0.2, 1.52, -1.2], [0.24, 0.7, 0.24], [0, 0, Math.PI / 2]);
      gauge(g, [0.5, 1.1, -0.79], 0.11);
      hose(g, rubber(), [[0.45, 1.3, -1.2], [0.6, 2.2, -1], [0.7, 3.3, -0.7], [0.4, 3.8, 0.2]], 0.045);
      const plate = group(g, 0, 0, 0.5);
      fix(plate, ROD, chrome(), [0, 1.65, 0], [0.24, 2.4, 0.24]);
      fix(plate, BOX, hazard(), [0, 0.42, 0], [2.4, 0.26, 1.86]);
      fix(plate, BOX, steel(0x9b9fa3), [0, 0.24, 0], [1.9, 0.12, 1.4]);
      for (const x of [-1.05, 1.05]) for (const z of [-0.8, 0.8]) fix(plate, ROD, dark, [x, 0.42, z], [0.15, 0.36, 0.15]);
      return { group: bake(g), move: (t, beat) => { plate.position.y = drop(beat) * 1.5; } };
    },
    roller() {
      const g = group(), b = group(g), dark = worn(DARK), body = worn(0xa8791c), black = plain(0x17191b, { roughness: 0.6 });
      const drum = group(b, 0, 0.7, 1.2);
      fix(drum, ROD, steel(0x9da1a4, 0.55), [0, 0, 0], [0.7, 1.7, 0.7], [0, 0, Math.PI / 2]);
      for (const x of [-0.852, 0.852]) {
        fix(drum, ROD, body, [x, 0, 0], [0.55, 0.012, 0.55], [0, 0, Math.PI / 2]);
        bolts(drum, Array.from({ length: 8 }, (_, i) => [x * 1.008, Math.cos(i * 0.785) * 0.4, Math.sin(i * 0.785) * 0.4]), 0.035, [0, 0, Math.PI / 2]);
      }
      put(b, slab([[-1.5, 0.75], [-1.5, 1.45], [-0.95, 1.5], [-0.8, 1.15], [0.1, 1.15], [0.2, 1.4], [0.42, 1.4], [0.45, 0.75]], 1.15, 0.05), body, [0, 0, 0], [1], [0, -Math.PI / 2, 0]);
      for (const x of [-1, 1]) {
        fix(b, BOX, body, [x * 0.93, 0.82, 0.78], [0.09, 0.22, 1.1]);
        fix(b, BOX, body, [x * 0.76, 0.95, 0.3], [0.4, 0.3, 0.16]);
        wheelAt(b, x * 0.72, 0.65, -1.05, 0.65, 0.42, [0, 0, -x * Math.PI / 2], body);
        for (const z of [0.2, -1.35]) fix(b, BOX, dark, [x * 0.52, 2, z], [0.06, 1.35, 0.06]);
        fix(b, ROD, lamp(0xf3efe0, 0.3), [x * 0.42, 1.28, 0.46], [0.08, 0.03, 0.08], [Math.PI / 2, 0, 0]);
      }
      fix(b, BOX, body, [0, 2.68, -0.58], [1.25, 0.08, 1.8]);
      fix(b, ROD, lamp(0xff8a1c, 1.4), [0.4, 2.8, -0.2], [0.06, 0.14, 0.06]);
      fix(b, BOX, black, [0, 1.3, -0.68], [0.5, 0.12, 0.46]);
      fix(b, BOX, black, [0, 1.62, -0.92], [0.5, 0.55, 0.1], [-0.12, 0, 0]);
      strut(b, dark, [0, 1.35, 0.25], [0, 1.72, 0.02], 0.025);
      put(b, RING, black, [0, 1.73, 0.01], [0.17, 0.17, 0.16], [-1, 0, 0]);
      strut(b, dark, [0.4, 1.4, 0.32], [0.4, 2.1, 0.32], 0.035);
      return { group: bake(g), move: t => { b.position.z = Math.sin(t * 0.8) * 2.2; drum.rotation.x = Math.sin(t * 0.8) * 3.1; } };
    },
    // An excavator that pats cans flat with its bucket.
    dinosaur() {
      const g = group(), body = worn(0xa8791c), dark = worn(DARK), track = rubber(0x232323), far = -3.6;
      for (const x of [-1.05, 1.05]) {
        put(g, slab([[-1.55, 0], [-1.9, 0.3], [-1.75, 0.72], [-1.4, 0.88], [1.4, 0.88], [1.75, 0.72], [1.9, 0.3], [1.55, 0]], 0.56, 0.03), track, [x, 0, far], [1], [0, Math.PI / 2, 0]);
        for (let i = 0; i < 15; i++) for (const y of [0.01, 0.89]) fix(g, BOX, dark, [x, y, far - 1.5 + i * 0.214], [0.6, 0.05, 0.1]);
        for (let i = 0; i < 5; i++) fix(g, ROD, dark, [x, 0.42, far - 1.4 + i * 0.7], [0.27, 0.62, 0.27], [0, 0, Math.PI / 2]);
      }
      fix(g, ROD, dark, [0, 1, far], [0.75, 0.3, 0.75]);
      fix(g, BOX, body, [0, 1.3, far - 0.2], [2.5, 0.3, 3]);
      put(g, slab([[-1.7, 0], [-1.85, 0.3], [-1.8, 1.05], [-1.5, 1.2], [-0.2, 1.2], [-0.1, 0]], 2.4, 0.06), body, [0, 1.45, far], [1], [0, -Math.PI / 2, 0]);
      for (let i = 0; i < 6; i++) fix(g, BOX, dark, [1.21, 1.75 + i * 0.1, far - 1.1], [0.03, 0.04, 0.8]);
      put(g, slab([[-0.1, 0], [-0.1, 1.6], [0.0, 1.68], [0.85, 1.68], [1.1, 0.9], [1.1, 0]], 0.95, 0.05), body, [-0.72, 1.45, far], [1], [0, -Math.PI / 2, 0]);
      put(g, slab([[0.02, 0.75], [0.02, 1.55], [0.8, 1.55], [0.98, 0.9], [0.98, 0.75]], 0.98, 0.01), glass(), [-0.72, 1.45, far], [1], [0, -Math.PI / 2, 0]);
      const front = fix(g, BOX, glass(), [-0.72, 2.72, far + 1.0], [0.8, 0.75, 0.03]);
      front.rotation.x = -0.31;
      fix(g, ROD, dark, [0.7, 2.85, far - 1.2], [0.07, 0.5, 0.07]);
      // The arm swings as one piece about its foot.
      const arm = group(g, 0.25, 1.9, far + 0.9), outline = [[0, -0.2], [-0.15, 0.1], [0.9, 1.75], [1.35, 2.05], [2.35, 1.95], [2.4, 1.7], [1.5, 1.6], [0.35, -0.1]];
      put(arm, slab(outline, 0.34, 0.04), body, [0, 0, 0], [1], [0, -Math.PI / 2, 0]);
      put(arm, slab([[2.05, 2.25], [2.45, 2.2], [3.3, -0.35], [3.05, -0.45], [2.1, 1.6]], 0.26, 0.03), body, [0, 0, 0], [1], [0, -Math.PI / 2, 0]);
      for (const x of [-0.22, 0.22]) {
        strut(arm, dark, [x, -0.15, 0.55], [x, 0.75, 1], 0.075);
        strut(arm, chrome(), [x, 0.75, 1], [x, 1.45, 1.35], 0.045);
      }
      strut(arm, dark, [0, 1.95, 0.9], [0, 2.3, 1.6], 0.08);
      strut(arm, chrome(), [0, 2.3, 1.6], [0, 2.35, 2.1], 0.048);
      put(arm, slab([[2.35, -1.72], [2.3, -1.3], [2.65, -0.45], [3.4, -0.4], [3.95, -1.1], [4.05, -1.72]], 2.1, 0.05), worn(0x3a3b3c), [-0.25, 0, 0], [1], [0, -Math.PI / 2, 0]);
      for (let i = 0; i < 5; i++) fix(arm, BOX, steel(0x85898c), [-1.15 + i * 0.45, -1.66, 4.08], [0.14, 0.09, 0.26]);
      return { group: bake(g), move: (t, beat) => { arm.rotation.x = -drop(beat) * 0.62; } };
    },
    // A block of steel that falls down a tower.
    robot() {
      const g = group(), iron = rusty(0xd8c4b4), dark = worn(DARK), high = 14;
      fix(g, BOX, stone(), [0, 0.1, 0.6], [6.4, 0.2, 5]);
      fix(g, BOX, steel(0x85898c), [0, 0.21, 0.6], [4.8, 0.03, 3.4]);
      for (const x of [-2.8, 2.8]) for (const z of [-1, 2.2]) {
        fix(g, BOX, iron, [x, high / 2, z], [0.26, high, 0.26]);
        fix(g, BOX, stone(), [x, 0.35, z], [0.8, 0.5, 0.8]);
      }
      for (let i = 0; i < 5; i++) {
        const y = 0.4 + i * 2.7;
        for (const x of [-2.8, 2.8]) { strut(g, iron, [x, y, -1], [x, y + 2.7, 2.2], 0.06); strut(g, iron, [x, y, 2.2], [x, y + 2.7, -1], 0.06); fix(g, BOX, iron, [x, y + 2.7, 0.6], [0.16, 0.16, 3.2]); }
        strut(g, iron, [-2.8, y, -1], [2.8, y + 2.7, -1], 0.06);
        strut(g, iron, [2.8, y, -1], [-2.8, y + 2.7, -1], 0.06);
      }
      for (const z of [-1, 2.2]) fix(g, BOX, worn(0xa8791c), [0, high, z], [6.1, 0.5, 0.3]);
      for (const x of [-1.2, 1.2]) fix(g, BOX, worn(0xa8791c), [x, high + 0.3, 0.6], [0.3, 0.4, 3.8]);
      fix(g, ROD, dark, [0, high + 0.75, 0.6], [0.55, 2, 0.55], [0, 0, Math.PI / 2]);
      fix(g, BOX, worn(0x39434b), [2, high + 0.8, 0.6], [1, 1, 1.2]);
      for (const x of [-2.8, 2.8]) fix(g, ROD, lamp(0xff3a1c, 1.6), [x, high + 0.4, 2.2], [0.1, 0.2, 0.1]);
      const block = group(g, 0, 0, 0.6), cable = group(g, 0, 0, 0.6);
      fix(block, BOX, worn(0x4a4d52), [0, 2.1, 0], [4.7, 3, 2.7]);
      fix(block, BOX, hazard(), [0, 0.75, 0], [4.76, 0.5, 2.76]);
      fix(block, BOX, steel(0x85898c), [0, 0.35, 0], [4.5, 0.32, 2.6]);
      for (const x of [-1, 1]) for (const z of [-1, 1]) fix(block, BOX, dark, [x * 2.45, 3, z * 1], [0.3, 0.7, 0.4]);
      const words = sign(['40 TONNES'], 2.8, 0.8, '#4a4d52', '#d3d0c4');
      words.position.set(0, 2.3, 1.365);
      block.add(words);
      for (const x of [-0.35, 0.35]) fix(cable, ROD, steel(0x5d6164), [x, 0.5, 0], [0.045, 1, 0.045]);
      return { group: bake(g), move: (t, beat) => { block.position.y = drop(beat) * 7; const from = block.position.y + 3.6; cable.position.y = from; cable.scale.y = high + 0.4 - from; } };
    },
    moon() {
      const g = group(), b = group(g);
      put(b, new THREE.SphereGeometry(9, 64, 40), moonSkin(), [0, 9, 0], [1], [0.2, -1.2, 0]);
      fix(b, ROD, worn(DARK), [0, 18.1, 0], [1.5, 0.6, 1.5]);
      put(b, RING, steel(0x7d8185), [0, 19.4, 0], [1.1, 1.1, 1.8]);
      fix(b, ROD, steel(0x5d6164), [0, 80, 0], [0.28, 120, 0.28]);
      return { group: g, move: (t, beat) => { b.position.y = down(beat) * 15; b.rotation.y = Math.sin(t * 0.4) * 0.3; } };
    },
  };
  const moonSkin = once(() => {
    const { fraction } = dice(5), w = 1024, h = 512, pits = [];
    for (let i = 0; i < 300; i++) pits.push({ x: fraction() * w, y: 30 + fraction() * (h - 60), r: 2 + fraction() ** 6 * 46 });
    const seas = (c, tone) => { for (let i = 0; i < 26; i++) { const x = 250 + fraction() * 420, y = 110 + fraction() * 230, r = 24 + fraction() * 70, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, tone); g.addColorStop(1, 'rgba(70,70,74,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); } };
    const base = (c, low, more) => { const image = c.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = low + (BROAD[(y % GRAIN) * GRAIN + x % GRAIN] * 0.6 + FINE[(y % GRAIN) * GRAIN + x % GRAIN] * 0.4) * more; image.data.set([v, v * 0.985, v * 0.95, 255], (y * w + x) * 4); } c.putImageData(image, 0, 0); };
    const ring = (c, p, dark, light) => {
      const wide = p.r / Math.max(0.3, Math.sin(p.y / h * Math.PI)) / p.r;
      for (const ox of [-w, 0, w]) {
        if (p.x + ox < -80 || p.x + ox > w + 80) continue;
        c.save();
        c.translate(p.x + ox, p.y);
        c.scale(wide, 1);
        const g = c.createRadialGradient(0, 0, 0, 0, 0, p.r * 1.5);
        for (const [k, v] of [[0, dark], [0.35, dark], [0.66, light], [1, 'rgba(150,150,146,0)']]) g.addColorStop(k, v);
        c.fillStyle = g;
        c.fillRect(-p.r * 1.5, -p.r * 1.5, p.r * 3, p.r * 3);
        c.restore();
      }
    };
    return standard({
      roughness: 1, bumpScale: 4, emissive: 0x24241f,
      map: canvasTexture(w, h, c => { base(c, 132, 84); seas(c, 'rgba(70,70,74,.5)'); pits.forEach(p => ring(c, p, 'rgba(96,95,92,.35)', 'rgba(214,212,204,.22)')); }),
      bumpMap: canvasTexture(w, h, c => { base(c, 110, 50); pits.forEach(p => ring(c, p, 'rgba(50,50,50,.6)', 'rgba(225,225,225,.5)')); }, { data: true }),
    });
  });

  return {
    ...Assets.each('can-helper-', HELPER_MODELS),
    'magpie': magpieModel,
    'work-glove': handModel,
  };
});
