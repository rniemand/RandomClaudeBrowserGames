// Vehicles: small submarines. First made for Undertow. How to use it: ../README.md.
// Needs: scene.js, kits/undertow.js.
Assets.pack('vehicles/submarines', {
  'submarine': { title: 'Submarine', tags: 'boat sea submarine', looks: { Dogfish: ['dogfish'], Cuttle: ['cuttle'], Marigold: ['marigold'] } },
}, () => {
  const { RING, THORN } = Assets.kit('undertow');

  function buildBoat(id) {
    const boat = new THREE.Group();
    const looks = {
      dogfish: { body: 0xb7402c, top: 0xe9dfc4, trim: 0xc79a45, long: 1.05, fat: 0.62 },
      cuttle: { body: 0x2f7f78, top: 0xe4e0cd, trim: 0xd98a3d, long: 0.62, fat: 0.82 },
      marigold: { body: 0xe39b22, top: 0x38434a, trim: 0xe9dfc4, long: 1.3, fat: 0.46 },
    }[id];
    const { long, fat } = looks;
    const body = paint(looks.body);
    const top = paint(looks.top);
    const trim = paint(looks.trim);
    const steel = paint(0x47535a);
    put(boat, new THREE.CapsuleGeometry(fat, long * 2, 10, 24), body, [0, 0, 0], [1], [0, 0, Math.PI / 2]);
    // A second shell, a hair larger, paints the upper half.
    const upper = new THREE.CapsuleGeometry(fat * 1.015, long * 2, 10, 24, 1);
    const lid = put(boat, upper, top, [0, fat * 0.2, 0], [0.86, 1.0, 0.94], [0, 0, Math.PI / 2]);
    lid.renderOrder = 1;
    put(boat, ROD, top, [0.1, fat + 0.18, 0], [0.32, 0.46, 0.26]);
    put(boat, ROD, trim, [0.1, fat + 0.42, 0], [0.36, 0.06, 0.3]);
    put(boat, ROD, steel, [0.2, fat + 0.72, 0], [0.035, 0.6, 0.035]);
    put(boat, BOX, steel, [0.27, fat + 1.0, 0], [0.2, 0.08, 0.08]);
    for (const x of [-long * 0.7, 0, long * 0.7]) {
      put(boat, RING, trim, [x, 0.08, fat * 0.99], [0.17, 0.17, 0.3]);
      put(boat, BALL, paint(0xffd98a, { glow: 0.9 }), [x, 0.08, fat * 0.95], [0.15, 0.15, 0.05]);
    }
    const back = -long - fat;
    for (const turn of [0, Math.PI / 2]) put(boat, BOX, body, [back + 0.12, 0, 0], [0.42, fat * 2.1, 0.06], [turn, 0, 0]);
    const screw = new THREE.Group();
    screw.position.x = back - 0.16;
    boat.add(screw);
    put(screw, BALL, trim, [0, 0, 0], [0.09]);
    for (let i = 0; i < 4; i++) put(screw, BOX, trim, [0, Math.sin((i * Math.PI) / 2) * 0.2, Math.cos((i * Math.PI) / 2) * 0.2], [0.04, i % 2 ? 0.34 : 0.13, i % 2 ? 0.13 : 0.34], [0, i % 2 ? 0.5 : 0, i % 2 ? 0 : 0.5]);
    put(boat, ROD, steel, [long + fat * 0.72, -fat * 0.62, 0], [0.13, 0.26, 0.13], [0, 0, Math.PI / 2]);
    put(boat, BALL, paint(0xfff0b8, { glow: 1 }), [long + fat * 0.72 + 0.14, -fat * 0.62, 0], [0.12]);
    if (id === 'cuttle') for (const z of [0.55, -0.55]) {
      put(boat, ROD, steel, [0.9, -0.5, z], [0.05, 0.9, 0.05], [0, 0, 1.1]);
      put(boat, THORN, trim, [1.42, -0.28, z], [0.12, 0.3, 0.12], [0, 0, -1.2]);
    }
    if (id === 'marigold') for (const z of [0.5, -0.5]) put(boat, new THREE.CapsuleGeometry(0.17, 1.5, 6, 12), paint(0xc8ced0), [-0.2, -0.36, z], [1], [0, 0, Math.PI / 2]);
    boat.userData.lamp = [long + fat * 0.8, -fat * 0.62, 0];
    boat.userData.move = t => { screw.rotation.x = t * 9; };
    return boat;
  }

  return {
    'submarine': buildBoat,
  };
});
