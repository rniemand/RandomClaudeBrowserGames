// Actors: bad dreams that creep over a bed, its sleeper and a cat. Each is { solid, glow }, two lists of parts, or one list. First made for Counterpane. How to use it: ../README.md.
// Needs: kits/counterpane.js.
Assets.pack('actors/bad-dreams', {
  'dream-fret': { title: 'Bad dream: fret', tags: 'ghost nightmare creature enemy' },
  'dream-bogle': { title: 'Bad dream: bogle', tags: 'ghost nightmare creature enemy' },
  'dream-whatif': { title: 'Bad dream: whatif', tags: 'ghost nightmare creature enemy' },
  'dream-whatif2': { title: 'Bad dream: whatif 2', tags: 'ghost nightmare creature enemy' },
  'dream-whatif3': { title: 'Bad dream: whatif 3', tags: 'ghost nightmare creature enemy' },
  'dream-racket': { title: 'Bad dream: racket', tags: 'ghost nightmare creature enemy' },
  'dream-shiver': { title: 'Bad dream: shiver', tags: 'ghost nightmare creature enemy' },
  'dream-moth': { title: 'Bad dream: moth', tags: 'ghost nightmare creature enemy' },
  'dream-knot': { title: 'Bad dream: knot', tags: 'ghost nightmare creature enemy' },
  'dream-under': { title: 'Bad dream: under', tags: 'ghost nightmare creature enemy' },
  'dream-draught': { title: 'Bad dream: draught', tags: 'ghost nightmare creature enemy' },
  'dream-mare': { title: 'Bad dream: mare', tags: 'ghost nightmare creature enemy' },
  'sleeper': { title: 'Sleeping child', tags: 'person child bed' },
  'curled-cat': { title: 'Curled up cat', tags: 'cat animal' },
}, () => {
  const { ball, tube, hoop, flat, part, slab, around } = Assets.kit('counterpane');

  const eyes = (x, y, gap, r = 0.055, white = '#fffbe8') => [1, -1].flatMap(s => [ball(r, white, x, y, s * gap, {}, 9), ball(r * 0.5, '#1a1626', x + r * 0.72, y + r * 0.1, s * gap, {}, 7)]);
  const feet = (color, x = 0, gap = 0.1, r = 0.07) => [1, -1].map(s => ball(r, color, x + s * 0.03, r * 0.6, s * gap, { sx: 1.35, sy: 0.65 }, 8));
  const whatif = (color, light, k) => ({
    solid: [tube(0.2 * k, 0.24 * k, 0.05 * k, light), ball(0.26 * k, color, 0, 0.27 * k, 0, { sy: 0.95 }), ball(0.18 * k, light, 0, 0.55 * k, 0), hoop(0.225 * k, 0.018 * k, light, 0, 0.38 * k, 0, flat), part(new THREE.TorusGeometry(0.09 * k, 0.03 * k, 7, 14, 4.2), '#ffcf4d', 0, 0.84 * k, 0, { rz: -1.3 }), ball(0.035 * k, '#ffcf4d', 0, 0.71 * k, 0, {}, 7), ball(0.06 * k, '#ffcf4d', 0.235 * k, 0.24 * k, 0, { sx: 0.5 }, 9)],
    glow: eyes(0.14 * k, 0.57 * k, 0.07 * k, 0.045 * k),
  });

  const DREAMS = {
    // A crumpled grey ball of fuss.
    fret: () => ({ solid: [part(new THREE.IcosahedronGeometry(0.21, 0), '#98a1b8', 0, 0.24, 0), part(new THREE.IcosahedronGeometry(0.2, 0), '#b0b8cc', 0.02, 0.25, 0, { ry: 0.7, rx: 0.6 }), ...feet('#4a5063'), slab(0.12, 0.02, 0.025, '#3a3f50', 0.17, 0.36, 0.08, { rx: 0.5 }), slab(0.12, 0.02, 0.025, '#3a3f50', 0.17, 0.36, -0.08, { rx: -0.5 })], glow: eyes(0.165, 0.29, 0.075, 0.05) }),
    bogle: () => ({ solid: [part(new THREE.ConeGeometry(0.27, 0.62, 9), '#5d3fa8', 0, 0.33, 0), ball(0.17, '#6f4fc0', 0, 0.52, 0), part(new THREE.ConeGeometry(0.09, 0.24, 7), '#6f4fc0', -0.09, 0.71, 0, { rz: 0.7 }), ball(0.12, '#201638', 0.08, 0.51, 0, { sy: 0.9 }), ...[1, -1].map(s => part(new THREE.ConeGeometry(0.055, 0.26, 6), '#7d5ed0', 0.14, 0.36, s * 0.2, { rz: -1.2, ry: s * -0.3 }))], glow: [1, -1].map(s => ball(0.038, '#f2ff8a', 0.175, 0.53, s * 0.055, {}, 8)) }),
    whatif: () => whatif('#2f8fa0', '#f3e4c4', 1.05),
    whatif2: () => whatif('#d9743f', '#f3e4c4', 0.78),
    whatif3: () => whatif('#6ea04c', '#f3e4c4', 0.55),
    // An alarm clock at a run.
    racket: () => ({
      solid: [part(new THREE.CylinderGeometry(0.24, 0.24, 0.16, 18), '#e0457c', 0, 0.36, 0, { rz: Math.PI / 2 }), part(new THREE.CylinderGeometry(0.195, 0.195, 0.02, 18), '#fff4e2', 0.085, 0.36, 0, { rz: Math.PI / 2 }), slab(0.02, 0.13, 0.025, '#2a1c2c', 0.1, 0.36), slab(0.02, 0.025, 0.1, '#2a1c2c', 0.1, 0.35, 0.05), ...[1, -1].flatMap(s => [ball(0.1, '#ffcf4d', 0, 0.62, s * 0.13, { sy: 0.8 }), part(new THREE.CylinderGeometry(0.02, 0.02, 0.18, 6), '#8f2450', 0, 0.12, s * 0.13, { rx: s * -0.35 })]), ball(0.035, '#8f2450', 0, 0.68, 0, {}, 7), ...feet('#8f2450', 0.02, 0.16, 0.055)],
      glow: eyes(0.1, 0.42, 0.075, 0.04),
    }),
    shiver: () => ({
      solid: [ball(0.31, '#a6dcf2', 0, 0.3, 0, { sy: 0.92 }), ball(0.2, '#c9ecfa', 0.05, 0.6, 0), ...around(7, a => part(new THREE.ConeGeometry(0.045, 0.22, 5), '#eefaff', Math.cos(a) * 0.23, 0.5, Math.sin(a) * 0.23, { rz: -Math.cos(a) * 1.1, rx: Math.sin(a) * 1.1 })), ...around(5, a => part(new THREE.ConeGeometry(0.04, 0.2, 5), '#eefaff', 0.02 + Math.cos(a) * 0.1, 0.8, Math.sin(a) * 0.1, { rz: -Math.cos(a) * 0.5, rx: Math.sin(a) * 0.5 })), slab(0.03, 0.03, 0.14, '#3a6c8c', 0.24, 0.51), ...feet('#6fb4d6', 0.02, 0.15, 0.1)],
      glow: eyes(0.21, 0.63, 0.08, 0.05, '#ffffff'),
    }),
    moth: () => ({
      solid: [ball(0.1, '#c9ab7c', 0, 0.12, 0, { sx: 2 }), ball(0.09, '#e6d2a8', 0.2, 0.15, 0), ...[1, -1].flatMap(s => [ball(0.24, '#b98f5a', 0.04, 0.17, s * 0.25, { sy: 0.1, sx: 0.8, ry: s * 0.4 }), ball(0.16, '#d8b884', -0.14, 0.16, s * 0.2, { sy: 0.1 }), ball(0.07, '#6b4630', 0.05, 0.195, s * 0.29, { sy: 0.1 }), part(new THREE.CylinderGeometry(0.006, 0.02, 0.18, 4), '#6b4630', 0.3, 0.23, s * 0.07, { rz: -0.8, rx: s * 0.5 })])],
      glow: eyes(0.25, 0.19, 0.05, 0.03),
    }),
    // A ball of yarn, pulled tight.
    knot: () => ({ solid: [ball(0.27, '#8b8f77', 0, 0.32, 0), ...[[0, 0], [0.9, 0.4], [1.9, 1.1], [0.5, 2], [2.4, 2.4], [1.4, 1.9]].map(([rx, ry], i) => hoop(0.27, 0.05, i % 2 ? '#a9ad92' : '#6d725c', 0, 0.32, 0, { rx, ry })), part(new THREE.TorusGeometry(0.16, 0.03, 6, 12, 2.4), '#a9ad92', -0.3, 0.08, 0.04, flat), ...feet('#565a48', 0.03, 0.12)], glow: eyes(0.29, 0.38, 0.085, 0.05) }),

    under: () => ({
      solid: [ball(0.62, '#3c2a70', 0, 0.42, 0, { sy: 0.85, sx: 0.95 }, 20), ball(0.4, '#4c3790', 0.15, 0.75, 0, {}, 16), ...around(12, a => part(new THREE.ConeGeometry(0.13, 0.34, 6), '#33235f', Math.cos(a) * 0.52, 0.16, Math.sin(a) * 0.55, { rz: -Math.cos(a) * 1.9, rx: Math.sin(a) * 1.9 })), ...[1, -1].flatMap(s => [ball(0.17, '#4c3790', 0.46, 0.2, s * 0.42, {}, 10), ...[-1, 0, 1].map(i => part(new THREE.ConeGeometry(0.035, 0.16, 5), '#f3e4c4', 0.62, 0.15, s * 0.42 + i * 0.09, { rz: -1.5 }))]), ...[-2, -1, 0, 1, 2].map(i => part(new THREE.ConeGeometry(0.04, 0.12, 4), '#f3e4c4', 0.52 - Math.abs(i) * 0.03, 0.55, i * 0.09, { rx: Math.PI }))],
      glow: [...eyes(0.45, 0.86, 0.14, 0.1, '#f2ff8a'), ball(0.05, '#f2ff8a', 0.42, 1.03, 0.02, {}, 8), ball(0.045, '#f2ff8a', 0.36, 0.98, 0.26, {}, 8), ball(0.045, '#f2ff8a', 0.36, 0.98, -0.26, {}, 8)],
    }),
    draught: () => ({
      solid: [0, 1, 2, 3, 4, 5].map(i => hoop(0.14 + i * 0.085, 0.055 + i * 0.008, i % 2 ? '#d5f1fb' : '#86c9e6', Math.sin(i * 1.3) * 0.08, 0.1 + i * 0.2, Math.cos(i * 1.7) * 0.07, { rx: Math.PI / 2 + Math.sin(i) * 0.14 })).concat([ball(0.3, '#b7e4f5', 0, 0.95, 0, {}, 14), ball(0.09, '#3a6c8c', 0.29, 0.86, 0, { sx: 0.6 }, 10), ...[1, -1].map(s => part(new THREE.ConeGeometry(0.1, 0.5, 7), '#d5f1fb', -0.05, 1.05, s * 0.5, { rx: s * 1.4 }))]),
      glow: eyes(0.25, 1.05, 0.11, 0.075, '#ffffff'),
    }),
    mare: () => ({
      solid: [
        ball(0.36, '#3a3f6b', -0.05, 0.72, 0, { sx: 1.35, sy: 0.9, sz: 0.85 }, 16), part(new THREE.CylinderGeometry(0.15, 0.24, 0.5, 10), '#3a3f6b', 0.42, 1.02, 0, { rz: -0.6 }), ball(0.17, '#454b7d', 0.6, 1.28, 0), part(new THREE.CylinderGeometry(0.09, 0.14, 0.3, 10), '#454b7d', 0.76, 1.17, 0, { rz: -2.1 + Math.PI }), ball(0.095, '#5a6196', 0.88, 1.1, 0, {}, 10),
        ...[[0.28, 0.2], [0.28, -0.2], [-0.36, 0.2], [-0.36, -0.2]].flatMap(([x, z]) => [tube(0.075, 0.055, 0.5, '#30355c', x, 0.1, z, {}, 8), tube(0.065, 0.085, 0.1, '#d8dcf5', x, 0, z, {}, 8)]),
        ...[1, -1].map(s => part(new THREE.ConeGeometry(0.05, 0.18, 6), '#454b7d', 0.55, 1.48, s * 0.09, { rz: 0.2 })),
      ],
      glow: [...[0, 1, 2, 3, 4, 5].map(i => part(new THREE.ConeGeometry(0.1, 0.36, 5), '#ffffff', 0.44 - i * 0.12, 1.42 - i * 0.12, 0, { rz: 0.95 })), part(new THREE.ConeGeometry(0.13, 0.62, 6), '#ffffff', -0.66, 0.72, 0, { rz: 2.3 }), ...[1, -1].map(s => ball(0.05, '#ffffff', 0.72, 1.32, s * 0.11, {}, 8))],
    }),
  };

  // The sleeper: a head on the pillow in a nightcap, facing up.
  const sleeper = () => [
    ball(0.62, '#f0c3a0', 0, 0.42, 0, { sy: 0.9 }, 20), ball(0.64, '#6b3f2a', 0.16, 0.43, 0, { sy: 0.86, sz: 0.98 }, 18), ball(0.09, '#e6a886', -0.12, 0.98, 0, {}, 9),
    ...[1, -1].flatMap(s => [part(new THREE.TorusGeometry(0.1, 0.018, 5, 10, Math.PI), '#5a3524', -0.05, 0.965, s * 0.24, { rx: -Math.PI / 2, rz: Math.PI / 2 }), ball(0.12, '#eda58c', -0.27, 0.87, s * 0.3, { sy: 0.4 }, 10)]),
    hoop(0.57, 0.11, '#fff4e2', 0.24, 0.45, 0, { ry: Math.PI / 2, rx: 0 }),
    part(new THREE.ConeGeometry(0.56, 1, 16), '#4f8fc0', 0.72, 0.5, 0.1, { rz: -Math.PI / 2 + 0.12, ry: -0.25 }), ball(0.17, '#fff4e2', 1.2, 0.52, 0.28, {}, 10),
  ];
  const cat = () => [
    ball(0.62, '#e09a4e', 0, 0.3, 0, { sy: 0.55, sx: 1.3, sz: 0.72 }, 18), ...[-0.35, -0.1, 0.15].map(x => part(new THREE.TorusGeometry(0.36, 0.04, 6, 14, Math.PI), '#b86e2c', x, 0.28, 0, { ry: Math.PI / 2, sz: 1 })),
    ball(0.27, '#e9ab62', 0.68, 0.3, 0.14, { sy: 0.85 }, 14), ...[0.02, 0.28].map(z => part(new THREE.ConeGeometry(0.09, 0.17, 5), '#e09a4e', 0.66, 0.55, z)), ...[0.05, 0.24].map(z => slab(0.02, 0.018, 0.08, '#5a3524', 0.925, 0.34, z)), ball(0.028, '#e47d78', 0.95, 0.28, 0.145, {}, 7),
    part(new THREE.TorusGeometry(0.42, 0.085, 7, 16, 2.6), '#e09a4e', 0.18, 0.12, 0.06, { rx: Math.PI / 2, rz: -0.5 }),
  ];

  return {
    ...Assets.each('dream-', DREAMS),
    'sleeper': sleeper,
    'curled-cat': cat,
  };
});
