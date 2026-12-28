// Counterpane: every thing and every dream, built from simple shapes.
// A model stands on y = 0, is a little under one patch wide and faces +x.
// Each entry returns { solid, glow }: lists of coloured parts, where glowing parts ignore the light.

const KIND_COLOR = { gloom: '#8f6fd8', chill: '#8fd6f2', din: '#ef5b8c' };
const ELEMENT_COLOR = { light: '#ffcf4d', warmth: '#ff7d45', hush: '#5fcfb4' };

function part(g, color, x = 0, y = 0, z = 0, { rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1 } = {}) {
  if (g.index) g = g.toNonIndexed();
  g.deleteAttribute('uv');
  g.scale(sx, sy, sz);
  g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)));
  g.translate(x, y, z);
  const c = new THREE.Color(color);
  const n = g.attributes.position.count;
  const colors = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) colors.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return g;
}
// Boxes and tubes are placed by the middle of their underside, balls and rings by their centre.
const slab = (w, h, d, color, x = 0, y = 0, z = 0, turn) => part(new THREE.BoxGeometry(w, h, d), color, x, y + h / 2, z, turn);
const tube = (top, bottom, h, color, x = 0, y = 0, z = 0, turn, n = 14) => part(new THREE.CylinderGeometry(top, bottom, h, n), color, x, y + h / 2, z, turn);
const ball = (r, color, x = 0, y = 0, z = 0, turn, n = 14) => part(new THREE.SphereGeometry(r, n, Math.ceil(n * 0.7)), color, x, y, z, turn);
const hoop = (r, thick, color, x = 0, y = 0, z = 0, turn) => part(new THREE.TorusGeometry(r, thick, 7, 20), color, x, y, z, turn);
const around = (n, make, from = 0) => Array.from({ length: n }, (_, i) => make((i / n) * Math.PI * 2 + from, i)).flat();
const flat = { rx: Math.PI / 2 };
const star = (r, color, x, y, z, turn = {}) =>
  around(5, a => part(new THREE.ConeGeometry(r * 0.42, r, 4).translate(0, r * 0.5, 0).scale(1, 1, 0.55).rotateZ(a), color, x, y, z, turn));
const flame = (x, y, z, k = 1) => [ball(0.045 * k, '#ffd25e', x, y, z, { sy: 1.7 }, 8), ball(0.024 * k, '#fff6d0', x, y - 0.012 * k, z, { sy: 1.6 }, 6)];
const pinAt = (a, tilt, color, reach = 0.36, y = 0.26) => {
  const [x, h, z] = [Math.cos(a) * Math.sin(tilt), Math.cos(tilt), Math.sin(a) * Math.sin(tilt)];
  const turn = { rz: -Math.cos(a) * tilt, rx: Math.sin(a) * tilt };
  return [part(new THREE.CylinderGeometry(0.009, 0.009, 0.26, 4), '#e8edf2', x * reach, y + h * reach * 0.75, z * reach, turn), ball(0.038, color, x * (reach + 0.13), y + h * (reach * 0.75 + 0.13), z * (reach + 0.13), {}, 7)];
};
const PIN_HEADS = ['#ffd25e', '#5fcfb4', '#fff4e2', '#6fa8e8'];

