// The rules of Undergrowth: how the beetle moves, and what it finds. No page, drawing or sound. Needs basics.js and map.js.

const SKILLS = ['climb', 'glide', 'dig'];
// Tiles and seconds.
const MOVE = {
  run: 7, grip: 62, air: 44, gravity: 38, jump: 16.1, cut: 0.42, fall: 17, hop: 9.6, late: 0.1, early: 0.13,
  climb: 5.2, glide: 8, sink: 2.2, lift: 7.5, dig: 5.4, burst: 13.5, spring: 24.8,
};
const HALF = 0.33, TALL = 0.62, STEP = 1 / 60;

// Where the beetle is and how it goes. x is its middle and y its feet.
const newBody = (x, y) => ({ x, y, vx: 0, vy: 0, face: 1, ground: false, cling: 0, soil: false, glide: false, late: 0, early: 0, was: false, jumping: false });

const soilIn = b => tileAt(b.x, b.y + TALL / 2) === ':';
const draftAt = (x, y) => DRAFTS.find(d => x > d.x0 && x < d.x1 && y > d.y0 && y < d.y1);

// Whether a tile stops the beetle. Soft soil gives way to somebody who can dig and pushes that way, or is in it already.
const stops = (c, b, push) => SOLID.has(c) || (c === ':' && !(b.soil || push));
// What is to the left (-1) or right (1) of the beetle, at the height of its feet, middle or head.
const beside = (b, side, up = TALL / 2) => tileAt(b.x + side * (HALF + 0.06), b.y + up);

