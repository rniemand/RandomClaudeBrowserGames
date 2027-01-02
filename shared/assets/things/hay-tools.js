// Things: what one digs in hay with, held at the origin and pointing to -z. First made for The Last Straw. How to use it: ../README.md.
// Needs: scene.js, kits/last-straw.js.
Assets.pack('things/hay-tools', {
  'hay-hands': { title: 'Hands', tags: 'tool hand machine' },
  'hay-rake': { title: 'Rake', tags: 'tool hand machine' },
  'hay-pitchfork': { title: 'Pitchfork', tags: 'tool hand machine' },
  'hay-blower': { title: 'Blower', tags: 'tool hand machine' },
  'hay-vacuum': { title: 'Vacuum', tags: 'tool hand machine' },
  'hay-jet': { title: 'Jet', tags: 'tool hand machine' },
  'hay-tornado': { title: 'Tornado', tags: 'tool hand machine' },
  'hay-beam': { title: 'Beam', tags: 'tool hand machine' },
}, () => {
  const { hand, rod, timber, plain, metal, SOFT, RING, PI, ROUND, lamp, group, spun, glassy, bake } = Assets.kit('last-straw');

  const TOOL_MODELS = [
    g => { hand(g, [0.1, 0, -0.1], 1, [0.1, 0.25, -0.3]); hand(g, [-0.38, 0, -0.1], -1, [0.1, -0.25, 0.3]); },
    g => { rod(g, timber(0xc69352), [0, -0.05, 0.25], [0, 0.03, -0.95], 0.016); put(g, BOX, plain(0xc43a2c), [0, 0.03, -0.96], [0.42, 0.03, 0.03]); for (let i = 0; i < 9; i++) rod(g, metal(), [-0.2 + i * 0.05, 0.03, -0.97], [-0.2 + i * 0.05, -0.07, -1.01], 0.007); hand(g, [0, -0.03, 0.05], 1, [0, 0, 0.3]); hand(g, [0, 0, -0.38], -1, [0, 0, -0.4]); },
    g => { rod(g, timber(0xb98243), [0, -0.05, 0.25], [0, 0.03, -0.75], 0.018); put(g, BOX, metal(0x7d858d), [0, 0.03, -0.76], [0.25, 0.025, 0.03]); for (const x of [-0.12, -0.04, 0.04, 0.12]) rod(g, metal(0x9aa2aa), [x, 0.03, -0.76], [x * 1.05, 0.06, -1.15], 0.009, 0.003); hand(g, [0, -0.03, 0.05], 1, [0, 0, 0.3]); hand(g, [0, 0, -0.38], -1, [0, 0, -0.4]); },
    g => { rod(g, plain(0x2b2d33), [0, 0, 0.1], [0, 0, -0.5], 0.05); rod(g, plain(0x2b2d33), [0, 0, -0.5], [0, 0, -0.75], 0.05, 0.075); put(g, SOFT, plain(0xf07d24, 0.35), [0, 0, 0.1], [0.19, 0.2, 0.3]); put(g, RING, plain(0x2b2d33), [0, 0.13, 0.1], [0.07, 0.05, 0.09], [0, PI / 2, 0]); hand(g, [0, 0.16, 0.12], 1); },
    g => { rod(g, metal(), [0, -0.05, 0.2], [0, 0, -0.65], 0.028); put(g, SOFT, plain(0xb02f4f, 0.3), [0, 0, -0.72], [0.38, 0.08, 0.16]); put(g, RING, plain(0x3a3d44), [0.02, -0.13, 0.28], [0.13, 0.13, 0.2], [0, PI / 2, 0]); hand(g, [0, -0.02, 0], 1, [0, 0, 0.2]); put(g, ROUND, plain(0xb02f4f, 0.3), [0.25, -0.22, 0.2], [0.17]); },
    g => { rod(g, metal(0xd9dde2, 0.2), [0, 0, 0.25], [0, 0, -0.5], 0.14, 0.17); put(g, RING, plain(0xd83a2d, 0.3), [0, 0, -0.5], [0.165, 0.165, 0.2]); for (let i = 0; i < 9; i++) put(g, BOX, metal(0x59616a), [Math.cos(i * 0.698) * 0.075, Math.sin(i * 0.698) * 0.075, -0.485], [0.14, 0.03, 0.008], [0.5, 0, i * 0.698]); put(g, SPIKE, metal(0x30353b), [0, 0, -0.5], [0.04, 0.09, 0.04], [-PI / 2, 0, 0]); rod(g, lamp(0xff8a2c, 1.4), [0, 0, 0.25], [0, 0, 0.3], 0.1); hand(g, [0.05, 0.17, 0], 1); },
    g => { const jar = group(); jar.add(spun([[0, 0], [0.12, 0], [0.13, 0.03], [0.13, 0.26], [0.09, 0.32], [0.09, 0.35]], glassy(0xcfeaf5, 0.4))); for (let i = 0; i < 6; i++) put(jar, RING, lamp(0x8fb6c9, 0.25), [Math.sin(i * 2) * 0.012, 0.04 + i * 0.045, 0], [0.018 + i * 0.014, 0.018 + i * 0.014, 0.05], [PI / 2, 0, 0]); jar.rotation.x = -1; jar.position.set(-0.02, 0.0, -0.22); g.add(jar); hand(g, [0.05, -0.08, -0.15], 1, [0.2, 0, -0.5]); },
    g => { rod(g, plain(0xf4f4f2, 0.25), [0, 0, 0.2], [0, 0, -0.35], 0.085, 0.06); put(g, ROUND, plain(0x57b947, 0.25), [0, 0, 0.18], [0.12]); for (let i = 0; i < 3; i++) put(g, RING, lamp(0x76f05a, 1), [0, 0, -0.38 - i * 0.07], [0.15 - i * 0.04, 0.15 - i * 0.04, 0.1]); put(g, ROUND, lamp(0xb6ff8a, 1.6), [0, 0, -0.56], [0.03]); hand(g, [0.02, -0.11, 0.08], 1, [0.1, 0, -0.1]); },
  ];
  const toolModel = n => { const g = group(); TOOL_MODELS[n](g); return bake(g); };

  return {
    'hay-hands': (...args) => toolModel(0, ...args),
    'hay-rake': (...args) => toolModel(1, ...args),
    'hay-pitchfork': (...args) => toolModel(2, ...args),
    'hay-blower': (...args) => toolModel(3, ...args),
    'hay-vacuum': (...args) => toolModel(4, ...args),
    'hay-jet': (...args) => toolModel(5, ...args),
    'hay-tornado': (...args) => toolModel(6, ...args),
    'hay-beam': (...args) => toolModel(7, ...args),
  };
});
