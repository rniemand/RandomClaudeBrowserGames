// Hexwright: draws a board and plays back what happened on it. Never changes the game. Uses shared/scene.js and page.js.

const FOV = 20, PITCH = 50 * Math.PI / 180;
const SPARKS = 70;
// From dusk to dawn: sky, light from above, sunlight.
const SKIES = [
  [0x6a4a86, 0xf0dcff, 0xffb27a], [0x3f3f7d, 0xc3cdff, 0xb9c4ff], [0x33457f, 0xb8ccff, 0xaebfff], [0x86608f, 0xf0d2ea, 0xffc09a], [0xf0a46a, 0xffeeda, 0xffd08a],
].map(list => list.map(c => new THREE.Color(c)));
const AIM = 0xf0263c;
const GLOWS = { fly: 0xffffff, spell: 0xffe14a, chosen: 0xffffff, hot: AIM };

const dot = n => Array.from({ length: n }, () => element('i'));
const easing = k => k * k * (3 - 2 * k);

class World {
  constructor(canvas, marks) {
    this.marks = marks;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x6a4a86);
    this.scene.fog = new THREE.Fog(0x6a4a86, 40, 62);
    this.camera = new THREE.PerspectiveCamera(FOV, 1, 5, 200);
    this.sky = new THREE.HemisphereLight(0xffffff, 0x8a7a90, 2);
    this.sun = new THREE.DirectionalLight(0xffffff, 1.8);
    this.sun.position.set(-7, 14, 6);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.bias = -0.001;
    this.sun.shadow.normalBias = 0.04;
    Object.assign(this.sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 34 });
    this.scene.add(this.sky, this.sun, landModel());
    this.floor = put(this.scene, BOX, new THREE.MeshLambertMaterial({ color: 0x4a3568 }), [0, -1.6, 0], [90, 0.4, 90]);

    this.glows = HEXES.map((_, i) => {
      const { x, z } = place(i), g = new THREE.Group();
      g.position.set(x, 0.03, z);
      g.flat = new THREE.Mesh(FLAT, new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.3, depthWrite: false }));
      g.rim = new THREE.Mesh(RIM, new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.9, depthWrite: false }));
      g.rim.position.y = 0.012;
      g.add(g.flat, g.rim);
      g.visible = false;
      this.scene.add(g);
      return g;
    });
    this.lit = new Map(); // hex -> kind of glow
    this.over = -1; // the hex under the pointer
    this.ghosts = [0, 1, 2, 3, 4, 5, 6].map(() => {
      const m = new THREE.Mesh(RIM, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95, depthTest: false }));
      m.visible = false;
      this.scene.add(m);
      return m;
    });
    this.ring = new THREE.Mesh(RIM, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false }));
    this.ring.scale.setScalar(1.06);
    this.scene.add(this.ring);
    this.aims = new THREE.Group();
    this.scene.add(this.aims);
    this.aimPaint = new THREE.MeshBasicMaterial({ color: AIM, transparent: true, opacity: 0.85 });
    this.faint = new THREE.MeshBasicMaterial({ color: AIM, transparent: true, opacity: 0.35, depthWrite: false });
    this.sparks = Array.from({ length: SPARKS }, () => {
      const m = new THREE.Mesh(BALL, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false }));
      m.visible = false;
      this.scene.add(m);
      return { m, age: 9, life: 1, size: 1, dx: 0, dy: 0, dz: 0 };
    });
    this.nextSpark = 0;
    this.units = new Map();
    this.things = new Map(); // wells, hedges, burrows and ruins, by hex
    this.tweens = [];
    this.time = 0;
    this.hour = this.hourGoal = 0;
    this.shake = 0;
    this.chosen = null;
    this.inset = { left: 0, right: 0, top: 0, bottom: 0 };
    this.size = { w: 1, h: 1 };
    this.v = new THREE.Vector3();
    this.caster = new THREE.Raycaster();
    this.ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.1);
    this.calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  // ---------------------------------------------------------------- camera

  resize() {
    this.camera.clearViewOffset();
    this.size = fitView(this.renderer, this.camera);
    const { w, h } = this.size, { left, right, top, bottom } = this.inset;
    const room = { w: Math.max(60, w - left - right), h: Math.max(60, h - top - bottom) };
    const edge = HEXES.map((_, i) => place(i)).flatMap(({ x, z }) => [[x - 1, 0, z], [x + 1, 0, z], [x, 0, z + 0.9], [x, 1.5, z - 0.3]]);
    const look = far => {
      this.camera.position.set(0, Math.sin(PITCH) * far, Math.cos(PITCH) * far);
      this.camera.lookAt(0, 0, 0);
      this.camera.updateMatrixWorld();
      const at = edge.map(p => this.spot(...p)), xs = at.map(p => p.x), ys = at.map(p => p.y);
      return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
    };
    let near = 12, far = 120;
    for (let i = 0; i < 24; i++) {
      const mid = (near + far) / 2, b = look(mid);
      if (b.x1 - b.x0 > room.w || b.y1 - b.y0 > room.h) near = mid; else far = mid;
    }
    const b = look(far);
    this.scene.fog.near = far + 5;
    this.scene.fog.far = far + 26;
    this.camera.setViewOffset(w, h, (b.x0 + b.x1) / 2 - left - room.w / 2, (b.y0 + b.y1) / 2 - top - room.h / 2, w, h);
    this.camera.updateMatrixWorld();
    const unit = this.spot(1, 0, 0).x - this.spot(0, 0, 0).x;
    this.marks.style.setProperty('--unit', `${unit.toFixed(1)}px`);
  }
  spot(x, y, z) {
    this.v.set(x, y, z).project(this.camera);
    return { x: (this.v.x + 1) / 2 * this.size.w, y: (1 - this.v.y) / 2 * this.size.h };
  }
  // The hex at a spot on the screen, or -1. `wanted` says which hexes would make sense: a tap on a tall hat counts for its owner.
  hexAt(x, y, wanted = () => false) {
    this.caster.setFromCamera({ x: x / this.size.w * 2 - 1, y: 1 - y / this.size.h * 2 }, this.camera);
    const p = this.caster.ray.intersectPlane(this.ground, this.v);
    if (!p) return -1;
    let best = -1, near = 1.02;
    for (let i = 0; i < HEXES.length; i++) {
      const at = place(i), d = Math.hypot(at.x - p.x, at.z - p.z);
      if (d < near) { near = d; best = i; }
    }
    if (best >= 0 && wanted(best)) return best;
    for (const m of this.units.values()) {
      if (m.gone || m.at < 0 || !wanted(m.at)) continue;
      const at = place(m.at), s = this.spot(at.x, 0.8, at.z), unit = this.spot(at.x + 1, 0.8, at.z).x - s.x;
      if (Math.abs(s.x - x) < unit * 0.5 && Math.abs(s.y - y) < unit * 0.8) return m.at;
    }
    return best;
  }

  // ---------------------------------------------------------------- the board as it stands

  makeUnit({ id, side, type, at, hp, max, ward, ice }) {
    const g = new THREE.Group(), body = unitModel(side, type, id);
    g.add(body);
    const bubble = put(g, BALL, paint(0x9fe8ff, { clear: 0.35, glow: 0.4 }), [0, 0.6, 0], side === HOUSE ? [0.88, 1, 0.88] : [0.72, 0.85, 0.72]);
    const block = put(g, HEX, paint(0xbfe9ff, { clear: 0.6, glow: 0.35 }), [0, 0.5, 0], [0.62, 1.1, 0.62]);
    const { x, z } = place(Math.max(0, at));
    g.position.set(x, 0, z);
    this.scene.add(g);
    const mark = element('div', { className: `mark ${['witch', 'foe', 'house'][side]}` });
    this.marks.append(mark);
    const m = { id, side, type, at, hp, max, ward, ice, g, body, bubble, block, mark, turn: 0, turnTo: 0, lift: 0, sway: id * 1.7, wings: body.wings, eyes: body.eyes };
    this.units.set(id, m);
    return m;
  }
  dropUnit(m) {
    this.scene.remove(m.g);
    m.mark.remove();
    this.units.delete(m.id);
  }
  setThing(at, kind) {
    const old = this.things.get(at);
    if (old?.kind === kind) return;
    if (old) { this.scene.remove(old.g); this.things.delete(at); }
    if (!kind) return;
    const g = fuse(kind, { well: wellModel, hedge: hedgeModel, mound: moundModel, ruin: ruinModel }[kind]()), { x, z } = place(at);
    g.position.set(x, 0, z);
    g.rotation.y = kind === 'hedge' ? at : 0;
    this.scene.add(g);
    this.things.set(at, { kind, g });
  }
  // Makes everything match a board at once.
  sync(b, { fresh = false } = {}) {
    this.tweens = [];
    if (fresh) { for (const m of [...this.units.values()]) this.dropUnit(m); this.marks.replaceChildren(); }
    for (const m of [...this.units.values()]) if (m.gone || !b.units.some(u => u.id === m.id && u.type === m.type && u.hp > 0)) this.dropUnit(m);
    for (const u of b.units) {
      if (u.hp <= 0) continue;
      const m = this.units.get(u.id) ?? this.makeUnit(u), { x, z } = place(u.at);
      Object.assign(m, { at: u.at, hp: u.hp, max: u.max, ward: u.ward, ice: u.ice, lift: 0 });
      m.g.position.set(x, 0, z);
      m.g.scale.setScalar(1);
      m.done = u.side === WITCH && u.done;
      if (u.side === FOE && u.aim) m.turnTo = this.bearing(u);
    }
    for (let i = 0; i < HEXES.length; i++) {
      const kind = b.ground[i] === WELL ? 'well' : b.ground[i] === HEDGE ? 'hedge' : b.mounds.some(m => m.at === i) ? 'mound' : null;
      const ruin = !fresh && this.things.get(i)?.kind === 'ruin' && !b.units.some(u => u.side === HOUSE && u.at === i);
      this.setThing(i, kind ?? (ruin ? 'ruin' : null));
    }
    this.showAims(b);
    this.drawMarks(b);
  }
  bearing(u) {
    const [q, r] = u.aim.dir === undefined ? [u.aim.q, u.aim.r] : DIRS[u.aim.dir];
    return -Math.atan2(Math.sqrt(3) * (r + q / 2), q * 1.5);
  }
  showAims(b) {
    this.aims.clear();
    if (!b) return;
    const flat = (shape, paint, x, y, z, size, turn = 0) => {
      const m = new THREE.Mesh(shape, paint);
      m.position.set(x, y, z);
      m.scale.set(...size);
      m.rotation.y = turn;
      this.aims.add(m);
      return m;
    };
    const arrow = (from, to, wide, lift) => {
      const a = place(from), c = place(to), far = Math.hypot(c.x - a.x, c.z - a.z), dx = (c.x - a.x) / far, dz = (c.z - a.z) / far, turn = -Math.atan2(dz, dx);
      const start = 0.55, end = far - 0.62;
      if (end > start) flat(BOX, this.aimPaint, a.x + dx * (start + end) / 2, lift, a.z + dz * (start + end) / 2, [end - start, 0.05, wide], turn);
      const tip = flat(SPIKE, this.aimPaint, c.x - dx * 0.42, lift, c.z - dz * 0.42, [wide * 1.7, 0.42, 0.04]);
      tip.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx, 0, dz)); // lies flat, as its thin side is up
      tip.scale.set(wide * 1.7, 0.42, wide * 1.7);
    };
    const rims = new Set();
    for (const u of foesOf(b)) {
      if (!u.aim || u.ice) continue;
      const { hits, path } = blow(b, u), { hit } = FOES[u.type], from = place(u.at);
      if (hit === 'lob') {
        for (const to of hits) {
          const c = place(to);
          for (let k = 1; k < 10; k++) { const f = k / 10; flat(BALL, this.aimPaint, from.x + (c.x - from.x) * f, 0.6 * (1 - f) + 0.15 + Math.sin(f * Math.PI) * 1.5, from.z + (c.z - from.z) * f, [0.07, 0.07, 0.07]); }
        }
      } else if (hit === 'rays') {
        for (const d of [0, 2, 4]) { const line = ray(b, u.at, (u.aim.dir + d) % 6).path; if (line.length) arrow(u.at, line[line.length - 1], 0.12, 0.1); }
      } else if (hit === 'sweep') for (const to of hits) arrow(u.at, to, 0.13, 0.1);
      else {
        const line = hit === 'claw' ? hits : path;
        if (line.length) arrow(u.at, line[line.length - 1], { charge: 0.26, gallop: 0.4 }[hit] ?? 0.13, 0.1);
      }
      for (const at of hits) if (!rims.has(at)) {
        rims.add(at);
        const p = place(at);
        flat(RIM, this.aimPaint, p.x, 0.05, p.z, [1, 1, 1]);
        flat(FLAT, this.faint, p.x, 0.045, p.z, [1, 1, 1]);
      }
    }
  }
  // Life, order and what is coming. `then` is the board as it will be after all blows.
  drawMarks(b, then = null) {
    let n = 0;
    for (const u of b.units) {
      const m = this.units.get(u.id);
      if (!m) continue;
      const after = then && unitOf(then, u.id), hp = then ? (after?.hp ?? 0) : u.hp, falls = hp <= 0;
      m.mark.classList.toggle('falls', falls);
      if (u.side === HOUSE) { m.mark.replaceChildren(...(falls ? [element('b', { textContent: '!' })] : [])); continue; }
      const pips = dot(Math.min(u.max, 12));
      pips.forEach((p, i) => { p.className = i < hp ? 'on' : i < u.hp ? 'losing' : ''; });
      const order = u.side === FOE ? ++n : 0;
      m.mark.replaceChildren(...(order && u.aim && !u.ice ? [element('b', { textContent: order })] : []), element('span', {}, ...pips));
    }
  }
  light(hexes, kind) {
    this.lit.clear();
    for (const at of hexes) this.lit.set(at, kind);
  }
  // Rings where things would end up.
  showGhosts(hexes) {
    this.ghosts.forEach((m, i) => {
      m.visible = i < hexes.length;
      if (!m.visible) return;
      const { x, z } = place(hexes[i]);
      m.position.set(x, 0.08, z);
      m.scale.setScalar(0.62);
    });
  }

  // ---------------------------------------------------------------- playing events

  tween(length, step, end) {
    this.tweens.push({ t: 0, length, step, end });
    return length;
  }
  spark(x, y, z, { color = 0xffffff, size = 0.1, life = 0.6, speed = 1, up = 1 } = {}) {
    const p = this.sparks[this.nextSpark++ % SPARKS], a = Math.random() * 7;
    Object.assign(p, { age: 0, life, size, dx: Math.cos(a) * speed * Math.random(), dy: up * (0.5 + Math.random()), dz: Math.sin(a) * speed * Math.random() });
    p.m.material.color.set(color);
    p.m.position.set(x, y, z);
    p.m.visible = true;
  }
  burst(at, color, n = 10, more = {}) {
    const { x, z } = place(at);
    for (let i = 0; i < n; i++) this.spark(x + (Math.random() - 0.5) * 0.6, 0.3 + Math.random() * 0.5, z + (Math.random() - 0.5) * 0.6, { color, speed: 2, ...more });
  }
  // A ball from one hex to another. `high` makes it an arc.
  throwBall(from, to, color, high, length) {
    const a = place(from), c = place(to), ball = new THREE.Mesh(BALL, paint(color, { glow: 1 }));
    ball.scale.setScalar(0.16);
    this.scene.add(ball);
    return this.tween(length, k => {
      ball.position.set(a.x + (c.x - a.x) * k, 0.55 + Math.sin(k * Math.PI) * high, a.z + (c.z - a.z) * k);
      if (Math.random() < 0.5) this.spark(ball.position.x, ball.position.y, ball.position.z, { color, size: 0.06, life: 0.35, speed: 0.3, up: 0 });
    }, () => this.scene.remove(ball));
  }
  glide(m, to, length, high, face = false) {
    const a = m.g.position.clone(), c = place(to);
    m.at = to;
    if (face && Math.hypot(c.x - a.x, c.z - a.z) > 0.1) m.turnTo = -Math.atan2(c.z - a.z, c.x - a.x);
    return this.tween(length, k => {
      const e = easing(k);
      m.g.position.set(a.x + (c.x - a.x) * e, Math.sin(k * Math.PI) * high, a.z + (c.z - a.z) * e);
    });
  }
  redraw(m) {
    const pips = [...m.mark.querySelectorAll('i')];
    pips.forEach((p, i) => { p.className = i < m.hp ? 'on' : ''; });
  }
  // Starts showing an event. Returns the seconds until the next may start.
  play(e) {
    const m = e.id === undefined ? null : this.units.get(e.id);
    switch (e.t) {
      case 'fly': return m ? this.glide(m, e.to, 0.38, 1.1, true) : 0;
      case 'cast': {
        const color = HAT[m.type], { aim } = SPELLS[e.spell];
        const a = place(e.from), c = place(e.at);
        if (e.at !== e.from) m.turnTo = -Math.atan2(c.z - a.z, c.x - a.x);
        this.burst(e.from, color, 6);
        if (aim === 'self') { for (const n of NEXT[e.from]) if (n >= 0) this.burst(n, color, 3); return 0.2; }
        if (aim === 'near') return this.tween(0.16, k => { m.body.position.set(Math.sin(k * Math.PI) * 0.6, 0, 0); }, () => { m.body.position.x = 0; this.burst(e.at, color, 8); });
        const far = FAR[e.from][e.at], long = 0.13 + far * 0.07;
        if (aim === 'way') { for (let at = e.at; at >= 0 && at !== undefined; at = NEXT[at][LINE[e.from][e.at]]) this.burst(at, color, 7); return 0.25; }
        return this.throwBall(e.from, e.at, color, aim === 'line' ? 0 : 1.6, long);
      }
      case 'move': {
        if (!m) return 0;
        const { how } = e, long = { shove: 0.15, pull: 0.12, charge: 0.12, gallop: 0.5, swap: 0.3, toss: 0.4 }[how] ?? 0.2;
        this.glide(m, e.to, long, { toss: 1.7, swap: 0.8, gallop: 0.5 }[how] ?? 0.05);
        return how === 'swap' ? 0.08 : long;
      }
      case 'bump': {
        const { x, z } = place(e.at);
        for (let i = 0; i < 8; i++) this.spark((x + m.g.position.x) / 2, 0.5, (z + m.g.position.z) / 2, { color: 0xffffff, speed: 2.4 });
        this.shake = 0.12;
        const dx = x - m.g.position.x, dz = z - m.g.position.z, from = m.g.position.clone();
        return this.tween(0.18, k => { const s = Math.sin(k * Math.PI) * 0.35; m.g.position.set(from.x + dx * s, 0, from.z + dz * s); });
      }
      case 'harm': {
        if (!m) return 0;
        m.hp = e.hp;
        this.redraw(m);
        const p = this.spot(m.g.position.x, 1.5, m.g.position.z), el = element('span', { className: 'float', textContent: `−${e.n}` });
        el.style.left = `${p.x}px`;
        el.style.top = `${p.y}px`;
        el.onanimationend = () => el.remove();
        this.marks.append(el);
        this.burst(m.at, m.side === FOE ? 0xffffff : AIM, 6);
        return this.tween(0.2, k => { m.body.rotation.z = Math.sin(k * 14) * 0.3 * (1 - k); }, () => { m.body.rotation.z = 0; });
      }
      case 'warded': m.ward = false; this.burst(m.at, 0x9fe8ff, 16); return 0.22;
      case 'ward': m.ward = true; this.burst(m.at, 0x9fe8ff, 8); return 0.2;
      case 'ice': m.ice = true; this.burst(m.at, 0xd8f4ff, 12); return 0.25;
      case 'thaw': if (m) { m.ice = false; this.burst(m.at, 0xd8f4ff, 8); } return 0.2;
      case 'gone': {
        if (!m) return 0;
        m.gone = true;
        m.mark.remove();
        const { at } = m;
        if (m.side === HOUSE) {
          this.shake = 0.3;
          this.burst(at, 0xffa531, 14, { size: 0.16, life: 1 });
          this.burst(at, 0x4a3a4a, 14, { size: 0.22, life: 1.3 });
          this.dropUnit(m);
          this.setThing(at, 'ruin');
          return 0.45;
        }
        const from = m.g.position.y, sunk = e.how === 'sunk';
        if (!sunk) this.burst(at, m.side === WITCH ? HAT[m.type] : INK, 14, { size: 0.18, life: 0.8 });
        return this.tween(sunk ? 0.45 : 0.25, k => {
          m.g.position.y = sunk ? from + Math.sin(k * 2.2) * 0.4 - k * k * 2.2 : from;
          m.g.scale.setScalar(Math.max(0.01, 1 - k * k));
          m.turn += sunk ? 0.3 : 0;
        }, () => { if (sunk) this.burst(at, 0x8fd0ff, 12, { up: 3 }); this.dropUnit(m); });
      }
      case 'strike': {
        if (!m) return 0;
        const { hit } = FOES[m.type];
        this.aims.clear();
        if (hit === 'spit' && e.path.length) return this.throwBall(e.from, e.path[e.path.length - 1], 0xb8e04a, 0, 0.12 + e.path.length * 0.06);
        if (hit === 'lob') { for (const at of e.hits) this.throwBall(e.from, at, 0xf7a8d8, 1.8, 0.4); return 0.4; }
        if (hit === 'rays') { for (const at of e.hits) this.throwBall(e.from, at, EMBER, 0, 0.3); return 0.32; }
        const back = m.body.position.x;
        for (const at of e.hits) if (hit !== 'gallop') this.burst(at, 0xffffff, 5);
        return this.tween(0.2, k => { m.body.position.x = back + (k < 0.35 ? -k : Math.sin((k - 0.35) / 0.65 * Math.PI) * 0.8) * 0.6; }, () => { m.body.position.x = back; });
      }
      case 'ground': this.setThing(e.at, e.to === WELL ? 'well' : 'hedge'); this.burst(e.at, 0x7a4a34, 14); return 0.3;
      case 'aim': return 0.15;
      case 'toad': {
        const { id, side, at } = m;
        this.dropUnit(m);
        this.makeUnit({ id, side, type: 'toad', at, hp: 1, max: 1, ward: false, ice: false });
        this.burst(at, 0x9be05a, 18);
        return 0.35;
      }
      case 'stopped': this.burst(e.at, 0x5b3a2f, 10); return 0.15;
      case 'rise': {
        this.setThing(e.at, null);
        const n = this.makeUnit({ id: e.id, side: FOE, type: e.type, at: e.at, hp: e.hp, max: e.hp, ward: false, ice: false });
        n.turn = n.turnTo = Math.PI / 2 * -1;
        this.burst(e.at, 0x5b3a2f, 14);
        return this.tween(0.35, k => { n.g.position.y = -1.2 * (1 - easing(k)); });
      }
      case 'walk': return m ? this.glide(m, e.to, 0.36, flies(m) ? 0.7 : 0.18, true) * 0.6 : 0;
      case 'dawn': {
        this.aims.clear();
        this.hourGoal = 4;
        for (const u of this.units.values()) if (u.side === FOE) { this.burst(u.at, 0xffe0a0, 12); u.gone = true; u.mark.remove(); this.tween(0.6, k => { u.g.scale.setScalar(Math.max(0.01, 1 - k)); u.g.position.y = k * 0.6; }, () => this.dropUnit(u)); }
        return 1.1;
      }
      default: return 0;
    }
  }

  // ---------------------------------------------------------------- every frame

  draw(dt) {
    this.time += dt;
    const { time } = this;
    for (const t of [...this.tweens]) {
      t.t += dt;
      const k = Math.min(1, t.t / t.length);
      t.step(k);
      if (k >= 1) { this.tweens.splice(this.tweens.indexOf(t), 1); t.end?.(); }
    }
    for (const m of this.units.values()) {
      let d = (m.turnTo - m.turn) % (Math.PI * 2);
      if (d > Math.PI) d -= Math.PI * 2; else if (d < -Math.PI) d += Math.PI * 2;
      m.turn += d * Math.min(1, dt * 14);
      if (m.side !== HOUSE) m.body.rotation.y = m.turn;
      const still = this.calm || m.ice;
      if (m.side === WITCH) m.body.position.y = 0.12 + (still ? 0 : Math.sin(time * 2 + m.sway) * 0.06) + (this.chosen === m.id ? 0.16 : 0);
      else if (m.side === FOE && !still) m.body.scale.y = 1 + Math.sin(time * 3 + m.sway) * 0.03;
      if (m.wings) m.wings.forEach((w, i) => { w.rotation.x = (i ? -1 : 1) * (still ? 0.2 : Math.sin(time * 13 + m.sway) * 0.6); });
      m.bubble.visible = m.ward;
      m.block.visible = m.ice;
      const p = m.g.position, s = this.spot(p.x, p.y + (m.side === HOUSE ? 0.75 : MARK_AT[m.type] ?? 1.35), p.z);
      m.mark.style.transform = `translate(${s.x.toFixed(1)}px, ${s.y.toFixed(1)}px) translate(-50%, -100%)`;
      m.mark.classList.toggle('done', !!m.done);
    }
    const star = this.units.get(this.chosen);
    this.ring.visible = !!star;
    if (star) { this.ring.position.set(star.g.position.x, 0.07, star.g.position.z); this.ring.material.color.set(HAT[star.type]); }
    for (const { kind, g } of this.things.values()) if (kind === 'mound') { const shut = (time + g.position.x) % 3.4 < 0.15; for (const e of g.eyes) e.scale.y = shut ? 0.008 : 0.055; }
    this.glows.forEach((g, i) => {
      const kind = this.lit.get(i);
      g.visible = !!kind;
      if (!kind) return;
      const over = this.over === i;
      g.flat.material.color.set(GLOWS[kind]);
      g.rim.material.color.set(GLOWS[kind]);
      g.flat.material.opacity = (over ? 0.6 : kind === 'spell' ? 0.36 : 0.24) + (this.calm ? 0 : Math.sin(time * 4) * 0.05);
      g.rim.material.opacity = over || kind === 'spell' ? 1 : 0.55;
    });
    for (const p of this.sparks) {
      if (!p.m.visible) continue;
      p.age += dt;
      const f = p.age / p.life;
      if (f >= 1) { p.m.visible = false; continue; }
      p.dy -= dt * 3;
      p.m.position.x += p.dx * dt;
      p.m.position.y = Math.max(0.05, p.m.position.y + p.dy * dt);
      p.m.position.z += p.dz * dt;
      p.m.scale.setScalar(p.size * (1 - f * 0.6));
      p.m.material.opacity = 1 - f * f;
    }
    // The sky goes on by itself towards where it should be.
    this.hour += (this.hourGoal - this.hour) * Math.min(1, dt * 1.5);
    const i = Math.min(SKIES.length - 2, Math.floor(this.hour)), k = this.hour - i;
    const mix = (n, into) => into.copy(SKIES[i][n]).lerp(SKIES[i + 1][n], k);
    mix(0, this.scene.background);
    this.scene.fog.color.copy(this.scene.background);
    this.floor.material.color.copy(this.scene.background);
    mix(1, this.sky.color);
    mix(2, this.sun.color);
    this.shake = Math.max(0, this.shake - dt);
    const s = this.calm ? 0 : this.shake;
    this.scene.position.set(Math.sin(time * 90) * s * 0.4, 0, Math.cos(time * 77) * s * 0.4);
    this.renderer.render(this.scene, this.camera);
  }
}
// How high the life pips hang.
const MARK_AT = { newt: 0.95, puff: 1.2, stump: 1.25, stag: 2.5, oak: 2.7, toad: 0.85, bogle: 1.3, tusker: 1.15, bat: 1.4, moth: 1.1, sorrel: 2, bryony: 2, damson: 2, nettle: 2, tansy: 2, yarrow: 2 };
