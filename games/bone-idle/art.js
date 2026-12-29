// The bones, the beasts made of them, the workbench and the gallery. Reads the state and never changes it.

const INK = '#10242c';
const IVORY = '#fff3d6';
const SHADE = '#e3cfa2';
const STEEL = '#c9d6dc';
const RED = '#ff5a43';
const YELLOW = '#ffcb3d';

// ---------------------------------------------------------------- one bone
// Heads look left, limbs hang down and tails point right, each from its joint at 0,0. All are 50 to 80 long.

class Pen {
  constructor(c) {
    this.c = c;
    c.lineJoin = c.lineCap = 'round';
  }
  shape(path, fill = IVORY, width = 3) {
    const { c } = this;
    const p = new Path2D(path);
    c.strokeStyle = INK;
    c.lineWidth = width * 2;
    c.stroke(p);
    c.fillStyle = fill;
    c.fill(p);
  }
  // A line with a dark edge. Draws the whole edge first, so that joints look whole.
  line(path, width, colour = IVORY, edge = 3) {
    const { c } = this;
    const p = new Path2D(path);
    c.strokeStyle = INK;
    c.lineWidth = width + edge * 2;
    c.stroke(p);
    c.strokeStyle = colour;
    c.lineWidth = width;
    c.stroke(p);
  }
  mark(path, width = 2.5, colour = INK) {
    const { c } = this;
    c.strokeStyle = colour;
    c.lineWidth = width;
    c.stroke(new Path2D(path));
  }
  dot(x, y, r, colour = INK, ry = r) {
    const { c } = this;
    c.fillStyle = colour;
    c.beginPath();
    c.ellipse(x, y, r, ry, 0, 0, 7);
    c.fill();
  }
  ball(x, y, r, colour = IVORY) {
    this.dot(x, y, r + 3);
    this.dot(x, y, r, colour);
  }
  // A bone with a knob at each end.
  bone(x1, y1, x2, y2, w = 8) {
    const a = Math.atan2(y2 - y1, x2 - x1) + Math.PI / 2;
    const [dx, dy] = [Math.cos(a) * w * 0.45, Math.sin(a) * w * 0.45];
    const ends = [[x1 + dx, y1 + dy], [x1 - dx, y1 - dy], [x2 + dx, y2 + dy], [x2 - dx, y2 - dy]];
    for (const [x, y] of ends) this.dot(x, y, w * 0.62 + 3);
    this.line(`M${x1} ${y1}L${x2} ${y2}`, w);
    for (const [x, y] of ends) this.dot(x, y, w * 0.62, IVORY);
  }
  eye(x, y, r) {
    this.dot(x, y, r);
    this.dot(x - r * 0.3, y - r * 0.3, r * 0.28, '#fff');
  }
}

