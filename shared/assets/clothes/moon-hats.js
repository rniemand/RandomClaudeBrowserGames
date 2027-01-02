// Clothes: funny hats for small heads. First made for Dust Bunnies. How to use it: ../README.md.
// Needs: scene.js, kits/dust-bunnies.js.
Assets.pack('clothes/moon-hats', {
  'moon-hat-chef': { title: 'Hat: chef', tags: 'hat costume' },
  'moon-hat-bow': { title: 'Hat: bow', tags: 'hat costume' },
  'moon-hat-cap': { title: 'Hat: cap', tags: 'hat costume' },
  'moon-hat-mouse': { title: 'Hat: mouse', tags: 'hat costume' },
  'moon-hat-straw': { title: 'Hat: straw', tags: 'hat costume' },
  'moon-hat-pineapple': { title: 'Hat: pineapple', tags: 'hat costume' },
  'moon-hat-snorkel': { title: 'Hat: snorkel', tags: 'hat costume' },
  'moon-hat-duck': { title: 'Hat: duck', tags: 'hat costume' },
  'moon-hat-wizard': { title: 'Hat: wizard', tags: 'hat costume' },
  'moon-hat-unicorn': { title: 'Hat: unicorn', tags: 'hat costume' },
  'moon-hat-chick': { title: 'Hat: chick', tags: 'hat costume' },
  'moon-hat-flowers': { title: 'Hat: flowers', tags: 'hat costume' },
  'moon-hat-party': { title: 'Hat: party', tags: 'hat costume' },
  'moon-hat-crown': { title: 'Hat: crown', tags: 'hat costume' },
}, () => {
  const { INK, group, starShape } = Assets.kit('dust-bunnies');

  // The origin is the top of the head. Ears stand at both sides.
  const HAT = {
    chef(g) { put(g, ROD, paint(0xffffff), [0, 0.12, 0], [0.2, 0.26, 0.2]); for (const [x, z] of [[-0.14, 0], [0.14, 0], [0, 0.13], [0, -0.13]]) put(g, BALL, paint(0xffffff), [x, 0.34, z], [0.17]); put(g, BALL, paint(0xf4f4ff), [0, 0.42, 0], [0.18]); },
    bow(g) { for (const s of [-1, 1]) put(g, SPIKE, paint(0xff4d8d), [s * 0.2, 0.12, 0.08], [0.2, 0.34, 0.12], [0, 0, s * Math.PI / 2]); put(g, BALL, paint(0xffd23f), [0, 0.12, 0.1], [0.1]); },
    cap(g) { put(g, BALL, paint(0x2f7bff), [0, 0, 0], [0.3, 0.24, 0.3]); put(g, BOX, paint(0xffd23f), [0, 0.03, 0.32], [0.36, 0.05, 0.3]); put(g, ROD, paint(INK), [0, 0.28, 0], [0.02, 0.14, 0.02]); const s = group(g, [0, 0.36, 0]); s.name = 'spin'; put(s, BOX, paint(0xff4d5e), [0, 0, 0], [0.62, 0.03, 0.1]); },
    mouse(g) { put(g, BALL, paint(0xb9bfd4), [0, 0.17, 0], [0.2, 0.2, 0.22]); for (const s of [-1, 1]) { put(g, BALL, paint(0xffb3c7), [s * 0.16, 0.36, 0], [0.11, 0.11, 0.05]); put(g, BALL, paint(INK), [s * 0.08, 0.22, 0.19], [0.03]); } put(g, BALL, paint(0xff7aa8), [0, 0.15, 0.23], [0.035]); },
    straw(g) { put(g, ROD, paint(0xf6cf6a), [0, 0.02, 0], [0.55, 0.05, 0.55]); put(g, BALL, paint(0xf6cf6a), [0, 0.05, 0], [0.3, 0.26, 0.3]); put(g, ROD, paint(0xff4d5e), [0, 0.08, 0], [0.31, 0.08, 0.31]); },
    pineapple(g) { put(g, BALL, paint(0xffb52e, { flat: true }), [0, 0.24, 0], [0.24, 0.32, 0.24]); for (let i = 0; i < 5; i++) put(g, SPIKE, paint(0x2f9e44), [Math.sin(i * 1.26) * 0.1, 0.62, Math.cos(i * 1.26) * 0.1], [0.07, 0.32, 0.07], [Math.cos(i * 1.26) * 0.5, 0, -Math.sin(i * 1.26) * 0.5]); },
    snorkel(g) { put(g, BOX, paint(0x23c4b0), [0, -0.27, 0.36], [0.66, 0.3, 0.12]); put(g, BOX, paint(0xbff3ff, { clear: 0.6 }), [0, -0.27, 0.43], [0.54, 0.2, 0.04]); put(g, ROD, paint(0xffd23f), [0.42, 0.05, 0.2], [0.05, 0.8, 0.05]); put(g, ROD, paint(0xff4d5e), [0.42, 0.45, 0.2], [0.06, 0.1, 0.06]); },
    duck(g) { put(g, BALL, paint(0xffdc3a), [0, 0.13, 0], [0.24, 0.17, 0.3]); put(g, BALL, paint(0xffdc3a), [0, 0.38, 0.12], [0.16]); put(g, SPIKE, paint(0xff8a1f), [0, 0.36, 0.32], [0.07, 0.14, 0.05], [Math.PI / 2, 0, 0]); for (const s of [-1, 1]) put(g, BALL, paint(INK), [s * 0.08, 0.43, 0.25], [0.025]); },
    wizard(g) { put(g, ROD, paint(0x5a2fd0), [0, 0.02, 0], [0.46, 0.05, 0.46]); put(g, SPIKE, paint(0x5a2fd0), [0, 0.42, 0], [0.28, 0.85, 0.28]); put(g, starShape, paint(0xffd23f, { glow: 0.4 }), [0, 0.3, 0.22], [0.1]); },
    unicorn(g) { put(g, SPIKE, paint(0xffe08a, { glow: 0.2 }), [0, 0.3, 0.14], [0.1, 0.66, 0.1], [0.25, 0, 0]); [0xff8fc0, 0x8fd3ff, 0xb79bff].forEach((c, i) => put(g, BALL, paint(c), [0, 0.06 - i * 0.1, -0.1 - i * 0.14], [0.15])); },
    chick(g) { put(g, BALL, paint(0xffe14d), [0, 0.22, 0], [0.22]); put(g, ROD, paint(0xffffff, { flat: true }), [0, 0.07, 0], [0.27, 0.2, 0.27]); put(g, SPIKE, paint(0xff8a1f), [0, 0.24, 0.24], [0.05, 0.1, 0.05], [Math.PI / 2, 0, 0]); for (const s of [-1, 1]) put(g, BALL, paint(INK), [s * 0.08, 0.3, 0.19], [0.03]); },
    flowers(g) { [0xff5a8a, 0xffffff, 0xffd23f, 0xb79bff, 0xff8a4d, 0x8fd3ff, 0xff8fc0, 0xffffff].forEach((c, i) => { const a = i * Math.PI / 4; put(g, BALL, paint(c), [Math.sin(a) * 0.32, 0, Math.cos(a) * 0.32], [0.12]); put(g, BALL, paint(0xffb52e), [Math.sin(a) * 0.41, 0.03, Math.cos(a) * 0.41], [0.05]); }); },
    party(g) { put(g, SPIKE, paint(0x23c4b0), [0, 0.3, 0], [0.24, 0.62, 0.24]); put(g, BALL, paint(0xff4d8d), [0, 0.63, 0], [0.1]); [[0, 0.16, 0.19], [0.14, 0.28, 0.08], [-0.12, 0.3, 0.08]].forEach(p => put(g, BALL, paint(0xffd23f), p, [0.05])); },
    crown(g) { put(g, ROD, paint(0xffc928, { glow: 0.25 }), [0, 0.07, 0], [0.3, 0.18, 0.3]); for (let i = 0; i < 6; i++) { const x = Math.sin(i * 1.047) * 0.25, z = Math.cos(i * 1.047) * 0.25; put(g, SPIKE, paint(0xffc928, { glow: 0.25 }), [x, 0.26, z], [0.08, 0.24, 0.08]); put(g, BALL, paint(0xff4d5e), [x, 0.4, z], [0.045]); } },
  };
  const hatModel = id => {
    const g = group(null);
    HAT[id](g);
    return g;
  };

  return {
    ...Assets.each('moon-hat-', HAT, hatModel),
  };
});
