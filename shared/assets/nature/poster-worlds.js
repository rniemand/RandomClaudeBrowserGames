// Nature: planets in the flat colours of an old poster, and a comet. Each is a Group in one paint, which can be given. First made for Syzygy. How to use it: ../README.md.
Assets.pack('nature/poster-worlds', {
  'poster-world-ember': { title: 'Rough little world', tags: 'planet space world' },
  'poster-world-hermit': { title: 'World with one ring', tags: 'planet space world' },
  'poster-world-twin': { title: 'Two worlds that touch', tags: 'planet space world' },
  'poster-world-prime': { title: 'World of twelve faces', tags: 'planet space world' },
  'poster-world-choir': { title: 'World with three moons', tags: 'planet space world' },
  'poster-world-pendulum': { title: 'World with a pendulum', tags: 'planet space world' },
  'poster-world-lens': { title: 'World that is a ring', tags: 'planet space world' },
  'poster-world-fever': { title: 'World of eight faces', tags: 'planet space world' },
  'poster-world-frost': { title: 'Icy world with a peak', tags: 'planet space world' },
  'poster-world-vault': { title: 'World that is a strongbox', tags: 'planet space world' },
  'poster-world-herald': { title: 'World that is a cone', tags: 'planet space world' },
  'poster-world-colossus': { title: 'Giant with a tilted ring', tags: 'planet space world' },
  'poster-world-mayfly': { title: 'World with wings', tags: 'planet space world' },
  'poster-world-echo': { title: 'World in two rings', tags: 'planet space world' },
  'poster-world-drum': { title: 'World that is a drum', tags: 'planet space world' },
  'poster-world-moth': { title: 'World with pointed wings', tags: 'planet space world' },
  'poster-world-umbra': { title: 'World in a dark ring', tags: 'planet space world' },
  'poster-comet': { title: 'Comet with a tail', tags: 'space' },
}, () => {
  const G = {
    ball: (r = 1) => new THREE.SphereGeometry(r, 28, 18),
    ring: (r, t) => new THREE.TorusGeometry(r, t, 8, 40),
    rock: d => new THREE.IcosahedronGeometry(1.05, d),
    box: (x, y, z) => new THREE.BoxGeometry(x, y, z),
    cone: (r, h, n) => new THREE.ConeGeometry(r, h, n),
    can: (r, h) => new THREE.CylinderGeometry(r, r, h, 28),
  };
  // Each world: [geometry, x, y, z, tilt x, tilt z][]
  const BODY = {
    ember: () => [[G.rock(0)]],
    hermit: () => [[G.ball(0.7)], [G.ring(1.25, 0.07), 0, 0, 0, 0.3]],
    twin: () => [
      [G.ball(0.72), -0.7],
      [G.ball(0.55), 0.75],
    ],
    prime: () => [[new THREE.DodecahedronGeometry(1.05)]],
    choir: () => [
      [G.ball(0.8)],
      [G.ball(0.25), 1.2],
      [G.ball(0.25), -0.6, 0, 1.05],
      [G.ball(0.25), -0.6, 0, -1.05],
    ],
    pendulum: () => [[G.ball(0.75)], [G.can(0.06, 1.6), 0, 1.1], [G.ball(0.3), 0, 1.9]],
    lens: () => [[G.ring(0.95, 0.24), 0, 0, 0, 0.9]],
    fever: () => [[new THREE.OctahedronGeometry(1.25)]],
    frost: () => [[G.rock(1)], [G.cone(0.3, 0.8, 5), 0, 1.2]],
    vault: () => [[G.box(1.5, 1.5, 1.5)], [G.box(1.7, 0.2, 1.7)]],
    herald: () => [[G.cone(0.9, 2, 18), 0, 0.2]],
    colossus: () => [[G.ball(1.25)], [G.ring(1.9, 0.13), 0, 0, 0, 1.25, 0.2]],
    mayfly: () => [
      [G.ball(0.5)],
      [G.box(1.1, 0.06, 0.6), 0.85, 0.2, 0, 0, 0.4],
      [G.box(1.1, 0.06, 0.6), -0.85, 0.2, 0, 0, -0.4],
    ],
    echo: () => [[G.ball(0.4)], [G.ring(0.8, 0.08), 0, 0, 0, 1.3], [G.ring(1.25, 0.08), 0, 0, 0, 1.3]],
    drum: () => [[G.can(1, 1.1)], [G.can(1.12, 0.16), 0, 0.5], [G.can(1.12, 0.16), 0, -0.5]],
    moth: () => [
      [G.ball(0.55)],
      [G.cone(0.75, 1.3, 3), 0.95, 0, 0, 0, 1.57],
      [G.cone(0.75, 1.3, 3), -0.95, 0, 0, 0, -1.57],
    ],
    umbra: () => [[G.ball(0.95)], [G.ring(1.3, 0.24), 0, 0, 0, 1.57]],
  };
  let steps = null;
  const toon = color => {
    if (!steps) (steps = new THREE.DataTexture(new Uint8Array([90, 175, 255]), 3, 1, THREE.RedFormat)).needsUpdate = true;
    return new THREE.MeshToonMaterial({ color, gradientMap: steps });
  };

  function world(id, mat = toon('#f4a259')) {
    const body = new THREE.Group();
    for (const [geo, x = 0, y = 0, z = 0, rx = 0, rz = 0] of BODY[id]()) {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      m.rotation.set(rx, 0, rz);
      body.add(m);
    }
    return body;
  }
  function comet() {
    const g = new THREE.Group();
    const tail = new THREE.Mesh(
      new THREE.ConeGeometry(0.42, 3.6, 14),
      new THREE.MeshBasicMaterial({ color: '#f6ead2' }),
    );
    tail.rotation.z = Math.PI / 2;
    tail.position.x = -1.8;
    g.add(new THREE.Mesh(new THREE.SphereGeometry(0.46, 20, 14), new THREE.MeshBasicMaterial({ color: '#ff5d8f' })), tail);
    return g;
  }

  return { ...Assets.each('poster-world-', BODY, (id, mat = toon('#f4a259')) => world(id, mat)), 'poster-comet': comet };
});
