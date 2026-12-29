// Drawing. Reads the run and never changes it.

// Small pictures of the goods, in a 32 by 32 box.
const PICTURES = {
  water: c => {
    c.fillStyle = '#2f7fb0';
    c.beginPath();
    c.moveTo(16, 2);
    c.bezierCurveTo(28, 18, 26, 30, 16, 30);
    c.bezierCurveTo(6, 30, 4, 18, 16, 2);
    c.fill();
    blob(c, '#a8dcf0', 12, 21, 2.5, 4);
  },
  flour: c => {
    shape(c, '#e3cf9f', [[7, 10], [25, 10], [28, 29], [4, 29]]);
    shape(c, '#c2a566', [[16, 10], [25, 10], [28, 29], [16, 29]]);
    shape(c, '#a9854a', [[9, 3], [23, 3], [21, 10], [11, 10]]);
  },
  wool: c => {
    for (const [x, y, r] of [[10, 13, 7], [21, 12, 8], [9, 21, 7], [22, 21, 8], [16, 17, 9]]) blob(c, '#fffdf5', x, y, r);
    c.strokeStyle = '#b9a98a';
    c.lineWidth = 2;
    for (const [x, y] of [[11, 14], [21, 14], [16, 22]]) {
      c.beginPath();
      c.arc(x, y, 3.4, 0, 4.4);
      c.stroke();
    }
  },
  oil: c => {
    shape(c, '#3a3f52', [[9, 26], [23, 26], [25, 30], [7, 30]]);
    shape(c, '#f2b632', [[10, 9], [22, 9], [24, 26], [8, 26]]);
    blob(c, '#fff3bf', 16, 19, 3.5, 6);
    shape(c, '#3a3f52', [[12, 3], [20, 3], [23, 9], [9, 9]]);
  },
  tea: c => {
    c.strokeStyle = '#2f7d57';
    c.lineWidth = 3;
    c.beginPath();
    c.arc(24, 17, 5, -1.6, 1.6);
    c.stroke();
    shape(c, '#2f7d57', [[4, 10], [25, 10], [21, 26], [8, 26]]);
    blob(c, '#7a3f1d', 14.5, 10, 10.5, 3);
    shape(c, '#20583d', [[3, 27], [26, 27], [22, 30], [7, 30]]);
  },
  glass: c => {
    shape(c, '#7ccfc4', [[5, 4], [27, 4], [27, 28], [5, 28]]);
    shape(c, '#c6f2ea', [[5, 20], [21, 4], [27, 4], [27, 7], [6, 28], [5, 28]]);
    c.strokeStyle = '#2c6a68';
    c.lineWidth = 2.5;
    c.strokeRect(5, 4, 22, 24);
  },
  clocks: c => {
    blob(c, '#8a4b2a', 16, 16, 14);
    blob(c, '#fff6dd', 16, 16, 10.5);
    c.strokeStyle = '#22304a';
    c.lineWidth = 2.6;
    c.beginPath();
    c.moveTo(16, 8.500);
    c.lineTo(16, 16);
    c.lineTo(21.5, 19);
    c.stroke();
  },
  spark: c => {
    shape(c, '#4a4f86', [[11, 7], [21, 7], [27, 15], [27, 30], [5, 30], [5, 15]]);
    shape(c, '#9c7a4d', [[12, 2], [20, 2], [20, 7], [12, 7]]);
    shape(c, '#ffe45c', [[18, 9], [9, 20], [15, 20], [12, 29], [23, 17], [17, 17]]);
  },
};
function shape(c, colour, points) {
  c.fillStyle = colour;
  c.beginPath();
  for (const [x, y] of points) c.lineTo(x, y);
  c.fill();
}
function blob(c, colour, x, y, rx, ry = rx) {
  c.fillStyle = colour;
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, 7);
  c.fill();
}
const pictures = {};
for (const g of GOOD_IDS) {
  const canvas = Object.assign(document.createElement('canvas'), { width: 96, height: 96 });
  const c = canvas.getContext('2d');
  c.scale(3, 3);
  PICTURES[g](c);
  pictures[g] = canvas;
}

