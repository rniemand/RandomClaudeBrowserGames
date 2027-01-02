// Buildings: narrow town houses whose windows light up, with userData.light(on). First made for Lamplighter. How to use it: ../README.md.
// Needs: scene.js, kits/lamplighter.js.
Assets.pack('buildings/night-town', {
  'town-house': { title: 'Town house with windows that light up', tags: 'house town night', looks: { Hipped: [n => 0], Gabled: [n => 1 % n], Third: [n => 2 % n] } },
}, () => {
  const { HIP } = Assets.kit('lamplighter');

  // A roof one unit wide, high and long, with its ridge along z and its foot at y = 0.
  const GABLE = new THREE.CylinderGeometry(1, 1, 1, 3).rotateX(-Math.PI / 2).translate(0, 0.5, 0).scale(1 / Math.sqrt(3), 1 / 1.5, 1);

  const WALLS = [0xe2b48e, 0xc98a78, 0xb9a3bd, 0xead2a4, 0x93aab0, 0xd99c80];
  const ROOFS = [0x7d3b4c, 0x4b4a75, 0x8f5140, 0x3d5f6c, 0x6b3f63];
  const DARK_WINDOW = paint(0x39375a);
  const LIT_WINDOW = paint(0xffcf6b, { glow: 0.95 });

  // `chance` gives a whole number below its argument.
  function buildHouse(chance = n => Math.floor(Math.random() * n)) {
    const g = new THREE.Group();
    const wall = paint(WALLS[chance(WALLS.length)]);
    const roof = paint(ROOFS[chance(ROOFS.length)], { flat: true });
    const high = 0.5 + chance(4) * 0.06;
    const windows = [];
    const window = (x, y, z, turn = 0) => windows.push(put(g, BOX, DARK_WINDOW, [x, y, z], [0.13, 0.17, 0.03], [0, turn, 0]));
    put(g, BOX, wall, [0, high / 2, 0], [0.8, high, 0.8]);
    if (chance(4) === 0) put(g, HIP, roof, [0, high, 0], [0.92, 0.42, 0.92]);
    else {
      const across = chance(2);
      put(g, GABLE, wall, [0, high - 0.01, 0], [0.8, 0.34, 0.79], [0, across ? Math.PI / 2 : 0, 0]);
      // Two sloping slabs leave the gable end showing.
      const slabs = new THREE.Group();
      slabs.rotation.y = across ? Math.PI / 2 : 0;
      g.add(slabs);
      for (const side of [-1, 1]) put(slabs, BOX, roof, [side * 0.225, high + 0.185, 0], [0.61, 0.06, 0.94], [0, 0, -side * 0.705]);
    }
    put(g, BOX, paint(0x74505a), [chance(2) ? 0.2 : -0.2, high + 0.34, -0.18], [0.12, 0.3, 0.12]);
    const door = chance(3) - 1;
    put(g, BOX, paint(ROOFS[chance(ROOFS.length)]), [door * 0.22, 0.15, 0.4], [0.16, 0.3, 0.03]);
    for (const x of [-0.22, 0, 0.22]) if (Math.abs(x - door * 0.22) > 0.1) window(x, high * 0.62, 0.405);
    for (const x of [-1, 1]) for (const z of [-0.18, 0.18]) window(x * 0.405, high * 0.62, z, Math.PI / 2);
    g.userData.light = on => { for (const w of windows) w.material = on ? LIT_WINDOW : DARK_WINDOW; };
    return g;
  }

  return {
    'town-house': buildHouse,
  };
});
