// Every drawing on the canvases: ground, streets, houses, the band. It never changes the game.
//
// `View` holds how the board lies: `side` is true when it is turned for a tall screen, which swaps across and down.
// Drawing functions take a canvas context whose unit is one cell, with 0,0 in the middle of that cell.

const COLORS = { grass: ['#7fcb66', '#74c05c'], kerb: '#7a7f99', road: '#f4f1ff', oldKerb: '#4d5268', old: '#a9aec4', walked: '#ffd23f', arrow: '#1f4fa3', ink: '#14213d', red: '#e2342d', white: '#fffbea' };
const ROOFS = [['#e8573f', '#c63f2b'], ['#f08c2e', '#cf6f17'], ['#5f7fd1', '#4461b0'], ['#b35bb0', '#8f418d'], ['#2fa39a', '#1f8078']];
const STEP = [[0, -1], [1, 0], [0, 1], [-1, 0]];

class View {
  side = false;
  turn = s => (this.side ? 3 - s : s);
  xy = cell => {
    const x = cell % WIDE, y = Math.floor(cell / WIDE);
    return this.side ? [y, x] : [x, y];
  };
  cellAt = (x, y) => {
    if (this.side) [x, y] = [y, x];
    return x < 0 || y < 0 || x >= WIDE || y >= HIGH ? -1 : y * WIDE + x;
  };
  get cols() { return this.side ? HIGH : WIDE; }
  get rows() { return this.side ? WIDE : HIGH; }
}

// Where a marcher is, `t` of the way from one side to another (as they lie on the screen).
function spot(from, out, t, square) {
  const [fx, fy] = STEP[from], [ox, oy] = STEP[out];
  if (square) {
    const r = 0.31, walk = 0.1;
    if (t < walk || t > 1 - walk) {
      const [x, y, k] = t < walk ? [fx, fy, t / walk] : [ox, oy, (1 - t) / walk];
      const far = 0.5 - (0.5 - r) * k;
      return [x * far, y * far];
    }
    const a = Math.atan2(fy, fx) + (t - walk) / (1 - 2 * walk) * Math.PI * 3;
    return [Math.cos(a) * r, Math.sin(a) * r];
  }
  if (across(from) === out) return [fx * (0.5 - t), fy * (0.5 - t)];
  const c = Math.cos(t * Math.PI / 2) / 2, s = Math.sin(t * Math.PI / 2) / 2;
  return [(fx + ox) / 2 - ox * c - fx * s, (fy + oy) / 2 - oy * c - fy * s];
}

