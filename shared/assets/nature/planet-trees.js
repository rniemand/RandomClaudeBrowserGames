// Nature: trees of eight worlds, two units high. One shape each. White leaves are for the game to tint. First made for Clearfell. How to use it: ../README.md.
// Needs: kits/clearfell.js.
Assets.pack('nature/planet-trees', {
  'planet-tree-pine': { title: 'Pine', tags: 'tree plant forest' },
  'planet-tree-maple': { title: 'Maple, to be tinted', tags: 'tree plant forest' },
  'planet-tree-palm': { title: 'Palm', tags: 'tree plant forest' },
  'planet-tree-fir': { title: 'Snowy fir', tags: 'tree plant forest' },
  'planet-tree-char': { title: 'Burnt tree with embers', tags: 'tree plant forest' },
  'planet-tree-cap': { title: 'Giant mushroom, to be tinted', tags: 'tree plant forest mushroom' },
  'planet-tree-glass': { title: 'Crystal tree', tags: 'tree plant forest crystal' },
  'planet-tree-giant': { title: 'Old broadleaf tree', tags: 'tree plant forest' },
  'planet-stump': { title: 'Tree stump', tags: 'tree forest', looks: { Pale: ['#e8c48d'], Burnt: ['#e0793a'] } },
}, () => {
  const { build, cone, rod, ball, TAU } = Assets.kit('clearfell');

  const TREES = {
    pine: () => build([[rod(0.08, 0.11, 0.4), '#7a5233', 0, 0.2], [cone(0.52, 0.8), '#2f8f55', 0, 0.68], [cone(0.42, 0.72), '#38a05f', 0, 1.1, 0, 0, 0.5], [cone(0.28, 0.6), '#4bb46c', 0, 1.52, 0, 0, 1]]),
    maple: () => build([[rod(0.08, 0.12, 0.6), '#7b4a35', 0, 0.3], [ball(0.52), '#ffffff', 0, 0.98], [ball(0.34), '#f4e6da', 0.24, 1.32, 0.1]]),
    palm: () =>
      build([
        [rod(0.07, 0.12, 1.35), '#b98a55', 0.05, 0.67, 0, 0, 0, -0.08],
        ...[0, 1, 2, 3, 4, 5].map(i => {
          const g = cone(0.17, 0.85, 3);
          g.scale(1, 1, 0.35);
          g.rotateZ(-Math.PI / 2 - 0.35);
          g.translate(0.4, -0.08, 0);
          return [g, i % 2 ? '#4fae5a' : '#3f9850', 0.1, 1.42, 0, 0, (i * TAU) / 6];
        }),
        [ball(0.1), '#8a5a35', 0.1, 1.3, 0.1],
      ]),
    fir: () => build([[rod(0.08, 0.11, 0.35), '#6f5443', 0, 0.17], [cone(0.5, 0.7), '#4d7f86', 0, 0.6], [cone(0.4, 0.34), '#f6fbff', 0, 0.86], [cone(0.37, 0.7), '#4d7f86', 0, 1.1, 0, 0, 0.5], [cone(0.27, 0.42), '#ffffff', 0, 1.42, 0, 0, 0.5]]),
    char: () =>
      build([
        [rod(0.05, 0.14, 1.5), '#2b2226', 0, 0.75],
        [cone(0.05, 0.7, 4), '#38292b', 0.2, 1.05, 0, 0, 0, -0.8],
        [cone(0.05, 0.6, 4), '#38292b', -0.18, 0.85, 0.05, 0, 0, 0.9],
        [ball(0.07), '#ff8a3c', 0, 0.45, 0.1],
        [ball(0.055), '#ffb14e', 0.44, 1.3],
        [cone(0.09, 0.3, 4), '#ff6a2b', 0, 1.6],
      ], { shade: 0.1 }),
    cap: () => {
      const top = new THREE.SphereGeometry(0.5, 8, 4, 0, TAU, 0, Math.PI / 2);
      top.scale(1, 0.8, 1);
      return build([[rod(0.12, 0.17, 0.95, 6), '#f0e2d2', 0, 0.47], [top, '#ffffff', 0, 0.85], [cone(0.49, 0.12, 8), '#e8c8d8', 0, 0.86, 0, Math.PI], [ball(0.09), '#fff8ea', 0.24, 1.14, 0.12], [ball(0.07), '#fff8ea', -0.2, 1.18, 0.16], [ball(0.08), '#fff8ea', 0, 1.13, -0.26]]);
    },
    glass: () => {
      const shard = (r, h) => {
        const g = new THREE.OctahedronGeometry(1);
        g.scale(r, h, r);
        return g;
      };
      return build([[shard(0.3, 0.95), '#d9fbff', 0, 0.9], [shard(0.16, 0.55), '#a8eef2', 0.24, 0.5, 0.05, 0, 0, -0.45], [shard(0.15, 0.5), '#c3d8ff', -0.22, 0.45, -0.08, 0.2, 0, 0.5]]);
    },
    giant: () => build([[rod(0.12, 0.22, 0.95, 7), '#8a5a3c', 0, 0.47], [ball(0.44, 1), '#5fa04c', 0, 1.12], [ball(0.31), '#6fb158', 0.32, 0.98, 0.1], [ball(0.3), '#558f45', -0.3, 1, -0.12], [ball(0.28), '#7fc163', 0.02, 1.46, 0.06]]),
  };

  return {
    ...Assets.each('planet-tree-', TREES),
    // Cut wood of this colour.
    'planet-stump': color => build([[rod(0.13, 0.17, 0.16, 7), color, 0, 0.08]], { shade: 0 }),
  };
});
