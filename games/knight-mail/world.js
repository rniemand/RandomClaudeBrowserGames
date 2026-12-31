// Draws a Run on a flat canvas, like a set of old postage stamps: each road is printed in two inks,
// and only what matters to the player has colours of its own. Never changes the rules' state.
// Inside a figure one unit is a metre, and up is negative.

const INK = '#2a1f33', PAPER = '#fff6e0', STEEL = '#dfe6ee', SKIN = '#f0bf95';
// Every danger wears the colour of the move that answers it. The buttons have the same colours.
const HUE = { strike: '#e23d2e', jump: '#2b86e8', slide: '#ffc021' };
// The two inks of each road, and what stands along it.
const PRINTS = {
  row: { sky: '#f6e2b3', ink: '#5a3347', scene: 'house' },
  cloister: { sky: '#cfe9dc', ink: '#234f4c', scene: 'church' },
  market: { sky: '#fbd3b2', ink: '#73303d', scene: 'house' },
  bridge: { sky: '#cde3f3', ink: '#243f6b', scene: 'arch' },
  wall: { sky: '#e2d8f0', ink: '#3d2f66', scene: 'tower' },
  wood: { sky: '#e6eab8', ink: '#2f4a30', scene: 'tree' },
  gibbet: { sky: '#f5cbd2', ink: '#57283f', scene: 'mill' },
};
const LAYERS = [{ drift: 0.07, wide: 5.5, tone: 0.13, size: 1.5 }, { drift: 0.22, wide: 4, tone: 0.24, size: 1.1 }, { drift: 0.5, wide: 3.4, tone: 0.36, size: 0.75 }];
const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
const between = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const css = c => `rgb(${c.map(Math.round).join()})`;
const TURN = Math.PI * 2;

class World {
  constructor(canvas) {
    this.canvas = canvas;
    this.c = canvas.getContext('2d');
    this.calm = matchMedia('(prefers-reduced-motion: reduce)');
    this.resize();
  }
  resize() {
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    this.w = innerWidth;
    this.h = innerHeight;
    this.canvas.width = this.w * ratio;
    this.canvas.height = this.h * ratio;
    this.ratio = ratio;
    // At least 13 m of road must fit, or things come too suddenly.
    this.k = Math.max(Math.min(this.w / 13, this.h / 8.2), this.w / 19);
    this.left = (this.w > this.h ? 3 : 1.9) * this.k;
    this.floor = this.h * (this.h > this.w ? 0.64 : 0.73);
  }
  reset(run, best = 0) {
    this.run = run;
    this.best = best;
    this.cells = LAYERS.map(() => new Map());
    this.sky = rgb(PRINTS[run.road.id].sky);
    this.ink = rgb(PRINTS[run.road.id].ink);
    this.marks = []; this.bits = [];
    this.shake = 0; this.time = 0; this.swing = 9; this.flash = 0; this.squash = 0;
    this.render = null;
  }
  at(x, y) { return { x: this.left + (x - this.run.x) * this.k, y: this.floor - y * this.k }; }

  happen(e, run) {
    if (e.type === 'beat') {
      if (e.first) this.marks.push({ x: e.x + 0.4, y: Math.min(3, e.y + e.h * 0.6) + 0.9, age: 0, text: 'FIRST CLASS' });
      this.burst(e.x, Math.min(e.y + e.h / 2, 1.4), e.kind === 'barrels' ? 14 : THINGS[e.kind].letter ? 5 : 8, e.kind === 'barrels' ? '#b8763a' : PAPER);
      this.kick(e.first ? 0.12 : 0.06);
    } else if (e.type === 'return') { this.marks.push({ x: e.x + 0.5, y: 2.3, age: 0, text: e.first ? 'FIRST CLASS' : 'RETURNED' }); this.kick(0.08); }
    else if (e.type === 'strike') this.swing = 0;
    else if (e.type === 'clang') { this.burst(e.x - 0.5, 1.1, 6, '#ffe27a'); this.kick(0.06); }
    else if (e.type === 'land') { this.squash = 1; if (e.hard) this.burst(run.x, 0.1, 6, PAPER); }
    else if (e.type === 'thump') { this.kick(0.25); for (let i = 1; i < 5; i++) this.burst(run.x + i, 0.1, 4, PAPER); }
    else if (e.type === 'hurt' || e.type === 'blocked') { this.kick(0.35); this.flash = 1; this.burst(run.x, 1, 12, e.type === 'hurt' ? HUE.strike : STEEL); }
    else if (e.type === 'stroke') { this.kick(0.12); if (e.right) this.burst(run.x + 1.6, 1.2, 8, '#ffe27a'); this.render.hit = 1; }
    else if (e.type === 'won') { this.render.beaten = 1e-6; this.marks.push({ x: run.x + 3, y: 3.2, age: 0, text: 'CANCELLED' }); this.kick(0.3); this.burst(run.x + 3, 1.4, 20, STEEL); }
    else if (e.type === 'challenge') this.render = { x: 9, beaten: 0, hit: 0, pose: 0 };
  }
  kick(n) { if (!this.calm.matches) this.shake = Math.max(this.shake, n); }
  burst(x, y, n, colour) {
    for (let i = 0; i < n; i++) this.bits.push({ x, y, vx: this.run.speed * 0.6 + (Math.random() - 0.4) * 7, vy: 1 + Math.random() * 6, spin: Math.random() * 6, size: 0.06 + Math.random() * 0.1, age: 0, colour });
    if (this.bits.length > 90) this.bits.splice(0, this.bits.length - 90);
  }