const disc = (c, x, y, r, color) => { c.fillStyle = color; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
const block = (c, x, y, w, h, color, r = 0) => { c.fillStyle = color; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };

function lane(c, a, b, width, color, part = 1) {
  const [ax, ay] = STEP[a], [bx, by] = STEP[b];
  c.strokeStyle = color;
  c.lineWidth = width;
  const long = across(a) === b ? 1 : Math.PI / 4;
  c.setLineDash(part < 1 ? [long * part, 9] : []);
  c.beginPath();
  // A hair longer than the cell, so that no gap shows between two streets.
  c.moveTo(ax * 0.505, ay * 0.505);
  if (across(a) === b) c.lineTo(bx * 0.505, by * 0.505);
  else { c.arcTo(0, 0, bx / 2, by / 2, 0.5); c.lineTo(bx * 0.505, by * 0.505); }
  c.stroke();
  c.setLineDash([]);
}

// A piece of street. `walked` is, for each link, how much of it the parade has covered and from which side.
function drawStreet(c, kind, turn, fixed, walked = []) {
  const kerb = fixed ? COLORS.oldKerb : COLORS.kerb, road = fixed ? COLORS.old : COLORS.road;
  const links = LINKS[kind].map(([a, b]) => [turn(a), turn(b)]);
  if (isSquare(kind)) disc(c, 0, 0, 0.47, kerb);
  for (const [a, b] of links) lane(c, a, b, 0.58, kerb);
  for (const [a, b] of links) lane(c, a, b, 0.44, road);
  if (kind === 'x') {
    // Stripes for walking over, so a crossing differs from two streets by more than its shape.
    c.fillStyle = kerb;
    for (const s of [-1, 1]) for (const i of [-1, 0, 1]) {
      c.fillRect(i * 0.13 - 0.035, s * 0.36 - 0.05, 0.07, 0.1);
      c.fillRect(s * 0.36 - 0.05, i * 0.13 - 0.035, 0.1, 0.07);
    }
  }
  if (isSquare(kind)) disc(c, 0, 0, 0.42, walked[0] ? COLORS.walked : road);
  else links.forEach(([a, b], i) => {
    const w = walked[i];
    if (w) lane(c, w.from === a ? a : b, w.from === a ? b : a, 0.44, COLORS.walked, w.part);
  });
  if (fixed && !isSquare(kind)) {
    c.fillStyle = COLORS.oldKerb;
    for (const [a, b] of links) for (const t of [0.12, 0.37, 0.63, 0.88]) {
      const [x, y] = spot(a, b, t), [p, q] = spot(a, b, t + 0.02);
      const l = Math.hypot(p - x, q - y), nx = -(q - y) / l, ny = (p - x) / l;
      for (const k of [-0.11, 0.11]) { c.beginPath(); c.arc(x + nx * k, y + ny * k, 0.03, 0, 7); c.fill(); }
    }
  }
  if (isOneWay(kind)) {
    const [a, b] = links[0];
    const [x, y] = spot(a, b, 0.5), [p, q] = spot(a, b, 0.52);
    c.save();
    c.translate(x, y);
    c.rotate(Math.atan2(q - y, p - x));
    c.fillStyle = COLORS.arrow;
    c.beginPath();
    for (const [i, j] of [[0.24, 0], [0.02, 0.19], [0.02, 0.075], [-0.24, 0.075], [-0.24, -0.075], [0.02, -0.075], [0.02, -0.19]]) c.lineTo(i, j);
    c.fill();
    c.restore();
  }
  if (isSquare(kind)) {
    disc(c, 0, 0, 0.19, kerb);
    disc(c, 0, 0, 0.15, '#58b8e8');
    disc(c, 0, 0, 0.06, COLORS.white);
  }
}

function drawGround(c, x, y) {
  c.fillStyle = COLORS.grass[(x + y) % 2];
  c.fillRect(-0.5, -0.5, 1.01, 1.01);
}

function drawHouse(c, cell) {
  const roof = ROOFS[hash(`roof ${cell}`) % ROOFS.length], down = hash(`way ${cell}`) % 2;
  block(c, -0.4, -0.36, 0.86, 0.84, '#0f2c5c33', 0.05);
  c.save();
  if (down) c.rotate(Math.PI / 2);
  block(c, -0.43, -0.43, 0.86, 0.43, roof[0]);
  block(c, -0.43, 0, 0.86, 0.43, roof[1]);
  c.strokeStyle = '#ffffff40';
  c.lineWidth = 0.02;
  c.beginPath();
  for (const k of [0.14, 0.28]) for (const s of [-1, 1]) { c.moveTo(-0.43, k * s); c.lineTo(0.43, k * s); }
  c.stroke();
  block(c, 0.14, -0.3, 0.17, 0.17, '#5b4a57');
  block(c, 0.175, -0.265, 0.1, 0.1, '#2b2030');
  c.restore();
}

function drawTree(c, cell) {
  const a = hash(`tree ${cell}`) % 7;
  disc(c, 0.05, 0.08, 0.4, '#0f2c5c33');
  for (let i = 0; i < 5; i++) disc(c, Math.cos(a + i * 1.257) * 0.2, Math.sin(a + i * 1.257) * 0.2, 0.22, '#2f7d43');
  disc(c, -0.03, -0.04, 0.25, '#3d9652');
  disc(c, -0.09, -0.1, 0.12, '#55b066');
}

// People in the four corners, so that they show beside any street. They jump when the parade passes.
function drawCrowd(c, cell, jump) {
  const coats = ['#e2342d', '#1f4fa3', '#ff9d2e', '#8f418d', '#ffffff', '#14213d'];
  const skins = ['#f6cfa8', '#c98c5e', '#7d4e34', '#eab58a'];
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sy], corner) => {
    [[0.4, 0.38], [0.27, 0.41]].forEach(([x, y], i) => {
      const h = hash(`fan ${cell} ${corner} ${i}`);
      const up = jump ? Math.abs(Math.sin(jump * 9 + h % 5)) * 0.07 : 0;
      if (i && corner % 3) return;
      block(c, sx * x - 0.075, sy * y - 0.01 - up, 0.15, 0.12, coats[h % 6], 0.05);
      disc(c, sx * x, sy * y - 0.05 - up, 0.065, skins[(h >> 4) % 4]);
    });
  });
  c.strokeStyle = '#fffbea';
  c.lineWidth = 0.035;
  c.setLineDash([0.09, 0.07]);
  c.strokeRect(-0.47, -0.47, 0.94, 0.94);
  c.setLineDash([]);
}

function drawHall(c, out) {
  const [x, y] = STEP[out];
  c.save();
  c.rotate(Math.atan2(y, x));
  block(c, 0, -0.29, 0.5, 0.58, COLORS.kerb);
  block(c, 0, -0.22, 0.5, 0.44, COLORS.walked);
  c.restore();
  block(c, -0.36, -0.36, 0.76, 0.76, '#0f2c5c44', 0.05);
  block(c, -0.39, -0.39, 0.76, 0.76, '#c22a24', 0.04);
  block(c, -0.3, -0.3, 0.58, 0.58, '#e2342d', 0.03);
  c.strokeStyle = COLORS.white;
  c.lineWidth = 0.04;
  c.strokeRect(-0.3, -0.3, 0.58, 0.58);
}

