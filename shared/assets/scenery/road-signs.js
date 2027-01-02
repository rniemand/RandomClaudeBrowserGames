// Scenery: a sign that warns of a curve. First made for Switchback. How to use it: ../README.md.
// Needs: basics.js, scene.js, textures.js, kits/switchback.js.
Assets.pack('scenery/road-signs', {
  'curve-sign': { title: 'Sign with an arrow. -1 points left, 1 right', tags: 'road arrow', looks: { Left: [-1], Right: [1] } },
}, () => {
  const { BOX, paint, put } = Assets.kit('switchback');
  const arrow = way => keep(`curve sign ${way}`, () => new THREE.MeshLambertMaterial({ map: canvasTexture(128, 128, (c, w, h) => {
    c.fillStyle = '#c8322e';
    c.fillRect(0, 0, w, h);
    c.translate(w / 2, h / 2);
    c.scale(way, 1);
    c.strokeStyle = '#fff6e3';
    c.lineWidth = 24;
    c.lineJoin = 'miter';
    c.beginPath();
    c.moveTo(-22, -40);
    c.lineTo(20, 0);
    c.lineTo(-22, 40);
    c.stroke();
  }, { sharp: 4 }) }));

  return {
    'curve-sign': way => {
      const g = new THREE.Group();
      put(g, BOX, arrow(way), [0, 1.75, 0], [1.5, 1.5, 0.1]).castShadow = true;
      put(g, BOX, paint(0x6b4428), [0, 0.5, -0.1], [0.16, 2, 0.12]);
      return g;
    },
  };
});
