// Vehicles: a yellow school bus, 9.4 long, with its nose towards +x. First made for Fare Fight. How to use it: ../README.md.
// Needs: scene.js, kits/fare-fight.js.
Assets.pack('vehicles/school-bus', {
  'school-bus': { title: 'School bus', tags: 'bus car' },
  'school-bus-wheel': { title: 'Wheel of the school bus', tags: 'wheel bus' },
}, () => {
  const { cube, ball, INK, STEEL, rod, WINDOWS, RED, LIE, OCT, merge } = Assets.kit('fare-fight');

  function busShape() {
    const Y = 0xffb70f, D = 0xe59a06, parts = [];
    parts.push(cube(Y, [-0.95, 1.35, 0], [7.4, 1.75, 2.7]), cube(Y, [-0.95, 2.28, 0], [7.3, 0.2, 2.5]), cube(0xfff4d6, [-0.95, 2.4, 0], [7, 0.1, 2.2]), cube(D, [-0.95, 0.5, 0], [7.42, 0.18, 2.74]));
    // Nose, windscreen and grille.
    parts.push(cube(Y, [3.4, 0.98, 0], [1.7, 0.95, 2.1]), ball(Y, [4.1, 1.05, 0], [0.5, 0.45, 1.02]), cube(INK, [4.5, 0.85, 0], [0.12, 0.5, 1.1]), [0.7, 0.85, 1].map(y => cube(STEEL, [4.56, y, 0], [0.04, 0.05, 1])), cube(INK, [4.52, 0.42, 0], [0.24, 0.22, 2.5]), cube(INK, [-4.68, 0.42, 0], [0.16, 0.22, 2.6]));
    parts.push([-1, 1].map(s => [part(BALL, 0xfff6cc, [4.42, 0.92, s * 0.8], [0.12, 0.17, 0.17]), cube(D, [3.35, 0.72, s * 1.08], [1.2, 0.5, 0.36]), rod(INK, [2.95, 1.75, s * 1.5], [0.02, 0.4, 0.02], [s * -0.7, 0, 0]), cube(INK, [2.98, 1.92, s * 1.65], [0.06, 0.32, 0.2])]));
    parts.push(cube(0x24384a, [2.77, 1.75, 0], [0.06, 0.72, 2.3]), cube(0x7fb4d0, [2.8, 1.85, -0.5], [0.04, 0.4, 0.5], [0.3, 0, 0]));
    // Black lines and windows along both sides, with panes for the children to look out of.
    parts.push([-1, 1].map(s => [[0.82, 1.18].map(y => cube(INK, [-0.95, y, s * 1.355], [7.36, 0.07, 0.03])), WINDOWS.map(x => (s > 0 && x > 1.7 ? [] : cube(0x2a4256, [x, 1.72, s * 1.355], [0.92, 0.62, 0.03])))]));
    parts.push(cube(0x24384a, [1.95, 1.35, 1.36], [0.85, 1.45, 0.04]), cube(Y, [1.95, 1.35, 1.38], [0.06, 1.45, 0.04]), cube(0x24384a, [-4.66, 1.7, 0], [0.04, 0.6, 1.9]));
    // Lamps on the roof, and the hatch.
    parts.push([-1, 1].flatMap(s => [2.4, -4.3].map(x => [ball(RED, [x, 2.42, s * 0.95], [0.14, 0.13, 0.14]), ball(0xffa01f, [x, 2.42, s * 0.6], [0.12, 0.11, 0.12])])), cube(0xd9ccb0, [0.8, 2.47, 0], [0.8, 0.07, 0.8]));
    // The stop sign on its arm, on the far side.
    parts.push(rod(INK, [1.4, 1.1, -1.5], [0.03, 0.4, 0.03], LIE), part(OCT, RED, [1.4, 1.1, -1.75], [0.28, 0.05, 0.28], [Math.PI / 2, 0.393, Math.PI / 2]));
    return merge(parts);
  }
  const wheelShape = () => merge([part(new THREE.CylinderGeometry(1, 1, 1, 20), 0x26262b, [0, 0, 0], [0.5, 0.34, 0.5], LIE), rod(0xd6dde2, [0, 0, 0.02], [0.27, 0.36, 0.27], LIE), rod(0x59636d, [0, 0, 0.05], [0.1, 0.36, 0.1], LIE)]);

  return {
    'school-bus': busShape,
    'school-bus-wheel': wheelShape,
  };
});
