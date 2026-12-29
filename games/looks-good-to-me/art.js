// Everything drawn: faces, and the wall of wires that shows the history of the project.

const TINT = { words: '#ffc53d', looks: '#ff7fa8', features: '#2fd0b5', fixes: '#a5d64c', plumbing: '#6fc0ff' };

// A client's face as SVG.
function faceOf(client) {
  const { skin, hair, shirt, style } = client.face;
  const ink = '#23264d';
  const head = (x, y, r = 14) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${skin}"/>`;
  const eyes = (x, y, gap = 5) => `<circle cx="${x - gap}" cy="${y}" r="1.7" fill="${ink}"/><circle cx="${x + gap}" cy="${y}" r="1.7" fill="${ink}"/>`;
  const smile = (x, y, w = 4) => `<path d="M${x - w} ${y}q${w} ${w} ${w * 2} 0" fill="none" stroke="${ink}" stroke-width="1.6" stroke-linecap="round"/>`;
  const body = `<path d="M8 66c0-14 10-20 24-20s24 6 24 20z" fill="${shirt}"/>`;
  const cap = `<path d="M18 27c0-20 28-20 28 0-8-5-20-5-28 0z" fill="${hair}"/>`;
  const plain = body + head(32, 30) + eyes(32, 30) + smile(32, 36);
  const looks = {
    bun: `<circle cx="32" cy="11" r="7" fill="${hair}"/>${plain}${cap}`,
    mop: `${plain}<path d="M16 29c-3-22 35-22 32 0-3-3-4-6-8-7-3 3-6 1-8 0-3 2-6 3-8 1-4 1-6 4-8 6z" fill="${hair}"/>`,
    cap: `<path d="M16 28c-2 12-2 18 2 22l5-14zM48 28c2 12 2 18-2 22l-5-14z" fill="${hair}"/>${plain}<path d="M15 22c2-14 32-14 34 0z" fill="#fff"/><path d="M14 21h36v5c-10-4-26-4-36 0z" fill="${shirt}"/><circle cx="32" cy="17" r="2.5" fill="#ffc53d"/>`,
    bald: `${plain}<path d="M17 27c-1 6 0 9 2 11M47 27c1 6 0 9-2 11" stroke="${hair}" stroke-width="4" fill="none"/><path d="M22 27h8v6h-8zM34 27h8v6h-8zM30 29h4" fill="none" stroke="${ink}" stroke-width="1.4"/><path d="M30 47h4l1 12-3 4-3-4z" fill="${ink}"/>`,
    quiff: `${plain}<path d="M17 26c-1-14 10-20 27-17-2 3 2 6 3 14-9-6-20-5-30 3z" fill="${hair}"/>`,
    beard: `${body}${head(32, 30)}<path d="M18 31c0 22 28 22 28 0-4 4-7 3-14 3s-10 1-14-3z" fill="${hair}"/><path d="M18 26c1-14 27-14 28 0-9-5-19-5-28 0z" fill="${hair}"/>${eyes(32, 28)}${smile(32, 38, 3)}`,
    twins: `<path d="M0 66c0-13 8-18 18-18s18 5 18 18z" fill="${shirt}"/><path d="M28 66c0-13 8-18 18-18s18 5 18 18z" fill="#e8743b"/>${head(19, 33, 12)}${head(45, 33, 12)}${eyes(19, 33, 4)}${eyes(45, 33, 4)}${smile(19, 38, 3)}<path d="M42 40q3-3 6 0" fill="none" stroke="${ink}" stroke-width="1.6" stroke-linecap="round"/><path d="M7 31c0-18 24-18 24 0-8-6-16-6-24 0zM33 31c0-18 24-18 24 0-8-6-16-6-24 0z" fill="${hair}"/>`,
    ghost: `<path d="M12 64V30c0-26 40-26 40 0v34l-7-6-6 6-7-6-7 6-6-6z" fill="${skin}"/>${eyes(32, 30, 6)}<ellipse cx="32" cy="39" rx="3" ry="4" fill="${ink}"/><path d="M24 50l8 3 8-3v7l-8-3-8 3z" fill="${hair}"/>`,
    printer: `<path d="M18 6h28v18H18z" fill="#fbfaf3"/><path d="M22 11h20M22 16h14" stroke="#a9c99b" stroke-width="2.5"/><rect x="8" y="22" width="48" height="30" rx="6" fill="${skin}"/><rect x="8" y="42" width="48" height="10" rx="5" fill="${hair}"/><rect x="15" y="27" width="34" height="12" rx="4" fill="${ink}"/><circle cx="25" cy="33" r="2.4" fill="#a5d64c"/><circle cx="39" cy="33" r="2.4" fill="#a5d64c"/>`,
  };
  return `<svg viewBox="0 0 64 64" aria-hidden="true">${looks[style]}</svg>`;
}

