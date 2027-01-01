// Draws tops, bowls and fights on a canvas. Reads the state and never changes it.
// Everything is seen from above at a slant: distances up and down the page shrink by TILT.

const TILT = 0.62;
const DEPTH = 0.2; // how far the middle of a bowl lies below its rim

// What each top looks like. style: wedges, swirl, petals, rings, star or dots. teeth: points around the edge.
const LOOKS = {
  penny: { base: '#e2483d', mark: '#ffe08a', trim: '#2b2f77', style: 'wedges', n: 4, teeth: 0 },
  earl: { base: '#e9ecff', mark: '#4a67c8', trim: '#c79a2e', style: 'petals', n: 8, teeth: 0 },
  minestrone: { base: '#e8612c', mark: '#ffe9b8', trim: '#3f8f4f', style: 'dots', n: 7, teeth: 0 },
  flash: { base: '#2b2b33', mark: '#ff8a1f', trim: '#ffd23f', style: 'swirl', n: 5, teeth: 5 },
  magpie: { base: '#1d2440', mark: '#f7f7ff', trim: '#36b5c9', style: 'wedges', n: 3, teeth: 6 },
  cannonball: { base: '#4b5563', mark: '#8d99ab', trim: '#1f2430', style: 'rings', n: 2, teeth: 0 },
  static: { base: '#5b2fc4', mark: '#f8f06a', trim: '#f8f06a', style: 'star', n: 7, teeth: 14 },
  caldera: { base: '#3a1a1e', mark: '#ff5a1f', trim: '#ffb347', style: 'swirl', n: 7, teeth: 9 },
  tranquil: { base: '#cfd6e6', mark: '#8390b4', trim: '#f4d06f', style: 'dots', n: 5, teeth: 0 },
};
const TYPE_LOOKS = {
  biter: { colours: ['#d9372b', '#e0572a', '#b8264f'], styles: ['star', 'swirl'], teeth: [7, 9] },
  sitter: { colours: ['#2d62c9', '#24508f', '#4a55c7'], styles: ['rings', 'dots'], teeth: [0, 0] },
  stayer: { colours: ['#22956a', '#3f9b3a', '#138a8a'], styles: ['petals', 'swirl'], teeth: [0, 0] },
  tiddler: { colours: ['#f0b429', '#e88fc0', '#8fcf4f'], styles: ['wedges', 'rings'], teeth: [0, 0] },
};
const MARKS = ['#fff3cf', '#ffd84d', '#ffffff', '#ffc9d9', '#bfeaf5'];
const MARBLES = ['#e2483d', '#2d7dd2', '#3aa655', '#f0b429', '#9b51c9'];
const foeLook = (type, seed) => {
  const t = TYPE_LOOKS[type];
  return { base: t.colours[seed % 3], mark: MARKS[seed % 5], trim: '#20243a', style: t.styles[seed % 2], n: 3 + (seed % 5), teeth: t.teeth[seed % 2] };
};

const tinted = (hex, to, share) => {
  const a = parseInt(hex.slice(1), 16);
  const b = parseInt(to.slice(1), 16);
  const part = s => Math.round(((a >> s) & 255) * (1 - share) + ((b >> s) & 255) * share);
  return `rgb(${part(16)},${part(8)},${part(0)})`;
};
const darker = (hex, by = 0.35) => tinted(hex, '#10122a', by);
const TAU = Math.PI * 2;

