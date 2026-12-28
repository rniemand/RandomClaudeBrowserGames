import { Mesh, bake } from './raster.js';
import { UNITS, BUILDINGS, rng } from './data.js';

export const TEAM = [0x3b74e0, 0xd8482a, 0x8a4fd0, 0x3fa86a];
export const TEAM_CSS = ['#5b93ff', '#ff6a45', '#b98aff', '#6fd79a'];
const PI = Math.PI,
  c = (h, p, e) => ({ c: h, p, e });
const SKIN = c(0xe2ad84),
  CHAR = c(0x6d5a58, 'fur'),
  STEEL = c(0xb9c4d2),
  DARK = c(0x3b3a44),
  IRON = c(0x6f7684),
  WOOD = c(0x8a5d36, 'wood'),
  WOODL = c(0xa87a48, 'wood'),
  LEATHER = c(0x74492b),
  BOOT = c(0x3c2a20),
  CLOTH = c(0xcdbb95),
  GOLD = c(0xf0bf3f),
  BONE = c(0xe0d5b8),
  GLOW = c(0xff7a22, 0, 0.9),
  HOT = c(0xffc04a, 0, 1),
  STONE = c(0xa9a79f, 'brick'),
  STONED = c(0x86858a, 'brick'),
  PLASTER = c(0xe0d2b0),
  THATCH = c(0xc79f4e, 'thatch'),
  SLAG = c(0x4b4147, 'brick'),
  HIDE = c(0x8c5f45, 'thatch'),
  OBS = c(0x3a323c, 'rock'),
  WIN = c(0xffd98a, 0, 0.85),
  DOOR = c(0x4a2f1d, 'wood'),
  WHITE = c(0xf2ead8),
  SHAFT = c(0x7a522e);