const DRAW = {
  'duck head'(p) {
    p.shape('M-34 -14Q-52 -8 -66 -10Q-70 -2 -60 2Q-44 8 -26 4z', '#ffab3d');
    p.mark('M-62 -3Q-46 0 -34 -3', 2);
    p.shape('M2 -2C4 -30 -34 -38 -38 -14C-38 2 -20 8 2 6z');
    p.eye(-21, -15, 6);
  },
  'cow head'(p) {
    p.line('M-12 -20Q-4 -34 -14 -46', 7, SHADE);
    p.line('M-22 -20Q-38 -28 -34 -46', 7, SHADE);
    p.shape('M2 -8Q-6 -26 -28 -22L-62 0Q-70 8 -62 14Q-54 18 -44 12L-14 10Q2 8 2 -8z');
    p.eye(-24, -9, 6);
    p.dot(-59, 6, 3);
    p.mark('M-46 11Q-40 4 -52 2', 2);
  },
  'fish head'(p) {
    p.shape('M2 -22Q-34 -30 -62 -6L-42 0L-58 12Q-30 26 2 16Q-8 -2 2 -22z');
    p.eye(-26, -9, 8);
    p.mark('M-6 -14Q-14 -2 -6 10', 2);
    p.mark('M-54 -5l3 4M-48 -4l3 3M-52 9l2 -4', 2);
  },
  'kitchen head'(p) {
    p.line('M-2 -16C20 -18 18 12 -2 8', 5, '#4f9fe0');
    p.shape('M-44 -4Q-58 -6 -62 -24L-72 -22Q-66 10 -42 12z', '#4f9fe0');
    p.shape('M-50 -4C-50 -30 2 -30 2 -4C2 20 -10 20 -24 20C-38 20 -50 20 -50 -4z', '#4f9fe0');
    p.shape('M-40 -23Q-24 -36 -8 -23z', '#8cc6f2');
    p.ball(-24, -35, 4, YELLOW);
    p.dot(-32, -6, 4, '#fff');
    p.dot(-16, 2, 4, '#fff');
    p.dot(-34, 10, 3, '#fff');
  },
  'lizard head'(p) {
    p.shape('M0 2L-58 20Q-64 14 -58 10L-10 -8z', SHADE);
    p.mark('M-52 13l2 -7l5 5l2 -7l5 5l2 -7l5 5', 2.5, '#fff');
    p.shape('M4 -6Q-4 -34 -32 -30L-62 -22Q-72 -16 -66 -6L-20 -8L4 4z');
    p.mark('M-62 -6l3 7l4 -8l3 8l4 -8l3 7l4 -7l3 7l4 -7', 2.5, '#fff');
    p.eye(-26, -20, 5.5);
    p.dot(-58, -15, 2.5);
  },
  'bat head'(p) {
    p.shape('M-34 -14L-42 -48L-22 -24z', '#a78bd0');
    p.shape('M-10 -20L4 -46L6 -8z', '#a78bd0');
    p.shape('M4 -4C4 -30 -40 -32 -42 -8C-44 4 -30 12 -18 12C-6 12 4 8 4 -4z');
    p.eye(-28, -10, 6);
    p.eye(-10, -11, 5);
    p.shape('M-32 9l3 10l4 -9zM-18 11l3 10l4 -10z', '#fff', 2);
  },
  'bicycle head'(p) {
    p.line('M0 4L-26 -14', 7, RED);
    p.line('M-18 -36Q-30 -30 -26 -14Q-34 -4 -58 -8', 6, STEEL);
    p.line('M-22 -37L-4 -40', 9, INK, 0);
    p.line('M-54 -8L-68 -14', 9, INK, 0);
    p.ball(-36, -20, 8, YELLOW);
    p.dot(-39, -23, 2.5, '#fff');
  },
  'mammoth head'(p) {
    p.shape('M6 6C10 -40 -36 -50 -44 -18Q-48 0 -40 16L-22 18L-12 8z');
    p.eye(-27, -10, 7);
    p.line('M-22 12C-20 40 -58 44 -66 14', 9, '#fff');
    p.line('M-38 12C-40 34 -66 32 -72 6', 9, '#fff');
  },

  'duck limb'(p) {
    p.bone(0, 0, 4, 28, 7);
    p.bone(4, 28, 0, 58, 6);
    p.shape('M4 56L-28 72L-12 70L-2 74L12 70z', '#ffab3d');
    p.mark('M0 60L-14 70M2 60L0 72', 2);
  },
  'cow limb'(p) {
    p.bone(0, 0, 8, 32, 9);
    p.bone(8, 32, 0, 60, 8);
    p.shape('M-8 58L8 58L10 74L-12 74z', '#5b4a52');
    p.mark('M-1 61V73', 2, IVORY);
  },
  'fish limb'(p) {
    p.shape('M0 -4Q-30 16 -30 48L-18 38L-12 54L-2 40L10 52Q14 20 0 -4z', '#7fd1c4');
    p.mark('M-2 4L-24 38M-1 4L-11 44M1 4L6 42', 2);
  },
  'kitchen limb'(p) {
    p.line('M0 0L2 40', 7, STEEL);
    p.shape('M-13 40Q2 34 17 40L17 72L12 72L11 52L6 52L5 74L-1 74L-2 52L-7 52L-8 72L-13 72z', STEEL);
  },
  'lizard limb'(p) {
    p.bone(0, 0, 18, 28, 11);
    p.bone(18, 28, 0, 58, 9);
    p.shape('M6 56Q-16 54 -26 72L-14 68L-10 76L0 68L8 76L12 60z');
  },
  'bat limb'(p) {
    p.shape('M0 0L-14 -34L-52 -66Q-44 -42 -56 -30Q-34 -30 -36 -12Q-18 -18 0 0z', '#a78bd0');
    p.shape('M0 0L-14 -34L16 -76Q12 -54 30 -46Q16 -36 24 -20Q8 -16 0 0z', '#a78bd0');
    p.line('M0 0L-14 -34L-52 -66', 5);
    p.line('M-14 -34L16 -76', 5);
    p.line('M-14 -34L-34 -14M-12 -34L22 -22', 3, IVORY, 2);
  },
  'bicycle limb'(p) {
    p.line('M0 0L0 48', 7, RED);
    p.c.save();
    p.c.translate(0, 50);
    p.mark('M24 0A24 24 0 1 1 -24 0A24 24 0 1 1 24 0', 7);
    p.mark('M-22 0H22M0 -22V22M-15 -15L15 15M-15 15L15 -15', 2, STEEL);
    p.mark('M-22 0H22M0 -22V22M-15 -15L15 15M-15 15L15 -15', 1, INK);
    p.c.restore();
    p.ball(0, 50, 4, RED);
  },
  'mammoth limb'(p) {
    p.shape('M-13 0Q-8 34 -15 62Q-20 76 -8 75H14Q24 74 16 60Q10 32 14 0Q0 -10 -13 0z');
    p.mark('M-10 74V67M0 75V67M9 74V67', 2.5);
  },

  'duck tail'(p) {
    p.line('M0 0L20 -4', 8);
    p.line('M20 -4Q36 -10 40 -30M20 -4Q42 -8 54 -22M20 -4Q42 -2 58 -8', 7);
  },
  'cow tail'(p) {
    p.line('M0 0Q34 -10 40 18T50 48', 5);
    p.shape('M48 42Q36 56 44 72Q50 66 54 74Q64 60 54 42z', '#8a5a3a');
  },
  'fish tail'(p) {
    p.line('M0 0L44 0', 6);
    p.line('M12 -11V11M24 -9V9M35 -7V7', 4);
    p.shape('M42 0Q58 -8 70 -28Q64 0 72 26Q58 8 42 0z', '#7fd1c4');
    p.mark('M52 -3L63 -14M52 3L64 14', 2);
  },
  'kitchen tail'(p) {
    p.line('M0 0Q30 8 54 -14', 7, STEEL);
    p.shape('M40 -34Q44 -10 62 -12Q80 -16 76 -40z', STEEL);
    p.shape('M42 -34Q60 -44 76 -39Q60 -28 42 -34z', RED, 2);
  },
  'lizard tail'(p) {
    const at = i => [i * 8.5, 10 * Math.sin(i * 0.55) - i * 1.1];
    p.line(`M${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => at(i).join(' ')).join('L')}`, 4);
    for (let i = 9; i >= 0; i--) p.ball(...at(i), 7 - i * 0.55);
  },
  'bat tail'(p) {
    p.shape('M0 -8L34 10L22 14L24 24L10 16L0 10z', '#a78bd0');
    p.line('M0 0L42 14', 4);
    p.shape('M38 4L56 20L36 22z', IVORY);
  },
  'bicycle tail'(p) {
    for (let i = 0; i < 7; i++) {
      p.c.save();
      p.c.translate(4 + i * 10.5, 9 * Math.sin(i * 0.9));
      p.c.rotate(0.6 * Math.cos(i * 0.9));
      p.line('M-4 0H4', 6, i % 2 ? STEEL : '#8ea2ac');
      p.dot(-3, 0, 1.6);
      p.dot(3, 0, 1.6);
      p.c.restore();
    }
  },
  'mammoth tail'(p) {
    p.shape('M-10 -20Q26 -36 34 -6Q38 22 12 26Q-6 24 -10 10z');
    p.dot(12, 2, 8);
    p.line('M32 -6Q48 -4 48 16', 5);
    p.shape('M44 12Q36 24 44 34Q54 32 54 12z', '#8a5a3a');
  },
  plaster(p) {
    p.shape('M-22 -4L-16 34H18L24 -4z', '#5f7f8c');
    p.shape('M-24 -4Q-14 -22 0 -14Q12 -26 26 -4z', '#fff');
    p.line('M4 -10L26 -44', 6, '#d99a5b');
    p.shape('M-4 -4Q-10 8 -4 18Q2 8 2 -4z', '#fff', 2);
  },
};

