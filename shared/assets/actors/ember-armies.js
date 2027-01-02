// Actors: two armies, the March and the Cinderborn, with their horses, hounds and engines. Each is a Sprites.Mesh for a team from 0 to 3. First made for Embermarch. How to use it: ../README.md.
// Needs: sprites.js, kits/embermarch.js.
Assets.pack('actors/ember-armies', {
  'march-worker': { title: 'Worker of the March', tags: 'person army fantasy medieval peasant tool', looks: { Blue: [0], Red: [1], Purple: [2], Green: [3] } },
  'march-melee': { title: 'Footman of the March', tags: 'person army fantasy medieval knight sword shield', looks: { Blue: [0], Red: [1], Purple: [2], Green: [3] } },
  'march-ranged': { title: 'Archer of the March', tags: 'person army fantasy medieval bow', looks: { Blue: [0], Red: [1], Purple: [2], Green: [3] } },
  'march-caster': { title: 'Healer of the March', tags: 'person army fantasy medieval mage staff', looks: { Blue: [0], Red: [1], Purple: [2], Green: [3] } },
  'march-hero': { title: 'Hero of the March', tags: 'person army fantasy medieval knight sword king', looks: { Blue: [0], Red: [1], Purple: [2], Green: [3] } },
  'march-cav': { title: 'Rider of the March', tags: 'person army fantasy medieval horse knight', looks: { Blue: [0], Red: [1], Purple: [2], Green: [3] } },
  'march-siege': { title: 'Trebuchet of the March', tags: 'person army fantasy medieval siege machine vehicle', looks: { Blue: [0], Red: [1], Purple: [2], Green: [3] } },
  'march-marshal': { title: 'Marshal of the March', tags: 'person army fantasy medieval knight hero', looks: { Blue: [0], Red: [1], Purple: [2], Green: [3] } },
  'cinder-worker': { title: 'Worker of the Cinderborn', tags: 'person army fantasy medieval ash tool', looks: { Blue: [0], Red: [1], Purple: [2], Green: [3] } },
  'cinder-melee': { title: 'Axe fighter of the Cinderborn', tags: 'person army fantasy medieval axe', looks: { Blue: [0], Red: [1], Purple: [2], Green: [3] } },
  'cinder-ranged': { title: 'Thrower of the Cinderborn', tags: 'person army fantasy medieval ember', looks: { Blue: [0], Red: [1], Purple: [2], Green: [3] } },
  'cinder-caster': { title: 'Hexer of the Cinderborn', tags: 'person army fantasy medieval mage staff', looks: { Blue: [0], Red: [1], Purple: [2], Green: [3] } },
  'cinder-hero': { title: 'Hero of the Cinderborn', tags: 'person army fantasy medieval axe king', looks: { Blue: [0], Red: [1], Purple: [2], Green: [3] } },
  'cinder-cav': { title: 'Hound of the Cinderborn', tags: 'person army fantasy medieval dog animal wolf', looks: { Blue: [0], Red: [1], Purple: [2], Green: [3] } },
  'cinder-siege': { title: 'Hurler of the Cinderborn', tags: 'person army fantasy medieval siege machine vehicle', looks: { Blue: [0], Red: [1], Purple: [2], Green: [3] } },
  'cinder-vessa': { title: 'Vessa of the Cinderborn', tags: 'person army fantasy medieval hero', looks: { Blue: [0], Red: [1], Purple: [2], Green: [3] } },
  'cinder-cart': { title: 'Cart with the ember', tags: 'person army fantasy medieval vehicle wagon', looks: { Blue: [0], Red: [1], Purple: [2], Green: [3] } },
}, () => {
  const { PI, c, SKIN, CHAR, STEEL, DARK, IRON, WOOD, WOODL, LEATHER, BOOT, CLOTH, GOLD, BONE, GLOW, HOT, STONED,
    HIDE, WHITE, SHAFT, team, wheels, axe } = Assets.kit('embermarch');

  const lerp = (a, b, t) => a + (b - a) * t,
    ease = t => t * t * (3 - 2 * t);

  // Arm and weapon angles through a swing. Contact is at t = .6.
  function swing(t) {
    const I = [-0.9, 1.25],
      R = [1.5, 2.5],
      H = [-0.2, -0.12];
    if (t == null) return I;
    const m = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];
    return t < 0.4
      ? m(I, R, ease(t / 0.4))
      : t < 0.6
        ? m(R, H, (t - 0.4) / 0.2)
        : m(H, I, ease((t - 0.6) / 0.4));
  }
  function person(m, o, p) {
    const w = p.walk == null ? 0 : Math.sin(p.walk),
      sw = w * 0.19,
      bob = p.walk == null ? 0 : Math.abs(Math.cos(p.walk)) * 0.03,
      t = p.atk,
      bulk = o.bulk || 1,
      skin = o.skin || SKIN;
    m.push(0, 0, bob, 0, o.lean || 0);
    if (!o.rider)
      for (const s of [-1, 1]) {
        const f = sw * s;
        m.limb([0, 0.085 * s * bulk, 0.4], [f * 0.6, 0.09 * s * bulk, 0.2], 0.085 * bulk, 0.07, o.legs);
        m.limb(
          [f * 0.6, 0.09 * s * bulk, 0.2],
          [f - 0.02, 0.09 * s * bulk, 0.05 + Math.max(0, f) * 0.2],
          0.065,
          0.055,
          o.boots || BOOT,
        );
        m.ball(
          f + 0.035,
          0.09 * s * bulk,
          0.045 + Math.max(0, f) * 0.2,
          0.085,
          0.055,
          0.045,
          o.boots || BOOT,
          7,
        );
      }
    else for (const s of [-1, 1]) m.limb([0.02, 0.1 * s, 0.4], [0.1, 0.2 * s, 0.18], 0.08, 0.06, o.legs);
    if (o.robe) m.cyl(sw * 0.15, 0, 0.05, 0.2 * bulk, 0.13 * bulk, 0.4, o.robe, 10);
    else m.cyl(0, 0, 0.3, 0.17 * bulk, 0.14 * bulk, 0.12, o.skirt || o.body, 10);
    m.push(
      0,
      0,
      0,
      w * 0.12 + (t == null ? 0 : t < 0.4 ? (-0.35 * t) / 0.4 : lerp(-0.35, 0.4, Math.min(1, (t - 0.4) / 0.2))),
    );
    m.cyl(0, 0, 0.4, 0.14 * bulk, 0.185 * bulk, 0.27, o.body, 10);
    m.ball(0, 0, 0.67, 0.185 * bulk, 0.185 * bulk, 0.06, o.body, 10, 0);
    m.cyl(0, 0, 0.4, 0.15 * bulk, 0.152 * bulk, 0.05, o.belt || LEATHER, 10);
    if (o.tabard) m.box(0.13 * bulk, 0, 0.28, 0.07, 0.17, 0.38, o.tabard);
    for (const s of [-1, 1])
      m.ball(0, 0.2 * s * bulk, 0.64, 0.09 * bulk, 0.085 * bulk, 0.085, o.pads || o.body, 8);
    // Head
    m.ball(0.01, 0, 0.84, 0.115, 0.108, 0.125, skin, 10);
    if (o.eyes) for (const s of [-1, 1]) m.ball(0.105, 0.045 * s, 0.86, 0.026, 0.024, 0.02, o.eyes, 5);
    if (o.hair) m.ball(-0.025, 0, 0.87, 0.118, 0.118, 0.12, o.hair, 9);
    if (o.beard) m.ball(0.075, 0, 0.775, 0.06, 0.08, 0.07, o.beard, 7);
    if (o.helm) {
      m.ball(0, 0, 0.86, 0.135, 0.13, 0.135, o.helm, 10, 0);
      m.cyl(0, 0, 0.82, 0.137, 0.137, 0.05, o.helm, 10);
      m.box(0.125, 0, 0.75, 0.03, 0.03, 0.13, o.helm);
      if (o.crest) m.box(-0.02, 0, 0.97, 0.2, 0.035, 0.1, o.crest, 0.7, 1);
    }
    if (o.horns)
      for (const s of [-1, 1]) {
        m.limb([0, 0.1 * s, 0.92], [0.02, 0.2 * s, 0.98], 0.035, 0.028, BONE, 6);
        m.limb([0.02, 0.2 * s, 0.98], [0.05, 0.22 * s, 1.1], 0.028, 0.004, BONE, 6);
      }
    if (o.hood) {
      m.ball(-0.02, 0, 0.85, 0.14, 0.135, 0.15, o.hood, 9);
      m.ball(0.055, 0, 0.84, 0.09, 0.09, 0.1, skin, 8);
      if (o.eyes) for (const s of [-1, 1]) m.ball(0.14, 0.04 * s, 0.855, 0.02, 0.02, 0.016, o.eyes, 5);
      m.ball(-0.04, 0, 0.98, 0.06, 0.05, 0.07, o.hood, 6);
    }
    if (o.hat) {
      m.cyl(0, 0, 0.91, 0.2, 0.19, 0.02, o.hat, 11);
      m.ball(0, 0, 0.92, 0.11, 0.11, 0.08, o.hat, 9, 0);
    }
    if (o.cape)
      m.quad(
        [-0.15, 0.16, 0.68],
        [-0.15, -0.16, 0.68],
        [-0.26 - Math.abs(w) * 0.06, -0.2, 0.14],
        [-0.26 - Math.abs(w) * 0.06, 0.2, 0.14],
        o.cape,
      ).quad(
        [-0.16, -0.16, 0.68],
        [-0.16, 0.16, 0.68],
        [-0.27 - Math.abs(w) * 0.06, 0.2, 0.14],
        [-0.27 - Math.abs(w) * 0.06, -0.2, 0.14],
        o.cape,
      );
    // Arms: weapon on the right (-y), shield/bow on the left (+y)
    const Y = 0.215 * bulk,
      arm = o.arms || o.body,
      reach = 0.27;
    if (o.bow || o.throw) {
      const d = t == null ? 0 : t < 0.4 ? ease(t / 0.4) : t < 0.6 ? 1 - (t - 0.4) / 0.2 : 0,
        up = t == null ? 0.35 : 1;
      if (o.bow) {
        const hx = lerp(0.17, 0.3, up),
          hz = lerp(0.46, 0.64, up);
        m.limb([0, Y, 0.63], [hx, 0.1, hz], 0.05, 0.04, arm);
        m.limb([0, -Y, 0.63], [lerp(0.14, -0.04, d), -0.06, lerp(0.45, 0.65, up)], 0.05, 0.04, arm);
        m.limb([hx + 0.02, 0.1, hz], [hx - 0.02, 0.1, hz + 0.2], 0.022, 0.018, WOODL, 5);
        m.limb([hx - 0.02, 0.1, hz + 0.2], [hx - 0.11, 0.1, hz + 0.33], 0.018, 0.008, WOODL, 5);
        m.limb([hx + 0.02, 0.1, hz], [hx - 0.02, 0.1, hz - 0.2], 0.022, 0.018, WOODL, 5);
        m.limb([hx - 0.02, 0.1, hz - 0.2], [hx - 0.11, 0.1, hz - 0.33], 0.018, 0.008, WOODL, 5);
        if (d > 0.1) m.limb([-0.04, 0.08, hz], [hx + 0.16, 0.1, hz], 0.01, 0.01, WHITE, 4);
        m.cyl(-0.17, -0.07, 0.42, 0.05, 0.055, 0.3, LEATHER, 7);
      } else {
        const a =
            t == null
              ? -0.7
              : t < 0.4
                ? lerp(-0.7, 2.3, ease(t / 0.4))
                : t < 0.6
                  ? lerp(2.3, 0.1, (t - 0.4) / 0.2)
                  : -0.4,
          h = [Math.cos(a) * reach, -Y - 0.02, 0.63 + Math.sin(a) * reach];
        m.limb([0, -Y, 0.63], h, 0.055, 0.045, arm);
        if (t == null || t < 0.55) m.ball(h[0], h[1], h[2] + 0.05, 0.075, 0.075, 0.075, GLOW, 7);
        m.limb([0, Y, 0.63], [0.13, Y, 0.42], 0.055, 0.045, arm);
        m.ball(0.15, Y, 0.4, 0.08, 0.07, 0.09, DARK, 7);
      }
    } else {
      const [A, B] = swing(t),
        hx = Math.cos(A) * reach,
        hz = 0.63 + Math.sin(A) * reach,
        dir = [Math.cos(B), Math.sin(B)],
        pt = k => [hx + dir[0] * k, -Y - 0.02, hz + dir[1] * k];
      m.limb([0, -Y, 0.63], [hx, -Y - 0.02, hz], 0.055, 0.045, arm);
      m.ball(hx, -Y - 0.02, hz, 0.048, 0.048, 0.048, o.gloves || skin, 6);
      if (o.weapon) o.weapon(m, pt, dir, -Y - 0.02);
      const ly = Y + 0.02;
      if (o.shield) {
        m.limb([0, Y, 0.63], [0.15, ly, 0.48], 0.055, 0.045, arm);
        m.at(0.2, ly + 0.02, 0.48, 0.5, o.shield);
      } else if (p.carry) m.limb([0, Y, 0.63], [0.05, 0.16, 0.8], 0.055, 0.045, arm);
      else m.limb([0, Y, 0.63], [0.1 - sw * 0.5, ly, 0.4], 0.055, 0.045, arm);
    }
    if (p.carry === 1) {
      m.ball(-0.14, 0.1, 0.78, 0.13, 0.13, 0.12, c(0xb08a50), 8);
      m.ball(-0.14, 0.1, 0.87, 0.07, 0.07, 0.05, GOLD, 7);
    }
    if (p.carry === 2)
      for (const [dy, dz] of [
        [0, 0],
        [0.1, 0.01],
        [0.05, 0.08],
      ])
        m.limb([-0.28, 0.1 + dy, 0.74 + dz], [0.26, 0.1 + dy, 0.74 + dz], 0.05, 0.05, WOODL, 7);
    m.pop().pop();
  }
  // Weapons receive pt(k): the point k along the grip axis.
  const sword =
    (L = 0.48, w = 0.035, mat = STEEL) =>
    (m, pt, d, y) => {
      m.limb(pt(-0.07), pt(0.07), 0.022, 0.022, LEATHER, 5);
      const a = pt(0.07);
      m.box(a[0], y, a[2] - 0.02, 0.04, 0.17, 0.04, GOLD);
      m.limb(pt(0.08), pt(L * 0.85), w, w * 0.8, mat, 4);
      m.limb(pt(L * 0.85), pt(L), w * 0.8, 0.002, mat, 4);
    };
  const pick = (m, pt) => {
    m.limb(pt(-0.1), pt(0.36), 0.02, 0.02, SHAFT, 5);
    const a = pt(0.36),
      b = pt(0.3);
    m.limb(
      [a[0] - 0.02, a[1], a[2]],
      [a[0] + (a[2] - b[2]) * 2.6, a[1], a[2] - (a[0] - b[0]) * 2.6],
      0.035,
      0.008,
      IRON,
      5,
    );
    m.limb(
      [a[0] + 0.02, a[1], a[2]],
      [a[0] - (a[2] - b[2]) * 2.2, a[1], a[2] + (a[0] - b[0]) * 2.2],
      0.035,
      0.008,
      IRON,
      5,
    );
  };
  const staff =
    (tip, L = 0.55) =>
    (m, pt) => {
      m.limb(pt(-0.4), pt(L - 0.1), 0.02, 0.024, SHAFT, 5);
      const a = pt(L);
      m.ball(...a, 0.07, 0.07, 0.08, tip, 8);
    };
  const heater = t => q => {
    q.box(0, 0, -0.2, 0.05, 0.29, 0.36, t, 1, 1.1);
    q.box(0.02, 0, -0.14, 0.03, 0.06, 0.28, WHITE);
    q.box(0.02, 0, -0.02, 0.03, 0.2, 0.06, WHITE);
  };
  const roundShield = t => q => {
    q.push(0, 0, 0, 0, PI / 2);
    q.cyl(0, 0, -0.02, 0.19, 0.19, 0.05, WOOD, 11);
    q.cyl(0, 0, -0.03, 0.1, 0.06, 0.1, t, 9);
    q.pop();
  };

  function horse(m, p, coat, cloth) {
    const g = p.walk ?? 0,
      on = p.walk != null;
    for (const [x, y, k] of [
      [0.3, 0.12, 0],
      [0.3, -0.12, PI],
      [-0.3, 0.12, PI * 0.8],
      [-0.3, -0.12, -0.2],
    ]) {
      const s = on ? Math.sin(g + k) * 0.2 : 0,
        l = on ? Math.max(0, Math.cos(g + k)) * 0.1 : 0;
      m.limb([x, y, 0.5], [x + s * 0.5, y, 0.27], 0.085, 0.055, coat);
      m.limb([x + s * 0.5, y, 0.27], [x + s, y, 0.05 + l], 0.05, 0.04, coat);
      m.ball(x + s, y, 0.04 + l, 0.06, 0.05, 0.045, BOOT, 6);
    }
    const b = on ? Math.abs(Math.sin(g)) * 0.04 : 0;
    m.push(0, 0, b);
    m.ball(0, 0, 0.58, 0.42, 0.19, 0.2, coat, 12);
    if (cloth) {
      m.ball(-0.02, 0, 0.585, 0.3, 0.205, 0.208, cloth, 12);
      m.box(-0.02, 0, 0.4, 0.4, 0.4, 0.15, cloth, 0.95);
    }
    m.limb([0.3, 0, 0.65], [0.5, 0, 0.93], 0.14, 0.09, coat);
    m.limb([0.48, 0, 0.95], [0.72, 0, 0.84], 0.095, 0.055, coat);
    for (const s of [-1, 1]) m.limb([0.49, 0.05 * s, 1], [0.48, 0.06 * s, 1.1], 0.03, 0.005, coat, 5);
    m.limb([0.28, 0, 0.8], [0.44, 0, 1.06], 0.05, 0.05, DARK, 5);
    m.limb([-0.38, 0, 0.64], [-0.55, 0, 0.35], 0.06, 0.025, DARK, 6);
    m.pop();
  }
  function hound(m, p) {
    const g = p.walk ?? 0,
      on = p.walk != null,
      t = p.atk,
      lunge =
        t == null
          ? 0
          : t < 0.4
            ? (-0.1 * t) / 0.4
            : t < 0.6
              ? lerp(-0.1, 0.2, (t - 0.4) / 0.2)
              : lerp(0.2, 0, (t - 0.6) / 0.4),
      F = c(0x43353a, 'fur');
    m.push(lunge, 0, 0, 0, t != null && t > 0.3 && t < 0.7 ? 0.12 : 0);
    for (const [x, y, k] of [
      [0.28, 0.14, 0],
      [0.28, -0.14, 0.6],
      [-0.3, 0.13, PI],
      [-0.3, -0.13, PI + 0.6],
    ]) {
      const s = on ? Math.sin(g + k) * 0.24 : 0,
        l = on ? Math.max(0, Math.cos(g + k)) * 0.1 : 0;
      m.limb([x, y, 0.42], [x + s * 0.4 - 0.03, y, 0.22], 0.1, 0.06, F);
      m.limb([x + s * 0.4 - 0.03, y, 0.22], [x + s, y, 0.05 + l], 0.055, 0.045, F);
      m.ball(x + s + 0.03, y, 0.045 + l, 0.07, 0.055, 0.045, DARK, 6);
    }
    m.ball(0.17, 0, 0.5, 0.28, 0.21, 0.22, F, 11);
    m.ball(-0.2, 0, 0.47, 0.27, 0.17, 0.18, F, 11);
    for (let i = 0; i < 6; i++)
      m.limb(
        [0.3 - i * 0.13, 0, 0.64 - i * 0.015],
        [0.2 - i * 0.13, 0, 0.82 - Math.abs(i - 1.5) * 0.035],
        0.055,
        0.004,
        GLOW,
        5,
      );
    for (const s of [-1, 1])
      for (let i = 0; i < 3; i++)
        m.limb([0.12 - i * 0.13, 0.19 * s, 0.56], [0.08 - i * 0.13, 0.195 * s, 0.42], 0.016, 0.01, GLOW, 4);
    m.limb([0.35, 0, 0.56], [0.5, 0, 0.66], 0.14, 0.12, F);
    m.ball(0.55, 0, 0.68, 0.15, 0.12, 0.12, F, 9);
    m.limb([0.6, 0, 0.68], [0.8, 0, 0.64], 0.09, 0.06, F);
    m.limb([0.6, 0, 0.6], [0.76, 0, 0.54 - (t ? 0.04 : 0)], 0.05, 0.035, HOT, 5);
    for (const s of [-1, 1]) {
      m.ball(0.67, 0.065 * s, 0.73, 0.028, 0.022, 0.022, HOT, 5);
      m.limb([0.5, 0.08 * s, 0.76], [0.42, 0.12 * s, 0.9], 0.045, 0.005, F, 5);
    }
    m.limb([-0.42, 0, 0.52], [-0.68, 0, 0.66], 0.045, 0.015, F, 6);
    m.ball(-0.69, 0, 0.67, 0.05, 0.04, 0.05, GLOW, 6);
    m.pop();
  }
  function treb(m, p, t) {
    const a = p.atk,
      roll = (p.walk || 0) * 0.8;
    wheels(m, 0.17, [-0.38, 0.38], 0.32, roll);
    for (const s of [-1, 1]) {
      m.box(0, 0.24 * s, 0.2, 1.1, 0.08, 0.1, WOOD);
      m.limb([-0.28, 0.24 * s, 0.28], [0, 0.2 * s, 0.95], 0.045, 0.04, WOODL, 6);
      m.limb([0.28, 0.24 * s, 0.28], [0, 0.2 * s, 0.95], 0.045, 0.04, WOODL, 6);
    }
    m.box(-0.35, 0, 0.22, 0.08, 0.5, 0.07, WOOD).box(0.35, 0, 0.22, 0.08, 0.5, 0.07, WOOD);
    m.limb([0, -0.25, 0.95], [0, 0.25, 0.95], 0.04, 0.04, IRON, 7);
    const ang =
      a == null
        ? -0.65
        : a < 0.35
          ? -0.65
          : a < 0.6
            ? lerp(-0.65, 1.9, ease((a - 0.35) / 0.25))
            : lerp(1.9, -0.65, ease((a - 0.6) / 0.4));
    const L = 0.95,
      C = Math.cos(ang),
      S = Math.sin(ang);
    m.limb([C * 0.32, 0, 0.95 - S * 0.32], [-C * L, 0, 0.95 + S * L], 0.055, 0.03, WOODL, 6);
    m.box(C * 0.36, 0, 0.72 - S * 0.32, 0.26, 0.26, 0.24, STONED);
    if (a == null || a < 0.55) m.ball(-C * L, 0, 0.97 + S * L, 0.1, 0.1, 0.1, STONED, 7);
    m.box(0.52, 0, 0.28, 0.03, 0.3, 0.22, t);
    m.limb([-0.45, 0.24, 0.3], [-0.45, 0.24, 0.95], 0.018, 0.015, SHAFT, 5);
    m.quad([-0.45, 0.24, 0.95], [-0.45, 0.24, 0.72], [-0.7, 0.24, 0.76], [-0.7, 0.24, 0.9], t).quad(
      [-0.45, 0.235, 0.72],
      [-0.45, 0.235, 0.95],
      [-0.7, 0.235, 0.9],
      [-0.7, 0.235, 0.76],
      t,
    );
  }
  function hurler(m, p, t) {
    const a = p.atk;
    wheels(m, 0.19, [-0.33, 0.33], 0.34, (p.walk || 0) * 0.8, DARK);
    m.box(0, 0, 0.22, 1, 0.52, 0.12, c(0x5a4038, 'wood'));
    m.box(0, 0, 0.34, 0.7, 0.46, 0.14, IRON, 0.8);
    m.cyl(0.18, 0, 0.4, 0.17, 0.23, 0.22, DARK, 11);
    m.cyl(0.18, 0, 0.6, 0.2, 0.2, 0.02, HOT, 11);
    const ang =
        a == null
          ? -0.35
          : a < 0.35
            ? -0.35
            : a < 0.6
              ? lerp(-0.35, 1.7, ease((a - 0.35) / 0.25))
              : lerp(1.7, -0.35, ease((a - 0.6) / 0.4)),
      L = 0.72,
      C = Math.cos(ang),
      S = Math.sin(ang);
    m.limb([-0.05, 0, 0.45], [-0.05 - C * L, 0, 0.45 + S * L], 0.05, 0.035, SHAFT, 6);
    m.ball(-0.05 - C * L, 0, 0.47 + S * L, 0.13, 0.13, 0.09, IRON, 8);
    if (a == null || a < 0.55) m.ball(-0.05 - C * L, 0, 0.54 + S * L, 0.1, 0.1, 0.1, GLOW, 7);
    for (const s of [-1, 1]) {
      m.limb([0.45, 0.22 * s, 0.3], [0.75, 0.28 * s, 0.42], 0.04, 0.004, BONE, 6);
      m.limb([-0.45, 0.22 * s, 0.3], [-0.52, 0.26 * s, 0.75], 0.035, 0.004, BONE, 6);
    }
    m.box(0, 0.27, 0.24, 0.5, 0.03, 0.2, t);
    m.box(0, -0.27, 0.24, 0.5, 0.03, 0.2, t);
  }
  const UM = {
    m_worker: (m, p, t) =>
      person(
        m,
        {
          legs: c(0x6b573f),
          body: CLOTH,
          skirt: team(t),
          hat: c(0xd9b45c, 'thatch'),
          weapon: p.tool === 2 ? axe(0.85) : pick,
          arms: CLOTH,
          belt: team(t),
        },
        p,
      ),
    m_melee: (m, p, t) =>
      person(
        m,
        {
          legs: IRON,
          body: STEEL,
          skirt: team(t),
          tabard: team(t),
          pads: STEEL,
          helm: STEEL,
          crest: team(t),
          shield: heater(team(t)),
          weapon: sword(),
          gloves: IRON,
          boots: IRON,
          bulk: 1.08,
        },
        p,
      ),
    m_ranged: (m, p, t) =>
      person(
        m,
        {
          legs: c(0x5d4a35),
          body: c(0x7a5a38),
          skirt: team(t),
          hood: team(t),
          bow: 1,
          arms: CLOTH,
          tabard: LEATHER,
        },
        p,
      ),
    m_caster: (m, p, t) =>
      person(
        m,
        {
          legs: WHITE,
          robe: WHITE,
          body: WHITE,
          tabard: team(t),
          hair: c(0x8a5a2c),
          weapon: staff(c(0xfff0a8, 0, 1)),
          pads: GOLD,
          cape: team(t),
        },
        p,
      ),
    m_hero: (m, p, t) =>
      m.at(
        0,
        0,
        0,
        0,
        q =>
          person(
            q,
            {
              legs: STEEL,
              body: c(0xd9dfe8),
              skirt: team(t),
              tabard: team(t),
              pads: GOLD,
              hair: c(0x6a3d1e),
              beard: c(0x6a3d1e),
              cape: team(t),
              shield: heater(GOLD),
              weapon: sword(0.62, 0.045, c(0xfff3c4, 0, 0.7)),
              gloves: GOLD,
              boots: IRON,
              belt: GOLD,
              bulk: 1.12,
            },
            p,
          ),
        0,
        0,
        1.2,
      ),
    m_cav: (m, p, t) => {
      horse(m, p, c(0x8a6242, 'fur'), team(t));
      m.at(-0.03, 0, 0.5, 0, q =>
        person(
          q,
          {
            rider: 1,
            legs: STEEL,
            body: STEEL,
            tabard: team(t),
            pads: STEEL,
            helm: STEEL,
            crest: team(t),
            shield: heater(team(t)),
            weapon: (m, pt) => {
              m.limb(pt(-0.3), pt(0.75), 0.025, 0.02, WOODL, 5);
              m.limb(pt(0.75), pt(0.92), 0.04, 0.002, STEEL, 5);
            },
            gloves: IRON,
          },
          { atk: p.atk == null ? null : p.atk * 0.9 + 0.1 },
        ),
      );
    },
    m_siege: (m, p, t) => treb(m, p, team(t)),
    c_worker: (m, p, t) =>
      person(
        m,
        {
          skin: CHAR,
          eyes: HOT,
          legs: c(0x4b3a34),
          body: CHAR,
          skirt: team(t),
          arms: CHAR,
          weapon: p.tool === 2 ? axe(0.85) : pick,
          belt: team(t),
          lean: -0.12,
        },
        p,
      ),
    c_melee: (m, p, t) =>
      person(
        m,
        {
          skin: CHAR,
          eyes: HOT,
          legs: c(0x3f3236),
          body: c(0x5b4640),
          skirt: team(t),
          pads: BONE,
          helm: DARK,
          horns: 1,
          arms: CHAR,
          shield: roundShield(team(t)),
          weapon: axe(1.1),
          belt: team(t),
          bulk: 1.14,
          lean: -0.06,
        },
        p,
      ),
    c_ranged: (m, p, t) =>
      person(
        m,
        {
          skin: CHAR,
          eyes: HOT,
          legs: c(0x3f3236),
          body: HIDE,
          skirt: team(t),
          tabard: team(t),
          throw: 1,
          arms: CHAR,
          hair: GLOW,
          lean: -0.06,
        },
        p,
      ),
    c_caster: (m, p, t) =>
      person(
        m,
        {
          skin: DARK,
          eyes: c(0xb6ff5a, 0, 1),
          legs: DARK,
          robe: c(0x4a2c50),
          body: c(0x4a2c50),
          hood: team(t),
          pads: BONE,
          weapon: staff(c(0xa8ff4a, 0, 1)),
          arms: c(0x4a2c50),
          tabard: team(t),
        },
        p,
      ),
    c_hero: (m, p, t) =>
      m.at(
        0,
        0,
        0,
        0,
        q =>
          person(
            q,
            {
              skin: CHAR,
              eyes: HOT,
              legs: DARK,
              body: DARK,
              skirt: team(t),
              tabard: GLOW,
              pads: GLOW,
              helm: DARK,
              horns: 1,
              arms: CHAR,
              cape: team(t),
              weapon: axe(1.5),
              gloves: DARK,
              bulk: 1.3,
            },
            p,
          ),
        0,
        0,
        1.28,
      ),
    c_cav: (m, p, t) => {
      hound(m, p);
      m.limb([0.3, 0, 0.62], [0.42, 0, 0.48], 0.17, 0.165, team(t), 10);
    },
    c_siege: (m, p, t) => hurler(m, p, team(t)),
    c_vessa: (m, p, t) =>
      m.at(
        0,
        0,
        0,
        0,
        q =>
          person(
            q,
            {
              skin: CHAR,
              eyes: HOT,
              legs: DARK,
              robe: c(0x3a2a30),
              body: c(0x3a2a30),
              tabard: GLOW,
              hood: team(t),
              pads: BONE,
              cape: team(t),
              belt: GOLD,
              weapon: staff(HOT, 0.62),
              arms: c(0x3a2a30),
            },
            p,
          ),
        0,
        0,
        1.18,
      ),
    m_marshal: (m, p, t) =>
      m.at(
        0,
        0,
        0,
        0,
        q =>
          person(
            q,
            {
              legs: GOLD,
              body: GOLD,
              skirt: WHITE,
              tabard: WHITE,
              pads: GOLD,
              helm: GOLD,
              crest: team(t),
              cape: WHITE,
              shield: heater(team(t)),
              weapon: sword(0.66, 0.05, c(0xfff3c4, 0, 0.8)),
              gloves: GOLD,
              boots: GOLD,
              belt: team(t),
              bulk: 1.2,
            },
            p,
          ),
        0,
        0,
        1.26,
      ),
    c_cart: (m, p, t) => {
      wheels(m, 0.2, [-0.36, 0.36], 0.36, (p.walk || 0) * 0.8, DARK);
      m.box(0, 0, 0.24, 1.1, 0.56, 0.12, WOOD);
      m.box(-0.02, 0, 0.36, 0.84, 0.54, 0.22, IRON, 1.12);
      m.cyl(-0.02, 0, 0.56, 0.3, 0.27, 0.05, HOT, 11);
      m.cyl(-0.02, 0, 0.58, 0.2, 0, 0.42, GLOW, 7);
      m.cyl(0.03, 0.02, 0.6, 0.11, 0, 0.56, HOT, 6);
      for (const x of [-0.4, 0.36])
        for (const s of [-1, 1]) m.limb([x, 0.27 * s, 0.36], [x * 0.55, 0.1 * s, 1.12], 0.028, 0.022, BONE, 5);
      m.limb([-0.24, 0, 1.12], [0.22, 0, 1.12], 0.03, 0.03, BONE, 5);
      for (const s of [-1, 1]) m.limb([0.5, 0.16 * s, 0.3], [0.95, 0.1 * s, 0.36], 0.028, 0.022, WOODL, 5);
      m.quad([-0.3, 0.3, 0.56], [0.26, 0.3, 0.56], [0.26, 0.32, 0.34], [-0.3, 0.32, 0.34], team(t));
    },
  };

  // m_worker is march-worker, and c_worker cinder-worker.
  const named = table => Object.fromEntries(Object.entries(table).map(([key, draw]) => [key.replace(/^m_/, 'march-').replace(/^c_/, 'cinder-'), draw]));

  // `pose` may say { walk: an angle, atk: how far through a blow, from 0 to 1, carry: 0, 1 or 2, tool: 1 or 2 }. `m` is a mesh to add to.
  return Object.fromEntries(Object.entries(named(UM)).map(([id, draw]) => [id, (team = 0, pose = {}, m = new Sprites.Mesh()) => {
    draw(m, pose, team);
    return m;
  }]));
});