  draw(run, dt) {
    const { c, k } = this;
    this.time += dt;
    this.swing += dt;
    this.shake = Math.max(0, this.shake - dt);
    this.flash = Math.max(0, this.flash - dt * 3);
    this.squash = Math.max(0, this.squash - dt * 6);
    const print = PRINTS[run.road.id], t = Math.min(1, dt * 1.6);
    this.sky = between(this.sky, rgb(print.sky), t);
    this.ink = between(this.ink, rgb(print.ink), t);
    c.setTransform(this.ratio, 0, 0, this.ratio, 0, 0);
    c.lineJoin = c.lineCap = 'round';
    this.background(run, print.scene);
    if (this.shake) c.translate(Math.sin(this.time * 90) * this.shake * k * 0.25, Math.cos(this.time * 77) * this.shake * k * 0.2);
    this.road(run);
    if (this.best > 5) this.place(run.start + this.best, 0, () => this.flag());
    if (run.sign) this.place(run.sign.x, 0, () => this.signpost());
    const order = t => (t.kind === 'beam' || t.kind === 'ogre' ? 1 : t.kind === 'stamp' ? 2 : 0);
    const shown = run.things.filter(t => t.kind !== 'pit' && t.gone >= 0).sort((a, b) => order(a) - order(b));
    for (const t of shown) if (order(t) === 0) this.thing(t, run);
    if (this.render) this.sirRender(run, dt);
    this.knight(run);
    // The near leg of an ogre and the ends of a beam pass in front of the knight.
    for (const t of shown) if (order(t) > 0) this.thing(t, run);
    this.pieces(dt);
    if (this.flash) {
      c.globalAlpha = this.flash * 0.35;
      c.fillStyle = HUE.strike;
      c.fillRect(-50, -50, this.w + 100, this.h + 100);
      c.globalAlpha = 1;
    }
  }

