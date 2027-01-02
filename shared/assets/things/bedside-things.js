// Things: pins, lamps, teapots and music boxes that guard a quilt. Each is { solid, glow }, two lists of parts. First made for Counterpane. How to use it: ../README.md.
// Needs: kits/counterpane.js.
Assets.pack('things/bedside-things', {
  'bedside-pin1': { title: 'Pincushion', tags: 'tower bedroom sewing' },
  'bedside-pin2': { title: 'Fuller pincushion', tags: 'tower bedroom sewing' },
  'bedside-needle': { title: 'Needle', tags: 'tower bedroom sewing' },
  'bedside-volley': { title: 'Volley of pins', tags: 'tower bedroom sewing' },
  'bedside-lamp1': { title: 'Bedside lamp', tags: 'tower bedroom sewing' },
  'bedside-lamp2': { title: 'Brighter lamp', tags: 'tower bedroom sewing' },
  'bedside-lighthouse': { title: 'Lighthouse lamp', tags: 'tower bedroom sewing' },
  'bedside-tea1': { title: 'Teapot', tags: 'tower bedroom sewing' },
  'bedside-tea2': { title: 'Bigger teapot', tags: 'tower bedroom sewing' },
  'bedside-samovar': { title: 'Samovar', tags: 'tower bedroom sewing' },
  'bedside-box1': { title: 'Music box', tags: 'tower bedroom sewing' },
  'bedside-box2': { title: 'Music box with a dancer', tags: 'tower bedroom sewing' },
  'bedside-gramophone': { title: 'Gramophone', tags: 'tower bedroom sewing' },
  'bedside-candelabra': { title: 'Candelabra', tags: 'tower bedroom sewing' },
  'bedside-mobile': { title: 'Mobile', tags: 'tower bedroom sewing' },
  'bedside-cocoa': { title: 'Cup of cocoa', tags: 'tower bedroom sewing' },
  'bedside-book': { title: 'Open book', tags: 'book' },
}, () => {
  const { ball, part, around, tube, hoop, flat, slab, star } = Assets.kit('counterpane');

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

  const book = () => [slab(0.72, 0.05, 0.54, '#a63d3a', 0, 0, 0, { ry: 0.3 }), slab(0.68, 0.11, 0.5, '#fbf3e2', 0.01, 0.05, 0, { ry: 0.3 }), slab(0.72, 0.045, 0.54, '#a63d3a', 0, 0.16, 0, { ry: 0.3 }), slab(0.3, 0.012, 0.2, '#ffcf4d', 0, 0.205, 0, { ry: 0.3 })];

  return {
    ...Assets.each('bedside-', THINGS),
    'bedside-book': book,
  };
});