// The history of the project: changes come down their own wires and join the main one. Newest at the top.
class Wires {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.clear();
  }
  clear() {
    this.marks = []; // { y, kind, hand, clean, name }
    this.due = 0; // how far down everything still has to move
    this.owed = 0;
  }
  add(mark) {
    this.due += mark.name ? 34 : 17;
    this.marks.push({ ...mark, y: 18 - this.due });
    if (this.marks.length > 160) this.marks.shift();
  }
  // Shows some of what the copies merge: more when they are busy, but never too many to follow.
  work(sim, dt) {
    const rates = KIND_KEYS.map(k => [k, sim.rate(k)]);
    const all = rates.reduce((a, r) => a + r[1], 0);
    if (!all) return;
    this.owed += Math.min(4, 0.6 + Math.log10(1 + all)) * dt * Math.min(1, all);
    if (this.owed < 1) return;
    this.owed %= 1;
    // Rare kinds should be seen as well, so the pick is by the root of the rate.
    let pick = rates.reduce((a, r) => a + r[1] ** 0.35, 0) * Math.random();
    for (const [k, r] of rates) if (r && (pick -= r ** 0.35) <= 0) return this.add({ kind: k });
  }
  draw(sim, dt, still) {
    const { canvas, ctx } = this;
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    const ratio = Math.min(2, devicePixelRatio || 1);
    if (canvas.width !== Math.round(w * ratio) || canvas.height !== Math.round(h * ratio)) {
      canvas.width = Math.round(w * ratio);
      canvas.height = Math.round(h * ratio);
    }
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const move = still ? this.due : Math.min(this.due, this.due * Math.min(1, dt * 5) + dt * 6);
    this.due -= move;
    for (const m of this.marks) m.y += move;
    this.marks = this.marks.filter(m => m.y < h + 60);
    const main = 26;
    const at = k => main + 26 + KIND_KEYS.indexOf(k) * Math.min(26, (w - main - 40) / 5);
    ctx.lineCap = 'round';
    ctx.lineWidth = 5;
    for (const k of KIND_KEYS) {
      if (!sim.copies[k]) continue;
      ctx.strokeStyle = `${TINT[k]}55`;
      ctx.beginPath();
      ctx.moveTo(at(k), -5);
      ctx.lineTo(at(k), h + 5);
      ctx.stroke();
    }
    for (const m of this.marks) {
      if (!m.kind) continue;
      const x = at(m.kind);
      ctx.strokeStyle = TINT[m.kind];
      ctx.lineWidth = m.hand ? 7 : 5;
      ctx.beginPath();
      ctx.moveTo(x, m.y + 44);
      ctx.bezierCurveTo(x, m.y + 18, main, m.y + 26, main, m.y);
      ctx.stroke();
    }
    ctx.strokeStyle = sim.broken ? '#ff5a4d' : '#fbfaf3';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(main, -5);
    ctx.lineTo(main, h + 5);
    ctx.stroke();
    ctx.font = '700 15px "Cascadia Mono", Consolas, Menlo, monospace';
    ctx.textBaseline = 'middle';
    for (const m of this.marks) {
      if (m.name) {
        const wide = ctx.measureText(m.name).width + 20;
        ctx.fillStyle = m.bad ? '#ff5a4d' : '#fbfaf3';
        ctx.beginPath();
        ctx.moveTo(main, m.y);
        ctx.lineTo(main + 12, m.y - 13);
        ctx.lineTo(main + 12 + wide, m.y - 13);
        ctx.lineTo(main + 12 + wide, m.y + 13);
        ctx.lineTo(main + 12, m.y + 13);
        ctx.fill();
        ctx.fillStyle = '#23264d';
        ctx.fillText(m.name, main + 20, m.y + 1);
        continue;
      }
      ctx.beginPath();
      ctx.arc(main, m.y, m.hand ? 8 : 5.5, 0, 7);
      ctx.fillStyle = m.hand && !m.clean ? '#ff5a4d' : TINT[m.kind];
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#343b8a';
      ctx.stroke();
    }
  }
}