// One step of 1/60 second. `input` is { x, y, jump }, with x and y from -1 to 1 and up positive. `skills` is { climb, glide, dig }.
// It tells what happened in `says`, a list. Only this moves the beetle, so the check can try out every way through the garden.
function move(b, input, skills, says) {
  const press = input.jump && !b.was, x = Math.abs(input.x) < 0.2 ? 0 : clamp(input.x, -1, 1), y = clamp(input.y, -1, 1);
  b.was = input.jump;
  b.early = press ? MOVE.early : Math.max(0, b.early - STEP);
  b.late = b.ground ? MOVE.late : Math.max(0, b.late - STEP);
  if (x) b.face = Math.sign(x);
  const wet = b.soil;
  b.soil = skills.dig && soilIn(b);
  b.glide = false;

  if (b.soil) {
    // Soil is like water to somebody who digs.
    if (!wet) says?.push('dig');
    b.cling = 0;
    const far = Math.max(1, Math.hypot(x, y)), up = Math.abs(y) < 0.2 ? 0 : y;
    b.vx = approach(b.vx, x / far * MOVE.dig, 12, STEP);
    b.vy = approach(b.vy, up / far * MOVE.dig, 12, STEP);
    if (Math.abs(b.vx) < 0.02) b.vx = 0;
    if (Math.abs(b.vy) < 0.02) b.vy = 0;
    if (press) { b.vy = y < -0.5 ? -MOVE.burst : MOVE.burst; b.early = 0; }
  } else {
    if (wet && b.vy > 2) { b.vy = Math.max(b.vy, 11); says?.push('out'); }
    // Walls. Pushing against one climbs it, and the beetle stays on until it jumps or walks away.
    const grip = side => ROUGH.has(beside(b, side)) && !(tileAt(b.x, b.y - 0.1) === 'M');
    if (b.cling) {
      if (!grip(b.cling) || b.ground && y <= 0 && !(x === b.cling) || x === -b.cling || !skills.climb) {
        // Over the edge at the top.
        if (!grip(b.cling) && b.vy > 0 && ![...'wsBGP'].includes(beside(b, b.cling))) { b.vy = 8.5; b.vx = b.cling * 3; }
        b.cling = 0;
      }
    } else if (skills.climb && x && grip(Math.sign(x)) && b.vy < 9 && !(b.ground && lowStep(b, Math.sign(x)))) b.cling = Math.sign(x);

    if (b.cling) {
      if (b.early) {
        b.vy = MOVE.jump * 0.92;
        b.vx = x === b.cling || !x ? -b.cling * 4 : x * MOVE.run;
        b.face = -b.cling;
        b.cling = 0;
        b.early = 0;
        b.jumping = true;
        says?.push('jump');
      } else {
        const to = Math.abs(y) > 0.35 ? Math.sign(y) : x ? 1 : 0;
        // It does not climb on where the wall gets slippery.
        b.vy = to > 0 && SOLID.has(beside(b, b.cling, TALL + 0.1)) && !ROUGH.has(beside(b, b.cling, TALL + 0.1)) ? 0 : to * MOVE.climb;
        b.vx = 0;
      }
    } else {
      const draft = skills.glide && input.jump && draftAt(b.x, b.y + 0.3);
      b.glide = !!(skills.glide && input.jump && !b.ground && (b.vy <= 1 || draft));
      const top = b.glide ? MOVE.glide : MOVE.run, rate = b.ground ? MOVE.grip : MOVE.air, to = x * top;
      b.vx = b.vx < to ? Math.min(to, b.vx + rate * STEP) : Math.max(to, b.vx - rate * STEP);
      if (b.early && (b.ground || b.late)) {
        if (!(y < -0.7 && tileAt(b.x, b.y - 0.1) === '=')) {
          b.vy = MOVE.jump;
          b.jumping = true;
          says?.push('jump');
        }
        b.early = b.late = 0;
        b.ground = false;
      }
      if (b.jumping && !input.jump && b.vy > 0) { b.vy *= MOVE.cut; b.jumping = false; }
      if (b.vy <= 0) b.jumping = false;
      if (draft && b.glide) b.vy = Math.min(MOVE.lift * clamp((draft.y1 - b.y) / 1.5, 0, 1), b.vy + 46 * STEP);
      else {
        b.vy = Math.max(-MOVE.fall, b.vy - MOVE.gravity * STEP);
        if (b.glide && b.vy < -MOVE.sink) b.vy = Math.min(-MOVE.sink, b.vy + 90 * STEP);
      }
    }
  }

  // ---- sideways ----
  const dug = skills.dig;
  if (b.vx) {
    const side = Math.sign(b.vx), to = b.x + b.vx * STEP, edge = to + side * HALF, push = dug && Math.sign(x) === side;
    const hit = [0.04, TALL / 2, TALL - 0.02].some(up => stops(tileAt(edge, b.y + up), b, push));
    if (!hit) b.x = to;
    else {
      b.x = side > 0 ? Math.floor(edge) - HALF - 0.001 : Math.floor(edge) + 1 + HALF + 0.001;
      b.vx = 0;
      // Small steps are taken without a jump.
      if (b.ground && Math.sign(x) === side && lowStep(b, side)) { b.vy = MOVE.hop; b.ground = false; }
    }
  }
  // ---- up and down ----
  const from = b.y, to = b.y + b.vy * STEP, was = b.ground;
  b.ground = false;
  if (b.vy > 0) {
    if ([-HALF + 0.02, HALF - 0.02].some(dx => stops(tileAt(b.x + dx, to + TALL), b, dug))) {
      b.y = Math.floor(to + TALL) - TALL - 0.001;
      b.vy = 0;
    } else b.y = to;
  } else {
    const feet = [-HALF + 0.02, HALF - 0.02].map(dx => tileAt(b.x + dx, to - 0.001)), line = Math.floor(to - 0.001) + 1;
    const down = y < -0.7 && Math.abs(x) < 0.6, lands = c => stops(c, b, dug && down) || (!b.soil && !b.cling && from >= line - 0.001 && (c === '_' || (c === '=' && !down)));
    if (feet.some(lands)) {
      b.y = line;
      const fast = b.vy;
      b.vy = 0;
      if (tileAt(b.x, line - 0.5) === 'M' && !b.soil) { b.vy = MOVE.spring; b.cling = 0; b.jumping = false; says?.push('spring'); }
      else if (!b.soil) {
        b.ground = true;
        if (!was && fast < -7) says?.push('land');
      }
    } else b.y = to;
  }
  return b;
}
// A step of one tile with room above it.
const lowStep = (b, side) => {
  const x = b.x + side * (HALF + 0.1);
  return SOLID.has(tileAt(x, b.y + 0.1)) && !SOLID.has(tileAt(x, b.y + 1.1)) && tileAt(x, b.y + 1.1) !== ':' && !SOLID.has(tileAt(b.x, b.y + 1.1));
};
const harmAt = b => { const c = tileAt(b.x, b.y + 0.15); return c === '~' ? 'splash' : c === '^' ? 'ouch' : null; };

