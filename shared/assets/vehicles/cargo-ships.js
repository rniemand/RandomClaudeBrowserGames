// Vehicles: five cargo ships, seen from the front, with a deck to stack things on. First made for Deadweight. How to use it: ../README.md.
// Needs: basics.js, random.js, textures.js, scene.js, kits/deadweight.js.
Assets.pack('vehicles/cargo-ships', {
  'cargo-ship': { title: 'Cargo ship', tags: 'ship boat sea', looks: { Patience: [{ id: 'patience', name: 'Patience', half: 5.6 }], 'Soup Tureen': [{ id: 'tureen', name: 'Soup Tureen', half: 5.2 }], 'Two Sisters': [{ id: 'sisters', name: 'Two Sisters', half: 6.2 }], 'Half Landing': [{ id: 'landing', name: 'Half Landing', half: 5.4 }], 'Aunt Agatha': [{ id: 'agatha', name: 'Aunt Agatha', half: 4.9 }] } },
}, () => {
  const { prism, PAINT, block, RING } = Assets.kit('deadweight');

  // The outline of each hull, seen from the front and cut open where there is a hold.
  const HULLS = {
    patience: { color: 'rhubarb', outlines: [[[-5.8, 0.22], [-5.35, -2.9], [5.35, -2.9], [5.8, 0.22], [5.6, 0.22], [5.6, 0], [-5.6, 0], [-5.6, 0.22]]], sign: -3.6 },
    tureen: { color: 'copper', outlines: [[[-5.2, 0], [-4.6, -1.5], [-3.2, -2.9], [3.2, -2.9], [4.6, -1.5], [5.2, 0], [2.7, 0], [2.7, -1.7], [-2.7, -1.7], [-2.7, 0]]], hold: [-2.7, -1.7, 2.7, 0], sign: -3.6 },
    sisters: { color: 'mauve', outlines: [-1, 1].map(n => [[-6.4, 0.22], [-5.9, -2.9], [-1.6, -2.9], [-0.95, 0], [-6.2, 0], [-6.2, 0.22]].map(([x, y]) => [x * n, y])), sign: -3.6 },
    landing: { color: 'sea', outlines: [[[-5.6, 0.22], [-5.1, -2.9], [5.1, -2.9], [5.6, 0], [5.6, 1.52], [5.4, 1.52], [5.4, 1.3], [0, 1.3], [0, 0], [-5.4, 0], [-5.4, 0.22]]], sign: -3 },
    agatha: { color: 'ink', outlines: [[[-5.1, 0.22], [-4.5, -2.9], [4.5, -2.9], [5.1, 0.22], [4.9, 0.22], [4.9, 0], [-4.9, 0], [-4.9, 0.22]]], funnel: true, sign: -3.1 },
  };
  const signPaint = (text, color) => {
    const map = canvasTexture(512, 80, c => {
      c.fillStyle = color;
      c.font = '700 62px "Franklin Gothic Medium", "Arial Narrow", Arial, sans-serif';
      c.textBaseline = 'middle';
      c.letterSpacing = '6px';
      c.fillText(text.toUpperCase(), 4, 44, 500);
    });
    return new THREE.MeshBasicMaterial({ map, transparent: true });
  };
  const SHIP_DEEP = 4.4, SHIP_BACK = -1; // she reaches further back than forward
  // `keel` is how far her middle is below the deck.
  function buildShip(ship, keel = 1.5) {
    const g = new THREE.Group(), inside = new THREE.Group();
    const { color, outlines, hold, funnel, sign } = HULLS[ship.id];
    const face = SHIP_BACK + SHIP_DEEP / 2;
    for (const outline of outlines) {
      prism(inside, PAINT[color], outline, SHIP_DEEP, SHIP_BACK);
      // Planks on every level stretch, and a pale band along her side.
      outline.forEach(([x, y], i) => {
        const [nx, ny] = outline[(i + 1) % outline.length];
        if (y === ny && Math.abs(nx - x) > 1 && y > -2) block(inside, PAINT.pale, [Math.min(x, nx), y - 0.07, Math.max(x, nx), y + 0.004], SHIP_DEEP + 0.02, SHIP_BACK);
      });
      const xs = outline.map(p => p[0]), l = Math.min(...xs) + 0.3, r = Math.max(...xs) - 0.3;
      if (!hold) block(inside, PAINT.white, [l - 0.07, -0.62, r + 0.07, -0.5], 0.03, face + 0.01);
      for (let x = l + 0.9; x < r - 0.4; x += 1.35) if (!hold || Math.abs(x) > 3.2) put(inside, ROD, PAINT.glass, [x, -0.34, face], [0.13, 0.06, 0.13], [Math.PI / 2, 0, 0]);
    }
    if (hold) { block(inside, PAINT.dark, hold, 0.1, SHIP_BACK - SHIP_DEEP / 2 + 0.1); block(inside, PAINT.white, [-4.6, -0.62, -3, -0.5], 0.03, face + 0.01); block(inside, PAINT.white, [3, -0.62, 4.6, -0.5], 0.03, face + 0.01); }
    if (funnel) {
      put(inside, ROD, PAINT.rhubarb, [0, 1.2, 0], [0.58, 2.4, 0.9]);
      put(inside, ROD, PAINT.white, [0, 1.75, 0], [0.6, 0.35, 0.93]);
      put(inside, ROD, PAINT.ink, [0, 2.3, 0], [0.6, 0.2, 0.93]);
    }
    const name = new THREE.Mesh(new THREE.PlaneGeometry(2.9, 0.45), signPaint(ship.name, '#f4f6f3'));
    name.position.set(sign + 0.2 + 0.4, hold ? -2.2 : -0.93, face + 0.03);
    if (hold) name.position.x = 0;
    inside.add(name);
    // Her load lines: the circle, and the winter, summer and tropical marks.
    const at = hold ? 3.6 : 3.2;
    const ring = put(inside, RING, PAINT.white, [at, -1.1, face + 0.02], [0.24]);
    ring.castShadow = false;
    block(inside, PAINT.white, [at - 0.34, -1.13, at + 0.34, -1.07], 0.03, face + 0.02);
    [-1.25, -1.1, -0.95].forEach(y => block(inside, PAINT.white, [at + 0.5, y - 0.025, at + 0.85, y + 0.025], 0.03, face + 0.02));
    // A flag, low and behind the deck so that it never looks like something in the way.
    put(inside, ROD, PAINT.dark, [-ship.half + 0.25, 0.7, -2.9], [0.05, 1.4, 0.05]);
    g.flag = put(inside, BOX, PAINT.white, [-ship.half - 0.15, 1.18, -2.9], [0.8, 0.42, 0.03]);
    inside.position.y = keel;
    g.add(inside);
    return g;
  }

  return {
    'cargo-ship': buildShip,
  };
});
