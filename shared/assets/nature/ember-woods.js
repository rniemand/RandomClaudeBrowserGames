// Nature: trees and rocks of four lands, and fires and a shrine. Each is a Sprites.Mesh. First made for Embermarch. How to use it: ../README.md.
// Needs: random.js, sprites.js, kits/embermarch.js.
Assets.pack('nature/ember-woods', {
  'ember-tree-green': { title: 'Green trees', tags: 'tree forest', looks: { One: [0], Two: [1], Three: [2] } },
  'ember-tree-autumn': { title: 'Autumn trees', tags: 'tree forest', looks: { One: [0], Two: [1], Three: [2] } },
  'ember-tree-snow': { title: 'Snowy trees', tags: 'tree forest', looks: { One: [0], Two: [1], Three: [2] } },
  'ember-tree-ash': { title: 'Burnt trees', tags: 'tree forest', looks: { One: [0], Two: [1], Three: [2] } },
  'ember-rock': { title: 'Rocks', tags: 'stone', looks: { Green: [0, 'green'], Autumn: [1, 'autumn'], Snow: [2, 'snow'], Ash: [3, 'ash'] } },
  'ember-hearth': { title: 'Great hearth. 0 is cold, 1 burns red, 2 blue', tags: 'fire', looks: { Cold: [0], Red: [1], Blue: [2] } },
  'ember-pit': { title: 'Camp fire', tags: 'fire camp' },
  'ember-shrine': { title: 'Shrine with a blue light', tags: 'magic stone' },
}, () => {
  const { PI, c, DARK, WOOD, GLOW, HOT, STONE, STONED, SLAG, OBS, SHAFT } = Assets.kit('embermarch');

  // Winter pines: the green shapes with a white cap on each tier.
  const SNOW = c(0xeef4fa, 'leaf'),
    pine = (n, r, col, cap) => m => {
      m.cyl(0, 0, 0, 0.09, 0.06, 0.5, SHAFT, 6);
      for (let i = 0; i < n; i++) {
        const z = 0.3 + i * 0.34,
          R = r - i * 0.1;
        m.cyl(0, 0, z, R, 0.04, 0.56, c(col[i], 'leaf'), 9);
        m.cyl(0, 0, z + 0.56 * (1 - cap), R * cap + 0.035, 0.03, 0.56 * cap + 0.03, SNOW, 9);
      }
    };
  const TREES = {
    snow: [
      pine(4, 0.5, [0x2b5548, 0x31604f, 0x386b58, 0x407561], 0.5),
      pine(3, 0.44, [0x28504a, 0x2f5c54, 0x37685e], 0.62),
      m => {
        const B = c(0x5a4c44);
        m.limb([0, 0, 0], [0.03, 0, 0.7], 0.1, 0.06, B, 6);
        m.limb([0.03, 0, 0.7], [-0.06, 0.04, 1.3], 0.06, 0.015, B, 5);
        for (const [a, z, L] of [
          [0, 0.6, 0.4],
          [2.2, 0.75, 0.38],
          [4.1, 0.55, 0.42],
        ]) {
          const p = [Math.cos(a) * L, Math.sin(a) * L, z + 0.4];
          m.limb([0.02, 0, z], p, 0.04, 0.01, B, 5);
          m.ball(p[0] * 0.7, p[1] * 0.7, z + 0.32, 0.09, 0.09, 0.045, SNOW, 6);
        }
      },
    ],
    green: [
      m => {
        m.cyl(0, 0, 0, 0.09, 0.06, 0.5, SHAFT, 6);
        for (let i = 0; i < 4; i++)
          m.cyl(
            0,
            0,
            0.32 + i * 0.34,
            0.5 - i * 0.1,
            0.04,
            0.58,
            c([0x2f6b35, 0x387a3c, 0x438844, 0x4f964b][i], 'leaf'),
            9,
          );
      },
      m => {
        m.cyl(0, 0, 0, 0.11, 0.07, 0.7, SHAFT, 6);
        m.ball(0, 0, 1.05, 0.5, 0.5, 0.42, c(0x4c8a36, 'leaf'), 9);
        m.ball(0.2, 0.18, 0.85, 0.34, 0.34, 0.28, c(0x437c30, 'leaf'), 8);
        m.ball(-0.18, -0.05, 1.3, 0.32, 0.32, 0.27, c(0x5c9c40, 'leaf'), 8);
      },
      m => {
        m.cyl(0, 0, 0, 0.08, 0.05, 0.4, SHAFT, 6);
        for (let i = 0; i < 3; i++)
          m.cyl(
            0,
            0,
            0.25 + i * 0.32,
            0.42 - i * 0.1,
            0.03,
            0.55,
            c([0x2a6040, 0x327049, 0x3b8053][i], 'leaf'),
            8,
          );
      },
    ],
    autumn: [
      m => {
        m.cyl(0, 0, 0, 0.11, 0.07, 0.7, SHAFT, 6);
        m.ball(0, 0, 1.05, 0.5, 0.5, 0.42, c(0xc8702a, 'leaf'), 9);
        m.ball(0.2, 0.18, 0.85, 0.34, 0.34, 0.28, c(0xb05a24, 'leaf'), 8);
        m.ball(-0.18, -0.05, 1.3, 0.32, 0.32, 0.27, c(0xdc8c34, 'leaf'), 8);
      },
      m => {
        m.cyl(0, 0, 0, 0.1, 0.07, 0.6, SHAFT, 6);
        m.ball(0, 0, 0.95, 0.42, 0.42, 0.46, c(0xd6a336, 'leaf'), 9);
        m.ball(0.12, -0.16, 1.25, 0.28, 0.28, 0.28, c(0xe6b944, 'leaf'), 8);
      },
      m => {
        m.cyl(0, 0, 0, 0.09, 0.06, 0.5, SHAFT, 6);
        for (let i = 0; i < 4; i++)
          m.cyl(
            0,
            0,
            0.32 + i * 0.32,
            0.46 - i * 0.09,
            0.04,
            0.55,
            c([0x3d5c34, 0x47693a, 0x527641, 0x5f8449][i], 'leaf'),
            9,
          );
      },
    ],
    ash: [
      m => {
        const B = c(0x4a4040, 'rock');
        m.limb([0, 0, 0], [0.03, 0, 0.7], 0.12, 0.07, B, 6);
        m.limb([0.03, 0, 0.7], [-0.08, 0.05, 1.3], 0.07, 0.02, B, 5);
        for (const [a, z, L] of [
          [0, 0.6, 0.4],
          [2.2, 0.75, 0.38],
          [4.1, 0.55, 0.42],
          [5.2, 0.95, 0.28],
        ]) {
          const p = [Math.cos(a) * L * 0.6, Math.sin(a) * L * 0.6, z + 0.18];
          m.limb([0.02, 0, z], p, 0.045, 0.03, B, 5);
          m.limb(p, [Math.cos(a + 0.3) * L, Math.sin(a + 0.3) * L, z + 0.45], 0.03, 0.005, B, 5);
        }
      },
      m => {
        const B = c(0x3f3739, 'rock');
        m.limb([0, 0, 0], [0, 0, 0.6], 0.13, 0.1, B, 7);
        m.cyl(0, 0, 0.58, 0.09, 0.02, 0.16, GLOW, 5);
        m.limb([0, 0, 0.4], [0.25, 0.1, 0.75], 0.05, 0.01, B, 5);
      },
      m => {
        m.cyl(0, 0, 0, 0.09, 0.06, 0.5, c(0x443a3a), 6);
        for (let i = 0; i < 3; i++)
          m.cyl(
            0,
            0,
            0.3 + i * 0.34,
            0.42 - i * 0.1,
            0.03,
            0.5,
            c([0x57483f, 0x635145, 0x70594a][i], 'leaf'),
            8,
          );
      },
    ],
  };
  const ROCKS = [0, 1, 2, 3].map(k => (m, th) => {
    const R = dice(k + 3).fraction,
      col = th === 'ash' ? 0x4f464a : th === 'autumn' ? 0x857a6e : 0x8b8a84;
    for (let i = 0; i < 4; i++) {
      const h = 0.45 + R() * 0.65;
      m.at((R() - 0.5) * 0.55, (R() - 0.5) * 0.55, 0, R() * 3, q => {
        const a = 0.5 + R() * 0.4,
          b = 0.45 + R() * 0.4,
          k = 0.45 + R() * 0.25;
        q.box(0, 0, 0, a, b, h, c(col, 'rock'), k);
        if (th === 'snow') q.box(0, 0, h, a * k * 1.08, b * k * 1.08, 0.07, SNOW, 0.8);
      });
    }
  });
  const hearth = fire => m => {
    m.cyl(0, 0, 0, 0.8, 0.7, 0.16, OBS, 12);
    m.cyl(0, 0, 0.14, 0.46, 0.5, 0.16, SLAG, 10);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * 6.283 + 0.3;
      m.at(Math.cos(a) * 0.72, Math.sin(a) * 0.72, 0, a, q => q.box(0, 0, 0, 0.18, 0.28, 0.62, STONED, 0.7));
    }
    if (fire === 1) {
      m.cyl(0, 0, 0.28, 0.38, 0.08, 0.7, GLOW, 7);
      m.cyl(0.03, 0.03, 0.3, 0.22, 0, 1.05, HOT, 6);
    } else m.cyl(0, 0, 0.28, 0.4, 0.4, 0.03, fire ? c(0x7fd0ff, 0, 0.7) : DARK, 10);
  };
  const pit = m => {
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * 6.283;
      m.ball(Math.cos(a) * 0.42, Math.sin(a) * 0.42, 0.06, 0.1, 0.1, 0.09, STONED, 6);
    }
    m.limb([-0.25, -0.1, 0.08], [0.25, 0.1, 0.12], 0.06, 0.06, WOOD, 6);
    m.limb([-0.1, 0.25, 0.08], [0.1, -0.25, 0.12], 0.06, 0.06, WOOD, 6);
    m.cyl(0, 0, 0.08, 0.26, 0.04, 0.5, GLOW, 7);
    m.cyl(0.02, 0.02, 0.1, 0.14, 0, 0.68, HOT, 6);
  };
  const shrine = m => {
    m.cyl(0, 0, 0, 0.55, 0.45, 0.16, STONE, 10);
    m.box(0, 0, 0.15, 0.3, 0.3, 0.7, STONE, 0.8);
    m.ball(0, 0, 1.12, 0.15, 0.15, 0.25, c(0x9fe8ff, 0, 1), 6);
    for (let i = 0; i < 4; i++) {
      const a = (i * PI) / 2 + 0.78;
      m.ball(Math.cos(a) * 0.42, Math.sin(a) * 0.42, 0.22, 0.06, 0.06, 0.1, c(0x9fe8ff, 0, 0.8), 6);
    }
  };

  // `m` is a mesh to add to.
  const drawn = (draw, m = new Sprites.Mesh()) => { draw(m); return m; };
  return {
    ...Assets.each('ember-tree-', TREES, (land, which = 0, m) => drawn(TREES[land][which], m)),
    'ember-rock': (which = 0, land = 'green', m) => drawn(mesh => ROCKS[which](mesh, land), m),
    'ember-hearth': (fire = 1, m) => drawn(hearth(fire), m),
    'ember-pit': m => drawn(pit, m), 'ember-shrine': m => drawn(shrine, m),
  };
});