  // --- Behind and below ---
  background(run, scene) {
    const { c, w, h, k, floor } = this;
    c.fillStyle = css(this.sky);
    c.fillRect(0, 0, w, h);
    // Fine engraved lines, closer together towards the top.
    c.strokeStyle = css(between(this.sky, this.ink, 0.12));
    c.lineWidth = 1;
    c.beginPath();
    for (let y = 4, gap = 4; y < floor; y += gap, gap += 0.16) { c.moveTo(0, y); c.lineTo(w, y); }
    c.stroke();
    const tall = Math.min(2.1, Math.max(1, floor / k / 7));
    const mx = w * 0.72, my = floor * (h > w ? 0.34 : 0.3), r = Math.min(w, h) * 0.13;
    c.fillStyle = css(between(this.sky, [255, 255, 255], 0.75));
    c.beginPath(); c.arc(mx, my, r, 0, TURN); c.fill();
    c.fillStyle = css(between(this.sky, this.ink, 0.1));
    for (const [x, y, s] of [[-0.35, -0.2, 0.2], [0.3, 0.25, 0.26], [0.1, -0.5, 0.12], [-0.2, 0.5, 0.13]]) { c.beginPath(); c.arc(mx + x * r, my + y * r, s * r, 0, TURN); c.fill(); }
    LAYERS.forEach((layer, n) => {
      const wide = layer.wide * k, off = run.x * layer.drift * k;
      c.fillStyle = css(between(this.sky, this.ink, layer.tone));
      this.hole = css(between(this.sky, this.ink, Math.max(0, layer.tone - 0.12)));
      c.fillRect(0, floor - 0.7 * k * layer.size, w, 0.7 * k * layer.size + 2);
      const cells = this.cells[n], from = Math.floor(off / wide) - 1, to = Math.floor((off + w) / wide) + 1;
      for (const i of cells.keys()) if (i < from) cells.delete(i);
      for (let i = from; i <= to; i++) {
        if (!cells.has(i)) cells.set(i, scene);
        c.save();
        c.translate((i + 0.5) * wide - off, floor - 0.5 * k * layer.size);
        const s = k * layer.size * tall;
        c.scale(s, s);
        this[cells.get(i)](hash(`${n} ${i}`));
        c.restore();
      }
    });
  }
  shape(points, fill = null, line = 0) {
    const { c } = this;
    c.beginPath();
    points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.closePath();
    if (fill) c.fillStyle = fill;
    c.fill();
    if (line) { c.strokeStyle = INK; c.lineWidth = line; c.stroke(); }
  }
  windows(list) {
    const { c } = this, was = c.fillStyle;
    c.fillStyle = this.hole;
    for (const [x, y, w = 0.2, h = 0.3] of list) c.fillRect(x, y, w, h);
    c.fillStyle = was;
  }
  house(n) {
    const a = 1.3 + n % 5 * 0.22, b = 1 + (n >>> 4) % 5 * 0.2;
    this.shape([[-1.5, 0], [-1.5, -a], [-0.8, -a - 0.9], [-0.1, -a], [-0.1, 0]]);
    this.shape([[0, 0], [0, -b], [0.2, -b - 0.7], [1.3, -b - 0.7], [1.5, -b], [1.5, 0]]);
    this.c.fillRect(-0.55, -a - 0.95, 0.2, 0.6);
    this.windows([[-1.15, -a + 0.15], [-0.65, -a + 0.15], [0.3, -b + 0.2], [0.95, -b + 0.2]]);
  }
  church(n) {
    const a = 2 + n % 4 * 0.3;
    this.shape([[-1.3, 0], [-1.3, -a], [-0.95, -a - 1.1], [-0.6, -a], [-0.6, -1.3], [0.9, -1.3], [1.2, -0.8], [1.2, 0]]);
    this.windows([[-1.05, -a + 0.2, 0.2, 0.5], [-0.3, -0.95, 0.2, 0.55], [0.15, -0.95, 0.2, 0.55], [0.6, -0.95, 0.2, 0.55]]);
  }
  arch(n) {
    const { c } = this, a = 1.7 + n % 3 * 0.25;
    c.fillRect(-2.6, -1.7, 5.2, 0.35);
    c.fillRect(-0.35, -1.7, 0.7, 1.7);
    if (n % 2) this.shape([[-0.45, -a], [-0.45, -a - 0.9], [0, -a - 1.6], [0.45, -a - 0.9], [0.45, -1.6]]);
  }
  tower(n) {
    const { c } = this, a = 1.8 + n % 5 * 0.25;
    c.fillRect(-2.6, -1.1, 5.2, 1.1);
    for (let i = -5; i < 5; i++) c.fillRect(i * 0.5, -1.3, 0.28, 0.3);
    c.fillRect(-0.6, -a, 1.2, a);
    for (const x of [-0.75, -0.2, 0.35]) c.fillRect(x, -a - 0.35, 0.4, 0.4);
    this.windows([[-0.1, -a + 0.4, 0.2, 0.5]]);
  }
  tree(n) {
    const { c } = this, a = 1.6 + n % 5 * 0.3, x = (n >>> 3) % 3 * 0.3 - 0.3;
    for (const [dx, s] of [[x - 0.7, 1], [x + 0.7, 0.75]]) for (const i of [0, 1, 2]) this.shape([[dx - (0.8 - i * 0.18) * s, (-0.3 - i * 0.6) * s], [dx, (-a - 0.3 - i * 0.55) * s], [dx + (0.8 - i * 0.18) * s, (-0.3 - i * 0.6) * s]]);
    c.fillRect(x - 0.8, -0.4, 0.2, 0.4);
  }
  mill(n) {
    const { c } = this, a = 1.5 + n % 4 * 0.2;
    c.beginPath(); c.ellipse(0, 0, 2.2, 0.9, 0, Math.PI, 0); c.fill();
    if (n % 3 === 0) { this.tree(n >>> 2); return; }
    this.shape([[-0.5, -0.5], [-0.32, -a - 0.6], [0, -a - 1], [0.32, -a - 0.6], [0.5, -0.5]]);
    c.save(); c.translate(0, -a - 0.6); c.rotate(this.time * 0.4 + n % 7);
    for (let i = 0; i < 4; i++) { c.rotate(TURN / 4); c.fillRect(0, -0.03, 1.1, 0.06); c.fillRect(0.3, 0, 0.8, 0.22); }
    c.restore();
  }
  road(run) {
    const { c, w, h, k, floor } = this;
    const dark = css(between(this.sky, this.ink, 0.92));
    c.fillStyle = dark;
    c.fillRect(-40, floor, w + 80, h);
    c.fillStyle = css(between(this.sky, this.ink, 0.62));
    c.fillRect(-40, floor, w + 80, 0.16 * k);
    // Cobbles and roots, so that speed shows.
    c.fillStyle = css(between(this.sky, this.ink, 0.76));
    const first = Math.floor(run.x - 5);
    for (let i = first; i < run.x + w / k; i++) {
      const n = hash(`road ${i}`), p = this.at(i + n % 9 / 10, 0);
      c.fillRect(p.x, floor + (0.4 + (n >>> 5) % 5 * 0.28) * k, (0.3 + (n >>> 9) % 4 * 0.12) * k, 0.12 * k);
      if (this.h > this.w) c.fillRect(p.x, floor + (2.2 + (n >>> 7) % 7 * 0.6) * k, 0.4 * k, 0.12 * k);
    }
    for (const t of run.things) {
      if (t.kind !== 'pit') continue;
      const a = this.at(t.x - t.w / 2, 0).x, b = this.at(t.x + t.w / 2, 0).x;
      const g = c.createLinearGradient(0, floor, 0, floor + 3 * k);
      g.addColorStop(0, css(between(this.sky, this.ink, 0.1)));
      g.addColorStop(1, dark);
      c.fillStyle = g;
      c.fillRect(a, floor - 1, b - a, 3 * k);
      c.fillStyle = HUE.jump;
      c.fillRect(a - 0.22 * k, floor - 0.04 * k, 0.22 * k, 0.3 * k);
      c.fillRect(b, floor - 0.04 * k, 0.22 * k, 0.3 * k);
    }
  }
  place(x, y, draw) {
    const p = this.at(x, y);
    if (p.x < -4 * this.k || p.x > this.w + 4 * this.k) return;
    this.c.save();
    this.c.translate(p.x, p.y);
    this.c.scale(this.k, this.k);
    draw();
    this.c.restore();
  }