// What the shell may look like, and what opens each. Ids are kept in saves.
const SHELLS = {
  leaf: { name: 'Leaf green', color: 0x3fae62, mark: 0x2a8450, needs: {} },
  berry: { name: 'Blueberry', color: 0x4a78e0, mark: 0xa9d2ff, needs: { lost: 5 } },
  amber: { name: 'Amber', color: 0xf0962e, mark: 0xffdb8a, needs: { lost: 10 } },
  plum: { name: 'Plum', color: 0x8d4fd0, mark: 0xf0b6ff, needs: { lost: 16 } },
  rose: { name: 'Rose', color: 0xf0568c, mark: 0xffd3e2, needs: { lost: 23 } },
  spots: { name: 'One of us', color: 0xe23a34, mark: 0x2a1a22, needs: { lost: 30 } },
  dew: { name: 'Morning dew', color: 0x9fe6ee, mark: 0xffffff, needs: { dew: 100 } },
  gold: { name: 'Pure gold', color: 0xffc933, mark: 0xfff3b0, needs: { dew: 200 } },
};
const HATS = { none: 'No hat', cap: 'Acorn cap', lily: 'Water lily', scarf: 'Red scarf', crown: 'Sun crown' };
// What somebody gives for a thing brought back.
const THANKS = { cap: 'cap', lens: 'lily', scarf: 'scarf' };

const SEE = 4, SEE_W = W / SEE, SEE_H = H / SEE; // the map is uncovered in squares of 4 by 4

class Sim {
  constructor(data = {}) {
    const d = isObject(data) ? data : {}, ids = (list, table) => new Set(Array.isArray(list) ? list.filter(id => table.some(t => (t.id ?? t) === id)) : []);
    this.skills = Object.fromEntries(SKILLS.map(id => [id, Array.isArray(d.skills) && d.skills.includes(id)]));
    this.lost = ids(d.lost, LOST);
    this.dew = ids(d.dew, DEW);
    this.lamps = ids(d.lamps, LAMPS).add('home');
    this.things = ids(d.things, THINGS);     // picked up
    this.given = ids(d.given, THINGS);       // and brought back
    for (const id of this.given) this.things.add(id);
    this.told = new Set(Array.isArray(d.told) ? d.told.filter(t => typeof t === 'string' && /^[a-z]{1,10}\d?$/.test(t)).slice(0, 80) : []);
    this.sun = d.sun === true;
    this.time = Number.isFinite(d.time) && d.time > 0 ? Math.min(d.time, 1e7) : 0;
    this.seen = new Uint8Array(SEE_W * SEE_H);
    if (typeof d.seen === 'string' && d.seen.length === this.seen.length / 2 && /^[0-3]+$/.test(d.seen)) for (let i = 0; i < this.seen.length; i++) this.seen[i] = (Number(d.seen[i >> 1]) >> (i & 1)) & 1;
    this.lamp = this.lamps.has(d.lamp) ? d.lamp : 'home';
    this.shell = own(SHELLS, d.shell) && this.opens(d.shell) ? d.shell : 'leaf';
    this.hat = own(HATS, d.hat) && this.hasHat(d.hat) ? d.hat : 'none';
    this.events = [];
    this.near = null;
    this.input = { x: 0, y: 0, jump: false };
    this.goTo(this.lamp);
  }
  save() {
    let seen = '';
    for (let i = 0; i < this.seen.length; i += 2) seen += this.seen[i] + this.seen[i + 1] * 2;
    return {
      version: 1, skills: SKILLS.filter(id => this.skills[id]), lost: [...this.lost], dew: [...this.dew], lamps: [...this.lamps], things: [...this.things], given: [...this.given],
      told: [...this.told], sun: this.sun, time: Math.round(this.time), seen, lamp: this.lamp, shell: this.shell, hat: this.hat,
    };
  }
  opens(shell) { const { lost = 0, dew = 0 } = SHELLS[shell].needs; return this.lost.size >= lost && this.dew.size >= dew; }
  hasHat(hat) { return hat === 'none' || (hat === 'crown' ? this.sun : Object.keys(THANKS).some(id => THANKS[id] === hat && this.given.has(id))); }

  goTo(id) {
    const lamp = LAMPS.find(l => l.id === id);
    this.body = newBody(lamp.x, lamp.y);
    this.body.ground = true;
    this.safe = { x: lamp.x, y: lamp.y };
    this.lamp = id;
    this.hurt = 0;
    this.still = 0;
    this.area = null;
  }
  tell(type, more) { this.events.push({ type, ...more }); }