function outline(g, r, teeth) {
  g.beginPath();
  if (!teeth) g.arc(0, 0, r, 0, TAU);
  else for (let i = 0; i < teeth; i++) {
    // Curved blades, all leaning the same way.
    const a = (i / teeth) * TAU;
    const b = ((i + 1) / teeth) * TAU;
    if (!i) g.moveTo(r * 1.12, 0);
    g.quadraticCurveTo(Math.cos(a + (b - a) * 0.25) * r * 0.8, Math.sin(a + (b - a) * 0.25) * r * 0.8, Math.cos(b) * r * 1.12, Math.sin(b) * r * 1.12);
  }
  g.closePath();
}
function pattern(g, { mark, style, n }, r) {
  g.fillStyle = mark;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    const w = TAU / n;
    g.beginPath();
    if (style === 'wedges') {
      g.moveTo(0, 0);
      g.arc(0, 0, r * 0.84, a, a + w / 2);
    } else if (style === 'swirl') {
      g.moveTo(0, 0);
      g.quadraticCurveTo(Math.cos(a) * r * 0.6, Math.sin(a) * r * 0.6, Math.cos(a + w * 0.7) * r * 0.86, Math.sin(a + w * 0.7) * r * 0.86);
      g.arc(0, 0, r * 0.86, a + w * 0.7, a + w * 1.15);
      g.quadraticCurveTo(Math.cos(a + w * 0.4) * r * 0.5, Math.sin(a + w * 0.4) * r * 0.5, 0, 0);
    } else if (style === 'petals') g.ellipse(Math.cos(a) * r * 0.56, Math.sin(a) * r * 0.56, r * 0.28, r * 0.13, a, 0, TAU);
    else if (style === 'dots') g.arc(Math.cos(a) * r * 0.58, Math.sin(a) * r * 0.58, r * 0.17, 0, TAU);
    else if (style === 'star') {
      g.moveTo(Math.cos(a) * r * 0.86, Math.sin(a) * r * 0.86);
      g.lineTo(Math.cos(a + w * 0.32) * r * 0.36, Math.sin(a + w * 0.32) * r * 0.36);
      g.lineTo(Math.cos(a - w * 0.32) * r * 0.36, Math.sin(a - w * 0.32) * r * 0.36);
    } else {
      const from = r * (0.84 - i * (0.6 / n));
      g.arc(0, 0, from, 0, TAU);
      g.arc(0, 0, from - r * 0.13, 0, TAU, true);
      g.rect(-r * 0.07, -r * 0.86, r * 0.14, r * 1.72); // so that its turning shows
    }
    g.fill();
  }
}
// A top standing with its tip on x, y. `lean` from 0 to 1 is how far it wobbles, `phase` which way.
function drawTop(g, look, x, y, r, { angle = 0, lean = 0, phase = 0, fast = 0, flash = 0 } = {}) {
  g.save();
  g.translate(x, y);
  g.rotate(Math.cos(phase) * lean * 0.42);
  const squash = TILT * (1 + Math.sin(phase) * lean * 0.3);
  const high = r * 0.42;
  const thick = r * 0.24;
  // The point it stands on.
  g.fillStyle = darker(look.trim, 0.2);
  g.beginPath();
  g.moveTo(0, 0);
  g.lineTo(-r * 0.5, -high);
  g.lineTo(r * 0.5, -high);
  g.fill();
  g.fillStyle = darker(look.trim, 0.55);
  g.beginPath();
  g.moveTo(0, 0);
  g.lineTo(r * 0.1, -high);
  g.lineTo(r * 0.5, -high);
  g.fill();
  // The disc, as a stack from its underside up.
  for (let i = 0; i <= 5; i++) {
    g.save();
    g.translate(0, -high - (thick * i) / 5);
    g.scale(1, squash);
    g.rotate(angle);
    outline(g, r, look.teeth);
    g.fillStyle = i === 5 ? look.trim : darker(i > 1 && i < 4 ? look.trim : look.base, 0.45);
    g.fill();
    if (i === 5) {
      g.fillStyle = look.base;
      g.beginPath();
      g.arc(0, 0, r * 0.9, 0, TAU);
      g.fill();
      pattern(g, look, r);
      // At speed the pattern runs together into rings.
      if (fast > 0.05) {
        g.globalAlpha = fast * 0.45;
        g.fillStyle = tinted(look.base, look.mark.length === 7 ? look.mark : '#ffffff', 0.4);
        g.beginPath();
        g.arc(0, 0, r * 0.86, 0, TAU);
        g.fill();
        g.globalAlpha = 1;
      }
    }
    g.restore();
  }
  // Light on tin.
  g.save();
  g.translate(0, -high - thick);
  g.scale(1, squash);
  g.fillStyle = 'rgba(255,255,255,.3)';
  g.beginPath();
  g.arc(0, 0, r * 0.88, Math.PI * 1.08, Math.PI * 1.42);
  g.arc(0, 0, r * 0.62, Math.PI * 1.42, Math.PI * 1.08, true);
  g.fill();
  if (flash > 0) {
    g.globalAlpha = Math.min(1, flash);
    g.fillStyle = '#fff';
    outline(g, r, 0);
    g.fill();
    g.globalAlpha = 1;
  }
  g.restore();
  // The handle.
  const up = -high - thick;
  g.fillStyle = darker(look.trim, 0.3);
  g.beginPath();
  g.ellipse(0, up, r * 0.24, r * 0.24 * squash, 0, 0, TAU);
  g.fill();
  g.fillStyle = look.trim;
  g.fillRect(-r * 0.1, up - r * 0.42, r * 0.2, r * 0.42);
  g.fillStyle = darker(look.trim, 0.35);
  g.fillRect(r * 0.02, up - r * 0.42, r * 0.08, r * 0.42);
  g.fillStyle = tinted(look.trim, '#ffffff', 0.35);
  g.beginPath();
  g.ellipse(0, up - r * 0.44, r * 0.17, r * 0.13, 0, 0, TAU);
  g.fill();
  g.restore();
}

const pictures = {};
function picture(id) {
  if (pictures[id]) return pictures[id];
  const c = element('canvas', { width: 104, height: 104 });
  drawTop(c.getContext('2d'), LOOKS[id], 52, 98, 42, { angle: 0.4 });
  return (pictures[id] = c.toDataURL());
}

// ---------------------------------------------------------------- the bowls

