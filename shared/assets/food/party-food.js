// Food: jellies, a pie and candles. First made for A Million Candles. How to use it: ../README.md.
// Needs: scene.js, kits/a-million-candles.js.
Assets.pack('food/party-food', {
  'jelly-friend': { title: 'Jelly with a face', tags: 'jelly pudding creature', looks: { Pink: [0], Green: [1], Orange: [2] } },
  'custard-pie': { title: 'Custard pie', tags: 'pie cake' },
  'number-candle': { title: 'Number candle', tags: 'digit number candle', looks: { One: [1], Two: [2], Seven: [7], Eight: [8], Zero: [0] } },
  'party-candle': { title: 'Birthday candle', tags: 'candle light' },
}, () => {
  const { group, JELLIES, DOME, eyes, smile, CAPSULE, DARK } = Assets.kit('a-million-candles');

  const jellyModel = k => {
    const g = group(null), c = JELLIES[k % JELLIES.length], body = group(g);
    put(body, DOME, paint(c, { glow: 0.15, clear: 0.82 }), [0, 0, 0], [0.42, 0.62, 0.42]);
    for (let i = 0; i < 6; i++) put(body, BALL, paint(c, { glow: 0.15 }), [Math.sin(i * 1.047) * 0.34, 0.08, Math.cos(i * 1.047) * 0.34], [0.13, 0.1, 0.13]);
    eyes(body, 0.4, 0.31, 0.12);
    smile(body, 0.25, 0.4);
    return { group: g, body };
  };
  const pieModel = () => {
    const g = group(null);
    put(g, ROD, paint(0xd99a4e), [0, 0, 0], [0.42, 0.14, 0.42]);
    put(g, BALL, paint(0xffe88a), [0, 0.07, 0], [0.38, 0.2, 0.38]);
    put(g, BALL, paint(0xe0314f), [0, 0.3, 0], [0.1]);
    return g;
  };
  // A number candle, from the seven bars of a pocket calculator.
  const BARS = ['abcdef', 'bc', 'abged', 'abgcd', 'fgbc', 'afgcd', 'afgedc', 'abc', 'abcdefg', 'abcdfg'];
  const digitModel = digit => {
    const g = group(null), c = paint([0xff4d8d, 0x3fa9f5, 0xffa51f, 0x6a5ae0, 0x2fb37a][digit % 5], { glow: 0.12 });
    const bar = { a: [0, 1.5, 1], b: [0.36, 1.18, 0], c: [0.36, 0.54, 0], d: [0, 0.22, 1], e: [-0.36, 0.54, 0], f: [-0.36, 1.18, 0], g: [0, 0.86, 1] };
    for (const k of BARS[digit]) {
      const [x, y, flat] = bar[k];
      put(g, CAPSULE, c, [x, y, 0], [0.13, 0.165, 0.13], [0, 0, flat ? Math.PI / 2 : 0]);
    }
    const x = digit === 1 || digit === 4 ? 0.36 : 0;
    put(g, ROD, DARK, [x, 1.68, 0], [0.025, 0.16, 0.025]);
    put(g, BALL, paint(0xffc13a, { glow: 1 }), [x, 1.88, 0], [0.09, 0.17, 0.09]);
    return g;
  };
  // One ordinary candle, for pictures and for next year's cake.
  const candleModel = (c = 0xff8fb3) => {
    const g = group(null);
    put(g, ROD, paint(c), [0, 0.5, 0], [0.2, 1, 0.2]);
    put(g, ROD, DARK, [0, 1.06, 0], [0.025, 0.14, 0.025]);
    put(g, BALL, paint(0xffc13a, { glow: 1 }), [0, 1.3, 0], [0.13, 0.24, 0.13]);
    return g;
  };

  return {
    'jelly-friend': jellyModel,
    'custard-pie': pieModel,
    'number-candle': digitModel,
    'party-candle': candleModel,
  };
});
