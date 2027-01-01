// Draws the table on the canvas: weather, lighthouse, lamps, balls and sparks. Reads the game and never changes it.

const INK = '#12263a';
const SNOW = '#f6f4ea';
const RED = '#d8392b';
const DARK_RED = '#9c2320';
const GLOW = '#ffd23e';
const FOAM = '#a5d2d3';

const blend = (a, b, t) => `rgb(${[1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t)).join()})`;

// Each ship in a box of 60 by 30, standing on y = 0: the hull, then blocks of [x, y, width, height, colour].
const LOOKS = {
  trawler: { hull: [-24, 24, 11], blocks: [[-16, -23, 13, 12, 1], [8, -30, 2, 19, 2], [-9, -31, 2, 9, 2]] },
  ferry: { hull: [-29, 29, 9], blocks: [[-24, -18, 48, 9, 1], [-12, -25, 24, 7, 1], [-3, -32, 7, 8, 0]] },
  collier: { hull: [-29, 28, 12], blocks: [[-25, -24, 12, 13, 1], [-21, -32, 6, 9, 0], [-8, -16, 13, 5, 2], [9, -16, 13, 5, 2]] },
  mail: { hull: [-22, 24, 10], blocks: [[-10, -20, 20, 10, 1], [-4, -26, 9, 6, 0]] },
  yacht: { hull: [-22, 22, 7], sail: true, blocks: [] },
  tug: { hull: [-20, 20, 13], blocks: [[-6, -25, 14, 12, 1], [-15, -26, 7, 14, 0]] },
  pilot: { hull: [-22, 25, 8], blocks: [[-10, -17, 17, 9, 0], [-3, -28, 2, 11, 2]] },
  liner: { hull: [-30, 30, 12], blocks: [[-23, -20, 45, 9, 1], [-15, -32, 7, 12, 0], [-3, -32, 7, 12, 0], [9, -32, 7, 12, 0]] },
};
function drawShip(c, id, x, y, size, lit, flat) {
  const { hull: [back, front, high], blocks, sail } = LOOKS[id];
  const colours = [RED, SNOW, blend('#12263a', '#a5d2d3', 0.6)];
  c.save();
  c.translate(x, y);
  c.scale(size, size);
  for (const [bx, by, w, h, k] of blocks) {
    c.fillStyle = flat ?? colours[k];
    c.fillRect(bx, by, w, h);
  }
  if (sail) {
    c.fillStyle = flat ?? SNOW;
    c.beginPath();
    c.moveTo(1, -36), c.lineTo(20, -10), c.lineTo(1, -10);
    c.moveTo(-2, -31), c.lineTo(-2, -10), c.lineTo(-16, -10);
    c.fill();
  }
  c.fillStyle = flat ?? RED;
  c.beginPath();
  c.moveTo(back, -high), c.lineTo(front, -high - 2), c.lineTo(front - 7, 0), c.lineTo(back + 4, 0);
  c.fill();
  if (lit) {
    c.fillStyle = GLOW;
    for (let i = 0; i < 4; i++) c.fillRect(back + 9 + i * 9, -high + 3, 4, 3.5);
  }
  c.restore();
}
const berth = i => ({ x: MID - 105 + (i % 4) * 70, y: i < 4 ? 600 : 655 });

const ARROWS = {
  west: { x: 41, y: 505, a: 0 },
  stairs: { x: 96, y: 492, a: 0 },
  rock: { x: 178, y: 458, a: -0.06 },
  door: { x: MID, y: 512, a: 0 },
  buoy: { x: 330, y: 462, a: 0 },
  slipway: { x: 408, y: 492, a: 0 },
  east: { x: 463, y: 505, a: 0 },
};