  // --- Simple parts ---
  disc(x, y, r, fill, line = 0.05) {
    const { c } = this;
    c.beginPath(); c.arc(x, y, r, 0, TURN);
    c.fillStyle = fill; c.fill();
    if (line) { c.strokeStyle = INK; c.lineWidth = line; c.stroke(); }
  }
  limb(points, wide, fill) {
    const { c } = this;
    c.beginPath();
    points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.strokeStyle = INK; c.lineWidth = wide + 0.09; c.stroke();
    c.strokeStyle = fill; c.lineWidth = wide; c.stroke();
  }
  legs(phase, hip, long, wide, fill, stride = 0.42) {
    for (const p of [phase + Math.PI, phase]) {
      const s = Math.sin(p), lift = Math.max(0, Math.cos(p)) * 0.22;
      this.limb([[0, hip], [s * stride * 0.55 + 0.08, hip + long * 0.5 - lift * 0.4], [s * stride, hip + long - 0.05 - lift]], wide, fill);
    }
  }
  letter(x, y, s = 1) {
    this.shape([[x - 0.2 * s, y - 0.13 * s], [x + 0.2 * s, y - 0.13 * s], [x + 0.2 * s, y + 0.13 * s], [x - 0.2 * s, y + 0.13 * s]], PAPER, 0.04);
    const { c } = this;
    c.beginPath(); c.moveTo(x - 0.2 * s, y - 0.13 * s); c.lineTo(x, y + 0.03 * s); c.lineTo(x + 0.2 * s, y - 0.13 * s); c.lineWidth = 0.03; c.stroke();
    this.disc(x, y + 0.03 * s, 0.05 * s, HUE.strike, 0);
  }
  flag() {
    this.limb([[0, 0], [0, -2.6]], 0.07, PAPER);
    const f = Math.sin(this.time * 5) * 0.06;
    this.shape([[0.05, -2.6], [0.9, -2.4 + f], [0.05, -2.05]], HUE.strike, 0.05);
  }
  signpost() {
    this.limb([[0, 0], [0, -3.3]], 0.14, '#a8713f');
    this.shape([[-0.5, -3.2], [0.7, -3.2], [1.05, -2.92], [0.7, -2.64], [-0.5, -2.64]], HUE.jump, 0.06);
    this.shape([[-0.5, -1.5], [0.7, -1.5], [1.05, -1.22], [0.7, -0.94], [-0.5, -0.94]], PAPER, 0.06);
    this.shape([[0.1, -3.08], [0.36, -2.86], [-0.16, -2.86]], PAPER);
    this.c.fillStyle = PAPER; this.c.fillRect(0.02, -2.88, 0.16, 0.14);
    this.shape([[0.5, -1.22], [0.2, -1.42], [0.2, -1.02]], INK);
    this.c.fillStyle = INK; this.c.fillRect(-0.2, -1.3, 0.42, 0.16);
  }

