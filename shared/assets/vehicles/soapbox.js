// Vehicles: a soapbox cart with its driver. It faces -z. First made for Switchback. How to use it: ../README.md.
// Needs: kits/switchback.js.
Assets.pack('vehicles/soapbox', {
  'soapbox-cart': { title: 'Soapbox cart', tags: 'car racer kart driver', looks: { Red: [0xd9482f, 0xfff0cf], Blue: [0x2f6fb0, 0xffd36b] } },
}, () => {
  const { paint, put, BOX, BALL, CONE, ROD } = Assets.kit('switchback');

  // `body` and `trim` are colours. A ghost is the same cart in one pale see-through paint.
  function buildCart(body, trim, ghost = null) {
    const cart = new THREE.Group();
    const tub = new THREE.Group(); // everything that leans
    cart.add(tub);
    const own = { body: ghost ?? new THREE.MeshLambertMaterial({ color: body }), trim: ghost ?? new THREE.MeshLambertMaterial({ color: trim }) };
    const p = color => ghost ?? paint(color);
    const wood = p(0xb07a45), dark = p(0x6b4428), iron = p(0x3b3a42);

    put(tub, BOX, wood, [0, 0.36, 0.05], [1, 0.1, 2.3]);
    for (const s of [-1, 1]) {
      put(tub, BOX, own.body, [s * 0.5, 0.58, 0.15], [0.08, 0.4, 1.9]);
      put(tub, BOX, own.trim, [s * 0.52, 0.72, 0.15], [0.08, 0.09, 1.94]);
    }
    put(tub, BOX, own.body, [0, 0.62, 1.1], [1.06, 0.5, 0.08]);
    put(tub, BOX, own.body, [0, 0.55, -0.86], [1, 0.36, 0.5], [0.35, 0, 0]);
    put(tub, BOX, own.trim, [0, 0.6, -1.12], [0.34, 0.34, 0.06], [0.35, 0, 0]);

    // The loaf, strapped on behind.
    const loaf = put(tub, BALL, p(0xd08a3c), [0, 0.92, 0.72], [0.82, 0.62, 0.78]);
    for (const z of [-0.18, 0, 0.18]) put(tub, BOX, p(0xf3d9a4), [0, 1.2, 0.72 + z], [0.34, 0.03, 0.05], [0, 0.5, 0]);

    // The goat.
    const goat = new THREE.Group();
    goat.position.set(0, 0.5, -0.1);
    tub.add(goat);
    const coat = p(0xf4ead8), horn = p(0x8d7a66), scarfPaint = p(0xd23b34);
    put(goat, BALL, coat, [0, 0.36, 0.06], [0.56, 0.78, 0.6]);
    const head = new THREE.Group();
    head.position.set(0, 0.86, -0.1);
    goat.add(head);
    put(head, BALL, coat, [0, 0.03, 0], [0.4, 0.42, 0.44]);
    put(head, BALL, coat, [0, -0.05, -0.24], [0.25, 0.24, 0.36]);
    put(head, BALL, p(0xe3a89b), [0, -0.02, -0.4], [0.14, 0.1, 0.08]);
    put(head, CONE, coat, [0, -0.22, -0.26], [0.13, 0.22, 0.13], [Math.PI, 0, 0]);
    for (const s of [-1, 1]) {
      put(head, CONE, horn, [s * 0.1, 0.32, 0.08], [0.11, 0.38, 0.11], [0.7, 0, s * -0.12]);
      put(head, BALL, coat, [s * 0.27, 0.06, 0.04], [0.26, 0.1, 0.12], [0, 0, s * -0.35]);
      put(head, ROD, iron, [s * 0.1, 0.08, -0.2], [0.17, 0.06, 0.17], [Math.PI / 2, 0, 0]);
      put(head, ROD, p(0x9fe0e6), [s * 0.1, 0.08, -0.225], [0.12, 0.05, 0.12], [Math.PI / 2, 0, 0]);
      put(goat, BOX, coat, [s * 0.2, 0.32, -0.32], [0.12, 0.12, 0.5], [0.2, s * 0.25, 0]);
    }
    put(goat, ROD, scarfPaint, [0, 0.64, -0.04], [0.42, 0.13, 0.42]);
    const scarf = [];
    let tail = new THREE.Group();
    tail.position.set(0.1, 0.66, 0.16);
    goat.add(tail);
    for (let i = 0; i < 4; i++) {
      put(tail, BOX, i % 2 ? p(0xf7f0e0) : scarfPaint, [0, 0, 0.12], [0.17 - i * 0.015, 0.04, 0.25]);
      scarf.push(tail);
      const next = new THREE.Group();
      next.position.z = 0.24;
      tail.add(next);
      tail = next;
    }
    put(goat, ROD, dark, [0, 0.3, -0.56], [0.36, 0.05, 0.36], [Math.PI / 2 - 0.5, 0, 0]);

    // Wheels. The front pair turns with the steering.
    const wheels = [];
    for (const [x, z] of [[-0.68, -0.72], [0.68, -0.72], [-0.68, 0.78], [0.68, 0.78]]) {
      const hub = new THREE.Group();
      hub.position.set(x, 0.34, z);
      cart.add(hub);
      const spin = new THREE.Group();
      hub.add(spin);
      put(spin, ROD, iron, [0, 0, 0], [0.68, 0.12, 0.68], [0, 0, Math.PI / 2]);
      put(spin, ROD, own.trim, [0, 0, 0], [0.5, 0.14, 0.5], [0, 0, Math.PI / 2]);
      for (const a of [0, Math.PI / 2]) put(spin, BOX, dark, [0, 0, 0], [0.16, 0.5, 0.07], [a, 0, 0]);
      wheels.push({ hub, spin, front: z < 0 });
    }
    for (const z of [-0.72, 0.78]) put(cart, BOX, dark, [0, 0.32, z], [1.3, 0.09, 0.09]);
    if (ghost) cart.traverse(o => { o.castShadow = false; });
    cart.userData = {
      loaf,
      repaint(b, t) { own.body.color.set(b); own.trim.color.set(t); },
      // `rolled` is metres travelled, `lean` radians, `t` the time for the scarf, `wind` 0 to 1.
      pose({ rolled = 0, steer = 0, lean = 0, nod = 0, look = 0, t = 0, wind = 0 }) {
        for (const w of wheels) { w.spin.rotation.x = -rolled / 0.34; if (w.front) w.hub.rotation.y = -steer * 0.5; }
        tub.rotation.set(nod, 0, lean);
        head.rotation.set(0, -look, lean * -0.8);
        scarf.forEach((s, i) => { s.rotation.set((1 - wind) * 0.5 - 0.1 + Math.sin(t * (5 + wind * 9) - i * 1.1) * (0.12 + wind * 0.12), Math.sin(t * 6 - i) * 0.15, 0); });
      },
    };
    return cart;
  }

  return {
    'soapbox-cart': buildCart,
  };
});
