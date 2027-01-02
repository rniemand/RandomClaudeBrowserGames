// Actors: rabbits in spacesuits, big and small. First made for Dust Bunnies. How to use it: ../README.md.
// Needs: scene.js, kits/dust-bunnies.js, clothes/moon-hats.js.
Assets.pack('actors/moon-bunnies', {
  'moon-bunny': { title: 'Moon bunny', tags: 'rabbit astronaut child spacesuit', looks: { White: [0xffffff, 0xffd23f, null], 'Brown, with a bow': [0x9b6b4a, 0xff8fc0, 'bow'], 'Pink, with a crown': [0xff9ecb, 0x59d8a1, 'crown'], 'Blue, as a wizard': [0x8fd3ff, 0xff8a4d, 'wizard'] } },
  'moon-bunny-kit': { title: 'Baby moon bunny with a broom', tags: 'rabbit astronaut child helper', looks: { One: [0], Two: [1], Three: [2], Four: [3] } },
}, () => {
  const { group, INK, CAPSULE, bristles } = Assets.kit('dust-bunnies');
  const hatModel = (id, ...args) => Assets.make('moon-hat-' + Assets.slug(id), ...args);

  // Returns the parts that move. `suit` is the colour of the overalls.
  function bunnyModel(fur, suit, hat) {
    const g = group(null), body = group(g), skin = paint(fur), clothes = paint(suit), dark = paint(INK), pink = paint(0xff9ecb);
    put(body, BALL, clothes, [0, 0.46, 0], [0.3, 0.34, 0.27]);
    put(body, BALL, paint(0xffffff), [0, 0.42, -0.29], [0.13]);
    put(body, BALL, paint(0xffd23f), [0, 0.52, 0.255], [0.06]);
    const feet = [-1, 1].map(s => put(body, BALL, skin, [s * 0.16, 0.1, 0.08], [0.12, 0.1, 0.22]));
    const arms = [-1, 1].map(s => put(body, CAPSULE, skin, [s * 0.27, 0.52, 0.2], [0.075, 0.09, 0.075], [1.25, 0, -s * 0.35]));
    const head = group(body, [0, 0.98, 0.03]);
    put(head, BALL, skin, [0, 0, 0], [0.37, 0.33, 0.34]);
    for (const s of [-1, 1]) {
      put(head, BALL, dark, [s * 0.15, 0.03, 0.31], [0.05, 0.075, 0.035]);
      put(head, BALL, paint(0xffffff), [s * 0.137, 0.06, 0.34], [0.018]);
      put(head, BALL, pink, [s * 0.23, -0.09, 0.26], [0.06, 0.04, 0.03]);
    }
    put(head, BALL, pink, [0, -0.045, 0.34], [0.045, 0.032, 0.03]);
    put(head, BOX, paint(0xffffff), [0, -0.15, 0.32], [0.09, 0.09, 0.03]);
    const ears = [-1, 1].map(s => {
      const e = group(head, [s * 0.2, 0.24, -0.06], [1], [-0.12, 0, -s * 0.24]);
      put(e, CAPSULE, skin, [0, 0.3, 0], [0.095, 0.16, 0.06]);
      put(e, CAPSULE, pink, [0, 0.3, 0.035], [0.05, 0.12, 0.035]);
      return e;
    });
    const hatAt = group(head, [0, 0.3, 0]);
    if (hat) hatAt.add(hatModel(hat));
    return { group: g, body, head, ears, feet, arms, spin: hatAt.getObjectByName('spin') };
  }

  const KIT_SUITS = [0xffd23f, 0xff8fc0, 0x59d8a1, 0x8fd3ff, 0xff8a4d];
  const FURS = [0xffffff, 0xf4b183, 0x9b6b4a, 0x5d6476, 0xff9ecb, 0x8fd3ff, 0xb79bff, 0x9be36b];
  function kitModel(i) {
    const b = bunnyModel(FURS[(i * 3 + 1) % FURS.length], KIT_SUITS[i % 5], null);
    const brush = group(b.body, [0, 0, 0.1]);
    put(brush, ROD, paint(0xc98f4e), [0, 0.42, 0.45], [0.04, 0.8, 0.04], [-0.9, 0, 0]);
    put(brush, BOX, paint(0xff4d5e), [0, 0.2, 0.75], [0.8, 0.14, 0.25]);
    bristles(brush, 0.75, 0.4, 0xffe9b0);
    return b;
  }

  return {
    'moon-bunny': bunnyModel,
    'moon-bunny-kit': kitModel,
  };
});