  thing(t, run) {
    const { c } = this, age = t.gone > 0 ? run.time - t.gone : 0;
    let x = t.x, y = 0;
    this.place(x, y, () => {
      if (age) {
        // Beaten things tumble away. Letterboxes only shake.
        if (THINGS[t.kind].letter) c.rotate(Math.sin(age * 30) * 0.06 * Math.max(0, 1 - age * 2));
        else if (t.kind === 'ogre') { c.translate(0.4 * age, 0); c.rotate(Math.min(1.45, age * age * 5)); }
        else if (t.kind === 'barrels') return;
        else if (t.how === 'stomp' || t.how === 'thump') c.scale(1.25, Math.max(0.12, 1 - age * 9)), c.globalAlpha = Math.max(0, 1.2 - age * 1.4);
        else { c.translate(age * (t.how === 'slide' ? 3 : 7), -(6 * age - 9 * age * age) - 0.6); c.rotate(age * 11); c.translate(0, 0.6); }
      }
      this[`draw_${t.kind}`](t, run, age);
      c.globalAlpha = 1;
    });
  }
  draw_stamp(t) {
    const { c } = this;
    c.translate(0, -t.y - 0.2 + Math.sin(this.time * 4 + t.x) * 0.04);
    c.rotate(0.12);
    this.shape([[-0.17, -0.21], [0.17, -0.21], [0.17, 0.21], [-0.17, 0.21]], PAPER, 0.05);
    c.fillStyle = '#c2348b';
    c.fillRect(-0.1, -0.14, 0.2, 0.28);
    this.disc(0, -0.02, 0.055, PAPER, 0);
  }
  draw_brazier() {
    this.limb([[-0.28, 0], [0.1, -0.35]], 0.06, STEEL);
    this.limb([[0.28, 0], [-0.1, -0.35]], 0.06, STEEL);
    const f = Math.sin(this.time * 17) * 0.05, g = Math.cos(this.time * 13) * 0.05;
    this.shape([[-0.32, -0.36], [-0.36 + f, -0.62], [-0.2, -0.54], [-0.06 + g, -0.98], [0.1, -0.6], [0.26 - f, -0.8], [0.32, -0.36]], HUE.jump, 0.05);
    this.shape([[-0.16, -0.36], [-0.02 + f, -0.7], [0.16, -0.36]], '#c9ecff');
    this.shape([[-0.4, -0.42], [0.4, -0.42], [0.26, -0.2], [-0.26, -0.2]], '#5b6474', 0.05);
  }
  draw_beam() {
    // An inn sign that hangs far too low.
    this.limb([[0, -1.7], [0, -30]], 0.05, '#8d6a47');
    this.shape([[-0.32, -1.02], [0.32, -1.02], [0.32, -2.3], [0, -2.6], [-0.32, -2.3]], HUE.slide, 0.06);
    this.shape([[-0.18, -1.95], [0.14, -1.95], [0.14, -1.45], [-0.18, -1.45]], PAPER, 0.04);
    this.limb([[0.14, -1.85], [0.24, -1.8], [0.24, -1.6], [0.14, -1.55]], 0.03, PAPER);
    this.shape([[-0.32, -1.02], [0.32, -1.02], [0.32, -1.18], [-0.32, -1.18]], INK);
  }
  draw_barrels() {
    for (const y of [0, -1, -2]) {
      this.shape([[-0.36, y], [-0.46, y - 0.5], [-0.36, y - 0.98], [0.36, y - 0.98], [0.46, y - 0.5], [0.36, y]], '#b8763a', 0.05);
      this.c.fillStyle = HUE.strike;
      this.c.fillRect(-0.41, y - 0.3, 0.82, 0.12);
      this.c.fillRect(-0.41, y - 0.8, 0.82, 0.12);
    }
  }
  draw_box(t, run, age) {
    this.limb([[0, 0], [0, -0.8]], 0.12, '#5b6474');
    this.shape([[-0.3, -0.75], [-0.3, -1.4], [-0.15, -1.6], [0.15, -1.6], [0.3, -1.4], [0.3, -0.75]], HUE.strike, 0.06);
    this.c.fillStyle = age ? PAPER : INK;
    this.c.fillRect(-0.19, -1.32, 0.38, 0.1);
    if (!age) this.letter(-0.05, -2 + Math.sin(this.time * 5) * 0.06, 0.8);
  }
  draw_high(t, run, age) {
    this.limb([[0.5, -30], [0.5, -2.9], [0.1, -2.9]], 0.08, '#8d6a47');
    this.c.translate(0, -1.8);
    this.shape([[-0.3, -0.75], [-0.3, -1.4], [-0.15, -1.6], [0.15, -1.6], [0.3, -1.4], [0.3, -0.75]], HUE.strike, 0.06);
    this.c.fillStyle = age ? PAPER : INK;
    this.c.fillRect(-0.19, -1.32, 0.38, 0.1);
    if (!age) this.letter(-0.05, -2 + Math.sin(this.time * 5) * 0.06, 0.8);
  }
  draw_footpad(t, run) {
    // A small thief with a sack, in a red hood.
    const p = this.time * 11 + t.x;
    this.disc(0.32, -0.75, 0.3, '#cfa765');
    this.legs(p, -0.42, 0.42, 0.13, '#4d6b3a', 0.24);
    this.shape([[-0.27, -0.4], [-0.2, -0.95], [0.2, -0.95], [0.27, -0.4]], '#7f2a2a', 0.05);
    this.shape([[-0.3, -0.86], [-0.24, -1.3], [0.08, -1.58], [0.3, -1.2], [0.26, -0.86]], HUE.strike, 0.05);
    this.disc(-0.08, -1.08, 0.18, '#a4c25a', 0.04);
    this.disc(-0.16, -1.11, 0.035, INK, 0); this.disc(0, -1.11, 0.035, INK, 0);
    this.limb([[-0.15, -0.75], [-0.42, -0.85 + Math.sin(p) * 0.08]], 0.1, '#a4c25a');
    this.limb([[-0.42, -0.7], [-0.52, -1.25]], 0.09, '#8d6a47');
  }
  draw_shield() {
    // Nearly all shield. The top of his head is open.
    this.legs(this.time * 6, -0.32, 0.32, 0.14, '#5b6474', 0.12);
    this.shape([[-0.1, -0.3], [-0.1, -1.1], [0.36, -1.1], [0.4, -0.3]], '#5b6474', 0.05);
    this.disc(0.14, -1.22, 0.22, SKIN);
    this.disc(0.04, -1.26, 0.035, INK, 0);
    this.shape([[-0.02, -1.42], [0.14, -1.5], [0.32, -1.4]], '#8d5a2b', 0.04);
    this.shape([[-0.46, -0.08], [-0.46, -1.2], [-0.26, -1.32], [-0.06, -1.2], [-0.06, -0.08]], HUE.jump, 0.06);
    this.shape([[-0.46, -0.55], [-0.72, -0.66], [-0.46, -0.77]], STEEL, 0.05);
    this.c.fillStyle = PAPER; this.c.fillRect(-0.3, -1.1, 0.08, 0.9); this.c.fillRect(-0.42, -0.7, 0.32, 0.08);
  }
  draw_ogre(t, run, age) {
    const s = Math.sin(this.time * 5 + t.x) * 0.05, fur = '#b9793a';
    this.limb([[0.1, -1.6], [0.5, -0.8], [0.48, -0.1]], 0.34, fur);
    this.limb([[-0.1, -1.6], [-0.5, -0.8], [-0.52, -0.1]], 0.34, fur);
    for (const x of [-0.6, 0.4]) this.shape([[x - 0.12, -0.55], [x + 0.28, -0.55], [x + 0.26, 0], [x - 0.24, 0]], '#8b95a5', 0.05);
    this.shape([[-0.62, -1.3], [-0.85, -2.3], [-0.5, -2.95 + s], [0.5, -2.95 + s], [0.85, -2.3], [0.62, -1.3]], fur, 0.06);
    this.shape([[-0.66, -1.75], [0.66, -1.75], [0.6, -1.12], [0, -1.02], [-0.6, -1.12]], HUE.slide, 0.06);
    this.limb([[-0.75, -2.4], [-1.05, -1.8 + s], [-0.85, -1.45]], 0.24, fur);
    this.limb([[0.75, -2.4], [1.05, -1.8 - s], [0.85, -1.45]], 0.24, fur);
    // He looks down when somebody goes between his legs.
    const down = t.first !== undefined || age ? 0.35 : 0;
    this.disc(-0.15, -2.95 + s + down, 0.42, fur, 0.06);
    this.disc(-0.32, -3.02 + s + down, 0.09, PAPER, 0.03); this.disc(0, -3.02 + s + down, 0.09, PAPER, 0.03);
    this.disc(-0.34, -3 + s + down * 1.12, 0.04, INK, 0); this.disc(-0.02, -3 + s + down * 1.12, 0.04, INK, 0);
    this.shape([[-0.4, -2.76 + s + down], [0.1, -2.76 + s + down], [0.02, -2.68 + s + down], [-0.32, -2.68 + s + down]], INK);
    this.shape([[-0.32, -2.76 + s + down], [-0.26, -2.9 + s + down], [-0.2, -2.76 + s + down]], PAPER);
  }
  draw_archer(t, run) {
    const drawn = t.shot ? 0 : Math.min(1, (t.draw ?? 0) / ARROW.draw);
    this.legs(0.9, -0.5, 0.5, 0.14, '#4a5a86', 0.2);
    this.shape([[-0.24, -0.45], [-0.18, -1.02], [0.2, -1.02], [0.26, -0.45]], '#8a3a6a', 0.05);
    this.disc(0, -1.2, 0.2, SKIN);
    this.disc(-0.1, -1.22, 0.035, INK, 0);
    this.shape([[-0.4, -1.3], [0.24, -1.3], [0.3, -1.52], [0, -1.62]], HUE.strike, 0.05);
    const { c } = this;
    c.beginPath(); c.arc(-0.2, -1, 0.5, Math.PI * 0.62, Math.PI * 1.38);
    c.strokeStyle = INK; c.lineWidth = 0.13; c.stroke(); c.strokeStyle = '#b8763a'; c.lineWidth = 0.06; c.stroke();
    const pull = -0.35 + drawn * 0.4;
    c.beginPath(); c.moveTo(-0.38, -1.46); c.lineTo(pull, -1); c.lineTo(-0.38, -0.54);
    c.strokeStyle = PAPER; c.lineWidth = 0.035; c.stroke();
    this.limb([[0.1, -0.95], [pull + 0.02, -1]], 0.09, SKIN);
    if (drawn > 0) { c.translate(pull - 0.35, -1); this.arrow(); this.disc(-0.45, 0, 0.1 + 0.08 * drawn, '#ffffffb0', 0); }
  }
  arrow() {
    this.limb([[-0.35, 0], [0.4, 0]], 0.05, PAPER);
    this.shape([[-0.6, 0], [-0.3, -0.13], [-0.3, 0.13]], HUE.strike, 0.04);
    this.shape([[0.28, 0], [0.42, -0.14], [0.55, -0.14], [0.45, 0], [0.55, 0.14], [0.42, 0.14]], HUE.strike, 0.04);
  }
  draw_arrow(t) {
    const { c } = this;
    c.translate(0, -1.05);
    if (t.back) c.scale(-1, 1);
    c.fillStyle = '#ffffff80';
    c.fillRect(0.5, -0.04, 1.1, 0.08);
    this.arrow();
  }