  // One step of 1/60 second. Always that long, so that it does not depend on the machine.
  step() {
    const b = this.body;
    this.time += STEP;
    // Fallen into water or thorns: a moment, and then back.
    if (this.hurt > 0) {
      if ((this.hurt -= STEP) <= 0) {
        const face = b.face;
        this.body = Object.assign(newBody(this.safe.x, this.safe.y), { ground: true, face, was: this.input.jump });
        this.tell('back');
      }
      return;
    }
    const says = [];
    move(b, this.input, this.skills, says);
    for (const type of says) this.tell(type);
    const harm = harmAt(b);
    if (harm) {
      this.hurt = 0.7;
      b.vx = b.vy = 0;
      this.tell(harm, { x: b.x, y: b.y });
      return;
    }
    // Firm ground with more of it on both sides is a good place to come back to.
    if (b.ground && [-0.9, 0, 0.9].every(dx => SOLID.has(tileAt(b.x + dx, b.y - 0.5)) || '=_'.includes(tileAt(b.x + dx, b.y - 0.5))) && !['M', ':'].includes(tileAt(b.x, b.y - 0.5))) this.safe = { x: b.x, y: b.y };
    this.look();
    this.find();
  }
  look() {
    const b = this.body, cx = Math.floor(b.x / SEE), cy = Math.floor(b.y / SEE);
    for (let y = Math.max(0, cy - 1); y <= Math.min(SEE_H - 1, cy + 1); y++) for (let x = Math.max(0, cx - 2); x <= Math.min(SEE_W - 1, cx + 2); x++) this.seen[y * SEE_W + x] = 1;
    const area = areaAt(b.x, b.y);
    if (area !== this.area) {
      // Not for a moment's flight past the edge of another place.
      this.still = this.area === null ? 9 : this.next === area ? this.still + STEP : 0;
      this.next = area;
      if (this.still > 0.6) { this.area = area; this.tell('area', { id: area, fresh: !this.told.has(`a${area}`) }); this.told.add(`a${area}`); this.still = 0; }
    }
  }
  find() {
    const b = this.body, y = b.y + TALL / 2, by = (t, far, up = 0.4) => Math.abs(t.x - b.x) < far && Math.abs(t.y + up - y) < far;
    for (const d of DEW) if (!this.dew.has(d.id) && by(d, 0.85, 0)) { this.dew.add(d.id); this.tell('dew', { x: d.x, y: d.y }); }
    for (const l of LOST) if (!this.lost.has(l.id) && by(l, 1)) { this.lost.add(l.id); this.tell('lost', { id: l.id, x: l.x, y: l.y, area: l.area }); }
    for (const l of LAMPS) if (by(l, 1.1, 0.5) && this.lamp !== l.id) { const fresh = !this.lamps.has(l.id); this.lamps.add(l.id); this.lamp = l.id; this.tell('lamp', { id: l.id, fresh }); }
    for (const t of THINGS) if (!this.things.has(t.id) && by(t, 1)) { this.things.add(t.id); this.tell('thing', { id: t.id }); }
    this.near = null;
    for (const f of FOLK) {
      if (!by(f, 2.6, 0.5)) continue;
      this.near = f.id;
      if (!by(f, 1.9, 0.5)) continue;
      const skill = GIFTS[f.id], t = THINGS.find(thing => thing.who === f.id);
      if (skill && !this.skills[skill]) { this.skills[skill] = true; this.tell('skill', { id: skill, who: f.id }); }
      if (t && this.things.has(t.id) && !this.given.has(t.id)) { this.given.add(t.id); this.tell('given', { id: t.id, who: f.id, hat: THANKS[t.id] }); }
    }
    if (!this.sun && Math.abs(b.x - SUMMIT.x) < 1.6 && Math.abs(b.y - SUMMIT.y) < 0.8 && b.ground) { this.sun = true; this.tell('sun'); }
  }
  // What to do next, and where. After the sun has come out: whoever is still lost.
  get goal() {
    const at = (list, id) => list.find(t => t.id === id);
    if (!this.skills.climb) return { ...at(FOLK, 'spider'), id: 'climb' };
    if (!this.skills.glide) return { ...at(FOLK, 'moth'), id: 'glide' };
    if (!this.skills.dig) return { ...at(FOLK, 'mole'), id: 'dig' };
    if (!this.sun) return { id: 'sun', x: SUMMIT.x, y: SUMMIT.y };
    return this.lost.size < LOST.length ? { id: 'rest' } : { id: 'done' };
  }
}
