// Actors: ants, white, to be tinted. `aLeg` says how far each point swings with a step. First made for Every Crumb. How to use it: ../README.md.
// Needs: kits/every-crumb.js.
Assets.pack('actors/ants', {
  'crumb-ant': { title: 'Ant', tags: 'insect animal', looks: { Fine: [false], Plain: [true] } },
}, () => {
  const { part, C, S } = Assets.kit('every-crumb');

  // An ant facing +x. aLeg says how far a point swings with each step, and which way.
  // The plain one is for swarms, where each ant is only a few pixels long.
  function antModel(plain) {
    const ball = (r, x, y, z, sx, sy, sz) =>
      plain ? part(new THREE.OctahedronGeometry(r * 1.15, 0).scale(sx, sy, sz), '#ffffff', x, y, z) : part(new THREE.SphereGeometry(r, 8, 6).scale(sx, sy, sz), '#ffffff', x, y, z);
    const still = [ball(0.15, -0.29, 0.17, 0, 1.45, 0.95, 1), ball(0.085, 0, 0.16, 0, 1.5, 1, 0.9), ball(0.11, 0.25, 0.19, 0, 1.05, 0.9, 1.1)];
    if (!plain) {
      for (const s of [1, -1]) {
        still.push(C(0.008, 0.012, 0.2, 3, '#ffffff', 0.38, 0.2, s * 0.09, { rz: -1, rx: s * 0.5 }), C(0, 0.025, 0.1, 3, '#d8b48a', 0.37, 0.1, s * 0.035, { rz: -1.4 }));
        still.push(S(0.022, '#ffffff', 0.31, 0.23, s * 0.09, 1, 1, 1, 0));
      }
      still.push(ball(0.05, -0.12, 0.17, 0, 1, 1, 1));
    }
    for (const g of still) g.setAttribute('aLeg', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count), 1));
    const moving = [];
    for (let i = 0; i < 3; i++)
      for (const s of [1, -1]) {
        const [x, lean] = [0.07 - i * 0.07, (1 - i) * 0.17];
        const knee = [x + lean * 0.6, 0.27, s * 0.16];
        const foot = [x + lean * 1.5, 0, s * 0.33];
        const wide = plain ? 0.022 : 0.014;
        const tri = (a, b) => [a[0] - wide, a[1], a[2], a[0] + wide, a[1], a[2], b[0], b[1], b[2]];
        const at = new Float32Array([...tri([x, 0.16, s * 0.05], knee), ...tri(knee, foot), ...(plain ? [] : tri(knee, [x, 0.16, s * 0.05]))]);
        const g = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(at, 3));
        const n = at.length / 3;
        const swing = new Float32Array(n);
        for (let k = 0; k < n; k++) swing[k] = (at[k * 3 + 1] < 0.05 ? 1 : at[k * 3 + 1] > 0.25 ? 0.45 : 0) * ((i + (s > 0 ? 1 : 0)) % 2 ? 1 : -1);
        g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3).fill(0).map((_, k) => (k % 3 === 1 ? 1 : 0)), 3));
        g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(0.75), 3));
        g.setAttribute('aLeg', new THREE.BufferAttribute(swing, 1));
        moving.push(g);
      }
    return THREE.mergeGeometries([...still, ...moving]);
  }

  return {
    'crumb-ant': antModel,
  };
});