// ---------------------------------------------------------------- a whole beast

// Where every bone goes: place, turn and size. The beast stands on y = 0.
function pose(bones) {
  const of = part => bones.filter(b => partOf(b) === part);
  const [heads, limbs, tails] = [of('head'), of('limb'), of('tail')];
  const wings = limbs.filter(b => b === 'bat limb');
  const legs = limbs.filter(b => b !== 'bat limb');
  const long = 58 + 13 * Math.max(2, legs.length);
  const [left, right] = [-long / 2, long / 2];
  const up = legs.length ? -84 : -30;
  const fan = (list, x, y, middle, wide, reach) => list.map((bone, i) => {
    const a = middle + (list.length > 1 ? (i / (list.length - 1) - 0.5) * wide : 0);
    const r = list.length > 1 ? reach + (i % 2) * 16 : reach;
    return { bone, x: x + Math.cos(a) * r, y: y + Math.sin(a) * r, fromX: x, fromY: y, a };
  });
  const parts = [];
  // Heads fan out to the left on necks, tails to the right.
  for (const h of fan(heads, left, up, Math.PI * 1.2, Math.min(2.7, 0.75 * heads.length), 36)) parts.push({ ...h, neck: true, turn: heads.length > 1 ? (h.a - Math.PI * 1.2) * 0.35 : 0 });
  for (const t of fan(tails, right, up, -0.1, Math.min(2.4, 0.7 * tails.length), 2)) parts.push({ ...t, turn: t.a });
  legs.forEach((bone, i) => {
    const x = legs.length > 1 ? left + 6 + ((long - 12) * i) / (legs.length - 1) : 0;
    parts.push({ bone, x, y: up + 9, turn: 0 });
  });
  wings.forEach((bone, i) => parts.push({ bone, x: left + (long * (i + 1)) / (wings.length + 1), y: up - 8, turn: (i - (wings.length - 1) / 2) * 0.25 }));
  return { parts, left, right, up, long };
}
function drawBody(p, { left, right, up, long }) {
  const n = Math.round(long / 13);
  for (let i = 1; i < n; i++) {
    const x = left + (long * i) / n;
    const deep = 30 * Math.sin((Math.PI * (i + 0.6)) / (n + 0.6)) + 6;
    p.line(`M${x} ${up}q-11 ${deep * 0.6} 1 ${deep}`, 4, SHADE, 2.5);
  }
  p.line(`M${left} ${up}Q0 ${up - 14} ${right} ${up}`, 8);
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    p.ball(left + long * t, up - 28 * t * (1 - t), 5.5);
  }
}
function drawBeast(c, bones, tilt = 0) {
  const p = new Pen(c);
  const at = pose(bones);
  const put = part => {
    c.save();
    c.translate(part.x, part.y);
    c.rotate(part.turn + tilt * (part.neck ? 1 : 0.4));
    DRAW[part.bone](p);
    c.restore();
  };
  for (const w of at.parts) if (w.bone === 'bat limb') put(w);
  for (const h of at.parts) if (h.neck) p.line(`M${h.fromX} ${h.fromY}Q${(h.x + h.fromX) / 2 + 4} ${(h.y + h.fromY) / 2 + 7} ${h.x} ${h.y}`, 8);
  drawBody(p, at);
  for (const x of at.parts) if (x.bone !== 'bat limb') put(x);
  return at;
}
// How much room a beast needs, from the middle of its feet.
function sizeOf(bones) {
  const { parts, left, right, up } = pose(bones);
  const box = { left: left - 10, right: right + 10, top: up - 25, bottom: 2 };
  for (const { bone, x, y } of parts) {
    const part = bone === 'bat limb' ? 'wing' : partOf(bone);
    const [l, r, t, b] = { head: [76, 14, 52, 46], tail: [16, 82, 46, 76], limb: [32, 28, 0, 78], wing: [60, 36, 80, 0] }[part];
    box.left = Math.min(box.left, x - l);
    box.right = Math.max(box.right, x + r);
    box.top = Math.min(box.top, y - t);
    box.bottom = Math.max(box.bottom, y + b);
  }
  return box;
}

