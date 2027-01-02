// Nature: what one passes on the way down: a wreck, sponges, a smoking vent and weed. First made for Undertow. How to use it: ../README.md.
// Needs: scene.js, kits/undertow.js.
Assets.pack('nature/sea-bed', {
  'sunken-ship': { title: 'Sunken ship on its side', tags: 'wreck sea vehicle' },
  'sea-sponge': { title: 'Sponge', tags: 'sea plant', looks: { Red: [0xb8674e], Yellow: [0xc0a04f] } },
  'sea-vent': { title: 'Vent that glows. { group, glow }', tags: 'sea fire', looks: { Low: [3], High: [7, 0xffb14a] } },
  'sea-weed': { title: 'Weed. `userData.sway(t, bend, speed)` moves it', tags: 'sea plant', looks: { Green: [0x47743f, 5], Yellow: [0x7a7f35, 8] } },
}, () => {
  const { chain } = Assets.kit('undertow');

  function ship() {
    const ship = new THREE.Group();
    const hull = paint(0x4b4038, { flat: true });
    put(ship, new THREE.CapsuleGeometry(1.5, 7, 4, 8), hull, [0, 0, 0], [0.8, 1, 0.75], [0, 0, Math.PI / 2]);
    for (const x of [-2.4, 0.4, 3]) { put(ship, ROD, hull, [x, 2.7, 0], [0.11, 4, 0.11]); put(ship, ROD, hull, [x, 3.4, 0], [0.07, 2.2, 0.07], [Math.PI / 2, 0, 0]); }
    return ship;
  }
  const sponge = color => put(new THREE.Group(), new THREE.CylinderGeometry(0.4, 0.16, 1.1, 9, 1, true), paint(color, { flat: true }), [0, 0, 0]);
  // It stands on the ground. `glow` is the mouth at its top.
  function vent(high, color = 0xff7a33) {
    const g = new THREE.Group();
    put(g, new THREE.CylinderGeometry(0.35, 1.0, high, 7), paint(0x2c3036, { flat: true }), [0, high / 2, 0]);
    return { group: g, glow: put(g, BALL, paint(color, { glow: 1.3 }), [0, high + 0.05, 0], [0.3, 0.12, 0.3]) };
  }
  function weed(color, joints) {
    const g = new THREE.Group();
    g.userData.sway = chain(g, [0, 0, 0], { joints, radius: 0.16, length: 0.62, color, turn: [Math.PI, 0, 0] });
    return g;
  }

  return { 'sunken-ship': ship, 'sea-sponge': sponge, 'sea-vent': vent, 'sea-weed': weed };
});