// inside: rim to middle. band: around the rim. body: the outside.
const DISHES = {
  saucer: { inside: ['#ffffff', '#cfd9ee'], band: '#3f63c4', body: '#e4eaf7', low: 0.16 },
  soup: { inside: ['#fff6e2', '#f0cf9b'], band: '#d9482f', body: '#c43c28', low: 0.42 },
  wok: { inside: ['#6f7885', '#2c313b'], band: '#99a3b1', body: '#23272f', low: 0.4 },
  birdbath: { inside: ['#d3cfc2', '#a29d8e'], band: '#e8e4d6', body: '#97917f', low: 0.3 },
  pool: { inside: ['#8fe0f2', '#2fa6d3'], band: '#ff6f91', body: '#f24d78', low: 0.26 },
  dish: { inside: ['#f3f5fa', '#a9b4cb'], band: '#d5dcea', body: '#7e8aa5', low: 0.24 },
  volcano: { inside: ['#8a4a38', '#3b1618'], band: '#6b352b', body: '#54271f', low: 0.5 },
  moon: { inside: ['#c9cbd6', '#7b7e92'], band: '#e2e3ea', body: '#8f92a5', low: 0.1 },
};
// Always the same scatter, so the scenery does not jump when the page changes size.
const scatter = (seed, n, put) => {
  const chance = dice(seed);
  for (let i = 0; i < n; i++) put(chance.fraction(), chance.fraction(), chance.fraction(), i);
};
const blob = (g, x, y, rx, ry, colour) => {
  g.fillStyle = colour;
  g.beginPath();
  g.ellipse(x, y, rx, ry, 0, 0, TAU);
  g.fill();
};
const SCENES = {
  saucer(g, w, h, u) {
    g.fillStyle = '#ffe3e6';
    g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(226,72,93,.42)';
    const s = u * 0.17;
    for (let x = 0; x < w; x += s * 2) g.fillRect(x, 0, s, h);
    for (let y = 0; y < h; y += s * 2 * TILT) g.fillRect(0, y, w, s * TILT);
  },
  soup(g, w, h, u) {
    g.fillStyle = '#2f9c95';
    g.fillRect(0, 0, w, h);
    const s = u * 0.2;
    for (let j = 0; j * s * TILT < h + s; j++) for (let i = 0; i * s < w + s; i++) blob(g, (i + (j % 2) / 2) * s, j * s * TILT, s * 0.15, s * 0.15 * TILT, '#d9f2e6');
  },
  wok(g, w, h, u, cx, cy) {
    g.fillStyle = '#372a3c';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#44334a';
    const s = u * 0.42;
    for (let j = 0; j * s * TILT < h; j++) for (let i = -1; i * s < w; i++) g.fillRect((i + (j % 2) / 2) * s + 2, j * s * TILT + 2, s - 4, s * TILT - 4);
    // Gas flames around the foot.
    for (let i = 0; i < 64; i++) {
      const a = (i / 64) * TAU;
      const x = cx + Math.cos(a) * u * 0.84;
      const y = cy + u * 0.42 + Math.sin(a) * u * 0.84 * TILT;
      for (const [size, colour] of [[1, '#2b6fe0'], [0.55, '#9fe0ff']]) {
        const high = u * (i % 2 ? 0.12 : 0.09) * size;
        g.fillStyle = colour;
        g.beginPath();
        g.moveTo(x + Math.cos(a) * high * 0.6, y - high * 0.6);
        g.quadraticCurveTo(x + u * 0.05 * size, y + high * 0.3, x, y + high * 0.5);
        g.quadraticCurveTo(x - u * 0.05 * size, y + high * 0.3, x + Math.cos(a) * high * 0.6, y - high * 0.6);
        g.fill();
      }
    }
  },
  birdbath(g, w, h, u) {
    g.fillStyle = '#5fa64a';
    g.fillRect(0, 0, w, h);
    scatter(4, 90, (a, b, c) => {
      g.fillStyle = c > 0.5 ? '#4f9340' : '#74b85b';
      g.fillRect(a * w, b * h, u * 0.012, u * 0.07);
    });
    scatter(9, 46, (a, b, c) => {
      for (let i = 0; i < 6; i++) blob(g, a * w + Math.cos(i) * u * 0.022, b * h + Math.sin(i) * u * 0.016, u * 0.014, u * 0.01, '#fff');
      blob(g, a * w, b * h, u * 0.013, u * 0.009, c > 0.3 ? '#ffd23f' : '#ff9fc0');
    });
  },
  pool(g, w, h, u) {
    g.fillStyle = '#e8b27c';
    g.fillRect(0, 0, w, h);
    const s = u * 0.5;
    for (let j = 0; j * s * TILT < h; j++) for (let i = -1; i * s < w; i++) {
      g.fillStyle = ['#f0c291', '#e3a86e', '#eab985'][(i + j * 2 + 3) % 3];
      g.fillRect((i + (j % 2) / 2) * s + 2, j * s * TILT + 2, s - 4, s * TILT - 4);
    }
    scatter(12, 14, (a, b, c) => blob(g, a * w, b * h, u * (0.03 + c * 0.06), u * (0.02 + c * 0.04), 'rgba(120,80,50,.3)'));
  },
  dish(g, w, h, u) {
    const sky = g.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#1c1f52');
    sky.addColorStop(1, '#6b3f86');
    g.fillStyle = sky;
    g.fillRect(0, 0, w, h);
    scatter(21, 90, (a, b, c) => blob(g, a * w, b * h * 0.7, c * 1.8, c * 1.8, '#fff6d6'));
    scatter(5, 16, (a, b, c, i) => {
      const x = (i / 15) * w;
      const top = h * (0.62 + b * 0.22);
      const wide = w / 11;
      g.fillStyle = '#15163a';
      g.fillRect(x - wide / 2, top, wide, h);
      g.fillStyle = '#ffd76a';
      for (let y = top + 12; y < h; y += 22) for (let k = 0; k < 3; k++) if ((i * 7 + k * 3 + Math.round(y)) % 4 === 0) g.fillRect(x - wide / 3 + k * wide * 0.25, y, wide * 0.12, 8);
    });
  },
  volcano(g, w, h, u) {
    g.fillStyle = '#2a1218';
    g.fillRect(0, 0, w, h);
    scatter(31, 60, (a, b, c) => blob(g, a * w, b * h, u * (0.06 + c * 0.13), u * (0.03 + c * 0.07), c > 0.5 ? '#371a1f' : '#200d12'));
    g.lineCap = 'round';
    scatter(8, 13, (a, b, c) => {
      g.strokeStyle = c > 0.4 ? '#ff6a1f' : '#ffb02e';
      g.lineWidth = u * 0.012 + c * u * 0.014;
      g.beginPath();
      let x = a * w;
      let y = b * h;
      g.moveTo(x, y);
      for (let i = 0; i < 5; i++) g.lineTo((x += Math.sin(i * 9 + a * 40) * u * 0.12), (y += u * 0.07));
      g.stroke();
    });
  },
  moon(g, w, h, u) {
    g.fillStyle = '#0d1024';
    g.fillRect(0, 0, w, h);
    scatter(77, 150, (a, b, c) => blob(g, a * w, b * h * 0.4, c * 1.7, c * 1.7, '#fff'));
    const x = w * 0.84;
    const y = h * 0.13;
    const r = u * 0.15;
    blob(g, x, y, r, r, '#2f7fd6');
    g.save();
    g.clip();
    blob(g, x - r * 0.4, y - r * 0.3, r * 0.55, r * 0.4, '#49a65a');
    blob(g, x + r * 0.5, y + r * 0.4, r * 0.4, r * 0.5, '#49a65a');
    blob(g, x + r * 0.1, y - r * 0.8, r * 0.7, r * 0.2, '#fff');
    blob(g, x + r * 0.9, y + r * 0.2, r * 0.8, r * 1.3, 'rgba(8,10,30,.5)');
    g.restore();
    g.fillStyle = '#8b8ea0';
    g.beginPath();
    g.ellipse(w / 2, h * 1.05, w * 1.1, h * 0.8, 0, 0, TAU);
    g.fill();
    scatter(41, 34, (a, b, c) => {
      const s = u * (0.03 + c * 0.09);
      blob(g, a * w, h * (0.42 + b * 0.6), s, s * TILT, '#777a8d');
      blob(g, a * w, h * (0.42 + b * 0.6) + s * 0.12, s * 0.86, s * TILT * 0.8, '#6a6d80');
    });
  },
};