  // --- The knight ---
  knight(run) {
    const { c } = this;
    if (run.safe > 0 && !run.over && Math.floor(this.time * 14) % 2) c.globalAlpha = 0.45;
    const air = run.y > 0.02 || run.y < 0, slide = run.sliding > 0 && !air;
    this.place(run.x, run.y, () => {
      if (run.over) { c.translate(0, -0.25); c.rotate(-1.5); c.translate(0, 0.5); }
      else if (slide) { c.translate(0.1, -0.3); c.rotate(-1.18); c.translate(0, 0.52); }
      else if (run.plunging) c.rotate(0.12);
      else if (air) c.rotate(-run.vy * 0.012);
      else { c.rotate(0.07); c.scale(1 + this.squash * 0.12, 1 - this.squash * 0.14); }
      const phase = run.x * 2.5, bob = air || slide ? 0 : Math.abs(Math.sin(phase)) * 0.05;
      const cloth = '#c2348b';
      if (slide || run.over) { this.limb([[0, -0.5], [0.12, -0.25], [0.02, 0]], 0.17, STEEL); this.limb([[0, -0.5], [-0.12, -0.22], [-0.05, 0.05]], 0.17, STEEL); }
      else if (run.plunging) { this.limb([[0, -0.5], [0.22, -0.4], [0.06, -0.2]], 0.17, STEEL); this.limb([[0, -0.5], [-0.05, -0.3], [-0.18, -0.14]], 0.17, STEEL); }
      else if (air) { this.limb([[0, -0.5], [-0.16, -0.3], [-0.42, -0.24]], 0.17, STEEL); this.limb([[0, -0.5], [0.3, -0.45], [0.26, -0.14]], 0.17, STEEL); }
      else this.legs(phase, -0.52, 0.52, 0.17, STEEL);
      c.translate(0, -bob);
      // The postbag, with letters looking out.
      const flap = Math.sin(phase * 2) * 0.05;
      c.save(); c.translate(-0.34, -0.68 + flap); c.rotate(0.15);
      this.letter(-0.05, -0.24, 0.9); this.letter(0.1, -0.2, 0.8);
      this.shape([[-0.26, -0.2], [0.24, -0.2], [0.2, 0.2], [-0.2, 0.2]], '#a8713f', 0.05);
      this.shape([[-0.26, -0.2], [0.24, -0.2], [0, 0.04]], '#c98d55', 0.04);
      c.restore();
      this.shape([[-0.24, -0.4], [-0.22, -1.06], [0.2, -1.06], [0.26, -0.4], [0.02, -0.46]], cloth, 0.05);
      c.fillStyle = PAPER; c.fillRect(-0.02, -1, 0.09, 0.5); c.fillRect(-0.16, -0.84, 0.36, 0.09);
      if (run.guard) { this.disc(-0.02, -0.72, 0.27, STEEL); this.disc(-0.02, -0.72, 0.1, HUE.slide, 0.04); }
      // Plume, helmet and visor.
      const wave = Math.sin(this.time * 9) * 0.07;
      c.beginPath(); c.moveTo(0, -1.58); c.quadraticCurveTo(-0.25, -1.98, -0.55, -1.72 + wave); c.quadraticCurveTo(-0.75, -1.5 + wave, -0.86, -1.62 - wave); c.quadraticCurveTo(-0.6, -1.3, -0.1, -1.5);
      c.closePath(); c.fillStyle = cloth; c.fill(); c.strokeStyle = INK; c.lineWidth = 0.05; c.stroke();
      this.disc(0.02, -1.31, 0.29, STEEL, 0.06);
      this.shape([[0.04, -1.46], [0.36, -1.4], [0.42, -1.26], [0.26, -1.06], [0.04, -1.08]], '#b7c2cf', 0.05);
      c.fillStyle = INK; c.fillRect(0.1, -1.36, 0.27, 0.06);
      this.blade(run, air);
    });
    c.globalAlpha = 1;
  }
  // A letter opener, taller than it should be.
  blade(run, air) {
    const { c } = this, s = this.swing / 0.2;
    let angle = -0.9 + (air ? -0.3 : Math.sin(run.x * 2.5) * 0.12);
    if (run.plunging) angle = 2.75;
    else if (s < 1) angle = -1.5 + 3.1 * Math.min(1, s * 1.7);
    c.save();
    c.translate(0.14, -0.9);
    if (s < 1 && !run.plunging) {
      c.beginPath(); c.moveTo(0.3, 0); c.arc(0, 0, 1.75, -1.5, angle); c.arc(0.1, 0, 0.9, angle, -1.4, true); c.closePath();
      c.fillStyle = '#ffffffd0'; c.globalAlpha = 1 - s; c.fill(); c.globalAlpha = 1;
    }
    c.rotate(angle);
    this.limb([[0, 0], [0.26, 0]], 0.13, STEEL);
    this.shape([[0.38, -0.09], [1.25, -0.06], [1.5, 0.02], [1.25, 0.08], [0.38, 0.09]], '#f4f8ff', 0.05);
    this.shape([[0.3, -0.18], [0.4, -0.18], [0.4, 0.18], [0.3, 0.18]], HUE.slide, 0.04);
    c.restore();
  }