class Art {
  constructor(canvas) {
    this.canvas = canvas;
    this.c = canvas.getContext('2d');
    this.back = document.createElement('canvas');
    this.rails = document.createElement('canvas');
    this.sparks = [];
    this.words = [];
    this.flash = {};
    this.shake = 0;
    this.eye = 1000;
    this.turn = 0;
    this.trails = new WeakMap();
  }
  // Fits the table in the canvas. In a low window it is drawn larger than fits, and follows the ball.
  fit() {
    const { clientWidth: w, clientHeight: h } = this.canvas;
    const dpr = Math.min(2, devicePixelRatio || 1);
    if (w === this.w && h === this.h && dpr === this.dpr) return;
    Object.assign(this, { w, h, dpr });
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.scale = Math.min(w / TABLE.w, Math.max(h / TABLE.h, 0.56));
    this.left = (w - TABLE.w * this.scale) / 2;
    this.drawn = null;
  }
  // Where a place on the page is on the table.
  toTable(px, py) {
    const box = this.canvas.getBoundingClientRect();
    return { x: (px - box.left - this.left) / this.scale, y: (py - box.top) / this.scale + this.top, share: (py - box.top) / box.height };
  }
  happen(e, game) {
    const say = (text, x, y, big) => this.words.push({ text, x, y, big, life: big ? 1.7 : 0.9, all: big ? 1.7 : 0.9 });
    const puff = (x, y, n, colour, speed = 160) => {
      if (this.calm) return;
      for (let i = 0; i < n; i++) {
        const a = Math.random() * 7;
        const v = speed * (0.3 + Math.random());
        this.sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, colour, life: 0.5 });
      }
    };
    const key = e.i === undefined ? e.type : `${e.type}${e.i}`;
    this.flash[e.side ? `sling${e.side}` : key] = 1;
    if (e.type === 'buoy') puff(BUOYS[e.i].x, BUOYS[e.i].y, 6, FOAM, 220);
    else if (e.type === 'rock') puff(ROCKS[e.i].x, ROCKS[e.i].y, 10, '#8b9aa3');
    else if (e.type === 'drain') puff(e.x, 950, 18, FOAM, 330);
    else if (e.type === 'wave') puff(e.i ? 472 : 32, 850, 22, SNOW, 260);
    else if (e.type === 'combo') say(`Combo ×${e.n}`, MID, 545, false);
    else if (e.type === 'jackpot') say(`+${e.points.toLocaleString()}`, MID, 545, true);
    else if (e.type === 'home') {
      say(`${SHIPS[e.id].what} home!`, MID, 545, true);
      const b = berth(SHIP_IDS.indexOf(e.id));
      puff(b.x, b.y - 10, 30, GLOW, 260);
    } else if (e.type === 'skill') say('Skill shot!', MID, 190, true);
    else if (e.type === 'saved') say('Washed back up!', MID, 545, true);
    else if (e.type === 'tilt') say('TILT', MID, 545, true);
    else if (e.type === 'multi') say(e.kind === 'all' ? 'ALL SHIPS!' : 'Lifeboat away!', MID, 545, true);
    else if (e.type === 'extra') say('Extra ball!', MID, 545, true);
    else if (e.type === 'lanes') say(`Bonus ×${e.times}`, MID, 190, true);
    if (e.type === 'nudge') this.shake = 1;
    if (e.type === 'ballOver' && !e.tilted) say(`Bonus ${e.bonus.toLocaleString()}`, MID, 545, true);
  }
  clear() {
    this.sparks = [];
    this.words = [];
    this.flash = {};
  }

  // ------------------------------------------------------------ what does not move

  layer(canvas, draw) {
    canvas.width = Math.ceil(TABLE.w * this.scale * this.dpr);
    canvas.height = Math.ceil(TABLE.h * this.scale * this.dpr);
    const c = canvas.getContext('2d');
    c.scale(this.scale * this.dpr, this.scale * this.dpr);
    c.lineJoin = c.lineCap = 'round';
    draw(c);
  }
  shape(c) {
    c.beginPath();
    c.moveTo(8, 960);
    for (const [i, [x, y]] of arch.entries()) c.lineTo(270 + (x - 270) * (i ? 1.02 : 1.032), 250 + (y - 250) * 1.03);
    c.lineTo(532, 960);
    c.closePath();
  }
  line(c, points, width, colour, dx = 0, dy = 0) {
    c.lineWidth = width;
    c.strokeStyle = colour;
    c.beginPath();
    for (const [x, y] of points) c.lineTo(x + dx, y + dy);
    c.stroke();
  }
  scenery(c, dawn) {
    this.shape(c);
    c.save();
    c.clip();
    const sky = c.createLinearGradient(0, 0, 0, 480);
    sky.addColorStop(0, blend('#24405a', '#3f6d94', dawn));
    sky.addColorStop(1, blend('#4d7484', '#f0a583', dawn));
    c.fillStyle = sky;
    c.fillRect(0, 0, 540, 520);
    // Clouds, in flat shapes with a lighter top.
    for (const [x, y, s] of [[90, 90, 1.1], [420, 130, 1.3], [250, 60, 0.9], [60, 330, 0.9], [470, 380, 1], [330, 340, 0.8], [170, 290, 0.8]]) for (const [colour, up] of [[blend('#6f93a0', '#f7cdb4', dawn), 7], [blend('#3b5d72', '#b9828a', dawn), 0]]) {
      c.fillStyle = colour;
      c.beginPath();
      for (const [dx, dy, r] of [[-44, 6, 20], [-16, -8, 28], [18, -2, 24], [46, 8, 17]]) c.moveTo(x + dx * s + r * s, y + (dy - up) * s), c.arc(x + dx * s, y + (dy - up) * s, r * s, 0, 7);
      c.fill();
    }
    // The sea, in rows of waves.
    for (let i = 0; i < 12; i++) {
      const y = 500 + i * 40;
      c.fillStyle = blend(blend('#2f7282', '#5d8fa0', dawn).replace(/rgb\((\d+),(\d+),(\d+)\)/, (_, ...v) => `#${v.slice(0, 3).map(n => Number(n).toString(16).padStart(2, '0')).join('')}`), '#0f3347', i / 11);
      c.beginPath();
      c.moveTo(0, 960);
      for (let x = 0; x <= 540; x += 6) c.lineTo(x, y + Math.abs(Math.sin((x + i * 31) / 27)) * -9);
      c.lineTo(540, 960);
      c.fill();
    }
    // The island under the tower.
    c.fillStyle = '#26343f';
    c.beginPath();
    for (const [x, y] of [[150, 545], [176, 508], [200, 502], [214, 476], [290, 476], [308, 500], [332, 510], [356, 545]]) c.lineTo(x, y);
    c.fill();
    c.fillStyle = '#4a5d68';
    c.beginPath();
    for (const [x, y] of [[150, 545], [176, 508], [200, 502], [214, 476], [252, 476], [238, 512], [212, 522], [200, 545]]) c.lineTo(x, y);
    c.fill();
    c.fillStyle = FOAM;
    c.beginPath();
    for (let x = 142; x < 366; x += 16) c.moveTo(x + 11, 545), c.arc(x, 547, 11, 0, 7);
    c.fill();
    c.restore();

    // The lighthouse, with its stripes.
    const tower = y => 17 + ((y - 372) / 100) * 11;
    for (let i = 0; i < 5; i++) {
      const y = 372 + i * 20;
      for (const [half, colours] of [[1, i % 2 ? [SNOW, '#c3cfd0'] : [RED, DARK_RED]]]) {
        c.fillStyle = colours[0];
        c.beginPath();
        c.moveTo(MID - tower(y), y), c.lineTo(MID + tower(y), y), c.lineTo(MID + tower(y + 20) * half, y + 20), c.lineTo(MID - tower(y + 20), y + 20);
        c.fill();
        c.fillStyle = colours[1];
        c.beginPath();
        c.moveTo(MID + 4, y), c.lineTo(MID + tower(y), y), c.lineTo(MID + tower(y + 20), y + 20), c.lineTo(MID + 4, y + 20);
        c.fill();
      }
    }
    c.fillStyle = INK;
    c.beginPath();
    c.moveTo(MID - 17, 474), c.lineTo(MID - 17, 452), c.arc(MID, 452, 17, Math.PI, 0), c.lineTo(MID + 17, 474);
    c.fill();

    // Walls.
    const outer = [[13, 965], [13, 250], ...arch.slice(1, -1).map(([x, y]) => [270 + (x - 270) * 1.012, 250 + (y - 250) * 1.012]), [527, 250], [527, 965]];
    this.line(c, outer, 9, INK, 0, 2);
    this.line(c, outer, 6, SNOW);
    for (let i = 0; i < outer.length - 1; i++) if (i > 0 && i < outer.length - 2 && i % 4 < 2) this.line(c, [outer[i], outer[i + 1]], 6, RED);
    for (let y = 280; y < 950; y += 60) for (const x of [13, 527]) this.line(c, [[x, y], [x, y + 26]], 6, RED);
    const wall = points => {
      this.line(c, points, 9, INK, 0, 3);
      this.line(c, points, 6, SNOW);
    };
    wall([[488, 965], [488, 300]]);
    this.line(c, [[492, 918], [523, 918]], 6, INK);
    this.line(c, [[490, 299], [521, 271]], 4, GLOW);
    for (const p of [GUIDE_L, GUIDE_R, ROOF, ROOF.map(flip), INLANE, INLANE.map(flip)]) wall(p);
    for (const x of LANE_POSTS) {
      this.line(c, [[x, 112], [x, 158]], 11, INK, 0, 3);
      this.line(c, [[x, 112], [x, 158]], 8, SNOW);
    }
    // Slingshots are rocks in the surf.
    for (const s of [SLING, SLING.map(flip)]) {
      c.fillStyle = '#33444f';
      c.beginPath();
      for (const [x, y] of s) c.lineTo(x, y);
      c.fill();
      c.fillStyle = '#61767f';
      c.beginPath();
      const [a, b, d] = s;
      for (const [x, y] of [a, [(a[0] + b[0] + d[0]) / 3, (a[1] + b[1] + d[1]) / 3 + 4], d]) c.lineTo(x, y);
      c.fill();
      this.line(c, s, 10, SNOW);
      this.line(c, [s[0], s[2]], 10, RED);
    }
  }
  railing(c) {
    for (const { line } of Object.values(RAILS)) {
      const side = d => line.map((p, i) => {
        const q = line[Math.min(line.length - 1, i + 1)];
        const o = line[Math.max(0, i - 1)];
        const l = Math.hypot(q.x - o.x, q.y - o.y) || 1;
        return [p.x - ((q.y - o.y) / l) * d, p.y + ((q.x - o.x) / l) * d];
      });
      const [a, b] = [side(11), side(-11)];
      for (const s of [a, b]) this.line(c, s, 3, 'rgba(10,25,40,.45)', 3, 6);
      for (let i = 3; i < a.length; i += 5) this.line(c, [a[i], b[i]], 2, 'rgba(246,244,234,.55)');
      for (const s of [a, b]) this.line(c, s, 3, SNOW);
    }
  }

  // ------------------------------------------------------------ every frame

  draw(game, dt, clock) {
    this.fit();
    if (!this.w || !this.h) return;
    const { c, scale } = this;
    const dawn = game.home.length / SHIP_IDS.length;
    if (this.drawn !== dawn) {
      this.drawn = dawn;
      this.layer(this.back, l => this.scenery(l, dawn));
      this.layer(this.rails, l => this.railing(l));
    }
    const seen = this.h / scale;
    const low = Math.max(0, TABLE.h - seen);
    const lead = game.balls.reduce((a, b) => (b.x < 488 && (!a || b.y > a.y) ? b : a), null);
    // At the start of a ball the lanes at the top matter most.
    const want = low ? Math.max(0, Math.min(low, lead ? lead.y - seen * 0.5 : game.balls.some(b => b.y < 850) ? 0 : low)) : 0;
    this.eye = this.calm ? want : this.eye + (Math.min(low, want) - this.eye) * Math.min(1, dt * 7);
    this.top = low ? Math.min(low, this.eye) : (TABLE.h - seen) / 2;
    this.shake = Math.max(0, this.shake - dt * 5);
    for (const k in this.flash) if ((this.flash[k] -= dt * 4) <= 0) delete this.flash[k];

    c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    c.clearRect(0, 0, this.w, this.h);
    const s = this.dpr * scale;
    c.setTransform(s, 0, 0, s, this.left * this.dpr, (-this.top - (this.calm ? 0 : Math.sin(this.shake * 9) * this.shake * 7)) * s);
    c.lineJoin = c.lineCap = 'round';
    c.drawImage(this.back, 0, 0, TABLE.w, TABLE.h);
    c.save();
    this.shape(c);
    c.clip();
    this.lamps(c, game, clock);
    this.beam(c, game, dt, dawn);
    if (!this.calm) this.rain(c, clock, 1 - dawn);
    c.restore();
    this.parts(c, game, clock);
    for (const b of game.balls) if (!b.on) this.ball(c, b);
    c.drawImage(this.rails, 0, 0, TABLE.w, TABLE.h);
    for (const b of game.balls) if (b.on?.rail) this.ball(c, b);
    this.flying(c, dt);
  }
  lit(on, clock) {
    return on ? (this.calm || Math.sin(clock * 9) > -0.4 ? GLOW : '#c99a1c') : 'rgba(10,28,44,.42)';
  }
  lamps(c, game, clock) {
    const multi = game.multi;
    const doorOn = !game.task || game.wants('door') || (!multi && (game.boat || game.lampReady));
    const on = {
      west: game.wants('west') || multi === 'all',
      stairs: game.wants('stairs') || multi,
      rock: game.wants('rock'),
      door: doorOn,
      buoy: game.wants('buoy'),
      slipway: game.wants('slipway') || multi,
      east: game.wants('east') || game.wants('spin') || multi === 'all',
    };
    for (const k in ARROWS) {
      const { x, y, a } = ARROWS[k];
      c.save();
      c.translate(x, y);
      c.rotate(a);
      c.fillStyle = this.lit(on[k], clock);
      c.beginPath();
      c.moveTo(0, -17), c.lineTo(14, 1), c.lineTo(6, 1), c.lineTo(6, 15), c.lineTo(-6, 15), c.lineTo(-6, 1), c.lineTo(-14, 1);
      c.fill();
      c.restore();
    }
    SHIP_IDS.forEach((id, i) => {
      const { x, y } = berth(i);
      const now = game.task?.id === id;
      const home = game.home.includes(id);
      const next = !game.task && SHIP_IDS[game.pick] === id && !home;
      if (now || next) {
        c.fillStyle = now || Math.sin(clock * 9) > 0 ? GLOW : 'rgba(255,210,62,.35)';
        c.beginPath();
        c.ellipse(x, y - 11, 34, 25, 0, 0, 7);
        c.fill();
      }
      const bob = now && !this.calm ? Math.sin(clock * 3) * 2 : 0;
      drawShip(c, id, x, y + 4 + bob, 0.86, home, now || next ? INK : home ? null : 'rgba(8,24,40,.5)');
    });
    c.font = `bold 19px ${FONT}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    LANES.forEach((l, i) => {
      const skill = game.skill === i && Math.sin(clock * 10) > 0;
      c.fillStyle = game.lanes[i] || skill ? GLOW : 'rgba(10,28,44,.5)';
      c.beginPath();
      c.arc(l.x, l.y, 14, 0, 7);
      c.fill();
      c.fillStyle = game.lanes[i] || skill ? INK : SNOW;
      c.fillText('LAMP'[i], l.x, l.y + 1);
    });
    // The breakwaters, lit while they will throw a ball back.
    [30, 474].forEach((x, i) => {
      c.strokeStyle = game.walls[i] ? GLOW : 'rgba(10,28,44,.5)';
      c.lineWidth = 5;
      for (const y of [800, 816, 832]) {
        c.beginPath();
        c.moveTo(x - 8, y + 6), c.lineTo(x, y), c.lineTo(x + 8, y + 6);
        c.stroke();
      }
    });
  }
  beam(c, game, dt, dawn) {
    if (!this.calm) this.turn += dt * (game.multi ? 3.2 : 0.7);
    for (const a of [this.turn, this.turn + Math.PI]) {
      const x = Math.cos(a);
      const y = Math.sin(a);
      const g = c.createLinearGradient(MID, LAMP.y, MID + x * 620, LAMP.y + y * 620);
      g.addColorStop(0, `rgba(255,226,120,${0.42 + dawn * 0.2})`);
      g.addColorStop(1, 'rgba(255,226,120,0)');
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(MID, LAMP.y);
      c.lineTo(MID + Math.cos(a - 0.17) * 640, LAMP.y + Math.sin(a - 0.17) * 640);
      c.lineTo(MID + Math.cos(a + 0.17) * 640, LAMP.y + Math.sin(a + 0.17) * 640);
      c.fill();
    }
  }
  rain(c, clock, much) {
    c.strokeStyle = 'rgba(225,240,242,.2)';
    c.lineWidth = 1.5;
    c.beginPath();
    for (let i = 0; i < 70 * much; i++) {
      const y = ((i * 137.5 + clock * (620 + (i % 7) * 40)) % 1060) - 60;
      const x = ((i * 83.1 - y * 0.25) % 560 + 560) % 560;
      c.moveTo(x, y), c.lineTo(x - 7, y + 28);
    }
    c.stroke();
  }
  parts(c, game, clock) {
    const f = this.flash;
    // The lamp room.
    c.fillStyle = INK;
    c.beginPath(), c.arc(LAMP.x, LAMP.y, 18, 0, 7), c.fill();
    c.fillStyle = game.lampReady && Math.sin(clock * 12) > 0 ? SNOW : GLOW;
    c.beginPath(), c.arc(LAMP.x, LAMP.y, 12, 0, 7), c.fill();
    // Bell buoys.
    BUOYS.forEach((u, i) => {
      const hit = f[`buoy${i}`] ?? 0;
      const r = u.r + hit * 4;
      const disc = (radius, colour, dy = 0) => {
        c.fillStyle = colour;
        c.beginPath(), c.arc(u.x, u.y + dy, radius, 0, 7), c.fill();
      };
      disc(r + 1, 'rgba(10,25,40,.5)', 6);
      disc(r, game.wants('buoy') ? this.lit(true, clock) : SNOW);
      disc(r - 5, DARK_RED);
      disc(r - 5, hit > 0.3 ? '#ff8a6b' : RED, -2);
      disc(7, hit > 0.3 ? SNOW : GLOW, -2);
    });
    ROCKS.forEach((k, i) => {
      c.fillStyle = 'rgba(10,28,44,.4)';
      c.fillRect(k.x - 14, k.y - 2, 28, 5);
      if (!game.rocks[i]) return;
      c.fillStyle = '#2d3d48';
      c.beginPath();
      for (const [x, y] of [[-14, 7], [-15, -5], [-6, -13], [5, -11], [14, -4], [14, 7]]) c.lineTo(k.x + x, k.y + y);
      c.fill();
      c.fillStyle = game.wants('rock') ? this.lit(true, clock) : '#93a6ad';
      c.beginPath();
      for (const [x, y] of [[-14, 7], [-15, -5], [-6, -13], [0, -3], [-3, 7]]) c.lineTo(k.x + x, k.y + y);
      c.fill();
    });
    c.font = `bold 14px ${FONT}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    HORNS.forEach((h, i) => {
      const on = game.horns[i] || f[`horn${i}`] > 0.3;
      const x = h.x + (i < 2 ? 3 : -3);
      c.fillStyle = on ? GLOW : game.wants('horn') ? this.lit(true, clock) : SNOW;
      c.beginPath(), c.roundRect(x - 7, h.y - 21, 14, 42, 5), c.fill();
      c.fillStyle = on ? DARK_RED : INK;
      c.fillText('HORN'[i], x, h.y + 1);
    });
    // The weathervane turns about a line across the lane.
    const w = Math.cos(game.vane * Math.PI * 2);
    c.fillStyle = INK;
    c.fillRect(440, SPINNER.y - 1.5, 47, 3);
    c.fillStyle = game.wants('spin') ? GLOW : w > 0 ? RED : SNOW;
    c.fillRect(447, SPINNER.y - Math.abs(w) * 13, 33, Math.max(3, Math.abs(w) * 26));
    for (const [side, s] of [['west', SLING], ['east', SLING.map(flip)]]) if (f[`sling${side}`]) this.line(c, [s[0], s[2]], 10, GLOW);
    for (const p of game.flippers) this.flipper(c, p);
    // The plunger.
    const back = (game.charge ?? 0) * 26;
    c.fillStyle = INK;
    c.fillRect(503, 912 + back, 6, 60);
    c.fillStyle = RED;
    c.beginPath(), c.roundRect(494, 908 + back, 24, 9, 4), c.fill();
    if (game.charge !== null) {
      c.fillStyle = INK;
      c.fillRect(497, 690, 18, 164);
      c.fillStyle = GLOW;
      c.fillRect(500, 851 - game.charge * 158, 12, game.charge * 158);
    }
  }
  flipper(c, f) {
    const tip = flipperTip(f);
    const a = Math.atan2(tip.y - f.y, tip.x - f.x);
    const body = (base, end) => {
      c.beginPath();
      c.arc(0, 0, base, Math.PI / 2, -Math.PI / 2);
      c.arc(FLIPPER.length, 0, end, -Math.PI / 2, Math.PI / 2);
      c.closePath();
      c.fill();
    };
    c.save();
    c.translate(f.x, f.y + 5);
    c.rotate(a);
    c.fillStyle = 'rgba(8,20,34,.5)';
    body(11, 7);
    c.restore();
    c.save();
    c.translate(f.x, f.y);
    c.rotate(a);
    c.fillStyle = SNOW;
    body(11, 7);
    c.fillStyle = RED;
    body(8, 4);
    c.fillStyle = SNOW;
    c.fillRect(24, -6, 9, 12), c.fillRect(43, -5, 9, 10);
    c.restore();
  }
  ball(c, b) {
    const trail = this.trails.get(b) ?? [];
    this.trails.set(b, trail);
    trail.unshift([b.x, b.y]);
    trail.length = Math.min(trail.length, 9);
    if (!this.calm) trail.forEach(([x, y], i) => {
      c.fillStyle = `rgba(255,240,190,${0.22 - i * 0.024})`;
      c.beginPath(), c.arc(x, y, BALL - i * 0.8, 0, 7), c.fill();
    });
    c.fillStyle = 'rgba(8,20,34,.5)';
    c.beginPath(), c.arc(b.x + 2, b.y + 5, BALL, 0, 7), c.fill();
    const g = c.createRadialGradient(b.x - 4, b.y - 5, 1, b.x, b.y, BALL);
    g.addColorStop(0, '#fff');
    g.addColorStop(0.45, '#d5dfe2');
    g.addColorStop(1, '#6d8390');
    c.fillStyle = g;
    c.beginPath(), c.arc(b.x, b.y, BALL, 0, 7), c.fill();
    c.strokeStyle = INK;
    c.lineWidth = 1.5;
    c.stroke();
  }
  flying(c, dt) {
    this.sparks = this.sparks.filter(s => (s.life -= dt) > 0);
    for (const s of this.sparks) {
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy += 500 * dt;
      c.fillStyle = s.colour;
      c.fillRect(s.x - 2, s.y - 2, s.life * 9, s.life * 9);
    }
    this.words = this.words.filter(w => (w.life -= dt) > 0).slice(-3);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    this.words.forEach((w, i) => {
      c.font = `bold ${w.big ? 44 : 30}px ${FONT}`;
      c.globalAlpha = Math.min(1, w.life * 4);
      const y = Math.max(this.top + 40, w.y) - (this.words.filter(o => o.y === w.y).length - 1 - this.words.slice(0, i).filter(o => o.y === w.y).length) * 48;
      c.strokeStyle = INK;
      c.lineWidth = 9;
      c.strokeText(w.text, w.x, y);
      c.fillStyle = w.big ? GLOW : SNOW;
      c.fillText(w.text, w.x, y);
    });
    c.globalAlpha = 1;
  }
}
const FONT = "Bahnschrift, 'DIN Alternate', 'Roboto Condensed', 'Arial Narrow', sans-serif";
