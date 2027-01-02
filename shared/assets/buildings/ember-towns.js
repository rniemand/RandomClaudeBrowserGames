// Buildings: the towns of the March and of the Cinderborn. Each is a Sprites.Mesh for a team from 0 to 3. First made for Embermarch. How to use it: ../README.md.
// Needs: random.js, sprites.js, kits/embermarch.js.
Assets.pack('buildings/ember-towns', {
  'march-hall': { title: 'Hall of the March', tags: 'building town fantasy medieval', looks: { Blue: [0], Red: [1], Purple: [2], Green: [3] } },
  'march-farm': { title: 'Farm of the March', tags: 'building town fantasy medieval', looks: { Blue: [0], Red: [1], Purple: [2], Green: [3] } },
  'march-camp': { title: 'Camp of the March', tags: 'building town fantasy medieval', looks: { Blue: [0], Red: [1], Purple: [2], Green: [3] } },
  'march-barracks': { title: 'Barracks of the March', tags: 'building town fantasy medieval', looks: { Blue: [0], Red: [1], Purple: [2], Green: [3] } },
  'march-smithy': { title: 'Smithy of the March', tags: 'building town fantasy medieval', looks: { Blue: [0], Red: [1], Purple: [2], Green: [3] } },
  'march-tower': { title: 'Tower of the March', tags: 'building town fantasy medieval', looks: { Blue: [0], Red: [1], Purple: [2], Green: [3] } },
  'march-sanctum': { title: 'Sanctum of the March', tags: 'building town fantasy medieval', looks: { Blue: [0], Red: [1], Purple: [2], Green: [3] } },
  'march-workshop': { title: 'Workshop of the March', tags: 'building town fantasy medieval', looks: { Blue: [0], Red: [1], Purple: [2], Green: [3] } },
  'cinder-hall': { title: 'Hall of the Cinderborn', tags: 'building town fantasy medieval', looks: { Blue: [0], Red: [1], Purple: [2], Green: [3] } },
  'cinder-farm': { title: 'Farm of the Cinderborn', tags: 'building town fantasy medieval', looks: { Blue: [0], Red: [1], Purple: [2], Green: [3] } },
  'cinder-camp': { title: 'Camp of the Cinderborn', tags: 'building town fantasy medieval', looks: { Blue: [0], Red: [1], Purple: [2], Green: [3] } },
  'cinder-barracks': { title: 'Barracks of the Cinderborn', tags: 'building town fantasy medieval', looks: { Blue: [0], Red: [1], Purple: [2], Green: [3] } },
  'cinder-smithy': { title: 'Smithy of the Cinderborn', tags: 'building town fantasy medieval', looks: { Blue: [0], Red: [1], Purple: [2], Green: [3] } },
  'cinder-tower': { title: 'Tower of the Cinderborn', tags: 'building town fantasy medieval', looks: { Blue: [0], Red: [1], Purple: [2], Green: [3] } },
  'cinder-sanctum': { title: 'Sanctum of the Cinderborn', tags: 'building town fantasy medieval', looks: { Blue: [0], Red: [1], Purple: [2], Green: [3] } },
  'cinder-workshop': { title: 'Workshop of the Cinderborn', tags: 'building town fantasy medieval', looks: { Blue: [0], Red: [1], Purple: [2], Green: [3] } },
  'ember-mine': { title: 'Mine with gold', tags: 'gold cave' },
  'march-spire': { title: 'Spire of light', tags: 'tower magic', looks: { Blue: [0], Red: [1], Purple: [2], Green: [3] } },
  'cinder-pyre': { title: 'Pyre', tags: 'fire' },
  'cinder-throne': { title: 'Throne of ash', tags: 'castle king', looks: { Blue: [0], Red: [1], Purple: [2], Green: [3] } },
}, () => {
  const { PI, c, STEEL, DARK, IRON, WOOD, WOODL, GOLD, BONE, GLOW, HOT, STONE, STONED, PLASTER, THATCH, SLAG, HIDE,
    OBS, WIN, DOOR, WHITE, SHAFT, roofM, team, wheels, axe } = Assets.kit('embermarch');

  const flag = (m, x, y, z, h, t) => {
    m.limb([x, y, z], [x, y, z + h], 0.03, 0.022, SHAFT, 6);
    m.quad(
      [x, y, z + h],
      [x, y, z + h * 0.5],
      [x + 0.5, y - 0.12, z + h * 0.56],
      [x + 0.5, y - 0.12, z + h * 0.92],
      t,
    ).quad(
      [x, y - 0.01, z + h * 0.5],
      [x, y - 0.01, z + h],
      [x + 0.5, y - 0.13, z + h * 0.92],
      [x + 0.5, y - 0.13, z + h * 0.56],
      t,
    );
    m.ball(x, y, z + h, 0.045, 0.045, 0.045, GOLD, 6);
  };
  const crenel = (m, w, d, z, mat, n = 4) => {
    for (let i = 0; i < n; i++) {
      const k = -w / 2 + (w * (i + 0.5)) / n;
      m.box(k, d / 2 - 0.06, z, (w / n) * 0.55, 0.12, 0.17, mat).box(
        k,
        -d / 2 + 0.06,
        z,
        (w / n) * 0.55,
        0.12,
        0.17,
        mat,
      );
      const q = -d / 2 + (d * (i + 0.5)) / n;
      m.box(w / 2 - 0.06, q, z, 0.12, (d / n) * 0.55, 0.17, mat).box(
        -w / 2 + 0.06,
        q,
        z,
        0.12,
        (d / n) * 0.55,
        0.17,
        mat,
      );
    }
  };
  const winX = (m, x, y, z, w = 0.16, h = 0.24, g = WIN) => {
      m.box(x, y, z - 0.03, 0.05, w + 0.08, h + 0.06, WOOD);
      m.box(x + 0.02, y, z, 0.05, w, h, g);
    },
    winY = (m, x, y, z, w = 0.16, h = 0.24, g = WIN) => {
      m.box(x, y, z - 0.03, w + 0.08, 0.05, h + 0.06, WOOD);
      m.box(x, y + 0.02, z, w, 0.05, h, g);
    };
  const doorY = (m, x, y, w = 0.4, h = 0.6, f = WOOD) => {
      m.box(x, y, 0, w + 0.14, 0.08, h + 0.08, f);
      m.box(x, y + 0.03, 0, w, 0.07, h, DOOR);
    },
    doorX = (m, x, y, w = 0.4, h = 0.6, f = WOOD) => {
      m.box(x, y, 0, 0.08, w + 0.14, h + 0.08, f);
      m.box(x + 0.03, y, 0, 0.07, w, h, DOOR);
    };
  const turret = (m, x, y, r, h, wall, rf, cone = 0.7) => {
    m.cyl(x, y, 0, r * 1.08, r, h, wall, 14);
    m.cyl(x, y, h - 0.05, r * 1.16, r * 1.16, 0.12, wall, 14);
    m.cyl(x, y, h + 0.06, r * 1.3, 0, cone, rf, 14);
  };
  const barrel = (m, x, y, z = 0) => m.cyl(x, y, z, 0.11, 0.11, 0.25, WOODL, 9),
    crate = (m, x, y, s = 0.25, z = 0) => m.box(x, y, z, s, s, s, WOODL),
    logs = (m, x, y, L = 0.8, yaw = 0) =>
      m.at(x, y, 0, yaw, q => {
        for (const [a, b] of [
          [-0.13, 0.07],
          [0, 0.07],
          [0.13, 0.07],
          [-0.065, 0.18],
          [0.065, 0.18],
          [0, 0.29],
        ])
          q.limb([-L / 2, a, b], [L / 2, a, b], 0.068, 0.068, WOODL, 8);
      });
  const spike = (m, x, y, z, dx, dy, h, r = 0.08, mat = BONE) => {
    const k = [x + dx * 0.5, y + dy * 0.5, z + h * 0.6];
    m.limb([x, y, z], k, r, r * 0.7, mat, 7);
    m.limb(k, [x + dx * 0.6, y + dy * 0.6, z + h], r * 0.7, 0.005, mat, 7);
  };
  const brazier = (m, x, y, h = 0.5) => {
    m.limb([x, y, 0], [x, y, h], 0.04, 0.05, IRON, 6);
    m.cyl(x, y, h, 0.06, 0.13, 0.1, IRON, 8);
    m.cyl(x, y, h + 0.08, 0.11, 0, 0.26, HOT, 6);
  };
  const tent = (m, x, y, r, h, mat, t) => {
    m.cyl(x, y, 0, r, r * 0.32, h * 0.72, mat, 9);
    m.cyl(x, y, h * 0.7, r * 0.36, 0.03, h * 0.4, t, 9);
  };
  const BM = {
    m_hall: (m, t) => {
      const R = roofM(t),
        W = team(t);
      m.box(0, 0, 0, 3.7, 3.7, 0.12, STONED);
      m.box(-0.1, -0.1, 0.1, 2.5, 2.5, 1.35, STONE);
      m.roof(-0.1, -0.1, 1.45, 2.8, 2.8, 1.15, R, PLASTER, true, 0.6);
      m.box(0.95, 0.5, 0.1, 1.1, 1.3, 0.95, PLASTER);
      m.roof(0.95, 0.5, 1.05, 1.35, 1.5, 0.65, R, PLASTER);
      m.box(0.95, 0.5, 0.1, 1.14, 1.34, 0.1, STONE);
      for (const [x, y, h] of [
        [-1.4, 1.35, 1.75],
        [1.35, -1.4, 1.75],
        [-1.45, -1.45, 2.1],
        [1.42, 1.42, 1.1],
      ])
        turret(m, x, y, 0.36, h, STONE, R, 0.8);
      doorY(m, -0.1, 1.17, 0.6, 0.85, STONED);
      m.box(-0.1, 1.4, 0.1, 0.9, 0.5, 0.06, STONED);
      winY(m, -0.75, 1.17, 0.75);
      winY(m, 0.55, 1.17, 1.08);
      doorX(m, 1.52, 0.5, 0.4, 0.6);
      winX(m, 1.16, -0.45, 0.65);
      winX(m, 1.16, -0.85, 0.65);
      winX(m, 1.52, 0.95, 0.5, 0.12, 0.2);
      m.quad([-0.35, 1.2, 1.36], [-0.65, 1.2, 1.36], [-0.65, 1.2, 0.98], [-0.35, 1.2, 0.9], W);
      flag(m, -1.45, -1.45, 2.9, 0.7, W);
      flag(m, 1.42, 1.42, 1.9, 0.5, W);
      barrel(m, 0.5, 1.6, 0.1);
      crate(m, 0.8, 1.6, 0.24, 0.1);
    },
    m_farm: (m, t) => {
      m.box(-0.25, -0.3, 0, 1.15, 1, 0.6, PLASTER);
      for (const x of [-0.8, 0.3]) m.box(x, 0.21, 0, 0.07, 0.05, 0.6, WOOD);
      m.box(-0.25, 0.21, 0.3, 1.15, 0.05, 0.06, WOOD);
      m.roof(-0.25, -0.3, 0.6, 1.4, 1.3, 0.65, THATCH, PLASTER);
      doorY(m, -0.3, 0.2, 0.24, 0.42);
      winX(m, 0.33, -0.3, 0.2, 0.18, 0.18);
      m.box(-0.55, -0.45, 0.7, 0.2, 0.2, 0.65, STONE);
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < 5; j++)
          m.cyl(-0.7 + j * 0.33, 0.48 + i * 0.13, 0, 0.05, 0.02, 0.22, c(0xe3bd4a, 'thatch'), 5);
      for (let i = 0; i < 6; i++) m.box(-0.9 + i * 0.36, 0.95, 0, 0.05, 0.05, 0.24, WOODL);
      m.box(0, 0.95, 0.13, 1.85, 0.03, 0.05, WOODL);
      m.ball(0.66, -0.35, 0.16, 0.22, 0.22, 0.2, THATCH, 9);
      m.box(0.38, 0.2, 0.52, 0.08, 0.3, 0.08, team(t));
    },
    m_camp: (m, t) => {
      for (const [x, y] of [
        [-0.75, -0.75],
        [0.35, -0.75],
        [-0.75, 0.25],
        [0.35, 0.25],
      ])
        m.box(x, y, 0, 0.1, 0.1, 0.75, WOOD);
      m.box(-0.2, -0.72, 0, 1.1, 0.06, 0.7, WOODL);
      m.roof(-0.2, -0.25, 0.75, 1.35, 1.25, 0.45, roofM(t), WOODL);
      logs(m, -0.2, -0.25, 0.8);
      logs(m, 0.1, 0.7, 1.2);
      m.cyl(0.72, -0.1, 0, 0.16, 0.15, 0.22, WOODL, 9);
      m.limb([0.72, -0.1, 0.24], [0.9, 0.08, 0.5], 0.02, 0.02, SHAFT, 5);
      m.box(0.72, -0.12, 0.2, 0.05, 0.16, 0.1, STEEL);
    },
    m_barracks: (m, t) => {
      const R = roofM(t);
      m.box(-0.2, -0.45, 0, 2.3, 1.6, 0.95, STONE);
      m.roof(-0.2, -0.45, 0.95, 2.55, 1.9, 0.85, R, PLASTER);
      m.box(0.95, 0.7, 0, 0.95, 0.95, 1.35, STONE);
      crenel(m, 1, 1, 1.35, STONE, 3);
      m.push(0.95, 0.7, 0);
      crenel(m, 1, 1, 1.35, STONE, 3);
      m.pop();
      doorY(m, -0.3, 0.37, 0.5, 0.68);
      winY(m, -0.95, 0.37, 0.42);
      doorX(m, 1.44, 0.7, 0.35, 0.55);
      winX(m, 0.97, -0.45, 0.45);
      winY(m, 0.95, 1.2, 0.8, 0.12, 0.26);
      flag(m, 0.95, 0.7, 1.35, 0.85, team(t));
      for (let i = 0; i < 3; i++) {
        m.limb([-1.1 + i * 0.3, 0.95, 0], [-1.1 + i * 0.3, 0.95, 0.55], 0.025, 0.025, SHAFT, 5);
        m.ball(-1.1 + i * 0.3, 0.97, 0.42, 0.11, 0.05, 0.12, i % 2 ? team(t) : WHITE, 8);
      }
      m.box(-0.8, 0.95, 0.28, 0.9, 0.04, 0.05, SHAFT);
      barrel(m, 0.15, 1.15);
    },
    m_smithy: (m, t) => {
      m.box(-0.35, -0.35, 0, 1.8, 1.7, 0.85, STONED);
      m.roof(-0.35, -0.35, 0.85, 2.05, 1.95, 0.75, roofM(t), PLASTER, true);
      m.box(-1, -0.95, 0, 0.55, 0.55, 2.1, STONE, 0.85);
      m.cyl(-1, -0.95, 2.05, 0.15, 0.15, 0.08, GLOW, 8);
      doorY(m, -0.7, 0.51, 0.36, 0.56);
      m.box(0.1, 0.53, 0.08, 0.5, 0.08, 0.5, GLOW);
      m.box(0.1, 0.5, 0, 0.7, 0.08, 0.7, STONE);
      m.box(1.05, 0.1, 0.75, 0.1, 1.5, 0.06, WOOD);
      for (const y of [-0.6, 0.8]) m.box(1.1, y, 0, 0.08, 0.08, 0.78, WOOD);
      m.quad([0.5, 0.9, 0.95], [0.5, -0.7, 0.95], [1.2, -0.7, 0.78], [1.2, 0.9, 0.78], c(0xa87a48, 'wood'));
      m.quad([1.2, 0.9, 0.78], [1.2, -0.7, 0.78], [0.5, -0.7, 0.95], [0.5, 0.9, 0.95], WOODL);
      m.box(0.85, 0.5, 0, 0.22, 0.16, 0.28, DARK);
      m.box(0.85, 0.5, 0.26, 0.4, 0.18, 0.1, IRON);
      m.cyl(0.3, 1.1, 0, 0.17, 0.17, 0.26, WOODL, 10);
      m.box(0.85, 1.1, 0, 0.5, 0.3, 0.18, c(0x25232b, 'rock'));
      winX(m, 0.56, -0.7, 0.3, 0.2, 0.2, GLOW);
      flag(m, -0.35, -0.35, 1.6, 0.5, team(t));
    },
    m_tower: (m, t) => {
      m.box(0, 0, 0, 1.5, 1.5, 0.2, STONED, 0.92);
      m.box(0, 0, 0.2, 1.12, 1.12, 1.65, STONE, 0.86);
      m.box(0, 0, 1.8, 1.3, 1.3, 0.18, STONED);
      crenel(m, 1.3, 1.3, 1.98, STONE, 3);
      for (const [x, y] of [
        [-0.42, -0.42],
        [0.42, -0.42],
        [-0.42, 0.42],
        [0.42, 0.42],
      ])
        m.box(x, y, 1.98, 0.08, 0.08, 0.5, WOOD);
      m.box(0, 0, 2.46, 1.35, 1.35, 0.6, roofM(t), 0.04);
      doorY(m, 0, 0.57, 0.26, 0.45);
      winY(m, 0, 0.52, 1.1, 0.08, 0.3, DARK);
      winX(m, 0.52, 0, 1.1, 0.08, 0.3, DARK);
      flag(m, 0, 0, 3, 0.45, team(t));
    },
    m_sanctum: (m, t) => {
      const R = roofM(t);
      m.box(0, 0, 0, 2.7, 2.7, 0.12, WHITE);
      m.box(-0.15, -0.2, 0.12, 1.3, 2.1, 1.05, PLASTER);
      m.roof(-0.15, -0.2, 1.17, 1.55, 2.3, 0.85, R, PLASTER, true);
      m.box(-0.15, 0.95, 0.12, 0.7, 0.5, 1.6, STONE);
      m.box(-0.15, 0.95, 1.7, 0.85, 0.65, 0.8, R, 0.03);
      m.ball(-0.15, 0.95, 2.55, 0.08, 0.08, 0.12, GOLD, 8);
      doorY(m, -0.15, 1.2, 0.34, 0.58, GOLD);
      m.push(-0.15, 1.22, 1.15, 0, 0, PI / 2);
      m.cyl(0, 0, -0.03, 0.2, 0.2, 0.06, c(0x9fd8ff, 0, 0.9), 12);
      m.pop();
      for (const y of [-0.9, -0.4, 0.1]) winX(m, 0.5, y, 0.45, 0.16, 0.45, c(0x9fd8ff, 0, 0.8));
      m.cyl(1, 0.85, 0.12, 0.32, 0.36, 0.16, STONE, 12);
      m.cyl(1, 0.85, 0.24, 0.26, 0.26, 0.05, c(0x7fd0ff, 0, 0.7), 12);
      m.cyl(1, 0.85, 0.2, 0.06, 0.05, 0.4, STONE, 7);
      m.ball(1, 0.85, 0.66, 0.09, 0.09, 0.09, GOLD, 8);
      flag(m, 1.1, -1.1, 0.1, 1.3, team(t));
    },
    m_workshop: (m, t) => {
      m.box(-0.35, -0.4, 0, 1.9, 1.8, 0.95, WOODL);
      for (const x of [-1.28, 0.58]) for (const y of [-1.28, 0.48]) m.box(x, y, 0, 0.14, 0.14, 1, WOOD);
      m.roof(-0.35, -0.4, 0.95, 2.2, 2.1, 0.7, roofM(t), WOODL);
      m.box(-0.35, 0.5, 0, 1, 0.08, 0.8, WOOD);
      m.box(-0.35, 0.53, 0, 0.86, 0.06, 0.72, DARK);
      winX(m, 0.61, -0.4, 0.4);
      m.at(1.02, -0.5, 0.32, 0, q => {
        q.push(0, 0, 0, 0, 0, 0);
        wheels(q, 0.3, [0], 0.0, 0);
        q.pop();
      });
      m.limb([1.1, 0.9, 0], [1.1, 0.9, 1.6], 0.06, 0.05, WOOD, 7);
      m.limb([1.1, 0.9, 1.55], [0.35, 0.95, 1.75], 0.05, 0.035, WOODL, 6);
      m.limb([0.4, 0.95, 1.72], [0.4, 0.95, 0.9], 0.012, 0.012, DARK, 4);
      m.box(0.4, 0.95, 0.65, 0.24, 0.24, 0.24, STONED);
      logs(m, -0.6, 1.1, 0.9);
      crate(m, 1.15, 0.35);
      flag(m, -1.28, 0.48, 1, 0.7, team(t));
    },
    c_hall: (m, t) => {
      const W = team(t),
        R = c([0x35528e, 0x7c2d22, 0x553480, 0x2f6b48][t], 'thatch');
      m.cyl(0, 0, 0, 1.95, 1.8, 0.18, OBS, 16);
      m.cyl(-0.1, -0.1, 0.15, 1.4, 1.2, 1.05, SLAG, 9);
      m.cyl(-0.1, -0.1, 1.15, 1.55, 0.5, 0.95, R, 9);
      m.cyl(-0.1, -0.1, 2.05, 0.5, 0.42, 0.2, IRON, 9);
      m.cyl(-0.1, -0.1, 2.2, 0.36, 0.36, 0.06, HOT, 9);
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * 6.283 + 0.2;
        spike(
          m,
          -0.1 + Math.cos(a) * 1.35,
          -0.1 + Math.sin(a) * 1.35,
          0.9,
          Math.cos(a) * 0.75,
          Math.sin(a) * 0.75,
          1.15,
          0.11,
        );
      }
      m.box(-0.1, 1.25, 0.1, 1, 0.6, 0.95, SLAG, 0.85);
      m.box(-0.1, 1.54, 0.1, 0.55, 0.1, 0.7, GLOW);
      for (const s of [-1, 1]) {
        spike(m, -0.1 + s * 0.5, 1.6, 0.1, -s * 0.55, 0, 1.35, 0.1);
        brazier(m, -0.1 + s * 0.95, 1.6, 0.6);
      }
      m.box(1.15, -0.1, 0.5, 0.2, 0.28, 0.34, GLOW);
      m.box(1.02, 0.55, 0.5, 0.2, 0.24, 0.3, GLOW);
      flag(m, -1.4, 0.9, 0.1, 1.8, W);
      flag(m, 1.3, -1.1, 0.1, 1.8, W);
      m.quad([0.18, 1.6, 1.12], [-0.38, 1.6, 1.12], [-0.32, 1.62, 0.82], [0.12, 1.62, 0.82], W);
    },
    c_farm: (m, t) => {
      m.ball(-0.15, -0.2, 0, 0.75, 0.7, 0.8, HIDE, 10, 0);
      m.box(-0.15, 0.42, 0, 0.42, 0.3, 0.42, DARK, 0.8);
      m.box(-0.15, 0.55, 0, 0.26, 0.08, 0.3, GLOW);
      for (let i = 0; i < 4; i++) {
        const y = -0.62 + i * 0.28,
          r = Math.sqrt(1 - ((y + 0.2) / 0.78) ** 2);
        for (const s of [-1, 1]) {
          m.limb([-0.15 + s * 0.77 * r, y, 0], [-0.15 + s * 0.55 * r, y, 0.62 * r], 0.05, 0.045, BONE, 6);
          m.limb([-0.15 + s * 0.55 * r, y, 0.62 * r], [-0.15, y, 0.86 * r], 0.045, 0.04, BONE, 6);
        }
      }
      m.box(-0.15, -0.2, 0.74, 0.5, 0.1, 0.1, team(t));
      m.cyl(0.68, 0.5, 0, 0.16, 0.2, 0.22, DARK, 9);
      m.cyl(0.68, 0.5, 0.2, 0.16, 0.16, 0.03, c(0x9a4a2a), 9);
      m.ball(0.6, -0.6, 0.1, 0.14, 0.1, 0.1, BONE, 8);
    },
    c_camp: (m, t) => {
      for (const [x, y] of [
        [-0.7, -0.7],
        [0.4, -0.7],
        [-0.7, 0.3],
        [0.4, 0.3],
      ])
        spike(m, x, y, 0, 0.06, 0.06, 1.05, 0.07);
      m.quad([-0.85, 0.45, 0.62], [0.5, 0.45, 0.62], [0.5, -0.8, 0.85], [-0.85, -0.8, 0.85], HIDE);
      m.quad([-0.85, -0.8, 0.84], [0.5, -0.8, 0.84], [0.5, 0.45, 0.61], [-0.85, 0.45, 0.61], HIDE);
      logs(m, -0.15, -0.2, 0.85, 0.1);
      m.cyl(0.6, 0.65, 0, 0.3, 0.24, 0.2, OBS, 9);
      m.cyl(0.6, 0.65, 0.16, 0.2, 0, 0.4, GLOW, 7);
      logs(m, -0.4, 0.7, 0.8);
      m.box(-0.17, 0.47, 0.5, 0.5, 0.03, 0.18, team(t));
    },
    c_barracks: (m, t) => {
      m.cyl(0, 0, 0, 1.42, 1.36, 0.14, OBS, 14);
      tent(m, -0.55, -0.5, 0.85, 1.5, HIDE, team(t));
      tent(m, 0.65, -0.6, 0.55, 1.05, HIDE, team(t));
      m.box(-0.5, 0.3, 0.1, 0.36, 0.1, 0.58, DARK);
      for (let i = 0; i < 15; i++) {
        const a = -0.55 + (i / 14) * 4.3 + 1.2;
        if (i === 5 || i === 6) continue;
        spike(
          m,
          Math.cos(a) * 1.35,
          Math.sin(a) * 1.35,
          0.05,
          Math.cos(a) * 0.12,
          Math.sin(a) * 0.12,
          0.75,
          0.075,
          c(0x7b5a44),
        );
      }
      brazier(m, 0.25, 0.75, 0.35);
      m.limb([0.95, 0.55, 0.1], [0.95, 0.55, 0.75], 0.035, 0.035, SHAFT, 5);
      m.ball(0.95, 0.55, 0.8, 0.11, 0.1, 0.11, BONE, 8);
      axe(1.2)(m, k => [0.65 + k * 0.5, 0.3, 0.3 + k], [0.45, 0.9], 0.3);
      flag(m, -1.1, 0.55, 0.1, 1.5, team(t));
    },
    c_smithy: (m, t) => {
      m.box(0, 0, 0, 2.6, 2.6, 0.12, OBS, 0.95);
      m.box(-0.4, -0.4, 0.1, 1.5, 1.5, 0.85, SLAG, 0.85);
      m.cyl(-0.4, -0.4, 0.9, 0.72, 0.4, 1, OBS, 9);
      m.cyl(-0.4, -0.4, 1.88, 0.42, 0.46, 0.1, IRON, 9);
      m.cyl(-0.4, -0.4, 1.95, 0.34, 0.34, 0.05, HOT, 9);
      m.box(-0.4, 0.33, 0.1, 0.55, 0.1, 0.48, GLOW);
      m.box(0.33, -0.4, 0.15, 0.1, 0.42, 0.4, GLOW);
      m.box(-0.4, 0.85, 0.1, 0.28, 0.95, 0.05, HOT);
      m.box(0.7, 0.75, 0.1, 0.3, 0.2, 0.26, DARK);
      m.box(0.7, 0.75, 0.34, 0.5, 0.24, 0.1, IRON);
      for (const [x, y] of [
        [-1.05, -1.05],
        [0.35, -1.1],
        [-1.1, 0.35],
      ])
        spike(m, x, y, 0.1, x * 0.12, y * 0.12, 1.5, 0.1);
      m.box(1, -0.6, 0.1, 0.5, 0.7, 0.22, c(0x2a2529, 'rock'));
      flag(m, 1.05, 0.1, 0.1, 1.3, team(t));
    },
    c_tower: (m, t) => {
      m.cyl(0, 0, 0, 0.78, 0.62, 0.25, OBS, 8);
      m.cyl(0, 0, 0.2, 0.5, 0.3, 1.6, OBS, 6);
      for (let i = 0; i < 4; i++) {
        const a = (i * PI) / 2 + PI / 4;
        m.limb(
          [Math.cos(a) * 0.6, Math.sin(a) * 0.6, 0.1],
          [Math.cos(a) * 0.36, Math.sin(a) * 0.36, 1.3],
          0.09,
          0.05,
          IRON,
          6,
        );
        spike(
          m,
          Math.cos(a) * 0.28,
          Math.sin(a) * 0.28,
          1.6,
          Math.cos(a) * 0.45,
          Math.sin(a) * 0.45,
          0.85,
          0.08,
          IRON,
        );
      }
      m.cyl(0, 0, 1.75, 0.36, 0.44, 0.12, IRON, 8);
      m.ball(0, 0, 2.15, 0.27, 0.27, 0.32, HOT, 10);
      m.ball(0, 0, 2.15, 0.3, 0.3, 0.2, GLOW, 8);
      for (const z of [0.5, 0.95]) {
        m.box(0, 0.44 - z * 0.12, z, 0.06, 0.06, 0.28, GLOW);
        m.box(0.44 - z * 0.12, 0, z, 0.06, 0.06, 0.28, GLOW);
      }
      m.box(0, 0.52, 0.9, 0.3, 0.03, 0.5, team(t));
    },
    c_sanctum: (m, t) => {
      m.cyl(0, 0, 0, 1.42, 1.36, 0.14, OBS, 16);
      m.cyl(0, 0, 0.13, 0.95, 0.95, 0.03, c(0x7ed63a, 0, 0.65), 16);
      m.cyl(0, 0, 0.14, 0.8, 0.8, 0.04, OBS, 16);
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * 6.283 + 0.3,
          x = Math.cos(a) * 1.15,
          y = Math.sin(a) * 1.15;
        m.at(x, y, 0.1, a, q => {
          q.box(0, 0, 0, 0.24, 0.34, y + x > 0.9 ? 0.6 : 1.25, OBS, 0.75);
          q.box(-0.11, 0, 0.3, 0.06, 0.1, 0.25, c(0xa8ff4a, 0, 0.9));
        });
      }
      m.cyl(0, 0, 0.15, 0.4, 0.3, 0.5, SLAG, 8);
      m.cyl(0, 0, 0.6, 0.22, 0.36, 0.18, IRON, 9);
      m.cyl(0, 0, 0.74, 0.3, 0.3, 0.05, c(0xa8ff4a, 0, 1), 9);
      m.ball(0, 0, 1.25, 0.17, 0.17, 0.24, c(0xc9ff7a, 0, 1), 7);
      flag(m, -1.15, 0.9, 0.1, 1.5, team(t));
      flag(m, 0.9, -1.15, 0.1, 1.5, team(t));
    },
    c_workshop: (m, t) => {
      m.box(0, 0, 0, 2.6, 2.6, 0.12, OBS, 0.95);
      m.box(-0.5, -0.5, 0.1, 1.45, 1.45, 1.15, SLAG, 0.9);
      m.box(-0.5, -0.5, 1.25, 1.55, 1.55, 0.15, IRON);
      for (const s of [-1, 1]) spike(m, -0.5 + s * 0.7, -0.5 - s * 0.7, 1.3, s * 0.3, -s * 0.3, 0.8, 0.09);
      m.cyl(-0.5, -0.5, 1.38, 0.45, 0.5, 0.22, DARK, 11);
      m.cyl(-0.5, -0.5, 1.58, 0.42, 0.42, 0.03, HOT, 11);
      m.box(-0.5, 0.22, 0.1, 0.75, 0.1, 0.78, IRON);
      m.box(-0.5, 0.26, 0.1, 0.6, 0.08, 0.66, GLOW);
      m.cyl(0.75, 0.5, 0.1, 0.4, 0.48, 0.4, DARK, 12);
      m.cyl(0.75, 0.5, 0.48, 0.42, 0.42, 0.03, HOT, 12);
      m.limb([0.2, -0.5, 0.9], [0.75, 0.1, 0.8], 0.08, 0.08, IRON, 7);
      m.limb([0.75, 0.1, 0.8], [0.75, 0.4, 0.5], 0.08, 0.06, IRON, 7);
      m.limb([1, -0.9, 0.1], [1, -0.9, 1.7], 0.06, 0.05, IRON, 6);
      m.limb([1, -0.9, 1.65], [0.4, -0.3, 1.95], 0.05, 0.04, IRON, 6);
      m.ball(-0.3, 0.95, 0.2, 0.16, 0.16, 0.16, OBS, 7);
      m.ball(0, 1.05, 0.2, 0.15, 0.15, 0.15, OBS, 7);
      flag(m, -1.15, 0.5, 0.1, 1.6, team(t));
    },
    'ember-mine': m => {
      const R = dice(5).fraction,
        RK = c(0x8d8375, 'rock'),
        RD = c(0x6f675e, 'rock');
      m.ball(-0.35, -0.35, 0, 1.15, 1.1, 1.35, RK, 7, 0);
      m.ball(0.5, -0.6, 0, 0.8, 0.75, 0.85, RD, 6, 0);
      m.ball(-0.8, 0.45, 0, 0.62, 0.6, 0.75, RD, 6, 0);
      m.ball(0.75, 0.35, 0, 0.5, 0.5, 0.45, RK, 6, 0);
      m.box(0.05, 0.72, 0, 0.8, 0.35, 0.78, WOOD);
      m.box(0.05, 0.8, 0, 0.56, 0.28, 0.62, c(0x120d0a));
      m.box(0.05, 0.86, 0.74, 0.95, 0.2, 0.12, WOODL);
      for (const s of [-1, 1]) m.box(0.05 + s * 0.38, 0.92, 0, 0.12, 0.12, 0.76, WOODL);
      for (let i = 0; i < 16; i++) {
        const a = R() * 6.28,
          d = 0.55 + R() * 0.65,
          x = Math.cos(a) * d - 0.1,
          y = Math.sin(a) * d - 0.1,
          z = Math.max(0, 1.1 - d * 0.85) * (0.7 + R() * 0.4);
        m.at(x, y, z, a, q => q.box(0, 0, 0, 0.15, 0.13, 0.15, c(0xffcf45, 0, 0.35), 0.5));
      }
      for (const [x, y] of [
        [-0.5, 1.2],
        [0.7, 1.1],
        [0.95, 0.95],
      ])
        m.ball(x, y, 0.06, 0.13, 0.12, 0.1, c(0xffcf45, 0, 0.3), 6);
      m.box(0.05, 1.25, 0, 0.4, 0.3, 0.2, IRON, 1.2);
      m.ball(0.05, 1.25, 0.22, 0.17, 0.13, 0.1, GOLD, 7);
    },
    m_spire: (m, t) => {
      const S = c(0xf6e2a0, 0, 1);
      m.cyl(0, 0, 0, 1.95, 1.85, 0.2, STONED, 16);
      m.cyl(0, 0, 0.2, 1.6, 1.5, 0.2, WHITE, 16);
      m.cyl(0, 0, 0.4, 0.95, 0.62, 1.5, WHITE, 12);
      m.cyl(0, 0, 1.88, 0.78, 0.78, 0.14, GOLD, 12);
      m.cyl(0, 0, 2, 0.56, 0.34, 1.4, WHITE, 12);
      m.cyl(0, 0, 3.38, 0.52, 0.52, 0.12, GOLD, 12);
      m.ball(0, 0, 3.85, 0.34, 0.34, 0.36, S, 12);
      for (let i = 0; i < 8; i++) {
        const a = (i * PI) / 4;
        m.limb(
          [Math.cos(a) * 0.4, Math.sin(a) * 0.4, 3.5],
          [Math.cos(a) * 0.72, Math.sin(a) * 0.72, 4.15],
          0.04,
          0.004,
          GOLD,
          5,
        );
      }
      for (let i = 0; i < 4; i++) {
        const a = (i * PI) / 2 + PI / 4,
          x = Math.cos(a) * 1.3,
          y = Math.sin(a) * 1.3;
        m.cyl(x, y, 0.35, 0.2, 0.16, 1.15, WHITE, 9);
        m.ball(x, y, 1.62, 0.13, 0.13, 0.15, S, 8);
        m.limb([x, y, 1.4], [x * 0.45, y * 0.45, 1.95], 0.05, 0.04, GOLD, 6);
      }
      doorY(m, 0, 0.88, 0.4, 0.7, GOLD);
      flag(m, 1.45, 0.2, 0.2, 1.5, team(t));
      flag(m, 0.2, 1.45, 0.2, 1.5, team(t));
    },
    c_pyre: (m, t) => {
      m.cyl(0, 0, 0, 0.95, 0.8, 0.3, OBS, 10);
      m.cyl(0, 0, 0.28, 0.6, 0.72, 0.3, SLAG, 10);
      m.cyl(0, 0, 0.55, 0.62, 0.62, 0.05, HOT, 10);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * 6.283;
        spike(m, Math.cos(a) * 0.75, Math.sin(a) * 0.75, 0.2, Math.cos(a) * 0.3, Math.sin(a) * 0.3, 1.2, 0.1);
      }
      m.cyl(0, 0, 0.55, 0.5, 0.12, 0.9, GLOW, 7);
      m.cyl(0.05, 0.05, 0.7, 0.3, 0, 1.2, HOT, 6);
    },
    c_throne: (m, t) => {
      m.cyl(0, 0, 0, 1.95, 1.7, 0.35, OBS, 12);
      m.cyl(0, 0, 0.33, 1.45, 1.35, 0.25, SLAG, 12);
      m.cyl(0, 0, 0.34, 1.62, 1.62, 0.03, GLOW, 12);
      m.box(-0.35, -0.35, 0.55, 1.3, 1.3, 0.7, OBS, 0.85);
      m.box(-0.75, -0.75, 0.55, 0.9, 0.9, 2.7, OBS, 0.55);
      for (const [x, y, h] of [
        [-1.15, 0, 2.1],
        [0, -1.15, 2.1],
        [-1.2, -1.2, 1.6],
        [-1.3, 0.7, 1.4],
        [0.7, -1.3, 1.4],
      ])
        spike(m, x, y, 0.3, x * 0.35, y * 0.35, h, 0.2, OBS);
      m.box(-0.2, -0.2, 1.22, 0.8, 0.8, 0.12, GLOW);
      for (const [x, y] of [
        [-0.55, 0.32],
        [0.32, -0.55],
      ])
        m.box(x, y, 1.2, 0.3, 0.3, 0.5, OBS);
      m.ball(-0.55, -0.55, 2.2, 0.2, 0.2, 0.28, HOT, 9);
      m.box(0.55, 0.55, 0.5, 0.75, 0.75, 0.14, SLAG);
      m.box(0.95, 0.95, 0.3, 0.7, 0.7, 0.14, SLAG);
      for (const [x, y] of [
        [1.45, 0.3],
        [0.3, 1.45],
      ])
        brazier(m, x, y, 0.9);
      m.quad([-0.36, 0.33, 1.2], [-0.75, 0.33, 1.2], [-0.72, 0.36, 0.6], [-0.4, 0.36, 0.6], team(t));
    },
  };

  // m_worker is march-worker, and c_worker cinder-worker.
  const named = table => Object.fromEntries(Object.entries(table).map(([key, draw]) => [key.replace(/^m_/, 'march-').replace(/^c_/, 'cinder-'), draw]));

  // `m` is a mesh to add to.
  return Object.fromEntries(Object.entries(named(BM)).map(([id, draw]) => [id, (team = 0, m = new Sprites.Mesh()) => {
    draw(m, team);
    return m;
  }]));
});
