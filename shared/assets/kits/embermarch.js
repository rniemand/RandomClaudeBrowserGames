// Kit: materials, team colours, an axe and a cart's wheels for models that `Sprites.Mesh` builds. Made for Embermarch, and used by its packs.
// Needs: sprites.js.
Assets.kit('embermarch', () => {
  const TEAM = [0x3b74e0, 0xd8482a, 0x8a4fd0, 0x3fa86a];
  const PI = Math.PI,
    c = (h, p, e) => ({ c: h, p, e });
  const SKIN = c(0xe2ad84),
    CHAR = c(0x6d5a58, 'fur'),
    STEEL = c(0xb9c4d2),
    DARK = c(0x3b3a44),
    IRON = c(0x6f7684),
    WOOD = c(0x8a5d36, 'wood'),
    WOODL = c(0xa87a48, 'wood'),
    LEATHER = c(0x74492b),
    BOOT = c(0x3c2a20),
    CLOTH = c(0xcdbb95),
    GOLD = c(0xf0bf3f),
    BONE = c(0xe0d5b8),
    GLOW = c(0xff7a22, 0, 0.9),
    HOT = c(0xffc04a, 0, 1),
    STONE = c(0xa9a79f, 'brick'),
    STONED = c(0x86858a, 'brick'),
    PLASTER = c(0xe0d2b0),
    THATCH = c(0xc79f4e, 'thatch'),
    SLAG = c(0x4b4147, 'brick'),
    HIDE = c(0x8c5f45, 'thatch'),
    OBS = c(0x3a323c, 'rock'),
    WIN = c(0xffd98a, 0, 0.85),
    DOOR = c(0x4a2f1d, 'wood'),
    WHITE = c(0xf2ead8),
    SHAFT = c(0x7a522e);
  const roofM = t => c([0x3e64a8, 0xa03a28, 0x6b45a0, 0x3d8a5c][t], 'tile'),
    team = t => c(TEAM[t]);
  function wheels(m, r, xs, y, a, mat = WOOD) {
    for (const x of xs)
      for (const s of [-1, 1])
        m.at(x, y * s, r, 0, q => {
          q.push(0, 0, 0, 0, a || 0);
          q.push(0, 0, 0, 0, 0, PI / 2);
          q.cyl(0, 0, -0.04, r, r, 0.08, mat, 12);
          q.cyl(0, 0, -0.06, 0.05, 0.05, 0.12, IRON, 7);
          q.pop();
          for (let i = 0; i < 3; i++) q.box(0, 0.0, -r * 0.9, 0.05, 0.1, r * 1.8, WOODL);
          q.pop();
        });
  }
  const axe =
    (big = 1) =>
    (m, pt, d, y) => {
      m.limb(pt(-0.12), pt(0.42 * big), 0.022, 0.022, SHAFT, 5);
      const a = pt(0.34 * big);
      m.at(
        a[0],
        y,
        a[2],
        0,
        q => {
          q.box(0.09, 0, -0.1, 0.13, 0.035, 0.2, IRON, 1, 0.5);
          q.box(-0.06, 0, -0.03, 0.06, 0.03, 0.06, IRON);
        },
        Math.atan2(d[1], d[0]) - PI / 2,
      );
    };

  return { PI, c, SKIN, CHAR, STEEL, DARK, IRON, WOOD, WOODL, LEATHER, BOOT, CLOTH, GOLD, BONE, GLOW, HOT, STONE, STONED, PLASTER, THATCH, SLAG, HIDE, OBS, WIN, DOOR, WHITE, SHAFT, TEAM, roofM, team, wheels, axe };
});
