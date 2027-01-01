// Everything drawn: small pictures (`picture`, used for things, fridge magnets and buttons) and the canal (`Canal`).
// Reads the game's state and never changes it. The style is that of painted narrowboats: flat colours and dark outlines.

const INKS = {
  i: '#a9b7bd', d: '#5f7079', r: '#a5562f', b: '#dba33a', g: '#7fae7a', w: '#f6ecd2', R: '#c8372d', G: '#2f7a5b', B: '#2f6d9e', k: '#262b30', y: '#f4c93c', O: '#ee8a2e', p: '#e79a97', c: '#c97b46', v: '#7c5aa6',
};
const LINE = '#16211f';

// ---------------------------------------------------------------- small pictures

const shapeCache = new Map();
// Turns the shapes described at the top of things.js into paths.
function shapesOf(art) {
  let shapes = shapeCache.get(art);
  if (shapes) return shapes;
  shapes = art.map(text => {
    const [head, body] = text.split('|');
    const bare = head[0] === '.';
    const colour = INKS[head[bare ? 1 : 0]];
    const width = parseFloat(head.slice(bare ? 2 : 1)) || 0;
    const path = body
      .replace(/o\(([^,]+),([^,]+),([^)]+)\)/g, (_, x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`)
      .replace(/b\(([^,]+),([^,]+),([^,]+),([^)]+)\)/g, 'M$1 $2h$3v$4h-$3Z');
    return { bare, colour, width, path: new Path2D(path) };
  });
  shapeCache.set(art, shapes);
  return shapes;
}
// Draws into a context whose units are those of the art.
function drawArt(ctx, art) {
  ctx.lineCap = ctx.lineJoin = 'round';
  for (const s of shapesOf(art)) {
    if (s.width) {
      if (!s.bare) {
        ctx.strokeStyle = LINE;
        ctx.lineWidth = s.width + 1.9;
        ctx.stroke(s.path);
      }
      ctx.strokeStyle = s.colour;
      ctx.lineWidth = s.width;
      ctx.stroke(s.path);
    } else {
      ctx.fillStyle = s.colour;
      ctx.fill(s.path);
      if (!s.bare) {
        ctx.strokeStyle = LINE;
        ctx.lineWidth = 1;
        ctx.stroke(s.path);
      }
    }
  }
}
const pictureCache = new Map();
// A picture as an address for an <img>.
function picture(art) {
  let url = pictureCache.get(art);
  if (!url) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 112;
    const ctx = canvas.getContext('2d');
    ctx.setTransform(4.5, 0, 0, 4.5, 56, 56);
    drawArt(ctx, art);
    url = canvas.toDataURL();
    pictureCache.set(art, url);
  }
  return url;
}
const img = (art, alt = '') => element('img', { src: picture(art), alt, draggable: false });

const MAGNET_ART = ['R|M-9.500 8L-9.500-1C-9.500-12 9.500-12 9.500-1L9.500 8L4 8L4-1C4-5-4-5-4-1L-4 8Z', 'i|b(-9.500,4,5.500,5)', 'i|b(4,4,5.500,5)', '.w1|M-7-2C-7-6-4-7.500-2-8'];
const GEAR_ART = {
  lift: MAGNET_ART,
  reach: ['i|b(-4,-9,8,6)', '.y1.6|M-3 0C-1 2 1 2 3 0M-6 2C-3 6 3 6 6 2M-9 4C-5 10 5 10 9 4'],
  winch: ['r|b(-9,6,18,3)', 'i|o(0,-1,7)', '.d1.4|o(0,-1,4.500)', 'd|o(0,-1,1.700)', 'R2|M0-1L8-8M8-8L10-6'],
  rake: ['r2.2|M-7-9L3 3', 'd2|M-3 8L9-3', 'd1.8|M-3 8L-1 11M1 4.500L3 8M5 1L7 4M9-3L11 0'],
  stir: ['.r|M-10 4C-6 1-3 6 0 3C4 0 7 5 10 3L10 10L-10 10Z', '.w1.6|M-6 0C-9-5-2-9 1-5C3-1-3 1-3-3', '.w1.4|M4 0C8-2 8-7 4-8'],
  price: ['r2.6|M-8 8L0 0', 'b|M-2-2L4-8L9-3L3 3Z', '.k1|M2-1L6-5M4 1L8-3'],
  dog: ['O|M-7-3L-8-9L-3-6L3-6L8-9L7-3C8 5 4 9 0 9C-4 9-8 5-7-3Z', 'w|M-3 1C-3-1 3-1 3 1C5 5 3 8 0 8C-3 8-5 5-3 1Z', '.k|o(-3.500,-2,1.100)', '.k|o(3.500,-2,1.100)', '.k|M-2 1.500L2 1.500L0 4Z'],
  coil: ['d|b(-2.500,-9,5,18)', 'c2|M-6-6L6-4M-6-2L6 0M-6 2L6 4M-6 6L6 8', '.y1.4|M8-9L6-6L9-6L7-3'],
};
const HAND_ART = {
  nipper: ['B|M-5 10C-5 2 5 2 5 10Z', 'p|o(0,-3,5)', 'R|M-6-4C-6-11 6-11 6-4L9-3L-6-3Z', '.k|o(-1.500,-1.500,.8)', '.k|o(2,-1.500,.8)'],
  angler: ['G|M-6 10C-6 2 6 2 6 10Z', 'p|o(0,-2,5)', 'w|M-4 0C-4 5 4 5 4 0Z', 'r|M-9-5L9-5L5-7L4-11L-4-11L-5-7Z', '.k|o(-1.700,-2,.8)', '.k|o(1.700,-2,.8)'],
  barge: ['R|b(-5,-5,11,6)', '.y|b(-3,-3.500,2.500,2.500)', '.y|b(1.500,-3.500,2.500,2.500)', 'G|M-10 1L10 1L8 7L-8 7Z', '.y1|M-8.500 3L8.500 3', 'k|b(4,-10,2.500,5)'],
  crane: ['y|M-5 9L-3-9L0-9L2 9Z', 'y1.6|M-2-9L9-6M-2-9L-8-6', '.k1|M9-6L9 2', 'd1.4|M9 2C11 5 7 7 7 4', 'd|b(-8,8,14,3)'],
};
const CHARM_ART = {
  horseshoe: ['R3.6|M-5 8C-11-2-7-8 0-8C7-8 11-2 5 8', '.w1.2|M-6.500 2L-6.400 2.100M-5.500-3L-5.400-3M6.500 2L6.400 2.100M5.500-3L5.400-3'],
  banana: ['y|M-7-8C-7 3 1 8 9 5C10 3 9 2 8 2C2 3-3-1-5-9Z', '.k|b(-7.300,-9.500,2.600,2.200)'],
  octopus: ['v|M-6 0C-9-11 9-11 6 0C10 2 9 9 6 6C6 10 2 10 2 6C1 10-1 10-2 6C-2 10-6 10-6 6C-9 9-10 2-6 0Z', '.w|o(-2.500,-3,1.700)', '.w|o(2.500,-3,1.700)', '.k|o(-2.500,-2.700,.8)', '.k|o(2.500,-2.700,.8)'],
  rocket: ['O|M-2 6L0 11L2 6Z', 'R|M-4 0L-8 6L-3 5ZM4 0L8 6L3 5Z', 'w|M0-10C6-5 5 2 3 6L-3 6C-5 2-6-5 0-10Z', 'B|o(0,-2,2)'],
  bee: ['w|M0-2C-3-11-10-8-3-2ZM1-2C2-11 10-9 4-2Z', 'y|M-8 2C-8-5 8-5 8 2C8 8-8 8-8 2Z', '.k2|M-3-2.500L-3 6M1-3L1 6.500', '.k|o(5.500,1,1)'],
  boat: ['w|M1-10L8 2L1 2Z', 'R|M-1-7L-1 2L-7 2Z', 'B|M-9 4L9 4L6 9L-6 9Z'],
  rainbow: ['.R2.2|M-8.500 7C-8.500-11 8.500-11 8.500 7', '.O2.2|M-6.500 7C-6.500-8 6.500-8 6.500 7', '.y2.2|M-4.500 7C-4.500-5 4.500-5 4.500 7', '.G2.2|M-2.500 7C-2.500-2 2.500-2 2.500 7', 'w|M-10 8C-11 4-5 3-5 6C-3 6-3 9-5 9L-9 9ZM10 8C11 4 5 3 5 6C3 6 3 9 5 9L9 9Z'],
  grapes: ['G1.6|M0-6L1-10L5-9', 'v|o(-4.500,-3,3)', 'v|o(4.500,-3,3)', 'v|o(0,-4,3)', 'v|o(-2.500,1.500,3)', 'v|o(2.500,1.500,3)', 'v|o(0,6,3)'],
  heart: ['R|M0 9C-14-1-7-12 0-5C7-12 14-1 0 9Z', '.w1.6|M-6-3C-6-5-5-5.500-4-5.500'],
  sun: ['O1.8|M0-10L0 10M-10 0L10 0M-7-7L7 7M-7 7L7-7', 'y|o(0,0,6)', '.k|o(-2,-1,.8)', '.k|o(2,-1,.8)', '.k1|M-2 2C-1 3.500 1 3.500 2 2'],
  letter: ['B|M-3-9L3-9L9 9L4 9L2.800 5L-2.800 5L-4 9L-9 9ZM0-4L-1.700 1.500L1.700 1.500Z'],
  bone: ['w|M-6-2C-8-7-1-8-2-3L4 2C8 0 10 4 7 5C8 9 3 9 3 5L-3 0C-7 3-11-1-6-2Z'],
  bolt: ['y|M3-10L-7 2L-1 2L-3 10L7-2L1-2Z'],
  tulip: ['G2|M0 0L0 10M0 9C-5 9-6 5-6 3', 'R|M-6-8L-3-4L0-9L3-4L6-8C8 3 3 3 0 3C-3 3-8 3-6-8Z'],
  timer: ['w|M0-10C8-8 9 9 0 9C-9 9-8-8 0-10Z', 'R|M-7 1L7 1C8 7 3 9 0 9C-3 9-8 7-7 1Z', '.k1.2|M0 1L0-3', '.w.9|M-4 2.500L-4 4M0 2.500L0 4M4 2.500L4 4'],
  postcard: ['w|b(-10,-7,20,14)', '.B|b(-8.500,-5.500,9,7)', '.y|M-8.500 1.500C-6-2 0-2 .5 1.500Z', '.R|b(5,-5.500,3.500,4)', '.k.8|M3 1L8 1M3 3.500L8 3.500'],
  bus: ['R|M-9-8L8-8L9-6L9 6L-9 6Z', '.w|b(-7,-6,14,3)', '.w|b(-7,-1,10,3)', 'k|o(-5,6,2.400)', 'k|o(5,6,2.400)', '.y|b(5,-1,2.500,6)'],
  moon: ['y|M3-10C-8-10-12 5-1 9C4 11 8 8 9 5C-1 7-5-5 3-10Z', '.w|o(5,-3,1.200)', '.w|o(8,-7,.8)'],
  skull: ['w|M-8-2C-8-12 8-12 8-2C8 2 5 3 5 5L5 9L-5 9L-5 5C-5 3-8 2-8-2Z', '.k|o(-3.300,-2,2.300)', '.k|o(3.300,-2,2.300)', '.k|M0 1L1.300 4L-1.300 4Z', '.k.9|M-2 6L-2 9M0 6L0 9M2 6L2 9'],
  frame: ['b|b(-10,-9,20,18)', 'w|b(-7.500,-6.500,15,13)', '.B|M-7 6C-7 1-1 1-1 6ZM0 6C0 1 6 1 6 6Z', '.p|o(-4,0,2)', '.p|o(3,0,2)', '.O|o(-.5,4,1.700)'],
  arrow: ['O|M-9-4L1-4L1-9L10 0L1 9L1 4L-9 4Z', '.w1.4|M-7-2L2-2'],
  menu: ['w|M-8-10L8-10L8 10L-8 10Z', '.R|b(-6,-8,12,5)', '.k1|M-5 0L2 0M-5 3L2 3M-5 6L2 6M5 0L6 0M5 3L6 3M5 6L6 6', '.y1.4|M-3-5.500L3-5.500'],
};
const GOLD_ART = {
  pot: ['y1.8|M7-1C12-2 11 6 6 5', 'y|M-7 0L-11-5L-9-6L-5-3Z', 'y|M-7 0C-7-6 7-6 7 0C8 6 5 9 0 9C-5 9-8 6-7 0Z', 'y|o(0,-6.500,1.500)', '.w1.2|M-4 0C-4-2-3-3-1-3'],
  whale: ['y|M-9 3C-10-7 4-7 6 0C8 0 7-4 5-6C8-7 9-5 9-4C10-6 12-6 12-4C10-3 10 7 3 8L-3 8C-7 8-9 6-9 3Z', '.k|o(-5,1,.9)', '.w1.2|M-8 4C-6 6-3 6-1 5', '.w1|M-3-7C-3-10-6-10-6-8M-3-7C-3-10 0-10 0-8'],
  compass: ['y|o(0,0,9.500)', 'w|o(0,0,7)', 'R|M0-6L2 0L-2 0Z', 'd|M0 6L2 0L-2 0Z', '.k|o(0,0,1)'],
  fish: ['y|M-10 0C-5-7 3-6 6 0C3 6-5 7-10 0ZM5 0L10-5L9 0L10 5Z', '.k|o(-6,-1,.9)', '.w1|M-3-3C-2-1-2 1-3 3M0-3.500C1-1 1 1 0 3.500'],
  hand: ['y|M-6 9L-6 1L-9-3C-10-5-7-6-6-4L-4-2L-4-9C-4-11-1-11-1-9L-1-4L0-10C0-12 3-11 3-9L2-3L4-8C5-10 7-9 7-7L5 2L4 9Z', '.w1.2|M-4 4C-2 3 1 3 3 4'],
};

// ---------------------------------------------------------------- the canal

const LOOKS = {
  basin: { sky: ['#8fc4c8', '#f3dcae'], far: '#7d8f86', water: ['#4f9a87', '#123f3b'], silt: ['#6d5436', '#4d3a28'] },
  station: { sky: ['#9bb7d0', '#f2cfa6'], far: '#8a6a62', water: ['#4a8f9a', '#12364a'], silt: ['#5f5147', '#403730'] },
  market: { sky: ['#f0b98d', '#f8e3b2'], far: '#a5745a', water: ['#5fa177', '#174434'], silt: ['#77603a', '#54422a'] },
  gasworks: { sky: ['#3b4358', '#b2715a'], far: '#2a2f3d', water: ['#2f5a54', '#081c1f'], silt: ['#45423f', '#2c2b2b'] },
  cathedral: { sky: ['#8a8fc4', '#f3c8b4'], far: '#6d6a92', water: ['#4f86a0', '#152c50'], silt: ['#5b5566', '#3b3848'] },
  harbour: { sky: ['#a8cfdc', '#f4e6c4'], far: '#6f8fa0', water: ['#3f93a8', '#0d3a55'], silt: ['#8b7650', '#64543a'] },
  moat: { sky: ['#b5cf9b', '#f1e6b5'], far: '#78866a', water: ['#6a9a55', '#1d3d24'], silt: ['#5d5a34', '#403f26'] },
  sea: { sky: ['#5f9fd0', '#ffe2b0'], far: '#4f86b0', water: ['#2d84b5', '#071f45'], silt: ['#b39a63', '#806c44'] },
};
const SKY = 24; // units of sky and bank, or fewer on a low screen
const LOW_SKY = 15;
const BELOW = 3; // units of silt, above the load bar
const BAR = 50; // pixels at the bottom for the load bar, on more silt

class Canal {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.sprites = new Map();
    this.bits = [];
    this.words = [];
    this.flying = [];
    this.boatX = null;
    this.cam = 0;
    this.shake = 0;
    this.wave = 0;
    this.flash = 0;
    this.train = 0;
    this.calm = false;
  }
  resize(sim) {
    const box = this.canvas.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.max(1, Math.round(box.width * dpr));
    const h = Math.max(1, Math.round(box.height * dpr));
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
    this.above = box.height < 330 ? LOW_SKY : SKY;
    this.scale = (h - BAR * dpr) / (sim.where.depth + this.above + BELOW);
    this.below = h / this.scale - this.above - sim.where.depth;
    this.across = w / this.scale; // units that fit across
    this.dpr = dpr;
  }
  clear() {
    this.bits = [];
    this.words = [];
    this.flying = [];
    this.boatX = null;
  }
  // From a place on the page to a place in the canal.
  toWater(clientX, clientY) {
    const box = this.canvas.getBoundingClientRect();
    return { x: ((clientX - box.left) * this.dpr) / this.scale + this.cam, y: ((clientY - box.top) * this.dpr) / this.scale - this.above };
  }
  sprite(kind, r, shiny) {
    const px = Math.max(4, Math.round(r * this.scale));
    const key = `${kind} ${px} ${shiny ? 1 : 0}`;
    let s = this.sprites.get(key);
    if (!s) {
      if (this.sprites.size > 400) this.sprites.clear();
      s = document.createElement('canvas');
      s.width = s.height = Math.ceil(px * 2.8);
      const c = s.getContext('2d');
      c.setTransform(px / 9, 0, 0, px / 9, s.width / 2, s.height / 2);
      drawArt(c, kind === 'magnet' ? MAGNET_ART : THINGS[kind].art);
      if (shiny) {
        c.globalCompositeOperation = 'source-atop';
        c.fillStyle = 'rgba(255,214,70,.55)';
        c.fillRect(-20, -20, 40, 40);
      }
      this.sprites.set(key, s);
    }
    return s;
  }
  drawThing(kind, x, y, r, tilt, shiny, alpha = 1) {
    const { ctx } = this;
    const s = this.sprite(kind, r, shiny);
    const size = s.width / this.scale;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(tilt);
    ctx.globalAlpha = alpha;
    ctx.drawImage(s, -size / 2, -size / 2, size, size);
    ctx.restore();
  }

  // ---------------------------------------------------------------- things that happen

  puff(x, y, n, colour, speed = 12, life = 0.9, size = 1.4, rise = 0) {
    if (this.bits.length > 260) return;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 7;
      const s = speed * (0.3 + Math.random());
      this.bits.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - rise, life, left: life * (0.5 + Math.random() / 2), size: size * (0.5 + Math.random()), colour });
    }
  }
  say(text, x, y, { colour = '#fff3cf', size = 5, life = 1.5 } = {}) {
    this.words.push({ text, x, y, colour, size, life, left: life });
    if (this.words.length > 9) this.words.shift();
  }
  happen(e, sim) {
    const m = sim.magnet;
    if (e.type === 'stick') this.puff(e.it.x, e.it.y, 4, '#ffe9a0', 16, 0.35, 0.8);
    else if (e.type === 'loose' || e.type === 'settle') this.puff(e.it?.x ?? e.x, (e.it?.y ?? e.y) + 2, 4, LOOKS[sim.place].silt[0], 6, 1.1, 2.4, 3);
    else if (e.type === 'splash') this.puff(e.x, sim.surface - 1, 5, '#dff3ee', 14, 0.5, 0.9, 10);
    else if (e.type === 'tip') this.wave = 1;
    else if (e.type === 'snap') {
      this.shake = 0.5;
      this.say('Too much!', m.x, m.y - 12, { colour: '#ff9d86', size: 6 });
    } else if (e.type === 'land') {
      const n = Math.min(40, e.list.length);
      e.list.slice(0, n).forEach((it, i) => this.flying.push({ kind: it.kind, shiny: it.shiny, r: it.r, x: it.x, y: it.y, tilt: it.tilt, wait: i * Math.min(0.045, 0.9 / n), t: 0 }));
      this.puff(m.x, sim.surface, 14, '#dff3ee', 20, 0.6, 1.1, 14);
      this.wave = 1;
      this.say(`+${money(e.pay)}`, m.x, sim.surface + 12, { colour: '#ffd95a', size: e.list.length > 12 ? 9 : 7, life: 1.9 });
      if (e.times >= 1.2) this.say(`${e.list.length} things ×${e.times.toFixed(1)}`, m.x, sim.surface + 20, { size: 4.6, life: 1.9 });
      [...e.met.slice(0, 2).map(r => `${REUNIONS[r].name}!`), ...(e.met.length > 2 ? [`and ${e.met.length - 2} more!`] : [])].forEach((name, i) => this.say(name, m.x, sim.surface + 28 + i * 7, { colour: '#ffb3a0', size: 5.4, life: 2.2 }));
      if (e.echo) this.say('Echo!', m.x + 20, sim.surface + 6, { colour: '#c9c6ff', size: 5 });
    } else if (e.type === 'heavy') this.say('Won’t budge', e.it.x, e.it.y - e.it.r - 3, { size: 4.2 });
    else if (e.type === 'pulse') {
      this.ring = { x: e.x, y: e.y, t: 0 };
      this.flash = 0.4;
    } else if (e.type === 'blast') {
      this.shake = 1;
      this.flash = 1;
      this.puff(e.x, e.y, 60, '#ffcf6b', 70, 0.9, 3);
      this.puff(e.x, e.y, 40, LOOKS[sim.place].silt[0], 40, 1.8, 4);
    } else if (e.type === 'pike') this.say('Snap!', e.x, e.y - 8, { colour: '#e8ffb8', size: 6 });
    else if (e.type === 'train') {
      this.train = 7;
      this.shake = 0.3;
    } else if (e.type === 'unplug') {
      this.shake = 1;
      this.words = [];
      this.say('POP!', sim.plug.x, sim.plugY - 20, { colour: '#ffd95a', size: 16, life: 2.4 });
    }
  }

  // ---------------------------------------------------------------- drawing

  draw(sim, dt, time) {
    this.dt = dt;
    this.resize(sim);
    const { ctx, scale } = this;
    const w = sim.where;
    const m = sim.magnet;
    const look = LOOKS[sim.place];
    // The view follows the magnet if the canal is wider than the page.
    const wide = this.across >= w.width;
    const want = wide ? (w.width - this.across) / 2 : clamp(m.x - this.across / 2, 0, w.width - this.across);
    if (this.boatX === null) {
      this.cam = want;
      this.boatX = m.x;
    }
    this.cam += (want - this.cam) * (1 - Math.exp(-dt * 7));
    this.boatX += (m.x - this.boatX) * (1 - Math.exp(-dt * 5));
    this.shake = Math.max(0, this.shake - dt * 1.6);
    this.wave = Math.max(0, this.wave - dt * 0.7);
    this.flash = Math.max(0, this.flash - dt * 2.4);
    this.train = Math.max(0, this.train - dt);
    const jolt = this.calm ? 0 : this.shake * this.shake * 3;
    const left = this.cam;
    const right = this.cam + this.across;
    const bottom = w.depth + this.below;
    ctx.setTransform(scale, 0, 0, scale, -this.cam * scale + Math.sin(time * 71) * jolt * scale, (this.above + Math.cos(time * 83) * jolt) * scale);

    // How far the water has gone down.
    let level = sim.surface;
    if (sim.phase === 'drain') level = w.depth * (1 - clamp(sim.phaseLeft / 3.4, 0, 1)) ** 1.4 * 1.1;
    if (sim.phase === 'mud' || sim.phase === 'between') level = bottom;
    const mud = level > 20;

    let g = ctx.createLinearGradient(0, -this.above, 0, 4);
    g.addColorStop(0, look.sky[0]);
    g.addColorStop(1, look.sky[1]);
    ctx.fillStyle = g;
    ctx.fillRect(left - 5, -this.above - 5, this.across + 10, bottom + this.above + 10);
    this.drawBank(sim, look, time);
    // The stone wall behind the water shows as the level falls.
    ctx.fillStyle = look.silt[1];
    ctx.fillRect(left - 5, -1, this.across + 10, bottom + 6);
    ctx.strokeStyle = 'rgba(255,255,255,.07)';
    ctx.lineWidth = 0.6;
    ctx.beginPath();
    for (let y = 1; y < w.depth; y += 9) {
      ctx.moveTo(left - 5, y);
      ctx.lineTo(right + 5, y);
      for (let x = Math.floor(left / 18) * 18 + ((y - 1) % 18 ? 9 : 0); x < right; x += 18) {
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + 9);
      }
    }
    ctx.stroke();
    if (level < bottom) {
      g = ctx.createLinearGradient(0, Math.min(level, w.depth - 1), 0, w.depth);
      g.addColorStop(0, look.water[0]);
      g.addColorStop(1, look.water[1]);
      ctx.fillStyle = g;
      this.surfacePath(left, right, level, bottom, time);
      ctx.fill();
      this.drawLight(left, right, level, w.depth, time);
    }

    // The bed, and what lies on it.
    this.siltPath(sim, left, right, bottom, -5);
    ctx.fillStyle = look.silt[1];
    ctx.fill();
    this.drawPlug(sim, time);
    for (const it of sim.items) {
      if (it.x < left - 14 || it.x > right + 14) continue;
      const jig = it.shake * 0.5;
      const age = Math.min(1, (sim.time - it.born) * 2);
      this.drawThing(it.kind, it.x + Math.sin(time * 60 + it.x) * jig, it.y - it.loose * 1.2, it.r, it.tilt + Math.sin(time * 47 + it.y) * jig * 0.12, it.shiny, age);
      if (it.shiny) this.twinkle(it.x, it.y, it.r, time);
    }
    this.siltPath(sim, left, right, bottom, 0.8);
    g = ctx.createLinearGradient(0, w.depth - 8, 0, bottom);
    g.addColorStop(0, look.silt[0]);
    g.addColorStop(1, look.silt[1]);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,240,200,.18)';
    ctx.lineWidth = 0.7;
    ctx.stroke();

    // Deep water hides a little of everything but the magnet.
    if (level < w.depth) {
      g = ctx.createLinearGradient(0, level, 0, bottom);
      g.addColorStop(0, `${look.water[1]}00`);
      g.addColorStop(1, `${look.water[1]}30`);
      ctx.fillStyle = g;
      ctx.fillRect(left - 5, level, this.across + 10, bottom - level + 5);
    }
    if (sim.place === 'gasworks' && !mud) {
      const glow = sim.pulse > 0 ? 3 : 1;
      g = ctx.createRadialGradient(m.x, m.y + 6, 12 * glow, m.x, m.y + 6, 52 * glow);
      g.addColorStop(0, 'rgba(4,8,14,0)');
      g.addColorStop(1, 'rgba(4,8,14,.9)');
      ctx.fillStyle = g;
      ctx.fillRect(left - 5, 0, this.across + 10, bottom + 5);
    }
    if (sim.place === 'moat' && !mud) this.drawPike(sim.pike, time);
    if (sim.current > 0) this.drawCurrent(left, right, w.depth, time);
    if (sim.boat) this.drawBarge(sim.boat.x, level, time);
    this.drawPull(sim, time);
    this.drawPunt(sim, mud ? 0 : level, time);
    this.drawClump(sim, mud ? 0 : level, time);

    this.drawFlying(sim, dt, level);
    this.drawBits(dt);
    if (level < bottom) {
      ctx.strokeStyle = 'rgba(240,255,248,.75)';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      for (let x = left - 4; x <= right + 4; x += 4) ctx[x === left - 4 ? 'moveTo' : 'lineTo'](x, level + this.swell(x, time));
      ctx.stroke();
    }
    if (sim.phase === 'drain') this.drawSwirl(sim, level, time);
    // Walls at both ends, where the page is wider than the canal.
    ctx.fillStyle = '#2b2622';
    if (left < 4) ctx.fillRect(left - 5, -4, 7 - left, bottom + 10);
    if (right > w.width - 4) ctx.fillRect(w.width - 2, -4, right - w.width + 8, bottom + 10);
    this.drawWords(dt, left, right);
    if (this.flash > 0 && !this.calm) {
      ctx.fillStyle = `rgba(255,246,210,${this.flash * 0.5})`;
      ctx.fillRect(left - 9, -this.above - 9, this.across + 18, bottom + this.above + 18);
    }
  }
  swell(x, time) {
    return Math.sin(x / 9 + time * 1.6) * (0.5 + this.wave * 1.2) + Math.sin(x / 4 - time * 2.3) * 0.25;
  }
  surfacePath(left, right, level, bottom, time) {
    const { ctx } = this;
    ctx.beginPath();
    ctx.moveTo(left - 5, bottom + 5);
    for (let x = left - 5; x <= right + 5; x += 4) ctx.lineTo(x, level + this.swell(x, time));
    ctx.lineTo(right + 9, bottom + 5);
    ctx.closePath();
  }
  siltPath(sim, left, right, bottom, lower) {
    const { ctx } = this;
    ctx.beginPath();
    ctx.moveTo(left - 6, bottom + 6);
    for (let x = left - 6; x <= right + 8; x += 3) ctx.lineTo(x, sim.bed(x) + lower + (lower < 0 ? Math.sin(x / 11) * 2 : 0));
    ctx.lineTo(right + 9, bottom + 6);
    ctx.closePath();
  }
  drawLight(left, right, level, depth, time) {
    const { ctx } = this;
    ctx.save();
    ctx.fillStyle = 'rgba(255,255,225,.05)';
    for (let i = 0; i < 6; i++) {
      const x = left + ((i * 47 + Math.sin(time * 0.13 + i) * 14) % (this.across + 30));
      const wide = 7 + 4 * Math.sin(time * 0.4 + i * 2);
      ctx.beginPath();
      ctx.moveTo(x, level + 1);
      ctx.lineTo(x + wide, level + 1);
      ctx.lineTo(x + wide * 2 - 24, depth);
      ctx.lineTo(x - 34, depth);
      ctx.fill();
    }
    ctx.restore();
  }
  twinkle(x, y, r, time) {
    const { ctx } = this;
    const s = (0.6 + 0.4 * Math.sin(time * 6 + x)) * (1.6 + r * 0.3);
    ctx.save();
    ctx.translate(x + r * 0.4, y - r * 0.5);
    ctx.rotate(time);
    ctx.fillStyle = '#fff8cf';
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const d = i % 2 ? s * 0.25 : s;
      ctx.lineTo(Math.cos(a) * d, Math.sin(a) * d);
    }
    ctx.fill();
    ctx.restore();
  }

  // The far bank: a skyline for each place, and the helpers with their lines in the water.
  drawBank(sim, look, time) {
    const { ctx } = this;
    const W = sim.where.width;
    ctx.fillStyle = look.far;
    const lit = sim.place === 'gasworks' ? '#ffcf6b' : 'rgba(255,250,225,.42)';
    const box = (x, y, w, h) => {
      ctx.fillStyle = look.far;
      ctx.fillRect(x, y, w, h);
      if (w < 12 || h < 10 || sim.place === 'moat') return;
      ctx.fillStyle = lit;
      for (let i = 2; i < w - 2.5; i += 4) for (let j = 2; j < h - 6; j += 4.5) if ((i * 7 + j * 3 + x) % 5 > 1) ctx.fillRect(x + i, y + j, 1.8, 2.4);
      ctx.fillStyle = look.far;
    };
    const tri = (...p) => {
      ctx.beginPath();
      for (let i = 0; i < p.length; i += 2) ctx.lineTo(p[i], p[i + 1]);
      ctx.fill();
    };
    for (let k = -1; k < 5; k++) {
      const x = k * 62;
      if (sim.place === 'basin') {
        box(x, -17, 24, 17);
        tri(x - 1, -17, x + 12, -22, x + 25, -17);
        box(x + 30, -22, 4, 22);
        box(x + 38, -12, 20, 12);
      } else if (sim.place === 'station') {
        box(x, -15, 62, 4);
        for (let i = 0; i < 3; i++) box(x + i * 21, -12, 5, 12);
      } else if (sim.place === 'market') {
        for (let i = 0; i < 3; i++) {
          ctx.fillStyle = i % 2 ? '#c8372d' : '#2f7a5b';
          tri(x + i * 21, -9, x + i * 21 + 3, -15, x + i * 21 + 15, -15, x + i * 21 + 18, -9);
          ctx.fillStyle = look.far;
          box(x + i * 21 + 2, -9, 14, 9);
        }
      } else if (sim.place === 'gasworks') {
        box(x, -18, 26, 18);
        ctx.beginPath();
        ctx.ellipse(x + 13, -18, 13, 3, 0, 0, 7);
        ctx.fill();
        box(x + 34, -23, 5, 23);
        box(x + 45, -11, 14, 11);
      } else if (sim.place === 'cathedral') {
        if (k % 2) continue;
        box(x + 10, -14, 40, 14);
        box(x + 8, -20, 9, 20);
        box(x + 43, -20, 9, 20);
        tri(x + 8, -20, x + 12.5, -26, x + 17, -20);
        tri(x + 43, -20, x + 47.5, -26, x + 52, -20);
        ctx.fillStyle = look.sky[1];
        ctx.beginPath();
        ctx.arc(x + 30, -8, 3.5, 0, 7);
        ctx.fill();
        ctx.fillStyle = look.far;
      } else if (sim.place === 'harbour') {
        box(x + 8, -22, 1, 22);
        tri(x + 9.5, -21, x + 20, -6, x + 9.5, -6);
        box(x + 34, -18, 1, 18);
        tri(x + 33, -17, x + 24, -5, x + 33, -5);
        if (k === 1) {
          ctx.fillStyle = '#f6ecd2';
          tri(x + 48, 0, x + 50, -20, x + 55, -20, x + 57, 0);
          ctx.fillStyle = '#c8372d';
          ctx.fillRect(x + 49.4, -14, 6.4, 4);
          ctx.fillRect(x + 50, -23, 5, 3);
          ctx.fillStyle = look.far;
        }
      } else if (sim.place === 'moat') {
        box(x, -13, 62, 13);
        for (let i = 0; i < 8; i++) box(x + i * 8, -16, 4, 4);
        box(x + 20, -21, 14, 21);
        for (let i = 0; i < 3; i++) box(x + 20 + i * 5.2, -24, 3, 4);
      }
    }
    if (sim.place === 'sea') {
      ctx.fillStyle = '#ffd36b';
      ctx.beginPath();
      ctx.arc(W * 0.7, -2, 11, 0, 7);
      ctx.fill();
      ctx.strokeStyle = '#2b3a4a';
      ctx.lineWidth = 0.7;
      for (let i = 0; i < 5; i++) {
        const x = (i * 43 + time * 3) % (W + 20);
        const y = -18 + 3 * Math.sin(i * 2 + time);
        ctx.beginPath();
        ctx.moveTo(x - 3, y - 1);
        ctx.quadraticCurveTo(x - 1, y - 2.5, x, y);
        ctx.quadraticCurveTo(x + 1, y - 2.5, x + 3, y - 1);
        ctx.stroke();
      }
    } else {
      ctx.fillStyle = '#8c7a5c';
      ctx.fillRect(this.cam - 5, -4, this.across + 10, 6);
      ctx.fillStyle = '#4f7a48';
      ctx.fillRect(this.cam - 5, -5, this.across + 10, 1.6);
    }
    if (this.train > 0) {
      const x = (1 - this.train / 7) * (W + 260) - 130;
      for (let i = 0; i < 5; i++) {
        ctx.fillStyle = i ? '#7b2f33' : '#1f3b34';
        ctx.fillRect(x - i * 23, -22, 21, 7);
        ctx.fillStyle = '#ffe28a';
        for (let j = 0; j < 4; j++) ctx.fillRect(x - i * 23 + 2 + j * 5, -20.500, 3, 2.500);
      }
      ctx.fillStyle = '#f0ede2';
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.arc(x + 15 - i * 7, -23 + Math.sin(time * 5 + i), 2 + i * 0.7, 0, 7);
        ctx.fill();
      }
    }
    this.drawHelpers(sim, time);
  }
  drawHelpers(sim, time) {
    const { ctx } = this;
    const W = sim.where.width;
    const drained = sim.phase !== 'play';
    const spots = [0.08, 0.93, 0.2, 0.82, 0.31, 0.6, 0.44, 0.7];
    let at = 0;
    const show = (kind, most) => {
      const n = Math.min(most, Math.ceil(sim.hands[kind] / 8));
      for (let i = 0; i < n; i++) {
        const x = W * spots[at++ % spots.length];
        const beat = Math.sin(time * (kind === 'nipper' ? 2.4 : 1.1) + at * 2);
        const s = kind === 'nipper' ? 0.42 : 0.55;
        ctx.save();
        ctx.translate(x, -4 - 10 * s + (kind === 'nipper' && sim.phase !== 'play' ? -Math.abs(beat) * 2 : 0));
        ctx.scale(s, s);
        drawArt(ctx, HAND_ART[kind]);
        ctx.restore();
        ctx.strokeStyle = '#3b2f22';
        ctx.lineWidth = 0.6;
        ctx.beginPath();
        ctx.moveTo(x + 2, -6);
        ctx.lineTo(x + 8, -12 + beat);
        ctx.stroke();
        if (!drained) {
          ctx.lineWidth = 0.25;
          ctx.beginPath();
          ctx.moveTo(x + 8, -12 + beat);
          ctx.lineTo(x + 8, 3 + beat);
          ctx.stroke();
        }
      }
    };
    show('nipper', 4);
    show('angler', 3);
    if (sim.hands.crane) {
      ctx.save();
      ctx.translate(W * 0.52, -14);
      drawArt(ctx, HAND_ART.crane);
      ctx.restore();
    }
    if (sim.hands.barge) {
      ctx.save();
      ctx.translate(W * 0.4, -6 + Math.sin(time) * 0.4);
      drawArt(ctx, HAND_ART.barge);
      ctx.restore();
    }
  }
  // A narrowboat going by, painted all over.
  drawBarge(x, level, time) {
    const { ctx } = this;
    ctx.save();
    ctx.translate(x, level + Math.sin(time * 1.3) * 0.5);
    ctx.lineWidth = 0.7;
    ctx.strokeStyle = LINE;
    const box = (c, bx, by, bw, bh) => {
      ctx.fillStyle = c;
      ctx.fillRect(bx, by, bw, bh);
      ctx.strokeRect(bx, by, bw, bh);
    };
    box('#b3261e', -30, -11, 44, 8);
    ctx.fillStyle = '#f4c93c';
    ctx.fillRect(-29, -10, 42, 0.9);
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.arc(-24 + i * 8, -6.500, 2, 0, 7);
      ctx.fillStyle = '#f6ecd2';
      ctx.fill();
      ctx.stroke();
    }
    box('#262b30', -14, -16, 2.500, 5);
    ctx.fillStyle = '#17463b';
    ctx.beginPath();
    ctx.moveTo(-36, -4);
    ctx.lineTo(30, -4);
    ctx.quadraticCurveTo(38, -5, 40, -8);
    ctx.quadraticCurveTo(37, 3, 30, 4);
    ctx.lineTo(-34, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e8b33a';
    ctx.fillRect(-34, -2.500, 64, 0.9);
    // Cargo.
    for (const [cx, k] of [[18, 'tin'], [23, 'boot'], [27, 'kettle']]) this.drawThing(k, cx, -6, 3, cx, false);
    ctx.restore();
  }
  // Your own boat, with the winch and the dog.
  drawPunt(sim, level, time) {
    const { ctx } = this;
    const x = this.boatX;
    const y = level + (sim.phase === 'play' ? this.swell(x, time) : -1);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(sim.phase === 'play' ? clamp((sim.magnet.x - x) * 0.006 + Math.sin(time * 1.1) * 0.015, -0.12, 0.12) : 0);
    if (sim.gear.dog) {
      const wag = sim.dogWorks ? Math.sin(time * 9) * 0.8 : Math.sin(time * 2) * 0.2;
      ctx.save();
      ctx.translate(-9, -6.500 + wag * 0.4);
      ctx.fillStyle = INKS.O;
      ctx.strokeStyle = LINE;
      ctx.lineWidth = 0.5;
      ctx.beginPath();
      ctx.ellipse(-2.500, 2.500, 3.500, 3, -0.4, 0, 7);
      ctx.fill();
      ctx.stroke();
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = INKS.O;
      ctx.beginPath();
      ctx.moveTo(-5.500, 2);
      ctx.quadraticCurveTo(-8, 0, -7.500 + wag, -2.500);
      ctx.stroke();
      ctx.scale(0.36, 0.36);
      drawArt(ctx, GEAR_ART.dog);
      ctx.restore();
    }
    ctx.lineWidth = 0.7;
    ctx.strokeStyle = LINE;
    ctx.fillStyle = '#b3261e';
    ctx.beginPath();
    ctx.moveTo(-17, -4);
    ctx.lineTo(17, -4);
    ctx.lineTo(13, 2.500);
    ctx.lineTo(-13, 2.500);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e8b33a';
    ctx.fillRect(-15.500, -2.800, 31, 0.9);
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(7, -4);
    ctx.lineTo(5, -14);
    ctx.lineTo(0, -15);
    ctx.stroke();
    ctx.strokeStyle = '#e8b33a';
    ctx.lineWidth = 1.1;
    ctx.stroke();
    ctx.restore();
    // The line, which reddens under strain.
    const m = sim.magnet;
    const hot = clamp(sim.strain, 0, 1);
    ctx.strokeStyle = `rgb(${240 - 10 * hot},${230 - 160 * hot},${200 - 150 * hot})`;
    ctx.lineWidth = 0.7 + hot * 0.3;
    const jig = hot * Math.sin(time * 90) * 0.8;
    ctx.beginPath();
    ctx.moveTo(x, y - 15);
    ctx.quadraticCurveTo((x + m.x) / 2 + jig, (y - 15 + m.y) / 2 + 2, m.x, m.y - 5);
    ctx.stroke();
  }
  // Rings of pull around the magnet.
  drawPull(sim, time) {
    const { ctx } = this;
    const m = sim.magnet;
    if (sim.phase !== 'play' || m.y < sim.surface) return;
    const r = MAGNET + sim.fx.reach;
    ctx.strokeStyle = '#ffeeb0';
    ctx.lineWidth = 0.5;
    for (let i = 0; i < 2; i++) {
      const t = (time * 0.7 + i / 2) % 1;
      ctx.globalAlpha = 0.28 * t;
      ctx.beginPath();
      ctx.arc(m.x, m.y + 1, r * (1.15 - t * 0.7), 0.15, Math.PI - 0.15);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    if (this.ring) {
      this.ring.t += this.dt;
      const t = this.ring.t;
      if (t > 1.7) this.ring = null;
      else {
        ctx.strokeStyle = '#a5e8ff';
        for (let i = 0; i < 3; i++) {
          const k = 1 - ((t * 1.6 + i / 3) % 1);
          ctx.globalAlpha = (1 - k) * 0.8;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(m.x, m.y, (MAGNET + sim.fx.reach * sim.fx.coilReach) * k, 0, 7);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }
    }
  }
  drawClump(sim, level, time) {
    const { ctx } = this;
    const m = sim.magnet;
    // The last to stick is drawn first, so that the magnet stays on top.
    for (let i = sim.stuck.length - 1; i >= 0; i--) {
      const it = sim.stuck[i];
      const fresh = Math.max(0, 1 - (sim.time - it.stuckAt) * 6);
      const jig = sim.strain * 0.5;
      this.drawThing(it.kind, it.x + Math.sin(time * 70 + i) * jig, it.y, it.r * (1 + fresh * 0.25), it.tilt + m.swing, it.shiny);
      if (it.shiny) this.twinkle(it.x, it.y, it.r, time);
      if (it.fuse > 0) {
        ctx.fillStyle = Math.sin(time * (4 + 40 / (it.fuse + 0.5))) > 0 ? '#ff5a3c' : '#fff3cf';
        ctx.beginPath();
        ctx.arc(it.x, it.y, 3.4, 0, 7);
        ctx.fill();
        this.text(Math.ceil(it.fuse), it.x, it.y + 1.500, 4.6, '#16211f', false);
      }
    }
    this.drawThing('magnet', m.x, m.y - 0.6, MAGNET * 0.98, m.swing, false);
  }
  drawPlug(sim, time) {
    const { ctx } = this;
    const { x } = sim.plug;
    if (sim.phase === 'mud') return;
    const y = sim.bed(x) + 2 - (sim.phase === 'drain' ? 60 : sim.plug.held * 7);
    ctx.save();
    ctx.translate(x, y);
    if (sim.canPull) {
      ctx.strokeStyle = '#ffd95a';
      ctx.lineWidth = 1;
      ctx.globalAlpha = 0.5 + 0.5 * Math.sin(time * 5);
      ctx.beginPath();
      ctx.arc(0, -7, 9 + Math.sin(time * 5), 0, 7);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    ctx.scale(1.15, 1.15);
    drawArt(ctx, this.plugArt ?? (this.plugArt = ['k|M-9-3L9-3L7 6L-7 6Z', 'R|M-10-5L10-5L10-2L-10-2Z', 'b1.8|o(0,-9,3)', 'i1.2|M0-6L0-5']));
    ctx.restore();
  }
  drawSwirl(sim, level, time) {
    const { ctx } = this;
    ctx.strokeStyle = 'rgba(235,255,250,.8)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 6; i++) {
      const y = level + i * 7;
      const r = 26 / (1 + i * 0.7);
      if (y > sim.where.depth) break;
      ctx.beginPath();
      ctx.ellipse(sim.plug.x + Math.sin(time * 5 + i) * 1.5, y, r, r * 0.25, 0, time * 9 + i, time * 9 + i + 4.5);
      ctx.stroke();
    }
  }
  drawPike(p, time) {
    const { ctx } = this;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(p.way, 1);
    ctx.rotate(Math.sin(time * 3) * 0.05);
    ctx.lineWidth = 0.6;
    ctx.strokeStyle = LINE;
    ctx.fillStyle = '#6f8a3a';
    ctx.beginPath();
    const tail = Math.sin(time * 7) * 2.5;
    ctx.moveTo(17, 0);
    ctx.quadraticCurveTo(6, -6, -10, -2);
    ctx.lineTo(-17, -6 + tail);
    ctx.lineTo(-14, tail * 0.5);
    ctx.lineTo(-17, 6 + tail);
    ctx.lineTo(-10, 2.500);
    ctx.quadraticCurveTo(6, 6, 16, 2);
    ctx.lineTo(9, 0.8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e8e2a0';
    for (let i = 0; i < 5; i++) ctx.fillRect(-7 + i * 3.4, -1.500 + (i % 2), 1.600, 1);
    ctx.beginPath();
    ctx.arc(8.500, -1.600, 1, 0, 7);
    ctx.fill();
    ctx.restore();
  }
  drawCurrent(left, right, depth, time) {
    const { ctx } = this;
    ctx.strokeStyle = 'rgba(230,255,245,.3)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    for (let i = 0; i < 14; i++) {
      const x = left + ((i * 37 + time * 60) % (right - left + 30)) - 15;
      const y = 8 + ((i * 29) % (depth - 14));
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + 7, y - 2, x + 14, y);
    }
    ctx.stroke();
  }
  // What was landed hops into the boat.
  drawFlying(sim, dt) {
    const bx = this.boatX - 2;
    for (const f of this.flying) {
      if ((f.wait -= dt) > 0) {
        this.drawThing(f.kind, f.x, f.y, f.r, f.tilt, f.shiny);
        continue;
      }
      if (!f.t) this.onTick?.();
      f.t += dt * 3.2;
      const t = Math.min(1, f.t);
      const x = f.x + (bx - f.x) * t;
      const y = f.y + (-6 - f.y) * t - Math.sin(t * Math.PI) * 13;
      this.drawThing(f.kind, x, y, Math.max(1.2, f.r * (1 - t * 0.65)), f.tilt + t * 5, f.shiny);
    }
    this.flying = this.flying.filter(f => f.t < 1);
  }
  drawBits(dt) {
    const { ctx } = this;
    for (const b of this.bits) {
      b.left -= dt;
      b.vx *= Math.exp(-dt * 2.5);
      b.vy = b.vy * Math.exp(-dt * 2.5) + 9 * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      ctx.globalAlpha = Math.max(0, b.left / b.life) * 0.85;
      ctx.fillStyle = b.colour;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.size, 0, 7);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    this.bits = this.bits.filter(b => b.left > 0);
  }
  text(text, x, y, size, colour, outline = true) {
    const { ctx } = this;
    ctx.font = `bold ${size}px Georgia, 'Times New Roman', serif`;
    ctx.textAlign = 'center';
    if (outline) {
      ctx.lineJoin = 'round';
      ctx.lineWidth = size * 0.28;
      ctx.strokeStyle = '#16211f';
      ctx.strokeText(text, x, y);
    }
    ctx.fillStyle = colour;
    ctx.fillText(text, x, y);
  }
  drawWords(dt, left, right) {
    const { ctx } = this;
    // Never too small to read on a phone.
    const least = (13 * this.dpr) / this.scale;
    for (const w of this.words) {
      w.left -= dt;
      w.y -= dt * 4;
      const size = Math.max(least, w.size) * Math.min(1, (w.life - w.left) * 7 + 0.4);
      ctx.globalAlpha = clamp(w.left * 2.5, 0, 1);
      ctx.font = `bold ${size}px Georgia, serif`;
      const half = ctx.measureText(w.text).width / 2 + 2;
      this.text(w.text, clamp(w.x, left + half, Math.max(left + half, right - half)), w.y, size, w.colour);
    }
    ctx.globalAlpha = 1;
    this.words = this.words.filter(w => w.left > 0);
  }
}
