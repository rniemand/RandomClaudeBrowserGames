// Things: what people lose in dough. Lists of parts. First made for Loaf and Order. How to use it: ../README.md.
// Needs: scene.js, kits/loaf-and-order.js.
Assets.pack('things/lost-in-dough', {
  'dough-find-spoon': { title: 'Lost in the dough: spoon', tags: 'find collectable small' },
  'dough-find-button': { title: 'Lost in the dough: button', tags: 'find collectable small' },
  'dough-find-marble': { title: 'Lost in the dough: marble', tags: 'find collectable small' },
  'dough-find-whistle': { title: 'Lost in the dough: whistle', tags: 'find collectable small' },
  'dough-find-sock': { title: 'Lost in the dough: sock', tags: 'find collectable small' },
  'dough-find-spring': { title: 'Lost in the dough: spring', tags: 'find collectable small' },
  'dough-find-comb': { title: 'Lost in the dough: comb', tags: 'find collectable small' },
  'dough-find-shoelace': { title: 'Lost in the dough: shoelace', tags: 'find collectable small' },
  'dough-find-tooth': { title: 'Lost in the dough: tooth', tags: 'find collectable small' },
  'dough-find-glasses': { title: 'Lost in the dough: glasses', tags: 'find collectable small' },
  'dough-find-match': { title: 'Lost in the dough: match', tags: 'find collectable small' },
  'dough-find-signet': { title: 'Lost in the dough: signet', tags: 'find collectable small' },
  'dough-find-letter': { title: 'Lost in the dough: letter', tags: 'find collectable small' },
  'dough-find-thermometer': { title: 'Lost in the dough: thermometer', tags: 'find collectable small' },
  'dough-find-magnet': { title: 'Lost in the dough: magnet', tags: 'find collectable small' },
  'dough-find-locket': { title: 'Lost in the dough: locket', tags: 'find collectable small' },
  'dough-find-kernel': { title: 'Lost in the dough: kernel', tags: 'find collectable small' },
  'dough-find-hanky': { title: 'Lost in the dough: hanky', tags: 'find collectable small' },
  'dough-find-glove': { title: 'Lost in the dough: glove', tags: 'find collectable small' },
  'dough-find-monocle': { title: 'Lost in the dough: monocle', tags: 'find collectable small' },
  'dough-find-watch': { title: 'Lost in the dough: watch', tags: 'find collectable small' },
  'dough-find-bell': { title: 'Lost in the dough: bell', tags: 'find collectable small' },
  'dough-find-compass': { title: 'Lost in the dough: compass', tags: 'find collectable small' },
  'dough-find-crown': { title: 'Lost in the dough: crown', tags: 'find collectable small' },
}, () => {
  const { rod, blob, LIE, ring, dot, INK, WHITE, STEEL, cube, RED, cone, GOLD, lump, face, BLUE } = Assets.kit('loaf-and-order');

  const FIND_SHAPES = {
    spoon: () => [rod(0xb9804a, [0, -0.25, 0], [0.1, 1.3, 0.1]), blob(0xb9804a, [0, 0.6, 0], [0.34, 0.45, 0.12])],
    button: () => [rod(0x4f8ad8, [0, 0, 0], [0.8, 0.2, 0.8], LIE), ring(0x2f5fa0, [0, 0, 0.1], [0.66]), [[-1, -1], [1, 1], [-1, 1], [1, -1]].map(([x, y]) => dot(INK, [x * 0.2, y * 0.2, 0.12], [0.1]))],
    marble: () => [part(BALL, 0x49b8d8, [0, 0, 0], [0.72]), blob(0xffe14a, [0.1, 0.05, 0.5], [0.25, 0.5, 0.25], [0, 0, 0.6]), dot(WHITE, [-0.3, 0.35, 0.56], [0.13])],
    whistle: () => [rod(STEEL, [-0.15, -0.1, 0], [0.48, 0.5, 0.48], LIE), cube(STEEL, [0.4, 0.22, 0], [0.9, 0.32, 0.46]), dot(INK, [-0.15, -0.1, 0.28], [0.2, 0.2, 0.05]), ring(RED, [-0.65, 0.35, 0], [0.22])],
    sock: () => [rod(0xe8573c, [-0.15, 0.3, 0], [0.3, 1, 0.3]), blob(0xe8573c, [0.15, -0.4, 0], [0.6, 0.3, 0.3]), rod(WHITE, [-0.15, 0.68, 0], [0.33, 0.2, 0.33]), dot(WHITE, [0.55, -0.42, 0], [0.24, 0.24, 0.26])],
    spring: () => [0, 1, 2, 3, 4].map(i => ring(STEEL, [0, -0.6 + i * 0.3, 0], [0.45], [1.35, 0.15, 0])),
    comb: () => [cube(0xd9622c, [0, 0.35, 0], [1.5, 0.35, 0.14]), [...Array(8).keys()].map(i => cube(0xd9622c, [-0.66 + i * 0.19, -0.1, 0], [0.08, 0.7, 0.1]))],
    shoelace: () => [ring(0xff5fa0, [-0.35, 0.15, 0], [0.4, 0.3, 0.6], [0, 0, 0.4]), ring(0xff5fa0, [0.35, 0.15, 0], [0.4, 0.3, 0.6], [0, 0, -0.4]), dot(0xe0387e, [0, 0.02, 0.05], [0.17]), [-1, 1].map(s => rod(0xff5fa0, [s * 0.25, -0.45, 0], [0.06, 0.8, 0.06], [0, 0, s * 0.5]))],
    tooth: () => [blob(0xfffbee, [0, 0.2, 0], [0.55, 0.5, 0.4]), [-1, 1].map(s => cone(0xfffbee, [s * 0.27, -0.4, 0], [0.22, 0.8, 0.22], [Math.PI, 0, 0])), dot(GOLD, [0.2, 0.45, 0.3], [0.13])],
    glasses: () => [[-1, 1].map(s => [ring(0x8a3a5a, [s * 0.46, 0, 0], [0.4]), rod(0xbfe6f2, [s * 0.46, 0, 0], [0.37, 0.03, 0.37], LIE)]), cube(0x8a3a5a, [0, 0.08, 0], [0.2, 0.08, 0.08])],
    match: () => [cube(0xe8c48a, [0, -0.15, 0], [0.15, 1.4, 0.15], [0, 0, -0.5]), dot(RED, [0.4, 0.58, 0], [0.19, 0.24, 0.19])],
    signet: () => [ring(GOLD, [0, -0.15, 0], [0.55, 0.55, 0.9]), lump(0xffa8d0, [0, 0.55, 0], [0.34])],
    letter: () => [cube(0xfdf3dc, [0, 0, 0], [1.5, 1, 0.08], [0, 0, 0.1]), cube(0xe5d3ac, [-0.33, 0.24, 0.05], [0.9, 0.05, 0.03], [0, 0, -0.5]), cube(0xe5d3ac, [0.33, 0.3, 0.05], [0.9, 0.05, 0.03], [0, 0, 0.7]), dot(RED, [0, 0.05, 0.08], [0.16])],
    thermometer: () => [rod(0xf2f8fb, [0, 0.2, 0], [0.16, 1.3, 0.16]), rod(RED, [0, 0, 0.1], [0.07, 0.9, 0.1]), part(BALL, RED, [0, -0.6, 0], [0.28])],
    magnet: () => [ring(RED, [0, 0.1, 0], [0.5, 0.55, 1.4]), cube(0xfff8ee, [0, -0.45, 0], [0.7, 0.55, 0.5]), cube(RED, [-0.5, -0.25, 0], [0.22, 0.6, 0.25]), cube(RED, [0.5, -0.25, 0], [0.22, 0.6, 0.25]), [-1, 1].map(s => cube(STEEL, [s * 0.5, -0.65, 0], [0.24, 0.24, 0.27]))],
    locket: () => [blob(GOLD, [0, -0.2, 0], [0.5, 0.56, 0.2]), dot(0xff7fa0, [0, -0.2, 0.17], [0.22, 0.24, 0.08]), ring(GOLD, [0, 0.55, 0], [0.5, 0.35, 0.4])],
    kernel: () => [cone(0xf2a72c, [0, -0.25, 0], [0.5, 0.9, 0.4], [Math.PI, 0, 0]), blob(0xffc83c, [0, 0.25, 0], [0.5, 0.4, 0.4]), face(0.2, 0.36, 0.1)],
    hanky: () => [cube(0xd23f4f, [0, 0, 0], [1.2, 1.2, 0.08], [0, 0, 0.78]), [[0, 0], [0.35, 0.2], [-0.35, 0.2], [0, 0.5], [0.05, -0.45], [-0.3, -0.2], [0.35, -0.2]].map(([x, y]) => dot(WHITE, [x, y, 0.06], [0.09, 0.09, 0.03]))],
    glove: () => [blob(0x58a05a, [0.05, 0.25, 0], [0.45, 0.6, 0.2]), blob(0x58a05a, [-0.48, 0, 0], [0.18, 0.36, 0.17], [0, 0, 0.6]), cube(0xfff1cf, [0.05, -0.5, 0], [0.8, 0.4, 0.36])],
    monocle: () => [ring(GOLD, [-0.1, 0.2, 0], [0.5]), rod(0xcfeef5, [-0.1, 0.2, 0], [0.46, 0.03, 0.46], LIE), [0, 1, 2, 3, 4].map(i => dot(GOLD, [0.35 + i * 0.08, -0.25 - i * 0.16, 0], [0.07]))],
    watch: () => [rod(GOLD, [0, -0.1, 0], [0.66, 0.2, 0.66], LIE), rod(0xfffdf4, [0, -0.1, 0.05], [0.55, 0.16, 0.55], LIE), cube(INK, [0, 0.08, 0.16], [0.07, 0.36, 0.04]), cube(INK, [0.13, -0.1, 0.16], [0.28, 0.07, 0.04]), rod(GOLD, [0, 0.68, 0], [0.1, 0.2, 0.1]), ring(GOLD, [0, 0.85, 0], [0.16])],
    bell: () => [blob(GOLD, [0, -0.1, 0], [0.7, 0.6, 0.7]), rod(0x8a5a30, [0, -0.45, 0], [0.8, 0.2, 0.8]), dot(0xfff1b0, [0, 0.55, 0], [0.13])],
    compass: () => [rod(0xb5763a, [0, 0, 0], [0.78, 0.2, 0.78], LIE), rod(0xfff6dc, [0, 0, 0.04], [0.62, 0.17, 0.62], LIE), cone(RED, [0.14, 0.17, 0.16], [0.12, 0.5, 0.05], [0, 0, -0.7]), cone(BLUE, [-0.14, -0.17, 0.16], [0.12, 0.5, 0.05], [0, 0, 2.44])],
    crown: () => [rod(GOLD, [0, -0.3, 0], [0.72, 0.45, 0.72]), [0, 1, 2, 3, 4, 5].map(i => cone(GOLD, [Math.sin(i * 1.047) * 0.6, 0.15, Math.cos(i * 1.047) * 0.6], [0.2, 0.6, 0.2])), [-1, 0, 1].map(i => dot([RED, BLUE, 0x58a05a][i + 1], [i * 0.4, -0.3, 0.66 - Math.abs(i) * 0.1], [0.12]))],
  };

  return {
    ...Assets.each('dough-find-', FIND_SHAPES),
  };
});
