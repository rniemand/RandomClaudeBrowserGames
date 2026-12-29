// The rules: the board, what flows where, tests of a room, and saves. No page or browser features.

// kind: what it does. A mat and a chain join the wire while used, a lid while not used. Items conduct or do not.
const PARTS = {
  '-': { kind: 'wire', name: 'Wire' }, '|': { kind: 'wire', name: 'Wire' }, '*': { kind: 'wire', name: 'Wire' },
  B: { kind: 'battery', name: 'Battery' }, b: { kind: 'battery', name: 'Battery' },
  P: { kind: 'gadget', name: 'Pumpkin', verb: ['is dark', 'glows weakly', 'glows brightly'] },
  T: { kind: 'gadget', name: 'Bat', verb: ['hangs still', 'flaps weakly', 'flies wildly'] },
  O: { kind: 'gadget', name: 'Organ', verb: ['is silent', 'plays softly', 'plays loudly'] },
  E: { kind: 'gadget', name: 'Painting', verb: ['sleeps', 'peeps a little', 'stares'] },
  m: { kind: 'switch', name: 'Mat', used: 'Somebody on the mat' },
  c: { kind: 'switch', name: 'Chain', used: 'Chain pulled' },
  d: { kind: 'switch', name: 'Lid', used: 'Lid lifted', closed: true },
  S: { kind: 'item', name: 'Spoon', metal: true }, K: { kind: 'item', name: 'Key', metal: true }, F: { kind: 'item', name: 'Foil', metal: true }, H: { kind: 'item', name: 'Horseshoe', metal: true },
  W: { kind: 'item', name: 'Wooden spoon' }, U: { kind: 'item', name: 'Rubber duck' }, R: { kind: 'item', name: 'Balloon' }, G: { kind: 'item', name: 'Marble' },
};
const VOLTS = 1.5; // One battery. Every gadget is made for one.
const OHMS = { wire: 0.002, battery: 0.05, gadget: 10 };
const SHORT = 3; // More amps than this from a battery is a short circuit.
const stockName = ch => (ch === 'b' ? 'B' : ch); // Both ways round are the same battery.

class Board {
  constructor(room) {
    this.room = room;
    this.cells = room.map.map(row => [...row]);
    this.high = this.cells.length;
    this.wide = this.cells[0].length;
    this.mine = new Set();
    this.spots = []; // Every place between two nails.
    for (let r = 0; r < this.high; r++) {
      for (let c = 0; c < this.wide; c++) {
        if ((r + c) % 2 === 0 || this.cells[r][c] === 'x') continue;
        this.spots.push([r, c]);
        if (this.cells[r][c] === '*') this.mine.add(`${r},${c}`);
      }
    }
  }
  at(r, c) { return this.cells[r]?.[c]; }
  isMine(r, c) { return this.mine.has(`${r},${c}`); }
  isSpot(r, c) { return (r + c) % 2 !== 0 && this.at(r, c) !== undefined && this.at(r, c) !== 'x'; }
  left(ch) {
    let n = this.room.stock?.[ch] ?? 0;
    for (const key of this.mine) {
      const [r, c] = key.split(',');
      if (stockName(this.cells[r][c]) === ch) n--;
    }
    return n;
  }
  place(r, c, ch) {
    if (!this.isSpot(r, c) || this.cells[r][c] !== ' ' || !PARTS[ch] || this.left(stockName(ch)) < 1) return false;
    this.cells[r][c] = ch;
    this.mine.add(`${r},${c}`);
    return true;
  }
  remove(r, c) {
    if (!this.mine.delete(`${r},${c}`)) return false;
    this.cells[r][c] = ' ';
    return true;
  }
  flip(r, c) {
    if (this.isMine(r, c) && PARTS[this.cells[r][c]].kind === 'battery') this.cells[r][c] = this.cells[r][c] === 'B' ? 'b' : 'B';
  }
  rows() { return this.cells.map(row => row.join('')); }
  // Puts back a board that was saved. Anything that does not fit is left out.
  fill(rows) {
    if (!Array.isArray(rows)) return;
    for (const [r, c] of this.spots) {
      const ch = typeof rows[r] === 'string' ? rows[r][c] : ' ';
      if (ch !== '-' && ch !== '|' && Object.hasOwn(PARTS, ch ?? ' ')) this.place(r, c, ch);
    }
  }
  gadgets() { return this.spots.map(([r, c]) => this.cells[r][c]).filter(ch => PARTS[ch]?.kind === 'gadget'); }
  switches() { return [...new Set(this.spots.map(([r, c]) => this.cells[r][c]).filter(ch => PARTS[ch]?.kind === 'switch'))]; }

