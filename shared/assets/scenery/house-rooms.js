// Scenery: twelve furnished rooms without the wall in front, and a garden party. First made for Knock Knock. How to use it: ../README.md.
// Needs: scene.js, kits/knock-knock.js.
Assets.pack('scenery/house-rooms', {
  'house-room': { title: 'Furnished room', tags: 'room house interior', looks: { 'Cellar': [0], 'Laundry': [1], 'Boiler room': [2], 'Pantry': [3], 'Library': [4], 'Playroom': [5], 'Swimming bath': [6], 'Ice store': [7], 'Armoury': [8], 'Sweet shop': [9], 'Vault': [10], 'Treasure room': [11] } },
  'lawn-party': { title: 'Garden party with a cake', tags: 'garden party cake balloons' },
}, () => {
  const { css, weather, BROAD, FINE, block, STREAKS, picture, ROOM_W, ROOM_LOOKS, group, ROOM_L, crate, stuff, bake, cake, pipe,
    timber } = Assets.kit('knock-knock');

  // Surfaces of a room: [how it is drawn, colour, second colour].
  const SURFACES = {
    plain: (c, a) => { c.fillStyle = css(a); c.fillRect(0, 0, 512, 512); weather(c, 512, 512, BROAD, 0.22, 512); weather(c, 512, 512, FINE, 0.12); },
    tiles: (c, a, b) => { c.fillStyle = css(a, 0.7); c.fillRect(0, 0, 512, 512); for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) block(c, i * 64 + 2, j * 64 + 2, 60, 60, css((i + j) % 2 ? a : b, 0.95 + (i * 5 + j * 3) % 4 * 0.03), 2, 0.18); weather(c, 512, 512, BROAD, 0.12, 512); },
    bricks: (c, a, b) => { c.fillStyle = css(b); c.fillRect(0, 0, 512, 512); for (let j = 0; j < 16; j++) for (let i = -1; i < 8; i++) block(c, i * 64 + (j % 2) * 32 + 2, j * 32 + 2, 60, 28, css(a, 0.85 + ((i * 7 + j * 5) % 6) * 0.05), 2, 0.14); weather(c, 512, 512, FINE, 0.3); },
    planks: (c, a) => { for (let j = 0; j < 8; j++) { c.fillStyle = css(a, 0.86 + (j * 5 % 4) * 0.07); c.fillRect(0, j * 64, 512, 64); } weather(c, 512, 512, STREAKS, 0.4); c.fillStyle = 'rgba(20,10,4,.6)'; for (let j = 0; j < 8; j++) { c.fillRect(0, j * 64, 512, 3); c.fillRect((j * 197) % 512, j * 64, 3, 64); } },
    stripes: (c, a, b) => { for (let i = 0; i < 8; i++) { c.fillStyle = css(i % 2 ? a : b); c.fillRect(i * 64, 0, 64, 512); } weather(c, 512, 512, FINE, 0.1); weather(c, 512, 512, BROAD, 0.1, 512); },
  };
  const surface = ([how, a, b], rough, u, v) => new THREE.MeshStandardMaterial({ roughness: rough, map: picture(512, 512, c => SURFACES[how](c, a, b), [u, v]) });

  // Each room: its walls, floor and light, and what stands along the sides. z runs from 0, at the wall to break, to ROOM_L.
  const R = ROOM_W / 2;
  // A room without the wall that is to be broken, which is at z = 0. `frame` is what holds that wall.
  function roomModel(n, WALL_W = 6.3, WALL_H = 3.78) {
    const look = ROOM_LOOKS[n], g = group(), still = group(g), side = surface(look.wall, 0.85, 3, 1.6), deep = surface(look.wall, 0.85, 0.6, 1.6), floor = surface(look.floor, look.floor[0] === 'tiles' ? 0.4 : 0.8, 4, 3);
    const plate = (w, h, m, at, turn) => { const p = put(g, new THREE.PlaneGeometry(w, h), m, at, [1], turn); p.castShadow = false; return p; };
    plate(ROOM_W, ROOM_L + 0.02, floor, [0, 0, ROOM_L / 2], [-Math.PI / 2, 0, 0]);
    for (const s of [-1, 1]) {
      plate(ROOM_L, WALL_H, side, [s * R, WALL_H / 2, ROOM_L / 2], [0, -s * Math.PI / 2, 0]);
      // Beside the wall, and the depth of it.
      plate(R - WALL_W / 2, WALL_H, deep, [s * (R + WALL_W / 2) / 2, WALL_H / 2, 0.004]);
      crate(still, stuff(0x4b4640, 0.8), [s * (WALL_W / 2 + 0.06), WALL_H / 2, 0.02], [0.14, WALL_H, 0.16]);
    }
    plate(ROOM_W, ROOM_L, stuff(0xb9b2a5, 0.95), [0, WALL_H, ROOM_L / 2], [Math.PI / 2, 0, 0]);
    crate(still, stuff(0x4b4640, 0.8), [0, WALL_H - 0.04, 0.03], [ROOM_W, 0.14, 0.18]);
    look.things(still);
    put(still, ROD, stuff(0x2c2a28), [0, WALL_H - 0.25, 3.2], [0.012, 0.5, 0.012]);
    put(still, SPIKE, stuff(0x3a4f4a, 0.5), [0, WALL_H - 0.55, 3.2], [0.32, 0.24, 0.32]);
    put(still, BALL, stuff(look.glow, 0.5, 0, 2), [0, WALL_H - 0.68, 3.2], [0.09]);
    bake(still);
    return g;
  }
  // Where it all ends: the party on the lawn.
  function gardenModel() {
    const g = group(), still = group(g);
    const lawn = new THREE.MeshStandardMaterial({ roughness: 1, map: picture(512, 512, c => { c.fillStyle = '#5d8a3c'; c.fillRect(0, 0, 512, 512); weather(c, 512, 512, FINE, 0.5, 128); weather(c, 512, 512, BROAD, 0.3, 512); }, [20, 20]) });
    put(g, new THREE.PlaneGeometry(80, 80), lawn, [0, 0, 0], [1], [-Math.PI / 2, 0, 0]);
    crate(still, stuff(0xf4f1e8, 0.9), [0, 0.8, 0.4], [3.6, 0.06, 1.2]);
    for (const s of [-1, 1]) crate(still, stuff(0xf4f1e8, 0.9), [0, 0.6, 0.4 + s * 0.6], [3.6, 0.42, 0.03]);
    cake(still, 0, 0.83, 0.4, 1.5);
    for (let i = 0; i < 6; i++) { const x = -1.5 + i * 0.6 + (i > 2 ? 0.02 : -0.02); put(still, ROD, stuff(0xfafafa, 0.3), [x, 0.84, 0.75], [0.13, 0.015, 0.13]); put(still, ROD, stuff([0xc9302c, 0x2b62b4, 0xe2b11f][i % 3], 0.4), [x, 0.9, 0.05], [0.045, 0.13, 0.045]); }
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const x = s * (2.5 + i % 3 * 0.35), y = 1.9 + i * 0.27, z = 0.3 - i % 2 * 0.4; put(still, BALL, stuff([0xc9302c, 0x2b62b4, 0xe2b11f, 0x2f8f4e, 0xc45a94][i], 0.25), [x, y, z], [0.2, 0.25, 0.2]); pipe(still, [x, y - 0.24, z], [s * 2.6, 0.7, 0.2], 0.006, stuff(0xeeeeee)); }
    for (const s of [-1, 1]) put(still, ROD, timber(), [s * 4, 1.6, -1], [0.05, 3.2, 0.05]);
    for (let i = 0; i < 17; i++) { const x = -4 + i * 0.5, y = 3.1 - (1 - (x / 4) ** 2) * 0.55; put(still, SPIKE, stuff([0xc9302c, 0xe2b11f, 0x2b62b4, 0x2f8f4e][i % 4], 0.8), [x, y - 0.13, -1], [0.13, 0.26, 0.012], [Math.PI, 0, 0]); }
    for (let i = 0; i < 22; i++) { const a = Math.PI * (0.95 + i / 21 * 1.1), d = 11 + i * 7 % 5, h = 3 + i * 5 % 4; put(still, ROD, timber(0x5d4630), [Math.cos(a) * d, h * 0.3, Math.sin(a) * d], [0.16, h * 0.6, 0.16]); for (let k = 0; k < 4; k++) put(still, BALL, stuff([0x4a7a35, 0x3f6d30, 0x5b8a3e][(i + k) % 3], 0.95), [Math.cos(a) * d + Math.sin(k * 2.1) * 0.8, h * 0.7 + k * 0.45, Math.sin(a) * d + Math.cos(k * 2.1) * 0.6], [1.5 - k * 0.2]); }
    bake(still);
    return g;
  }

  return {
    'house-room': roomModel,
    'lawn-party': gardenModel,
  };
});
