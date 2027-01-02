// Buildings: a town on a floating island, which grows with its level, and the six-sided pieces of land under it. Each is a list of shapes coloured by vertex. First made for Aloft. How to use it: ../README.md.
// Needs: basics.js, random.js, kits/aloft.js.
Assets.pack('buildings/sky-island', {
  'sky-cottage': { title: 'Cottages, towers from level 25', tags: 'building town house home', looks: { Small: [1, 1], Grown: [3.5, 10], Great: [5.7, 50] } },
  'sky-market': { title: 'Market with stalls', tags: 'building town shop stall', looks: { Small: [1, 1], Grown: [3.5, 10], Great: [5.7, 50] } },
  'sky-workshop': { title: 'Workshop with chimneys', tags: 'building town factory', looks: { Small: [1, 1], Grown: [3.5, 10], Great: [5.7, 50] } },
  'sky-park': { title: 'Park with a fountain', tags: 'building town tree garden water', looks: { Small: [1, 1], Grown: [3.5, 10], Great: [5.7, 50] } },
  'sky-academy': { title: 'Academy with a dome', tags: 'building town school temple', looks: { Small: [1, 1], Grown: [3.5, 10], Great: [5.7, 50] } },
  'sky-sail': { title: 'Windmill tower, without its blades', tags: 'building town mill', looks: { Small: [1, 1], Grown: [3.5, 10], Great: [5.7, 50] } },
  'sky-dock': { title: 'Dock for airships', tags: 'building town harbour', looks: { Small: [1, 1], Grown: [3.5, 10], Great: [5.7, 50] } },
  'sky-forge': { title: 'Forge, without its light', tags: 'building town magic', looks: { Small: [1, 1], Grown: [3.5, 10], Great: [5.7, 50] } },
  'sky-spire': { title: 'Spire', tags: 'building town tower magic', looks: { Small: [1, 1], Grown: [3.5, 10], Great: [5.7, 50] } },
  'sky-land': { title: 'Six-sided piece of a floating island', tags: 'ground tile hex terrain', looks: { Meadow: ['meadow'], Forest: ['forest'], Hill: ['hill'], Pond: ['pond'], 'Sky stone': ['skystone'] } },
}, () => {
  const { paint, box, cyl, ball, LAMP, spots, pick, tree, sizeOf, sailH, chimneys } = Assets.kit('aloft');
  const some = () => dice(5).fraction;

  // Each takes its size, its level, chance from 0 to 1, and the height it stands at. size grows about 1 per doubling of level.
  const make = {
    cottage(size, lv, R, y) {
      const out = [],
        n = Math.min(7, 2 + Math.floor(size));
      for (const [x, z] of spots
        .slice()
        .sort(() => R() - 0.5)
        .slice(0, n)) {
        const tall = lv >= 25,
          h = (0.2 + R() * 0.12) * (1 + size * 0.12) * (tall ? 1.2 + R() * size * 0.42 : 1),
          w = 0.27 + R() * 0.08,
          ry = R() * 0.5;
        out.push(
          box(w, h, w, x, y, z, pick(R, ['#f4e6cf', '#eeb48f', '#e08b6d', '#f2d28d', '#b5d0c4']), 0, ry),
        );
        if (tall) out.push(box(w * 0.7, 0.05, w * 0.7, x, y + h, z, '#3f6b70', 0, ry));
        else
          out.push(
            paint(
              new THREE.ConeGeometry(w * 0.86, 0.2, 4).rotateY(Math.PI / 4 + ry).translate(x, y + h + 0.1, z),
              pick(R, ['#c04a32', '#9a3d3a', '#2f6b70']),
            ),
          );
        for (let wy = 0.08; wy < h - 0.05; wy += 0.17)
          if (R() < 0.8) out.push(box(w + 0.015, 0.06, w * 0.55, x, y + wy, z, LAMP, 1.6, ry));
      }
      return out;
    },
    market(size, lv, R, y) {
      const out = [],
        n = Math.min(6, 2 + Math.floor(size));
      for (let i = 0; i < n; i++) {
        const [x, z] = spots[1 + i],
          a = pick(R, ['#d9482b', '#e0a52e', '#14807a', '#3d6fb0']);
        out.push(
          box(0.28, 0.12, 0.22, x, y, z, '#8a6446'),
          box(0.24, 0.03, 0.18, x, y + 0.12, z, pick(R, ['#e4b23a', '#7fae4f', '#cc5a3a'])),
        );
        for (let k = 0; k < 4; k++)
          out.push(box(0.09, 0.025, 0.32, x - 0.135 + k * 0.09, y + 0.3, z, k % 2 ? '#fff6e6' : a));
        out.push(
          box(0.02, 0.3, 0.02, x - 0.15, y, z - 0.13, '#5b4433'),
          box(0.02, 0.3, 0.02, x + 0.15, y, z + 0.13, '#5b4433'),
          box(0.06, 0.04, 0.06, x, y + 0.25, z, LAMP, 2),
        );
      }
      const h = 0.2 + size * 0.13;
      out.push(
        cyl(0.24, 0.28, h, 0, y, 0, '#f4e6cf', 8),
        cyl(0.29, 0.26, 0.05, 0, y + h * 0.55, 0, LAMP, 8, 1.4),
        cyl(0, 0.34, 0.24, 0, y + h, 0, '#c04a32', 8),
      );
      return out;
    },
    workshop(size, lv, R, y) {
      const out = [],
        h = 0.26 + size * 0.05;
      for (let i = 0; i < 3; i++) {
        const z = -0.36 + i * 0.36;
        out.push(box(0.9, h, 0.34, 0, y, z, '#a8573f'), box(0.92, 0.07, 0.2, 0, y + h * 0.4, z, LAMP, 1.5));
        const roof = new THREE.CylinderGeometry(0.2, 0.2, 0.9, 3)
          .rotateZ(Math.PI / 2)
          .translate(0, y + h + 0.06, z);
        out.push(paint(roof, '#4d6470'));
      }
      for (const [x, z, t] of chimneys(size, lv))
        out.push(
          cyl(0.05, 0.075, t, x, y, z, '#7b3f31', 7),
          cyl(0.062, 0.062, 0.05, x, y + t - 0.1, z, '#efe0cc', 7),
        );
      return out;
    },
    park(size, lv, R, y) {
      const out = [
        cyl(0.84, 0.84, 0.03, 0, y, 0, '#5fa65a', 6),
        cyl(0.3, 0.32, 0.07, 0, y + 0.02, 0, '#e6dcc8', 10),
        cyl(0.24, 0.24, 0.02, 0, y + 0.08, 0, '#5cb7cf', 10),
        cyl(0.03, 0.05, 0.25, 0, y + 0.05, 0, '#e6dcc8', 6),
        ball(0.06, 0, y + 0.33, 0, '#c9f1fb', 0.8),
      ];
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3 + R() * 0.5;
        if (i < 3 + size) {
          const x = Math.cos(a) * 0.6,
            z = Math.sin(a) * 0.6;
          out.push(
            cyl(0.03, 0.04, 0.2, x, y, z, '#6b4a34', 5),
            ball(
              0.15 + R() * 0.06 + size * 0.008,
              x,
              y + 0.3,
              z,
              pick(R, ['#3f8f58', '#7bb661', '#f0a9b4', '#e8b84a']),
            ),
          );
        }
      }
      return out;
    },
    academy(size, lv, R, y) {
      const out = [
          cyl(0.8, 0.84, 0.06, 0, y, 0, '#ded3bf', 6),
          cyl(0.72, 0.76, 0.06, 0, y + 0.06, 0, '#efe6d5', 6),
        ],
        h = 0.4 + size * 0.06;
      out.push(
        cyl(0.4, 0.4, h, 0, y + 0.12, 0, '#d8cbb3', 10),
        cyl(0.41, 0.41, h * 0.5, 0, y + 0.2, 0, LAMP, 10, 1.2),
      );
      for (let i = 0; i < 9; i++) {
        const a = (i * Math.PI * 2) / 9;
        out.push(cyl(0.04, 0.05, h, Math.cos(a) * 0.55, y + 0.12, Math.sin(a) * 0.55, '#fffaf0', 6));
      }
      out.push(
        cyl(0.64, 0.64, 0.07, 0, y + 0.12 + h, 0, '#fffaf0', 12),
        paint(
          new THREE.SphereGeometry(0.46, 12, 5, 0, 7, 0, Math.PI / 2).translate(0, y + 0.19 + h, 0),
          '#2f8f88',
        ),
        cyl(0, 0.05, 0.25, 0, y + 0.62 + h, 0, '#e0a52e', 6, 0.8),
      );
      return out;
    },
    sail(size, lv, R, y) {
      const h = sailH(size);
      return [
        cyl(0.4, 0.46, 0.1, 0, y, 0, '#ded3bf', 8),
        cyl(0.12, 0.27, h, 0, y + 0.05, 0, '#fbf3e4', 8),
        cyl(0.225, 0.24, 0.09, 0, y + h * 0.3, 0, LAMP, 8, 1.4),
        cyl(0, 0.2, 0.22, 0, y + h + 0.04, 0, '#c04a32', 8),
      ];
    },
    dock(size, lv, R, y) {
      const out = [
        box(0.3, 0.05, 1.3, 0.3, y + 0.08, 0, '#8a6446'),
        box(0.7, 0.05, 0.25, -0.1, y + 0.08, 0.3, '#8a6446'),
        box(0.34, 0.26 + size * 0.05, 0.4, 0.3, y + 0.13, -0.3, '#eeb48f'),
        box(0.36, 0.08, 0.3, 0.3, y + 0.22, -0.3, LAMP, 1.6),
        box(0.4, 0.05, 0.46, 0.3, y + 0.39 + size * 0.05, -0.3, '#2f6b70'),
      ];
      out.push(
        cyl(0.03, 0.05, 1.1 + size * 0.05, -0.35, y, 0.3, '#5b4433', 6),
        ball(0.05, -0.35, y + 1.15 + size * 0.05, 0.3, '#ff7a55', 2.5),
      );
      return out;
    },
    forge(size, lv, R, y) {
      const out = [
        cyl(0.76, 0.82, 0.12, 0, y, 0, '#46525e', 6),
        cyl(0.3, 0.42, 0.16, 0, y + 0.12, 0, '#2d3742', 6),
        cyl(0.22, 0.22, 0.02, 0, y + 0.28, 0, '#6fe3ff', 6, -1.5),
      ];
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI * 2) / 3;
        out.push(
          cyl(0.05, 0.12, 0.9 + size * 0.07, Math.cos(a) * 0.6, y + 0.1, Math.sin(a) * 0.6, '#7d8d9a', 5),
          ball(0.07, Math.cos(a) * 0.6, y + 1.05 + size * 0.07, Math.sin(a) * 0.6, '#e0a52e', 0.8),
        );
      }
      return out;
    },
    spire(size, lv, R, y) {
      const h = 1.9 + size * 0.2;
      return [
        cyl(0.6, 0.74, 0.14, 0, y, 0, '#efe6d5', 8),
        cyl(0.44, 0.5, 0.14, 0, y + 0.14, 0, '#ded3bf', 8),
        cyl(0.12, 0.32, h, 0, y + 0.28, 0, '#fffaf0', 4),
        cyl(0, 0.125, 0.32, 0, y + 0.28 + h, 0, '#ffcf5a', 4, -0.7),
      ];
    },
  };

  // A list of shapes, and `y`, the height of what stands on it. `deep` is how far its rock hangs down, with `flat` not at all.
  // `built` is the building that will stand there, if any.
  function land(kind, R = some(), { deep = 1.5, built = '', flat = false } = {}) {
    const out = [], water = kind === 'pond';
    const grass = pick(
      R,
      water ? ['#dcc79a'] : kind === 'forest' ? ['#5b9a55', '#64a35a'] : ['#8dbb62', '#96c26a', '#86b55f'],
    );
    out.push(cyl(0.985, 0.985, 0.16, 0, -0.16, 0, grass, 6), cyl(0.97, 0.9, 0.3, 0, -0.46, 0, '#a87b55', 6));
    if (!flat) {
      const depth = deep + R() * 0.9 + 0.3;
      out.push(
        cyl(
          0.93,
          0.45 + R() * 0.25,
          depth,
          0,
          -0.46 - depth,
          0,
          pick(R, ['#7d6a63', '#867268', '#75645f']),
          6,
        ),
      );
    }
    let y = 0;
    if (water)
      out.push(
        cyl(0.82, 0.82, 0.03, 0, 0, 0, '#4fb0c9', 6, 0.12),
        cyl(0.5, 0.5, 0.01, 0.1, 0.03, 0.05, '#6cc4d8', 7),
      );
    if (kind === 'hill') {
      y = built ? 0.26 : 0.34;
      out.push(cyl(0.68, 0.92, 0.26, 0, 0, 0, '#a3a57a', 6));
      if (!built)
        out.push(
          cyl(0.2, 0.55, 0.36, 0.05, 0.24, 0, '#9a9488', 6, 0, 0.4),
          cyl(0.05, 0.24, 0.25, 0.05, 0.58, 0, '#eef2f0', 6),
          ball(0.13, -0.5, 0.3, 0.3, '#9a9488', 0, 0.8, 0),
        );
    }
    if (kind === 'forest' && !built)
      for (let i = 0; i < 9; i++) {
        const a = i * 2.4,
          r = 0.24 * Math.sqrt(i);
        out.push(
          ...tree(
            Math.cos(a) * r,
            0,
            Math.sin(a) * r,
            0.9 + R() * 0.7,
            pick(R, ['#2f7350', '#3b8355', '#28664d']),
          ),
        );
      }
    if (kind === 'meadow' && !built)
      for (let i = 0; i < 4; i++) {
        const a = R() * 7,
          r = R() * 0.7;
        out.push(
          ball(
            0.035,
            Math.cos(a) * r,
            0.03,
            Math.sin(a) * r,
            pick(R, ['#fff3d6', '#f2b0a0', '#f5d264']),
            0,
            1,
            0,
          ),
        );
      }
    if (kind === 'skystone')
      for (let i = 0; i < (built ? 3 : 6); i++) {
        const a = built ? i * 2.1 + 0.5 : i * 1.05,
          r = built ? 0.82 : 0.15 + R() * 0.4,
          h = built ? 0.3 : 0.4 + R() * 0.6;
        out.push(cyl(0, 0.1, h, Math.cos(a) * r, 0, Math.sin(a) * r, '#59d6e6', 5, -0.55));
      }
    if (built && built !== 'park' && !water) out.push(cyl(kind === 'hill' ? 0.66 : 0.88, kind === 'hill' ? 0.68 : 0.9, 0.025, 0, y, 0, built === 'cottage' ? '#a9c47c' : '#d9cfba', 6));
    return Object.assign(out, { y });
  }

  return {
    ...Assets.each('sky-', make, (id, size, lv, R = some(), y = 0) => make[id](size, lv, R, y)),
    'sky-land': land,
  };
});
