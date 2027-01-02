// Kit: eyes, teeth and chains of joints for things of the deep. Made for Undertow, and used by its packs.
// Needs: scene.js.
Assets.kit('undertow', () => {
  const LUMP = new THREE.IcosahedronGeometry(1, 1);
  const THORN = new THREE.ConeGeometry(1, 1, 8);
  const RING = new THREE.TorusGeometry(1, 0.12, 8, 24);

  // A string of joints that can bend: tentacles, tails and weed. It hangs along -y.
  function chain(parent, at, { joints = 6, radius = 0.12, length = 0.3, color, turn = [0, 0, 0], glow = 0, tip = 0.25 }) {
    const all = [];
    let from = new THREE.Group();
    from.position.set(...at);
    from.rotation.set(...turn);
    parent.add(from);
    for (let i = 0; i < joints; i++) {
      const joint = new THREE.Group();
      if (i) joint.position.y = -length;
      const r = radius * (1 - ((1 - tip) * i) / joints);
      put(joint, BALL, paint(color, { glow }), [0, -length / 2, 0], [r, length * 0.72, r]);
      from.add(joint);
      all.push(joint);
      from = joint;
    }
    return (t, bend = 0.18, speed = 1.6) => all.forEach((joint, i) => {
      joint.rotation.z = Math.sin(t * speed - i * 0.7) * bend;
      joint.rotation.x = Math.cos(t * speed * 0.8 - i * 0.6) * bend * 0.5;
    });
  }

  return { LUMP, THORN, RING, chain };
});
