// Actors: farm animals and some who got in by mistake. `userData` has `head` and `legs` to move. First made for The Last Straw. How to use it: ../README.md.
// Needs: random.js, scene.js, kits/last-straw.js.
Assets.pack('actors/farm-animals', {
  'farm-goose': { title: 'Goose', tags: 'animal farm bird' },
  'farm-rooster': { title: 'Rooster', tags: 'animal farm bird' },
  'farm-hen': { title: 'Hen', tags: 'animal farm bird' },
  'farm-duck': { title: 'Duck', tags: 'animal farm bird' },
  'farm-pig': { title: 'Pig', tags: 'animal farm' },
  'farm-sheep': { title: 'Sheep', tags: 'animal farm' },
  'farm-goat': { title: 'Goat', tags: 'animal farm' },
  'farm-donkey': { title: 'Donkey', tags: 'animal farm' },
  'farm-cow': { title: 'Cow', tags: 'animal farm' },
  'farm-elephant': { title: 'Elephant', tags: 'animal farm' },
  'farm-mole': { title: 'Mole', tags: 'animal farm' },
  'farm-hedgehog': { title: 'Hedgehog', tags: 'animal farm' },
  'farm-hamster': { title: 'Hamster', tags: 'animal farm' },
  'farm-cat': { title: 'Cat', tags: 'animal farm' },
  'farm-mouse': { title: 'Mouse', tags: 'animal farm' },
  'farm-tree': { title: 'Tree', tags: 'animal farm nature' },
  'farm-hens': { title: 'Hen, by the name used for several', tags: 'animal farm bird' },
}, () => {
  const { group, fur, PILL, PI, TAPER, ROUND, plain, bake, rod, eyes, RING, metal, TUBE, SOFT, timber, lamp, BLACK, glassy } = Assets.kit('last-straw');

  // Four legs, a body and a head. The legs hang in groups, so that they can walk.
  function beast({ coat, leg = coat, long = 1, fat = 0.5, tall = 0.5, thin = 0.1, head = [0, 0.95, 0.75], size = 0.3, face }) {
    const g = group(), legs = [], f = fur(coat);
    put(g, PILL, f, [0, tall + fat * 0.7, 0], [fat * 1.7, long * 0.62, fat * 1.6], [PI / 2, 0, 0]);
    for (const [x, z] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
      const l = group();
      l.position.set(x * fat * 0.5, tall + fat * 0.35, z * long * 0.36);
      put(l, TAPER, fur(leg), [0, -(tall + fat * 0.35) / 2, 0], [thin, tall + fat * 0.35, thin], [PI, 0, 0]);
      put(l, ROUND, plain(0x3a302a), [0, -tall - fat * 0.35 + thin * 0.5, thin * 0.15], [thin * 1.05, thin * 0.6, thin * 1.15]);
      legs.push(l);
      g.add(l);
    }
    const h = group();
    h.position.set(...head);
    put(h, ROUND, f, [0, 0, 0], [size, size * 0.95, size]);
    face(h, size, g);
    g.add(bake(h));
    for (const l of legs) bake(l);
    g.userData = { legs, head: h };
    return g;
  }
  const ears = (h, color, x, y, z, w, l, roll, inner) => { for (const s of [-1, 1]) { put(h, ROUND, fur(color), [s * x, y, z], [w, l, w * 0.35], [0, 0, -s * roll]); if (inner) put(h, ROUND, plain(inner), [s * x, y, z + w * 0.2], [w * 0.6, l * 0.7, w * 0.25], [0, 0, -s * roll]); } };
  const whiskers = (h, s) => { for (const a of [-1, 1]) for (const k of [-1, 0, 1]) rod(h, plain(0xf5efe2), [a * s * 0.3, -s * 0.22, s * 0.95], [a * s * 1.3, -s * 0.22 + k * s * 0.22, s * 0.8], s * 0.02); };
  function bird({ coat, wing = coat, beak = 0xf0a32c, flat = false, comb = 0, tail = coat, neck = 0.32, extra }) {
    const g = group(), f = fur(coat), legs = [];
    put(g, ROUND, f, [0, 0.42, 0], [0.27, 0.25, 0.36]);
    put(g, PILL, f, [0, 0.42 + neck * 0.8, 0.24], [0.26, neck * 0.85, 0.26], [0.18, 0, 0]);
    for (const s of [-1, 1]) {
      put(g, ROUND, fur(wing), [s * 0.25, 0.45, -0.04], [0.07, 0.17, 0.28], [0.15, 0, 0]);
      const l = group();
      l.position.set(s * 0.1, 0.25, 0);
      rod(l, plain(beak), [0, 0, 0], [0, -0.23, 0], 0.02);
      put(l, ROUND, plain(beak), [0, -0.235, 0.05], [flat ? 0.08 : 0.06, 0.018, 0.1]);
      legs.push(bake(l));
      g.add(l);
    }
    for (const a of [-0.35, 0, 0.35]) put(g, ROUND, fur(tail), [a * 0.25, 0.58, -0.38], [0.05, 0.2, 0.09], [-0.7, 0, -a]);
    const h = group();
    h.position.set(0, 0.5 + neck * 1.45, 0.29);
    put(h, ROUND, f, [0, 0, 0], [0.155]);
    if (flat) put(h, ROUND, plain(beak), [0, -0.03, 0.19], [0.085, 0.03, 0.13]);
    else put(h, SPIKE, plain(beak), [0, -0.02, 0.2], [0.05, 0.16, 0.05], [PI / 2, 0, 0]);
    if (comb) { for (const [z, r] of [[0.07, 0.05], [0, 0.065], [-0.07, 0.05]]) put(h, ROUND, plain(0xd8342b), [0, 0.15, z], [0.022, r * comb, r]); put(h, ROUND, plain(0xd8342b), [0, -0.12, 0.13], [0.03, 0.06 * comb, 0.03]); }
    eyes(h, 0.095, 0.04, 0.1, 0.028);
    extra?.(h, g);
    g.add(bake(h));
    g.userData = { legs, head: h };
    return g;
  }
  const ANIMALS = {
    goose: () => bird({ coat: 0xf6f2e8, flat: true, neck: 0.55, extra: (h, g) => {
      // A headscarf, glasses and a shawl.
      put(h, ROUND, plain(0xc8413a), [0, 0.045, -0.03], [0.172, 0.15, 0.165]);
      put(h, ROUND, plain(0xc8413a), [0, -0.15, 0.1], [0.05, 0.05, 0.04]);
      for (const s of [-1, 1]) put(h, RING, metal(0xd6a23c), [s * 0.075, 0.03, 0.15], [0.055, 0.055, 0.05]);
      put(g, TAPER, fur(0x6a87b8), [0, 0.6, 0.12], [0.25, 0.17, 0.28], [0.3, 0, 0]);
    } }),
    rooster: () => bird({ coat: 0xb4532a, wing: 0x7c3a22, tail: 0x1f5a4c, comb: 1.6, neck: 0.4, extra: h => {
      rod(h, plain(0x26282d), [-0.17, 0.03, 0], [-0.17, 0.05, 0], 0.07);
      for (const s of [-1, 1]) put(h, TUBE, plain(0xf0c337), [s * 0.165, 0.02, 0], [0.065, 0.06, 0.065], [0, 0, PI / 2]);
      put(h, RING, plain(0x26282d), [0, 0.03, 0], [0.17, 0.2, 0.12]);
    } }),
    hen: () => bird({ coat: 0xe9dcc2, wing: 0xcfb489, comb: 1 }),
    duck: () => bird({ coat: 0xf3d64e, wing: 0xe2bd35, flat: true, neck: 0.24, extra: h => {
      put(h, TUBE, plain(0xf7f5ef), [0, 0.15, -0.01], [0.15, 0.07, 0.15]);
      put(h, ROUND, plain(0xf7f5ef), [0, 0.19, -0.01], [0.18, 0.045, 0.18]);
      put(h, TUBE, plain(0x20324f), [0, 0.125, 0.0], [0.157, 0.035, 0.157]);
      put(h, ROUND, plain(0x20324f), [0, 0.115, 0.15], [0.12, 0.014, 0.08]);
      put(h, ROUND, metal(0xe5b53a), [0, 0.165, 0.145], [0.03, 0.03, 0.015]);
    } }),
    pig: () => beast({ coat: 0xf0a8a0, long: 0.95, fat: 0.46, tall: 0.22, thin: 0.085, head: [0, 0.68, 0.66], size: 0.29, face: (h, s, g) => {
      put(h, TUBE, plain(0xe58d88), [0, -0.05, 0.3], [0.12, 0.1, 0.1], [PI / 2, 0, 0]);
      for (const a of [-1, 1]) put(h, ROUND, plain(0x8f4a4a), [a * 0.045, -0.05, 0.35], [0.022, 0.035, 0.01]);
      ears(h, 0xf0a8a0, 0.17, 0.25, 0.04, 0.1, 0.13, 0.5, 0xe58d88);
      eyes(h, 0.12, 0.09, 0.24, 0.032);
      put(g, RING, fur(0xf0a8a0), [0, 0.68, -0.73], [0.07, 0.07, 0.2], [0, 0.5, 0]);
    } }),
    sheep: () => beast({ coat: 0x4a3d38, leg: 0x4a3d38, long: 0.85, fat: 0.42, tall: 0.35, thin: 0.065, head: [0, 0.98, 0.68], size: 0.22, face: (h, s, g) => {
      const { fraction } = dice(4);
      for (let i = 0; i < 46; i++) { const u = fraction() * 2 - 1, a = fraction() * 2 * PI, r = Math.sqrt(1 - u * u); put(g, ROUND, fur(0xf6efdf), [Math.cos(a) * r * 0.36, 0.72 + Math.sin(a) * r * 0.3, u * 0.5], [0.17 + fraction() * 0.05]); }
      for (let i = 0; i < 9; i++) put(h, ROUND, fur(0xf6efdf), [(fraction() - 0.5) * 0.26, 0.17 + fraction() * 0.08, (fraction() - 0.6) * 0.24], [0.1]);
      put(h, ROUND, fur(0x4a3d38), [0, -0.07, 0.15], [0.13, 0.12, 0.14]);
      ears(h, 0x4a3d38, 0.25, 0.03, 0, 0.06, 0.13, 1.7);
      eyes(h, 0.1, 0.03, 0.19, 0.035, true);
    } }),
    goat: () => beast({ coat: 0xd9d2c4, leg: 0xb4a78f, long: 0.9, fat: 0.34, tall: 0.45, thin: 0.06, head: [0, 1.05, 0.66], size: 0.2, face: h => {
      put(h, ROUND, fur(0xd9d2c4), [0, -0.08, 0.16], [0.12, 0.11, 0.17]);
      put(h, SPIKE, fur(0xf2ede0), [0, -0.27, 0.2], [0.06, 0.22, 0.06], [PI, 0, 0]);
      for (const s of [-1, 1]) { rod(h, plain(0x6d5d49), [s * 0.08, 0.15, 0], [s * 0.14, 0.38, -0.08], 0.035, 0.022); rod(h, plain(0x6d5d49), [s * 0.14, 0.37, -0.08], [s * 0.18, 0.44, -0.25], 0.022, 0.006); }
      ears(h, 0xb4a78f, 0.23, 0.04, -0.02, 0.05, 0.13, 1.8);
      eyes(h, 0.1, 0.04, 0.16, 0.032, true);
    } }),
    donkey: () => beast({ coat: 0x8b8580, leg: 0x6f6964, long: 1.15, fat: 0.42, tall: 0.62, thin: 0.075, head: [0, 1.5, 0.95], size: 0.21, face: (h, s, g) => {
      put(h, ROUND, fur(0x8b8580), [0, -0.1, 0.17], [0.15, 0.15, 0.25], [0.4, 0, 0]);
      put(h, ROUND, fur(0xe4ddd0), [0, -0.19, 0.32], [0.13, 0.12, 0.12]);
      ears(h, 0x8b8580, 0.13, 0.38, -0.06, 0.07, 0.25, 0.25, 0xc9a59a);
      eyes(h, 0.15, 0.05, 0.15, 0.038);
      rod(g, fur(0x8b8580), [0, 1.0, 0.5], [0, 1.45, 0.85], 0.2, 0.15);
      for (let i = 0; i < 6; i++) put(g, ROUND, fur(0x3c3734), [0, 1.22 + i * 0.085, 0.4 + i * 0.085], [0.05, 0.11, 0.09]);
      for (const x of [-1, 1]) put(g, SOFT, timber(0xa9743e), [x * 0.48, 0.95, -0.05], [0.3, 0.38, 0.55]);
    } }),
    cow: () => beast({ coat: 0xf4efe6, long: 1.45, fat: 0.58, tall: 0.58, thin: 0.1, head: [0, 1.4, 1.1], size: 0.27, face: (h, s, g) => {
      put(h, ROUND, plain(0xe9a79e), [0, -0.14, 0.24], [0.2, 0.15, 0.17]);
      for (const a of [-1, 1]) { put(h, ROUND, plain(0x8d4f4b), [a * 0.08, -0.12, 0.39], [0.03, 0.04, 0.02]); rod(h, plain(0xe6d9b8), [a * 0.15, 0.2, 0], [a * 0.25, 0.38, 0.03], 0.045, 0.01); }
      ears(h, 0x2c2725, 0.32, 0.07, 0, 0.08, 0.15, 1.7);
      eyes(h, 0.15, 0.06, 0.22, 0.045, true);
      for (const [x, y, z, r] of [[0.42, 1.15, 0.25, 0.3], [-0.42, 1.0, -0.2, 0.34], [0.38, 0.9, -0.5, 0.24], [0.05, 1.4, -0.3, 0.3], [-0.38, 1.25, 0.5, 0.2]]) put(g, ROUND, fur(0x2c2725), [x, y, z], [Math.abs(x) > 0.2 ? 0.1 : r, Math.abs(x) > 0.2 ? r : 0.1, r]);
    } }),
    elephant: () => beast({ coat: 0x9a9ba5, long: 2.2, fat: 1, tall: 0.75, thin: 0.25, head: [0, 1.95, 1.6], size: 0.62, face: h => {
      let [y, z, r] = [-0.1, 0.5, 0.23];
      for (let i = 0; i < 9; i++) { put(h, ROUND, fur(0x9a9ba5), [0, y, z], [r]); z += 0.11 - i * 0.004; y -= 0.16 - i * 0.012; r *= 0.93; }
      for (const s of [-1, 1]) { put(h, ROUND, fur(0x9a9ba5), [s * 0.78, 0.1, -0.1], [0.5, 0.62, 0.09], [0, -s * 0.35, 0]); put(h, ROUND, plain(0xd9a5a3), [s * 0.78, 0.08, -0.03], [0.36, 0.47, 0.06], [0, -s * 0.35, 0]); rod(h, plain(0xfaf3de), [s * 0.28, -0.25, 0.45], [s * 0.34, -0.5, 0.85], 0.065, 0.02); }
      eyes(h, 0.3, 0.17, 0.5, 0.07, true);
    } }),
    mole: () => beast({ coat: 0x4b4450, long: 0.7, fat: 0.36, tall: 0.06, thin: 0.08, head: [0, 0.38, 0.45], size: 0.23, face: (h, s, g) => {
      put(h, SPIKE, fur(0x4b4450), [0, -0.03, 0.24], [0.15, 0.3, 0.13], [PI / 2, 0, 0]);
      put(h, ROUND, plain(0xf08c96), [0, -0.03, 0.39], [0.05]);
      for (const a of [-1, 1]) { put(h, RING, plain(0x2b2b30), [a * 0.09, 0.08, 0.17], [0.065, 0.065, 0.08]); put(h, ROUND, plain(0x1d2b33, 0.1), [a * 0.09, 0.08, 0.16], [0.06, 0.06, 0.03]); put(g, ROUND, plain(0xf0a6a0), [a * 0.33, 0.14, 0.42], [0.14, 0.05, 0.16], [0, a * 0.5, 0]); }
      put(h, ROUND, plain(0xf0b92f), [0, 0.13, -0.04], [0.22, 0.15, 0.22]);
      put(h, TUBE, lamp(0xfff2b0), [0, 0.2, 0.16], [0.05, 0.05, 0.05], [PI / 2, 0, 0]);
    } }),
    hedgehog: () => beast({ coat: 0xcfa577, long: 0.62, fat: 0.38, tall: 0.07, thin: 0.055, head: [0, 0.33, 0.42], size: 0.2, face: (h, s, g) => {
      put(h, SPIKE, fur(0xcfa577), [0, -0.04, 0.2], [0.13, 0.26, 0.12], [PI / 2, 0, 0]);
      put(h, ROUND, plain(BLACK, 0.2), [0, -0.03, 0.34], [0.05]);
      ears(h, 0xcfa577, 0.14, 0.15, 0, 0.07, 0.07, 0.4);
      eyes(h, 0.1, 0.06, 0.16, 0.035);
      put(g, ROUND, fur(0x5b4636), [0, 0.38, -0.06], [0.39, 0.34, 0.42]);
      for (let i = 0; i < 230; i++) {
        const u = 1 - (i + 0.5) / 230 * 1.25, a = i * 2.4, r = Math.sqrt(1 - u * u), x = Math.cos(a) * r, z = Math.sin(a) * r;
        if (z > 0.55 - u * 0.3) continue;
        const at = [x * 0.38, 0.38 + u * 0.33, z * 0.42 - 0.06];
        rod(g, plain(i % 3 ? 0x7d624b : 0xe8d9bb), at, [at[0] + x * 0.16, at[1] + u * 0.14 + 0.02, at[2] + z * 0.16 - 0.06], 0.016, 0.003);
      }
    } }),
    hamster: () => beast({ coat: 0xe2a35c, leg: 0xf4f4f2, long: 0.45, fat: 0.36, tall: 0.07, thin: 0.08, head: [0, 0.78, 0.12], size: 0.25, face: (h, s, g) => {
      put(g, ROUND, plain(0xf4f4f2), [0, 0.36, 0], [0.33, 0.34, 0.3]);
      put(g, SOFT, plain(0xd6dade), [0, 0.42, -0.32], [0.36, 0.42, 0.18]);
      put(g, SOFT, plain(0x3b6fb5), [0, 0.4, 0.28], [0.18, 0.12, 0.06]);
      put(g, TUBE, metal(), [0, 0.6, 0.06], [0.25, 0.07, 0.25]);
      for (const a of [-1, 1]) { put(h, ROUND, fur(0xfaeedb), [a * 0.12, -0.07, 0.15], [0.13, 0.11, 0.12]); put(g, PILL, plain(0xf4f4f2), [a * 0.34, 0.42, 0.1], [0.14, 0.13, 0.14], [0.6, 0, a * 0.5]); }
      put(h, ROUND, plain(0xe98b8b), [0, -0.01, 0.26], [0.03]);
      ears(h, 0xe2a35c, 0.17, 0.2, 0, 0.08, 0.08, 0.5, 0xefb9a8);
      eyes(h, 0.1, 0.06, 0.2, 0.04);
      put(g, ROUND, glassy(0xbfe2f5, 0.22), [0, 0.8, 0.13], [0.38]);
    } }),
    cat: () => beast({ coat: 0x3a3532, long: 0.6, fat: 0.27, tall: 0.4, thin: 0.05, head: [0, 0.98, 0.42], size: 0.2, face: (h, s, g) => {
      ears(h, 0x3a3532, 0.12, 0.2, 0, 0.065, 0.13, 0.15, 0xc98f88);
      put(h, ROUND, plain(0xe29a94), [0, -0.04, 0.2], [0.025]);
      for (const a of [-1, 1]) { put(h, ROUND, lamp(0xf2c838, 0.35), [a * 0.085, 0.04, 0.17], [0.045, 0.04, 0.03]); put(h, ROUND, plain(BLACK, 0.1), [a * 0.085, 0.04, 0.195], [0.013, 0.035, 0.012]); }
      whiskers(h, 0.18);
      put(h, TUBE, metal(0xe7b93e), [0, 0.13, 0.0], [0.205, 0.04, 0.205]);
      rod(h, metal(0xe7b93e), [0, 0.13, 0.2], [0, 0.26, 0.24], 0.022, 0.012);
      for (let i = 0; i < 3; i++) put(g, RING, i % 2 ? plain(0x2b6cb0) : metal(0xe7b93e), [0, 0.8 - i * 0.05, 0.33 - i * 0.01], [0.15 + i * 0.035, 0.15 + i * 0.035, 0.18], [1.15, 0, 0]);
      rod(g, fur(0x3a3532), [0, 0.65, -0.42], [0.05, 1.05, -0.62], 0.035); rod(g, fur(0x3a3532), [0.05, 1.05, -0.62], [0.1, 1.2, -0.48], 0.035);
    } }),
    mouse: () => beast({ coat: 0xa89a90, long: 0.3, fat: 0.17, tall: 0.05, thin: 0.03, head: [0, 0.27, 0.2], size: 0.13, face: (h, s, g) => {
      ears(h, 0xa89a90, 0.12, 0.12, -0.02, 0.085, 0.085, 0.5, 0xefb9a8);
      put(h, ROUND, plain(0xe98b8b), [0, -0.02, 0.14], [0.02]);
      eyes(h, 0.055, 0.03, 0.11, 0.02);
      whiskers(h, 0.13);
      put(h, TUBE, plain(0xd94a35), [0, 0.15, 0], [0.065, 0.09, 0.065]);
      put(h, TUBE, plain(0xd94a35), [0, 0.11, 0.01], [0.1, 0.014, 0.1]);
      rod(g, plain(0xe0a59a), [0, 0.12, -0.2], [0.12, 0.05, -0.5], 0.014, 0.006);
    } }),
    tree: () => {
      const g = group(), leaf = fur(0x2f6b3f);
      rod(g, timber(0x6b4a2e), [0, 0, 0], [0, 0.6, 0], 0.16);
      for (let i = 0; i < 5; i++) put(g, new THREE.ConeGeometry(1, 1, 14), leaf, [0, 0.72 + i * 0.36, 0], [0.82 - i * 0.14, 0.62, 0.82 - i * 0.14], [0, i, 0]);
      const h = group();
      h.position.set(0, 1.05, 0.47);
      eyes(h, 0.13, 0.06, 0.08, 0.055, true);
      put(h, ROUND, plain(0x1f4a2b), [0, -0.1, 0.12], [0.1, 0.025, 0.03]);
      g.add(h);
      g.userData = { legs: [], head: h };
      return g;
    },
  };
  ANIMALS.hens = ANIMALS.hen;

  return {
    ...Assets.each('farm-', ANIMALS),
  };
});
