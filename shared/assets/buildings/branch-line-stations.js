// Buildings: a small station and a tunnel mouth, as lists of parts to merge into a landscape. First made for Branch Line. How to use it: ../README.md.
// Needs: scene.js, kits/branch-line.js.
Assets.pack('buildings/branch-line-stations', {
  'branch-station': { title: 'Station at the end of the line', tags: 'station railway house tunnel', looks: { Station: [{ x: 0, y: 0, dx: 1, dy: 0, place: { sign: 'disc', hall: 'house' } }], Tunnel: [{ x: 0, y: 0, dx: 1, dy: 0, place: { sign: 'disc', hall: 'tunnel' }, look: { ground: 0x7fae58, field: [0xd8c060, 0x6f9a50] } }] } },
}, () => {
  const { LUMP, tint, GABLE } = Assets.kit('branch-line');

  // A station hall, or a tunnel, with the track leading out of it.
  function hall(n) {
    const { sign, hall: kind } = n.place, angle = Math.atan2(n.dy, n.dx), parts = [];
    const place = (shape, color, [out, up, side], size) => {
      parts.push(part(shape, color, [n.x + n.dx * out - n.dy * side, up, n.y + n.dy * out + n.dx * side], size, [0, -angle, 0]));
    };
    if (kind === 'tunnel') {
      const { ground, field } = n.look;
      place(LUMP, field[1], [-2.2, -0.1, 0], [2.9, 2.3, 2.6]);
      place(LUMP, ground, [-3.2, -0.1, 1.8], [3, 1.7, 2.2]);
      place(BOX, 0x9a8f86, [0.1, 0.62, 0], [0.5, 1.5, 1.9]);
      place(BOX, 0xb8ada3, [0.1, 1.42, 0], [0.62, 0.18, 2.1]);
      place(BOX, 0x1c1b22, [0.2, 0.5, 0], [0.42, 1, 1]);
      return parts;
    }
    const color = tint(sign), side = n.dx > 0.5 || n.dy < -0.5 ? -1 : 1; // the platform
    place(BOX, 0xf4ead6, [-0.85, 0.5, 0.72], [2.7, 1, 0.16]);
    place(BOX, 0xf4ead6, [-0.85, 0.5, -0.72], [2.7, 1, 0.16]);
    place(GABLE, color, [-0.85, 1.22, 0], [2.9, 0.44, 1.12]);
    place(BOX, 0xffffff, [-0.85, 1.66, 0], [2.94, 0.08, 0.16]);
    place(BOX, 0x1c1b22, [-2.1, 0.5, 0], [0.1, 1, 1.3]);
    place(BOX, 0xd8cdb8, [1.2, 0.1, 0.95 * side], [2.6, 0.2, 0.6]);
    place(BOX, 0xffffff, [1.2, 0.205, 0.7 * side], [2.6, 0.02, 0.07]);
    for (const out of [0.7, 1.7]) place(LUMP, [0xd8352a, 0x1d5fc9, 0x30343b, 0xe8a200][(n.x + out * 10 | 0) % 4], [out, 0.42, 1.02 * side], [0.1, 0.24, 0.1]);
    return parts;
  }

  return {
    'branch-station': hall,
  };
});