const cushion = (color, dark, k = 1) => [
  ball(0.33 * k, color, 0, 0.2 * k, 0, { sy: 0.68 }, 16),
  ...around(6, a => part(new THREE.TorusGeometry(0.315 * k, 0.012, 4, 14, Math.PI), dark, 0, 0.2 * k, 0, { sy: 0.7, ry: a / 2 })),
  ...around(5, a => part(new THREE.ConeGeometry(0.06, 0.2 * k, 4), '#4f8a55', Math.cos(a) * 0.08, 0.425 * k, Math.sin(a) * 0.08, { rz: -Math.cos(a) * 1.35, rx: Math.sin(a) * 1.35 })),
];
const teapot = (body, trim, k = 1) => [
  tube(0.17 * k, 0.2 * k, 0.05, trim, 0, 0, 0),
  ball(0.27 * k, body, 0, 0.27 * k, 0, { sy: 0.86 }, 18),
  hoop(0.262 * k, 0.018, trim, 0, 0.3 * k, 0, flat),
  ball(0.15 * k, trim, 0, 0.47 * k, 0, { sy: 0.4 }),
  ball(0.045 * k, body, 0, 0.55 * k, 0),
  part(new THREE.CylinderGeometry(0.035 * k, 0.075 * k, 0.32 * k, 10), body, 0.31 * k, 0.34 * k, 0, { rz: -0.85 }),
  part(new THREE.CylinderGeometry(0.048 * k, 0.04 * k, 0.05 * k, 10), trim, 0.435 * k, 0.45 * k, 0, { rz: -0.85 }),
  part(new THREE.TorusGeometry(0.13 * k, 0.03 * k, 7, 14, Math.PI), body, -0.23 * k, 0.29 * k, 0, { rz: Math.PI / 2 }),
];
const musicBox = (wood, lining, k = 1) => [
  slab(0.56 * k, 0.24 * k, 0.44 * k, wood, 0, 0.03),
  slab(0.48 * k, 0.02, 0.36 * k, lining, 0, 0.265 * k),
  slab(0.03, 0.4 * k, 0.44 * k, wood, -0.33 * k, 0.24 * k, 0, { rz: 0.3 }),
  slab(0.012, 0.32 * k, 0.36 * k, '#dff3f2', -0.305 * k, 0.28 * k, 0, { rz: 0.3 }),
  ...[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([x, z]) => ball(0.04, '#e2b860', x * 0.24 * k, 0.03, z * 0.18 * k, {}, 8)),
  part(new THREE.CylinderGeometry(0.014, 0.014, 0.12, 6), '#e2b860', 0, 0.15 * k, 0.27 * k, flat),
  hoop(0.045, 0.014, '#e2b860', 0, 0.15 * k, 0.34 * k),
];
const dancer = (dress, y, k = 1) => [
  tube(0.012, 0.012, 0.12 * k, '#e2b860', 0, y),
  tube(0.03 * k, 0.13 * k, 0.09 * k, dress, 0, y + 0.1 * k),
  tube(0.035 * k, 0.03 * k, 0.09 * k, dress, 0, y + 0.18 * k),
  ball(0.045 * k, '#f3cdb0', 0, y + 0.31 * k, 0, {}, 9),
  ball(0.035 * k, '#5a3a2c', -0.015, y + 0.35 * k, 0, {}, 7),
  part(new THREE.TorusGeometry(0.09 * k, 0.012 * k, 5, 12, Math.PI), '#f3cdb0', 0, y + 0.29 * k, 0, { ry: Math.PI / 2 }),
];

