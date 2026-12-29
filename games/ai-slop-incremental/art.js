// The pictures people post, and the hall full of racks. Reads the state and never changes it.

// ---------------------------------------------------------------- the slop

const INK = '#2a2230';
const SKIN = '#e8a98a';
// Every picture is drawn in a square of 200 by 200.
class Slop {
  constructor(who, what) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 280;
    this.canvas = canvas;
    const c = (this.c = canvas.getContext('2d'));
    c.scale(1.4, 1.4);
    c.lineJoin = c.lineCap = 'round';
    this.what = what;
    this.chance = dice(hash(`${who} ${what}`));
    this.scene();
    if (what === 'wings') this.wings();
    if (what === 'hands') for (let i = 0; i < 9; i++) this.hand(100 + Math.cos(i * 0.7 + 2.85) * 76, 104 + Math.sin(i * 0.7 + 2.85) * 74, i * 0.7 + 4.4, 5 + (i % 4), SKIN, 0.95);
    this[who]();
    // Nobody ever has five.
    if (what !== 'hands') {
      const skin = { granny: SKIN, boss: SKIN, shrimp: '#f08a6a', octopus: '#b76bd0', potato: '#c99a5b', pigeon: '#e58a7a', horse: '#8a5a3a', raccoon: '#4b4754' }[who];
      this.hand(38, 164, -0.5, 6, skin, 1);
      this.hand(163, 166, 0.45, 7, skin, 1);
    }
    if (what === 'bride') this.bride();
    if (what === 'cake') this.cake();
    // A flare, because there is always a flare.
    c.globalCompositeOperation = 'lighter';
    const g = c.createRadialGradient(168, 26, 0, 168, 26, 60);
    g.addColorStop(0, 'rgba(255,250,220,.75)');
    g.addColorStop(0.25, 'rgba(255,220,160,.25)');
    g.addColorStop(1, 'rgba(255,200,120,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 200, 200);
  }
  back(...stops) {
    const g = this.c.createLinearGradient(0, 0, 0, 200);
    stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s));
    this.c.fillStyle = g;
    this.c.fillRect(0, 0, 200, 200);
  }
  dot(x, y, r, colour, ry = r, turn = 0) {
    this.c.fillStyle = colour;
    this.c.beginPath();
    this.c.ellipse(x, y, r, ry, turn, 0, 7);
    this.c.fill();
  }
  line(colour, width, path) {
    this.c.strokeStyle = colour;
    this.c.lineWidth = width;
    this.c.stroke(new Path2D(path));
  }
  scene() {
    const { c, chance } = this;
    const any = n => chance.upTo(n);
    if (this.what === 'pasta') {
      this.back('#c8402f', '#8e2320');
      c.fillStyle = 'rgba(255,240,220,.35)';
      for (let i = 0; i < 10; i += 2) {
        c.fillRect(i * 20, 0, 20, 200);
        c.fillRect(0, i * 20, 200, 20);
      }
    } else if (this.what === 'wings') {
      this.back('#5aa7e8', '#f7e3b8');
      c.fillStyle = 'rgba(255,250,210,.4)';
      for (let i = 0; i < 9; i++) {
        c.beginPath();
        c.moveTo(168, 20);
        c.arc(168, 20, 260, i * 0.7, i * 0.7 + 0.28);
        c.fill();
      }
      for (let i = 0; i < 14; i++) this.dot(any(200), 168 + any(34), 22 + any(16), '#fff', 15);
    } else if (this.what === 'cake') {
      this.back('#6a3fa0', '#e58fb1');
      ['#ffd84d', '#4fd0c0', '#ff6b5e', '#8fd05a'].forEach((colour, i) => {
        const x = [18, 182, 44, 158][i];
        const y = [52, 60, 24, 22][i];
        this.line('#fff8', 1.5, `M${x} ${y + 18}q8 20 -4 50`);
        this.dot(x, y, 15, colour, 19);
        this.dot(x - 5, y - 7, 4, '#fff9', 6);
      });
    } else if (this.what === 'hands') {
      this.back('#0f6d72', '#7fd6b5');
    } else if (this.what === 'bride') {
      this.back('#ffd3dd', '#f59ab2');
      for (let i = 0; i < 26; i++) this.dot(any(200), any(200), 3 + any(5), i % 2 ? '#fff9' : '#e8557d88', 3 + any(3), any(6));
    } else if (this.what === 'tears') {
      this.back('#3b2a6b', '#e0567a', '#ffb347', '#ffe08a');
      this.dot(100, 150, 46, '#fff3b0');
      c.fillStyle = '#8c3a5f';
      c.fillRect(0, 158, 200, 42);
      for (let i = 0; i < 8; i++) this.dot(100 + (any(9) - 4) * 6, 164 + i * 5, 26 - i * 2, '#ffd98a88', 1.5);
    } else if (this.what === 'glass') {
      this.back('#1b2f55', '#4a86a8');
      for (let i = 0; i < 18; i++) this.dot(any(200), any(200), 8 + any(18), ['#ffd98a33', '#8ad8ff33', '#ff9ad533'][i % 3]);
    } else {
      this.back('#0a0c1e', '#1c2140');
      for (let i = 0; i < 40; i++) this.dot(any(200), any(140), 0.7 + any(3) / 3, '#fff');
      this.dot(36, 40, 21, '#3f86d8');
      this.dot(30, 36, 10, '#58b06a', 7, 0.6);
      this.dot(46, 48, 6, '#58b06a', 4);
      this.dot(100, 222, 150, '#b9bac4', 62);
      for (const [x, y, w] of [[30, 184, 12], [150, 178, 9], [178, 192, 13], [66, 194, 8]]) this.dot(x, y, w, '#8f909d', w / 3);
    }
  }
  // Fills a shape with whatever this one is made of.
  body(path, colour) {
    const { c } = this;
    const p = typeof path === 'string' ? new Path2D(path) : path;
    if (this.what === 'glass') {
      c.fillStyle = 'rgba(190,230,250,.4)';
      c.fill(p);
      c.strokeStyle = 'rgba(255,255,255,.85)';
      c.lineWidth = 2.5;
      c.stroke(p);
      c.save();
      c.clip(p);
      c.rotate(-0.5);
      c.fillStyle = 'rgba(255,255,255,.35)';
      for (let i = -3; i < 6; i++) c.fillRect(i * 46, -60, 9, 360);
      c.restore();
      return;
    }
    if (this.what === 'pasta') {
      c.fillStyle = '#c98a2c';
      c.fill(p);
      c.save();
      c.clip(p);
      for (let i = 0; i < 130; i++) {
        const x = this.chance.upTo(210) - 5;
        const y = this.chance.upTo(210) - 5;
        const bend = this.chance.upTo(50) - 25;
        this.line(['#f4d27a', '#e8bb55', '#f9e2a0'][i % 3], 4.5, `M${x} ${y}q${bend} 12 ${bend / 2} 26t${-bend} 22`);
      }
      c.restore();
      return;
    }
    c.fillStyle = colour;
    c.fill(p);
    // A darker edge on one side makes it look airbrushed.
    c.save();
    c.clip(p);
    const g = c.createRadialGradient(80, 70, 30, 100, 105, 105);
    g.addColorStop(0, 'rgba(255,255,255,.3)');
    g.addColorStop(0.5, 'rgba(255,255,255,0)');
    g.addColorStop(1, 'rgba(30,10,40,.45)');
    c.fillStyle = g;
    c.fillRect(0, 0, 200, 200);
    c.restore();
  }
  // Large, wet and not quite the same size.
  eyes(x, y, apart, r) {
    for (const s of [-1, 1]) {
      const size = r * (s < 0 ? 1 : 1.18);
      const ex = x + s * apart;
      this.dot(ex, y, size, '#fff');
      this.dot(ex + s * 0.8, y + 1, size * 0.72, '#4a78b8');
      this.dot(ex + s * 0.8, y + 1, size * 0.44, '#120c1a');
      this.dot(ex - size * 0.25, y - size * 0.3, size * 0.26, '#fff');
      if (this.what === 'tears') {
        this.line('#8fd4ff', size * 0.55, `M${ex} ${y + size}q${s * 6} 16 ${s * 3} 34`);
        this.dot(ex + s * 3, y + size + 38, size * 0.55, '#c8ecff', size * 0.75);
      }
    }
  }
  smile(x, y, w) {
    const { c } = this;
    if (this.what === 'tears') return this.line(INK, 3, `M${x - w} ${y + 6}q${w} -${w} ${w * 2} 0`);
    c.fillStyle = '#fff';
    const mouth = new Path2D(`M${x - w} ${y}q${w} ${w * 0.5} ${w * 2} 0q-${w * 0.2} ${w * 1.2} -${w} ${w * 1.2}t-${w} -${w * 1.2}z`);
    c.fill(mouth);
    c.save();
    c.clip(mouth);
    // Too many teeth.
    for (let i = -w; i <= w; i += 3.6) this.line('#b9a9a4', 0.8, `M${x + i} ${y - 4}v30`);
    c.restore();
    this.c.strokeStyle = INK;
    this.c.lineWidth = 2;
    this.c.stroke(mouth);
  }
  hand(x, y, turn, fingers, colour, size) {
    const { c } = this;
    c.save();
    c.translate(x, y);
    c.rotate(turn);
    c.scale(size, size);
    const glass = this.what === 'glass';
    const paint = glass ? 'rgba(200,235,250,.6)' : this.what === 'pasta' ? '#f0cb70' : colour;
    for (const [edge, wide] of [[INK, 9.5], [paint, 7]]) {
      if (glass && edge === INK) continue;
      this.line(edge, wide + 5, 'M0 8v44');
      for (let i = 0; i < fingers; i++) {
        const a = (i / (fingers - 1) - 0.5) * 2.1;
        this.line(edge, wide - 1, `M${Math.sin(a) * 6} 0L${Math.sin(a) * 23} ${-Math.cos(a) * (20 + (i % 3) * 4)}`);
      }
      this.dot(0, 3, wide + 4.5, edge);
    }
    c.restore();
  }
  wings() {
    for (const s of [-1, 1]) for (let i = 0; i < 8; i++) {
      const a = -0.95 + i * 0.27;
      const long = 82 - i * 5;
      const x = 100 + s * (24 + Math.cos(a) * long * 0.55);
      const y = 104 + Math.sin(a) * long * 0.7;
      this.dot(x, y, long * 0.5, '#cfd9ea', 10, s * a);
      this.dot(x, y - 2, long * 0.48, '#ffffff', 8, s * a);
    }
    this.line('#ffe27a', 6, 'M66 24a34 9 0 1 0 68 0a34 9 0 1 0 -68 0');
  }
  bride() {
    const { c } = this;
    c.fillStyle = 'rgba(255,255,255,.55)';
    c.fill(new Path2D('M100 18C46 18 34 90 22 176q18 -12 34 -4C54 110 62 62 100 50c38 12 46 60 44 122q16 -8 34 4C166 90 154 18 100 18z'));
    for (let i = 0; i < 9; i++) this.dot(64 + i * 9, 40 - Math.sin((i / 8) * Math.PI) * 15, 6, i % 2 ? '#fff' : '#ff8fae');
    for (let i = 0; i < 12; i++) this.dot(100 + Math.cos(i * 2.4) * (4 + i * 1.7), 168 + Math.sin(i * 2.4) * (3 + i), 8, ['#fff', '#f0476f', '#ffd0dc'][i % 3]);
    this.dot(100, 168, 5, '#ffd84d');
  }
  cake() {
    const { c } = this;
    c.fillStyle = '#fff4e2';
    c.fillRect(56, 158, 88, 42);
    c.fillStyle = '#f2799c';
    c.fill(new Path2D('M54 152h92v12q-6 12 -12 0q-6 10 -12 0q-6 14 -12 0q-6 10 -12 0q-6 14 -12 0q-6 10 -12 0q-6 12 -12 0q-4 8 -8 0z'));
    for (let i = 0; i < 6; i++) {
      this.line(i % 2 ? '#4fd0c0' : '#ffd84d', 4, `M${64 + i * 14.5} 152v-15`);
      this.dot(64 + i * 14.5, 132, 3.5, '#ff9a2e', 6);
    }
    c.fillStyle = '#7b2d52';
    c.font = 'bold 13px Georgia, serif';
    c.textAlign = 'center';
    c.fillText('HAPY BRITHY', 100, 188);
  }

  // ------------------------------------------------ who it is

  raccoon() {
    this.body('M58 200q-4 -62 42 -62t42 62z', '#77727f');
    for (const s of [-1, 1]) this.body(`M${100 + s * 26} 62l${s * 26} -34q14 26 -2 52z`, '#5d5866');
    this.body('M100 44c44 0 58 28 58 52s-30 52 -58 52s-58 -28 -58 -52s14 -52 58 -52z', '#8f8a98');
    if (this.what !== 'glass' && this.what !== 'pasta') {
      this.dot(68, 98, 27, '#37333f', 18, -0.4);
      this.dot(132, 98, 27, '#37333f', 18, 0.4);
      this.dot(100, 124, 22, '#e9e4ea', 17);
    }
    this.eyes(100, 95, 28, 13);
    this.dot(100, 115, 8, INK, 6);
    this.smile(100, 127, 13);
  }
  shrimp() {
    this.line('#c94f3a', 3, 'M112 44q40 -40 72 -22M106 42q14 -40 52 -40');
    for (let i = 9; i >= 0; i--) {
      const a = -1.9 + i * 0.42;
      const x = 104 - Math.cos(a) * -34;
      const y = 104 + Math.sin(a) * 52;
      const r = 33 - i * 1.9;
      this.line('#d9674f', 4, `M${x - 12} ${y + 4}l-22 14`);
      const p = new Path2D();
      p.ellipse(x, y, r, r * 0.86, a, 0, 7);
      this.body(p, i % 2 ? '#ff9d7c' : '#f47f5f');
    }
    this.body('M88 172l-34 8l12 -20l-16 -14l38 6z', '#e5603f');
    this.body('M92 30c34 -6 54 18 48 42s-46 32 -66 12s-14 -50 18 -54z', '#ff8c6b');
    this.eyes(104, 58, 19, 12);
    this.smile(102, 76, 13);
  }
  granny() {
    this.body('M40 200q0 -56 60 -56t60 56z', '#7d5aa8');
    this.dot(100, 27, 23, '#d9d9e2');
    this.body('M100 36c40 0 54 26 54 56s-14 40 -54 40s-54 -10 -54 -40s14 -56 54 -56z', '#d9d9e2');
    this.body('M100 52c30 0 42 20 42 44s-18 54 -42 54s-42 -30 -42 -54s12 -44 42 -44z', SKIN);
    this.dot(72, 118, 9, '#f0716c66');
    this.dot(128, 118, 9, '#f0716c66');
    this.eyes(100, 94, 20, 11);
    this.line('#c9a227', 3, 'M62 94a18 17 0 1 0 36 0a18 17 0 1 0 -36 0M102 94a19 17 0 1 0 38 0a19 17 0 1 0 -38 0');
    this.line('#b9765c', 1.8, 'M70 74q10 -6 20 0M110 72q10 -5 20 2M82 142q18 8 36 0');
    this.line('#b9765c', 3, 'M100 102q-7 12 2 13');
    this.smile(100, 125, 16);
  }
  horse() {
    this.body('M52 200q2 -80 54 -88t48 88z', '#8a5a3a');
    this.line('#3d2618', 16, 'M118 32q34 30 30 104');
    for (const s of [-1, 1]) this.body(`M${100 + s * 20} 44l${s * 16} -34q14 22 0 46z`, '#7a4d30');
    this.body('M100 34c30 0 40 20 36 50s-6 74 -36 74s-32 -44 -36 -74s6 -50 36 -50z', '#a56d47');
    this.body('M100 120c22 0 32 10 32 24s-14 24 -32 24s-32 -10 -32 -24s10 -24 32 -24z', '#d9b093');
    this.line('#3d2618', 11, 'M92 22q14 14 4 34M104 20q10 18 6 30');
    this.eyes(100, 78, 26, 12);
    this.dot(88, 134, 4, INK, 6);
    this.dot(113, 134, 5, INK, 7);
    this.smile(100, 144, 19);
  }
  pigeon() {
    this.line('#e58a7a', 6, 'M84 170v30m-10 0h20M116 170v30m-10 0h22');
    this.body('M100 74c44 0 56 36 50 66s-28 42 -50 42s-46 -12 -50 -42s6 -66 50 -66z', '#8d96ad');
    if (this.what !== 'glass' && this.what !== 'pasta') {
      this.dot(100, 100, 32, '#4fa58a', 13);
      this.dot(100, 108, 30, '#9a62b0', 9);
    }
    for (const s of [-1, 1]) this.body(`M${100 + s * 40} 100q${s * 26} 30 ${s * 6} 70q${-s * 24} -20 ${-s * 6} -70z`, '#717a92');
    this.body('M100 26c26 0 36 16 36 34s-14 36 -36 36s-36 -18 -36 -36s10 -34 36 -34z', '#6f7f9c');
    this.eyes(100, 56, 19, 11);
    this.body('M86 70h28l-13 24z', '#f0b24a');
    this.line(INK, 2, 'M88 76q12 5 24 0');
  }
  boss() {
    this.body('M34 200q4 -54 66 -54t66 54z', '#2c3550');
    this.c.fillStyle = '#fff';
    this.c.fill(new Path2D('M80 146l20 54l20 -54z'));
    this.c.fillStyle = '#c8322f';
    this.c.fill(new Path2D('M93 152h14l-3 10l7 38h-22l7 -38z'));
    this.body('M100 40c32 0 42 22 42 50s-16 64 -42 64s-42 -36 -42 -64s10 -50 42 -50z', '#dca183');
    this.body('M56 84q-8 -52 40 -54q50 -4 48 52q-8 -24 -26 -26q-36 8 -50 -2q-10 8 -12 30z', '#4a3226');
    this.eyes(100, 90, 20, 11);
    this.line('#4a3226', 5, 'M68 72q12 -6 22 0M110 70q12 -5 24 3');
    this.line('#a86a50', 3, 'M100 96q-8 14 3 15');
    this.smile(100, 122, 20);
  }
  potato() {
    this.body('M96 26c44 -6 66 34 60 78s-20 82 -62 80s-58 -40 -54 -84s16 -68 56 -74z', '#c99a5b');
    if (this.what !== 'glass' && this.what !== 'pasta') for (const [x, y, r] of [[66, 66, 4], [136, 76, 5], [128, 150, 5], [70, 146, 4], [106, 44, 3], [92, 168, 4], [146, 118, 3]]) this.dot(x, y, r, '#8d6533', r * 0.6, 0.4);
    this.eyes(98, 88, 24, 14);
    this.smile(98, 116, 20);
  }
  octopus() {
    for (let i = 0; i < 8; i++) {
      const x = 44 + i * 16;
      const s = i < 4 ? -1 : 1;
      const wide = 15 - Math.abs(i - 3.5);
      const path = `M${100 + (i - 3.5) * 12} 130q${(i - 3.5) * 5} 26 ${(x - 100) * 0.35} 42t${s * 16} 22`;
      this.line(INK, wide + 3, path);
      this.line(this.what === 'glass' ? '#a9d4ea' : this.what === 'pasta' ? '#eec869' : i % 2 ? '#a553c0' : '#b96ed2', wide, path);
    }
    this.body('M100 20c46 0 62 34 56 66s-22 56 -56 56s-50 -24 -56 -56s10 -66 56 -66z', '#b76bd0');
    this.eyes(100, 88, 24, 14);
    this.smile(100, 112, 16);
  }
}
const pictures = {};
const pictureOf = ({ who, what }) => (pictures[`${who} ${what}`] ??= new Slop(who, what).canvas.toDataURL());