class Arena {
  constructor(canvas) {
    this.canvas = canvas;
    this.g = canvas.getContext('2d');
    this.back = document.createElement('canvas');
    this.sparks = [];
    this.words = [];
    this.rings = [];
    this.shake = 0;
    this.calm = false;
    this.painted = '';
  }
  // Where a place in the bowl is on the page.
  at(x, y) {
    const r2 = Math.min(1, x * x + y * y);
    return { x: this.cx + x * this.r, y: this.cy + y * this.r * TILT + (1 - r2) * this.r * DEPTH };
  }
  toBowl(px, py) {
    const box = this.canvas.getBoundingClientRect();
    const x = (px - box.left - this.cx) / this.r;
    // The floor sinks towards the middle, so come closer in a few steps.
    let y = (py - box.top - this.cy) / this.r / TILT;
    const flat = y;
    for (let i = 0; i < 4; i++) y = flat - ((1 - Math.min(1, x * x + y * y)) * DEPTH) / TILT;
    return { x, y };
  }
  fit(bowl) {
    const w = this.canvas.clientWidth;
    const h = this.canvas.clientHeight;
    const scale = Math.min(2, devicePixelRatio || 1);
    const key = `${w} ${h} ${scale} ${bowl.id}`;
    if (key === this.painted || !w || !h) return;
    this.painted = key;
    this.w = w;
    this.h = h;
    this.scale = scale;
    // Room above for the names and below for the launch.
    const head = h < 330 ? 46 : 74;
    const foot = h < 330 ? 26 : 66;
    this.r = Math.max(40, Math.min(w * 0.46, (h - head - foot) / (TILT * 2 + 0.1)));
    this.cx = w / 2;
    this.cy = head + (h - head - foot - this.r * 0.1) / 2;
    for (const c of [this.canvas, this.back]) {
      c.width = Math.round(w * scale);
      c.height = Math.round(h * scale);
    }
    const g = this.back.getContext('2d');
    g.setTransform(scale, 0, 0, scale, 0, 0);
    this.paint(g, bowl);
  }
  paint(g, bowl) {
    const { cx, cy, r, w, h } = this;
    const d = DISHES[bowl.id];
    SCENES[bowl.id](g, w, h, r, cx, cy);
    const low = d.low * r;
    blob(g, cx, cy + low * 1.15, r * 1.02, r * TILT * 0.98, 'rgba(15,10,35,.3)');
    // Outside, narrowing towards the foot.
    for (let i = 12; i >= 0; i--) {
      const s = 1.05 - 0.4 * (i / 12) ** 2;
      blob(g, cx, cy + (low * i) / 12, r * s, r * s * TILT, darker(d.body, 0.1 + (0.35 * i) / 12));
    }
    blob(g, cx, cy, r * 1.06, r * 1.06 * TILT, darker(d.band, 0.25));
    blob(g, cx, cy - r * 0.012, r * 1.055, r * 1.055 * TILT, d.band);
    if (bowl.id === 'pool' || bowl.id === 'saucer' || bowl.id === 'soup') {
      // Stripes, or a painted edge.
      const n = bowl.id === 'pool' ? 20 : 48;
      for (let i = 0; i < n; i += 2) {
        g.fillStyle = bowl.id === 'saucer' ? '#f2d06b' : '#fff6e8';
        g.beginPath();
        g.ellipse(cx, cy - r * 0.012, r * 1.05, r * 1.05 * TILT, 0, (i / n) * TAU, ((i + 1) / n) * TAU);
        g.ellipse(cx, cy - r * 0.012, r * 1.01, r * 1.01 * TILT, 0, ((i + 1) / n) * TAU, (i / n) * TAU, true);
        g.fill();
      }
    }
    // Inside, from the rim down.
    const steps = 44;
    for (let i = 0; i <= steps; i++) {
      const s = 1 - i / steps;
      const y = cy + (1 - s * s) * r * DEPTH;
      const light = g.createLinearGradient(0, y - r * s * TILT, 0, y + r * s * TILT + 0.1);
      const at = (i / steps) ** 0.8;
      const tone = tinted(d.inside[0], d.inside[1], at);
      light.addColorStop(0, tinted(d.inside[0], '#1d2350', 0.2 * (1 - at * 0.4) + at * 0.1));
      light.addColorStop(0.5, tone);
      light.addColorStop(1, tinted(d.inside[0], d.inside[1], at * 0.6));
      blob(g, cx, y, r * s, r * s * TILT, light);
    }
    const ring = (s, colour, wide) => {
      g.strokeStyle = colour;
      g.lineWidth = wide * r;
      g.beginPath();
      g.ellipse(cx, cy + (1 - s * s) * r * DEPTH, r * s, r * s * TILT, 0, 0, TAU);
      g.stroke();
    };
    if (bowl.id === 'saucer') {
      ring(0.86, '#3f63c4', 0.02);
      ring(0.81, '#f2d06b', 0.008);
      scatter(3, 12, (a, b, c, i) => {
        const p = this.at(Math.cos((i / 12) * TAU) * 0.66, Math.sin((i / 12) * TAU) * 0.66);
        for (let k = 0; k < 5; k++) blob(g, p.x + Math.cos(k * 1.257) * r * 0.03, p.y + Math.sin(k * 1.257) * r * 0.02, r * 0.018, r * 0.013, i % 2 ? '#e2485d' : '#3f63c4');
        blob(g, p.x, p.y, r * 0.013, r * 0.009, '#f2d06b');
      });
      ring(0.3, '#9fb1dc', 0.01);
    } else if (bowl.id === 'soup') {
      ring(0.8, '#d9482f', 0.03);
      ring(0.74, '#2f9c95', 0.01);
    } else if (bowl.id === 'wok') for (let s = 0.9; s > 0.1; s -= 0.11) ring(s, 'rgba(255,255,255,.07)', 0.008);
    else if (bowl.id === 'birdbath') {
      scatter(14, 70, (a, b, c) => {
        const p = this.at(Math.cos(a * TAU) * (0.4 + b * 0.55), Math.sin(a * TAU) * (0.4 + b * 0.55));
        blob(g, p.x, p.y, r * 0.012 * (1 + c * 2), r * 0.008 * (1 + c * 2), c > 0.7 ? 'rgba(90,130,70,.45)' : 'rgba(80,75,60,.3)');
      });
      const p = this.at(0, 0);
      blob(g, p.x, p.y - r * 0.03, r * bowl.puddle, r * bowl.puddle * TILT, 'rgba(70,160,205,.75)');
      blob(g, p.x - r * 0.1, p.y - r * 0.1, r * 0.13, r * 0.03, 'rgba(255,255,255,.5)');
    } else if (bowl.id === 'pool') {
      for (const s of [0.9, 0.68, 0.46]) ring(s, 'rgba(255,255,255,.3)', 0.012);
      scatter(6, 9, (a, b, c, i) => {
        const p = this.at(Math.cos(a * TAU) * b * 0.75, Math.sin(a * TAU) * b * 0.75);
        g.fillStyle = 'rgba(255,255,255,.3)';
        g.beginPath();
        g.ellipse(p.x, p.y, r * 0.05, r * 0.028, 0, 0, TAU);
        g.moveTo(p.x + r * 0.04, p.y);
        g.lineTo(p.x + r * 0.09, p.y - r * 0.025);
        g.lineTo(p.x + r * 0.09, p.y + r * 0.025);
        g.fill();
      });
    } else if (bowl.id === 'dish') {
      g.strokeStyle = 'rgba(70,85,120,.35)';
      g.lineWidth = r * 0.008;
      for (let i = 0; i < 16; i++) {
        g.beginPath();
        for (let s = 0.12; s <= 1; s += 0.08) {
          const p = this.at(Math.cos((i / 16) * TAU) * s, Math.sin((i / 16) * TAU) * s);
          g.lineTo(p.x, p.y);
        }
        g.stroke();
      }
      for (const s of [0.35, 0.68]) ring(s, 'rgba(70,85,120,.35)', 0.008);
    } else if (bowl.id === 'volcano') {
      const p = this.at(0, 0);
      const glow = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 0.55);
      glow.addColorStop(0, 'rgba(255,190,60,.95)');
      glow.addColorStop(0.35, 'rgba(255,95,25,.6)');
      glow.addColorStop(1, 'rgba(255,60,20,0)');
      blob(g, p.x, p.y, r * 0.55, r * 0.55 * TILT, glow);
      scatter(19, 60, (a, b, c) => {
        const q = this.at(Math.cos(a * TAU) * (0.4 + b * 0.57), Math.sin(a * TAU) * (0.4 + b * 0.57));
        blob(g, q.x, q.y, r * (0.01 + c * 0.03), r * (0.006 + c * 0.018), c > 0.5 ? 'rgba(30,10,12,.4)' : 'rgba(190,100,70,.25)');
      });
    } else if (bowl.id === 'moon') scatter(23, 40, (a, b, c) => {
      const p = this.at(Math.cos(a * TAU) * b * 0.92, Math.sin(a * TAU) * b * 0.92);
      const s = r * (0.012 + c * 0.05);
      blob(g, p.x, p.y, s, s * TILT, 'rgba(70,72,95,.4)');
      blob(g, p.x, p.y + s * 0.2, s * 0.8, s * TILT * 0.75, 'rgba(225,227,238,.3)');
    });
  }
  say(x, y, text, colour, size = 15) {
    this.words.push({ x, y, text, colour, size, life: 1 });
    if (this.words.length > 24) this.words.shift();
  }
  burst(p, n, colours, speed) {
    if (this.calm) n = Math.ceil(n / 4);
    for (let i = 0; i < n && this.sparks.length < 260; i++) {
      const a = Math.random() * TAU;
      const v = speed * (0.3 + Math.random());
      this.sparks.push({ x: p.x, y: p.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.7 - speed * 0.5, life: 1, colour: colours[i % colours.length] });
    }
  }
  // What happened in the fight, as light and words.
  happen(e, sim) {
    if (!this.r) return;
    if (e.type === 'hit') {
      const p = this.at(e.x, e.y);
      p.y -= this.r * 0.07;
      this.burst(p, e.hard ? 22 : 7, ['#fff6c9', '#ffd23f', '#ff8a3d'], this.r * (e.hard ? 1.5 : 0.9));
      if (e.hard) {
        this.rings.push({ ...p, life: 1, colour: '#fff' });
        this.shake = 1;
      }
      if (e.clash) this.say(p.x, p.y - 26, 'Clash!', '#fff', 22);
    } else if (e.type === 'harm') {
      e.t.flash = 1;
      if (e.t.team && (e.share > 0.02)) {
        const p = this.at(e.t.x, e.t.y);
        const big = e.how === 'lunge' || e.how === 'lucky';
        this.say(p.x + (Math.random() - 0.5) * 20, p.y - this.r * 0.24, `${e.how === 'lucky' ? 'Lucky! ' : ''}${inShort(e.loss)}`, big ? '#ffe45c' : '#fff', big ? 20 : 14);
      }
    } else if (e.type === 'zap') {
      const a = this.at(e.t.x, e.t.y);
      const b = this.at(e.to.x, e.to.y);
      this.bolt = { a, b, life: 1 };
    } else if (e.type === 'marble') {
      const p = this.at(e.x, e.y);
      this.say(p.x, p.y - 14, `+${inShort(e.n)}`, '#aef5c0', 17);
      this.burst(p, 9, MARBLES, this.r * 0.7);
    } else if (e.type === 'fall') {
      const p = this.at(e.t.x, e.t.y);
      this.burst(p, 24, ['#fff', LOOKS[e.t.id]?.base ?? '#ffd23f', '#ffd23f'], this.r);
      if (e.over) this.say(clamp(p.x, 70, this.w - 70), clamp(p.y, 60, this.h - 40), 'Over the rim!', '#ffe45c', 22);
      this.shake = 1;
    } else if (e.type === 'revive') {
      const p = this.at(e.t.x, e.t.y);
      this.say(p.x, p.y - 40, 'Up again!', '#cfe3ff', 20);
      this.rings.push({ ...p, life: 1, colour: '#cfe3ff' });
    } else if (e.type === 'wave' || e.type === 'blast') this.pulse = { life: 1, angle: e.angle, type: e.type };
    else if (e.type === 'launch') {
      const p = this.at(sim.me.x, sim.me.y);
      this.say(p.x, p.y - this.r * 0.3, e.perfect ? 'Perfect!' : e.quality > 0.7 ? 'Good' : '', e.perfect ? '#ffe45c' : '#fff', e.perfect ? 26 : 17);
      this.rings.push({ ...p, life: 1, colour: e.perfect ? '#ffe45c' : '#fff' });
    }
  }
  clear() {
    this.sparks = [];
    this.words = [];
    this.rings = [];
    this.pulse = this.bolt = null;
  }
  draw(sim, dt, clock) {
    this.fit(sim.bowl);
    if (!this.r) return;
    const { g, r, scale } = this;
    this.shake = Math.max(0, this.shake - dt * 5);
    const s = this.calm ? 0 : this.shake * r * 0.012;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.drawImage(this.back, 0, 0);
    g.setTransform(scale, 0, 0, scale, Math.sin(clock * 90) * s * scale, Math.cos(clock * 77) * s * scale);
    this.drawPulse(dt);
    for (const m of sim.pickups) this.marble(this.at(m.x, m.y), r * 0.045, MARBLES[m.colour], m.age > 5.5 && (m.age * 8) % 2 < 1 ? 0.4 : 1, clock);
    const order = [...sim.tops].sort((a, b) => a.y - b.y);
    for (const t of order) this.ground(t, sim);
    for (const t of order) this.top(t, sim, dt, clock);
    if (sim.phase === 'ready') this.cord(sim);
    this.light(dt);
  }
  marble(p, s, colour, alpha, clock) {
    const { g } = this;
    g.globalAlpha = alpha;
    blob(g, p.x, p.y, s, s * 0.6, 'rgba(15,10,35,.35)');
    blob(g, p.x, p.y - s, s, s, colour);
    g.strokeStyle = 'rgba(255,255,255,.75)';
    g.lineWidth = s * 0.28;
    g.beginPath();
    g.ellipse(p.x, p.y - s, s * 0.75, s * 0.3, clock * 3, 0.3, Math.PI - 0.3);
    g.stroke();
    blob(g, p.x - s * 0.35, p.y - s * 1.4, s * 0.25, s * 0.2, '#fff');
    g.globalAlpha = 1;
  }
  // The shadow, and around it how much spin is left.
  ground(t, sim) {
    if (t.out) return;
    const { g, r } = this;
    const p = this.at(t.x, t.y);
    const s = t.size * r;
    blob(g, p.x, p.y + s * 0.1, s * 1.05, s * 0.62, 'rgba(15,10,35,.32)');
    const wide = s * 1.45;
    const share = clamp(t.spin / t.max, 0, 1);
    g.lineCap = 'round';
    g.lineWidth = Math.max(4, s * 0.2);
    g.strokeStyle = 'rgba(20,18,50,.7)';
    g.beginPath();
    g.ellipse(p.x, p.y, wide, wide * TILT, 0, 0, TAU);
    g.stroke();
    if (share > 0) {
      g.lineWidth = Math.max(2.5, s * 0.12);
      g.strokeStyle = t.team ? (share < 0.3 ? '#ffb02e' : '#ff5c6c') : share < 0.3 ? '#ffe45c' : t === sim.me ? '#5df2a4' : '#7ad7ff';
      g.beginPath();
      g.ellipse(p.x, p.y, wide, wide * TILT, 0, Math.PI / 2, Math.PI / 2 + TAU * share);
      g.stroke();
    }
    if (t.wind) {
      g.strokeStyle = '#ff3b30';
      g.lineWidth = 3;
      const grow = wide * (1.1 + t.wind);
      g.beginPath();
      g.ellipse(p.x, p.y, grow, grow * TILT, 0, 0, TAU);
      g.stroke();
      g.fillStyle = '#ff3b30';
      g.font = `900 ${Math.max(16, s * 0.9)}px ${FONT}`;
      g.textAlign = 'center';
      g.fillText('!', p.x, p.y - s * 1.75);
    }
  }
  top(t, sim, dt, clock) {
    const { g, r } = this;
    const look = t.id ? LOOKS[t.id] : foeLook(t.type, t.look);
    const share = clamp(t.spin / t.max, 0, 1);
    t.angle = (t.angle ?? 0) + (sim.phase === 'ready' ? 0 : (2 + 17 * share) * dt);
    t.flash = Math.max(0, (t.flash ?? 0) - dt * 7);
    let p = this.at(t.x, t.y);
    let lean = share < 0.4 ? (0.4 - share) * 1.7 : 0;
    if (sim.phase === 'ready') lean = 0;
    let s = t.size * r;
    if (t.out) {
      t.gone = (t.gone ?? 0) + dt;
      if (t.over) {
        // Flies off the page.
        const far = 1 + t.gone * 1.4;
        p = { x: this.cx + t.x * r * far, y: this.cy + t.y * r * TILT * far - Math.sin(Math.min(1, t.gone) * Math.PI) * r * 0.35 + t.gone * t.gone * r };
        s *= 1 + t.gone * 0.3;
      }
      lean = 1.6;
      t.fallen ??= clock;
      g.globalAlpha = clamp(2.2 - t.gone * 1.8, 0, 1);
    }
    if (t.lunge > 0 && !t.out) for (let i = 3; i > 0; i--) {
      const q = this.at(t.x - t.vx * i * 0.035, t.y - t.vy * i * 0.035);
      g.globalAlpha = 0.16;
      drawTop(g, look, q.x, q.y, s, { angle: t.angle - i * 0.4 });
      g.globalAlpha = 1;
    }
    drawTop(g, look, p.x, p.y, s, { angle: t.angle, lean, phase: t.out ? t.fallen % 6 : clock * (7 - share * 4), fast: sim.phase === 'fight' ? Math.max(0, share * 1.4 - 0.4) : 0, flash: this.calm ? 0 : t.flash * 0.6 });
    g.globalAlpha = 1;
    // Which one is yours.
    if (t === sim.me && !t.out && sim.tops.length > 2) {
      g.fillStyle = '#5df2a4';
      g.strokeStyle = '#14202e';
      g.lineWidth = 2;
      g.beginPath();
      const y = p.y - s * 1.55;
      g.moveTo(p.x - 7, y - 9);
      g.lineTo(p.x + 7, y - 9);
      g.lineTo(p.x, y);
      g.closePath();
      g.stroke();
      g.fill();
    }
  }
  // The launch cord, pulled further the higher the meter is.
  cord(sim) {
    const { g, r } = this;
    const p = this.at(sim.me.x, sim.me.y);
    const s = sim.me.size * r;
    const pull = sim.meterAt;
    const y = p.y - s * 0.95;
    const x = p.x + s * 0.9 + pull * r * 0.42;
    g.strokeStyle = '#fff6e0';
    g.lineWidth = Math.max(2, s * 0.09);
    g.beginPath();
    g.moveTo(p.x, y);
    g.quadraticCurveTo((p.x + x) / 2, y + (1 - pull) * s * 0.8, x, y);
    g.stroke();
    g.lineWidth = Math.max(4, s * 0.2);
    g.strokeStyle = pull >= PERFECT ? '#ffe45c' : '#ff5c6c';
    g.beginPath();
    g.arc(x + s * 0.26, y, s * 0.24, 0, TAU);
    g.stroke();
  }
  drawPulse(dt) {
    if (!this.pulse) return;
    const { g, r, cx, cy } = this;
    const p = this.pulse;
    p.life -= dt * 1.4;
    if (p.life <= 0) return void (this.pulse = null);
    g.globalAlpha = p.life * 0.7;
    if (p.type === 'blast') {
      const m = this.at(0, 0);
      const s = r * 0.55 * (1.15 - p.life);
      blob(g, m.x, m.y, s, s * TILT, '#ffb02e');
      blob(g, m.x, m.y, s * 0.6, s * 0.6 * TILT, '#fff0b0');
    } else {
      g.save();
      g.beginPath();
      g.ellipse(cx, cy, r * 0.99, r * 0.99 * TILT, 0, 0, TAU);
      g.clip();
      g.translate(cx, cy + r * 0.1);
      g.scale(1, TILT);
      g.rotate(p.angle);
      g.fillStyle = '#fff';
      const x = r * (1.4 - p.life * 2.6);
      g.beginPath();
      g.moveTo(x - r * 0.22, -r);
      g.quadraticCurveTo(x + r * 0.4, 0, x - r * 0.22, r);
      g.quadraticCurveTo(x + r * 0.15, 0, x - r * 0.22, -r);
      g.fill();
      g.restore();
    }
    g.globalAlpha = 1;
  }
  light(dt) {
    const { g, r } = this;
    if (this.bolt) {
      const { a, b } = this.bolt;
      g.strokeStyle = '#f8f06a';
      g.lineWidth = 3;
      g.globalAlpha = this.bolt.life;
      g.beginPath();
      g.moveTo(a.x, a.y - r * 0.09);
      for (let i = 1; i < 7; i++) g.lineTo(a.x + ((b.x - a.x) * i) / 7 + Math.sin(i * 45) * 9, a.y - r * 0.09 + ((b.y - a.y) * i) / 7 + Math.cos(i * 31) * 9);
      g.lineTo(b.x, b.y - r * 0.09);
      g.stroke();
      g.globalAlpha = 1;
      if ((this.bolt.life -= dt * 4) <= 0) this.bolt = null;
    }
    this.rings = this.rings.filter(o => (o.life -= dt * 3) > 0);
    for (const o of this.rings) {
      const s = r * 0.32 * (1.1 - o.life);
      g.globalAlpha = o.life;
      g.strokeStyle = o.colour;
      g.lineWidth = 4 * o.life + 1;
      g.beginPath();
      g.ellipse(o.x, o.y, s, s * TILT, 0, 0, TAU);
      g.stroke();
    }
    g.globalAlpha = 1;
    this.sparks = this.sparks.filter(o => (o.life -= dt * 2.4) > 0);
    for (const o of this.sparks) {
      o.vy += r * 4 * dt;
      o.x += o.vx * dt;
      o.y += o.vy * dt;
      g.strokeStyle = o.colour;
      g.lineWidth = 1 + 2.4 * o.life;
      g.beginPath();
      g.moveTo(o.x, o.y);
      g.lineTo(o.x - o.vx * 0.03, o.y - o.vy * 0.03);
      g.stroke();
    }
    this.words = this.words.filter(o => (o.life -= dt * 1.2) > 0);
    g.textAlign = 'center';
    g.lineJoin = 'round';
    for (const o of this.words) {
      const y = o.y - (1 - o.life) * 34;
      g.globalAlpha = Math.min(1, o.life * 2);
      g.font = `900 ${o.size}px ${FONT}`;
      g.lineWidth = o.size * 0.28;
      g.strokeStyle = '#1b1c40';
      g.strokeText(o.text, o.x, y);
      g.fillStyle = o.colour;
      g.fillText(o.text, o.x, y);
    }
    g.globalAlpha = 1;
  }
}
const FONT = "'Arial Rounded MT Bold', 'Nunito', ui-rounded, 'Trebuchet MS', sans-serif";