const pictures = new Map();
// A beast or a bone on a canvas of its own, drawn once.
function picture(bones, w, h) {
  const key = `${w} ${h} ${bones.join()}`;
  if (pictures.has(key)) return pictures.get(key);
  if (pictures.size > 400) pictures.clear();
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const c = canvas.getContext('2d');
  const b = sizeOf(bones);
  const scale = Math.min(w / (b.right - b.left), h / (b.bottom - b.top), h / 130);
  c.translate(w / 2 - ((b.left + b.right) / 2) * scale, h - b.bottom * scale);
  c.scale(scale, scale);
  drawBeast(c, bones);
  pictures.set(key, canvas);
  return canvas;
}
// The drawing on a card, cut to its edges.
const boneUrls = {};
function boneUrl(bone) {
  if (boneUrls[bone]) return boneUrls[bone];
  const size = 400;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const c = canvas.getContext('2d', { willReadFrequently: true });
  c.translate(size / 2, size / 2);
  c.scale(2, 2);
  DRAW[bone](new Pen(c));
  const { data } = c.getImageData(0, 0, size, size);
  let [left, right, top, bottom] = [size, 0, size, 0];
  for (let i = 3; i < data.length; i += 4) {
    if (!data[i]) continue;
    const x = ((i - 3) / 4) % size;
    const y = Math.floor((i - 3) / 4 / size);
    left = Math.min(left, x);
    right = Math.max(right, x);
    top = Math.min(top, y);
    bottom = y;
  }
  const cut = document.createElement('canvas');
  cut.width = right - left + 21;
  cut.height = bottom - top + 21;
  cut.getContext('2d').drawImage(canvas, 10 - left, 10 - top);
  return (boneUrls[bone] = cut.toDataURL());
}
const beastUrl = (bones, w = 180, h = 150) => picture(bones, w, h).toDataURL();

