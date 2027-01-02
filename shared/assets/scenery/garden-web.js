// Scenery: a spider's web between two twigs. First made for Bee Line. How to use it: ../README.md.
// Needs: basics.js, scene.js, textures.js, kits/bee-line.js.
Assets.pack('scenery/garden-web', {
  'spider-web': { title: "Spider's web between twigs", tags: 'spider insect trap garden' },
}, () => {
  const { INK } = Assets.kit('bee-line');
  const web = once(() => canvasTexture(256, 160, (c, w, h) => {
    c.strokeStyle = '#ffffff';
    c.lineWidth = 3;
    const x = w / 2, y = h / 2;
    for (let i = 0; i < 12; i++) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(i * 0.5236) * w * 0.52, y + Math.sin(i * 0.5236) * h * 0.52); c.stroke(); }
    for (let r = 0.16; r < 0.55; r += 0.12) {
      c.beginPath();
      for (let i = 0; i <= 12; i++) c.lineTo(x + Math.cos(i * 0.5236) * w * r, y + Math.sin(i * 0.5236) * h * r);
      c.stroke();
    }
  }));

  function spiderWeb() {
    const group = new THREE.Group();
    const net = new THREE.Mesh(new THREE.PlaneGeometry(3.7, 2.3), new THREE.MeshBasicMaterial({ map: web(), transparent: true, side: 2, depthWrite: false }));
    net.position.y = 1.2;
    group.add(net);
    for (const s of [-1, 1]) put(group, ROD, paint(0x7a5236), [s * 1.9, 1.25, 0], [0.09, 2.6, 0.09], [0, 0, s * 0.08]);
    put(group, BALL, paint(INK), [0.5, 1.5, 0.1], [0.22, 0.26, 0.16]);
    return group;
  }

  return { 'spider-web': spiderWeb };
});