function drawStand(c, open, sway) {
  const [x, y] = STEP[open];
  c.save();
  c.rotate(Math.atan2(y, x));
  block(c, 0, -0.29, 0.5, 0.58, COLORS.kerb);
  block(c, 0, -0.22, 0.5, 0.44, COLORS.road);
  c.restore();
  disc(c, 0.03, 0.04, 0.42, '#0f2c5c44');
  for (let i = 0; i < 8; i++) {
    c.fillStyle = i % 2 ? COLORS.white : COLORS.arrow;
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(Math.cos((i + 0.5) * Math.PI / 4) * 0.43, Math.sin((i + 0.5) * Math.PI / 4) * 0.43);
    c.lineTo(Math.cos((i + 1.5) * Math.PI / 4) * 0.43, Math.sin((i + 1.5) * Math.PI / 4) * 0.43);
    c.fill();
  }
  disc(c, 0, 0, 0.13, COLORS.walked);
  // A musical note, so it is not only a striped roof.
  c.fillStyle = COLORS.ink;
  c.beginPath(); c.ellipse(-0.025, 0.05, 0.04, 0.03, -0.4, 0, 7); c.fill();
  c.fillRect(0.005, -0.08 + sway, 0.02, 0.13 - sway);
  c.fillRect(0.005, -0.08 + sway, 0.06, 0.03);
}

// An arch in the edge of the board, with the letter of the gate.
function drawGate(c, side, letter, margin) {
  const [x, y] = STEP[side];
  c.save();
  c.translate(x * (0.5 + margin / 2), y * (0.5 + margin / 2));
  const [w, h] = x ? [margin, 0.94] : [0.94, margin];
  block(c, -w / 2, -h / 2, w, h, '#8f94ad', 0.05);
  const [a, b] = x ? [margin, 0.5] : [0.5, margin];
  block(c, -a / 2, -b / 2, a, b, COLORS.white, 0.03);
  c.fillStyle = COLORS.ink;
  c.font = '700 .3px "Trebuchet MS", sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(letter, 0, 0.02);
  c.restore();
}

// One of the band, feet at 0,0. Heights are in cells.
function drawPlayer(c, part, left) {
  const skins = ['#f6cfa8', '#7d4e34', '#eab58a', '#c98c5e'];
  const leader = part === 0;
  c.fillStyle = COLORS.ink;
  c.fillRect(-0.06, -0.08 - (left ? 0.02 : 0), 0.045, 0.08);
  c.fillRect(0.015, -0.08 - (left ? 0 : 0.02), 0.045, 0.08);
  block(c, -0.085, -0.22, 0.17, 0.16, leader ? COLORS.white : COLORS.red, 0.04);
  c.strokeStyle = leader ? COLORS.red : COLORS.white;
  c.lineWidth = 0.03;
  c.beginPath(); c.moveTo(-0.07, -0.2); c.lineTo(0.07, -0.08); c.stroke();
  disc(c, 0, -0.27, 0.06, skins[part % 4]);
  block(c, -0.065, leader ? -0.44 : -0.39, 0.13, leader ? 0.15 : 0.1, COLORS.ink, 0.02);
  disc(c, 0, leader ? -0.46 : -0.4, 0.03, COLORS.walked);
  if (leader) { c.strokeStyle = '#b07600'; c.lineWidth = 0.03; c.beginPath(); c.moveTo(0.11, -0.05); c.lineTo(0.15, -0.42); c.stroke(); disc(c, 0.15, -0.43, 0.035, COLORS.walked); }
  else if (part === 1) { block(c, -0.09, -0.17, 0.18, 0.1, COLORS.white, 0.02); c.fillStyle = COLORS.arrow; c.fillRect(-0.09, -0.135, 0.18, 0.03); }
  else if (part === 2) { c.fillStyle = '#ffd23f'; c.strokeStyle = '#b07600'; c.lineWidth = 0.012; c.beginPath(); c.moveTo(0, -0.25); c.lineTo(0.17, -0.31); c.lineTo(0.17, -0.18); c.closePath(); c.fill(); c.stroke(); }
  else if (part === 3) { disc(c, 0.02, -0.15, 0.08, '#d99a00'); disc(c, 0.02, -0.15, 0.045, '#7a4d00'); }
}

const BIG = 1.25;            // how large the band is drawn

// The band in small pictures made once for each size.
class Troupe {
  size = 0;
  picture(part, left, size) {
    if (size !== this.size) { this.size = size; this.made = {}; }
    return this.made[`${part}${left}`] ??= (() => {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = Math.ceil(size * BIG * 0.56);
      const c = canvas.getContext('2d');
      c.scale(size * BIG, size * BIG);
      c.translate(0.28, 0.52);
      drawPlayer(c, part, left);
      return canvas;
    })();
  }
  // x and y in pixels
  draw(c, i, x, y, size, beat) {
    const part = i === 0 ? 0 : 1 + (i - 1) % 3, left = (Math.floor(beat) + i) % 2;
    const p = this.picture(part, left, size);
    c.drawImage(p, Math.round(x - size * BIG * 0.28), Math.round(y - size * BIG * 0.46 - (left ? size * 0.02 : 0)));
  }
}
