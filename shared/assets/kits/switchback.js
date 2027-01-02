// Kit: paints and shapes of a paper landscape. Its `paint` and `put` are its own, not the shared ones. Made for Switchback, and used by its packs.
Assets.kit('switchback', () => {
  const BOX = new THREE.BoxGeometry(1, 1, 1);
  const ROD = new THREE.CylinderGeometry(0.5, 0.5, 1, 10);
  const CONE = new THREE.ConeGeometry(0.5, 1, 7);
  const BALL = new THREE.SphereGeometry(0.5, 10, 7);

  const paints = new Map();
  function paint(color, flat = false) {
    const key = `${color} ${flat}`;
    if (!paints.has(key)) paints.set(key, new THREE.MeshLambertMaterial({ color, flatShading: flat }));
    return paints.get(key);
  }
  function put(parent, geometry, material, at = [0, 0, 0], scale = [1, 1, 1], turn = [0, 0, 0]) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(...at);
    mesh.scale.set(...scale);
    mesh.rotation.set(...turn);
    mesh.castShadow = true;
    parent.add(mesh);
    return mesh;
  }

  return { BOX, ROD, CONE, BALL, paint, put };
});