const roofM = t => c([0x3e64a8, 0xa03a28, 0x6b45a0, 0x3d8a5c][t], 'tile'),
  team = t => c(TEAM[t]);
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
const axe =
  (big = 1) =>
  (m, pt, d, y) => {
    m.limb(pt(-0.12), pt(0.42 * big), 0.022, 0.022, SHAFT, 5);
    const a = pt(0.34 * big);
    m.at(
      a[0],
      y,
      a[2],
      0,
      q => {
        q.box(0.09, 0, -0.1, 0.13, 0.035, 0.2, IRON, 1, 0.5);
        q.box(-0.06, 0, -0.03, 0.06, 0.03, 0.06, IRON);
      },
      Math.atan2(d[1], d[0]) - PI / 2,
    );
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
function wheels(m, r, xs, y, a, mat = WOOD) {
  for (const x of xs)
    for (const s of [-1, 1])
      m.at(x, y * s, r, 0, q => {
        q.push(0, 0, 0, 0, a || 0);
        q.push(0, 0, 0, 0, 0, PI / 2);
        q.cyl(0, 0, -0.04, r, r, 0.08, mat, 12);
        q.cyl(0, 0, -0.06, 0.05, 0.05, 0.12, IRON, 7);
        q.pop();
        for (let i = 0; i < 3; i++) q.box(0, 0.0, -r * 0.9, 0.05, 0.1, r * 1.8, WOODL);
        q.pop();
      });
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

// ---------------- buildings (origin at footprint centre) ----------------
const flag = (m, x, y, z, h, t) => {
  m.limb([x, y, z], [x, y, z + h], 0.03, 0.022, SHAFT, 6);
  m.quad(
    [x, y, z + h],
    [x, y, z + h * 0.5],
    [x + 0.5, y - 0.12, z + h * 0.56],
    [x + 0.5, y - 0.12, z + h * 0.92],
    t,
  ).quad(
    [x, y - 0.01, z + h * 0.5],
    [x, y - 0.01, z + h],
    [x + 0.5, y - 0.13, z + h * 0.92],
    [x + 0.5, y - 0.13, z + h * 0.56],
    t,
  );
  m.ball(x, y, z + h, 0.045, 0.045, 0.045, GOLD, 6);
};
const crenel = (m, w, d, z, mat, n = 4) => {
  for (let i = 0; i < n; i++) {
    const k = -w / 2 + (w * (i + 0.5)) / n;
    m.box(k, d / 2 - 0.06, z, (w / n) * 0.55, 0.12, 0.17, mat).box(
      k,
      -d / 2 + 0.06,
      z,
      (w / n) * 0.55,
      0.12,
      0.17,
      mat,
    );
    const q = -d / 2 + (d * (i + 0.5)) / n;
    m.box(w / 2 - 0.06, q, z, 0.12, (d / n) * 0.55, 0.17, mat).box(
      -w / 2 + 0.06,
      q,
      z,
      0.12,
      (d / n) * 0.55,
      0.17,
      mat,
    );
  }
};
const winX = (m, x, y, z, w = 0.16, h = 0.24, g = WIN) => {
    m.box(x, y, z - 0.03, 0.05, w + 0.08, h + 0.06, WOOD);
    m.box(x + 0.02, y, z, 0.05, w, h, g);
  },
  winY = (m, x, y, z, w = 0.16, h = 0.24, g = WIN) => {
    m.box(x, y, z - 0.03, w + 0.08, 0.05, h + 0.06, WOOD);
    m.box(x, y + 0.02, z, w, 0.05, h, g);
  };
const doorY = (m, x, y, w = 0.4, h = 0.6, f = WOOD) => {
    m.box(x, y, 0, w + 0.14, 0.08, h + 0.08, f);
    m.box(x, y + 0.03, 0, w, 0.07, h, DOOR);
  },
  doorX = (m, x, y, w = 0.4, h = 0.6, f = WOOD) => {
    m.box(x, y, 0, 0.08, w + 0.14, h + 0.08, f);
    m.box(x + 0.03, y, 0, 0.07, w, h, DOOR);
  };
const turret = (m, x, y, r, h, wall, rf, cone = 0.7) => {
  m.cyl(x, y, 0, r * 1.08, r, h, wall, 14);
  m.cyl(x, y, h - 0.05, r * 1.16, r * 1.16, 0.12, wall, 14);
  m.cyl(x, y, h + 0.06, r * 1.3, 0, cone, rf, 14);
};
const barrel = (m, x, y, z = 0) => m.cyl(x, y, z, 0.11, 0.11, 0.25, WOODL, 9),
  crate = (m, x, y, s = 0.25, z = 0) => m.box(x, y, z, s, s, s, WOODL),
  logs = (m, x, y, L = 0.8, yaw = 0) =>
    m.at(x, y, 0, yaw, q => {
      for (const [a, b] of [
        [-0.13, 0.07],
        [0, 0.07],
        [0.13, 0.07],
        [-0.065, 0.18],
        [0.065, 0.18],
        [0, 0.29],
      ])
        q.limb([-L / 2, a, b], [L / 2, a, b], 0.068, 0.068, WOODL, 8);
    });
const spike = (m, x, y, z, dx, dy, h, r = 0.08, mat = BONE) => {
  const k = [x + dx * 0.5, y + dy * 0.5, z + h * 0.6];
  m.limb([x, y, z], k, r, r * 0.7, mat, 7);
  m.limb(k, [x + dx * 0.6, y + dy * 0.6, z + h], r * 0.7, 0.005, mat, 7);
};
const brazier = (m, x, y, h = 0.5) => {
  m.limb([x, y, 0], [x, y, h], 0.04, 0.05, IRON, 6);
  m.cyl(x, y, h, 0.06, 0.13, 0.1, IRON, 8);
  m.cyl(x, y, h + 0.08, 0.11, 0, 0.26, HOT, 6);
};
const tent = (m, x, y, r, h, mat, t) => {
  m.cyl(x, y, 0, r, r * 0.32, h * 0.72, mat, 9);
  m.cyl(x, y, h * 0.7, r * 0.36, 0.03, h * 0.4, t, 9);
};
const BM = {
  m_hall: (m, t) => {
    const R = roofM(t),
      W = team(t);
    m.box(0, 0, 0, 3.7, 3.7, 0.12, STONED);
    m.box(-0.1, -0.1, 0.1, 2.5, 2.5, 1.35, STONE);
    m.roof(-0.1, -0.1, 1.45, 2.8, 2.8, 1.15, R, PLASTER, true, 0.6);
    m.box(0.95, 0.5, 0.1, 1.1, 1.3, 0.95, PLASTER);
    m.roof(0.95, 0.5, 1.05, 1.35, 1.5, 0.65, R, PLASTER);
    m.box(0.95, 0.5, 0.1, 1.14, 1.34, 0.1, STONE);
    for (const [x, y, h] of [
      [-1.4, 1.35, 1.75],
      [1.35, -1.4, 1.75],
      [-1.45, -1.45, 2.1],
      [1.42, 1.42, 1.1],
    ])
      turret(m, x, y, 0.36, h, STONE, R, 0.8);
    doorY(m, -0.1, 1.17, 0.6, 0.85, STONED);
    m.box(-0.1, 1.4, 0.1, 0.9, 0.5, 0.06, STONED);
    winY(m, -0.75, 1.17, 0.75);
    winY(m, 0.55, 1.17, 1.08);
    doorX(m, 1.52, 0.5, 0.4, 0.6);
    winX(m, 1.16, -0.45, 0.65);
    winX(m, 1.16, -0.85, 0.65);
    winX(m, 1.52, 0.95, 0.5, 0.12, 0.2);
    m.quad([-0.35, 1.2, 1.36], [-0.65, 1.2, 1.36], [-0.65, 1.2, 0.98], [-0.35, 1.2, 0.9], W);
    flag(m, -1.45, -1.45, 2.9, 0.7, W);
    flag(m, 1.42, 1.42, 1.9, 0.5, W);
    barrel(m, 0.5, 1.6, 0.1);
    crate(m, 0.8, 1.6, 0.24, 0.1);
  },
  m_farm: (m, t) => {
    m.box(-0.25, -0.3, 0, 1.15, 1, 0.6, PLASTER);
    for (const x of [-0.8, 0.3]) m.box(x, 0.21, 0, 0.07, 0.05, 0.6, WOOD);
    m.box(-0.25, 0.21, 0.3, 1.15, 0.05, 0.06, WOOD);
    m.roof(-0.25, -0.3, 0.6, 1.4, 1.3, 0.65, THATCH, PLASTER);
    doorY(m, -0.3, 0.2, 0.24, 0.42);
    winX(m, 0.33, -0.3, 0.2, 0.18, 0.18);
    m.box(-0.55, -0.45, 0.7, 0.2, 0.2, 0.65, STONE);
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 5; j++)
        m.cyl(-0.7 + j * 0.33, 0.48 + i * 0.13, 0, 0.05, 0.02, 0.22, c(0xe3bd4a, 'thatch'), 5);
    for (let i = 0; i < 6; i++) m.box(-0.9 + i * 0.36, 0.95, 0, 0.05, 0.05, 0.24, WOODL);
    m.box(0, 0.95, 0.13, 1.85, 0.03, 0.05, WOODL);
    m.ball(0.66, -0.35, 0.16, 0.22, 0.22, 0.2, THATCH, 9);
    m.box(0.38, 0.2, 0.52, 0.08, 0.3, 0.08, team(t));
  },
  m_camp: (m, t) => {
    for (const [x, y] of [
      [-0.75, -0.75],
      [0.35, -0.75],
      [-0.75, 0.25],
      [0.35, 0.25],
    ])
      m.box(x, y, 0, 0.1, 0.1, 0.75, WOOD);
    m.box(-0.2, -0.72, 0, 1.1, 0.06, 0.7, WOODL);
    m.roof(-0.2, -0.25, 0.75, 1.35, 1.25, 0.45, roofM(t), WOODL);
    logs(m, -0.2, -0.25, 0.8);
    logs(m, 0.1, 0.7, 1.2);
    m.cyl(0.72, -0.1, 0, 0.16, 0.15, 0.22, WOODL, 9);
    m.limb([0.72, -0.1, 0.24], [0.9, 0.08, 0.5], 0.02, 0.02, SHAFT, 5);
    m.box(0.72, -0.12, 0.2, 0.05, 0.16, 0.1, STEEL);
  },
  m_barracks: (m, t) => {
    const R = roofM(t);
    m.box(-0.2, -0.45, 0, 2.3, 1.6, 0.95, STONE);
    m.roof(-0.2, -0.45, 0.95, 2.55, 1.9, 0.85, R, PLASTER);
    m.box(0.95, 0.7, 0, 0.95, 0.95, 1.35, STONE);
    crenel(m, 1, 1, 1.35, STONE, 3);
    m.push(0.95, 0.7, 0);
    crenel(m, 1, 1, 1.35, STONE, 3);
    m.pop();
    doorY(m, -0.3, 0.37, 0.5, 0.68);
    winY(m, -0.95, 0.37, 0.42);
    doorX(m, 1.44, 0.7, 0.35, 0.55);
    winX(m, 0.97, -0.45, 0.45);
    winY(m, 0.95, 1.2, 0.8, 0.12, 0.26);
    flag(m, 0.95, 0.7, 1.35, 0.85, team(t));
    for (let i = 0; i < 3; i++) {
      m.limb([-1.1 + i * 0.3, 0.95, 0], [-1.1 + i * 0.3, 0.95, 0.55], 0.025, 0.025, SHAFT, 5);
      m.ball(-1.1 + i * 0.3, 0.97, 0.42, 0.11, 0.05, 0.12, i % 2 ? team(t) : WHITE, 8);
    }
    m.box(-0.8, 0.95, 0.28, 0.9, 0.04, 0.05, SHAFT);
    barrel(m, 0.15, 1.15);
  },
  m_smithy: (m, t) => {
    m.box(-0.35, -0.35, 0, 1.8, 1.7, 0.85, STONED);
    m.roof(-0.35, -0.35, 0.85, 2.05, 1.95, 0.75, roofM(t), PLASTER, true);
    m.box(-1, -0.95, 0, 0.55, 0.55, 2.1, STONE, 0.85);
    m.cyl(-1, -0.95, 2.05, 0.15, 0.15, 0.08, GLOW, 8);
    doorY(m, -0.7, 0.51, 0.36, 0.56);
    m.box(0.1, 0.53, 0.08, 0.5, 0.08, 0.5, GLOW);
    m.box(0.1, 0.5, 0, 0.7, 0.08, 0.7, STONE);
    m.box(1.05, 0.1, 0.75, 0.1, 1.5, 0.06, WOOD);
    for (const y of [-0.6, 0.8]) m.box(1.1, y, 0, 0.08, 0.08, 0.78, WOOD);
    m.quad([0.5, 0.9, 0.95], [0.5, -0.7, 0.95], [1.2, -0.7, 0.78], [1.2, 0.9, 0.78], c(0xa87a48, 'wood'));
    m.quad([1.2, 0.9, 0.78], [1.2, -0.7, 0.78], [0.5, -0.7, 0.95], [0.5, 0.9, 0.95], WOODL);
    m.box(0.85, 0.5, 0, 0.22, 0.16, 0.28, DARK);
    m.box(0.85, 0.5, 0.26, 0.4, 0.18, 0.1, IRON);
    m.cyl(0.3, 1.1, 0, 0.17, 0.17, 0.26, WOODL, 10);
    m.box(0.85, 1.1, 0, 0.5, 0.3, 0.18, c(0x25232b, 'rock'));
    winX(m, 0.56, -0.7, 0.3, 0.2, 0.2, GLOW);
    flag(m, -0.35, -0.35, 1.6, 0.5, team(t));
  },
  m_tower: (m, t) => {
    m.box(0, 0, 0, 1.5, 1.5, 0.2, STONED, 0.92);
    m.box(0, 0, 0.2, 1.12, 1.12, 1.65, STONE, 0.86);
    m.box(0, 0, 1.8, 1.3, 1.3, 0.18, STONED);
    crenel(m, 1.3, 1.3, 1.98, STONE, 3);
    for (const [x, y] of [
      [-0.42, -0.42],
      [0.42, -0.42],
      [-0.42, 0.42],
      [0.42, 0.42],
    ])
      m.box(x, y, 1.98, 0.08, 0.08, 0.5, WOOD);
    m.box(0, 0, 2.46, 1.35, 1.35, 0.6, roofM(t), 0.04);
    doorY(m, 0, 0.57, 0.26, 0.45);
    winY(m, 0, 0.52, 1.1, 0.08, 0.3, DARK);
    winX(m, 0.52, 0, 1.1, 0.08, 0.3, DARK);
    flag(m, 0, 0, 3, 0.45, team(t));
  },
  m_sanctum: (m, t) => {
    const R = roofM(t);
    m.box(0, 0, 0, 2.7, 2.7, 0.12, WHITE);
    m.box(-0.15, -0.2, 0.12, 1.3, 2.1, 1.05, PLASTER);
    m.roof(-0.15, -0.2, 1.17, 1.55, 2.3, 0.85, R, PLASTER, true);
    m.box(-0.15, 0.95, 0.12, 0.7, 0.5, 1.6, STONE);
    m.box(-0.15, 0.95, 1.7, 0.85, 0.65, 0.8, R, 0.03);
    m.ball(-0.15, 0.95, 2.55, 0.08, 0.08, 0.12, GOLD, 8);
    doorY(m, -0.15, 1.2, 0.34, 0.58, GOLD);
    m.push(-0.15, 1.22, 1.15, 0, 0, PI / 2);
    m.cyl(0, 0, -0.03, 0.2, 0.2, 0.06, c(0x9fd8ff, 0, 0.9), 12);
    m.pop();
    for (const y of [-0.9, -0.4, 0.1]) winX(m, 0.5, y, 0.45, 0.16, 0.45, c(0x9fd8ff, 0, 0.8));
    m.cyl(1, 0.85, 0.12, 0.32, 0.36, 0.16, STONE, 12);
    m.cyl(1, 0.85, 0.24, 0.26, 0.26, 0.05, c(0x7fd0ff, 0, 0.7), 12);
    m.cyl(1, 0.85, 0.2, 0.06, 0.05, 0.4, STONE, 7);
    m.ball(1, 0.85, 0.66, 0.09, 0.09, 0.09, GOLD, 8);
    flag(m, 1.1, -1.1, 0.1, 1.3, team(t));
  },
  m_workshop: (m, t) => {
    m.box(-0.35, -0.4, 0, 1.9, 1.8, 0.95, WOODL);
    for (const x of [-1.28, 0.58]) for (const y of [-1.28, 0.48]) m.box(x, y, 0, 0.14, 0.14, 1, WOOD);
    m.roof(-0.35, -0.4, 0.95, 2.2, 2.1, 0.7, roofM(t), WOODL);
    m.box(-0.35, 0.5, 0, 1, 0.08, 0.8, WOOD);
    m.box(-0.35, 0.53, 0, 0.86, 0.06, 0.72, DARK);
    winX(m, 0.61, -0.4, 0.4);
    m.at(1.02, -0.5, 0.32, 0, q => {
      q.push(0, 0, 0, 0, 0, 0);
      wheels(q, 0.3, [0], 0.0, 0);
      q.pop();
    });
    m.limb([1.1, 0.9, 0], [1.1, 0.9, 1.6], 0.06, 0.05, WOOD, 7);
    m.limb([1.1, 0.9, 1.55], [0.35, 0.95, 1.75], 0.05, 0.035, WOODL, 6);
    m.limb([0.4, 0.95, 1.72], [0.4, 0.95, 0.9], 0.012, 0.012, DARK, 4);
    m.box(0.4, 0.95, 0.65, 0.24, 0.24, 0.24, STONED);
    logs(m, -0.6, 1.1, 0.9);
    crate(m, 1.15, 0.35);
    flag(m, -1.28, 0.48, 1, 0.7, team(t));
  },
  c_hall: (m, t) => {
    const W = team(t),
      R = c([0x35528e, 0x7c2d22, 0x553480, 0x2f6b48][t], 'thatch');
    m.cyl(0, 0, 0, 1.95, 1.8, 0.18, OBS, 16);
    m.cyl(-0.1, -0.1, 0.15, 1.4, 1.2, 1.05, SLAG, 9);
    m.cyl(-0.1, -0.1, 1.15, 1.55, 0.5, 0.95, R, 9);
    m.cyl(-0.1, -0.1, 2.05, 0.5, 0.42, 0.2, IRON, 9);
    m.cyl(-0.1, -0.1, 2.2, 0.36, 0.36, 0.06, HOT, 9);
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * 6.283 + 0.2;
      spike(
        m,
        -0.1 + Math.cos(a) * 1.35,
        -0.1 + Math.sin(a) * 1.35,
        0.9,
        Math.cos(a) * 0.75,
        Math.sin(a) * 0.75,
        1.15,
        0.11,
      );
    }
    m.box(-0.1, 1.25, 0.1, 1, 0.6, 0.95, SLAG, 0.85);
    m.box(-0.1, 1.54, 0.1, 0.55, 0.1, 0.7, GLOW);
    for (const s of [-1, 1]) {
      spike(m, -0.1 + s * 0.5, 1.6, 0.1, -s * 0.55, 0, 1.35, 0.1);
      brazier(m, -0.1 + s * 0.95, 1.6, 0.6);
    }
    m.box(1.15, -0.1, 0.5, 0.2, 0.28, 0.34, GLOW);
    m.box(1.02, 0.55, 0.5, 0.2, 0.24, 0.3, GLOW);
    flag(m, -1.4, 0.9, 0.1, 1.8, W);
    flag(m, 1.3, -1.1, 0.1, 1.8, W);
    m.quad([0.18, 1.6, 1.12], [-0.38, 1.6, 1.12], [-0.32, 1.62, 0.82], [0.12, 1.62, 0.82], W);
  },
  c_farm: (m, t) => {
    m.ball(-0.15, -0.2, 0, 0.75, 0.7, 0.8, HIDE, 10, 0);
    m.box(-0.15, 0.42, 0, 0.42, 0.3, 0.42, DARK, 0.8);
    m.box(-0.15, 0.55, 0, 0.26, 0.08, 0.3, GLOW);
    for (let i = 0; i < 4; i++) {
      const y = -0.62 + i * 0.28,
        r = Math.sqrt(1 - ((y + 0.2) / 0.78) ** 2);
      for (const s of [-1, 1]) {
        m.limb([-0.15 + s * 0.77 * r, y, 0], [-0.15 + s * 0.55 * r, y, 0.62 * r], 0.05, 0.045, BONE, 6);
        m.limb([-0.15 + s * 0.55 * r, y, 0.62 * r], [-0.15, y, 0.86 * r], 0.045, 0.04, BONE, 6);
      }
    }
    m.box(-0.15, -0.2, 0.74, 0.5, 0.1, 0.1, team(t));
    m.cyl(0.68, 0.5, 0, 0.16, 0.2, 0.22, DARK, 9);
    m.cyl(0.68, 0.5, 0.2, 0.16, 0.16, 0.03, c(0x9a4a2a), 9);
    m.ball(0.6, -0.6, 0.1, 0.14, 0.1, 0.1, BONE, 8);
  },
  c_camp: (m, t) => {
    for (const [x, y] of [
      [-0.7, -0.7],
      [0.4, -0.7],
      [-0.7, 0.3],
      [0.4, 0.3],
    ])
      spike(m, x, y, 0, 0.06, 0.06, 1.05, 0.07);
    m.quad([-0.85, 0.45, 0.62], [0.5, 0.45, 0.62], [0.5, -0.8, 0.85], [-0.85, -0.8, 0.85], HIDE);
    m.quad([-0.85, -0.8, 0.84], [0.5, -0.8, 0.84], [0.5, 0.45, 0.61], [-0.85, 0.45, 0.61], HIDE);
    logs(m, -0.15, -0.2, 0.85, 0.1);
    m.cyl(0.6, 0.65, 0, 0.3, 0.24, 0.2, OBS, 9);
    m.cyl(0.6, 0.65, 0.16, 0.2, 0, 0.4, GLOW, 7);
    logs(m, -0.4, 0.7, 0.8);
    m.box(-0.17, 0.47, 0.5, 0.5, 0.03, 0.18, team(t));
  },
  c_barracks: (m, t) => {
    m.cyl(0, 0, 0, 1.42, 1.36, 0.14, OBS, 14);
    tent(m, -0.55, -0.5, 0.85, 1.5, HIDE, team(t));
    tent(m, 0.65, -0.6, 0.55, 1.05, HIDE, team(t));
    m.box(-0.5, 0.3, 0.1, 0.36, 0.1, 0.58, DARK);
    for (let i = 0; i < 15; i++) {
      const a = -0.55 + (i / 14) * 4.3 + 1.2;
      if (i === 5 || i === 6) continue;
      spike(
        m,
        Math.cos(a) * 1.35,
        Math.sin(a) * 1.35,
        0.05,
        Math.cos(a) * 0.12,
        Math.sin(a) * 0.12,
        0.75,
        0.075,
        c(0x7b5a44),
      );
    }
    brazier(m, 0.25, 0.75, 0.35);
    m.limb([0.95, 0.55, 0.1], [0.95, 0.55, 0.75], 0.035, 0.035, SHAFT, 5);
    m.ball(0.95, 0.55, 0.8, 0.11, 0.1, 0.11, BONE, 8);
    axe(1.2)(m, k => [0.65 + k * 0.5, 0.3, 0.3 + k], [0.45, 0.9], 0.3);
    flag(m, -1.1, 0.55, 0.1, 1.5, team(t));
  },
  c_smithy: (m, t) => {
    m.box(0, 0, 0, 2.6, 2.6, 0.12, OBS, 0.95);
    m.box(-0.4, -0.4, 0.1, 1.5, 1.5, 0.85, SLAG, 0.85);
    m.cyl(-0.4, -0.4, 0.9, 0.72, 0.4, 1, OBS, 9);
    m.cyl(-0.4, -0.4, 1.88, 0.42, 0.46, 0.1, IRON, 9);
    m.cyl(-0.4, -0.4, 1.95, 0.34, 0.34, 0.05, HOT, 9);
    m.box(-0.4, 0.33, 0.1, 0.55, 0.1, 0.48, GLOW);
    m.box(0.33, -0.4, 0.15, 0.1, 0.42, 0.4, GLOW);
    m.box(-0.4, 0.85, 0.1, 0.28, 0.95, 0.05, HOT);
    m.box(0.7, 0.75, 0.1, 0.3, 0.2, 0.26, DARK);
    m.box(0.7, 0.75, 0.34, 0.5, 0.24, 0.1, IRON);
    for (const [x, y] of [
      [-1.05, -1.05],
      [0.35, -1.1],
      [-1.1, 0.35],
    ])
      spike(m, x, y, 0.1, x * 0.12, y * 0.12, 1.5, 0.1);
    m.box(1, -0.6, 0.1, 0.5, 0.7, 0.22, c(0x2a2529, 'rock'));
    flag(m, 1.05, 0.1, 0.1, 1.3, team(t));
  },
  c_tower: (m, t) => {
    m.cyl(0, 0, 0, 0.78, 0.62, 0.25, OBS, 8);
    m.cyl(0, 0, 0.2, 0.5, 0.3, 1.6, OBS, 6);
    for (let i = 0; i < 4; i++) {
      const a = (i * PI) / 2 + PI / 4;
      m.limb(
        [Math.cos(a) * 0.6, Math.sin(a) * 0.6, 0.1],
        [Math.cos(a) * 0.36, Math.sin(a) * 0.36, 1.3],
        0.09,
        0.05,
        IRON,
        6,
      );
      spike(
        m,
        Math.cos(a) * 0.28,
        Math.sin(a) * 0.28,
        1.6,
        Math.cos(a) * 0.45,
        Math.sin(a) * 0.45,
        0.85,
        0.08,
        IRON,
      );
    }
    m.cyl(0, 0, 1.75, 0.36, 0.44, 0.12, IRON, 8);
    m.ball(0, 0, 2.15, 0.27, 0.27, 0.32, HOT, 10);
    m.ball(0, 0, 2.15, 0.3, 0.3, 0.2, GLOW, 8);
    for (const z of [0.5, 0.95]) {
      m.box(0, 0.44 - z * 0.12, z, 0.06, 0.06, 0.28, GLOW);
      m.box(0.44 - z * 0.12, 0, z, 0.06, 0.06, 0.28, GLOW);
    }
    m.box(0, 0.52, 0.9, 0.3, 0.03, 0.5, team(t));
  },
  c_sanctum: (m, t) => {
    m.cyl(0, 0, 0, 1.42, 1.36, 0.14, OBS, 16);
    m.cyl(0, 0, 0.13, 0.95, 0.95, 0.03, c(0x7ed63a, 0, 0.65), 16);
    m.cyl(0, 0, 0.14, 0.8, 0.8, 0.04, OBS, 16);
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * 6.283 + 0.3,
        x = Math.cos(a) * 1.15,
        y = Math.sin(a) * 1.15;
      m.at(x, y, 0.1, a, q => {
        q.box(0, 0, 0, 0.24, 0.34, y + x > 0.9 ? 0.6 : 1.25, OBS, 0.75);
        q.box(-0.11, 0, 0.3, 0.06, 0.1, 0.25, c(0xa8ff4a, 0, 0.9));
      });
    }
    m.cyl(0, 0, 0.15, 0.4, 0.3, 0.5, SLAG, 8);
    m.cyl(0, 0, 0.6, 0.22, 0.36, 0.18, IRON, 9);
    m.cyl(0, 0, 0.74, 0.3, 0.3, 0.05, c(0xa8ff4a, 0, 1), 9);
    m.ball(0, 0, 1.25, 0.17, 0.17, 0.24, c(0xc9ff7a, 0, 1), 7);
    flag(m, -1.15, 0.9, 0.1, 1.5, team(t));
    flag(m, 0.9, -1.15, 0.1, 1.5, team(t));
  },
  c_workshop: (m, t) => {
    m.box(0, 0, 0, 2.6, 2.6, 0.12, OBS, 0.95);
    m.box(-0.5, -0.5, 0.1, 1.45, 1.45, 1.15, SLAG, 0.9);
    m.box(-0.5, -0.5, 1.25, 1.55, 1.55, 0.15, IRON);
    for (const s of [-1, 1]) spike(m, -0.5 + s * 0.7, -0.5 - s * 0.7, 1.3, s * 0.3, -s * 0.3, 0.8, 0.09);
    m.cyl(-0.5, -0.5, 1.38, 0.45, 0.5, 0.22, DARK, 11);
    m.cyl(-0.5, -0.5, 1.58, 0.42, 0.42, 0.03, HOT, 11);
    m.box(-0.5, 0.22, 0.1, 0.75, 0.1, 0.78, IRON);
    m.box(-0.5, 0.26, 0.1, 0.6, 0.08, 0.66, GLOW);
    m.cyl(0.75, 0.5, 0.1, 0.4, 0.48, 0.4, DARK, 12);
    m.cyl(0.75, 0.5, 0.48, 0.42, 0.42, 0.03, HOT, 12);
    m.limb([0.2, -0.5, 0.9], [0.75, 0.1, 0.8], 0.08, 0.08, IRON, 7);
    m.limb([0.75, 0.1, 0.8], [0.75, 0.4, 0.5], 0.08, 0.06, IRON, 7);
    m.limb([1, -0.9, 0.1], [1, -0.9, 1.7], 0.06, 0.05, IRON, 6);
    m.limb([1, -0.9, 1.65], [0.4, -0.3, 1.95], 0.05, 0.04, IRON, 6);
    m.ball(-0.3, 0.95, 0.2, 0.16, 0.16, 0.16, OBS, 7);
    m.ball(0, 1.05, 0.2, 0.15, 0.15, 0.15, OBS, 7);
    flag(m, -1.15, 0.5, 0.1, 1.6, team(t));
  },
  mine: m => {
    const R = rng(5),
      RK = c(0x8d8375, 'rock'),
      RD = c(0x6f675e, 'rock');
    m.ball(-0.35, -0.35, 0, 1.15, 1.1, 1.35, RK, 7, 0);
    m.ball(0.5, -0.6, 0, 0.8, 0.75, 0.85, RD, 6, 0);
    m.ball(-0.8, 0.45, 0, 0.62, 0.6, 0.75, RD, 6, 0);
    m.ball(0.75, 0.35, 0, 0.5, 0.5, 0.45, RK, 6, 0);
    m.box(0.05, 0.72, 0, 0.8, 0.35, 0.78, WOOD);
    m.box(0.05, 0.8, 0, 0.56, 0.28, 0.62, c(0x120d0a));
    m.box(0.05, 0.86, 0.74, 0.95, 0.2, 0.12, WOODL);
    for (const s of [-1, 1]) m.box(0.05 + s * 0.38, 0.92, 0, 0.12, 0.12, 0.76, WOODL);
    for (let i = 0; i < 16; i++) {
      const a = R() * 6.28,
        d = 0.55 + R() * 0.65,
        x = Math.cos(a) * d - 0.1,
        y = Math.sin(a) * d - 0.1,
        z = Math.max(0, 1.1 - d * 0.85) * (0.7 + R() * 0.4);
      m.at(x, y, z, a, q => q.box(0, 0, 0, 0.15, 0.13, 0.15, c(0xffcf45, 0, 0.35), 0.5));
    }
    for (const [x, y] of [
      [-0.5, 1.2],
      [0.7, 1.1],
      [0.95, 0.95],
    ])
      m.ball(x, y, 0.06, 0.13, 0.12, 0.1, c(0xffcf45, 0, 0.3), 6);
    m.box(0.05, 1.25, 0, 0.4, 0.3, 0.2, IRON, 1.2);
    m.ball(0.05, 1.25, 0.22, 0.17, 0.13, 0.1, GOLD, 7);
  },
  m_spire: (m, t) => {
    const S = c(0xf6e2a0, 0, 1);
    m.cyl(0, 0, 0, 1.95, 1.85, 0.2, STONED, 16);
    m.cyl(0, 0, 0.2, 1.6, 1.5, 0.2, WHITE, 16);
    m.cyl(0, 0, 0.4, 0.95, 0.62, 1.5, WHITE, 12);
    m.cyl(0, 0, 1.88, 0.78, 0.78, 0.14, GOLD, 12);
    m.cyl(0, 0, 2, 0.56, 0.34, 1.4, WHITE, 12);
    m.cyl(0, 0, 3.38, 0.52, 0.52, 0.12, GOLD, 12);
    m.ball(0, 0, 3.85, 0.34, 0.34, 0.36, S, 12);
    for (let i = 0; i < 8; i++) {
      const a = (i * PI) / 4;
      m.limb(
        [Math.cos(a) * 0.4, Math.sin(a) * 0.4, 3.5],
        [Math.cos(a) * 0.72, Math.sin(a) * 0.72, 4.15],
        0.04,
        0.004,
        GOLD,
        5,
      );
    }
    for (let i = 0; i < 4; i++) {
      const a = (i * PI) / 2 + PI / 4,
        x = Math.cos(a) * 1.3,
        y = Math.sin(a) * 1.3;
      m.cyl(x, y, 0.35, 0.2, 0.16, 1.15, WHITE, 9);
      m.ball(x, y, 1.62, 0.13, 0.13, 0.15, S, 8);
      m.limb([x, y, 1.4], [x * 0.45, y * 0.45, 1.95], 0.05, 0.04, GOLD, 6);
    }
    doorY(m, 0, 0.88, 0.4, 0.7, GOLD);
    flag(m, 1.45, 0.2, 0.2, 1.5, team(t));
    flag(m, 0.2, 1.45, 0.2, 1.5, team(t));
  },
  c_pyre: (m, t) => {
    m.cyl(0, 0, 0, 0.95, 0.8, 0.3, OBS, 10);
    m.cyl(0, 0, 0.28, 0.6, 0.72, 0.3, SLAG, 10);
    m.cyl(0, 0, 0.55, 0.62, 0.62, 0.05, HOT, 10);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * 6.283;
      spike(m, Math.cos(a) * 0.75, Math.sin(a) * 0.75, 0.2, Math.cos(a) * 0.3, Math.sin(a) * 0.3, 1.2, 0.1);
    }
    m.cyl(0, 0, 0.55, 0.5, 0.12, 0.9, GLOW, 7);
    m.cyl(0.05, 0.05, 0.7, 0.3, 0, 1.2, HOT, 6);
  },
  c_throne: (m, t) => {
    m.cyl(0, 0, 0, 1.95, 1.7, 0.35, OBS, 12);
    m.cyl(0, 0, 0.33, 1.45, 1.35, 0.25, SLAG, 12);
    m.cyl(0, 0, 0.34, 1.62, 1.62, 0.03, GLOW, 12);
    m.box(-0.35, -0.35, 0.55, 1.3, 1.3, 0.7, OBS, 0.85);
    m.box(-0.75, -0.75, 0.55, 0.9, 0.9, 2.7, OBS, 0.55);
    for (const [x, y, h] of [
      [-1.15, 0, 2.1],
      [0, -1.15, 2.1],
      [-1.2, -1.2, 1.6],
      [-1.3, 0.7, 1.4],
      [0.7, -1.3, 1.4],
    ])
      spike(m, x, y, 0.3, x * 0.35, y * 0.35, h, 0.2, OBS);
    m.box(-0.2, -0.2, 1.22, 0.8, 0.8, 0.12, GLOW);
    for (const [x, y] of [
      [-0.55, 0.32],
      [0.32, -0.55],
    ])
      m.box(x, y, 1.2, 0.3, 0.3, 0.5, OBS);
    m.ball(-0.55, -0.55, 2.2, 0.2, 0.2, 0.28, HOT, 9);
    m.box(0.55, 0.55, 0.5, 0.75, 0.75, 0.14, SLAG);
    m.box(0.95, 0.95, 0.3, 0.7, 0.7, 0.14, SLAG);
    for (const [x, y] of [
      [1.45, 0.3],
      [0.3, 1.45],
    ])
      brazier(m, x, y, 0.9);
    m.quad([-0.36, 0.33, 1.2], [-0.75, 0.33, 1.2], [-0.72, 0.36, 0.6], [-0.4, 0.36, 0.6], team(t));
  },
};

