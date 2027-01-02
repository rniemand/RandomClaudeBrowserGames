// Things: twelve machines that flatten cans, from a hand press to the end of the world. { group, and the parts that move }. First made for Can Do. How to use it: ../README.md.
// Needs: scene.js, kits/can-do.js.
Assets.pack('things/can-presses', {
  'can-press': { title: 'Can press, twelve sizes', tags: 'machine press engine', looks: { 'Hand press': [0], 'Two-can press': [1], 'Five-can press': [2], 'Dozen press': [3], 'Party press': [4], 'Hundred press': [5], 'Stack press': [6], 'Thousand press': [7], 'Thunder press': [8], 'Earthquake press': [9], 'Volcano press': [10], 'Everything press': [11] } },
}, () => {
  const { group, worn, steel, DARK, chrome, fix, timber, ANVIL, bolts, sign, hazard, RING, YELLOW, hose, rubber, gauge, lamp, bake } = Assets.kit('can-do');

  // ---- the press ----
  const PRESS_COLORS = [0x39473f, 0x3f4d5a, 0x27476b, 0x2f5a45, 0x8a4a1f, 0x4a4d52, 0x7d2622, 0x2a5d66, 0x34383e, 0x5b4a3a, 0x6b2019, 0x2b2d30];
  function pressModel(level, plates = [1, 2, 5, 12, 35, 100, 300, 1000, 3000, 10000, 35000, 120000][level]) {
    const g = group(), wide = 0.42 + 0.03 * level, frame = worn(PRESS_COLORS[level]), bright = steel(0xc6cacd, 0.45), dark = worn(DARK), bare = chrome();
    // A workbench of planks on angle iron.
    for (let i = 0; i < 4; i++) fix(g, BOX, timber([0xb9a48a, 0xa8947b, 0xc2ad92, 0xb09a80][i]), [0, 0.79, -0.375 + i * 0.25], [wide * 2 + 0.5, 0.09, 0.242]);
    for (const x of [-1, 1]) for (const z of [-0.4, 0.4]) {
      fix(g, BOX, dark, [x * (wide + 0.12), 0.37, z], [0.07, 0.74, 0.07]);
      fix(g, BOX, steel(0x85898c), [x * (wide + 0.12), 0.01, z], [0.15, 0.02, 0.15]);
    }
    for (const z of [-0.4, 0.4]) fix(g, BOX, dark, [0, 0.7, z], [wide * 2 + 0.3, 0.07, 0.04]), fix(g, BOX, dark, [0, 0.2, z], [wide * 2 + 0.3, 0.05, 0.04]);
    fix(g, BOX, timber(0x8d7c68), [0, 0.24, 0], [wide * 2 + 0.2, 0.03, 0.8]);
    // The anvil, the frame and its crown.
    fix(g, BOX, frame, [0, ANVIL - 0.065, 0], [wide * 2 + 0.3, 0.05, 0.86]);
    fix(g, BOX, steel(0x9b9fa3, 0.55), [0, ANVIL - 0.02, 0], [wide * 1.8, 0.04, 0.78]);
    for (const x of [-1, 1]) {
      const px = x * (wide + 0.06);
      fix(g, BOX, frame, [px, 1.38, 0], [0.09, 1.06, 0.26]);
      for (const z of [-0.13, 0.13]) fix(g, BOX, frame, [px, 1.38, z], [0.15, 1.06, 0.035]);
      fix(g, ROD, bare, [x * (wide - 0.05), 1.36, -0.3], [0.026, 0.95, 0.026]);
      bolts(g, [[px - 0.05, 0.93, 0.155], [px + 0.05, 0.93, 0.155], [px - 0.05, 1.8, 0.155], [px + 0.05, 1.8, 0.155]]);
    }
    fix(g, BOX, frame, [0, 1.87, 0], [wide * 2 + 0.3, 0.17, 0.3]);
    fix(g, BOX, frame, [0, 1.965, 0], [wide * 2 + 0.36, 0.03, 0.36]);
    fix(g, BOX, frame, [0, 1.775, 0], [wide * 2 + 0.1, 0.03, 0.36]);
    bolts(g, [-0.8, -0.4, 0.4, 0.8].map(x => [x * wide, 1.87, 0.155]), 0.022);
    const plate = sign([`${plates.toLocaleString('en')} PER PULL`], Math.min(0.5, wide * 0.6), 0.09, '#1d1f21', '#c9ccce');
    plate.position.set(0, 1.87, 0.157);
    g.add(plate);
    const ram = group(g, 0, 1.6, 0);
    fix(ram, ROD, bare, [0, 0.42, 0], [level < 5 ? 0.055 : 0.085, 0.72, level < 5 ? 0.055 : 0.085]);
    fix(ram, ROD, dark, [0, 0.1, 0], [0.12, 0.08, 0.12]);
    fix(ram, BOX, level > 7 ? hazard() : frame, [0, 0.055, 0], [wide * 1.76, 0.07, 0.76]);
    fix(ram, BOX, bright, [0, 0.01, 0], [wide * 1.72, 0.04, 0.72]);
    for (const x of [-1, 1]) fix(ram, ROD, steel(0x85898c), [x * (wide - 0.05), 0.08, -0.3], [0.045, 0.12, 0.045]);
    // What drives it grows with the press.
    const top = group(g, 0, 1.98, 0), sides = make => [-1, 1].forEach(x => make(x * wide * 0.7, x));
    fix(top, ROD, dark, [0, 0.06, 0], [0.13, 0.14, 0.13]);
    if (level > 0) fix(top, ROD, frame, [0, 0.2, 0], [0.09, 0.32, 0.09]), fix(top, ROD, dark, [0, 0.37, 0], [0.1, 0.03, 0.1]);
    if (level > 1 && level < 5) sides(x => {
      // Springs that lift the plate.
      for (let i = 0; i < 6; i++) put(top, RING, steel(0x7d8185), [x, 0.03 + i * 0.045, 0], [0.055], [Math.PI / 2, 0, 0]);
      fix(top, ROD, bare, [x, 0.17, 0], [0.018, 0.36, 0.018]);
    });
    if (level > 2 && level < 7) for (const x of level > 3 ? [-0.36, 0.36] : [0.36]) {
      // Flywheels.
      put(top, RING, frame, [x * wide * 0.9, 0.22, -0.02], [0.2, 0.2, 0.28], [0, Math.PI / 2, 0]);
      fix(top, ROD, dark, [x * wide * 0.9, 0.22, -0.02], [0.04, 0.09, 0.04], [0, 0, Math.PI / 2]);
      for (let i = 0; i < 3; i++) fix(top, BOX, frame, [x * wide * 0.9, 0.22, -0.02], [0.03, 0.38, 0.035], [i * Math.PI / 3, 0, 0]);
    }
    if (level > 4) sides((x, s) => {
      // Oil cylinders.
      fix(top, ROD, level > 8 ? worn(YELLOW) : frame, [x, 0.17, 0], [0.095, 0.34, 0.095]);
      fix(top, ROD, steel(0x85898c), [x, 0.35, 0], [0.105, 0.035, 0.105]);
      fix(top, ROD, steel(0x85898c), [x, 0.02, 0], [0.115, 0.04, 0.115]);
      hose(top, rubber(), [[x, 0.36, 0.02], [x * 0.85, 0.5, 0.03], [x * 0.35, 0.46, 0.06], [s * 0.08, 0.3, 0.05]], 0.016);
    });
    if (level > 5) gauge(top, [wide * 0.34, 0.12, 0.16]);
    if (level > 7) gauge(top, [-wide * 0.34, 0.12, 0.16]);
    if (level > 8) sides(x => { fix(top, ROD, steel(0x9a9ea2), [x * 1.36, 0.16, -0.02], [0.06, 0.5, 0.06]); put(top, BALL, steel(0x9a9ea2), [x * 1.36, 0.41, -0.02], [0.06]); });
    if (level > 9) sides(x => { fix(top, ROD, dark, [x * 0.62, 0.05, 0.1], [0.04, 0.06, 0.04]); fix(top, ROD, lamp(0xff8a1c, 1.6), [x * 0.62, 0.11, 0.1], [0.032, 0.07, 0.032]); });
    if (level > 10) for (const x of [-1, 1]) fix(g, BOX, bright, [x * (wide + 0.145), 1.38, 0], [0.02, 0.9, 0.2]);
    // The lever turns about the side of the frame.
    const lever = group(g, wide + 0.2, 1.45, 0);
    fix(lever, ROD, dark, [0, 0, 0], [0.085, 0.13, 0.085], [0, 0, Math.PI / 2]);
    fix(lever, ROD, bright, [0.03, 0, 0], [0.045, 0.12, 0.045], [0, 0, Math.PI / 2]);
    fix(lever, ROD, bare, [0, 0, 0.45], [0.021, 0.92, 0.021], [Math.PI / 2, 0, 0]);
    fix(lever, ROD, rubber(0x5e1613), [0, 0, 0.93], [0.034, 0.24, 0.034], [Math.PI / 2, 0, 0]);
    put(lever, BALL, rubber(0x5e1613), [0, 0, 1.05], [0.042]);
    const motor = group(g, -wide - 0.3, 1.5, 0);
    fix(motor, ROD, worn(0x3c5a6e), [0, 0, -0.02], [0.16, 0.34, 0.16], [Math.PI / 2, 0, 0]);
    for (let i = 0; i < 12; i++) fix(motor, BOX, worn(0x3c5a6e), [Math.cos(i * Math.PI / 6) * 0.165, Math.sin(i * Math.PI / 6) * 0.165, -0.02], [0.035, 0.008, 0.28], [0, 0, i * Math.PI / 6]);
    fix(motor, BOX, dark, [0, 0.19, -0.02], [0.13, 0.08, 0.14]);
    fix(motor, BOX, dark, [0.12, -0.17, -0.02], [0.3, 0.04, 0.26]);
    const wheel = group(motor, 0, 0, 0.19);
    wheel.rotation.x = Math.PI / 2;
    fix(wheel, ROD, dark, [0, 0, 0], [0.1, 0.05, 0.1]);
    for (const a of [0, 1.05, 2.09]) fix(wheel, BOX, bright, [0, 0.027, 0], [0.17, 0.008, 0.02], [0, a, 0]);
    bake(g);
    return { group: g, ram, lever, motor, wheel, wide };
  }

  return {
    'can-press': pressModel,
  };
});
