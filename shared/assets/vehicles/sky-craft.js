// Vehicles: an airship, a flying whale, and what turns and floats about the buildings of a sky island. One shape each, coloured by vertex. First made for Aloft. How to use it: ../README.md.
// Needs: kits/aloft.js.
Assets.pack('vehicles/sky-craft', {
  'sky-airship': { title: 'Airship', tags: 'vehicle balloon fly' },
  'sky-whale': { title: 'Flying whale', tags: 'animal fly actor' },
  'sky-blades': { title: 'Blades of a windmill', tags: 'mill' },
  'sky-orb': { title: 'Glowing orb', tags: 'magic light' },
  'sky-ring': { title: 'Golden ring', tags: 'magic' },
  'sky-chain-link': { title: 'Link of a chain', tags: 'metal' },
}, () => {
  const { paint, box, ball, LAMP } = Assets.kit('aloft');

  return {
    'sky-airship': () => THREE.mergeGeometries([
      paint(new THREE.IcosahedronGeometry(0.3, 2).scale(1.9, 0.9, 0.9), '#e8664a'),
      paint(new THREE.TorusGeometry(0.262, 0.02, 5, 14).rotateY(Math.PI / 2), '#fff6e6'),
      box(0.34, 0.1, 0.14, 0, -0.42, 0, '#6b4a34'),
      box(0.36, 0.03, 0.1, 0, -0.38, 0, LAMP, 2),
      box(0.16, 0.3, 0.02, -0.5, -0.15, 0, '#fff6e6'),
    ]),
    'sky-whale': () => THREE.mergeGeometries([
      paint(new THREE.IcosahedronGeometry(1, 2).scale(2.4, 0.95, 1.05), '#4d7fa3'),
      paint(new THREE.IcosahedronGeometry(0.92, 2).scale(2.2, 0.8, 1).translate(0.25, -0.22, 0), '#e6eff2'),
      paint(new THREE.ConeGeometry(0.5, 2.2, 6).rotateZ(Math.PI / 2).translate(-2.9, 0.15, 0), '#4d7fa3'),
      box(0.6, 0.08, 2.1, -3.9, 0.15, 0, '#3f6d8f'),
      box(0.7, 0.08, 1.2, 0.5, -0.4, 1.35, '#3f6d8f', 0, 0.5),
      box(0.7, 0.08, 1.2, 0.5, -0.4, -1.35, '#3f6d8f', 0, -0.5),
      ball(0.09, 1.75, 0.12, 0.72, '#10202e'),
      ball(0.09, 1.75, 0.12, -0.72, '#10202e'),
    ]),
    'sky-blades': () => THREE.mergeGeometries([
      ...[0, 1, 2, 3].flatMap(i => [box(0.03, 0.72, 0.03, 0, 0, 0, '#5b4433'), box(0.2, 0.52, 0.015, 0.11, 0.16, 0, '#fffaf0')].map(g => g.rotateZ((i * Math.PI) / 2))),
      ball(0.06, 0, 0, 0, '#e0a52e'),
    ]),
    'sky-orb': () => ball(0.2, 0, 0, 0, '#7fe9ff', -1.6),
    'sky-ring': () => paint(new THREE.TorusGeometry(0.36, 0.025, 5, 24), '#e0a52e', -0.3),
    // Without colours: the paint is the game's.
    'sky-chain-link': () => new THREE.TorusGeometry(0.16, 0.05, 5, 8).scale(1, 1.5, 1),
  };
});