// ---------------------------------------------------------------- a canvas as sharp as the screen

function fit(canvas) {
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  const dpr = Math.min(2, devicePixelRatio || 1);
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
  }
  const c = canvas.getContext('2d');
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.clearRect(0, 0, w, h);
  return { c, w, h, dpr };
}

// ---------------------------------------------------------------- the workbench

class Bench {
  constructor(canvas) {
    this.canvas = canvas;
    this.bits = []; // what falls when it falls apart
    this.hop = 0;
    this.scale = 1;
  }
  // The beast that was on the bench, as pieces in the air.
  wreck(bones) {
    this.bits = pose(bones).parts.map(({ bone, x, y, turn }, i) => ({ bone, x, y, turn, dx: (x + Math.random() * 60 - 30) * 1.6, dy: -120 - Math.random() * 160, spin: (Math.random() - 0.5) * 9, i }));
    this.left = 2.2;
  }
  draw(sim, dt, time) {
    if (!this.canvas.clientHeight) return;
    const { c, w, h } = fit(this.canvas);
    const floor = h - 27;
    c.fillStyle = '#7d4f31';
    c.fillRect(0, floor - 6, w, 33);
    c.fillStyle = '#a8713f';
    c.fillRect(0, floor - 6, w, 7);
    this.hop = Math.max(0, this.hop - dt * 4);
    this.left = Math.max(0, (this.left ?? 0) - dt);
    c.save();
    if (this.left > 0 && !sim.bones.length) {
      c.translate(w / 2, floor - 6);
      c.scale(this.scale, this.scale);
      c.globalAlpha = Math.min(1, this.left * 2);
      for (const b of this.bits) {
        if (!this.calm) {
          b.dy += 620 * dt;
          b.x += b.dx * dt;
          b.y += b.dy * dt;
          b.turn += b.spin * dt;
        } else b.y = -14;
        if (b.y > -14) {
          b.y = -14;
          b.dy *= -0.35;
          b.dx *= 0.6;
          b.spin *= 0.5;
        }
        c.save();
        c.translate(b.x, b.y);
        c.rotate(b.turn);
        DRAW[b.bone](new Pen(c));
        c.restore();
      }
    } else if (sim.bones.length) {
      this.left = 0;
      const b = sizeOf(sim.bones);
      const scale = Math.min((w - 16) / (b.right - b.left), (floor - 14) / (b.bottom - b.top), 1.5);
      this.scale += (scale - this.scale) * (this.calm ? 1 : Math.min(1, dt * 14));
      // The more doubt, the more it wobbles.
      const shake = this.calm ? 0 : Math.sin(time * (5 + sim.doubt / 3)) * Math.min(0.09, sim.doubt / 500);
      c.translate(w / 2 - ((b.left + b.right) / 2) * this.scale, floor - 6 - b.bottom * this.scale - Math.sin(this.hop * Math.PI) * 9);
      c.scale(this.scale, this.scale);
      c.rotate(shake * 0.4);
      drawBeast(c, sim.bones, shake);
    }
    c.restore();
  }
}

