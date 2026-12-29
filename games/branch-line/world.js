// Branch Line: draws a Shift. Never changes it. Uses shared/scene.js and page.js.

const FOV = 16, PITCH = 60 * Math.PI / 180;
const PUFFS = 70;

class World {
  constructor(canvas, marks) {
    this.canvas = canvas;
    this.marks = marks; // the element that holds the signs
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x8fbf5a);
    this.camera = new THREE.PerspectiveCamera(FOV, 1, 10, 500);
    this.sky = new THREE.HemisphereLight(0xffffff, 0x8a8a70, 1.7);
    this.sun = new THREE.DirectionalLight(0xffffff, 2);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.bias = -0.001;
    this.sun.shadow.normalBias = 0.04;
    Object.assign(this.sun.shadow.camera, { left: -21, right: 21, top: 17, bottom: -17, near: 1, far: 90 });
    this.sun.target.position.set(14, 0, 7.5);
    this.scene.add(this.sky, this.sun, this.sun.target);
    this.inset = { left: 0, right: 0, top: 0, bottom: 0 };
    this.size = { w: 1, h: 1 };
    this.time = 0;
    this.v = new THREE.Vector3();
    this.calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.puffs = Array.from({ length: PUFFS }, () => {
      const m = new THREE.Mesh(LUMP, new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, depthWrite: false }));
      m.visible = false;
      this.scene.add(m);
      return { m, age: 9, life: 1, size: 1, dx: 0, dy: 0 };
    });
    this.nextPuff = 0;
  }

  begin(shift, engine) {
    if (this.room) {
      this.scene.remove(this.room);
      // Only what was made for this valley. Shapes and paints from scene.js are shared.
      for (const thing of this.own) thing.dispose();
    }
    this.shift = shift;
    this.engine = engine;
    this.room = new THREE.Group();
    this.own = [];
    this.scene.add(this.room);
    const { line } = shift;
    for (const n of line.places) n.look = shift.valley.look;
    this.scene.background.set(shift.valley.look.ground);
    for (const shape of [landShape(line), trackShape(line)]) {
      const mesh = new THREE.Mesh(shape, COLORED);
      mesh.castShadow = mesh.receiveShadow = true;
      this.room.add(mesh);
      this.own.push(shape);
    }
    this.levers = line.controls.map(control => {
      const points = control.type === 'points', model = points ? pointsModel(line, control) : signalModel(line, control);
      this.room.add(model);
      if (points) for (const m of model.ways) this.own.push(m.geometry, m.material);
      else this.own.push(model.own);
      const at = points ? control : postOf(line, control);
      return { control, model, x: at.x, y: at.y, height: points ? 0.1 : 0.9 };
    });
    this.trains = new Map();
    for (const p of this.puffs) { p.m.visible = false; p.age = 9; }
    this.marks.replaceChildren();
    this.stops = line.places.map(n => {
      const queue = element('span', { className: 'queue' }), name = element('span', { className: 'stop' });
      name.innerHTML = signSvg(n.place.sign);
      name.append(element('b', { textContent: n.place.name }));
      const el = element('div', { className: 'place' }, name, queue);
      this.marks.append(el);
      return { n, el, queue, badges: new Map() };
    });
    this.keys = this.levers.map((l, i) => {
      const el = element('kbd', { className: 'lever-key', textContent: KEYS[i].toUpperCase() });
      this.marks.append(el);
      return el;
    });
    this.resize();
  }

  // ---------------------------------------------------------------- camera

  resize() {
    if (!this.shift) return;
    this.camera.clearViewOffset();
    this.size = fitView(this.renderer, this.camera);
    const { w, h } = this.size, { left, right, top, bottom } = this.inset;
    const room = { w: Math.max(60, w - left - right), h: Math.max(60, h - top - bottom) };
    // On an upright screen the map lies on its side.
    this.upright = room.h > room.w;
    const corners = [[-1.9, -1.2], [29.9, -1.2], [-1.9, 15.6], [29.9, 15.6]];
    const look = far => {
      const flat = Math.cos(PITCH) * far;
      this.camera.position.set(14 + (this.upright ? flat : 0), Math.sin(PITCH) * far, 7.5 + (this.upright ? 0 : flat));
      this.camera.lookAt(14, 0, 7.5);
      this.camera.updateMatrixWorld();
      const at = corners.map(([x, y]) => this.spot(x, y, 0)), xs = at.map(p => p.x), ys = at.map(p => p.y);
      return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
    };
    let near = 20, far = 400;
    for (let i = 0; i < 24; i++) {
      const mid = (near + far) / 2, b = look(mid);
      if (b.x1 - b.x0 > room.w || b.y1 - b.y0 > room.h) near = mid; else far = mid;
    }
    const b = look(far);
    this.camera.setViewOffset(w, h, (b.x0 + b.x1) / 2 - left - room.w / 2, (b.y0 + b.y1) / 2 - top - room.h / 2, w, h);
    this.camera.updateMatrixWorld();
    this.unit = Math.hypot(this.spot(15, 7.5, 0).x - this.spot(14, 7.5, 0).x, this.spot(15, 7.5, 0).y - this.spot(14, 7.5, 0).y);
    this.arrangeStops();
  }
  // Where a spot on the map is on the screen, in pixels.
  spot(x, y, height) {
    this.v.set(x, height, y).project(this.camera);
    return { x: (this.v.x + 1) / 2 * this.size.w, y: (1 - this.v.y) / 2 * this.size.h };
  }
  arrangeStops() {
    const { w, h } = this.size;
    document.body.style.setProperty('--unit', `${this.unit.toFixed(1)}px`);
    for (const s of this.stops) {
      const { n } = s, door = this.spot(n.x, n.y, 0), end = this.spot(n.x - n.dx * 2, n.y - n.dy * 2, 0);
      // Above the hall, or below it if the track leaves upwards.
      const below = end.y - door.y > Math.abs(end.x - door.x), p = below ? end : this.spot(n.x - n.dx * 0.9, n.y - n.dy * 0.9, 2);
      const half = s.el.offsetWidth / 2 + 4;
      s.at = { x: Math.min(w - half, Math.max(this.inset.left + half, p.x)), y: Math.max(this.inset.top + 4, Math.min(h - 40, p.y + (below ? 2 : -26))) };
      s.el.style.transform = `translate(${s.at.x.toFixed(1)}px, ${s.at.y.toFixed(1)}px) translate(-50%, 0)`;
    }
    this.levers.forEach((l, i) => {
      const p = this.spot(l.x, l.y, 0.1);
      this.keys[i].style.transform = `translate(${p.x.toFixed(1)}px, ${(p.y + this.unit * (l.control.type === 'points' ? 0.95 : 0.6)).toFixed(1)}px) translate(-50%, 0)`;
    });
  }
  // The lever nearest to a spot on the screen, if it is near enough.
  leverAt(x, y) {
    let best = null, near = Math.max(30, this.unit * 1.25);
    for (const l of this.levers) {
      const p = this.spot(l.x, l.y, l.height), far = Math.hypot(p.x - x, p.y - y);
      if (far < near) { near = far; best = l; }
    }
    return best;
  }

  // ---------------------------------------------------------------- happenings

  puff(x, y, height, { size = 0.3, life = 1.3, color = 0xffffff, spread = 0.2 } = {}) {
    const p = this.puffs[this.nextPuff++ % PUFFS];
    Object.assign(p, { age: 0, life, size, dx: (Math.random() - 0.5) * spread + 0.25, dy: (Math.random() - 0.5) * spread });
    p.m.material.color.set(color);
    p.m.position.set(x, height, y);
    p.m.visible = true;
  }
  happen(e) {
    if (e.type === 'bump') for (let i = 0; i < 16; i++) this.puff(e.x + Math.random() - 0.5, e.y + Math.random() - 0.5, 0.6 + Math.random(), { size: 0.7, life: 2 + Math.random(), color: i % 3 ? 0xf4f1ea : 0x9a938c, spread: 2 });
    if (e.type === 'home' && e.prompt) {
      const s = this.stops.find(q => q.n === e.node);
      s.el.classList.remove('cheer');
      void s.el.offsetWidth; // starts the animation again
      s.el.classList.add('cheer');
    }
  }

  // ---------------------------------------------------------------- every frame

  makeTrain(t) {
    const { places } = this.shift.valley, { sign } = places[t.to];
    const cars = [engineModel(this.engine, t.kind), ...Array.from({ length: KINDS[t.kind].cars }, () => wagonModel(sign, t.kind))];
    this.room.add(...cars);
    const mark = this.badge(t);
    mark.classList.add('on-train');
    this.marks.append(mark);
    return { cars, mark, smoke: 0 };
  }
  badge(t) {
    const el = element('span', { className: `badge ${t.kind}` });
    el.innerHTML = signSvg(this.shift.valley.places[t.to].sign);
    if (t.kind !== 'local') el.append(element('small', { textContent: t.kind === 'express' ? '»' : '▬' }));
    return el;
  }
  drawBadge(el, t) {
    const left = 1 - (this.shift.time - t.due) / t.allowed;
    el.style.setProperty('--left', Math.min(1, Math.max(0, left)).toFixed(3));
    el.classList.toggle('late', left <= 0);
    el.classList.toggle('soon', left > 0 && left < 0.3);
  }
  // `part` is how far it is between two steps of the rules.
  draw(dt, part, play) {
    const { shift } = this;
    this.time += dt;
    this.light(dt);
    for (const { control, model } of this.levers) {
      if (control.type === 'points') {
        const blink = control.waiting && this.time % 0.4 < 0.2;
        model.ways.forEach((m, i) => { m.visible = (control.waiting ? (blink ? 1 - control.node.set : control.node.set) : control.node.set) === i; });
      } else {
        model.red.visible = model.bar.visible = control.red;
        model.green.visible = !control.red;
      }
    }
    const danger = play ? shift.danger() : new Set();
    for (const t of shift.trains) {
      let m = this.trains.get(t);
      if (!m) this.trains.set(t, m = this.makeTrain(t));
      const lag = t.wreck ? 0 : (1 - part) * t.speed * TICK;
      m.cars.forEach((car, i) => {
        const p = shift.spot(t, 0.5 + i * SPACE + lag);
        car.visible = !!p;
        if (!p) return;
        car.position.set(p.x, 0.1, p.y);
        car.rotation.set(0, -Math.atan2(p.dy, p.dx), t.wreck ? 0 : 0);
        if (t.wreck) car.rotation.z = (i % 2 ? 0.14 : -0.12);
      });
      const nose = shift.spot(t, 0.14 + lag);
      if (nose && !t.wreck && dt && (m.smoke -= dt * (0.35 + t.speed)) < 0) {
        m.smoke = this.calm ? 1.6 : 0.55;
        this.puff(nose.x, nose.y, 1.25, { size: 0.17 + t.speed * 0.03 });
      }
      const middle = shift.spot(t, 0.6 + lag);
      m.mark.hidden = !middle || t.arrived || !!t.wreck;
      if (!m.mark.hidden) {
        const p = this.spot(middle.x, middle.y, 1.5);
        m.mark.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px) translate(-50%, -100%)`;
        this.drawBadge(m.mark, t);
        m.mark.classList.toggle('danger', danger.has(t));
      }
    }
    for (const [t, m] of this.trains) {
      if (shift.trains.includes(t)) continue;
      this.room.remove(...m.cars);
      m.mark.remove();
      this.trains.delete(t);
    }
    for (const s of this.stops) {
      const waiting = play ? shift.yard.filter(t => t.from === s.n.id) : [];
      for (const t of waiting) {
        if (!s.badges.has(t)) { const b = this.badge(t); s.badges.set(t, b); s.queue.append(b); }
        const b = s.badges.get(t), early = shift.time < t.due;
        b.classList.toggle('early', early);
        if (early) b.style.setProperty('--left', Math.min(1, 1 - (t.due - shift.time) / NOTICE).toFixed(3)); else this.drawBadge(b, t);
      }
      for (const [t, b] of s.badges) if (!waiting.includes(t)) { b.remove(); s.badges.delete(t); }
    }
    for (const p of this.puffs) {
      if (!p.m.visible) continue;
      p.age += dt;
      const f = p.age / p.life;
      if (f >= 1) { p.m.visible = false; continue; }
      p.m.position.x += p.dx * dt;
      p.m.position.z += p.dy * dt;
      p.m.position.y += dt * 0.7;
      p.m.scale.setScalar(p.size * (0.6 + f * 1.5));
      p.m.material.opacity = 0.75 * (1 - f);
    }
    this.renderer.render(this.scene, this.camera);
    return danger.size;
  }
  // The day goes from morning to evening. Overtime starts late and ends in the dark.
  light(dt) {
    const { shift } = this, whole = shift.valley.trains;
    const done = shift.demo ? 0.25 : shift.overtime ? 0.9 + Math.min(0.75, shift.home / whole * 0.45) : (shift.home + shift.lost) / whole;
    this.day = this.lit === shift ? this.day + (done - this.day) * Math.min(1, dt * 0.6) : done;
    this.lit = shift;
    const d = this.day, low = Math.max(0, d - 0.55) / 0.45, night = Math.max(0, d - 1) / 0.65;
    this.sun.color.setRGB(1, 0.96 - Math.min(1, low) * 0.28, 0.88 - Math.min(1, low) * 0.5);
    this.sun.intensity = 2.3 - night * 1.5;
    this.sky.color.setRGB(0.95 - night * 0.5, 0.97 - night * 0.42, 1);
    this.sky.intensity = 1.75 - night * 0.75;
    const a = -0.9 + Math.min(1.2, d) * 1.7;
    this.sun.position.set(14 + Math.sin(a) * 26, 34 - Math.min(1, low) * 12, 7.5 + 14);
  }
}
