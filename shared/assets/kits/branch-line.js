// Kit: signs of the stations, and low shapes for a railway map. Made for Branch Line, and used by its packs.
Assets.kit('branch-line', () => {
  const SIGNS = {
    ring: { color: '#30343b', path: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18zM12 8a4 4 0 1 1 0 8a4 4 0 1 1 0-8z' },
    disc: { color: '#d8352a', path: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18z' },
    square: { color: '#1d5fc9', path: 'M4 4h16v16H4z' },
    peak: { color: '#e8a200', path: 'M12 2.5L22 20.5H2z' },
    gem: { color: '#8b3fb3', path: 'M12 1.5L22.5 12L12 22.5L1.5 12z' },
    star: { color: '#0c8f7d', path: 'M12 1.6l3.1 6.9 7.5.8-5.6 5 1.6 7.4L12 17.9l-6.6 3.8L7 14.3l-5.6-5 7.5-.8z' },
  };
  const tint = sign => new THREE.Color(SIGNS[sign].color).getHex();

  const LUMP = new THREE.SphereGeometry(1, 8, 5);
  // A roof: its ridge along x, half a unit below its middle to one above, and 1.73 wide.
  const GABLE = new THREE.CylinderGeometry(1, 1, 1, 3).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2);

  return { SIGNS, tint, LUMP, GABLE };
});