  // Works out the voltage at every nail (Kirchhoff's current law), and from that what flows through every part.
  // `flow` runs right or down. `power` is 0 off, 1 weak, 2 full and 3 far too much.
  solve(used = []) {
    const nail = (r, c) => (r / 2) * ((this.wide + 1) / 2) + c / 2;
    const size = ((this.high + 1) / 2) * ((this.wide + 1) / 2);
    // A tiny leak at every nail keeps loose wires from having no answer.
    const m = Array.from({ length: size }, (_, i) => Object.assign(new Float64Array(size + 1), { [i]: 1e-9 }));
    const parts = [];
    for (const [r, c] of this.spots) {
      const ch = this.cells[r][c];
      const part = PARTS[ch];
      if (!part) continue;
      const across = r % 2 === 0;
      const [a, b] = across ? [nail(r, c - 1), nail(r, c + 1)] : [nail(r - 1, c), nail(r + 1, c)];
      const open = (part.kind === 'switch' && used.includes(ch) === !!part.closed) || (part.kind === 'item' && !part.metal);
      const g = open ? 0 : 1 / (OHMS[part.kind] ?? OHMS.wire);
      // The push from a to b. B has its plus side right or up.
      const push = part.kind === 'battery' ? VOLTS * ((ch === 'B') === across ? 1 : -1) : 0;
      m[a][a] += g; m[b][b] += g; m[a][b] -= g; m[b][a] -= g;
      m[a][size] -= g * push; m[b][size] += g * push;
      parts.push({ r, c, ch, kind: part.kind, a, b, g, push });
    }
    for (let i = 0; i < size; i++) {
      let best = i;
      for (let j = i + 1; j < size; j++) if (Math.abs(m[j][i]) > Math.abs(m[best][i])) best = j;
      [m[i], m[best]] = [m[best], m[i]];
      for (let j = 0; j < size; j++) {
        const f = j === i ? 0 : m[j][i] / m[i][i];
        if (f) for (let k = i; k <= size; k++) m[j][k] -= f * m[i][k];
      }
    }
    const volts = m.map((row, i) => row[size] / row[i]);
    let short = false;
    for (const p of parts) {
      p.flow = p.g * (volts[p.a] - volts[p.b] + p.push);
      if (p.kind === 'battery' && Math.abs(p.flow) > SHORT) short = true;
      if (p.kind === 'gadget') {
        const share = Math.abs(volts[p.a] - volts[p.b]) / VOLTS;
        p.power = share < 0.1 ? 0 : share < 0.8 ? 1 : share < 1.35 ? 2 : 3;
      }
    }
    return { parts, short };
  }
  // One test: is everything as wanted? If not, `why` says what is wrong.
  try({ press = [], want }) {
    const { parts, short } = this.solve(press);
    const missing = Object.keys(want).concat(press).find(ch => !parts.some(p => p.ch === ch));
    if (short) return { ok: false, why: 'Short circuit! There is a way from one end of the battery to the other with nothing in it.' };
    const popped = parts.find(p => p.power === 3);
    if (popped) return { ok: false, why: `Pop! The ${PARTS[popped.ch].name.toLowerCase()} gets far too much push.` };
    if (missing) return { ok: false, why: `The ${PARTS[missing].name.toLowerCase()} is not on the wall yet.` };
    for (const p of parts.filter(q => q.kind === 'gadget')) {
      const need = want[p.ch] ?? 0;
      const name = `The ${PARTS[p.ch].name.toLowerCase()}`;
      if (need === 0 && p.power) return { ok: false, why: `${name} should be off now, but electricity still gets to it.` };
      if (need && !p.power) return { ok: false, why: `${name} gets no electricity. Is there a way there and a way back?` };
      if (need === 2 && p.power === 1) return { ok: false, why: `${name} is too weak. It has to share the push with something.` };
    }
    return { ok: true };
  }
}

const works = room => new Board(room).solve().parts.filter(p => p.power).map(p => p.ch);
// What a test asks for, in words.
const testText = ({ press = [], want }, gadgets) => {
  const when = press.length ? press.map((ch, i) => (i ? PARTS[ch].used.toLowerCase() : PARTS[ch].used)).join(' and ') : '';
  const all = [...new Set(gadgets)];
  const on = all.filter(ch => want[ch]).map(ch => `${PARTS[ch].name.toLowerCase()} ${PARTS[ch].verb[want[ch]]}`);
  const what = !on.length ? 'everything is off' : on.join(', ') + (on.length < all.length ? `, ${all.length - on.length > 1 ? 'the others are' : `${PARTS[all.find(ch => !want[ch])].name.toLowerCase()} is`} off` : '');
  return `${when || 'Nobody touches anything'}: ${what}`;
};
// Three stars, less one for a wrong try and one for being shown the answer.
const starsFor = (misses, shown) => 3 - (misses > 0) - (shown ? 1 : 0);

const loadSave = data => {
  const d = data && typeof data === 'object' ? data : {};
  const stars = {};
  for (const { id } of ROOMS) {
    const n = d.stars && Object.hasOwn(Object(d.stars), id) ? d.stars[id] : 0;
    if (Number.isInteger(n) && n > 0) stars[id] = Math.min(3, n);
  }
  return { version: 1, stars, bench: Array.isArray(d.bench) ? d.bench.filter(row => typeof row === 'string').slice(0, 20) : [], sound: d.sound !== false };
};
const takeStars = (save, other) => {
  for (const [id, n] of Object.entries(loadSave(other).stars)) save.stars[id] = Math.max(save.stars[id] ?? 0, n);
};
// The next two unfinished rooms are open, so that nobody is stuck at one.
const isOpen = (save, i) => ROOMS.slice(0, i).filter(r => !save.stars[r.id]).length < 2;
