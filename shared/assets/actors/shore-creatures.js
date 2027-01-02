// Actors: crabs and other things that come up a causeway from the sea, and three giant ones. Shapes for crowds. `aStep` in them says when a leg steps. First made for Crabwise. How to use it: ../README.md.
// Needs: kits/crabwise.js.
Assets.pack('actors/shore-creatures', {
  'shore-crab': { title: 'Crab', tags: 'animal sea foe' },
  'shore-ghost': { title: 'Ghost crab', tags: 'animal sea foe' },
  'shore-hermit': { title: 'Hermit crab', tags: 'animal sea foe shell' },
  'shore-urchin': { title: 'Rolling sea urchin', tags: 'animal sea foe spikes' },
  'shore-lobster': { title: 'Lobster', tags: 'animal sea foe' },
  'shore-giant': { title: 'Giant of the sea, whose claws are separate', tags: 'animal sea foe boss crab lobster', looks: { King: ['king'], Queen: ['queen'], Lobster: ['lobster'] } },
}, () => {
  const { part, merge, ball, tube, clawParts, crabParts, spiralShell, lobsterParts, eyeParts, legParts, TINTS } = Assets.kit('crabwise');

  const FOE_PARTS = {
    crab: () => crabParts(TINTS.crab),
    ghost: () => crabParts(TINTS.ghost),
    hermit: () => [
      ...eyeParts(TINTS.hermit, 0.55, 0.5),
      ...legParts(TINTS.hermit),
      ...clawParts(-1, TINTS.hermit),
      ...clawParts(1, TINTS.hermit, 1.4),
      ...spiralShell('#d8c39a', '#8d6f52'),
    ],
    urchin: () => {
      const spikes = [];
      const n = 34;
      for (let i = 0; i < n; i++) {
        const y = 1 - (2 * i + 1) / n;
        const a = i * 2.39996;
        const r = Math.sqrt(1 - y * y);
        const dir = new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
        const turn = new THREE.Euler().setFromQuaternion(
          new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir),
        );
        spikes.push(
          part(new THREE.ConeGeometry(0.06, 0.5, 4), i % 3 ? '#6b3fa0' : '#b98be0', {
            at: dir.multiplyScalar(0.58).toArray(),
            turn: [turn.x, turn.y, turn.z],
          }),
        );
      }
      return [part(ball(0.42, 9, 7), '#3d2466'), ...spikes];
    },
    lobster: () => [
      ...lobsterParts(TINTS.lobster),
      ...clawParts(-1, TINTS.lobster, 1.35),
      ...clawParts(1, TINTS.lobster, 1.35),
    ],
  };

  // { body, claws: [left, right] }, as shapes. Crabwise draws them almost five times as large.
  function giant(kind) {
    const c = kind === 'lobster' ? { shell: '#d4313a', dark: '#7d1430', pale: '#f3a08a' } : TINTS.king;
    const parts = kind === 'lobster' ? lobsterParts(c) : crabParts(c, false);
    if (kind === 'queen') parts.push(...spiralShell('#e6d3a6', '#3f8f8a', 1.15));
    if (kind === 'king') {
      // Barnacles and a crown of old mooring posts.
      for (let i = 0; i < 7; i++) {
        const a = -1.2 + i * 0.4;
        parts.push(
          part(tube(0.035, 0.075, 0.2 + (i % 2) * 0.12, 6), i % 2 ? '#f0d9a8' : '#e6b04a', {
            at: [Math.sin(a) * 0.46, 0.68, -0.1 + Math.cos(a) * 0.12],
            turn: [0, 0, -Math.sin(a) * 0.5],
          }),
        );
      }
    }
    return { body: merge(parts), claws: [-1, 1].map(side => merge(clawParts(side, c, side > 0 ? 1.7 : 1.35, 1))) };
  }

  return {
    ...Assets.each('shore-', Object.fromEntries(Object.entries(FOE_PARTS).map(([id, parts]) => [id, () => merge(parts())]))),
    'shore-giant': giant,
  };
});