// Winter pines: the green shapes with a white cap on each tier.
const SNOW = c(0xeef4fa, 'leaf'),
  pine = (n, r, col, cap) => m => {
    m.cyl(0, 0, 0, 0.09, 0.06, 0.5, SHAFT, 6);
    for (let i = 0; i < n; i++) {
      const z = 0.3 + i * 0.34,
        R = r - i * 0.1;
      m.cyl(0, 0, z, R, 0.04, 0.56, c(col[i], 'leaf'), 9);
      m.cyl(0, 0, z + 0.56 * (1 - cap), R * cap + 0.035, 0.03, 0.56 * cap + 0.03, SNOW, 9);
    }
  };
const TREES = {
  snow: [
    pine(4, 0.5, [0x2b5548, 0x31604f, 0x386b58, 0x407561], 0.5),
    pine(3, 0.44, [0x28504a, 0x2f5c54, 0x37685e], 0.62),
    m => {
      const B = c(0x5a4c44);
      m.limb([0, 0, 0], [0.03, 0, 0.7], 0.1, 0.06, B, 6);
      m.limb([0.03, 0, 0.7], [-0.06, 0.04, 1.3], 0.06, 0.015, B, 5);
      for (const [a, z, L] of [
        [0, 0.6, 0.4],
        [2.2, 0.75, 0.38],
        [4.1, 0.55, 0.42],
      ]) {
        const p = [Math.cos(a) * L, Math.sin(a) * L, z + 0.4];
        m.limb([0.02, 0, z], p, 0.04, 0.01, B, 5);
        m.ball(p[0] * 0.7, p[1] * 0.7, z + 0.32, 0.09, 0.09, 0.045, SNOW, 6);
      }
    },
  ],
  green: [
    m => {
      m.cyl(0, 0, 0, 0.09, 0.06, 0.5, SHAFT, 6);
      for (let i = 0; i < 4; i++)
        m.cyl(
          0,
          0,
          0.32 + i * 0.34,
          0.5 - i * 0.1,
          0.04,
          0.58,
          c([0x2f6b35, 0x387a3c, 0x438844, 0x4f964b][i], 'leaf'),
          9,
        );
    },
    m => {
      m.cyl(0, 0, 0, 0.11, 0.07, 0.7, SHAFT, 6);
      m.ball(0, 0, 1.05, 0.5, 0.5, 0.42, c(0x4c8a36, 'leaf'), 9);
      m.ball(0.2, 0.18, 0.85, 0.34, 0.34, 0.28, c(0x437c30, 'leaf'), 8);
      m.ball(-0.18, -0.05, 1.3, 0.32, 0.32, 0.27, c(0x5c9c40, 'leaf'), 8);
    },
    m => {
      m.cyl(0, 0, 0, 0.08, 0.05, 0.4, SHAFT, 6);
      for (let i = 0; i < 3; i++)
        m.cyl(
          0,
          0,
          0.25 + i * 0.32,
          0.42 - i * 0.1,
          0.03,
          0.55,
          c([0x2a6040, 0x327049, 0x3b8053][i], 'leaf'),
          8,
        );
    },
  ],
  autumn: [
    m => {
      m.cyl(0, 0, 0, 0.11, 0.07, 0.7, SHAFT, 6);
      m.ball(0, 0, 1.05, 0.5, 0.5, 0.42, c(0xc8702a, 'leaf'), 9);
      m.ball(0.2, 0.18, 0.85, 0.34, 0.34, 0.28, c(0xb05a24, 'leaf'), 8);
      m.ball(-0.18, -0.05, 1.3, 0.32, 0.32, 0.27, c(0xdc8c34, 'leaf'), 8);
    },
    m => {
      m.cyl(0, 0, 0, 0.1, 0.07, 0.6, SHAFT, 6);
      m.ball(0, 0, 0.95, 0.42, 0.42, 0.46, c(0xd6a336, 'leaf'), 9);
      m.ball(0.12, -0.16, 1.25, 0.28, 0.28, 0.28, c(0xe6b944, 'leaf'), 8);
    },
    m => {
      m.cyl(0, 0, 0, 0.09, 0.06, 0.5, SHAFT, 6);
      for (let i = 0; i < 4; i++)
        m.cyl(
          0,
          0,
          0.32 + i * 0.32,
          0.46 - i * 0.09,
          0.04,
          0.55,
          c([0x3d5c34, 0x47693a, 0x527641, 0x5f8449][i], 'leaf'),
          9,
        );
    },
  ],
  ash: [
    m => {
      const B = c(0x4a4040, 'rock');
      m.limb([0, 0, 0], [0.03, 0, 0.7], 0.12, 0.07, B, 6);
      m.limb([0.03, 0, 0.7], [-0.08, 0.05, 1.3], 0.07, 0.02, B, 5);
      for (const [a, z, L] of [
        [0, 0.6, 0.4],
        [2.2, 0.75, 0.38],
        [4.1, 0.55, 0.42],
        [5.2, 0.95, 0.28],
      ]) {
        const p = [Math.cos(a) * L * 0.6, Math.sin(a) * L * 0.6, z + 0.18];
        m.limb([0.02, 0, z], p, 0.045, 0.03, B, 5);
        m.limb(p, [Math.cos(a + 0.3) * L, Math.sin(a + 0.3) * L, z + 0.45], 0.03, 0.005, B, 5);
      }
    },
    m => {
      const B = c(0x3f3739, 'rock');
      m.limb([0, 0, 0], [0, 0, 0.6], 0.13, 0.1, B, 7);
      m.cyl(0, 0, 0.58, 0.09, 0.02, 0.16, GLOW, 5);
      m.limb([0, 0, 0.4], [0.25, 0.1, 0.75], 0.05, 0.01, B, 5);
    },
    m => {
      m.cyl(0, 0, 0, 0.09, 0.06, 0.5, c(0x443a3a), 6);
      for (let i = 0; i < 3; i++)
        m.cyl(
          0,
          0,
          0.3 + i * 0.34,
          0.42 - i * 0.1,
          0.03,
          0.5,
          c([0x57483f, 0x635145, 0x70594a][i], 'leaf'),
          8,
        );
    },
  ],
};
const ROCKS = [0, 1, 2, 3].map(k => (m, th) => {
  const R = rng(k + 3),
    col = th === 'ash' ? 0x4f464a : th === 'autumn' ? 0x857a6e : 0x8b8a84;
  for (let i = 0; i < 4; i++) {
    const h = 0.45 + R() * 0.65;
    m.at((R() - 0.5) * 0.55, (R() - 0.5) * 0.55, 0, R() * 3, q => {
      const a = 0.5 + R() * 0.4,
        b = 0.45 + R() * 0.4,
        k = 0.45 + R() * 0.25;
      q.box(0, 0, 0, a, b, h, c(col, 'rock'), k);
      if (th === 'snow') q.box(0, 0, h, a * k * 1.08, b * k * 1.08, 0.07, SNOW, 0.8);
    });
  }
});
const hearth = fire => m => {
  m.cyl(0, 0, 0, 0.8, 0.7, 0.16, OBS, 12);
  m.cyl(0, 0, 0.14, 0.46, 0.5, 0.16, SLAG, 10);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * 6.283 + 0.3;
    m.at(Math.cos(a) * 0.72, Math.sin(a) * 0.72, 0, a, q => q.box(0, 0, 0, 0.18, 0.28, 0.62, STONED, 0.7));
  }
  if (fire === 1) {
    m.cyl(0, 0, 0.28, 0.38, 0.08, 0.7, GLOW, 7);
    m.cyl(0.03, 0.03, 0.3, 0.22, 0, 1.05, HOT, 6);
  } else m.cyl(0, 0, 0.28, 0.4, 0.4, 0.03, fire ? c(0x7fd0ff, 0, 0.7) : DARK, 10);
};
const DECOR = {
  'hearth-1': hearth(0),
  hearth0: hearth(1),
  hearth1: hearth(2),
  pit: m => {
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * 6.283;
      m.ball(Math.cos(a) * 0.42, Math.sin(a) * 0.42, 0.06, 0.1, 0.1, 0.09, STONED, 6);
    }
    m.limb([-0.25, -0.1, 0.08], [0.25, 0.1, 0.12], 0.06, 0.06, WOOD, 6);
    m.limb([-0.1, 0.25, 0.08], [0.1, -0.25, 0.12], 0.06, 0.06, WOOD, 6);
    m.cyl(0, 0, 0.08, 0.26, 0.04, 0.5, GLOW, 7);
    m.cyl(0.02, 0.02, 0.1, 0.14, 0, 0.68, HOT, 6);
  },
  shrine: m => {
    m.cyl(0, 0, 0, 0.55, 0.45, 0.16, STONE, 10);
    m.box(0, 0, 0.15, 0.3, 0.3, 0.7, STONE, 0.8);
    m.ball(0, 0, 1.12, 0.15, 0.15, 0.25, c(0x9fe8ff, 0, 1), 6);
    for (let i = 0; i < 4; i++) {
      const a = (i * PI) / 2 + 0.78;
      m.ball(Math.cos(a) * 0.42, Math.sin(a) * 0.42, 0.22, 0.06, 0.06, 0.1, c(0x9fe8ff, 0, 0.8), 6);
    }
  },
};

