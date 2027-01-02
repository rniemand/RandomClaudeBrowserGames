// Actors: a little lumberjack and what he works with. One shape each, coloured by vertex. First made for Clearfell. How to use it: ../README.md.
// Needs: kits/clearfell.js.
Assets.pack('actors/lumberjacks', {
  lumberjack: { title: 'Lumberjack in a marked jacket', tags: 'person forest worker' },
  'lumberjack-axe': { title: 'Small axe', tags: 'tool forest' },
  'felled-log': { title: 'Log', tags: 'wood forest' },
  'great-axe': { title: 'Great axe, whose head can grow', tags: 'tool forest' },
  sawmill: { title: 'Sawmill with a saw that turns', tags: 'building machine forest wood' },
}, () => {
  const { build, rod, box, PAINT } = Assets.kit('clearfell');

  return {
    lumberjack: () => build([[box(0.11, 0.2, 0.13), '#2f4a63', -0.07, 0.1], [box(0.11, 0.2, 0.13), '#2f4a63', 0.07, 0.1], [box(0.3, 0.27, 0.2), PAINT, 0, 0.33], [box(0.31, 0.05, 0.21), '#fff6d8', 0, 0.33], [box(0.19, 0.17, 0.18), '#e9b48b', 0, 0.56], [box(0.24, 0.08, 0.26), '#fff6d8', 0, 0.68, 0.02]], { shade: 0.25, height: 0.7 }),
    'lumberjack-axe': () => build([[rod(0.02, 0.02, 0.5, 4), '#8d5f39', 0, 0.2], [box(0.05, 0.12, 0.2), '#dfe8ec', 0, 0.42, 0.07]], { shade: 0 }),
    'felled-log': () => build([[rod(0.075, 0.075, 0.62, 6), '#a06b41', 0, 0, 0, Math.PI / 2], [rod(0.06, 0.06, 0.63, 6), '#f0cf9a', 0, 0, 0, Math.PI / 2]], { shade: 0 }),
    // { shaft, head }
    'great-axe': () => ({
      shaft: build([[rod(0.07, 0.09, 2.1, 6), '#c08a55', 0, 1]], { shade: 0 }),
      head: build([[box(0.16, 0.62, 0.5), PAINT, 0, 1.75, 0.12], [box(0.1, 0.84, 0.3), '#f2f7f8', 0, 1.75, 0.5]], { shade: 0 }),
    }),
    // { house, saw }. The saw belongs at 0.98, 0.3, 0.1.
    sawmill: () => ({
      house: build([[box(1.3, 0.62, 0.95), '#c98f58', 0, 0.31], [box(1.02, 0.1, 1.2), PAINT, -0.27, 0.86, 0, 0, 0, 0.52], [box(1.02, 0.1, 1.2), '#ff7a45', 0.27, 0.86, 0, 0, 0, -0.52], [box(0.9, 0.36, 0.8), '#b57c49', 0, 0.75], [box(0.2, 0.75, 0.2), '#7d6b60', 0.42, 1, -0.25], [box(0.34, 0.42, 0.04), '#4b3526', -0.3, 0.21, 0.48], [box(0.5, 0.12, 0.5), '#8f6440', 0.95, 0.1, 0.1]], { shade: 0.25, height: 0.7 }),
      saw: build([[rod(0.3, 0.3, 0.05, 12), '#eef4f5', 0, 0, 0, Math.PI / 2], [box(0.12, 0.12, 0.07), PAINT]], { shade: 0 }),
    }),
    show: { sawmill: ({ house, saw }) => ({ house, saw: saw.clone().translate(0.98, 0.3, 0.1) }) },
  };
});
