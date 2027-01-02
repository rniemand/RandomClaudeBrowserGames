// Which models of the shared library Fare Fight uses. They live in shared/assets/: change or add them there.
const { ball, merge, INK, LOOKS, Person, CHILDREN, BAGS, WINDOWS, PLACES, GROUND, ROAD } = Assets.kit('fare-fight');
const WEAPON_SHAPES = Assets.table('bus-weapon-', ['planes', 'bands', 'crayons', 'glue', 'apple', 'peas', 'custard', 'banana',
  'dodgeball', 'disc', 'rope', 'yoyo', 'sign', 'cones', 'horn', 'tyre', 'recorder', 'triangle', 'drum', 'tuba']);
const ITEM_SHAPES = Assets.table('bus-item-', ['flask', 'dice', 'vest', 'wellies', 'laces', 'sandwich', 'mints', 'gloves',
  'glasses', 'magnet', 'coppers', 'wax', 'bumper', 'sponge', 'gum', 'honker', 'shoes', 'espresso', 'brake', 'map', 'toolbox',
  'whistle', 'pencils', 'tuck', 'kit', 'works', 'radio', 'pillow', 'tape', 'stripes', 'lens', 'spring', 'ladle', 'seats',
  'piggy', 'cape', 'cardboard', 'teddy', 'crown', 'turbo', 'wheel', 'exhaust', 'bubbles', 'ejector']);
const SMALL_SHAPES = Assets.table('bus-bit-', ['pea', 'crayon', 'band', 'yellowblob', 'note', 'bignote', 'paper', 'drip', 'sour',
  'ticket', 'snack', 'spanner', 'parcel', 'bit', 'puff', 'bolt', 'star']);
const FOE_SHAPES = Assets.table('lost-', ['sock', 'mitten', 'lunchbox', 'shoe', 'umbrella', 'clock', 'book', 'backpack',
  'wallet', 'gymbag', 'accordion', 'flamingo', 'box']);
const busShape = Assets.maker('school-bus');
const wheelShape = Assets.maker('school-bus-wheel');
const sceneryShape = (place, chance) => Assets.make('school-street', place, chance, ARENA, SPOTS);

// The shapes of Fare Fight, all built from simple solids. Whatever moves faces +z and stands on y = 0,
// except weapons and items, which have their middle at 0.

