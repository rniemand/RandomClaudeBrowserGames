// Clothes: hats and a scarf for a beetle. They stand on y = 0, the top of a head 0.2 wide, and face +z. The scarf goes round a neck at y = 0. First made for Undergrowth. How to use it: ../README.md.
// Needs: basics.js, scene.js.
Assets.pack('clothes/beetle-hats', {
  'beetle-hat-cap': { title: 'Acorn cap', tags: 'hat nut small' },
  'beetle-hat-lily': { title: 'Water lily hat', tags: 'hat flower pink' },
  'beetle-hat-scarf': { title: 'Red scarf', tags: 'scarf knitted' },
  'beetle-hat-crown': { title: 'Crown of sunflower petals', tags: 'hat flower yellow sun' },
}, () => {
  const petal = once(() => new THREE.SphereGeometry(1, 10, 6));
  return {
    'beetle-hat-cap': () => {
      const g = new THREE.Group(), nut = paint(0x9a6a3c);
      put(g, lathe([[0, 0.2], [0.14, 0.17], [0.23, 0.06], [0.24, 0], [0.2, -0.02]], 20), nut);
      for (let k = 0; k < 3; k++) for (let i = 0; i < 12 - k * 3; i++) { const a = (i + k / 2) / (12 - k * 3) * 6.283, r = [0.23, 0.18, 0.1][k]; put(g, BALL, paint(0xb98550), [Math.cos(a) * r, 0.03 + k * 0.07, Math.sin(a) * r], [0.045, 0.035, 0.045]); }
      put(g, ROD, paint(0x6f4a2a), [0.01, 0.25, 0], [0.022, 0.13, 0.022], [0, 0, -0.25]);
      return g;
    },
    'beetle-hat-lily': () => {
      const g = new THREE.Group();
      for (let k = 0; k < 2; k++) for (let i = 0; i < 9 - k * 2; i++) { const a = i / (9 - k * 2) * 6.283 + k * 0.4, r = 0.19 - k * 0.09; put(g, petal(), paint(k ? 0xffe3ef : 0xff9cc0), [Math.cos(a) * r, 0.06 + k * 0.06, Math.sin(a) * r], [0.14, 0.035, 0.065], [0, -a, 0.55 + k * 0.45]); }
      put(g, BALL, paint(0xffcf4a), [0, 0.13, 0], [0.07]);
      return g;
    },
    'beetle-hat-scarf': () => {
      const g = new THREE.Group(), red = paint(0xe2433c), pale = paint(0xfff0e0);
      put(g, new THREE.TorusGeometry(0.21, 0.065, 8, 20), red, [0, 0, 0], [1, 1, 1.2], [0.25, 0, 0]);
      for (let i = 0; i < 4; i++) put(g, BALL, i % 2 ? pale : red, [0.19, -0.06 - i * 0.075, 0.1], [0.06, 0.05, 0.035]);
      return g;
    },
    'beetle-hat-crown': () => {
      const g = new THREE.Group();
      put(g, new THREE.TorusGeometry(0.19, 0.035, 7, 20), paint(0xd98a1f), [0, 0.03, 0], [1], [Math.PI / 2, 0, 0]);
      for (let i = 0; i < 11; i++) { const a = i / 11 * 6.283; put(g, petal(), paint(i % 2 ? 0xffb81f : 0xffd535, { glow: 0.25 }), [Math.cos(a) * 0.22, 0.13, Math.sin(a) * 0.22], [0.045, 0.14, 0.022], [Math.sin(a) * 0.35, -a + 1.57, -Math.cos(a) * 0.35]); }
      return g;
    },
  };
});