  sirRender(run, dt) {
    const { c } = this, me = this.render, d = run.duel;
    me.hit = Math.max(0, me.hit - dt * 4);
    if (me.beaten) {
      me.beaten += dt;
      if (me.beaten > 1.6) { this.render = null; return; }
      me.x -= dt * 2.2;
    } else if (d) me.x += (3.3 - me.hit * 1.1 - me.x) * Math.min(1, dt * 5);
    else me.x += dt * 10;
    const threat = run.threat, hue = threat ? HUE[STROKES[threat]] : STEEL;
    // Angles of the sword: over his head, along the ground, or straight ahead.
    const want = threat === 'high' ? 4.4 : threat === 'low' ? 2.35 : threat === 'thrust' ? 3.14 : d?.state === 'open' ? 1.3 : 3.8;
    me.pose = (me.pose || 3.8) + (want - (me.pose || 3.8)) * Math.min(1, dt * 14);
    this.place(run.x + me.x, 0, () => {
      if (me.beaten) { c.rotate(Math.min(1.5, me.beaten * me.beaten * 6)); }
      c.scale(1.35, 1.35);
      if (d?.state === 'open') c.rotate(Math.sin(this.time * 14) * 0.08);
      this.legs(-run.x * 2, -0.55, 0.55, 0.22, '#5b6474');
      this.shape([[-0.34, -0.42], [-0.36, -1.15], [0.34, -1.15], [0.36, -0.42], [0, -0.32]], '#46405c', 0.05);
      this.shape([[-0.2, -0.6], [-0.2, -1.02], [0.2, -1.02], [0.2, -0.6], [0, -0.48]], PAPER, 0.04);
      this.disc(0, -0.8, 0.09, HUE.strike, 0);
      this.disc(0.02, -1.4, 0.3, '#7b8596', 0.06);
      this.shape([[-0.02, -1.56], [-0.36, -1.5], [-0.42, -1.34], [-0.26, -1.14], [-0.02, -1.16]], '#949fb0', 0.05);
      c.fillStyle = d?.state === 'open' ? INK : '#ff6a4a'; c.fillRect(-0.36, -1.45, 0.27, 0.07);
      for (const x of [-0.16, 0.06, 0.28]) this.shape([[x - 0.08, -1.62], [x, -1.88], [x + 0.08, -1.62]], '#46405c', 0.04);
      c.save();
      c.translate(-0.22, -0.95);
      c.rotate(me.pose);
      if (threat) { c.fillStyle = `${hue}70`; c.beginPath(); c.ellipse(0.95, 0, 0.85, 0.26 + Math.sin(this.time * 25) * 0.04, 0, 0, TURN); c.fill(); }
      this.limb([[0, 0], [0.24, 0]], 0.16, '#7b8596');
      this.shape([[0.34, -0.13], [1.45, -0.09], [1.7, 0], [1.45, 0.09], [0.34, 0.13]], hue, 0.05);
      this.shape([[0.26, -0.26], [0.38, -0.26], [0.38, 0.26], [0.26, 0.26]], '#46405c', 0.04);
      c.restore();
    });
  }