function groundPicture(place, chance) {
  const W = 2048, k = W / GROUND[0], H = Math.round(GROUND[1] * k), canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const c = canvas.getContext('2d'), r = chance.fraction, X = x => (x + GROUND[0] / 2) * k, Z = z => (z + GROUND[1] / 2) * k;
  const rect = (color, x, z, w, h) => { c.fillStyle = color; c.fillRect(X(x), Z(z), w * k, h * k); };
  c.fillStyle = place.grass;
  c.fillRect(0, 0, W, H);
  // Large soft patches, then blades.
  for (let i = 0; i < 90; i++) { const x = r() * W, y = r() * H, s = 60 + r() * 150, g = c.createRadialGradient(x, y, 0, x, y, s); g.addColorStop(0, (i % 2 ? place.dark : place.light) + '88'); g.addColorStop(1, (i % 2 ? place.dark : place.light) + '00'); c.fillStyle = g; c.fillRect(x - s, y - s, s * 2, s * 2); }
  c.lineWidth = 1.6;
  for (let i = 0; i < 15000; i++) { const x = r() * W, y = r() * H; c.strokeStyle = (i % 2 ? place.dark : place.light) + (i % 3 ? '99' : 'dd'); c.beginPath(); c.moveTo(x, y); c.lineTo(x + (r() - 0.5) * 5, y - 4 - r() * 7); c.stroke(); }
  if (!place.snow) for (let i = 0; i < 420; i++) { const x = r() * W, y = r() * H; c.fillStyle = ['#ffffff', '#ffe27a', '#f7b4cf'][i % 3]; for (let j = 0; j < 4; j++) { c.beginPath(); c.arc(x + Math.cos(j * 1.57) * 2.4, y + Math.sin(j * 1.57) * 2.4, 1.9, 0, 7); c.fill(); } }
  // Pavement, kerbs and road.
  for (const s of [-1, 1]) {
    const z = s > 0 ? ROAD : -ROAD - 1.8;
    rect(place.snow ? '#d9e0e8' : place.night ? '#6a7084' : '#b9b4a8', -30, z, 60, 1.8);
    for (let x = -30; x < 30; x += 1.2) { rect(`rgba(${r() < 0.5 ? '0,0,0' : '255,255,255'},${r() * 0.07})`, x, z, 1.2, 1.8); rect('rgba(0,0,0,0.16)', x, z, 0.035, 1.8); }
    rect('rgba(0,0,0,0.16)', -30, z + 0.9, 60, 0.035);
    rect(place.snow ? '#aeb8c4' : place.night ? '#8a90a6' : '#d7d2c6', -30, s > 0 ? z : z + 1.58, 60, 0.22);
  }
  rect(place.road, -30, -ROAD, 60, ROAD * 2);
  for (let i = 0; i < 16000; i++) { c.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.1)'; c.fillRect(r() * W, Z(-ROAD) + r() * ROAD * 2 * k, 2.2, 2.2); }
  for (let i = 0; i < 26; i++) { const x = r() * W, y = Z(-ROAD) + r() * ROAD * 2 * k, s = 40 + r() * 90, g = c.createRadialGradient(x, y, 0, x, y, s); g.addColorStop(0, place.wet ? 'rgba(170,195,225,0.3)' : place.snow ? 'rgba(255,255,255,0.4)' : 'rgba(0,0,0,0.12)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.save(); c.beginPath(); c.rect(0, Z(-ROAD), W, ROAD * 2 * k); c.clip(); c.fillStyle = g; c.fillRect(x - s, y - s, s * 2, s * 2); c.restore(); }
  // Cracks, a drain, white lines, and crossings.
  c.strokeStyle = 'rgba(0,0,0,0.25)';
  for (let i = 0; i < 12; i++) { let x = r() * W, y = Z(-ROAD) + r() * ROAD * 2 * k; c.beginPath(); c.moveTo(x, y); for (let j = 0; j < 6; j++) c.lineTo(x += (r() - 0.5) * 40, y = clamp(y + (r() - 0.5) * 30, Z(-ROAD), Z(ROAD))); c.stroke(); }
  const line = place.night ? '#c6cbe0' : '#f1efe6';
  for (let x = -29; x < 30; x += 3) if (Math.abs(x + 0.8) > 6.3 && Math.abs(Math.abs(x + 0.8) - 12) > 2) rect(line, x, -0.09, 1.6, 0.18);
  for (const x of [-13.4, 10.6]) for (let i = 0; i < 9; i++) rect(line, x, -ROAD + 0.25 + i * 1.12, 2.8, 0.6);
  // The bay the bus stands in.
  c.strokeStyle = '#ffce2e';
  c.lineWidth = 0.13 * k;
  c.setLineDash([0.7 * k, 0.35 * k]);
  c.strokeRect(X(-5.9), Z(-2.7), 11.8 * k, 5.4 * k);
  c.setLineDash([]);
  c.fillStyle = '#ffce2e';
  c.font = `800 ${0.85 * k}px "Arial Black", Arial, sans-serif`;
  c.textAlign = 'center';
  c.fillText('SCHOOL  BUS', X(0), Z(3.7));
  // Paths over the grass, and hopscotch in chalk.
  for (const s of [-1, 1]) for (const x of [-0.9]) { rect(place.snow ? '#cdd6e0' : place.night ? '#5b6278' : '#cdbf9f', x, s > 0 ? ROAD + 1.8 : -23, 1.8, 23 - ROAD - 1.8); for (let i = 0; i < 260; i++) { c.fillStyle = r() < 0.5 ? 'rgba(0,0,0,0.09)' : 'rgba(255,255,255,0.14)'; c.fillRect(X(x) + r() * 1.75 * k, Z(s > 0 ? ROAD + 1.8 + r() * 15 : -7 - r() * 15), 4, 3); } }
  c.strokeStyle = 'rgba(255,255,255,0.75)';
  c.lineWidth = 3;
  for (let i = 0; i < 6; i++) for (const o of i % 2 ? [-0.36, 0.36] : [0]) c.strokeRect(X(5 + i * 0.7), Z(6.1 + o - 0.33), 0.66 * k, 0.66 * k);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return map;
}
