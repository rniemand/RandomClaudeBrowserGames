// Buildings: a bridge over the line, a length of tunnel, and the arm that picks things up. First made for Running Late. How to use it: ../README.md.
// Needs: scene.js, kits/running-late.js.
Assets.pack('buildings/railway-works', {
  'railway-bridge': { title: 'Bridge over the line, its span this high', tags: 'train road', looks: { High: [7] } },
  'railway-tunnel': { title: 'Length of tunnel, open to the front. { solid, glow }', tags: 'train' },
  'grabbing-claw': { title: 'Claw with three fingers', tags: 'machine tool train' },
}, () => {
  const { merge } = Assets.kit('running-late');

  function claw() {
    const g = new THREE.Group(), dark = paint(0x33302f);
    for (const a of [0, 2.1, 4.2]) put(g, BOX, dark, [Math.cos(a) * 0.3, -0.2, Math.sin(a) * 0.3], [0.1, 0.65, 0.1], [Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5]);
    put(g, BALL, dark, [0, 0.12, 0], [0.24]);
    return g;
  }

  return {
    'railway-bridge': top => merge([part(BOX, 0x5f5a58, [0, top + 0.7, -1], [1.6, 1.1, 14]), part(BOX, 0x8a4a38, [0, top + 0.05, -1], [1.8, 0.2, 14]), part(BOX, 0x6f6864, [0, top / 2, -6], [2.2, top + 1, 1.6])]),
    'railway-tunnel': () => ({
      solid: merge([part(BOX, 0x4a4440, [0, 5, -4.8], [21, 13, 1]), part(BOX, 0x5a524c, [0, 5, -4.2], [1.4, 13, 0.8]), part(BOX, 0x4a4440, [0, 11.4, 0], [21, 0.6, 10]), part(BOX, 0x5a524c, [0, 10.9, 0], [1.4, 0.8, 10]), part(BOX, 0x3a3634, [0, -0.2, 58], [21, 0.4, 122])]),
      glow: merge([part(BALL, 0xffc070, [5, 6.6, -4.2], [0.3]), part(BOX, 0xffb060, [-5, 1.4, -4.27], [0.8, 0.25, 0.05])]),
    }),
    'grabbing-claw': claw,
  };
});
