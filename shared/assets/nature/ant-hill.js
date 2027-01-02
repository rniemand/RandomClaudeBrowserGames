// Nature: the way into a nest. First made for Every Crumb. How to use it: ../README.md.
// Needs: kits/every-crumb.js.
Assets.pack('nature/ant-hill', {
  'ant-hole': { title: 'Hole with a rim of sand', tags: 'nest ground insect' },
}, () => {
  const { part, C, S, each } = Assets.kit('every-crumb');

  return { 'ant-hole': () => THREE.mergeGeometries([part(new THREE.TorusGeometry(0.75, 0.32, 6, 16).rotateX(Math.PI / 2).scale(1.15, 0.8, 1), '#dcbb7c', 0, 0.02, 0), ...each(9, (i, a) => S(0.13, '#c9a261', Math.cos(a) * 1.25, 0.04, Math.sin(a) * 1.05, 1, 1, 1, 0)), C(0.72, 0.72, 0.02, 14, '#3a2418', 0, 0.08)]) };
});
