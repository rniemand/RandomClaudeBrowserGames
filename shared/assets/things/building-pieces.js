// Things: pieces that a mouse builds with: bricks, tiles, thimbles, stamps and buttons, and lost things. Pieces are { geometry, material }. First made for Rubble and Squeak. How to use it: ../README.md.
// Needs: scene.js, kits/rubble-and-squeak.js.
Assets.pack('things/building-pieces', {
  'piece-brick': { title: 'Brick', tags: 'brick building small' },
  'piece-half': { title: 'Half brick', tags: 'brick building small' },
  'piece-beam': { title: 'Beam', tags: 'brick building small' },
  'piece-longbeam': { title: 'Long beam', tags: 'brick building small' },
  'piece-tile': { title: 'Tile', tags: 'brick building small' },
  'piece-ridge': { title: 'Ridge', tags: 'brick building small' },
  'piece-stick': { title: 'Stick', tags: 'brick building small' },
  'piece-window': { title: 'Window', tags: 'brick building small' },
  'piece-door': { title: 'Door', tags: 'brick building small' },
  'piece-rounddoor': { title: 'Round door', tags: 'brick building small' },
  'piece-thimble': { title: 'Thimble', tags: 'brick building small' },
  'piece-acorn': { title: 'Acorn cap', tags: 'brick building small' },
  'piece-smallacorn': { title: 'Small acorn cap', tags: 'brick building small' },
  'piece-feather': { title: 'Feather', tags: 'brick building small' },
  'piece-button': { title: 'Button', tags: 'brick building small' },
  'piece-stamp': { title: 'Stamp', tags: 'brick building small' },
  'piece-reel': { title: 'Cotton reel', tags: 'brick building small' },
  'piece-bell': { title: 'Bell', tags: 'brick building small' },
  'piece-watch': { title: 'Watch', tags: 'brick building small' },
  'piece-umbrella': { title: 'Umbrella', tags: 'brick building small' },
  'piece-shoe': { title: 'Lucky shoe', tags: 'brick building small' },
  'piece-flag': { title: 'Flag', tags: 'brick building small' },
  'mouse-lost': { title: 'Something lost in a garden', tags: 'find button marble key coin bead dice ring shell block paperclip', looks: { Button: ['button', 0], Marble: ['marble', 0], Key: ['key', 0], Coin: ['coin', 0], Bead: ['bead', 0], Die: ['die', 0], Ring: ['ring', 0], Shell: ['shell', 0], Block: ['block', 0], Clip: ['clip', 0] } },
}, () => {
  const { tint, metric, placed, worn, picture, M, DOT, glowing, matter, mixed } = Assets.kit('rubble-and-squeak');

  // Parts of [geometry, material, colour] become one shape and its list of materials.
  const assemble = parts => {
    const by = new Map();
    for (const [g, m, color] of parts) {
      const flat = g.index ? g.toNonIndexed() : g;
      if (color !== undefined || !flat.attributes.color) tint(flat, color ?? 0xffffff);
      if (!flat.attributes.uv) metric(flat);
      (by.get(m) ?? by.set(m, []).get(m)).push(flat);
    }
    const mats = [...by.keys()], each = mats.map(m => (by.get(m).length > 1 ? THREE.mergeGeometries(by.get(m)) : by.get(m)[0]));
    return mats.length === 1 ? { geometry: each[0], material: mats[0] } : { geometry: THREE.mergeGeometries(each, true), material: mats };
  };
  const box = (w, h, d, at, turn) => placed(worn(w, h, d, Math.min(w, h, d) * 0.12), at, turn);

  const stampPicture = () => picture(256, 304, (c, w, h) => {
    c.fillStyle = '#f4ecd6'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#35607d'; c.fillRect(24, 24, w - 48, h - 48);
    c.fillStyle = '#7fb0c4'; c.beginPath(); c.arc(w / 2, 145, 82, 0, 7); c.fill();
    c.fillStyle = '#f4ecd6';
    for (const x of [88, 168]) { c.beginPath(); c.arc(x, 105, 30, 0, 7); c.fill(); }
    c.beginPath(); c.ellipse(w / 2, 155, 50, 56, 0, 0, 7); c.fill();
    c.fillStyle = '#d98f88'; for (const x of [88, 168]) { c.beginPath(); c.arc(x, 107, 18, 0, 7); c.fill(); }
    c.beginPath(); c.arc(w / 2, 178, 9, 0, 7); c.fill();
    c.fillStyle = '#26323a'; for (const x of [108, 148]) { c.beginPath(); c.arc(x, 148, 7, 0, 7); c.fill(); }
    c.fillStyle = '#e2ad3c'; c.beginPath(); c.moveTo(92, 92); c.lineTo(98, 56); c.lineTo(114, 78); c.lineTo(128, 48); c.lineTo(142, 78); c.lineTo(158, 56); c.lineTo(164, 92); c.fill();
    c.fillStyle = '#f4ecd6'; c.font = 'bold 34px Georgia, serif'; c.textAlign = 'center'; c.fillText('1 CRUMB', w / 2, 262);
    c.strokeStyle = 'rgba(40,30,30,.55)'; c.lineWidth = 5;
    for (const r of [46, 58]) { c.beginPath(); c.arc(214, 60, r, 1, 4); c.stroke(); }
  });
  const dialPicture = () => picture(256, 256, c => {
    c.fillStyle = '#f3eddc'; c.fillRect(0, 0, 256, 256);
    c.translate(128, 128);
    c.fillStyle = c.strokeStyle = '#2c2a28';
    c.font = 'bold 30px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    for (let i = 1; i <= 12; i++) c.fillText(String(i), Math.sin(i * Math.PI / 6) * 92, -Math.cos(i * Math.PI / 6) * 92);
    for (let i = 0; i < 60; i++) { c.save(); c.rotate(i * Math.PI / 30); c.fillRect(-1, -118, 2, i % 5 ? 6 : 11); c.restore(); }
    c.lineCap = 'round';
    for (const [a, l, w] of [[-1.05, 52, 9], [0.9, 78, 6]]) { c.lineWidth = w; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.sin(a) * l, -Math.cos(a) * l); c.stroke(); }
    c.beginPath(); c.arc(0, 0, 8, 0, 7); c.fill();
  });

  // What each shape of piece is made of. Sizes come from SHAPES, in metres here.
  const MAKE = {
    brick: s => [[worn(...s.map(v => v - 0.008)), M.clay]],
    tile: s => {
      // Curved like a real pantile.
      const [w, , d] = s, g = new THREE.CylinderGeometry(w * 0.62, w * 0.66, d, 7, 1, true, -0.92, 1.84), inside = new THREE.CylinderGeometry(w * 0.55, w * 0.59, d, 7, 1, true, -0.92, 1.84);
      const turn = g2 => placed(g2, [0, -w * 0.5, 0], [Math.PI / 2, Math.PI, Math.PI]);
      const under = turn(inside), lip = placed(new THREE.CylinderGeometry(w * 0.66, w * 0.59, 0.001, 7, 1, true, -0.92, 1.84), [0, -w * 0.5, d / 2], [Math.PI / 2, Math.PI, Math.PI]);
      const n = under.attributes.normal, p = under.attributes.position;
      for (let i = 0; i < p.count; i += 3) for (const a of [p, n]) { const t = [a.getX(i + 1), a.getY(i + 1), a.getZ(i + 1)]; a.setXYZ(i + 1, a.getX(i + 2), a.getY(i + 2), a.getZ(i + 2)); a.setXYZ(i + 2, ...t); }
      for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i));
      return [[metric(turn(g)), M.clay], [metric(under), M.clay, 0xb8b8b8], [metric(lip), M.clay]];
    },
    ridge: s => {
      const g = placed(new THREE.CylinderGeometry(s[2] * 0.5, s[2] * 0.52, s[0] * 1.03, 9, 1, false, -Math.PI / 2 - 0.25, Math.PI + 0.5), [0, -s[1] * 0.35, 0], [0, 0, Math.PI / 2]);
      return [[metric(g), M.clay]];
    },
    stick: s => {
      const shape = new THREE.Shape(), r = s[0] * 0.48, l = s[2] / 2 - r;
      shape.absarc(0, l, r, 0, Math.PI);
      shape.absarc(0, -l, r, Math.PI, Math.PI * 2);
      const g = placed(new THREE.ExtrudeGeometry(shape, { depth: s[1] - 0.04, bevelSize: 0.015, bevelThickness: 0.02, bevelSegments: 1, curveSegments: 6 }), [0, -s[1] / 2 + 0.02, 0], [-Math.PI / 2, 0, 0]);
      return [[metric(g), M.wood]];
    },
    window: ([w, h, d]) => {
      const t = 0.085, bars = [[w, t, 0, h / 2 - t / 2], [w + 0.05, t, 0, -h / 2 + t / 2], [t, h, -w / 2 + t / 2, 0], [t, h, w / 2 - t / 2, 0], [0.05, h, 0, 0], [w, 0.05, 0, 0.02]];
      return [...bars.map(([a, b, x, y]) => [box(a, b, d * 0.62, [x, y, 0]), M.wood, 0xf1eee4]), [new THREE.BoxGeometry(w - t, h - t, 0.03), M.glass]];
    },
    door: ([w, h, d]) => {
      const t = 0.09, a = 1.25, lw = w - t * 2;
      const leaf = [[box(lw, h - t, 0.07, [lw / 2, 0, 0]), M.wood], ...[0.27, -0.23].map(y => [box(lw * 0.64, h * 0.34, 0.03, [lw / 2, h * y, 0.045]), M.wood, 0xcfcfcf]), [placed(DOT, [lw * 0.86, 0, 0.09], [], [0.045]), M.metal, 0xe2ad3c]];
      return [[box(t, h, d * 0.9, [-w / 2 + t / 2, 0, 0]), M.wood, 0xf1eee4], [box(t, h, d * 0.9, [w / 2 - t / 2, 0, 0]), M.wood, 0xf1eee4], [box(w, t, d * 0.9, [0, h / 2 - t / 2, 0]), M.wood, 0xf1eee4],
        ...leaf.map(([g, m, c]) => [placed(g, [-w / 2 + t, -t / 2, d * 0.3], [0, -a, 0]), m, c])];
    },
    thimble: ([w, h]) => {
      const r = w / 2, parts = [[lathe([[r, -h / 2], [r * 1.03, -h / 2 + 0.03], [r * 0.97, -h / 2 + 0.07], [r * 0.84, h * 0.32], [r * 0.7, h * 0.45], [r * 0.4, h * 0.5], [0, h * 0.5]], 24), M.metal]];
      for (let y = 0; y < 5; y++) for (let i = 0; i < 14; i++) {
        const a = (i + y % 2 / 2) / 14 * 6.283, q = r * (0.955 - y * 0.026);
        parts.push([placed(new THREE.CircleGeometry(0.018, 6), [Math.sin(a) * q, -h * 0.2 + y * h * 0.12, Math.cos(a) * q], [0, a, 0]), M.metal, 0x6d7176]);
      }
      return parts;
    },
    acorn: ([w, h]) => {
      const r = w / 2, parts = [[lathe([[r * 0.8, -h / 2], [r, -h * 0.46], [r * 0.99, -h * 0.25], [r * 0.86, h * 0.05], [r * 0.58, h * 0.24], [r * 0.2, h * 0.31], [0, h * 0.32]], 30), M.clay, 0xffffff], [placed(new THREE.CylinderGeometry(0.07, 0.12, h * 0.32, 7), [0.03, h * 0.42, 0], [0, 0, -0.15]), M.wood, 0x9a8a78]];
      // Scales, row over row.
      for (let y = 0; y < 6; y++) {
        const t = y / 6, n = Math.round(30 * (1 - t * 0.72)), q = r * Math.cos(t * 1.32) * 0.99, up = -h * 0.36 + h * 0.66 * Math.sin(t * 1.4);
        for (let i = 0; i < n; i++) { const a = (i + y % 2 / 2) / n * 6.283; parts.push([placed(new THREE.ConeGeometry(0.17, 0.3, 4), [Math.sin(a) * q, up, Math.cos(a) * q], [Math.PI + 0.35 + t * 0.9, a, 0, 'YXZ'], [1, 1, 0.35]), M.clay, y % 2 ? 0xd8d0c4 : 0xf4ece0]); }
      }
      return parts;
    },
    feather: ([w, h]) => {
      const shape = new THREE.Shape();
      shape.moveTo(0, -h / 2);
      shape.bezierCurveTo(-w * 0.75, -h * 0.25, -w * 0.62, h * 0.35, 0.05, h / 2);
      shape.bezierCurveTo(w * 0.7, h * 0.3, w * 0.42, -h * 0.2, 0, -h / 2);
      const vane = new THREE.ShapeGeometry(shape, 14), p = vane.attributes.position, col = new Float32Array(p.count * 3);
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, -Math.abs(x) * 0.22); const v = 0.82 + 0.18 * Math.sin((y + Math.abs(x)) * 24); col.set([v, v, v], i * 3); }
      vane.computeVertexNormals();
      vane.setAttribute('color', new THREE.BufferAttribute(col, 3));
      return [[metric(vane.toNonIndexed()), M.dull], [placed(new THREE.CylinderGeometry(0.012, 0.035, h, 5), [0, -0.05, 0.01]), M.shiny, 0xe9dfc6]];
    },
    button: ([w, , d]) => [[placed(lathe([[0, -d / 2], [w * 0.46, -d / 2], [w / 2, -d * 0.2], [w / 2, d * 0.3], [w * 0.44, d / 2], [w * 0.36, d * 0.2], [0, d * 0.16]], 32), [], [Math.PI / 2, 0, 0]), M.shiny],
      ...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => [placed(new THREE.CircleGeometry(w * 0.07, 12), [x * w * 0.12, y * w * 0.12, d * 0.18]), M.dull, 0x2a1512])],
    stamp: ([w, h]) => {
      const teeth = [];
      for (let i = 0; i < 11; i++) for (const y of [-1, 1]) teeth.push([placed(new THREE.CircleGeometry(w * 0.034, 8), [(i / 10 - 0.5) * w * 0.94, y * h * 0.485, 0]), M.dull, 0xf4ecd6]);
      for (let i = 0; i < 13; i++) for (const x of [-1, 1]) teeth.push([placed(new THREE.CircleGeometry(w * 0.034, 8), [x * w * 0.48, (i / 12 - 0.5) * h * 0.95, 0]), M.dull, 0xf4ecd6]);
      return [[new THREE.PlaneGeometry(w * 0.96, h * 0.97).translate(0, 0, 0.004), M.stamp ??= glowing(matter({ map: stampPicture(), side: THREE.DoubleSide, vertexColors: true }))], ...teeth];
    },
    reel: ([w, h]) => {
      const r = w / 2;
      return [[lathe([[0, -h / 2], [r, -h / 2], [r, -h * 0.4], [r * 0.6, -h * 0.32], [r * 0.6, h * 0.32], [r, h * 0.4], [r, h / 2], [r * 0.25, h / 2], [r * 0.2, h * 0.4], [0, h * 0.4]], 24), M.wood],
        ...Array.from({ length: 9 }, (_, i) => [placed(new THREE.TorusGeometry(r * 0.68, h * 0.037, 5, 20), [0, (i / 8 - 0.5) * h * 0.58, 0], [Math.PI / 2, 0, 0]), M.dull, i % 2 ? 0xc4384a : 0xb52f41])];
    },
    bell: ([w, h]) => {
      const r = w / 2;
      return [[placed(BALL, [0, -h * 0.05, 0], [], [r]), M.metal], [placed(new THREE.TorusGeometry(r, 0.03, 6, 28), [0, -h * 0.05, 0], [Math.PI / 2, 0, 0]), M.metal], [placed(new THREE.TorusGeometry(0.09, 0.025, 6, 14), [0, h * 0.46, 0]), M.metal],
        [box(0.05, r * 1.02, r * 1.2, [0, -h * 0.3, 0]), M.dull, 0x1b140a]];
    },
    watch: ([w, , d]) => {
      const r = w / 2;
      return [[placed(lathe([[r * 0.84, d * 0.18], [r * 0.9, d * 0.45], [r * 0.99, d * 0.34], [r, -d * 0.3], [r * 0.9, -d / 2], [0, -d / 2]], 40), [], [Math.PI / 2, 0, 0]), M.metal, 0xe2ad3c],
        [placed(new THREE.CircleGeometry(r * 0.86, 36), [0, 0, d * 0.2]), M.dial ??= glowing(matter({ map: dialPicture(), roughness: 0.25, vertexColors: true }))], [placed(ROD, [r * 1.02, 0, 0], [0, 0, Math.PI / 2], [0.07, 0.14, 0.07]), M.metal, 0xe2ad3c],
        ...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => [box(r * 0.4, r * 0.4, d * 0.7, [x * r * 0.78, y * r * 0.78, -0.03]), M.clay, 0xcfc4ad])];
    },
    umbrella: ([w, h]) => {
      const r = w / 2, parts = [[placed(ROD, [0, -0.1, 0], [], [0.05, h, 0.05]), M.wood, 0xe8cf9c], [placed(BALL, [0, h / 2, 0], [], [0.1]), M.shiny, 0xd8452f]];
      const paints = [0xd8452f, 0xf4ead0, 0x2f8f95, 0xf4ead0];
      for (let i = 0; i < 16; i++) {
        const a = i / 16 * 6.283, b = (i + 1) / 16 * 6.283, g = new THREE.BufferGeometry(), q = [];
        const at = (t, v) => [Math.sin(t) * r * v, h * 0.46 - h * 0.42 * v ** 1.25, Math.cos(t) * r * v];
        for (let k = 0; k < 5; k++) { const u = k / 5, v = (k + 1) / 5; q.push(...at(a, u), ...at(a, v), ...at(b, v), ...at(a, u), ...at(b, v), ...at(b, u)); }
        g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(q), 3));
        g.computeVertexNormals();
        parts.push([metric(g), M.dull, paints[i % 4]]);
        parts.push([placed(ROD, [Math.sin(a) * r * 0.5, h * 0.27, Math.cos(a) * r * 0.5], [Math.PI / 2 + 0.36, a, 0, 'YXZ'], [0.02, r * 1.05, 0.02]), M.wood, 0xd9b77c]);
      }
      return parts;
    },
    shoe: ([w, h]) => [[placed(new THREE.TorusGeometry(w * 0.36, w * 0.09, 7, 26, Math.PI * 1.55), [0, 0, 0], [0, 0, -Math.PI * 0.275], [1, h / w, 0.7]), M.metal],
      ...[0.1, 0.35, 0.65, 0.9].map(t => { const a = -Math.PI * 0.275 + t * Math.PI * 1.55; return [placed(DOT, [Math.cos(a) * w * 0.36, Math.sin(a) * h * 0.36, w * 0.06], [], [0.028]), M.metal, 0x50545a]; })],
    flag: ([w, h]) => {
      const g = new THREE.PlaneGeometry(w, h * 0.36, 8, 1), p = g.attributes.position;
      for (let i = 0; i < p.count; i++) { const x = p.getX(i) + w / 2; p.setZ(i, Math.sin(x * 5) * 0.09 * x); }
      g.computeVertexNormals();
      return [[placed(ROD, [0, 0, 0], [], [0.045, h, 0.045]), M.wood, 0xe8cf9c], [placed(g, [w / 2, h * 0.3, 0]), M.dull, 0xf2c230], [placed(new THREE.CircleGeometry(h * 0.1, 16), [w * 0.5, h * 0.3, 0.12]), M.dull, 0xd8452f]];
    },
  };
  MAKE.half = MAKE.beam = MAKE.longbeam = MAKE.brick;
  MAKE.smallacorn = MAKE.acorn;
  MAKE.rounddoor = MAKE.door;
  const shapes = new Map();
  // Width, height and depth in metres of each piece, if no other size is given.
  const PIECE_SIZE = { brick: [0.6, 0.3, 0.3], half: [0.3, 0.3, 0.3], beam: [1.5, 0.3, 0.3], longbeam: [1.8, 0.3, 0.3], tile: [0.6, 0.105, 0.75], ridge: [0.6, 0.21, 0.39], stick: [0.6, 0.12, 3], window: [0.9, 0.9, 0.3], door: [0.9, 1.2, 0.3], rounddoor: [1.2, 1.5, 0.39], thimble: [0.6, 0.72, 0.6], acorn: [2.7, 1.2, 2.7], smallacorn: [2.52, 1.14, 2.52], feather: [0.72, 2.7, 0.12], button: [0.78, 0.78, 0.15], stamp: [0.96, 1.14, 0.06], reel: [0.9, 1.02, 0.9], bell: [0.66, 0.72, 0.66], watch: [1.2, 1.2, 0.3], umbrella: [5.7, 2.7, 5.7], shoe: [1.02, 1.08, 0.15], flag: [1.02, 2.1, 0.09] };
  const shapeOf = (id, size = PIECE_SIZE[id]) => shapes.get(id) ?? shapes.set(id, assemble(MAKE[id](size))).get(id);

  // ---- lost things ----
  const LOST_PAINT = {
    button: [0x3f78b8, 0xc83b34, 0x9b6a3f, 0xefe8e0], marble: [0x3f9a5a, 0xd98a2b, 0x2f7fa8, 0xc9d3e6], key: [0xe2ad3c, 0x8d9399, 0xd9a07a, 0x6b5a45], coin: [0xc07a45, 0xe2ad3c, 0x7a4a2c, 0xd5d9de], bead: [0xe09326, 0x7fc4cf, 0xc9455e, 0xf0d248],
    die: [0xc8362f, 0xf2efe6, 0x2f8f5a, 0x2b2b30], ring: [0xe2ad3c, 0xe2ad3c, 0xd565a4, 0xd5d9de], shell: [0xa9835c, 0xe8a9a2, 0xeadfc8, 0xc58f5f], block: [0xd8452f, 0x3f78b8, 0x3f9a5a, 0xe2ad3c], clip: [0xd8362f, 0xe2ad3c, 0x3f78b8, 0xb9bec3],
  };
  const letterPicture = n => picture(128, 128, c => {
    c.fillStyle = '#ecd9b0'; c.fillRect(0, 0, 128, 128);
    c.strokeStyle = c.fillStyle = `#${LOST_PAINT.block[n].toString(16).padStart(6, '0')}`; c.lineWidth = 10; c.strokeRect(9, 9, 110, 110);
    c.font = 'bold 84px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('ABCD'[n], 64, 70);
  });
  function lostModel(shape, n) {
    const color = LOST_PAINT[shape][n], g = new THREE.Group(), metal = matter({ color, metalness: 1, roughness: 0.28 }), gloss = matter({ color, roughness: 0.16 });
    if (shape === 'button') { const { geometry } = shapeOf('button'); put(g, geometry, matter({ color, roughness: 0.3, vertexColors: true }), [], [0.9]); }
    if (shape === 'marble') { put(g, BALL, new THREE.MeshPhysicalMaterial({ color, roughness: 0.04, clearcoat: 1, transparent: true, opacity: 0.86 }), [], [0.36]); put(g, BALL, matter({ color: 0xffffff, roughness: 0.4 }), [], [0.28, 0.06, 0.13], [0.5, 0.4, 0.8]); }
    if (shape === 'key') { put(g, new THREE.TorusGeometry(0.2, 0.05, 8, 24), metal, [0, 0.36, 0]); put(g, ROD, metal, [0, -0.1, 0], [0.045, 0.6, 0.045]); for (const y of [-0.36, -0.24]) put(g, BOX, metal, [0.1, y, 0], [0.18, 0.06, 0.05]); }
    if (shape === 'coin') { put(g, ROD, metal, [], [0.4, 0.07, 0.4], [Math.PI / 2, 0, 0]); put(g, new THREE.TorusGeometry(0.37, 0.03, 6, 30), metal, [0, 0, 0.03]); put(g, new THREE.CircleGeometry(0.2, 5), metal, [0, 0, 0.045]); }
    if (shape === 'bead') { put(g, new THREE.TorusGeometry(0.2, 0.15, 12, 24), gloss); }
    if (shape === 'die') {
      put(g, worn(0.55, 0.55, 0.55, 0.07), matter({ color, roughness: 0.3 }));
      const dot = matter({ color: n === 1 ? 0x222222 : 0xffffff }), at = (x, y, z) => put(g, BALL, dot, [x, y, z], [0.05]);
      at(0, 0, 0.27); for (const s of [-1, 1]) { at(0.27, s * 0.13, s * 0.13); at(s * 0.13, 0.27, 0.13); at(s * 0.13, 0.27, -0.13); at(-0.27, s * 0.13, s * 0.13); } at(-0.27, 0, 0);
    }
    if (shape === 'ring') { put(g, new THREE.TorusGeometry(0.28, 0.045, 10, 32), metal); if (n) put(g, new THREE.OctahedronGeometry(0.13), matter({ color: [0, 0xd0243c, 0x59c8e0, 0x8f6ad8][n], roughness: 0.05, flatShading: true }), [0, 0.38, 0]); }
    if (shape === 'shell') for (let i = 0; i < 26; i++) { const t = i / 26, a = t * 13, r = 0.05 + t * 0.2; put(g, BALL, matter({ color: mixed(color, 0xfff3e0, i % 4 / 6), roughness: 0.35 }), [Math.cos(a) * r, 0.2 - t * 0.42, Math.sin(a) * r], [0.05 + t * 0.12]); }
    if (shape === 'block') put(g, worn(0.6, 0.6, 0.6, 0.04), matter({ map: Object.assign(letterPicture(n), { repeat: new THREE.Vector2(1.67, 1.67), offset: new THREE.Vector2(0.5, 0.5), wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping }), roughness: 0.6 }));
    if (shape === 'clip') for (const [w, h, y] of [[0.17, 0.36, 0], [0.12, 0.26, -0.03]]) { for (const s of [-1, 1]) { put(g, ROD, metal, [s * w, y, 0], [0.026, h, 0.026]); put(g, new THREE.TorusGeometry(w, 0.026, 6, 16, Math.PI), metal, [0, y + s * h / 2, 0], [1], [0, 0, s < 0 ? Math.PI : 0]); } }
    return g;
  }

  return {
    ...Assets.each('piece-', MAKE, shapeOf),
    'mouse-lost': lostModel,
    show: {
      'piece-brick': ({ geometry, material }) => new THREE.Mesh(geometry, material),
      'piece-half': ({ geometry, material }) => new THREE.Mesh(geometry, material),
      'piece-beam': ({ geometry, material }) => new THREE.Mesh(geometry, material),
      'piece-longbeam': ({ geometry, material }) => new THREE.Mesh(geometry, material),
      'piece-tile': ({ geometry, material }) => new THREE.Mesh(geometry, material),
      'piece-ridge': ({ geometry, material }) => new THREE.Mesh(geometry, material),
      'piece-stick': ({ geometry, material }) => new THREE.Mesh(geometry, material),
      'piece-window': ({ geometry, material }) => new THREE.Mesh(geometry, material),
      'piece-door': ({ geometry, material }) => new THREE.Mesh(geometry, material),
      'piece-rounddoor': ({ geometry, material }) => new THREE.Mesh(geometry, material),
      'piece-thimble': ({ geometry, material }) => new THREE.Mesh(geometry, material),
      'piece-acorn': ({ geometry, material }) => new THREE.Mesh(geometry, material),
      'piece-smallacorn': ({ geometry, material }) => new THREE.Mesh(geometry, material),
      'piece-feather': ({ geometry, material }) => new THREE.Mesh(geometry, material),
      'piece-button': ({ geometry, material }) => new THREE.Mesh(geometry, material),
      'piece-stamp': ({ geometry, material }) => new THREE.Mesh(geometry, material),
      'piece-reel': ({ geometry, material }) => new THREE.Mesh(geometry, material),
      'piece-bell': ({ geometry, material }) => new THREE.Mesh(geometry, material),
      'piece-watch': ({ geometry, material }) => new THREE.Mesh(geometry, material),
      'piece-umbrella': ({ geometry, material }) => new THREE.Mesh(geometry, material),
      'piece-shoe': ({ geometry, material }) => new THREE.Mesh(geometry, material),
      'piece-flag': ({ geometry, material }) => new THREE.Mesh(geometry, material),
    },
  };
});
