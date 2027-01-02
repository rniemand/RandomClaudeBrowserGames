// Vehicles and tools: everything that sweeps a moon, from a feather duster to a sweeper with rollers. First made for Dust Bunnies. How to use it: ../README.md.
// Needs: scene.js, kits/dust-bunnies.js.
Assets.pack('vehicles/moon-cleaners', {
  'moon-sweeper': { title: 'Moon sweeper, ten sizes', tags: 'broom brush vacuum scooter tractor cleaner machine', looks: { 'Feather duster': [0], 'Dustpan brush': [1], Broom: [2], 'Mega broom': [3], 'Vacuum cleaner': [4], 'Turbo vacuum': [5], 'Sweeper scooter': [6], 'Dust tractor': [7], 'Moon muncher': [8], 'Whopper chopper': [9] } },
  'moon-bin-rocket': { title: 'Rocket that takes the dust away', tags: 'rocket spaceship bin' },
}, () => {
  const { group, INK, bristles, CAPSULE } = Assets.kit('dust-bunnies');

  const wheel = (g, x, y, z, r, w = 0.18) => {
    const turn = group(g, [x, y, z]);
    put(turn, ROD, paint(INK), [0, 0, 0], [r, w, r], [0, 0, Math.PI / 2]);
    put(turn, ROD, paint(0xffd23f), [0, 0, 0], [r * 0.5, w + 0.04, r * 0.5], [0, 0, Math.PI / 2]);
    put(turn, BOX, paint(0xffffff), [0, 0, 0], [w + 0.06, r * 0.9, r * 0.2]);
    return turn;
  };
  // A turning brush with stripes, lying across.
  const roller = (g, y, z, r, wide, a, b) => {
    const turn = group(g, [0, y, z]), n = Math.max(3, Math.round(wide * 4));
    for (let i = 0; i < n; i++) {
      put(turn, new THREE.CylinderGeometry(1, 1, 1, 7), paint(i % 2 ? a : b, { flat: true }), [((i + 0.5) / n - 0.5) * wide * 2, 0, 0], [r, (wide * 2) / n, r], [i * 0.5, 0, Math.PI / 2]);
    }
    return turn;
  };
  // Returns { group, seat, spin, blades }. With a seat the bunny rides, at that height and depth.
  function toolModel(level, wide = [0.55, 0.66, 0.78, 0.9, 1.03, 1.17, 1.32, 1.5, 1.7, 1.95][level]) {
    const g = group(null), spin = [], z = wide * 0.75;
    let seat = null, blades = null;
    const pole = (color, from = 0.62) => {
      const dy = from - 0.2, dz = z - 0.25;
      put(g, ROD, paint(color), [0, 0.2 + dy / 2, 0.25 + dz / 2], [0.04, Math.hypot(dy, dz), 0.04], [-Math.atan2(dz, dy), 0, 0]);
    };
    if (level === 0) {
      pole(0x8d6239);
      [0xff5a8a, 0xffd23f, 0x35c8e0, 0xb79bff, 0xff8a4d].forEach((c, i) => put(g, BALL, paint(c), [(i - 2) * 0.2, 0.17 + (i % 2) * 0.05, z + 0.1 - Math.abs(i - 2) * 0.07], [0.16, 0.13, 0.24], [0, (i - 2) * 0.35, 0]));
    } else if (level === 1) {
      put(g, BOX, paint(0xff4d5e), [0, 0.35, z - 0.12], [0.16, 0.12, 0.55], [0.5, 0, 0]);
      put(g, BOX, paint(0xff4d5e), [0, 0.25, z + 0.1], [wide * 2, 0.12, 0.28]);
      bristles(g, z + 0.1, wide, 0xffe9b0);
    } else if (level === 2 || level === 3) {
      pole(level === 2 ? 0xc98f4e : 0xffd23f, 0.75);
      put(g, BOX, paint(level === 2 ? 0x2f7bff : 0xff4d8d), [0, 0.28, z + 0.05], [wide * 2, 0.14, 0.3]);
      bristles(g, z + 0.05, wide, level === 2 ? 0xf2c35b : 0x35c8e0, 0.24);
      if (level === 3) bristles(g, z + 0.24, wide, 0xffffff, 0.2);
    } else if (level < 6) {
      const c = level === 4 ? 0x23c4b0 : 0xff4d5e;
      pole(0x8b90ad, 0.75);
      put(g, BOX, paint(c), [0, 0.16, z + 0.05], [wide * 2, 0.2, 0.4]);
      put(g, BOX, paint(0xfff3a8, { glow: 0.9 }), [0, 0.18, z + 0.26], [wide * 1.7, 0.08, 0.04]);
      for (const s of level === 4 ? [1] : [-1, 1]) {
        put(g, CAPSULE, paint(c), [s * 0.62, 0.38, -0.25], [0.2, 0.16, 0.2]);
        put(g, BALL, paint(0xffffff), [s * 0.62, 0.5, -0.03], [0.09]);
        if (level === 5) put(g, SPIKE, paint(0xff8a1f, { glow: 0.8 }), [s * 0.62, 0.3, -0.55], [0.13, 0.4, 0.13], [-Math.PI / 2, 0, 0]);
      }
    } else if (level === 6) {
      seat = [0.42, -0.1];
      put(g, BOX, paint(0xb79bff), [0, 0.34, 0], [0.62, 0.14, 1.5]);
      put(g, ROD, paint(0xffffff), [0, 0.85, 0.62], [0.05, 1, 0.05], [-0.15, 0, 0]);
      put(g, BOX, paint(INK), [0, 1.3, 0.55], [0.8, 0.08, 0.08]);
      put(g, BALL, paint(0xfff3a8, { glow: 0.9 }), [0, 1.1, 0.68], [0.13]);
      spin.push(wheel(g, 0, 0.26, -0.72, 0.26, 0.4), roller(g, 0.27, z, 0.27, wide, 0xff8fc0, 0xffffff));
    } else if (level === 7) {
      seat = [0.95, -0.35];
      put(g, BOX, paint(0x2f9e44), [0, 0.85, 0.15], [0.8, 0.55, 1.5]);
      put(g, BOX, paint(0x247a35), [0, 1.0, -0.75], [0.9, 0.5, 0.15]);
      put(g, BOX, paint(0xffffff), [0, 0.9, 0.92], [0.6, 0.3, 0.04]);
      for (const s of [-1, 1]) put(g, BALL, paint(0xfff3a8, { glow: 0.9 }), [s * 0.25, 1.05, 0.93], [0.1]);
      put(g, ROD, paint(INK), [0.28, 1.4, 0.55], [0.07, 0.7, 0.07]);
      spin.push(wheel(g, -0.62, 0.6, -0.4, 0.6, 0.3), wheel(g, 0.62, 0.6, -0.4, 0.6, 0.3), wheel(g, -0.5, 0.35, 0.55, 0.35, 0.2), wheel(g, 0.5, 0.35, 0.55, 0.35, 0.2), roller(g, 0.34, z + 0.35, 0.34, wide, 0xffd23f, 0x2f9e44));
    } else if (level === 8) {
      seat = [1.35, -0.35];
      put(g, BALL, paint(0x9a4dff), [0, 0.95, -0.1], [1.05, 0.8, 1.2]);
      put(g, BOX, paint(0x4a1f8f), [0, 0.6, z - 0.1], [wide * 1.9, 0.75, 0.7]);
      for (const s of [-1, 1]) {
        put(g, BALL, paint(0xffffff), [s * 0.5, 1.6, 0.6], [0.27]);
        put(g, BALL, paint(INK), [s * 0.5, 1.64, 0.82], [0.12]);
        spin.push(wheel(g, s * 1.05, 0.42, -0.6, 0.42, 0.28));
      }
      for (let i = 0; i < 7; i++) put(g, SPIKE, paint(0xffffff), [(i - 3) * wide * 0.27, 0.85, z + 0.3], [0.17, 0.4, 0.12], [Math.PI, 0, 0]);
      spin.push(roller(g, 0.36, z + 0.25, 0.36, wide, 0xff5a8a, 0xffd23f));
    } else {
      seat = [1.2, 0.2];
      put(g, BALL, paint(0xff8a1f), [0, 1.35, 0], [0.8, 0.65, 1.1]);
      put(g, CAPSULE, paint(0xff8a1f), [0, 1.55, -1.5], [0.17, 0.5, 0.17], [Math.PI / 2, 0, 0]);
      const tail = group(g, [0.2, 1.6, -2.3]);
      put(tail, BOX, paint(0xffffff), [0, 0, 0], [0.06, 0.8, 0.14]);
      spin.push(tail);
      put(g, ROD, paint(INK), [0, 2.5, -0.7], [0.07, 1.6, 0.07]);
      blades = group(g, [0, 3.3, -0.7]);
      for (const r of [0, Math.PI / 2]) put(blades, BOX, paint(0xffffff), [0, 0, 0], [4, 0.06, 0.26], [0, r, 0]);
      put(g, ROD, paint(0xffd23f), [0, 0.6, 0.8], [0.1, 0.8, 0.1]);
      spin.push(roller(g, 0.4, z, 0.4, wide, 0x35c8e0, 0xffffff), roller(g, 0.28, z - 0.6, 0.28, wide * 0.9, 0xff5a8a, 0xffd23f));
    }
    return { group: g, seat, spin, blades };
  }

  function rocketModel() {
    const g = group(null);
    put(g, ROD, paint(0xffffff), [0, 1.7, 0], [0.6, 2, 0.6]);
    put(g, SPIKE, paint(0xff4d5e), [0, 3.25, 0], [0.62, 1.1, 0.62]);
    put(g, ROD, paint(0xff4d5e), [0, 0.85, 0], [0.63, 0.25, 0.63]);
    put(g, ROD, paint(0x8b90ad), [0, 0.5, 0], [0.42, 0.5, 0.42]);
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2 + Math.PI / 4;
      put(g, BOX, paint(0x2f7bff), [Math.sin(a) * 0.75, 0.6, Math.cos(a) * 0.75], [0.12, 1.2, 0.6], [0, a, 0]);
    }
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2;
      put(g, BALL, paint(0x35c8e0, { glow: 0.3 }), [Math.sin(a) * 0.52, 2.1, Math.cos(a) * 0.52], [0.24, 0.24, 0.24]);
    }
    return g;
  }

  return {
    'moon-sweeper': toolModel,
    'moon-bin-rocket': rocketModel,
  };
});