// ---------------------------------------------------------------- the hall

const LIGHT = { laptop: '#7f8a94', gamer: '#ff5fa8', frugal: '#59d6c8', slab: '#c8f03c', toaster: '#ff9a3c', monk: '#f5e6a8', furnace: '#ff4f2e', jar: '#c79bff' };
const ROOMS = {
  garage: { wall: '#d8d2c2', floor: '#a9a294' },
  mall: { wall: '#e6c9d2', floor: '#b7a7b8' },
  lake: { wall: '#2f7f95', floor: '#3d6b5f' },
  desert: { wall: '#f6c98a', floor: '#d99b5c' },
  school: { wall: '#cfe0cf', floor: '#a88f73' },
  moon: { wall: '#14162b', floor: '#9b9ca8' },
};
class Hall {
  constructor(canvas) {
    this.canvas = canvas;
    this.c = canvas.getContext('2d');
    this.calm = false;
    this.dim = 0;
  }
  draw(sim, dt, clock) {
    const { canvas, c } = this;
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    const scale = Math.min(2, devicePixelRatio || 1);
    if (canvas.width !== Math.round(w * scale) || canvas.height !== Math.round(h * scale)) {
      canvas.width = Math.round(w * scale);
      canvas.height = Math.round(h * scale);
    }
    c.setTransform(scale, 0, 0, scale, 0, 0);
    const t = this.calm ? 0 : clock;
    const ground = h * 0.7;
    this.room(sim, w, h, ground, t);
    const brown = sim.now.run < 0.97;
    this.dim += ((brown ? 0.3 : 0) - this.dim) * Math.min(1, dt * 4);
    this.racks(sim, w, h, ground, t);
    if (sim.now.smoke > 0.01) this.smoke(sim.now.smoke, w, h, t);
    if (this.dim > 0.01) {
      c.fillStyle = `rgba(20,12,8,${this.dim + (this.calm ? 0 : 0.1 * Math.sin(clock * 23) * Math.sin(clock * 7))})`;
      c.fillRect(0, 0, w, h);
    }
  }
  room(sim, w, h, ground, t) {
    const { c } = this;
    const room = ROOMS[sim.site];
    const box = (x, y, bw, bh, colour) => {
      c.fillStyle = colour;
      c.fillRect(x, y, bw, bh);
    };
    const dot = (x, y, r, colour, ry = r) => {
      c.fillStyle = colour;
      c.beginPath();
      c.ellipse(x, y, r, ry, 0, 0, 7);
      c.fill();
    };
    box(0, 0, w, ground, room.wall);
    box(0, ground, w, h - ground, room.floor);
    if (sim.site === 'garage') {
      for (let y = 8; y < ground; y += 22) box(0, y, w, 2, '#c3bba8');
      for (let i = 0; i < 6; i++) {
        box(30 + i * 34, ground * 0.2, 5, 34, '#8d6b4a');
        box(24 + i * 34, ground * 0.2 + 30, 17, 9, ['#7c8791', '#b3402f', '#4d7a4a'][i % 3]);
      }
    } else if (sim.site === 'mall') {
      for (let x = 10; x < w; x += 130) {
        box(x, ground * 0.24, 112, ground * 0.76, '#a58fa6');
        for (let y = ground * 0.4; y < ground; y += 9) box(x + 5, y, 102, 3, '#8d7790');
        box(x, ground * 0.14, 112, 16, ['#d8517a', '#4d9fa3', '#d99a34'][(x / 130) % 3 | 0]);
      }
    } else if (sim.site === 'lake') {
      for (let i = 0; i < 7; i++) {
        const x = ((i * 173 + t * (10 + i * 3)) % (w + 80)) - 40;
        const y = 16 + ((i * 47) % (ground - 30));
        dot(x, y, 13, '#f2a65a', 6);
        c.fillStyle = '#f2a65a';
        c.fill(new Path2D(`M${x - 10} ${y}l-11 -7v14z`));
        dot(x + 7, y - 1, 1.5, '#122');
      }
      for (let i = 0; i < 12; i++) dot((i * 97) % w, ground - ((t * 26 + i * 53) % ground), 2 + (i % 3), '#ffffff55');
    } else if (sim.site === 'desert') {
      dot(w * 0.78, ground * 0.32, 26, '#fff0b8');
      for (let i = 0; i < 4; i++) dot(w * (i * 0.33), ground + 8, w * 0.24, i % 2 ? '#e7ae6b' : '#eab876', 44);
      for (let x = 30; x < w; x += 190) {
        box(x, ground - 48, 9, 50, '#5c8a4f');
        box(x - 12, ground - 36, 7, 17, '#5c8a4f');
        box(x - 12, ground - 24, 14, 6, '#5c8a4f');
      }
    } else if (sim.site === 'school') {
      const ids = Object.keys(LIGHT);
      for (let x = 24, i = 0; x < w; x += 92, i++) {
        box(x, ground * 0.18, 62, 48, '#8a6a48');
        box(x + 4, ground * 0.18 + 4, 54, 40, '#fbf6ea');
        dot(x + 20 + ((i * 13) % 20), ground * 0.18 + 22, 9, LIGHT[ids[i % ids.length]], 12);
      }
    } else {
      for (let i = 0; i < 60; i++) box((i * 137) % w, (i * 61) % ground, 1.6, 1.6, '#fff');
      dot(w * 0.8, ground * 0.32, 20, '#4b8fe0');
      dot(w * 0.8 - 5, ground * 0.32 - 4, 8, '#66b877', 6);
      for (let i = 0; i < 8; i++) dot((i * 151) % w, ground + 10 + ((i * 17) % 26), 16, '#81828f', 4);
    }
  }
  racks(sim, w, h, ground, t) {
    const { c } = this;
    // Best chips first. With more racks than fit, each one drawn stands for several.
    const chips = [];
    for (const k of Object.keys(CHIPS).reverse()) for (let i = 0; i < sim.chips[k]; i++) chips.push(k);
    const tall = Math.min(h * 0.66, 150);
    const wide = tall * 0.42;
    const most = Math.max(2, Math.floor((w - 20) / (wide + 6)));
    const shown = Math.min(sim.racks, most);
    const each = sim.racks / shown;
    const speed = (sim.clock / 100) * sim.now.run;
    const y = h - tall - h * 0.07;
    for (let r = 0; r < shown; r++) {
      const x = 12 + r * (wide + 6);
      c.fillStyle = 'rgba(20,16,30,.3)';
      c.fillRect(x + 5, h - h * 0.075, wide, 6);
      c.fillStyle = '#23222b';
      c.fillRect(x, y, wide, tall);
      c.fillStyle = '#3c3b47';
      c.fillRect(x, y, wide, 5);
      c.fillRect(x, y, 3, tall);
      const slot = (tall - 16) / SLOTS;
      for (let i = 0; i < SLOTS; i++) {
        const k = chips[Math.floor(r * each) * SLOTS + i];
        const sy = y + 10 + i * slot;
        c.fillStyle = k ? '#4a4957' : '#17161d';
        c.fillRect(x + 7, sy, wide - 12, slot - 3);
        if (!k) continue;
        c.fillStyle = LIGHT[k];
        c.fillRect(x + 7, sy, 4, slot - 3);
        for (let l = 0; l < 4; l++) {
          // Every light blinks at its own pace, faster with the clock.
          const on = Math.sin(t * speed * (5 + ((r * 7 + i * 5 + l * 11) % 9)) + r * 3 + i * 2 + l) > -0.2;
          c.globalAlpha = on ? 1 : 0.22;
          c.fillRect(x + 15 + (l * (wide - 24)) / 4, sy + (slot - 3) / 2 - 2, (wide - 24) / 4 - 3, 4);
        }
        c.globalAlpha = 1;
      }
    }
    // A fan for every sort of cooling.
    const fans = Object.values(sim.cool).filter(n => n).length;
    for (let i = 0; i < fans; i++) {
      const fx = 30 + i * 46;
      const fy = Math.min(24, y - 6);
      if (fy < 14) break;
      c.fillStyle = '#23222b';
      c.beginPath();
      c.arc(fx, fy, 14, 0, 7);
      c.fill();
      c.strokeStyle = '#9fd4e8';
      c.lineWidth = 5;
      for (let b = 0; b < 3; b++) {
        const a = t * 9 * Math.max(0.2, sim.now.run) + (b * Math.PI * 2) / 3 + i;
        c.beginPath();
        c.moveTo(fx, fy);
        c.lineTo(fx + Math.cos(a) * 10, fy + Math.sin(a) * 10);
        c.stroke();
      }
    }
  }
  smoke(amount, w, h, t) {
    const { c } = this;
    const n = Math.ceil(amount * 40);
    c.fillStyle = 'rgba(70,62,58,.1)';
    for (let i = 0; i < n; i++) {
      const rise = (t * 0.07 + i * 0.37) % 1;
      c.beginPath();
      c.arc(w * ((i * 0.618) % 1) + Math.sin(t * 0.6 + i) * 14, h * 0.5 * (1 - rise), 16 + rise * 30, 0, 7);
      c.fill();
    }
  }
}
