// Vehicles: ten machines that clear snow, with a child at the wheel. { group, wheels, blade, heap, and more that moves }. First made for Snow Problem. How to use it: ../README.md.
// Needs: basics.js, scene.js, kits/snow-problem.js, actors/snow-kids.js.
Assets.pack('vehicles/snow-machines', {
  'snow-machine': { title: 'Snow machine, ten sizes', tags: 'plow shovel tractor truck pickup loader jet car child driver', looks: { 'Little shovel': [0], 'Push scoop': [1], 'Snow blower': [2], 'Garden tractor': [3], 'Pickup with a plow': [4], 'Town plow': [5], 'Giant loader': [6], 'Highway plow': [7], 'Runway blower': [8], 'Jet plow': [9] } },
}, () => {
  const { steel, group, TYRE, rubber, HUB, fix, bake, COATS, plate, worn, timber, strut, lamp, RING, HEAP, drift, VIEWS, hazard,
    glass } = Assets.kit('snow-problem');
  const kidModel = Assets.maker('snow-kid');

  // A wheel with its tread. It rolls about x.
  function wheel(parent, x, z, r, wide, rim = steel(0xb9bec3)) {
    const g = group(parent, x, r, z);
    put(g, TYRE, rubber(), [0, 0, 0], [wide, r, r]);
    put(g, HUB, rim, [0, 0, 0], [wide, r, r]);
    for (let i = 0; i < 16; i++) {
      const a = i / 16 * Math.PI * 2;
      fix(g, BOX, rubber(0x232427), [(i % 2 - 0.5) * wide * 0.45, Math.cos(a) * r * 0.985, Math.sin(a) * r * 0.985], [wide * 0.5, r * 0.06, r * 0.13], [a, 0, 0]);
    }
    bake(g);
    g.r = r;
    return g;
  }

  // Makes the machine with this number: { group, blade, heap, hide (not drawn from within), wheels, spin, kid, high }.
  // `blade` is in the middle of the snow it takes. `high` is the height of the blade.
  const SIZES = [[0.55, 0.95], [0.85, 1.05], [1.25, 1.35], [1.8, 1.9], [3, 3.6], [4.2, 4.9], [6.5, 5.2], [9, 6.4], [15, 8], [20, 9]].map(([w, ahead]) => ({ w, ahead }));
  function toolModel(n, coat = COATS[0], size = SIZES[n]) {
    const { w, ahead } = size, g = group(), out = { group: g, size, wheels: [], spin: [], hide: group(g) }, body = group(g), blade = out.blade = group(g, 0, 0, -ahead), fixed = group(blade);
    const edge = (color, high, bend) => {
      out.high = high;
      put(fixed, plate(w, high, bend), worn(color, 0.42), [0, 0.01, high * 0.34]);
      fix(fixed, BOX, steel(0x6d7378), [0, high * 0.05, high * 0.14], [w, high * 0.1, 0.02 + high * 0.02]);
    };
    const handle = timber(0xb98d5a);
    if (n === 0) {
      edge(0xb5342c, 0.3, 0.3);
      strut(body, handle, [0, 0.1, -0.82], [0, 0.86, -0.3], 0.016);
      strut(body, worn(0xb5342c), [0, 0.12, -0.84], [0, 0.26, -0.72], 0.024);
      for (const s of [-1, 1]) strut(body, rubber(0x26282c), [0, 0.84, -0.315], [s * 0.06, 0.93, -0.25], 0.011);
      strut(body, rubber(0x26282c), [-0.06, 0.93, -0.25], [0.06, 0.93, -0.25], 0.015);
      out.kid = kidModel(coat, [[-0.02, 0.56, -0.5], [0.0, 0.93, -0.25]]);
    } else if (n === 1) {
      edge(0x2c5f94, 0.42, 0.42);
      for (const s of [-1, 1]) fix(fixed, BOX, worn(0x2c5f94), [s * w / 2, 0.15, -0.06], [0.02, 0.3, 0.4]);
      for (const s of [-1, 1]) strut(body, steel(), [s * 0.3, 0.16, -0.94], [s * 0.24, 0.88, -0.34], 0.015);
      strut(body, steel(), [-0.28, 0.45, -0.7], [0.28, 0.45, -0.7], 0.012);
      strut(body, rubber(0x26282c), [-0.25, 0.88, -0.34], [0.25, 0.88, -0.34], 0.02);
      out.kid = kidModel(coat, [[-0.19, 0.89, -0.34], [0.19, 0.89, -0.34]]);
    } else if (n === 2) {
      const red = worn(0xc4511f);
      out.high = 0.5;
      // The mouth, with an auger turning in it.
      put(fixed, plate(w, 0.56, 0.45), red, [0, 0.01, 0.3]);
      for (const s of [-1, 1]) fix(fixed, BOX, red, [s * w / 2, 0.27, -0.02], [0.025, 0.54, 0.5]);
      const auger = group(blade, 0, 0.2, 0.02);
      strut(auger, steel(), [-w / 2, 0, 0], [w / 2, 0, 0], 0.03);
      for (let i = 0; i < 18; i++) fix(auger, BOX, worn(0x2b2d31), [(i / 17 - 0.5) * w * 0.94, Math.cos(i * 0.75) * 0.1, Math.sin(i * 0.75) * 0.1], [0.045, 0.17, 0.05], [i * 0.75, 0, 0]);
      out.spin.push(bake(auger));
      fix(body, BOX, red, [0, 0.42, -0.78], [0.5, 0.34, 0.5]);
      fix(body, BOX, worn(0x24272b), [0, 0.66, -0.74], [0.4, 0.2, 0.36]);
      fix(body, ROD, steel(), [0.15, 0.8, -0.7], [0.045, 0.14, 0.045]);
      strut(body, red, [-0.06, 0.6, -1.06], [-0.1, 1.02, -1.1], 0.075);
      fix(body, BOX, red, [-0.14, 1.07, -1.13], [0.15, 0.1, 0.22], [0.5, 0.4, 0]);
      for (const s of [-1, 1]) {
        strut(body, steel(0x3a3d42), [s * 0.22, 0.5, -0.6], [s * 0.25, 0.9, -0.34], 0.016);
        strut(body, rubber(0x26282c), [s * 0.25, 0.9, -0.4], [s * 0.25, 0.9, -0.24], 0.022);
        out.wheels.push(wheel(g, s * 0.3, -0.62, 0.21, 0.13));
      }
      strut(body, steel(0x3a3d42), [-0.25, 0.84, -0.4], [0.25, 0.84, -0.4], 0.013);
      fix(body, BOX, worn(0x24272b), [0, 0.86, -0.42], [0.34, 0.03, 0.1], [0.5, 0, 0]);
      out.kid = kidModel(coat, [[-0.25, 0.92, -0.32], [0.25, 0.92, -0.32]]);
    } else if (n === 3) {
      const green = worn(0x3f6b34);
      edge(0xd0a021, 0.55, 0.34);
      fix(body, BOX, green, [0, 0.72, -0.72], [0.62, 0.42, 1]);
      fix(body, BOX, worn(0x24272b), [0, 0.68, -1.235], [0.5, 0.28, 0.04]);
      for (const s of [-1, 1]) {
        put(body, BALL, lamp(0xfff0cf), [s * 0.2, 0.82, -1.24], [0.055, 0.055, 0.03]);
        fix(body, BOX, green, [s * 0.5, 0.86, 0.34], [0.28, 0.06, 0.95]);
        strut(body, steel(0x4b4f55), [s * 0.3, 0.3, -1.9 + 0.2], [s * 0.3, 0.42, -0.7], 0.035);
        out.wheels.push(wheel(g, s * 0.5, 0.35, 0.44, 0.27, worn(0xd0a021)), wheel(g, s * 0.42, -0.85, 0.27, 0.18, worn(0xd0a021)));
      }
      fix(body, BOX, green, [0, 0.52, 0.2], [0.62, 0.2, 1]);
      fix(body, BOX, rubber(0xb58a1d), [0, 0.72, 0.36], [0.46, 0.1, 0.42]);
      fix(body, BOX, rubber(0xb58a1d), [0, 0.95, 0.6], [0.46, 0.4, 0.09], [0.15, 0, 0]);
      strut(body, steel(0x3a3d42), [0, 0.85, -0.2], [0, 1.05, -0.08], 0.018);
      put(body, RING, rubber(), [0, 1.06, -0.07], [0.17, 0.17, 0.17], [1.1, 0, 0]);
      const kid = out.kid = kidModel(coat, [[-0.15, 0.76, -0.38], [0.15, 0.76, -0.38]], true);
      kid.group.position.set(0, 0.28, 0.32);
    } else {
      truck(n, out, body, fixed, edge);
    }
    bake(body);
    bake(fixed);
    bake(out.hide);
    if (out.kid) g.add(out.kid.group);
    out.heap = put(blade, HEAP, drift(), [0, 0, -out.high * 0.1]);
    return out;
  }
  // The big ones: bonnet, cab, back, wheels and the arms of the blade.
  function truck(n, out, body, fixed, edge) {
    const g = out.group, { w, ahead } = out.size, { hide } = out, dark = worn(0x24272b), [eye, seat] = VIEWS[n];
    const look = {
      4: { color: 0x8f2a26, wide: 1.95, r: 0.42, front: -2.35, back: 2.5, deck: 0.55, hood: 1.18, roof: 1.95, blade: [0xd0a021, 0.95] },
      5: { color: 0xc96a1c, wide: 2.4, r: 0.55, front: -3.3, back: 3.6, deck: 0.8, hood: 1.85, roof: 3, blade: [0xc96a1c, 1.25] },
      6: { color: 0xc99a1e, wide: 2.9, r: 1, front: -2.6, back: 3, deck: 1.3, hood: 1.9, roof: 4.3, blade: [0x2c5f94, 1.8] },
      7: { color: 0xc9571a, wide: 2.7, r: 0.6, front: -4.2, back: 4.8, deck: 0.9, hood: 2.25, roof: 3.6, blade: [0xd0a021, 1.7] },
      8: { color: 0xc99a1e, wide: 3.6, r: 0.9, front: -5, back: 6, deck: 1.2, hood: 2.9, roof: 4.9, blade: [0xc99a1e, 2.2] },
      9: { color: 0xa8261f, wide: 4, r: 1, front: -5.4, back: 6.6, deck: 1.3, hood: 3.1, roof: 5.5, blade: [0xa8261f, 2.6] },
    }[n], { color, wide, r, front, back, deck, hood, roof } = look, paintwork = worn(color, 0.36), cabBack = seat + 0.75 + n * 0.05, cabFront = seat - 0.95 - n * 0.06;
    edge(...look.blade, 0.32);
    // The edge of the blade is striped, so that it is seen at night.
    for (const s of [-1, 1]) fix(fixed, BOX, hazard(), [s * (w / 2 - 0.1), out.high * 0.62, out.high * 0.1], [0.2, out.high * 0.75, 0.06]);
    fix(body, BOX, dark, [0, deck, (front + back) / 2], [wide * 0.45, 0.22 + n * 0.02, back - front]);
    for (const s of [-1, 1]) strut(body, steel(0x50555b), [s * wide * 0.28, deck * 0.8, front + 0.3], [s * Math.min(w * 0.25, wide * 0.5), out.high * 0.45, -ahead + out.high * 0.36], 0.05 + n * 0.012);
    const hoodLong = cabFront - front;
    fix(body, BOX, paintwork, [0, (deck + hood) / 2, front + hoodLong / 2], [wide * (n === 6 ? 0.62 : 0.84), hood - deck, hoodLong]);
    if (n !== 6) for (const s of [-1, 1]) fix(body, BOX, paintwork, [s * wide * 0.43, r * 1.75 + 0.14, front + r * 1.5], [wide * 0.16, 0.12, r * 2.7]);
    fix(body, BOX, dark, [0, (deck + hood) / 2 - 0.04, front - 0.02], [wide * 0.5, (hood - deck) * 0.6, 0.08]);
    for (const s of [-1, 1]) {
      put(body, BALL, lamp(0xfff0cf), [s * wide * 0.33, (deck + hood) / 2, front - 0.04], [0.1 + n * 0.008, 0.1 + n * 0.008, 0.05]);
      strut(body, dark, [s * wide * 0.44, hood, cabFront], [s * wide * 0.62, hood + 0.25, cabFront - 0.1], 0.02);
      fix(body, BOX, dark, [s * wide * 0.64, hood + 0.4, cabFront - 0.1], [0.14, 0.38, 0.08]);
    }
    // What the driver sees: the dash and the wheel.
    fix(body, BOX, dark, [0, eye - 0.62, cabFront + 0.05], [wide * 0.86, 0.16, 0.3]);
    put(body, RING, rubber(), [0, eye - 0.55, cabFront + 0.38], [0.2], [1.05, 0, 0]);
    strut(body, dark, [0, eye - 0.75, cabFront + 0.2], [0, eye - 0.56, cabFront + 0.37], 0.03);
    // The cab is not drawn when one sits in it.
    const mid = (cabFront + cabBack) / 2, long = cabBack - cabFront;
    fix(hide, BOX, paintwork, [0, mix(deck, hood, 0.5), mid], [wide * 0.9, hood - deck, long]);
    fix(hide, BOX, glass(), [0, mix(hood, roof, 0.45), mid], [wide * 0.84, (roof - hood) * 0.92, long * 0.95]);
    fix(hide, BOX, paintwork, [0, roof, mid], [wide * 0.9, 0.12, long * 1.05]);
    fix(hide, BOX, drift(), [0, roof + 0.1, mid], [wide * 0.8, 0.1, long * 0.9]);
    for (const s of [-1, 1]) for (const z of [cabFront + 0.06, cabBack - 0.06]) fix(hide, BOX, paintwork, [s * wide * 0.42, mix(hood, roof, 0.5), z], [0.1, roof - hood, 0.1]);
    const axles = n === 6 ? [front + 0.9, back - 1] : n < 6 ? [front + r * 1.5, back - r * 2] : [front + r * 1.5, back - r * 3.6, back - r * 1.3];
    for (const z of axles) for (const s of [-1, 1]) out.wheels.push(wheel(g, s * (wide / 2 - r * 0.2), z, n === 6 ? 1 : r, r * (n === 6 ? 0.75 : 0.62)));
    // What is behind the cab.
    const rear = back - cabBack, rearMid = (back + cabBack) / 2;
    if (n === 4) {
      for (const s of [-1, 1]) fix(hide, BOX, paintwork, [s * wide * 0.43, 0.95, rearMid], [0.12, 0.55, rear]);
      fix(hide, BOX, paintwork, [0, 0.95, back], [wide * 0.9, 0.55, 0.08]);
      fix(hide, BOX, drift(), [0, 0.95, rearMid], [wide * 0.76, 0.3, rear * 0.95]);
    } else if (n === 6) {
      fix(hide, BOX, paintwork, [0, 1.95, rearMid + 0.1], [wide * 0.6, 1.2, rear]);
      fix(hide, ROD, steel(), [0.5, 2.9, rearMid], [0.09, 0.9, 0.09]);
    } else if (n === 9) {
      // The jet engine, blowing out over the cab.
      fix(hide, BOX, dark, [0, deck + 0.4, rearMid], [wide * 0.85, 0.5, rear]);
      const jet = group(hide, 0, deck + 2.1, rearMid);
      put(jet, lathe([[0.9, -2.4], [1.25, -2.1], [1.35, -0.8], [1.2, 1.2], [0.85, 2.3], [0.78, 2.35], [0.7, 1.6], [0, 1.5]], 26).rotateX(-Math.PI / 2), steel(0xc3c8cc));
      put(jet, ROD, lamp(0xff7a2a, 2), [0, 0, -1.7], [0.7, 0.1, 0.7], [Math.PI / 2, 0, 0]);
      for (const z of [-1, 1]) fix(jet, BOX, dark, [0, -1.25, z], [1.6, 0.9, 0.3]);
    } else {
      // A hopper full of salt.
      const tall = roof * 0.86 - deck;
      fix(hide, BOX, n === 8 ? paintwork : worn(0x8d9399), [0, deck + 0.15 + tall / 2, rearMid + 0.1], [wide * 0.92, tall, rear * 0.96]);
      for (let i = 0; i < 5; i++) for (const s of [-1, 1]) fix(hide, BOX, dark, [s * wide * 0.465, deck + 0.15 + tall / 2, cabBack + 0.3 + i * rear * 0.22], [0.06, tall, 0.1]);
      fix(hide, BOX, drift(), [0, deck + tall + 0.2, rearMid + 0.1], [wide * 0.8, 0.25, rear * 0.86]);
    }
    fix(hide, BOX, hazard(), [0, deck + 0.05, back + 0.12], [wide * 0.9, 0.22, 0.06]);
    for (const s of [-1, 1]) fix(hide, BOX, lamp(0xc4231c, 0.9), [s * wide * 0.36, deck + 0.3, back + 0.12], [0.2, 0.12, 0.06]);
    if (n > 4) {
      const light = out.beacon = group(g, 0, roof + 0.25, mid);
      put(light, ROD, lamp(0xff8c1a, 2.4), [0, 0, 0], [0.14, 0.2, 0.14]);
    }
    if (n === 7) {
      // The wing.
      fix(fixed, BOX, worn(0xd0a021), [w * 0.43, 0.8, 1.9], [0.1, 1.4, 4], [0, 0.35, 0]);
    }
    if (n >= 8) {
      // Rotors in the blade, and the chutes they blow through.
      const drum = group(out.blade, 0, out.high * 0.4, -0.1);
      strut(drum, steel(0x6d7378), [-w * 0.48, 0, 0], [w * 0.48, 0, 0], 0.2);
      for (let i = 0; i < 46; i++) fix(drum, BOX, worn(0x2b2d31), [(i / 45 - 0.5) * w * 0.95, Math.cos(i * 0.7) * 0.5, Math.sin(i * 0.7) * 0.5], [0.2, 0.7, 0.16], [i * 0.7, 0, 0]);
      out.spin.push(bake(drum));
      for (const s of [-1, 1]) strut(fixed, paintwork, [s * w * 0.2, out.high * 0.8, 0.5], [s * w * 0.22, out.high * 1.6, 0.35], 0.4);
    }
  }

  return {
    'snow-machine': toolModel,
  };
});