// ---------------- caches ----------------
const cache = new Map(),
  memo = (k, f) => {
    let v = cache.get(k);
    if (!v) cache.set(k, (v = f()));
    return v;
  };
export const WALK_F = 8;
export const ATK_F = 7;
export const DIE_F = 4;
export function unitSprite(type, tm, dir, act, f, variant = 0) {
  return memo(`u${type},${tm},${dir},${act},${f},${variant}`, () => {
    const m = new Mesh(),
      p = { carry: variant % 3, tool: variant >= 3 ? 2 : 1 };
    if (act === 'w') p.walk = (f / WALK_F) * 6.283;
    if (act === 'a') p.atk = f / (ATK_F - 1);
    const fall = act === 'd' ? (f + 1) / DIE_F : 0;
    m.push(0, 0, 0, (dir * PI) / 4);
    if (fall) m.push(-fall * 0.1, 0, fall * 0.12, 0, fall * 1.45);
    UM[type](m, p, tm);
    const s = bake(m, { scale: 1.5, shadow: act !== 'd' });
    return s;
  });
}
export const STAGES = 4;
export function buildingSprite(type, tm, stage = STAGES) {
  return memo(`b${type},${tm},${stage}`, () => {
    const m = new Mesh(),
      s = BUILDINGS[type].size;
    BM[type](m, tm);
    let clip = 1e9;
    if (stage < STAGES) {
      const z = 2.4 * [0.12, 0.3, 0.52, 0.75][stage];
      clip = z;
      m.box(0, 0, 0, s * 0.92, s * 0.92, 0.05, c(0x8a6f4c, 'wood'));
      const w = s * 0.46;
      for (const [x, y] of [
        [-w, -w],
        [w, -w],
        [-w, w],
        [w, w],
        [0, w],
        [w, 0],
      ])
        m.box(x, y, 0, 0.07, 0.07, z, WOODL);
      for (let q = 0.4; q < z; q += 0.55)
        m.box(0, w, q, s * 0.95, 0.05, 0.05, WOODL).box(w, 0, q, 0.05, s * 0.95, 0.05, WOODL);
    }
    return bake(m, { scale: 1.5, selfShadow: stage === STAGES, clip });
  });
}
export const treeSprite = (theme, v, k) =>
  memo(`t${theme},${v},${k}`, () => {
    const m = new Mesh();
    m.push(0, 0, 0, k * 1.7, 0, 0, 0.92 + k * 0.13);
    TREES[theme][v](m);
    return bake(m, { scale: 1.5, selfShadow: true });
  });