// ---------------------------------------------------------------- the gallery

const COATS = ['#ff8a5c', '#ffcb3d', '#7fd1c4', '#f6a6c1', '#9fc36a', '#c7a2f0', '#f4efe4'];
class Gallery {
  constructor(canvas) {
    this.canvas = canvas;
    this.people = Array.from({ length: 36 }, (_, i) => ({ at: Math.random(), speed: (0.012 + Math.random() * 0.03) * (i % 2 ? 1 : -1), coat: COATS[i % COATS.length], tall: 0.8 + Math.random() * 0.35, hat: i % 4, wait: 0 }));
    this.face = 0;
  }
  person(c, x, y, size, coat, hat, step, left) {
    c.save();
    c.translate(x, y);
    c.scale(left ? -size : size, size);
    c.strokeStyle = INK;
    c.lineWidth = 4;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(-3, -10);
    c.lineTo(-3 + Math.sin(step) * 5, 0);
    c.moveTo(3, -10);
    c.lineTo(3 - Math.sin(step) * 5, 0);
    c.stroke();
    c.fillStyle = coat;
    c.fill(new Path2D('M-9 -8Q-9 -31 0 -31Q9 -31 9 -8z'));
    c.fillStyle = '#e8a98a';
    c.beginPath();
    c.arc(1, -36, 7, 0, 7);
    c.fill();
    c.fillStyle = INK;
    if (hat === 0) c.fill(new Path2D('M-9 -40H11V-43H-9zM-5 -42H7V-51H-5z'));
    if (hat === 1) c.fill(new Path2D('M-7 -38Q1 -52 9 -38z'));
    if (hat === 2) {
      c.fillStyle = RED;
      c.fill(new Path2D('M-8 -39Q1 -48 9 -39L13 -37H-8z'));
    }
    if (hat === 'top') {
      c.fill(new Path2D('M-11 -40H13V-44H-11zM-7 -43H9V-62H-7z'));
      c.fillStyle = RED;
      c.fillRect(-7, -48, 16, 4);
      // A notebook, and a moustache like a walrus.
      c.fillStyle = '#fff';
      c.fill(new Path2D('M7 -26H17V-15H7zM1 -34Q8 -37 13 -30Q6 -31 1 -31z'));
      c.strokeStyle = INK;
      c.lineWidth = 1.5;
      c.strokeRect(7, -26, 10, 11);
    }
    c.restore();
  }
  draw(sim, dt, time) {
    if (!this.canvas.clientHeight) return;
    const { c, w, h, dpr } = fit(this.canvas);
    const floor = h - Math.min(46, h * 0.24);
    // Wall, panelling and floor.
    c.fillStyle = '#17495a';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#1c5567';
    for (let x = 0; x < w; x += 54) c.fillRect(x, 0, 27, floor);
    c.fillStyle = '#d99a5b';
    c.fillRect(0, floor, w, h - floor);
    c.fillStyle = '#c4854a';
    for (let x = -20; x < w; x += 46) c.fillRect(x, floor, 23, h - floor);
    c.fillStyle = '#0e3340';
    c.fillRect(0, floor - 7, w, 7);
    // Plinths, in two rows when there are many.
    const n = sim.plinths;
    const tight = n > 7 && h > 190;
    const rows = tight ? 2 : 1;
    const per = Math.ceil(n / rows);
    const wide = Math.min(170, (w - 12) / per);
    const high = (tight ? floor - 8 : floor + 6) / rows;
    for (let i = 0; i < n; i++) {
      const row = Math.floor(i / per);
      const inRow = Math.min(per, n - row * per);
      const x = w / 2 + (i % per - (inRow - 1) / 2) * wide;
      const y = tight ? (row ? high : floor + 8) : floor + 6;
      const block = Math.min(26, high * 0.17);
      if (tight && row) {
        c.fillStyle = '#0e3340';
        c.fillRect(x - wide / 2, y, wide, 5);
      }
      c.fillStyle = '#e8eef0';
      c.fillRect(x - wide * 0.36, y - block, wide * 0.72, block);
      c.fillStyle = '#b7c7cd';
      c.fillRect(x - wide * 0.36, y - block, wide * 0.72, 4);
      c.fillStyle = YELLOW;
      c.fillRect(x - wide * 0.12, y - block * 0.6, wide * 0.24, block * 0.3);
      const beast = sim.show[i];
      if (!beast) continue;
      const pw = Math.round(wide * 0.92);
      const ph = Math.round(high - block - 8);
      if (ph > 10) c.drawImage(picture(beast.bones, Math.round(pw * dpr), Math.round(ph * dpr)), x - pw / 2, y - block - ph + 2, pw, ph);
    }
    // One figure for every ten times as many visitors would be dull, so it is about four.
    const open = sim.closed <= 0;
    const crowd = open ? Math.min(this.people.length, Math.round(Math.log2(1 + sim.now.visitors) * 1.7), Math.round(w / 22)) : 0;
    const size = Math.min(1, h / 190);
    for (let i = 0; i < crowd; i++) {
      const p = this.people[i];
      if (!this.calm) {
        if (p.wait > 0) p.wait -= dt;
        else {
          p.at += p.speed * dt;
          if (Math.random() < dt * 0.15) p.wait = 1 + Math.random() * 4;
          if (p.at > 1.04) p.at = -0.04;
          if (p.at < -0.04) p.at = 1.04;
        }
      }
      this.person(c, p.at * w, h - 4 - (i % 3) * 6 * size, size * p.tall, p.coat, p.hat, p.wait > 0 || this.calm ? 0 : time * 9 + i, p.speed < 0);
    }
    // The Professor walks in from the right and stops to read the sign.
    if (sim.call < CALL_IN) {
      const t = 1 - sim.call / CALL_IN;
      const x = w * (1.05 - 0.6 * Math.min(1, t * 2));
      this.person(c, x, h - 3, size * 1.3, '#3a2c4a', 'top', t < 0.5 ? time * 9 : 0, true);
    }
    if (!open) {
      c.fillStyle = 'rgba(16,36,44,.82)';
      c.fillRect(0, 0, w, h);
      c.fillStyle = RED;
      c.fillRect(w / 2 - 110, h / 2 - 25, 220, 50);
      c.fillStyle = '#fff';
      c.font = 'bold 19px Rockwell, "Roboto Slab", Georgia, serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(`Closed for ${Math.ceil(sim.closed)} s`, w / 2, h / 2 + 1);
    }
  }
}