const THINGS = {
  pin1: () => ({ solid: [...cushion('#cf4436', '#9c2d29'), ...around(4, (a, i) => pinAt(a, 0.75, PIN_HEADS[i]), 0.4)] }),
  pin2: () => ({ solid: [...cushion('#cf4436', '#9c2d29', 1.12), hoop(0.35, 0.025, '#ffd25e', 0, 0.2, 0, flat), ...around(8, (a, i) => pinAt(a, i % 2 ? 0.5 : 1, PIN_HEADS[i % 4], 0.39, 0.28))] }),
  needle: () => ({
    solid: [
      tube(0.27, 0.27, 0.06, '#d8a45c'), tube(0.19, 0.19, 0.24, '#3f7fb8', 0, 0.06), ...[0.1, 0.16, 0.22].map(y => hoop(0.192, 0.014, '#5b9ad0', 0, y, 0, flat)), tube(0.27, 0.27, 0.06, '#d8a45c', 0, 0.3),
      part(new THREE.CylinderGeometry(0.004, 0.034, 0.95, 8), '#f1f5f8', 0.2, 0.5, 0, { rz: -1.25 }),
      hoop(0.05, 0.016, '#f1f5f8', -0.28, 0.34, 0, { sx: 1.7, rz: 0.32 }), part(new THREE.TorusGeometry(0.13, 0.012, 5, 12, 4), '#3f7fb8', -0.33, 0.22, 0),
    ],
  }),
  volley: () => ({ solid: [...cushion('#e39a3b', '#b66e22', 1.15), hoop(0.36, 0.03, '#cf4436', 0, 0.21, 0, flat), ...around(9, (a, i) => pinAt(a, 1.05, PIN_HEADS[i % 4], 0.4, 0.27)), ...around(6, (a, i) => pinAt(a, 0.55, PIN_HEADS[(i + 1) % 4], 0.4, 0.3)), pinAt(0, 0.01, '#cf4436', 0.42, 0.3)].flat() }),

  lamp1: () => ({ solid: [tube(0.2, 0.25, 0.07, '#e9dcc0'), tube(0.09, 0.13, 0.22, '#f6ecd6', 0, 0.07)], glow: [part(new THREE.SphereGeometry(0.27, 18, 9, 0, Math.PI * 2, 0, Math.PI / 2), '#ffd767', 0, 0.28, 0), tube(0.27, 0.2, 0.03, '#ffb93d', 0, 0.255), ...[[0.12, 0.1], [-0.1, 0.13], [0.02, -0.14], [-0.15, -0.06]].map(([x, z]) => ball(0.05, '#fff7d8', x, 0.5 - (x * x + z * z) * 2.2, z, { sy: 0.5 }, 8))] }),
  lamp2: () => ({
    solid: [tube(0.26, 0.31, 0.07, '#e9dcc0'), tube(0.08, 0.13, 0.34, '#f6ecd6', -0.05, 0.07, 0), tube(0.045, 0.06, 0.16, '#f6ecd6', 0.2, 0.07, 0.1)],
    glow: [part(new THREE.SphereGeometry(0.29, 18, 9, 0, Math.PI * 2, 0, Math.PI / 2), '#ffd767', -0.05, 0.4, 0), tube(0.29, 0.21, 0.03, '#ffb93d', -0.05, 0.375), part(new THREE.SphereGeometry(0.14, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), '#ffc64a', 0.2, 0.22, 0.1), ...[[0.12, 0.1], [-0.1, 0.13], [0.02, -0.14], [-0.15, -0.06]].map(([x, z]) => ball(0.05, '#fff7d8', x - 0.05, 0.64 - (x * x + z * z) * 2.2, z, { sy: 0.5 }, 8))],
  }),
  lighthouse: () => ({
    solid: [tube(0.32, 0.36, 0.08, '#8a9aa8'), ...[0, 1, 2, 3].map(i => tube(0.225 - i * 0.022, 0.247 - i * 0.022, 0.16, i % 2 ? '#fbf3e2' : '#d9473c', 0, 0.08 + i * 0.16, 0)), tube(0.21, 0.21, 0.035, '#35506b', 0, 0.72), tube(0, 0.17, 0.15, '#d9473c', 0, 0.94), ball(0.03, '#ffd25e', 0, 1.1, 0, {}, 7), slab(0.09, 0.14, 0.02, '#35506b', 0, 0.08, 0.235)],
    glow: [tube(0.115, 0.115, 0.19, '#ffe27a', 0, 0.755), ball(0.07, '#fffbe0', 0.1, 0.85, 0)],
  }),
  tea1: () => ({ solid: teapot('#4f8fc0', '#f6ecd6') }),
  tea2: () => ({ solid: [tube(0.34, 0.34, 0.04, '#c98f52'), ...teapot('#d95f45', '#ffe3b0', 1.15).map(g => g.translate(0, 0.04, 0)), ...around(7, a => ball(0.03, '#ffe3b0', Math.cos(a) * 0.295, 0.27, Math.sin(a) * 0.295, {}, 7))] }),
  samovar: () => ({
    solid: [
      slab(0.42, 0.06, 0.42, '#a8742c'), tube(0.1, 0.17, 0.1, '#c98d35', 0, 0.06), ball(0.27, '#e0a945', 0, 0.42, 0, { sy: 1.05 }, 18), hoop(0.268, 0.02, '#a8742c', 0, 0.42, 0, flat), tube(0.2, 0.15, 0.08, '#c98d35', 0, 0.66),
      ball(0.13, '#d95f45', 0, 0.82, 0, { sy: 0.8 }), ball(0.035, '#ffe3b0', 0, 0.94, 0, {}, 8), part(new THREE.CylinderGeometry(0.02, 0.03, 0.16, 7), '#d95f45', 0.15, 0.86, 0, { rz: -0.9 }),
      part(new THREE.CylinderGeometry(0.028, 0.028, 0.18, 8), '#a8742c', 0.31, 0.28, 0, { rz: Math.PI / 2 }), slab(0.03, 0.1, 0.03, '#a8742c', 0.38, 0.27), hoop(0.08, 0.02, '#a8742c', 0, 0.5, 0.3), hoop(0.08, 0.02, '#a8742c', 0, 0.5, -0.3),
    ],
    glow: [slab(0.16, 0.05, 0.02, '#ff8a3c', 0, 0.09, 0.16)],
  }),
  box1: () => ({ solid: [...musicBox('#8a5638', '#5fcfb4'), ...dancer('#f3a7b7', 0.27)] }),
  box2: () => ({ solid: [...musicBox('#31685f', '#ffe3b0', 1.18), ...dancer('#ffcf4d', 0.32, 1.25), hoop(0.15, 0.012, '#e2b860', 0, 0.335, 0, flat)] }),
  gramophone: () => ({
    solid: [
      slab(0.56, 0.2, 0.5, '#7a4630'), slab(0.6, 0.03, 0.54, '#a8633f', 0, 0.2), tube(0.21, 0.21, 0.025, '#23262e', 0, 0.235), tube(0.07, 0.07, 0.03, '#5fcfb4', 0, 0.235),
      part(new THREE.CylinderGeometry(0.025, 0.025, 0.4, 8), '#c98d35', -0.22, 0.42, 0, { rz: 0.15 }),
      part(new THREE.CylinderGeometry(0.32, 0.04, 0.44, 14, 1, true), '#e0a945', 0.0, 0.74, 0, { rz: -0.95 }), part(new THREE.CylinderGeometry(0.3, 0.03, 0.42, 14, 1, true).scale(-1, 1, 1), '#8f4d2a', 0.004, 0.744, 0, { rz: -0.95 }),
      part(new THREE.TorusGeometry(0.32, 0.018, 6, 20), '#ffd98a', 0.18, 0.87, 0, { ry: Math.PI / 2, rz: 0.62 }),
    ],
  }),
  candelabra: () => ({
    solid: [tube(0.1, 0.27, 0.09, '#d8a03e'), tube(0.03, 0.045, 0.46, '#e8b654', 0, 0.09), part(new THREE.TorusGeometry(0.25, 0.024, 7, 16, Math.PI), '#e8b654', 0, 0.5, 0, { rx: Math.PI }), part(new THREE.TorusGeometry(0.25, 0.024, 7, 16, Math.PI), '#e8b654', 0, 0.5, 0, { rx: Math.PI, ry: Math.PI / 2 }), ...[[0.25, 0], [-0.25, 0], [0, 0.25], [0, -0.25]].flatMap(([x, z]) => [tube(0.055, 0.035, 0.03, '#d8a03e', x, 0.5, z), tube(0.034, 0.034, 0.16, '#fff4e2', x, 0.53, z)]), tube(0.065, 0.04, 0.03, '#d8a03e', 0, 0.55), tube(0.04, 0.04, 0.24, '#fff4e2', 0, 0.58)],
    glow: [...[[0.25, 0], [-0.25, 0], [0, 0.25], [0, -0.25]].flatMap(([x, z]) => flame(x, 0.75, z)), ...flame(0, 0.89, 0, 1.4)],
  }),
  mobile: () => ({
    solid: [tube(0.2, 0.26, 0.06, '#f6ecd6'), tube(0.022, 0.03, 0.85, '#5b7fa8', 0, 0.06), slab(0.72, 0.022, 0.022, '#5b7fa8', 0, 0.9), slab(0.022, 0.022, 0.72, '#5b7fa8', 0, 0.9), ...[[0.34, 0, 0.18], [-0.34, 0, 0.26], [0, 0.34, 0.3], [0, -0.34, 0.2]].map(([x, z, h]) => tube(0.005, 0.005, h, '#f6ecd6', x, 0.9 - h, z, {}, 4)), ball(0.045, '#5fcfb4', 0, 0.94, 0)],
    glow: [...star(0.12, '#ffdf73', 0.34, 0.66, 0), ...star(0.12, '#8fe6cf', -0.34, 0.58, 0), ...star(0.12, '#ffdf73', 0, 0.54, 0.34), ...star(0.12, '#8fe6cf', 0, 0.64, -0.34)],
  }),
  cocoa: () => ({
    solid: [tube(0.38, 0.34, 0.035, '#fff4e2'), tube(0.27, 0.23, 0.42, '#3f9c8a', 0, 0.035), hoop(0.268, 0.02, '#fff4e2', 0, 0.455, 0, flat), hoop(0.26, 0.022, '#ffcf4d', 0, 0.25, 0, flat), tube(0.25, 0.25, 0.01, '#6b3d26', 0, 0.44), part(new THREE.TorusGeometry(0.13, 0.035, 7, 14, Math.PI), '#3f9c8a', -0.25, 0.25, 0, { rz: Math.PI / 2 }), ...[[0.08, 0.06, 0.3], [-0.09, 0.04, 1], [0.01, -0.11, 0.6]].map(([x, z, ry]) => tube(0.055, 0.055, 0.07, '#fff9f0', x, 0.43, z, { rx: 0.25, ry }, 10))],
  }),
};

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
const book = () => [slab(0.72, 0.05, 0.54, '#a63d3a', 0, 0, 0, { ry: 0.3 }), slab(0.68, 0.11, 0.5, '#fbf3e2', 0.01, 0.05, 0, { ry: 0.3 }), slab(0.72, 0.045, 0.54, '#a63d3a', 0, 0.16, 0, { ry: 0.3 }), slab(0.3, 0.012, 0.2, '#ffcf4d', 0, 0.205, 0, { ry: 0.3 })];
