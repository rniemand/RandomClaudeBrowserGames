// Buildings: a harbour in a risen sea: houses up to their sills, a leaning lighthouse, and a crane on a mast. First made for Deadweight. How to use it: ../README.md.
// Needs: scene.js, kits/deadweight.js.
Assets.pack('buildings/drowned-harbour', {
  'drowned-house': { title: 'House up to its sills in the sea', tags: 'home village', looks: { Blush: ['blush', 'slate'], White: ['white', 'rhubarb'], Sky: ['sky', 'slate'], Pale: ['pale', 'rhubarb'] } },
  'drowned-lighthouse': { title: 'Lighthouse in the sea. { group, lamp }', tags: 'tower light' },
  'harbour-bollard': { title: 'Bollard', tags: 'ship harbour' },
  'harbour-crane': { title: 'Crane. { group, jib, trolley }, which move. Its driver is crane-driver', tags: 'machine harbour lift' },
}, () => {
  const { PAINT, block, prism } = Assets.kit('deadweight');

  // `wall` and `roof` are names of paints in the kit.
  function house(wall, roof) {
    const house = new THREE.Group();
    block(house, PAINT[wall], [-1.9, -2, 1.9, 2.2], 3);
    prism(house, PAINT[roof], [[-2.2, 2.2], [2.2, 2.2], [0, 4]], 3.4);
    block(house, PAINT.slate, [0.9, 2.6, 1.4, 4.2], 0.5);
    for (const wx of [-0.95, 0.95]) block(house, PAINT.glass, [wx - 0.4, 0.7, wx + 0.4, 1.6], 0.1, 1.5);
    return house;
  }
  function lighthouse() {
    const tower = new THREE.Group();
    put(tower, new THREE.CylinderGeometry(1.1, 1.7, 13, 16), PAINT.white, [0, 5, 0]);
    for (const y of [3, 7.6]) put(tower, new THREE.CylinderGeometry(1.42 - y * 0.035, 1.56 - y * 0.035, 1.9, 16), PAINT.rhubarb, [0, y, 0], [1.03, 1, 1.03]);
    const lamp = put(tower, ROD, new THREE.MeshLambertMaterial({ color: 0xffe9a8, emissive: 0xffd873, emissiveIntensity: 0.4 }), [0, 12.2, 0], [0.8, 1.5, 0.8]);
    put(tower, SPIKE, PAINT.rhubarb, [0, 13.5, 0], [1.3, 1.2, 1.3]);
    return { group: tower, lamp };
  }
  function bollard() {
    const g = new THREE.Group();
    put(g, ROD, PAINT.ink, [0, 0.3, 0], [0.25, 0.7, 0.25]);
    put(g, BALL, PAINT.ink, [0, 0.7, 0], [0.34, 0.2, 0.34]);
    return g;
  }
  function crane() {
    const g = new THREE.Group(), jib = new THREE.Group(), trolley = new THREE.Group();
    const mast = new THREE.Group();
    for (const x of [-0.5, 0.5]) for (const z of [-0.5, 0.5]) block(mast, PAINT.brass, [x - 0.09, 0, x + 0.09, 44], 0.18, z);
    for (let y = 1; y < 44; y += 1.4) block(mast, PAINT.brass, [-0.5, y - 0.06, 0.5, y + 0.06], 1.1);
    mast.position.set(-13, 1, -1.8);
    for (const y of [0, 0.75]) block(jib, PAINT.brass, [-16.5, y - 0.09, 10.2, y + 0.09], 0.18, -1.8);
    for (let x = -16; x < 10; x += 1.1) put(jib, BOX, PAINT.brass, [x + 0.3, 0.38, -1.8], [0.09, 0.95, 0.1], [0, 0, (Math.round(x * 10) % 2 ? 1 : -1) * 0.65]);
    block(jib, PAINT.slate, [-16.6, -1.2, -14.8, 0.3], 1.4, -1.8);
    block(trolley, PAINT.rhubarb, [-0.75, -0.42, 0.75, -0.12], 2.6, -0.6);
    for (const x of [-0.5, 0.5]) put(trolley, ROD, PAINT.ink, [x, 0.04, -1.55], [0.16, 0.2, 0.16], [Math.PI / 2, 0, 0]);
    put(trolley, ROD, PAINT.ink, [0, -0.3, 0], [0.28, 0.5, 0.28], [Math.PI / 2, 0, 0]);
    jib.add(trolley);
    g.add(mast, jib);
    return { group: g, jib, trolley };
  }

  return {
    'drowned-house': house, 'drowned-lighthouse': lighthouse, 'harbour-bollard': bollard, 'harbour-crane': crane,
    // At work the trolley hangs high up on the jib.
    show: { 'harbour-crane': c => { c.jib.position.y = 12; return c.group; } },
  };
});
