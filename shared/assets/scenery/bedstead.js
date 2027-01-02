// Scenery: a wooden bed for a game that is played on its covers, and a pillow. The bed is a list of shapes coloured by vertex. First made for Counterpane. How to use it: ../README.md.
// Needs: kits/counterpane.js.
Assets.pack('scenery/bedstead', {
  bedstead: { title: 'Wooden bed with a mattress', tags: 'bed house furniture' },
  'bed-pillow': { title: 'Pillow', tags: 'bed house soft' },
  'heirloom-trim': { title: 'Golden ring with pearls, round a treasure', tags: 'gold' },
}, () => {
  const { slab, tube, ball, hoop, around, flat } = Assets.kit('counterpane');

  function bedstead() {
    const wood = '#6d4530';
    const dark = '#553424';
    return [
      slab(16.4, 1.2, 9.6, '#e8dcc4', 6.6, -1.75, 4), slab(17, 0.7, 9.4, wood, 6.6, -2.4, 4),
      slab(0.4, 2.6, 9.9, wood, 15, -2.4, 4), slab(0.5, 0.25, 10.2, dark, 15, 0.2, 4), slab(0.35, 1.9, 9.9, wood, -1.75, -2.4, 4), slab(0.45, 0.2, 10.2, dark, -1.75, -0.5, 4),
      ...[-0.9, 8.9].flatMap(z => [tube(0.2, 0.24, 3.1, dark, 15, -3, z), ball(0.3, wood, 15, 0.35, z), tube(0.18, 0.22, 2.6, dark, -1.75, -3, z), ball(0.26, wood, -1.75, -0.2, z)]),
    ];
  }
  // Plumped, and pinched at the corners.
  function pillow() {
    const g = new THREE.BoxGeometry(2.2, 0.8, 3.5, 12, 6, 16);
    const at = g.attributes.position;
    for (let i = 0; i < at.count; i++) {
      const [x, zz] = [at.getX(i) / 1.1, at.getZ(i) / 1.75];
      const full = (1 - x ** 4 * 0.75) * (1 - zz ** 4 * 0.75);
      at.setXYZ(i, at.getX(i) * (1 - zz * zz * 0.07), at.getY(i) * full, at.getZ(i) * (1 - x * x * 0.05));
    }
    g.computeVertexNormals();
    const pillow = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: '#fbf1dc' }));
    pillow.castShadow = pillow.receiveShadow = true;
    return pillow;
  }

  return { bedstead, 'bed-pillow': pillow, 'heirloom-trim': () => ({ solid: [hoop(0.4, 0.035, '#ffcf4d', 0, 0.03, 0, flat), ...around(8, a => ball(0.05, '#fff4d0', Math.cos(a) * 0.4, 0.05, Math.sin(a) * 0.4, {}, 7))] }) };
});
