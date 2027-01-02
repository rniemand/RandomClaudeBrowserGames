// Kit: one call for each coloured part (`cube`, `ball`, `rod`...), and `Person`, a figure that walks and sits. Made for Fare Fight, and used by its packs.
// Needs: scene.js.
Assets.kit('fare-fight', () => {
  const LOW = new THREE.SphereGeometry(1, 10, 7), HOOP = new THREE.TorusGeometry(1, 0.22, 6, 18), THIN = new THREE.TorusGeometry(1, 0.07, 5, 20), OCT = new THREE.CylinderGeometry(1, 1, 1, 8), CRUMB = new THREE.IcosahedronGeometry(1, 0);
  const cube = (color, at, size, turn) => part(BOX, color, at, size, turn), ball = (color, at, size, turn) => part(LOW, color, at, size, turn);
  const rod = (color, at, size, turn) => part(ROD, color, at, size, turn), spike = (color, at, size, turn) => part(SPIKE, color, at, size, turn);
  const hoop = (color, at, size, turn) => part(HOOP, color, at, size, turn), ring = (color, at, size, turn) => part(THIN, color, at, size, turn);
  const merge = parts => THREE.mergeGeometries(parts.flat(9));
  const LIE = [Math.PI / 2, 0, 0], ALONG = [0, 0, Math.PI / 2], INK = 0x262230, WHITE = 0xffffff, STEEL = 0xaab4bd, GOLD = 0xe9ac2c, WOOD = 0xa8703c, RED = 0xd8392f, BLUE = 0x2f78c4, GREEN = 0x4c9a45, CREAM = 0xf5e9cc, YELLOW = 0xffc51f, PINK = 0xf07aa8, LEATHER = 0x8a5230;

  // How people look. `hair` is a style, a colour and, for some, a beard.
  const LOOKS = {
    gus: { skin: 0xe0a27c, hair: 'short', tint: 0x8d8a86, beard: true, hat: 0x27406e, shirt: 0x9cc3e8, legs: 0x2f3a52, tie: RED, wide: 1.15 },
    dot: { skin: 0x8a5636, hair: 'puffs', tint: 0x261a18, shirt: 0xf0563c, legs: 0x26262e, band: YELLOW, wide: 0.88 },
    crumb: { skin: 0xf0c3a0, hair: 'short', tint: 0xb0562a, beard: true, chef: true, shirt: 0xf6f3ec, legs: 0x5b6b7c, apron: 0x3f8f6a, wide: 1.25 },
    parker: { skin: 0xc4875a, hair: 'short', tint: 0x2a211d, cap: 0x2f9c72, shirt: 0x2f9c72, legs: 0x244c8a, stripe: WHITE, whistle: true, wide: 1.05 },
    penny: { skin: 0xf3c9a8, hair: 'bun', tint: 0xc9762b, glasses: true, shirt: 0x8a4fae, legs: 0x3f2c55, bag: 0x6d3f24, wide: 0.92 },
    manny: { skin: 0xb9794c, hair: 'short', tint: 0x1f1a1a, moustache: true, cap: 0xd8641f, shirt: 0xd8641f, legs: 0xd8641f, stripe: STEEL, wide: 1.12 },
    melody: { skin: 0x6e432b, hair: 'big', tint: 0x2b1b1a, shirt: 0xffc83d, legs: 0xb0305c, phones: true, wide: 0.92 },
    nana: { skin: 0xf0cdb4, hair: 'bun', tint: 0xe4e4ea, glasses: true, shirt: 0xe58fb4, legs: 0x6e7aa8, scarf: 0x4a9a8a, wide: 1 },
    otto: { robot: true, skin: 0xb9c6cf, hat: 0x27406e, shirt: 0x8fa3b0, legs: 0x5f717d, wide: 1.1 },
  };
  function personParts(l, bag) {
    const w = l.wide ?? 1, trunk = [];
    if (l.robot) trunk.push(cube(l.shirt, [0, 0.72, 0], [0.5, 0.48, 0.34]), cube(INK, [0, 0.75, 0.17], [0.32, 0.22, 0.02]), [RED, YELLOW, GREEN].map((c, i) => ball(c, [-0.09 + i * 0.09, 0.75, 0.185], [0.03])), rod(0x5f717d, [0, 1, 0], [0.09, 0.1, 0.09]), cube(l.skin, [0, 1.24, 0], [0.46, 0.38, 0.38]), cube(INK, [0, 1.27, 0.19], [0.38, 0.17, 0.02]), [-1, 1].map(s => [ball(0x6ff0e0, [s * 0.09, 1.27, 0.2], [0.05, 0.06, 0.02]), rod(0x5f717d, [s * 0.25, 1.24, 0], [0.08, 0.06, 0.08], ALONG)]));
    else {
      trunk.push(ball(l.shirt, [0, 0.74, 0], [0.235 * w, 0.29, 0.17 * w]), ball(l.legs, [0, 0.52, 0], [0.21 * w, 0.14, 0.16 * w]), rod(l.skin, [0, 1.0, 0], [0.07, 0.12, 0.07]), part(BALL, l.skin, [0, 1.24, 0], [0.215, 0.225, 0.21]), ball(l.skin, [0, 1.21, 0.21], [0.04]), [-1, 1].map(s => [ball(WHITE, [s * 0.082, 1.27, 0.178], [0.045, 0.052, 0.03]), ball(INK, [s * 0.08, 1.268, 0.2], [0.024, 0.03, 0.02]), ball(l.skin, [s * 0.215, 1.23, 0], [0.035, 0.055, 0.04]), cube(l.tint, [s * 0.082, 1.34, 0.185], [0.08, 0.02, 0.03], [0, 0, -s * 0.1])]));
      if (!l.beard) trunk.push(cube(0x8a3a34, [0, 1.135, 0.185], [0.09, 0.02, 0.03]));
      if (l.hair) trunk.push(ball(l.tint, [0, 1.3, -0.045], [0.232, 0.21, 0.21]));
      if (l.hair === 'puffs') trunk.push([-1, 1].map(s => ball(l.tint, [s * 0.22, 1.42, -0.06], [0.13])));
      if (l.hair === 'big') trunk.push(ball(l.tint, [0, 1.38, -0.08], [0.33, 0.3, 0.27]));
      if (l.hair === 'bun') trunk.push(ball(l.tint, [0, 1.55, -0.08], [0.11]));
      if (l.hair === 'tail') trunk.push(ball(l.tint, [0, 1.28, -0.3], [0.08, 0.17, 0.09], [0.5, 0, 0]));
      if (l.beard) trunk.push(ball(l.tint, [0, 1.12, 0.09], [0.17, 0.12, 0.13]), cube(0x8a3a34, [0, 1.14, 0.215], [0.08, 0.02, 0.02]));
      if (l.moustache) trunk.push(cube(l.tint, [0, 1.165, 0.21], [0.16, 0.04, 0.03]));
    }
    if (l.hat) trunk.push(rod(l.hat, [0, l.robot ? 1.5 : 1.45, -0.01], [0.24, 0.11, 0.24]), rod(l.hat, [0, l.robot ? 1.57 : 1.52, -0.02], [0.285, 0.05, 0.285]), ball(INK, [0, l.robot ? 1.45 : 1.41, 0.17], [0.19, 0.02, 0.13]), ball(GOLD, [0, l.robot ? 1.52 : 1.47, 0.24], [0.045]));
    if (l.cap) trunk.push(ball(l.cap, [0, 1.38, -0.01], [0.24, 0.16, 0.23]), ball(l.cap, [0, 1.38, 0.2], [0.16, 0.025, 0.14]));
    if (l.chef) trunk.push(rod(WHITE, [0, 1.47, 0], [0.2, 0.14, 0.2]), ball(WHITE, [0, 1.58, 0], [0.27, 0.13, 0.27]));
    if (l.band) trunk.push(ring(l.band, [0, 1.34, -0.01], [0.225, 0.215, 0.5], LIE));
    if (l.glasses) trunk.push([-1, 1].map(s => ring(INK, [s * 0.085, 1.268, 0.21], [0.066, 0.06, 0.2])));
    if (l.tie) trunk.push(cube(l.tie, [0, 0.8, 0.185], [0.07, 0.3, 0.03]));
    if (l.apron) trunk.push(cube(l.apron, [0, 0.66, 0.2], [0.36, 0.4, 0.05]));
    if (l.stripe) trunk.push(cube(l.stripe, [0, 0.77, 0], [0.48 * w, 0.06, 0.352 * w]));
    if (l.whistle) trunk.push(ball(STEEL, [0, 0.83, 0.17], [0.045]));
    if (l.scarf) trunk.push(hoop(l.scarf, [0, 1.01, 0], [0.13, 0.13, 0.2], LIE), cube(l.scarf, [0.1, 0.82, 0.17], [0.09, 0.32, 0.04]));
    if (l.phones) trunk.push([-1, 1].map(s => ball(BLUE, [s * 0.25, 1.25, 0], [0.06, 0.09, 0.09])), part(new THREE.TorusGeometry(1, 0.1, 5, 12, Math.PI), BLUE, [0, 1.3, 0], [0.26, 0.34, 0.26]));
    if (l.bag) trunk.push(cube(l.bag, [0.26, 0.55, 0.05], [0.12, 0.22, 0.24]), rod(l.bag, [0.02, 0.78, 0.13], [0.02, 0.62, 0.02], [0, 0, 0.85]));
    if (bag) trunk.push(cube(bag, [0, 0.76, -0.24], [0.34, 0.4, 0.2]), cube(0xffffff, [0, 0.68, -0.345], [0.2, 0.05, 0.02]));
    const arm = [rod(l.shirt, [0, -0.08, 0], [0.065, 0.2, 0.065]), rod(l.skin, [0, -0.24, 0], [0.05, 0.18, 0.05]), ball(l.skin, [0, -0.35, 0], [0.068])];
    const leg = [rod(l.legs, [0, -0.17, 0], [0.08, 0.36, 0.08]), ball(l.robot ? 0x3a4750 : 0x2a2426, [0, -0.38, 0.05], [0.085, 0.07, 0.15])];
    return { trunk: merge(trunk), arm: merge(arm), leg: merge(leg), wide: w };
  }
  class Person {
    constructor(look, material, bag) {
      const p = personParts(look, bag), mesh = (g, x, y) => { const m = new THREE.Mesh(g, material); m.position.set(x, y, 0); m.castShadow = true; return m; };
      this.group = new THREE.Group();
      this.body = new THREE.Group();
      this.trunk = mesh(p.trunk, 0, 0);
      this.arms = [-1, 1].map(s => mesh(p.arm, s * 0.27 * p.wide, 0.9));
      this.legs = [-1, 1].map(s => mesh(p.leg, s * 0.1 * p.wide, 0.45));
      this.body.add(this.trunk, ...this.arms, ...this.legs);
      this.group.add(this.body);
    }
    walk(step, amp, time) {
      const s = Math.sin(step * 3.1) * amp;
      this.legs[0].rotation.x = s * 0.95;
      this.legs[1].rotation.x = -s * 0.95;
      this.arms[0].rotation.set(-s * 0.8 - 0.1, 0, -0.18);
      this.arms[1].rotation.set(s * 0.8 - 0.1, 0, 0.18);
      this.body.position.y = Math.abs(Math.cos(step * 3.1)) * 0.07 * amp;
      this.body.rotation.set(0.13 * amp, 0, 0);
      this.trunk.scale.y = 1 + Math.sin(time * 2.6) * 0.008;
    }
    // Sitting on the ground, a little dizzy.
    sit(time) {
      this.legs[0].rotation.x = this.legs[1].rotation.x = -1.45;
      this.arms[0].rotation.set(0.4, 0, -0.5);
      this.arms[1].rotation.set(0.4, 0, 0.5);
      this.body.position.y = -0.38;
      this.body.rotation.set(-0.1, 0, Math.sin(time * 3) * 0.12);
    }
  }
  const CHILDREN = [
    { skin: 0xf0c3a0, hair: 'tail', tint: 0xc9762b, shirt: 0xc23b4a, legs: 0x3a4258, wide: 0.95 }, { skin: 0x7a4a2e, hair: 'big', tint: 0x241816, shirt: 0xc23b4a, legs: 0x3a4258, wide: 0.95 },
    { skin: 0xc98d62, hair: 'short', tint: 0x231a18, shirt: 0xc23b4a, legs: 0x3a4258, glasses: true }, { skin: 0xf3d0b5, hair: 'short', tint: 0xe0b45a, shirt: 0xc23b4a, legs: 0x3a4258 },
    { skin: 0x9c6440, hair: 'puffs', tint: 0x1d1514, shirt: 0xc23b4a, legs: 0x3a4258, wide: 0.92 }, { skin: 0xe8b48e, hair: 'bun', tint: 0x4a2c1c, shirt: 0xc23b4a, legs: 0x3a4258, wide: 0.95 },
  ];
  const BAGS = [0x2f9ad0, 0xf0a51f, 0x7a4fc0, 0x3fa05a, 0xe06a9a, 0x30b5a5];

  // The school bus: 9.4 long, 2.9 wide, with its nose towards +x. The door is on the side of the viewer.
  const WINDOWS = [-3.75, -2.65, -1.55, -0.45, 0.65, 1.75];

  // ---- the street ----
  // What each route looks like. `fall` is what comes down from the sky.
  const PLACES = [
    { grass: '#7fae4b', dark: '#6a9a3d', light: '#96c35c', road: '#5c5f68', leaf: [0x4f8f3a, 0x63a545, 0x3f7d38], sun: 0xfff1d0, power: 3.1, sky: 0xbfdcff, ground: 0x6d8a4a, fill: 1.35, back: 0x9fd0f0 },
    { grass: '#5f8f56', dark: '#4f7f4a', light: '#6f9f62', road: '#474c57', leaf: [0x3c7440, 0x4b8748, 0x33663c], sun: 0xd4e0f0, power: 1.7, sky: 0xb4c4d8, ground: 0x55705a, fill: 1.9, back: 0x8fa3b5, fall: 'rain', wet: true },
    { grass: '#a59a4a', dark: '#90843c', light: '#bdb05e', road: '#5d5a5c', leaf: [0xd9822b, 0xc75a26, 0xe0ac38], sun: 0xffdfae, power: 2.9, sky: 0xd9d0c4, ground: 0x8a7440, fill: 1.35, back: 0xe0c79c, fall: 'leaf' },
    { grass: '#e4ecf4', dark: '#d2deeb', light: '#f6faff', road: '#7d8794', leaf: [0xdfe9f3, 0xf3f8fd, 0x5b7d6a], sun: 0xfff3e2, power: 2.3, sky: 0xcfe0f4, ground: 0xb4c4d8, fill: 1.5, back: 0xcddff0, fall: 'snow', snow: true },
    { grass: '#3f6a55', dark: '#345b4a', light: '#4d7b62', road: '#3d4256', leaf: [0x2c5a48, 0x376b52, 0x244a40], sun: 0xc3d0ff, power: 2.2, sky: 0x9fb0e0, ground: 0x4a5a6c, fill: 2.1, back: 0x1c2747, night: true },
  ];
  const GROUND = [60, 46], ROAD = 5.2;

  return { LOW, HOOP, OCT, CRUMB, cube, ball, rod, spike, hoop, ring, merge, LIE, ALONG, INK, WHITE, STEEL, GOLD, WOOD, RED,
    BLUE, GREEN, CREAM, YELLOW, PINK, LEATHER, LOOKS, Person, CHILDREN, BAGS, WINDOWS, PLACES, GROUND, ROAD };
});