export const rockSprite = (theme, v) =>
  memo(`r${theme},${v}`, () => {
    const m = new Mesh();
    ROCKS[v](m, theme);
    return bake(m, { scale: 1.5, selfShadow: true });
  });
export const decorSprite = k =>
  memo('d' + k, () => {
    const m = new Mesh();
    DECOR[k](m);
    return bake(m, { scale: 1.5 });
  });
export function icon(type, tm, size = 96) {
  return memo(`i${type},${tm},${size}`, () => {
    const m = new Mesh(),
      u = UNITS[type];
    let s;
    if (u) {
      m.push(0, 0, 0, 0.55);
      UM[type](m, {}, tm);
      s = bake(m, { scale: 2.6, shadow: false });
    } else {
      BM[type](m, tm);
      s = bake(m, { scale: 1.2, shadow: false });
    }
    const cv = document.createElement('canvas');
    cv.width = cv.height = size;
    const g = cv.getContext('2d'),
      gr = g.createRadialGradient(size / 2, size * 0.4, 4, size / 2, size / 2, size * 0.75),
      cold = type[0] !== 'c';
    gr.addColorStop(0, cold ? '#5b6f86' : '#7a4a3a');
    gr.addColorStop(1, cold ? '#1c2634' : '#2a1512');
    g.fillStyle = gr;
    g.fillRect(0, 0, size, size);
    g.imageSmoothingQuality = 'high';
    const big = u && (u.role === 'cav' || u.role === 'siege' || u.role === 'cart');
    if (u && !big) {
      const k = (size / s.w) * 1.02,
        h = s.h * k;
      g.drawImage(s.img, (size - s.w * k) / 2, h > size ? size * 0.05 : (size - h) / 2, s.w * k, h);
    } else {
      const k = Math.min(size / s.w, size / s.h) * 0.97;
      g.drawImage(s.img, (size - s.w * k) / 2, (size - s.h * k) / 2, s.w * k, s.h * k);
    }
    return cv;
  });
}
export const cacheSize = () => cache.size;