const mix = (a, b, t) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(',')})`;
const ENVELOPES = { margaret: ['#c8402c', '#f4ead2'], thoughts: ['#e09a26', '#22304a'], talk: ['#2c7f78', '#ffd98a'], piano: ['#2b2f45', '#e8e2d0'] };
const ROOFS = ['#b83623', '#3d6d8c', '#7a4a78', '#c07a26', '#2c7f6a'];

class Chart {
  constructor(canvas) {
    this.canvas = canvas;
    this.c = canvas.getContext('2d');
    this.clock = 0;
    this.clouds = Array.from({ length: 16 }, (_, i) => ({ x: (i * 37) % 100, y: (i * 23) % 62, r: 5 + ((i * 7) % 6) }));
    this.flakes = Array.from({ length: 70 }, (_, i) => ({ x: (i * 61.8) % 100, y: (i * 38.2) % 62, v: 5 + (i % 5) }));
  }
  fit() {
    const { clientWidth: w, clientHeight: h } = this.canvas;
    const ratio = Math.min(2, devicePixelRatio || 1);
    if (this.canvas.width !== Math.round(w * ratio) || this.canvas.height !== Math.round(h * ratio)) {
      this.canvas.width = Math.round(w * ratio);
      this.canvas.height = Math.round(h * ratio);
    }
    this.w = w;
    this.h = h;
    this.ratio = ratio;
    this.k = Math.max(0.1, Math.min(w / WIDE, h / HIGH));
    this.ox = (w - WIDE * this.k) / 2;
    this.oy = (h - HIGH * this.k) / 2;
  }
  // The town nearest a point on the page, or -1.
  townAt(run, x, y) {
    const box = this.canvas.getBoundingClientRect();
    const at = { x: (x - box.left - this.ox) / this.k, y: (y - box.top - this.oy) / this.k };
    let best = -1;
    let gap = Math.max(8, 26 / this.k);
    run.towns.forEach((t, i) => {
      const d = apart(at, t);
      if (d < gap) [best, gap] = [i, d];
    });
    return best;
  }
  // `ship` is { x, y, left } on the map, and `day` may be part of the way through one.
  draw(run, { ship, day, picked, route, flying, dt, calm }) {
    this.fit();
    if (!calm) this.clock += dt;
    const { c, k } = this;
    c.setTransform(this.ratio, 0, 0, this.ratio, 0, 0);
    const late = Math.min(1, day / DAYS);
    const sky = c.createLinearGradient(0, 0, 0, this.h);
    sky.addColorStop(0, mix([104, 170, 184], [66, 84, 124], late));
    sky.addColorStop(1, mix([247, 216, 168], [196, 206, 224], late));
    c.fillStyle = sky;
    c.fillRect(0, 0, this.w, this.h);
    c.setTransform(this.ratio * k, 0, 0, this.ratio * k, this.ratio * this.ox, this.ratio * this.oy);
    this.left = -this.ox / k;
    this.wide = this.w / k;

    const wind = run.windOn(Math.min(DAYS, Math.floor(day)));
    const [wx, wy] = COMPASS[wind.dir];
    this.weather(wx, wy, wind.force, dt, calm);
    if (route) this.route(run, route);
    [...run.towns.keys()].sort((a, b) => run.towns[a].y - run.towns[b].y).forEach(i => this.town(run, i, i === picked, !flying && i === run.at));
    for (const s of run.stormsOn(Math.floor(day))) this.storm(s, 1);
    for (const s of run.storms) if (s.from > day && s.from <= day + 4) this.storm(s, 0.4, `in ${plural(s.from - Math.floor(day), 'day')}`);
    this.labels(run, picked);
    this.airship(run, ship, flying);
    if (late > 0.8) this.snow(late, dt, calm);
  }
  weather(wx, wy, force, dt, calm) {
    const { c } = this;
    c.globalAlpha = 0.34;
    const span = this.wide + 30;
    for (const cloud of this.clouds) {
      if (!calm) {
        cloud.x += wx * force * dt * 1.2;
        cloud.y += wy * force * dt * 0.5;
      }
      const x = this.left - 15 + ((((cloud.x - this.left) * (span / 100)) % span) + span) % span;
      const y = -8 + ((((cloud.y + 8) % 78) + 78) % 78);
      for (const [dx, dy, r] of [[-0.8, 0.1, 0.55], [0, -0.15, 0.8], [0.8, 0.1, 0.6]]) blob(c, '#fff', x + dx * cloud.r, y + dy * cloud.r, r * cloud.r, r * cloud.r * 0.5);
    }
    // Streaks that run with the wind.
    c.strokeStyle = '#fff';
    c.lineWidth = 0.28;
    c.lineCap = 'round';
    if (force)
      for (let i = 0; i < 20 * force; i++) {
        const life = (this.clock * (0.3 + 0.12 * force) + i * 0.618) % 1;
        const turn = Math.floor(this.clock * (0.3 + 0.12 * force) + i * 0.618);
        const x = this.left + (((i * 47.3 + turn * 31.7) % 100) / 100) * this.wide + wx * life * 12;
        const y = ((i * 29.1 + turn * 17.3) % 62) + wy * life * 12;
        c.globalAlpha = 0.75 * Math.sin(life * Math.PI);
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x - wx * (2 + 2 * force), y - wy * (2 + 2 * force));
        c.stroke();
      }
    c.globalAlpha = 1;
  }
  route(run, route) {
    const { c } = this;
    c.strokeStyle = '#22304a';
    c.lineWidth = Math.max(0.35, 1.6 / this.k);
    c.setLineDash([1.1, 1.1]);
    c.beginPath();
    c.moveTo(run.here.x, run.here.y);
    const end = route.days.at(-1);
    c.lineTo(end.x, end.y);
    c.stroke();
    c.setLineDash([]);
    for (const d of route.days) {
      blob(c, '#22304a', d.x, d.y, Math.max(0.95, 4.4 / this.k));
      blob(c, d.storm ? '#ff5a3c' : '#ffd98a', d.x, d.y, Math.max(0.65, 3 / this.k));
    }
  }
  town(run, i, picked, here) {
    const { c } = this;
    const t = run.towns[i];
    c.save();
    c.translate(t.x, t.y + (Math.sin(this.clock * 0.8 + i * 2) * 0.25));
    if (picked || here) {
      c.strokeStyle = picked ? '#fff' : '#ffd98a';
      c.lineWidth = Math.max(0.5, 2.4 / this.k);
      c.beginPath();
      c.ellipse(0, 0.4, 7, 5.2, 0, 0, 7);
      c.stroke();
    }
    shape(c, '#6d5647', [[-4.6, 0.4], [4.6, 0.4], [2.4, 3.2], [0.6, 5], [-1.6, 3.4]]);
    shape(c, '#4f3d38', [[0.4, 0.4], [4.6, 0.4], [2.4, 3.2], [0.6, 5]]);
    blob(c, run.day > 72 ? '#eef3f6' : i % 2 ? '#7f9c4c' : '#94a24a', 0, 0.3, 5, 1.5);
    const roof = ROOFS[i % ROOFS.length];
    const house = (x, w, h) => {
      shape(c, '#fbf1da', [[x, -h], [x + w, -h], [x + w, 0.5], [x, 0.5]]);
      shape(c, '#d8c6a0', [[x + w * 0.55, -h], [x + w, -h], [x + w, 0.5], [x + w * 0.55, 0.5]]);
      shape(c, roof, [[x - 0.35, -h], [x + w / 2, -h - w * 0.75], [x + w + 0.35, -h]]);
    };
    house(-3.5, 1.9, 1.5);
    house(1.6, 1.9, 1.3 + (i % 3) * 0.4);
    // Something in the middle to know a town by.
    if (i % 4 === 0) house(-1, 1.8, 3.6);
    else if (i % 4 === 1) {
      shape(c, '#fbf1da', [[-0.8, -3], [0.8, -3], [1.1, 0.6], [-1.1, 0.6]]);
      c.strokeStyle = '#5a4036';
      c.lineWidth = 0.35;
      for (let a = 0; a < 4; a++) {
        const turn = this.clock * 0.6 + (a * Math.PI) / 2;
        c.beginPath();
        c.moveTo(0, -3);
        c.lineTo(Math.cos(turn) * 2.5, -3 + Math.sin(turn) * 2.5);
        c.stroke();
      }
    } else if (i % 4 === 2) {
      shape(c, '#fbf1da', [[-0.7, -4], [0.7, -4], [0.9, 0.6], [-0.9, 0.6]]);
      shape(c, roof, [[-0.8, -2.600], [0.8, -2.600], [0.85, -1.4], [-0.85, -1.4]]);
      blob(c, '#ffd98a', 0, -4.2, 0.8);
    } else {
      blob(c, roof, 0, -1.7, 1.7, 1.8);
      shape(c, '#fbf1da', [[-1.6, -1.6], [1.6, -1.6], [1.6, 0.7], [-1.6, 0.7]]);
    }
    c.restore();
  }
  labels(run, picked) {
    const { c, k } = this;
    // Text is drawn in screen pixels, so that it stays sharp and a readable size.
    c.setTransform(this.ratio, 0, 0, this.ratio, 0, 0);
    c.textAlign = 'center';
    const size = Math.max(12, Math.min(17, k * 2));
    c.lineJoin = 'round';
    const boxes = [];
    run.towns.forEach((t, i) => {
      c.font = `700 ${size}px Rockwell, "Roboto Slab", Georgia, serif`;
      const star = run.offers.some(o => o.who && o.town === i && run.day >= o.from && run.day <= o.until && !run.taken.has(o.id));
      const wanted = run.aboard.some(p => p.to === i);
      const text = `${star ? '★ ' : ''}${t.name}${wanted ? ' ⚑' : ''}`;
      const half = c.measureText(text).width / 2;
      const x = Math.max(half + 5, Math.min(this.w - half - 5, this.ox + t.x * k));
      let y = this.oy + (t.y + 5) * k + size * 0.95;
      if (boxes.some(b => Math.abs(b.y - y) < size + 2 && Math.abs(b.x - x) < b.half + half + 6)) y = this.oy + (t.y - 5.6) * k;
      y = Math.min(this.h - 5, y);
      boxes.push({ x, y, half });
      c.strokeStyle = i === picked ? '#22304a' : 'rgba(255, 250, 238, .92)';
      c.lineWidth = i === picked ? 6 : 4;
      c.strokeText(text, x, y);
      c.fillStyle = i === picked ? '#fff' : '#22304a';
      c.fillText(text, x, y);
      if (k < 6) return;
      // What it makes and wants, where there is space for it.
      const draw = (g, at, up) => {
        c.drawImage(pictures[g], x + at, y + 6, 19, 19);
        c.lineWidth = 3;
        c.strokeStyle = '#fffaee';
        c.font = '700 13px system-ui, sans-serif';
        c.strokeText(up ? '▲' : '▼', x + at + 25, y + 21);
        c.fillStyle = up ? '#b83623' : '#1f6b4a';
        c.fillText(up ? '▲' : '▼', x + at + 25, y + 21);
      };
      t.makes.forEach((g, n) => draw(g, -70 + n * 35, false));
      t.wants.forEach((g, n) => draw(g, 3 + n * 35, true));
    });
    c.setTransform(this.ratio * k, 0, 0, this.ratio * k, this.ratio * this.ox, this.ratio * this.oy);
  }
  storm(s, strength, says) {
    const { c } = this;
    c.save();
    c.globalAlpha = strength;
    c.strokeStyle = '#22304a';
    c.lineWidth = Math.max(0.3, 1.5 / this.k);
    c.setLineDash([1.6, 1.2]);
    c.beginPath();
    c.arc(s.x, s.y, s.r, 0, 7);
    c.stroke();
    c.setLineDash([]);
    if (!says) {
      c.fillStyle = 'rgba(34, 48, 74, .26)';
      c.fill();
      for (let i = 0; i < 9; i++) {
        const a = i * 2.4 + Math.sin(this.clock * 0.3 + i) * 0.15;
        const d = s.r * 0.72 * Math.sqrt((i + 0.5) / 9);
        c.globalAlpha = 0.5;
        blob(c, i % 2 ? '#3d4a68' : '#56627f', s.x + Math.cos(a) * d, s.y + Math.sin(a) * d * 0.8, s.r * 0.3, s.r * 0.18);
      }
      const flash = (this.clock * 0.45 + s.r) % 1;
      if (flash < 0.12) {
        c.globalAlpha = 1;
        c.save();
        c.translate(s.x + ((s.r * 13) % 7) - 4, s.y);
        shape(c, '#ffe45c', [[0.6, 0], [-1, 2.6], [0, 2.6], [-0.8, 5], [1.5, 1.800], [0.4, 1.800], [1.4, 0]]);
        c.restore();
      }
      // Where it will be in four days.
      c.globalAlpha = 0.9;
      const [x, y] = [s.x + s.dx * 4, s.y + s.dy * 4];
      const long = Math.sqrt(s.dx ** 2 + s.dy ** 2);
      if (long > 0.4) {
        c.beginPath();
        c.moveTo(s.x, s.y);
        c.lineTo(x, y);
        c.stroke();
        const [ux, uy] = [s.dx / long, s.dy / long];
        shape(c, '#22304a', [[x + ux * 1.8, y + uy * 1.8], [x - uy, y + ux], [x + uy, y - ux]]);
      }
    } else {
      const size = Math.max(1.9, 12 / this.k);
      c.globalAlpha = 0.85;
      c.fillStyle = '#22304a';
      c.textAlign = 'center';
      c.font = `600 ${size}px system-ui, sans-serif`;
      c.fillText('Storm', s.x, s.y);
      c.fillText(says, s.x, s.y + size * 1.2);
    }
    c.restore();
  }
  airship(run, ship, flying) {
    const { c } = this;
    const [main, stripe] = ENVELOPES[run.setup.ship];
    c.save();
    c.translate(ship.x, ship.y - (flying ? 1 : 7.4) + Math.sin(this.clock * 1.3) * 0.35);
    const size = Math.max(1, 5.4 / this.k);
    c.scale(ship.left ? -size : size, size);
    c.strokeStyle = '#22304a';
    c.lineWidth = 0.18;
    for (const x of [-1.5, 1.5]) {
      c.beginPath();
      c.moveTo(x * 1.4, 0.5);
      c.lineTo(x, 2.6);
      c.stroke();
    }
    shape(c, '#22304a', [[-4.6, 0], [-6.2, -1.9], [-6.2, 1.9]]);
    blob(c, main, 0, 0, 5, 2.2);
    c.save();
    c.clip();
    for (const x of [-2.6, 0, 2.6]) blob(c, stripe, x, 0, 0.55, 2.2);
    c.fillStyle = 'rgba(20, 24, 50, .22)';
    c.fillRect(-5, 0.5, 10, 2);
    c.restore();
    shape(c, '#6b4327', [[-2.1, 2.4], [2.3, 2.4], [1.7, 3.6], [-1.7, 3.6]]);
    for (const x of [-1.1, 0.1, 1.2]) blob(c, '#ffd98a', x, 2.9, 0.26);
    c.restore();
  }
  snow(late, dt, calm) {
    const { c } = this;
    const count = Math.round(this.flakes.length * Math.min(1, (late - 0.8) * 5.5));
    for (const f of this.flakes.slice(0, count)) {
      if (!calm) f.y = (f.y + f.v * dt) % HIGH;
      blob(c, '#fff', this.left + (f.x / 100) * this.wide + Math.sin(this.clock + f.v) * 0.6, f.y, Math.max(0.25, 1.4 / this.k));
    }
  }
}
