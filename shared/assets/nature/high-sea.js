// Nature: life on a wide sea about a city: boats, gulls, rocks, walkers and a shining manta. One shape each, coloured by vertex. First made for High and Dry. How to use it: ../README.md.
// Needs: scene.js, kits/high-and-dry.js.
Assets.pack('nature/high-sea', {
  'sea-sailboat': { title: 'Sailing boat', tags: 'vehicle ship sail' },
  'sea-gull': { title: 'Gull with wings out', tags: 'animal bird fly' },
  'sea-walker': { title: 'Little walker, to be tinted', tags: 'person actor crowd' },
  'sea-rocks': { title: 'Rocks far out, with moss', tags: 'stone terrain' },
  'sea-manta': { title: 'Manta that shines. Its edges are for the game to beat', tags: 'animal fish glow actor' },
}, () => {
  const { STONE, ROOF, WOOD, LAMP, BLOB, TAPER, CONE, bit, join } = Assets.kit('high-and-dry');

  function manta() {
    const g = new THREE.PlaneGeometry(2, 2, 12, 6).rotateX(-Math.PI / 2);
    const p = g.attributes.position;
    const colors = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      const [x, z] = [p.getX(i), p.getZ(i)];
      const out = Math.abs(x);
      p.setZ(i, z * (0.75 - 0.68 * out ** 1.4) + out * 0.42 - (z > 0.9 ? 0.2 : 0));
      const spot2 = Math.sin(x * 9) * Math.sin(z * 8) > 0.35;
      colors.set(spot2 ? [0.9, 2.6, 2.8] : [0.05 + 0.1 * out, 0.32 + 0.5 * out, 0.62 + 0.6 * out], i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const body = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, transparent: true }));
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.05, 2.2, 5).rotateX(Math.PI / 2).translate(0, 0, 1.6), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.2, 0.9, 1.2) }));
    body.add(tail);
    return body;
  }

  return {
    'sea-sailboat': () => join([bit(BLOB, WOOD, [0, 0.1, 0], [0.36, 0.24, 1]), bit(BOX, STONE, [0, 0.3, 0], [0.4, 0.06, 1.3]), bit(BOX, WOOD, [0, 1.1, 0.1], [0.06, 1.8, 0.06]), bit(CONE, 0xffffff, [0, 1.25, -0.28], [0.04, 1.5, 0.7]), bit(CONE, ROOF, [0, 1.05, 0.5], [0.04, 1.1, 0.42]), bit(BLOB, LAMP, [0, 0.55, -0.8], [0.09], undefined, 3)]),
    'sea-gull': () => join([bit(BLOB, 0xffffff, [0, 0, 0], [0.07, 0.06, 0.24]), bit(BOX, 0xffffff, [0, 0.02, 0], [0.95, 0.025, 0.15]), bit(BOX, 0x6d7488, [0.5, 0.02, 0], [0.13, 0.025, 0.1]), bit(BOX, 0x6d7488, [-0.5, 0.02, 0], [0.13, 0.025, 0.1])]),
    'sea-walker': () => join([bit(TAPER, 0xffffff, [0, 0.17, 0], [0.1, 0.34, 0.1]), bit(BLOB, 0xe8b48a, [0, 0.42, 0], [0.08])]),
    'sea-rocks': () => join([bit(TAPER, 0xffffff, [0, 0.6, 0], [0.62, 2.1, 0.55]), bit(TAPER, 0xe6e6ee, [0.62, 0.2, 0.25], [0.45, 1.2, 0.4], [0, 0.5, 0.08]), bit(TAPER, 0xf4f4fa, [-0.55, 0.3, -0.25], [0.36, 1.7, 0.4], [0.06, 0.4, 0.1]), bit(BLOB, 0xf4ffdc, [0, 1.64, 0], [0.5, 0.16, 0.44]), bit(BLOB, 0xeaf8d0, [0.58, 0.82, 0.25], [0.36, 0.12, 0.32]), bit(BLOB, 0xf4ffdc, [-0.64, 1.14, -0.2], [0.28, 0.12, 0.3])]),
    'sea-manta': manta,
  };
});