  // Splinters, and the postmarks for blows struck at the last moment.
  pieces(dt) {
    const { c, k } = this;
    for (const b of this.bits) {
      b.age += dt; b.vy -= 20 * dt; b.x += b.vx * dt; b.y = Math.max(0.03, b.y + b.vy * dt);
      const p = this.at(b.x, b.y);
      c.save(); c.translate(p.x, p.y); c.rotate(b.spin + b.age * 9);
      c.fillStyle = b.colour; c.fillRect(-b.size * k, -b.size * k * 0.6, b.size * k * 2, b.size * k * 1.2);
      c.restore();
    }
    this.bits = this.bits.filter(b => b.age < 0.7);
    for (const m of this.marks) {
      m.age += dt;
      m.x += this.run.speed * 0.8 * dt; // stays in sight
      const p = this.at(m.x, m.y), size = Math.max(k, 34) * (m.age < 0.1 ? 1.7 - m.age * 7 : 1);
      c.save();
      c.translate(Math.min(p.x, this.w - size * 1.2), Math.max(p.y, size));
      c.rotate(-0.2);
      c.scale(size, size);
      c.globalAlpha = Math.max(0, Math.min(1, (0.95 - m.age) * 4));
      this.disc(0, 0, 0.82, '#fff6e0e8', 0);
      c.strokeStyle = c.fillStyle = '#b3203a';
      c.lineWidth = 0.06; c.beginPath(); c.arc(0, 0, 0.8, 0, TURN); c.stroke();
      c.lineWidth = 0.03; c.beginPath(); c.arc(0, 0, 0.7, 0, TURN); c.stroke();
      c.font = '800 0.36px "Arial Narrow", "Roboto Condensed", sans-serif';
      c.textAlign = 'center'; c.textBaseline = 'middle';
      const words = m.text.split(' ');
      words.forEach((word, i) => c.fillText(word, 0, (i - (words.length - 1) / 2) * 0.36, 1.3));
      c.restore();
    }
    this.marks = this.marks.filter(m => m.age < 0.95);
  }
}
