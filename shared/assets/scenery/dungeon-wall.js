// Scenery: what stands along the wall of a dungeon. First made for As Advertised. How to use it: ../README.md.
// Needs: scene.js.
Assets.pack('scenery/dungeon-wall', {
  'wall-torch': { title: 'Torch that glows', tags: 'light fire dungeon', looks: { Orange: [0xffa040], Blue: [0x6ab8ff] } },
  'dungeon-barrel': { title: 'Barrel with a hoop', tags: 'wood dungeon' },
  'horde-door': { title: 'Iron door, without its stripes and writing', tags: 'gate metal barrier' },
}, () => {
  return {
    'wall-torch': color => {
      const g = new THREE.Group();
      put(g, ROD, paint(0x3a3038), [0, 0, 0], [0.09, 0.9, 0.09]);
      put(g, SPIKE, paint(color, { glow: 1 }), [0, 0.75, 0], [0.26, 0.7, 0.26]);
      return g;
    },
    'dungeon-barrel': () => {
      const g = new THREE.Group();
      put(g, ROD, paint(0x8a5530), [0, 0.5, 0], [0.45, 1, 0.45]);
      put(g, ROD, paint(0x50505e), [0, 0.5, 0], [0.48, 0.14, 0.48]);
      return g;
    },
    'horde-door': () => {
      const group = new THREE.Group();
      put(group, BOX, paint(0x646b80), [0, 1.1, 0], [4.9, 1.7, 0.3]);
      put(group, BOX, paint(0x454a5c), [0, 1.1, 0.16], [4.5, 1.3, 0.02]);
      return group;
    },
  };
});
