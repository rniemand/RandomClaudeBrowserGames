// Food and more: everything that an ant colony carries home, from a crumb of sugar to a volcano, each about as long as an ant can drag. One shape each, coloured by vertex. First made for Every Crumb. How to use it: ../README.md.
// Needs: kits/every-crumb.js.
Assets.pack('food/crumbs', {
  'crumb-crumb': { title: 'Crumb', tags: 'small prize food nature building' },
  'crumb-sugar': { title: 'Sugar', tags: 'small prize food nature building' },
  'crumb-seed': { title: 'Seed', tags: 'small prize food nature building' },
  'crumb-fly': { title: 'Fly', tags: 'small prize food nature building' },
  'crumb-raisin': { title: 'Raisin', tags: 'small prize food nature building' },
  'crumb-biscuit': { title: 'Biscuit', tags: 'small prize food nature building' },
  'crumb-berry': { title: 'Berry', tags: 'small prize food nature building' },
  'crumb-cheese': { title: 'Cheese', tags: 'small prize food nature building' },
  'crumb-egg': { title: 'Egg', tags: 'small prize food nature building' },
  'crumb-sandwich': { title: 'Sandwich', tags: 'small prize food nature building' },
  'crumb-grape': { title: 'Grape', tags: 'small prize food nature building' },
  'crumb-pie': { title: 'Pie', tags: 'small prize food nature building' },
  'crumb-cake': { title: 'Cake', tags: 'small prize food nature building' },
  'crumb-flower': { title: 'Flower', tags: 'small prize food nature building' },
  'crumb-cabbage': { title: 'Cabbage', tags: 'small prize food nature building' },
  'crumb-bush': { title: 'Bush', tags: 'small prize food nature building' },
  'crumb-gnome': { title: 'Gnome', tags: 'small prize food nature building' },
  'crumb-compost': { title: 'Compost', tags: 'small prize food nature building' },
  'crumb-shed': { title: 'Shed', tags: 'small prize food nature building' },
  'crumb-apple': { title: 'Apple', tags: 'small prize food nature building' },
  'crumb-bin': { title: 'Bin', tags: 'small prize food nature building' },
  'crumb-tree': { title: 'Tree', tags: 'small prize food nature building' },
  'crumb-car': { title: 'Car', tags: 'small prize food nature building' },
  'crumb-house': { title: 'House', tags: 'small prize food nature building' },
  'crumb-icecream': { title: 'Icecream', tags: 'small prize food nature building' },
  'crumb-bakery': { title: 'Bakery', tags: 'small prize food nature building' },
  'crumb-block': { title: 'Block', tags: 'small prize food nature building' },
  'crumb-tower': { title: 'Tower', tags: 'small prize food nature building' },
  'crumb-park': { title: 'Park', tags: 'small prize food nature building' },
  'crumb-market': { title: 'Market', tags: 'small prize food nature building' },
  'crumb-stadium': { title: 'Stadium', tags: 'small prize food nature building' },
  'crumb-palace': { title: 'Palace', tags: 'small prize food nature building' },
  'crumb-wood': { title: 'Wood', tags: 'small prize food nature building' },
  'crumb-farm': { title: 'Farm', tags: 'small prize food nature building' },
  'crumb-town': { title: 'Town', tags: 'small prize food nature building' },
  'crumb-hill': { title: 'Hill', tags: 'small prize food nature building' },
  'crumb-castle': { title: 'Castle', tags: 'small prize food nature building' },
  'crumb-peak': { title: 'Peak', tags: 'small prize food nature building' },
  'crumb-jungle': { title: 'Jungle', tags: 'small prize food nature building' },
  'crumb-capital': { title: 'Capital', tags: 'small prize food nature building' },
  'crumb-range': { title: 'Range', tags: 'small prize food nature building' },
  'crumb-ice': { title: 'Ice', tags: 'small prize food nature building' },
  'crumb-volcano': { title: 'Volcano', tags: 'small prize food nature building' },
  'crumb-pyramid': { title: 'Pyramid', tags: 'small prize food nature building' },
  'crumb-lastcrumb': { title: 'The last crumb', tags: 'small prize food nature building' },
  'crumb-woodlouse': { title: 'Woodlouse', tags: 'small prize food nature building' },
  'crumb-wasp': { title: 'Wasp', tags: 'small prize food nature building' },
  'crumb-spider': { title: 'Spider', tags: 'small prize food nature building' },
  'crumb-toad': { title: 'Toad', tags: 'small prize food nature building' },
  'crumb-hen': { title: 'Hen', tags: 'small prize food nature building' },
  'crumb-dog': { title: 'Dog', tags: 'small prize food nature building' },
  'crumb-cat': { title: 'Cat', tags: 'small prize food nature building' },
  'crumb-van': { title: 'Van', tags: 'small prize food nature building' },
  'crumb-tank': { title: 'Tank', tags: 'small prize food nature building' },
  'crumb-anteater': { title: 'Anteater', tags: 'small prize food nature building' },
  'crumb-dragon': { title: 'Dragon', tags: 'small prize food nature building' },
  'crumb-robot': { title: 'Robot', tags: 'small prize food nature building' },
  'crumb-redqueen': { title: 'Redqueen', tags: 'small prize food nature building' },
  'crumb-guest0': { title: 'Guest 0', tags: 'small prize food nature building' },
  'crumb-guest1': { title: 'Guest 1', tags: 'small prize food nature building' },
  'crumb-guest2': { title: 'Guest 2', tags: 'small prize food nature building' },
  'crumb-guest3': { title: 'Guest 3', tags: 'small prize food nature building' },
  'crumb-guest4': { title: 'Guest 4', tags: 'small prize food nature building' },
  'crumb-guest5': { title: 'Guest 5', tags: 'small prize food nature building' },
  'crumb-guest6': { title: 'Guest 6', tags: 'small prize food nature building' },
}, () => {
  const { part, S, each, C, B } = Assets.kit('every-crumb');

  const ring = (r, tube, color, x, y, z, turn) => part(new THREE.TorusGeometry(r, tube, 5, 14), color, x, y, z, turn);
  const roof = (w, h, d, color, x, y, z) => part(new THREE.CylinderGeometry(0, Math.SQRT1_2, 1, 4).rotateY(Math.PI / 4).scale(w, h, d), color, x, y + h / 2, z);
  const eyes = (x, y, z, r = 0.04, color = '#1a1512') => [S(r, color, x, y, z, 1, 1, 1, 0), S(r, color, x, y, -z, 1, 1, 1, 0)];
  const legs = (n, color, reach, x0, x1, h) =>
    each(n, i => [1, -1].map(s => C(0.012, 0.025, reach * 1.25, 4, color, x0 + ((x1 - x0) * i) / Math.max(1, n - 1), 0, s * reach * 0.55, { rx: s * -0.75 }).translate(0, h * 0.1, 0)));
  const house = (wall, top, x = 0, z = 0, k = 1) => [
    B(0.62 * k, 0.42 * k, 0.5 * k, wall, x, 0, z), roof(0.76 * k, 0.34 * k, 0.64 * k, top, x, 0.42 * k, z),
    B(0.1 * k, 0.22 * k, 0.02, '#4a3324', x, 0, z + 0.251 * k), B(0.1 * k, 0.1 * k, 0.02, '#cfe8ee', x - 0.19 * k, 0.17 * k, z + 0.251 * k), B(0.1 * k, 0.1 * k, 0.02, '#cfe8ee', x + 0.19 * k, 0.17 * k, z + 0.251 * k),
  ];
  const pine = (x, z, k, color = '#2f6b46') => [C(0.025 * k, 0.035 * k, 0.1 * k, 5, '#6b452c', x, 0, z), C(0, 0.14 * k, 0.26 * k, 6, color, x, 0.08 * k, z), C(0, 0.1 * k, 0.22 * k, 6, color, x, 0.24 * k, z)];
  const oak = (x, z, k, color = '#5b9a45') => [C(0.05 * k, 0.07 * k, 0.4 * k, 6, '#7a5233', x, 0, z), S(0.3 * k, color, x, 0.58 * k, z), S(0.2 * k, color, x + 0.2 * k, 0.46 * k, z + 0.08 * k), S(0.2 * k, color, x - 0.18 * k, 0.5 * k, z - 0.1 * k)];
  const tower = (w, h, color, x = 0, z = 0, lit = '#ffe9a8') => [
    B(w, h, w, color, x, 0, z),
    ...each(Math.floor(h / 0.16), i => [B(w * 0.8, 0.055, w + 0.012, lit, x, 0.08 + i * 0.16, z), B(w + 0.012, 0.055, w * 0.8, lit, x, 0.08 + i * 0.16, z)]),
  ];

  const MODELS = {
    // ---- the doorstep
    crumb: () => [S(0.4, '#d99f57', 0, 0.27, 0, 1, 0.8, 0.9, 0), S(0.24, '#efc88c', 0.24, 0.2, 0.14, 1, 1, 1, 0), S(0.2, '#c5833f', -0.22, 0.16, -0.18, 1, 1, 1, 0)],
    sugar: () => [B(0.72, 0.5, 0.72, '#ffffff'), B(0.3, 0.2, 0.3, '#eef4fb', 0.3, 0.42, 0.1, { ry: 0.5 }), B(0.2, 0.16, 0.2, '#ffffff', -0.42, 0, 0.36, { ry: 0.4 })],
    seed: () => [S(0.5, '#34302e', 0, 0.2, 0, 1, 0.38, 0.52), S(0.49, '#efe7d2', 0, 0.23, 0, 0.92, 0.37, 0.13), S(0.42, '#efe7d2', 0, 0.21, 0.16, 0.9, 0.3, 0.1), S(0.42, '#efe7d2', 0, 0.21, -0.16, 0.9, 0.3, 0.1)],
    fly: () => [S(0.2, '#2d3a4d', 0.05, 0.24, 0), S(0.26, '#3f5d6e', -0.24, 0.24, 0, 1.2, 0.8, 0.9), S(0.14, '#8d2f2a', 0.27, 0.25, 0, 0.8, 1, 1.4), S(0.3, '#cfe3ea', -0.24, 0.36, 0.24, 1.2, 0.07, 0.5, 1, { ry: 0.4 }), S(0.3, '#cfe3ea', -0.24, 0.36, -0.24, 1.2, 0.07, 0.5, 1, { ry: -0.4 }), ...legs(3, '#1f252d', 0.36, -0.1, 0.18, 1)],
    raisin: () => [S(0.44, '#5e2d44', 0, 0.3, 0, 1.05, 0.72, 0.85, 1), S(0.2, '#7a4058', 0.18, 0.44, 0.1, 1, 0.6, 1, 0), S(0.18, '#47202f', -0.2, 0.42, -0.1, 1, 0.6, 1, 0)],
    biscuit: () => [
      part(new THREE.CylinderGeometry(0.5, 0.5, 0.15, 18, 1, false, 0, Math.PI), '#d79a4e', -0.12, 0.09, 0), B(0.02, 0.15, 0.98, '#f0c987', -0.12, 0.015, 0),
      part(new THREE.CylinderGeometry(0.46, 0.5, 0.05, 18, 1, false, 0, Math.PI), '#e3ad63', -0.12, 0.18, 0), ...[[0.05, 0.25], [0.12, -0.2], [0.24, 0.05], [-0.02, -0.02], [0.02, -0.36]].map(([x, z]) => S(0.055, '#4a2a1c', x, 0.21, z, 1, 0.7, 1, 0)),
    ],
    // ---- the picnic
    berry: () => [C(0.36, 0.1, 0.5, 9, '#e23b3b', 0, 0.02, 0), S(0.36, '#ea4a45', 0, 0.52, 0, 1, 0.5, 1), ...each(5, (i, a) => C(0, 0.09, 0.28, 3, '#4d9a3a', Math.cos(a) * 0.14, 0.58, Math.sin(a) * 0.14, { rz: -Math.cos(a) * 1.3, rx: Math.sin(a) * 1.3 })), ...each(8, (i, a) => S(0.03, '#ffe08a', Math.cos(a) * 0.31, 0.3 + (i % 2) * 0.14, Math.sin(a) * 0.31, 1, 1, 1, 0))],
    cheese: () => [C(0.56, 0.56, 0.42, 3, '#f7c542', 0, 0), C(0.57, 0.57, 0.05, 3, '#e8a92e', 0, 0.42), ...[[0.17, 0.2, 0.22], [-0.05, 0.3, 0.3], [0.2, 0.12, -0.2]].map(([x, y, z]) => S(0.075, '#c98a1f', x, y, z, 1, 1, 1, 0))],
    egg: () => [S(0.42, '#fffaf0', 0, 0.2, 0, 1.2, 0.5, 0.9), S(0.21, '#ffb52e', 0.05, 0.35, 0, 1, 0.45, 1)],
    sandwich: () => [C(0.6, 0.6, 0.12, 3, '#e8b878'), C(0.63, 0.63, 0.05, 3, '#7dbb4a', 0, 0.12), C(0.6, 0.6, 0.07, 3, '#f0928d', 0, 0.17), C(0.61, 0.61, 0.05, 3, '#ffd65c', 0, 0.24), C(0.6, 0.6, 0.12, 3, '#f0c68b', 0, 0.29)],
    grape: () => [...[[0, 0.17, 0], [0.26, 0.17, 0.1], [-0.24, 0.17, 0.12], [0.06, 0.17, 0.3], [0.05, 0.17, -0.28], [-0.2, 0.17, -0.18], [0.12, 0.42, 0.03], [-0.1, 0.42, 0.1], [0, 0.42, -0.14], [0.01, 0.62, 0]].map(([x, y, z], i) => S(0.17, i % 3 ? '#7a3f9d' : '#9055b5', x, y, z)), C(0.02, 0.02, 0.2, 4, '#6d8a3a', 0, 0.74)],
    pie: () => [C(0.5, 0.42, 0.36, 14, '#c48440'), C(0.44, 0.52, 0.12, 14, '#dda55c', 0, 0.36), ...each(12, (i, a) => S(0.07, '#d2934a', Math.cos(a) * 0.48, 0.38, Math.sin(a) * 0.48, 1, 1, 1, 0)), C(0.05, 0.06, 0.05, 8, '#7a4a24', 0, 0.47), S(0.12, '#e6b36c', 0.2, 0.49, 0, 1.2, 0.2, 0.6, 0)],
    cake: () => [C(0.55, 0.55, 0.03, 20, '#dfe9ef'), C(0.48, 0.48, 0.17, 18, '#8a4f2e', 0, 0.03), C(0.485, 0.485, 0.06, 18, '#fff1dc', 0, 0.2), C(0.48, 0.48, 0.15, 18, '#8a4f2e', 0, 0.26), C(0.49, 0.49, 0.08, 18, '#ff9dbb', 0, 0.41), ...each(10, (i, a) => S(0.05, '#fff6f0', Math.cos(a) * 0.42, 0.51, Math.sin(a) * 0.42, 1, 1, 1, 0)), ...each(5, (i, a) => [C(0.018, 0.018, 0.18, 5, ['#4fb3d9', '#ffd23f', '#7ccf5c'][i % 3], Math.cos(a) * 0.2, 0.49, Math.sin(a) * 0.2), C(0, 0.022, 0.07, 5, '#ffb31a', Math.cos(a) * 0.2, 0.67, Math.sin(a) * 0.2)])],
    // ---- the garden
    flower: () => each(3, (i, a) => { const [x, z] = [Math.cos(a) * 0.24, Math.sin(a) * 0.24]; const h = 0.4 + i * 0.13; return [C(0.02, 0.025, h, 5, '#5b9a3e', x, 0, z), ...each(6, (_, b) => S(0.09, ['#ff6fa0', '#ffb02e', '#ffffff'][i], x + Math.cos(b) * 0.1, h, z + Math.sin(b) * 0.1, 1, 0.4, 1, 0)), S(0.06, '#ffe14d', x, h + 0.03, z, 1, 0.8, 1, 0)]; }),
    cabbage: () => [S(0.27, '#c6e08a', 0, 0.28, 0), ...each(6, (i, a) => S(0.26, i % 2 ? '#7fb851' : '#93c763', Math.cos(a) * 0.22, 0.2, Math.sin(a) * 0.22, 0.5, 0.75, 1, 1, { ry: -a, rz: 0 }))],
    bush: () => [B(0.95, 0.5, 0.5, '#4f8f3c'), S(0.27, '#5d9f47', -0.28, 0.5, 0, 1, 0.6, 0.9), S(0.29, '#569640', 0.05, 0.52, 0.02, 1, 0.6, 0.9), S(0.25, '#64a84d', 0.32, 0.48, 0, 1, 0.6, 0.9)],
    gnome: () => [C(0.16, 0.24, 0.36, 9, '#3867b5', 0, 0.06), B(0.16, 0.08, 0.14, '#3a2a20', 0.08, 0, 0.1), B(0.16, 0.08, 0.14, '#3a2a20', 0.08, 0, -0.1), S(0.15, '#f1bd98', 0, 0.5, 0), S(0.15, '#ffffff', 0.08, 0.4, 0, 0.8, 1.1, 0.9), C(0, 0.18, 0.42, 9, '#dc3a2e', 0, 0.55), S(0.035, '#e8967a', 0.15, 0.5, 0, 1, 1, 1, 0), ...eyes(0.13, 0.55, 0.05, 0.02)],
    compost: () => [C(0.18, 0.52, 0.4, 9, '#6b4a30'), S(0.16, '#8a6238', 0.2, 0.3, 0.12, 1, 0.7, 1, 0), S(0.1, '#e88a2e', -0.2, 0.32, 0.16, 1, 1, 1, 0), S(0.09, '#c9d95a', 0.08, 0.42, -0.1, 1, 1, 1, 0), S(0.1, '#d24a3a', 0.05, 0.3, 0.3, 1, 1, 1, 0), B(0.16, 0.03, 0.1, '#7fb04a', -0.1, 0.42, 0, { ry: 0.6 }), S(0.13, '#4d3421', -0.3, 0.15, -0.2, 1, 0.8, 1, 0)],
    shed: () => [B(0.8, 0.52, 0.62, '#b5763f'), ...each(6, i => B(0.012, 0.52, 0.63, '#8f5829', -0.32 + i * 0.13)), roof(0.98, 0.3, 0.8, '#5d6b75', 0, 0.52, 0), B(0.2, 0.4, 0.02, '#71451f', 0.14, 0, 0.32), B(0.18, 0.16, 0.02, '#d3edf2', -0.2, 0.22, 0.32)],
    apple: () => [C(0.06, 0.1, 0.42, 7, '#80573a'), S(0.32, '#5fa443', 0, 0.68, 0), S(0.24, '#6db350', 0.26, 0.58, 0.1), S(0.24, '#549638', -0.24, 0.6, -0.1), S(0.22, '#64aa49', 0.02, 0.58, 0.28), S(0.2, '#73ba57', 0, 0.62, -0.27), ...each(9, (i, a) => S(0.05, '#e3402f', Math.cos(a) * 0.36, 0.5 + (i % 3) * 0.13, Math.sin(a) * 0.34, 1, 1, 1, 0))],
    // ---- the street
    bin: () => [C(0.36, 0.28, 0.75, 9, '#4d7d5b'), C(0.4, 0.4, 0.08, 9, '#355c42', 0, 0.75), S(0.13, '#d9d4c3', 0.15, 0.86, 0.08, 1, 0.7, 1, 0)],
    tree: () => oak(0, 0, 1.25),
    car: () => [B(0.98, 0.2, 0.44, '#e04e39', 0, 0.09), B(0.52, 0.17, 0.4, '#e86a55', -0.05, 0.29), B(0.53, 0.12, 0.36, '#cfe8f0', -0.05, 0.3), B(0.44, 0.12, 0.41, '#cfe8f0', -0.05, 0.3), ...[[-0.3, 1], [0.3, 1], [-0.3, -1], [0.3, -1]].map(([x, s]) => part(new THREE.CylinderGeometry(0.1, 0.1, 0.08, 10), '#26262a', x, 0.1, s * 0.21, { rx: Math.PI / 2 })), B(0.02, 0.05, 0.08, '#fff3b0', 0.49, 0.17, 0.14), B(0.02, 0.05, 0.08, '#fff3b0', 0.49, 0.17, -0.14)],
    house: () => [...house('#f2dfc0', '#b9503a', 0, 0, 1.25), B(0.09, 0.28, 0.09, '#9a4a38', 0.22, 0.62, -0.1)],
    icecream: () => [B(0.95, 0.42, 0.46, '#ffd9e6', 0, 0.1), B(0.96, 0.08, 0.47, '#ff7fae', 0, 0.24), B(0.4, 0.17, 0.02, '#6a4a5a', -0.1, 0.32, 0.23), B(0.46, 0.03, 0.14, '#ffffff', -0.1, 0.48, 0.28), B(0.02, 0.16, 0.36, '#cfe8f0', 0.48, 0.32), ...[[-0.28, 1], [0.28, 1], [-0.28, -1], [0.28, -1]].map(([x, s]) => part(new THREE.CylinderGeometry(0.1, 0.1, 0.08, 10), '#2b2b30', x, 0.1, s * 0.21, { rx: Math.PI / 2 })), C(0.12, 0, 0.24, 8, '#dba45a', -0.15, 0.52), S(0.13, '#fff3df', -0.15, 0.82, 0)],
    bakery: () => [B(0.9, 0.42, 0.6, '#f5e2c4'), B(0.94, 0.05, 0.64, '#c0603c', 0, 0.42), ...each(6, i => B(0.13, 0.03, 0.2, i % 2 ? '#ffffff' : '#e8503f', -0.33 + i * 0.13, 0.28, 0.38, { rx: 0.4 })), B(0.32, 0.17, 0.02, '#cfe8f0', -0.18, 0.08, 0.31), B(0.14, 0.26, 0.02, '#7a4526', 0.24, 0, 0.31), S(0.3, '#d9984e', 0, 0.6, 0, 1.2, 0.5, 0.5), ...[-0.18, 0, 0.18].map(x => B(0.03, 0.04, 0.2, '#f0c081', x, 0.71, 0, { ry: 0.5 }))],
    // ---- the city
    block: () => [...tower(0.56, 0.78, '#c98f6b'), B(0.6, 0.05, 0.6, '#8f5e45', 0, 0.78), B(0.14, 0.12, 0.14, '#7a6a60', 0.1, 0.83, 0.1)],
    tower: () => [...tower(0.5, 1.3, '#6f93ad', 0, 0, '#d8f1f7'), ...tower(0.34, 0.34, '#87a9c0', 0, 0, '#d8f1f7').map(g => g.translate(0, 1.3, 0)), C(0.01, 0.02, 0.3, 4, '#e8503f', 0, 1.64)],
    park: () => [C(0.5, 0.52, 0.05, 14, '#7ab551'), S(0.18, '#5fb3cf', 0.14, 0.06, 0.14, 1.2, 0.06, 0.8), ...oak(-0.2, -0.1, 0.62), ...oak(0.18, -0.24, 0.52, '#74b04f'), ...pine(-0.12, 0.28, 0.9)],
    market: () => [B(0.96, 0.32, 0.7, '#eef0ea'), B(0.98, 0.1, 0.72, '#2f8f5b', 0, 0.24), B(0.36, 0.14, 0.05, '#ffcf3f', 0, 0.34, 0.36), B(0.5, 0.18, 0.02, '#bfe0ea', 0, 0.02, 0.36), B(0.16, 0.1, 0.16, '#b9beb6', 0.25, 0.34, -0.1)],
    stadium: () => [part(new THREE.CylinderGeometry(0.52, 0.42, 0.28, 20, 1, true).scale(1, 1, 0.8), '#e6e2da', 0, 0.14, 0), part(new THREE.CylinderGeometry(0.5, 0.3, 0.24, 20, 1, true).scale(1, 1, 0.8), '#d9543f', 0, 0.17, 0), part(new THREE.CylinderGeometry(0.31, 0.31, 0.03, 20).scale(1, 1, 0.8), '#6cb653', 0, 0.05, 0), ...each(4, (i, a) => [C(0.012, 0.012, 0.45, 4, '#8a8f94', Math.cos(a + 0.8) * 0.5, 0, Math.sin(a + 0.8) * 0.42), B(0.1, 0.06, 0.03, '#fffbe0', Math.cos(a + 0.8) * 0.5, 0.45, Math.sin(a + 0.8) * 0.42)])],
    palace: () => [B(0.96, 0.32, 0.5, '#f3e4bf'), ...each(7, i => B(0.05, 0.32, 0.52, '#fff6dc', -0.42 + i * 0.14)), B(1, 0.05, 0.54, '#d9c08a', 0, 0.32), C(0.17, 0.19, 0.16, 12, '#f3e4bf', 0, 0.37), S(0.19, '#4f9d92', 0, 0.55, 0), C(0, 0.03, 0.16, 5, '#ffc83a', 0, 0.72), ...[-0.4, 0.4].map(x => [C(0.09, 0.1, 0.5, 8, '#f3e4bf', x, 0, 0.18), C(0, 0.12, 0.17, 8, '#4f9d92', x, 0.5, 0.18)]).flat()],
    // ---- the country
    wood: () => [...each(6, (i, a) => pine(Math.cos(a) * 0.33, Math.sin(a) * 0.33, 1.15 + (i % 3) * 0.2, i % 2 ? '#2f6b46' : '#3c7d50')), ...pine(0, 0, 1.6, '#357349')],
    farm: () => [B(0.42, 0.26, 0.32, '#c4432f', -0.16, 0, -0.1), roof(0.5, 0.2, 0.4, '#efe9dc', -0.16, 0.26, -0.1), C(0.1, 0.1, 0.4, 9, '#d5dbe0', 0.18, 0, -0.18), S(0.1, '#9aa7b0', 0.18, 0.4, -0.18, 1, 0.7, 1), ...each(5, i => B(0.9, 0.05, 0.035, i % 2 ? '#e6c14a' : '#c9a033', 0, 0, 0.16 + i * 0.075))],
    town: () => [...house('#f4e3c5', '#b5523b', -0.24, 0.16, 0.5), ...house('#e8d2b4', '#8d4a3a', 0.24, 0.2, 0.46), ...house('#f6ead4', '#c06a42', 0.26, -0.18, 0.5), ...house('#e9dcc6', '#a34a36', -0.06, -0.2, 0.42), B(0.13, 0.34, 0.13, '#d9cfbd', -0.3, 0, -0.2), C(0, 0.11, 0.3, 4, '#56707d', -0.3, 0.34, -0.2)],
    hill: () => [S(0.5, '#86b356', 0, 0, 0, 1, 0.75, 0.9), S(0.32, '#94bf63', 0.24, 0, 0.18, 1, 0.8, 1), ...[[0.1, 0.38, 0.12], [-0.12, 0.36, 0.1], [-0.2, 0.32, -0.12]].map(([x, y, z]) => S(0.035, '#ffffff', x, y, z, 1.3, 0.8, 1, 0))],
    castle: () => [B(0.6, 0.3, 0.6, '#a9a59b'), ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z]) => [C(0.11, 0.12, 0.46, 8, '#b9b5aa', x * 0.32, 0, z * 0.32), C(0, 0.14, 0.2, 8, '#8a3b3b', x * 0.32, 0.46, z * 0.32)]).flat(), B(0.28, 0.6, 0.28, '#b0aca1'), C(0, 0.22, 0.24, 4, '#8a3b3b', 0, 0.6), B(0.14, 0.2, 0.02, '#4a3324', 0, 0, 0.31)],
    peak: () => [C(0.1, 0.52, 0.72, 7, '#7d8389'), C(0, 0.2, 0.32, 7, '#ffffff', 0, 0.62), C(0.03, 0.3, 0.44, 6, '#8d9298', 0.26, 0, 0.18), C(0, 0.1, 0.13, 6, '#ffffff', 0.26, 0.4, 0.18), C(0.02, 0.3, 0.36, 6, '#70767c', -0.27, 0, 0.16)],
    // ---- the world
    jungle: () => [...each(6, (i, a) => S(0.2, ['#3f8a3c', '#52a045', '#357a3a'][i % 3], Math.cos(a) * 0.3, 0.16, Math.sin(a) * 0.3)), S(0.26, '#4b9a42', 0, 0.26, 0)],
    capital: () => [...tower(0.17, 0.72, '#8a9db0', 0, 0, '#fff0b8'), ...tower(0.15, 0.46, '#b48f7c', 0.22, 0.12), ...tower(0.15, 0.54, '#7f8fa8', -0.2, 0.16, '#d8f1f7'), ...tower(0.14, 0.34, '#c5a184', 0.14, -0.22), ...tower(0.15, 0.4, '#9a8fa0', -0.18, -0.18), C(0, 0.05, 0.26, 4, '#d95f45', 0, 0.72)],
    range: () => [C(0, 0.28, 0.52, 6, '#80777a', 0, 0), C(0, 0.11, 0.21, 6, '#ffffff', 0, 0.32), C(0, 0.24, 0.4, 6, '#8d8285', 0.27, 0, 0.1), C(0, 0.09, 0.16, 6, '#ffffff', 0.27, 0.25, 0.1), C(0, 0.24, 0.38, 6, '#746c70', -0.28, 0, 0.06), C(0, 0.09, 0.15, 6, '#ffffff', -0.28, 0.24, 0.06)],
    ice: () => [C(0.4, 0.5, 0.18, 7, '#e8f6fc'), C(0.05, 0.22, 0.36, 5, '#ffffff', -0.1, 0.16, 0.04), C(0.03, 0.16, 0.24, 5, '#cfeaf6', 0.2, 0.16, -0.08)],
    volcano: () => [C(0.16, 0.5, 0.5, 9, '#5a4645'), C(0.14, 0.14, 0.02, 9, '#ff7a2a', 0, 0.495), C(0.03, 0.05, 0.4, 4, '#ff8c3a', 0.24, 0.05, 0.12, { rz: 0.6 }), S(0.13, '#d9d2cf', 0.02, 0.68, 0, 1, 1, 1, 1), S(0.17, '#ece7e4', 0.1, 0.86, 0.02)],
    pyramid: () => [C(0, 0.42, 0.5, 4, '#e3bd6b', -0.14, 0, -0.06), C(0, 0.28, 0.33, 4, '#d6ac58', 0.3, 0, 0.2), C(0, 0.18, 0.2, 4, '#e3bd6b', -0.02, 0, 0.36)],
    lastcrumb: () => [C(0.56, 0.6, 0.04, 20, '#f4f7f8'), C(0.36, 0.56, 0.03, 20, '#c9d6dc', 0, 0.04), ...MODELS.sandwich().map(g => g.scale(0.78, 1.05, 0.78).translate(0, 0.06, 0)), C(0.01, 0.01, 0.4, 4, '#c98f50', 0, 0.45), S(0.07, '#7c9a3a', 0, 0.62, 0), B(0.18, 0.1, 0.01, '#e23b3b', 0.1, 0.72)],

    // ---- guards
    woodlouse: () => [...each(7, i => S(0.24, i % 2 ? '#7e8794' : '#8f99a6', -0.33 + i * 0.11, 0.12, 0, 0.45, 1.05 - Math.abs(i - 3) * 0.12, 1.2 - Math.abs(i - 3) * 0.13)), S(0.12, '#6b7380', 0.42, 0.12, 0, 0.8, 0.8, 1.1), ...eyes(0.5, 0.17, 0.08, 0.025), ...legs(6, '#5a616c', 0.36, -0.3, 0.34, 0.2), C(0.01, 0.015, 0.24, 4, '#5a616c', 0.56, 0.1, 0.12, { rz: -1 }), C(0.01, 0.015, 0.24, 4, '#5a616c', 0.56, 0.1, -0.12, { rz: -1 })],
    wasp: () => [S(0.17, '#2b231d', 0.1, 0.42, 0), ...each(5, i => S(0.17 - i * 0.02, i % 2 ? '#2b231d' : '#ffc52e', -0.1 - i * 0.1, 0.4 - i * 0.025, 0, 0.6, 1, 1)), S(0.13, '#ffc52e', 0.29, 0.42, 0), ...eyes(0.35, 0.46, 0.09, 0.045), S(0.3, '#dcecf2', -0.02, 0.62, 0.26, 0.5, 0.06, 1), S(0.3, '#dcecf2', -0.02, 0.62, -0.26, 0.5, 0.06, 1), C(0, 0.02, 0.12, 4, '#1f1813', -0.6, 0.24, 0, { rz: 1.3 }), ...legs(3, '#2b231d', 0.3, 0, 0.2, 1)],
    spider: () => [S(0.27, '#5a3d4a', -0.2, 0.3, 0, 1.1, 0.95, 1), S(0.17, '#6d4a59', 0.14, 0.27, 0), S(0.1, '#c96a7a', -0.24, 0.52, 0, 1.4, 0.4, 0.8), ...eyes(0.28, 0.32, 0.06, 0.035, '#fff2c9'), ...each(4, i => [1, -1].map(s => [C(0.015, 0.025, 0.42, 4, '#4a313d', 0.1 - i * 0.12 + (1.5 - i) * 0.06, 0.18, s * 0.27, { rx: s * 0.9 }), C(0.008, 0.016, 0.46, 4, '#4a313d', 0.13 - i * 0.12 + (1.5 - i) * 0.14, -0.02, s * 0.5, { rx: s * -0.35 })]).flat())],
    toad: () => [S(0.33, '#7b8a45', -0.05, 0.24, 0, 1.15, 0.8, 1.05), S(0.22, '#8b9b50', 0.25, 0.32, 0, 1, 0.75, 1.15), S(0.2, '#dcd9a0', 0.24, 0.2, 0, 1, 0.6, 1.1), S(0.07, '#8b9b50', 0.28, 0.5, 0.13), S(0.07, '#8b9b50', 0.28, 0.5, -0.13), ...eyes(0.34, 0.52, 0.14, 0.035, '#ffcc3a'), ...[1, -1].map(s => [S(0.15, '#6d7b3c', -0.22, 0.14, s * 0.3, 1.4, 0.8, 0.7), B(0.2, 0.05, 0.14, '#6d7b3c', 0.26, 0, s * 0.26)]).flat(), ...[[-0.1, 0.5, 0.1], [-0.2, 0.44, -0.12], [0.02, 0.49, -0.08]].map(([x, y, z]) => S(0.04, '#5d6a31', x, y, z, 1, 1, 1, 0))],
    hen: () => [S(0.28, '#f6efe2', -0.05, 0.4, 0, 1.2, 0.95, 0.9), S(0.13, '#f6efe2', 0.25, 0.68, 0), C(0.09, 0.15, 0.24, 7, '#f6efe2', 0.21, 0.44), C(0, 0.045, 0.14, 4, '#ffb52e', 0.42, 0.6, 0, { rz: -Math.PI / 2 }), ...[0, 1, 2].map(i => S(0.05, '#dd3a30', 0.18 + i * 0.07, 0.82, 0, 1, 1.2, 0.5, 0)), S(0.045, '#dd3a30', 0.36, 0.56, 0, 0.6, 1.3, 0.8, 0), ...eyes(0.34, 0.71, 0.08, 0.025), C(0, 0.16, 0.3, 5, '#e2d6c0', -0.4, 0.44, 0, { rz: 0.9 }), S(0.2, '#e9dfcc', -0.06, 0.42, 0.22, 1.2, 0.7, 0.3), S(0.2, '#e9dfcc', -0.06, 0.42, -0.22, 1.2, 0.7, 0.3), C(0.018, 0.018, 0.18, 4, '#f0a02e', 0, 0, 0.09), C(0.018, 0.018, 0.18, 4, '#f0a02e', 0, 0, -0.09)],
    dog: () => [B(0.56, 0.22, 0.24, '#c98d52', -0.08, 0.24), ...[[-0.3, 1], [0.14, 1], [-0.3, -1], [0.14, -1]].map(([x, s]) => B(0.07, 0.26, 0.07, '#b87c43', x, 0, s * 0.08)), B(0.24, 0.24, 0.24, '#d39a60', 0.28, 0.42), B(0.16, 0.12, 0.15, '#f0dcc0', 0.44, 0.42), S(0.035, '#241a14', 0.53, 0.52, 0, 1, 1, 1, 0), B(0.05, 0.16, 0.06, '#8d5a2c', 0.24, 0.52, 0.14), B(0.05, 0.16, 0.06, '#8d5a2c', 0.24, 0.52, -0.14), ...eyes(0.4, 0.59, 0.07, 0.022), C(0.02, 0.035, 0.26, 5, '#c98d52', -0.42, 0.38, 0, { rz: 0.8 }), B(0.06, 0.05, 0.26, '#d83a30', 0.17, 0.4)],
    cat: () => [S(0.27, '#e08a35', -0.1, 0.28, 0, 1.35, 0.85, 0.8), S(0.18, '#ea9a48', 0.29, 0.48, 0), C(0, 0.07, 0.14, 4, '#e08a35', 0.27, 0.6, 0.1), C(0, 0.07, 0.14, 4, '#e08a35', 0.27, 0.6, -0.1), S(0.08, '#fff4e2', 0.42, 0.44, 0, 0.8, 0.7, 1.1), ...eyes(0.44, 0.52, 0.07, 0.03, '#55b04a'), ...[[-0.3, 1], [0.14, 1], [-0.3, -1], [0.14, -1]].map(([x, s]) => C(0.04, 0.045, 0.2, 6, '#fff4e2', x, 0, s * 0.11)), ...[-0.24, -0.08, 0.08].map(x => B(0.05, 0.03, 0.34, '#a95d1b', x, 0.48)), C(0.03, 0.04, 0.36, 6, '#e08a35', -0.46, 0.32, 0, { rz: 0.35 })],
    van: () => [B(0.95, 0.42, 0.44, '#f4f4ee', -0.02, 0.1), B(0.2, 0.26, 0.42, '#f4f4ee', 0.5, 0.1), B(0.02, 0.14, 0.36, '#9fd0e0', 0.48, 0.35), B(0.96, 0.07, 0.45, '#e2402e', -0.02, 0.2), ...[[-0.3, 1], [0.35, 1], [-0.3, -1], [0.35, -1]].map(([x, s]) => part(new THREE.CylinderGeometry(0.11, 0.11, 0.08, 10), '#26262a', x, 0.11, s * 0.2, { rx: Math.PI / 2 })), S(0.15, '#2b231d', -0.15, 0.62, 0, 1.2, 0.8, 0.8), S(0.1, '#2b231d', 0.05, 0.62, 0), ring(0.24, 0.03, '#e2402e', -0.06, 0.64, 0, {}), C(0.06, 0.06, 0.24, 8, '#58b368', -0.42, 0.52, 0.1)],
    tank: () => [B(0.86, 0.16, 0.56, '#5f7040', 0, 0.12), B(0.98, 0.16, 0.13, '#3a4229', 0, 0.02, 0.26), B(0.98, 0.16, 0.13, '#3a4229', 0, 0.02, -0.26), C(0.2, 0.26, 0.17, 8, '#6d8049', -0.05, 0.28), part(new THREE.CylinderGeometry(0.035, 0.04, 0.55, 7), '#4d5b35', 0.42, 0.38, 0, { rz: Math.PI / 2 }), S(0.08, '#e9b48b', -0.1, 0.52, 0), S(0.09, '#4d5b35', -0.1, 0.56, 0, 1, 0.7, 1), C(0.008, 0.008, 0.4, 4, '#2c331f', -0.28, 0.4, 0.12), B(0.13, 0.08, 0.01, '#e2402e', -0.22, 0.72, 0.12)],
    anteater: () => [S(0.27, '#7b6a5d', -0.08, 0.34, 0, 1.4, 0.8, 0.75), S(0.13, '#8b7869', 0.28, 0.36, 0, 1.2, 0.9, 0.9), part(new THREE.CylinderGeometry(0.02, 0.08, 0.42, 7), '#8b7869', 0.52, 0.26, 0, { rz: -1.95 }), B(0.4, 0.07, 0.4, '#2e2622', 0, 0.4, 0, { rz: -0.35 }), ...[[-0.3, 1], [0.12, 1], [-0.3, -1], [0.12, -1]].map(([x, s]) => C(0.05, 0.06, 0.26, 6, '#5d4f45', x, 0, s * 0.12)), S(0.24, '#5d4f45', -0.55, 0.34, 0, 1.2, 0.9, 0.3), ...eyes(0.36, 0.41, 0.08, 0.022), S(0.04, '#6b5a4e', 0.24, 0.48, 0.1, 1, 1, 0.5, 0), S(0.04, '#6b5a4e', 0.24, 0.48, -0.1, 1, 1, 0.5, 0)],
    dragon: () => [S(0.26, '#b8322a', -0.1, 0.32, 0, 1.4, 0.95, 0.9), C(0.09, 0.15, 0.36, 7, '#b8322a', 0.24, 0.36, 0, { rz: -0.5 }), S(0.13, '#cc4034', 0.38, 0.72, 0, 1.4, 0.8, 0.9), C(0, 0.03, 0.14, 4, '#ffd98a', 0.28, 0.78, 0.06, { rz: 0.5 }), C(0, 0.03, 0.14, 4, '#ffd98a', 0.28, 0.78, -0.06, { rz: 0.5 }), ...eyes(0.45, 0.77, 0.08, 0.028, '#ffe14d'), ...[1, -1].map(s => [C(0, 0.34, 0.03, 3, '#e8803a', -0.12, 0.62, s * 0.4, { rx: s * -0.5 }), C(0.05, 0.07, 0.2, 6, '#9a2720', 0.1, 0, s * 0.15), C(0.05, 0.07, 0.2, 6, '#9a2720', -0.28, 0, s * 0.15)]).flat(), C(0, 0.13, 0.52, 6, '#b8322a', -0.52, 0.06, 0, { rz: 1.25 }), ...each(5, i => C(0, 0.05, 0.11, 4, '#ffb04a', 0.08 - i * 0.12, 0.54 - Math.abs(i - 1.5) * 0.03)), C(0.09, 0, 0.26, 6, '#ffa22e', 0.66, 0.56, 0, { rz: -1.35 })],
    robot: () => [B(0.4, 0.36, 0.44, '#8f9fae', 0, 0.34), B(0.42, 0.12, 0.3, '#e2402e', 0, 0.46), B(0.26, 0.22, 0.28, '#aebbc7', 0.02, 0.73), B(0.02, 0.07, 0.22, '#58f0d0', 0.155, 0.81), C(0.01, 0.01, 0.16, 4, '#5a6672', 0, 0.95), S(0.035, '#ffcf3f', 0, 1.12, 0, 1, 1, 1, 0), ...[1, -1].map(s => [B(0.13, 0.34, 0.14, '#6d7c8a', 0, 0, s * 0.13), B(0.12, 0.36, 0.1, '#7e8e9c', 0.03, 0.32, s * 0.3), B(0.16, 0.12, 0.13, '#e2402e', 0.05, 0.22, s * 0.3)]).flat()],
    redqueen: () => [S(0.27, '#c22d20', -0.36, 0.3, 0, 1.4, 1, 1), S(0.15, '#d94130', 0.02, 0.3, 0, 1.2, 1, 1), S(0.17, '#c22d20', 0.32, 0.36, 0, 1, 0.95, 1.15), ...eyes(0.42, 0.42, 0.12, 0.035, '#1a0d0a'), C(0, 0.04, 0.2, 4, '#7d1a12', 0.52, 0.2, 0.07, { rz: -1.4 }), C(0, 0.04, 0.2, 4, '#7d1a12', 0.52, 0.2, -0.07, { rz: -1.4 }), ...legs(3, '#8f2016', 0.42, -0.14, 0.18, 1), C(0.12, 0.1, 0.07, 8, '#ffc93a', 0.3, 0.5), ...each(6, (i, a) => C(0, 0.03, 0.09, 4, '#ffc93a', 0.3 + Math.cos(a) * 0.1, 0.56, Math.sin(a) * 0.1))],

    // ---- visitors, one for each place
    guest0: () => [S(0.34, '#e03426', 0, 0.2, 0, 1.1, 0.8, 1), S(0.16, '#241c1a', 0.33, 0.18, 0), B(0.7, 0.02, 0.03, '#241c1a', -0.02, 0.465), ...[[0.1, 0.18], [-0.16, 0.2], [0.1, -0.18], [-0.16, -0.2]].map(([x, z]) => S(0.07, '#241c1a', x, 0.42, z, 1, 0.5, 1, 0)), ...legs(3, '#241c1a', 0.4, -0.2, 0.2, 0.4)],
    guest1: () => [...each(4, i => S(0.24, i % 2 ? '#2b231d' : '#ffc52e', -0.22 + i * 0.14, 0.3, 0, 0.5, 1.1 - Math.abs(i - 1.5) * 0.15, 1.1 - Math.abs(i - 1.5) * 0.15)), S(0.15, '#2b231d', 0.34, 0.3, 0), S(0.22, '#e4f1f5', 0, 0.62, 0.2, 0.7, 0.08, 1.1), S(0.22, '#e4f1f5', 0, 0.62, -0.2, 0.7, 0.08, 1.1)],
    guest2: () => [S(0.2, '#d9b98a', 0.05, 0.08, 0, 2.4, 0.5, 0.8), S(0.27, '#a8623a', -0.1, 0.36, 0, 1, 1, 0.65), ring(0.16, 0.05, '#7d4426', -0.1, 0.36, 0.14, {}), ring(0.16, 0.05, '#7d4426', -0.1, 0.36, -0.14, {}), C(0.012, 0.018, 0.24, 4, '#d9b98a', 0.46, 0.12, 0.06), C(0.012, 0.018, 0.24, 4, '#d9b98a', 0.46, 0.12, -0.06)],
    guest3: () => [S(0.34, '#e23b3b', 0, 0.75, 0, 1, 1.15, 1), C(0.05, 0, 0.06, 6, '#b82a2a', 0, 0.33), C(0.006, 0.006, 0.4, 3, '#ffffff', 0, -0.05), S(0.07, '#ffb3a8', 0.18, 0.92, 0.2, 1, 1.3, 1, 0)],
    guest4: () => [S(0.24, '#2f7fb8', 0.1, 0.4, 0, 1.4, 0.95, 0.85), S(0.16, '#d5f0f8', 0.3, 0.42, 0, 1, 0.9, 1), B(0.55, 0.07, 0.06, '#2f7fb8', -0.42, 0.42), B(0.04, 0.24, 0.03, '#ffcf3f', -0.68, 0.4), B(1.3, 0.02, 0.07, '#333a40', 0.08, 0.68, 0, { ry: 0.5 }), B(1.3, 0.02, 0.07, '#333a40', 0.08, 0.68, 0, { ry: 2.07 }), B(0.5, 0.03, 0.03, '#333a40', 0.08, 0.1, 0.16), B(0.5, 0.03, 0.03, '#333a40', 0.08, 0.1, -0.16)],
    guest5: () => [S(0.34, '#e8b84a', 0, 0.6, 0, 1.7, 0.85, 0.85), B(0.3, 0.1, 0.13, '#7a4a2c', 0, 0.2), B(0.24, 0.02, 0.5, '#c9402f', -0.48, 0.59), B(0.24, 0.5, 0.02, '#c9402f', -0.48, 0.35), S(0.35, '#c9402f', 0, 0.6, 0, 0.3, 0.86, 0.86)],
    guest6: () => [B(0.26, 0.26, 0.3, '#e6c565', 0, 0.35), B(0.2, 0.03, 0.5, '#2f56a0', 0, 0.46, 0.44), B(0.2, 0.03, 0.5, '#2f56a0', 0, 0.46, -0.44), C(0.18, 0.05, 0.08, 9, '#f2f4f5', 0.02, 0.62), C(0.01, 0.01, 0.16, 4, '#d8402e', 0.02, 0.66)],
  };

  function model(id) {
    const g = THREE.mergeGeometries(MODELS[id]());
    g.computeBoundingBox();
    return g;
  }

  return {
    ...Assets.each('crumb-', MODELS, model),
  };
});
