// Angle of Repose: the scene, the interface and the sound. Rules live in game.js.
(function () {
  'use strict';
  const $ = id => document.getElementById(id),
    fmt = G.fmt,
    KEY = 'angle-of-repose';
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const MON = Object.keys(G.MONUMENTS);

  // ---------- saving ----------
  let s = null,
    wiped = false,
    storyUntil = 0;
  function openSave() {
    let text = null;
    try {
      text = localStorage.getItem(KEY);
      if (text) s = G.load(text);
    } catch (e) {
      try {
        localStorage.setItem(KEY + '-damaged', text);
      } catch (_) {}
      say('Your save could not be read. A copy was kept in this browser.', 12);
    }
    if (!s) return (s = G.fresh());
    const g = G.away(s, (Date.now() - (s.at || Date.now())) / 1000);
    if (g >= 1) say(`While you were away the sand made ${fmt(g)} glass.`, 8);
  }
  let saveFailed = false;
  function store() {
    if (wiped) return;
    s.at = Date.now();
    try {
      localStorage.setItem(KEY, G.save(s));
    } catch (e) {
      if (!saveFailed) say('This browser is not letting the game save.', 12);
      saveFailed = true;
    }
  }
  function say(text, sec = 6) {
    $('hint').textContent = text;
    storyUntil = performance.now() + sec * 1000;
  }

  // ---------- sound ----------
  let ac = null,
    lastNote = 0,
    muted = false;
  try {
    muted = localStorage.getItem(KEY + '-mute') === '1';
  } catch (_) {}
  const SCALE = [0, 2, 4, 7, 9];
  function tone(f, vol, len, type = 'sine') {
    if (muted || !ac) return;
    const o = ac.createOscillator(),
      g = ac.createGain(),
      t = ac.currentTime;
    o.type = type;
    o.frequency.value = f;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g).connect(ac.destination);
    o.start(t);
    o.stop(t + len);
  }
  function slipNote(m) {
    const now = performance.now();
    if (now - lastNote < 38) return;
    lastNote = now;
    const k = Math.min(24, Math.floor(Math.sqrt(m) * 1.1));
    tone(196 * 2 ** ((SCALE[k % 5] + 12 * Math.floor(k / 5)) / 12), 0.05, 0.28, 'triangle');
  }
  addEventListener(
    'pointerdown',
    () => {
      ac = ac || new AudioContext();
      ac.resume();
    },
    true,
  );
  addEventListener(
    'keydown',
    () => {
      ac = ac || new AudioContext();
      ac.resume();
    },
    true,
  );

  // ---------- scene ----------
  const canvas = $('c'),
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(),
    camera = new THREE.PerspectiveCamera(32, 1, 1, 400);
  scene.background = new THREE.Color('#f0cfa8');
  scene.add(new THREE.HemisphereLight('#fff1dc', '#3f8f96', 1.35));
  const sun = new THREE.DirectionalLight('#ffdfb0', 2.3);
  sun.position.set(-14, 20, 6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 60 });
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.03;
  scene.add(sun);
  const std = (color, rough = 0.85, metal = 0) =>
    new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal });
  const mesh = (geo, mat, y = 0, shadow = true) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.y = y;
    m.castShadow = shadow;
    m.receiveShadow = true;
    return m;
  };

  const table = mesh(new THREE.BoxGeometry(1, 3.4, 1), std('#8d8375'), -1.72);
  scene.add(table);

  const seaMat = new THREE.ShaderMaterial({
    uniforms: {
      uT: { value: 0 },
      uHalf: { value: 3 },
      uDeep: { value: new THREE.Color('#1f737d') },
      uLight: { value: new THREE.Color('#4fa6a4') },
      uSky: { value: new THREE.Color('#f0cfa8') },
      uFoam: { value: new THREE.Color('#fff6e4') },
    },
    vertexShader:
      'varying vec3 vP; void main(){ vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: `uniform float uT,uHalf; uniform vec3 uDeep,uLight,uSky,uFoam; varying vec3 vP;
    void main(){ vec2 p=vP.xz;
      float w=sin(p.x*.5+uT*.5+sin(p.y*.34+uT*.21)*1.7)+sin(p.y*.72-uT*.37+sin(p.x*.23)*2.1);
      vec3 c=mix(uDeep,uLight,smoothstep(.2,2.,w)*.5);
      vec2 q=abs(p)-uHalf; float d=length(max(q,0.))+min(max(q.x,q.y),0.);
      float r=d+.13*sin(p.x*2.1+uT)+.13*sin(p.y*2.4-uT*1.2);
      float foam=smoothstep(.42,.3,r)+.5*smoothstep(.12,.0,abs(r-.9-.25*sin(uT*.6)));
      c=mix(c,uFoam,clamp(foam,0.,1.)*.75);
      c=mix(c,uSky,smoothstep(28.,120.,length(p)));
      gl_FragColor=vec4(c,.93);
      #include <colorspace_fragment>
    }`,
    transparent: true,
  });
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(500, 500), seaMat);
  sea.rotation.x = -Math.PI / 2;
  sea.position.y = -3;
  scene.add(sea);

  // Tiles are long columns that ride up and down through the table top.
  const MAXN = 225,
    W = 0.46,
    shape = new THREE.Shape();
  shape.moveTo(-W + 0.05, -W + 0.05);
  shape.lineTo(W - 0.05, -W + 0.05);
  shape.lineTo(W - 0.05, W - 0.05);
  shape.lineTo(-W + 0.05, W - 0.05);
  shape.closePath();
  const tileGeo = new THREE.ExtrudeGeometry(shape, {
    depth: 2.2,
    bevelThickness: 0.05,
    bevelSize: 0.05,
    bevelSegments: 2,
  });
  tileGeo.rotateX(-Math.PI / 2);
  tileGeo.translate(0, -2.25, 0);
  const tiles = new THREE.InstancedMesh(tileGeo, std('#ffffff', 0.9), MAXN);
  tiles.castShadow = tiles.receiveShadow = true;
  tiles.frustumCulled = false;
  scene.add(tiles);
  const MAXG = 900,
    grainMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.17, 0.17, 0.17), std('#ffe2ad', 0.7), MAXG);
  grainMesh.castShadow = true;
  grainMesh.frustumCulled = false;
  scene.add(grainMesh);
  const grains = Array.from({ length: MAXG }, () => ({ t: 1, d: 0 }));
  let gi = 0;

  const LEVEL = ['#f1e6d0', '#e9cb94', '#dd9f55', '#c4301c'].map(c => new THREE.Color(c)),
    WHITE = new THREE.Color('#fff7d6'),
    SEA = new THREE.Color('#2fb3b0');
  const yNow = new Float32Array(MAXN),
    flash = new Float32Array(MAXN),
    dummy = new THREE.Object3D(),
    col = new THREE.Color(),
    colNow = Array.from({ length: MAXN }, () => LEVEL[0].clone());
  const px = i => (i % s.size) - (s.size - 1) / 2,
    pz = i => Math.floor(i / s.size) - (s.size - 1) / 2;

  const cursor = new THREE.Group(),
    curMat = new THREE.MeshBasicMaterial({ color: '#14444c' });
  for (const [x, z, w, d] of [
    [0, -0.48, 1.02, 0.06],
    [0, 0.48, 1.02, 0.06],
    [-0.48, 0, 0.06, 1.02],
    [0.48, 0, 0.06, 1.02],
  ]) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.06, d), curMat);
    m.position.set(x, 0, z);
    cursor.add(m);
  }
  scene.add(cursor);

  const stone = std('#a9a196'),
    brass = std('#d9a441', 0.35, 0.7),
    iron = std('#3d4a50', 0.6, 0.4),
    water = std('#3fb4bd', 0.25),
    dark = new THREE.MeshBasicMaterial({ color: '#12262b' });
  const build = {
    pillar() {
      const g = new THREE.Group();
      g.add(
        mesh(new THREE.BoxGeometry(0.8, 0.16, 0.8), stone, 0.08),
        mesh(new THREE.CylinderGeometry(0.25, 0.31, 1.3, 10), stone, 0.75),
        mesh(new THREE.BoxGeometry(0.68, 0.16, 0.68), stone, 1.45),
      );
      return g;
    },
    bell() {
      const g = new THREE.Group(),
        swing = new THREE.Group(),
        pts = [
          [0, 0.0],
          [0.1, 0],
          [0.17, -0.1],
          [0.2, -0.3],
          [0.3, -0.44],
        ].map(p => new THREE.Vector2(...p));
      const mat = brass.clone();
      mat.side = THREE.DoubleSide;
      for (const x of [-0.36, 0.36]) {
        const p = mesh(new THREE.BoxGeometry(0.07, 0.86, 0.07), iron, 0.43);
        p.position.x = x;
        g.add(p);
      }
      g.add(mesh(new THREE.BoxGeometry(0.82, 0.08, 0.1), iron, 0.86));
      swing.position.y = 0.8;
      swing.add(
        mesh(new THREE.LatheGeometry(pts, 14), mat),
        mesh(new THREE.SphereGeometry(0.07, 8, 6), iron, -0.44),
      );
      g.add(swing);
      g.userData.swing = swing;
      return g;
    },
    spring() {
      const g = new THREE.Group(),
        r = mesh(new THREE.TorusGeometry(0.3, 0.08, 8, 20), stone, 0.06);
      r.rotation.x = Math.PI / 2;
      const w = mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.06, 18), water, 0.06),
        j = mesh(new THREE.CylinderGeometry(0.04, 0.09, 0.5, 8), water, 0.25);
      g.add(r, w, j);
      g.userData.jet = j;
      return g;
    },
    well() {
      const g = new THREE.Group(),
        r = mesh(new THREE.TorusGeometry(0.36, 0.1, 8, 24), stone, 0.1);
      r.rotation.x = Math.PI / 2;
      g.add(r, mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.02, 24), dark, 0.04, false));
      return g;
    },
    dam() {
      const g = new THREE.Group();
      for (const [x, z, w, d] of [
        [0, -0.43, 0.94, 0.1],
        [0, 0.43, 0.94, 0.1],
        [-0.43, 0, 0.1, 0.94],
        [0.43, 0, 0.1, 0.94],
      ]) {
        const m = mesh(new THREE.BoxGeometry(w, 0.34, d), iron, 0.05);
        m.position.x = x;
        m.position.z = z;
        g.add(m);
      }
      return g;
    },
  };
  const stands = new Map(); // tile -> { id, g }
  const markGeo = new THREE.SphereGeometry(0.17, 4, 2),
    marks = [0, 1, 2, 3].map(() => {
      const m = new THREE.Mesh(markGeo, new THREE.MeshBasicMaterial());
      m.visible = false;
      scene.add(m);
      return m;
    });

  let camDist = 0;
  function resize() {
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(innerWidth, innerHeight);
  }
  addEventListener('resize', resize);
  resize();
  const VIEW = new THREE.Vector3(Math.sin(0.3) * 0.72, 0.86, Math.cos(0.3) * 0.72).normalize();
  function aim(dt) {
    const narrow = innerWidth <= 760,
      w = narrow ? innerWidth : innerWidth - 340,
      h = narrow ? innerHeight * 0.56 : innerHeight;
    const half = Math.tan((camera.fov * Math.PI) / 360),
      r = s.size * 0.72 + 0.6;
    const want = Math.max(
      (r * 0.92) / ((half * (h - (narrow ? 120 : 240))) / innerHeight),
      r / ((half * w) / innerHeight),
    );
    camDist = camDist ? camDist + (want - camDist) * Math.min(1, dt * 3) : want;
    camera.aspect = innerWidth / innerHeight;
    camera.position.copy(VIEW).multiplyScalar(camDist);
    camera.lookAt(0, 0, 0);
    camera.setViewOffset(
      innerWidth,
      innerHeight,
      (innerWidth - w) / 2,
      (innerHeight - h) / 2 + (narrow ? 8 : 34),
      innerWidth,
      innerHeight,
    );
    camera.updateMatrixWorld();
  }

  function fling(x0, y0, z0, x1, y1, z1, d, arc, delay = 0) {
    grains[gi] = { x0, y0, z0, x1, y1, z1, t: -delay / d, d, arc };
    gi = (gi + 1) % MAXG;
  }
  const topY = i => {
    const c = s.mon[i] === 'dam' ? 2 : 1,
      cap = G.SHORES[s.shore].cap * (s.mon[i] === 'dam' ? 3 : 1);
    return 0.08 + Math.min(1.6, s.h[i] / (cap - 1)) * 0.85 * (c === 2 ? 1.5 : 1);
  };

  function draw(dt, now) {
    const n = s.size * s.size,
      hold = G.brinkTime(s);
    aim(dt);
    table.scale.set(s.size + 0.3, 1, s.size + 0.3);
    const rise = Math.min(1, Math.log10(1 + s.run) / Math.log10(G.TIDE_AT)),
      level = s.begun ? -3 + rise * 2.1 : 2.6;
    sea.position.y += (level - sea.position.y) * Math.min(1, dt * 1.6);
    seaMat.uniforms.uT.value = now / 1000;
    seaMat.uniforms.uHalf.value = sea.position.y > 0.6 ? -99 : s.size / 2 + 0.15;

    tiles.count = n;
    for (let i = 0; i < n; i++) {
      const cap = G.capOf(s, i),
        solid = cap === Infinity,
        brink = !solid && s.h[i] === cap - 1;
      let y = solid ? 0.06 : topY(i);
      yNow[i] += (y - yNow[i]) * Math.min(1, dt * 16);
      const shake = brink && !s.slip && s.age[i] > hold * 0.7 && !calm ? Math.sin(now * 0.05 + i) * 0.025 : 0;
      dummy.position.set(px(i) + shake, yNow[i], pz(i) - shake);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      tiles.setMatrixAt(i, dummy.matrix);
      const f = solid ? 0 : Math.min(1, s.h[i] / (cap - 1)) * 3,
        a = Math.min(2, Math.floor(f));
      // Only true brink tiles may be red; fuller tiles stop at orange.
      col.copy(brink || s.h[i] >= cap ? LEVEL[3] : LEVEL[Math.min(a, 1)]);
      if (!brink && s.h[i] < cap) col.lerp(LEVEL[Math.min(a, 1) + 1], Math.min(1, f - Math.min(a, 1)));
      if (solid) col.set('#b9b0a2');
      if (ahead && ahead.hit.has(i)) col.lerp(SEA, 0.88);
      flash[i] = Math.max(0, flash[i] - dt * 4);
      col.lerp(WHITE, flash[i]);
      colNow[i].lerp(col, Math.min(1, dt * 18));
      tiles.setColorAt(i, colNow[i]);
    }
    tiles.instanceMatrix.needsUpdate = true;
    tiles.instanceColor.needsUpdate = true;

    let k = 0;
    for (const g of grains) {
      if (g.t >= 1) continue;
      g.t += dt / g.d;
      if (g.t < 0 || g.t >= 1) continue;
      dummy.position.set(
        g.x0 + (g.x1 - g.x0) * g.t,
        g.y0 + (g.y1 - g.y0) * g.t + g.arc * 4 * g.t * (1 - g.t),
        g.z0 + (g.z1 - g.z0) * g.t,
      );
      dummy.rotation.set(g.t * 7, g.t * 5, 0);
      dummy.updateMatrix();
      grainMesh.setMatrixAt(k++, dummy.matrix);
    }
    grainMesh.count = k;
    grainMesh.instanceMatrix.needsUpdate = true;

    for (const [i, st] of stands)
      if (s.mon[i] !== st.id) {
        scene.remove(st.g);
        stands.delete(i);
      }
    s.mon.forEach((id, i) => {
      if (!id) return;
      let st = stands.get(i);
      if (!st) {
        st = { id, g: build[id](), ring: 0 };
        scene.add(st.g);
        stands.set(i, st);
      }
      st.g.position.set(px(i), yNow[i], pz(i));
      st.ring = Math.max(0, st.ring - dt);
      if (st.g.userData.swing) st.g.userData.swing.rotation.x = Math.sin(st.ring * 16) * st.ring * 0.7;
      if (st.g.userData.jet) st.g.userData.jet.scale.y = 0.4 + 0.9 * (s.springT / 4);
    });
    marks.forEach((m, j) => {
      const c = s.omen && s.omen.cells[j];
      m.visible = c !== undefined && c !== null;
      if (!m.visible) return;
      m.position.set(px(c), yNow[c] + 0.75 + (calm ? 0 : Math.sin(now / 300) * 0.08), pz(c));
      m.rotation.y = now / 600;
      m.scale.set(1, 1.6, 1);
      m.material.color.set(s.omen.kind === 'spare' ? '#7a1420' : '#ffc53d');
    });
    cursor.visible = hover >= 0 && hover < n && s.begun;
    if (cursor.visible) cursor.position.set(px(hover), yNow[hover] + 0.04, pz(hover));
    renderer.render(scene, camera);
  }

  // ---------- events from the rules ----------
  let slideShown = 0;
  function react() {
    for (const e of s.ev) {
      if (e.type === 'drop') {
        const x = px(e.i),
          z = pz(e.i);
        if (e.by === 'spring') fling(x, topY(e.i) + 0.2, z, x, topY(e.i), z, 0.3, 0.6);
        else fling(x, topY(e.i) + 2.6, z, x, topY(e.i), z, 0.16, 0);
        if (e.by === 'hand') tone(150, 0.07, 0.09);
      } else if (e.type === 'topple') {
        flash[e.i] = 1;
        slipNote(e.m);
        if (e.bell) {
          const st = stands.get(e.i);
          if (st) st.ring = 1.4;
          tone(880, 0.05, 1.3);
          tone(1318, 0.025, 1);
        }
      } else if (e.type === 'grain') {
        const x = px(e.i),
          z = pz(e.i),
          y = topY(e.i),
          out = e.t < 0;
        const tx = out ? x + e.o[0] * 1.5 : e.t === e.i ? x : px(e.t),
          tz = out ? z + e.o[1] * 1.5 : e.t === e.i ? z : pz(e.t);
        fling(x, y, z, tx, out ? sea.position.y - 0.2 : topY(e.t), tz, out ? 0.5 : 0.2, out ? 0.9 : 0.5);
      } else if (e.type === 'crumble') tone(98, 0.06, 0.4, 'triangle');
      else if (e.type === 'end') {
        slideShown = performance.now() + (e.n > 9 ? 2200 : 700);
        showSlide(e, e.pay);
        if (e.n >= s.size * s.size && e.by !== 'trickle')
          [0, 4, 7, 12].forEach((k, j) => setTimeout(tone, j * 70, 392 * 2 ** (k / 12), 0.05, 0.9));
      } else if (e.type === 'omen') {
        if (e.ok) {
          say(`Omen met. ${fmt(e.pay)} glass, and favour rises to ${s.favour}.`, 5);
          [0, 7, 12].forEach((k, j) => setTimeout(tone, j * 110, 523 * 2 ** (k / 12), 0.06, 1.2));
        } else
          say(
            s.favour ? `The omen passed. Favour falls to ${s.favour}.` : 'The omen passed. Favour is gone.',
            5,
          );
      } else if (e.type === 'newomen' && !s.seen.omen) {
        s.seen.omen = 1;
        say('An omen has come. Start a slide that fits it to earn favour.', 9);
      }
    }
    s.ev.length = 0;
  }
  function showSlide(p, pay) {
    $('slide').firstElementChild.textContent = p.n;
    $('slide').lastElementChild.textContent = `${p.n === 1 ? 'slip' : 'slips'}, ${fmt(pay)} glass`;
  }

  // ---------- shop ----------
  const items = [],
    heads = [];
  function item(parent, name, desc, o) {
    const b = document.createElement('button');
    b.className = 'item';
    b.innerHTML = '<b></b><span class="cost"></span><small></small>';
    const [t, c, d] = b.children;
    b.onclick = () => {
      if (o.buy()) {
        tone(330, 0.05, 0.15);
        tone(495, 0.04, 0.25);
        ahead = null;
        paint();
      }
    };
    parent.append(b);
    items.push(() => {
      const cost = o.cost(),
        show = o.show(cost);
      b.hidden = !show;
      if (!show) return;
      const done = !(cost < Infinity),
        count = o.count ? o.count() : 0;
      const set = (el, v) => {
        if (el.textContent !== v) el.textContent = v;
      };
      const label = name + (count ? ` ${count}` : '');
      if (b.dataset.l !== label) {
        b.dataset.l = label;
        t.textContent = name + ' ';
        const i = document.createElement('i');
        i.textContent = count || '';
        t.append(i);
      }
      set(c, done ? 'Done' : fmt(cost));
      set(d, desc + (o.now ? ' ' + o.now() : ''));
      b.disabled = done || o.purse() < cost || !!(o.block && o.block());
    });
  }
  function section(name) {
    const h = document.createElement('h2'),
      d = document.createElement('div');
    h.textContent = name;
    $('shop').append(h, d);
    heads.push(() => {
      h.hidden = ![...d.children].some(c => !c.hidden);
    });
    return d;
  }
  function option(parent, key, text, when) {
    const l = document.createElement('label');
    l.className = 'opt';
    l.innerHTML = '<input type="checkbox">';
    l.append(text);
    parent.append(l);
    l.firstChild.onchange = e => {
      s[key] = e.target.checked;
    };
    items.push(() => {
      l.hidden = !when();
      l.firstChild.checked = s[key];
    });
  }
  const glass = () => s.glass,
    near = f => c => s.run * f >= c;
  {
    const sec = {}; // headings are placed first, hidden while empty
    sec.up = section('Practices');
    sec.lev = section('The table');
    sec.mon = section('Monuments');
    sec.opt = section('Habits');
    for (const u of G.UPGRADES)
      item(sec.up, u.name, u.desc, {
        cost: () => u.cost,
        show: c => !s.up[u.id] && near(6)(c),
        purse: glass,
        buy: () => G.buyUp(s, u.id),
      });
    const now = {
      polish: () => `Now ${fmt(G.value(s))} a slip.`,
      trickle: () => `Now ${G.trickleRate(s).toFixed(1)} a second.`,
      hand: () => `Now ${G.handCap(s)} grains, ${G.handRate(s).toFixed(1)} a second.`,
      momentum: () => `Now +${Math.round(G.momentum(s) * 100)}% a slip.`,
    };
    for (const [id, l] of Object.entries(G.LEVERS))
      item(sec.lev, l.name, l.desc, {
        cost: () => (s.lv[id] >= (l.max || Infinity) ? Infinity : G.leverCost(s, id)),
        show: c => s.lv[id] > 0 || id === 'polish' || near(5)(c),
        purse: glass,
        buy: () => G.buyLever(s, id),
        now: now[id],
        count: () => s.lv[id],
      });
    item(sec.lev, 'Wider table', 'Two more tiles on each side. The most powerful thing you can buy.', {
      cost: () => G.tableCost(s) || Infinity,
      show: c => s.size > 5 || near(5)(c),
      purse: glass,
      buy: () => G.buyTable(s),
      now: () => `Now ${s.size} by ${s.size}.`,
      block: () => !!s.slip,
    });
    for (const id of MON)
      item(sec.mon, G.MONUMENTS[id].name, G.MONUMENTS[id].desc, {
        cost: () => G.monCost(s, id),
        show: c => s.own[id] > 0 || near(4)(c),
        purse: glass,
        buy: () => G.buyMon(s, id),
        count: () => s.own[id],
      });
    option(sec.opt, 'patience', 'Patience: spare tiles on the brink', () => !!s.up.patience);
    option(sec.opt, 'steward', 'Steward: buy for me', () => !!s.perk.steward);
    for (const p of G.PERKS)
      item($('perks'), p.name, p.desc, {
        cost: () => G.perkCost(s, p.id),
        show: () => true,
        purse: () => s.pearls,
        count: () => (p.max > 1 ? s.perk[p.id] || 0 : 0),
        buy: () => {
          if (!G.buyPerk(s, p.id)) return false;
          if (p.id === 'sea') ending();
          return true;
        },
      });
  }

  // ---------- tray ----------
  let tool = '';
  const trayBtn = {};
  for (const id of ['', ...MON]) {
    const b = (trayBtn[id] = document.createElement('button'));
    b.onclick = () => {
      tool = id;
      paint();
    };
    $('tray').append(b);
  }

  // ---------- pearls and shores ----------
  let sure = 0;
  $('tidebtn').onclick = () => {
    if (performance.now() > sure) {
      sure = performance.now() + 4000;
      paint();
      return;
    }
    sure = 0;
    const n = G.tide(s);
    if (!n) return;
    tool = '';
    ahead = null;
    store();
    tone(98, 0.12, 3);
    tone(147, 0.08, 3);
    setTimeout(
      openShore,
      calm ? 200 : 1700,
      `The tide came in and left ${n} ${n === 1 ? 'pearl' : 'pearls'}`,
    );
  };
  $('pearlbtn').onclick = () => openShore('Pearls');
  function openShore(head) {
    $('shorehead').textContent = head;
    $('shoretext').textContent = s.begun
      ? 'What you buy here lasts through every tide.'
      : 'The table is bare. Spend your pearls on things that last, then set it again.';
    const box = $('shores');
    box.textContent = '';
    if (!s.begun && s.perk.shores) drawShores();
    $('gobtn').textContent = s.begun ? 'Back to the table' : 'Set the table';
    paint();
    if (!$('shore').open) $('shore').showModal();
  }
  function drawShores() {
    const box = $('shores');
    box.innerHTML = '<h3>Where will you set the table?</h3>';
    for (const [id, sh] of Object.entries(G.SHORES)) {
      const l = document.createElement('label'),
        r = document.createElement('input'),
        d = document.createElement('small');
      r.type = 'radio';
      r.name = 'shore';
      r.value = id;
      r.checked = id === s.shore;
      d.textContent =
        `${sh.desc} Pearls ×${sh.pearls}. ` +
        (s.keep[id]
          ? `Keepsake held: ${sh.keep}`
          : `Keepsake for a tide of ${G.KEEP_AT} pearls here: ${sh.keep}`);
      l.append(r, ' ' + sh.name, d);
      box.append(l);
    }
  }
  $('perks').addEventListener('click', () => {
    if (!s.begun && s.perk.shores && !$('shores').firstChild) drawShores();
  });
  $('gobtn').onclick = () => $('shore').close();
  $('shore').addEventListener('close', () => {
    if (!s.begun) {
      const r = document.querySelector('[name=shore]:checked');
      G.begin(s, r ? r.value : s.shore);
      say(
        s.tides === 1
          ? 'The table is small again. You are not.'
          : `Set at ${G.SHORES[s.shore].name}. ${G.SHORES[s.shore].desc}`,
        8,
      );
    }
    store();
    canvas.focus();
  });
  function ending() {
    $('shore').close();
    const m = Math.round(s.played / 60);
    $('endstats').textContent =
      `Tides: ${s.tides}. Omens met: ${s.omens}. Glass made: ${fmt(s.total)}. Your longest slide ran ${s.bestEver} slips. It took ${Math.floor(m / 60)}h ${m % 60}m.`;
    $('end').showModal();
  }
  $('endclose').onclick = () => $('end').close();
  $('helpbtn').onclick = () => {
    $('savemsg').textContent = '';
    $('help').showModal();
  };
  $('helpclose').onclick = () => $('help').close();
  $('wipe').onclick = () => {
    if (confirm('Erase all progress, pearls included? This cannot be undone.')) {
      wiped = true;
      localStorage.removeItem(KEY);
      location.reload();
    }
  };
  $('export').onclick = () => {
    s.at = Date.now();
    const a = document.createElement('a'),
      url = URL.createObjectURL(new Blob([G.save(s)], { type: 'application/json' }));
    a.href = url;
    a.download = `angle-of-repose-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    $('savemsg').textContent = 'Save exported to your downloads.';
  };
  $('import').onclick = () => $('importfile').click();
  $('importfile').onchange = async e => {
    const f = e.target.files[0];
    if (!f) return;
    try {
      const text = await f.text(),
        n = G.load(text);
      if (
        !confirm(
          `Replace your current game with this save? It has ${fmt(n.glass)} glass and ${n.pearls} pearls. Your current game will be lost unless you export it first.`,
        )
      )
        return;
      localStorage.setItem(KEY, text);
      wiped = true;
      location.reload(); // wiped stops the old game saving over the new one
    } catch (_) {
      $('savemsg').textContent = 'That file could not be imported. Your current game is unchanged.';
    } finally {
      e.target.value = '';
    }
  };
  $('mute').onclick = () => {
    muted = !muted;
    try {
      localStorage.setItem(KEY + '-mute', muted ? '1' : '0');
    } catch (_) {}
    paint();
  };

  // ---------- pointing ----------
  let hover = -1,
    ahead = null,
    aheadAt = 0,
    holding = 0,
    mx = 0,
    my = 0,
    byKey = false;
  const ray = new THREE.Raycaster(),
    ndc = new THREE.Vector2();
  function pick(e) {
    mx = e.clientX;
    my = e.clientY;
    byKey = false;
    ndc.set((mx / innerWidth) * 2 - 1, 1 - (my / innerHeight) * 2);
    ray.setFromCamera(ndc, camera);
    // The sphere is cached from the first raycast, but tiles move and the table grows.
    tiles.computeBoundingSphere();
    const hit = ray.intersectObject(tiles)[0],
      was = hover;
    hover = hit ? hit.instanceId : -1;
    if (was !== hover) ((ahead = null), (aheadAt = 0));
  }
  function act() {
    if (hover < 0 || !s.begun) return;
    if (tool) {
      const why = G.place(s, hover, tool);
      if (why) {
        say(why, 4);
        tone(110, 0.06, 0.2);
      } else {
        tone(220, 0.07, 0.15);
        if ((G.spots(s)[tool] || 0) >= s.own[tool] && s.mon[hover]) tool = '';
      }
      ahead = null;
      paint();
    } else if (!G.drop(s, hover) && s.hand < 1) say('Your hand is empty. It fills again on its own.', 2);
    ahead = null;
    aheadAt = 0;
  }
  canvas.addEventListener('pointermove', pick);
  canvas.addEventListener('pointerleave', () => {
    hover = -1;
    ahead = null;
  });
  canvas.addEventListener('pointerdown', e => {
    if (e.button) return;
    pick(e);
    act();
    holding = tool ? 0 : performance.now() + 380;
  });
  addEventListener('pointerup', () => {
    holding = 0;
  });
  addEventListener('blur', () => {
    holding = 0;
  });
  addEventListener('keydown', e => {
    if (document.querySelector('dialog[open]') || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Escape') {
      tool = '';
      paint();
    } else if (e.key >= '1' && e.key <= '5') {
      const id = MON[e.key - 1];
      if (s.own[id]) {
        tool = tool === id ? '' : id;
        paint();
      }
    } else if (document.activeElement === canvas || document.activeElement === document.body) {
      const m = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
      if (m) {
        byKey = true;
        if (hover < 0) hover = (s.size * s.size - 1) / 2;
        else {
          const x = Math.max(0, Math.min(s.size - 1, (hover % s.size) + m[0])),
            y = Math.max(0, Math.min(s.size - 1, Math.floor(hover / s.size) + m[1]));
          hover = y * s.size + x;
        }
        ahead = null;
        aheadAt = 0;
        e.preventDefault();
      } else if (e.key === ' ' || e.key === 'Enter') {
        act();
        e.preventDefault();
      }
    }
  });

  const v3 = new THREE.Vector3();
  function point(now) {
    if (hover >= s.size * s.size) hover = -1;
    if (holding && now > holding) {
      if (s.slip) holding = 0;
      else {
        holding = now + 130;
        act();
      }
    }
    const tip = $('tip'),
      brink = hover >= 0 && !tool && s.begun && !s.slip && s.h[hover] === G.capOf(s, hover) - 1;
    if (!brink) {
      ahead = null;
      tip.hidden = true;
      return;
    }
    if (!ahead || now > aheadAt) {
      ahead = G.preview(s, hover);
      aheadAt = now + 120;
    }
    const fits = !ahead.more && s.omen && G.omenMet(s.omen, ahead);
    tip.textContent =
      `${ahead.n}${ahead.more ? ' or more' : ''} slip${ahead.n === 1 && !ahead.more ? '' : 's'}` +
      (ahead.more ? '' : `, ${ahead.spill} over the edge`) +
      (fits ? '. Fits the omen' : '');
    tip.className = fits ? 'fits' : '';
    tip.hidden = false;
    let x = mx,
      y = my;
    if (byKey) {
      v3.set(px(hover), yNow[hover], pz(hover)).project(camera);
      x = ((v3.x + 1) / 2) * innerWidth;
      y = ((1 - v3.y) / 2) * innerHeight;
    }
    tip.style.transform = `translate(${Math.min(x + 16, innerWidth - 240)}px,${Math.max(4, y - 34)}px)`;
  }

  // ---------- words ----------
  const OMEN = {
    big: o => `Start a slide of ${o.a} slips or more.`,
    band: o => `Start a slide of ${o.a} to ${o.b} slips. No more, no fewer.`,
    reach: o => `Start one slide that reaches all ${o.cells.length} golden marks.`,
    spare: o => `Start a slide of ${o.a} slips or more that never moves the dark mark.`,
    spill: o => `Send ${o.a} grains over the edge in one slide.`,
  };
  const STORY = [
    ['first', () => s.total >= 1, 'It slipped. Where it slipped, there was glass.'],
    ['ten', () => s.bestEver >= 10, 'Ten in one slide. Each one paid better than the last.'],
    ['trickle', () => s.lv.trickle >= 1, 'Grains fall on their own now, day and night.'],
    ['wide', () => s.size >= 7, 'The table remembers being larger than this.'],
    [
      'calm',
      () => s.up.patience,
      'The Trickle has learned to stop at the brink. Fill the table red, then touch the middle.',
    ],
    ['fifty', () => s.bestEver >= 100, 'A hundred slips from one grain. It was only one grain.'],
    ['bell', () => s.own.bell >= 1, 'Someone hung bells here once, so they would hear it coming.'],
    ['sea', () => s.run >= G.TIDE_AT, 'The sea has reached the table. Call it when you are ready.'],
    ['five', () => s.bestEver >= 500, 'Five hundred. The gulls left the water.'],
  ];
  function hint() {
    if (performance.now() < storyUntil) return;
    for (const [id, when, text] of STORY)
      if (!s.seen[id] && when()) {
        s.seen[id] = 1;
        say(text, 7);
        return;
      }
    let t = '';
    if (tool)
      t = `Press a tile to place the ${G.MONUMENTS[tool].name.toLowerCase()}, or press one to pick it up.${matchMedia('(pointer: coarse)').matches ? '' : ' Esc returns to your hand.'}`;
    else if (s.total < 1) t = 'Press a tile to drop a grain. Four grains make it slip.';
    else if (s.bestEver < 10)
      t = 'Red tiles are on the brink. Fill the tiles beside them, then set them all off with one grain.';
    else if (!s.tides && MON.some(id => s.own[id] > (G.spots(s)[id] || 0)))
      t = 'You have a monument to place. Choose it below, then press a tile.';
    else if (s.size === 5 && !s.tides) t = 'One long slide pays more than many short ones.';
    if ($('hint').textContent !== t) $('hint').textContent = t;
  }
  function paint() {
    for (const f of items) f();
    for (const f of heads) f();
    $('rate').textContent =
      s.rate >= 0.05 ? `about ${fmt(s.rate)} a second` + (s.favour ? `, favour ${s.favour}` : '') : '';
    const sp = G.spots(s),
      any = MON.some(id => s.own[id]);
    $('tray').hidden = !any;
    if (tool && !s.own[tool]) tool = '';
    for (const id in trayBtn) {
      const b = trayBtn[id];
      b.hidden = !!id && !s.own[id];
      b.setAttribute('aria-pressed', tool === id);
      const t = id ? `${G.MONUMENTS[id].name} ${s.own[id] - (sp[id] || 0)}` : 'Hand';
      if (b.textContent !== t) b.textContent = t;
    }
    const n = G.pearlsFor(s),
      asking = performance.now() < sure,
      tb = $('tidebtn'),
      far = s.run < G.TIDE_AT;
    $('tidetext').textContent = far
      ? `The tide comes when you have made ${fmt(G.TIDE_AT)} glass. So far: ${fmt(s.run)}.`
      : 'The tide levels the table and takes your glass. It leaves pearls.';
    tb.disabled = n < 1 || !!s.slip || !s.begun;
    tb.className = asking ? 'sure' : '';
    tb.textContent = far
      ? 'The sea is still low'
      : asking
        ? `Let it all go for ${n} pearls?`
        : `Call the tide: ${n} pearls`;
    $('pearlbtn').hidden = !s.pearlTotal;
    $('pearlbtn').textContent = `Pearls: ${s.pearls}`;
    $('pearls').textContent = s.pearls;
    $('mute').textContent = muted ? 'Sound off' : 'Sound on';
    $('omen').hidden = !s.omen;
    if (s.omen) {
      $('omenhead').textContent = `Omen, for ${fmt(s.omen.pay * G.favourMult(s))} glass`;
      $('omentext').textContent = OMEN[s.omen.kind](s.omen);
    }
    hint();
  }

  // ---------- loop ----------
  openSave();
  paint();
  if (!s.begun) openShore('The table is bare');
  let last = Date.now(),
    nextPaint = 0,
    nextSave = performance.now() + 10000;
  function frame(now) {
    requestAnimationFrame(frame);
    let dt = (Date.now() - last) / 1000;
    last = Date.now();
    if (dt < 0) dt = 0;
    if (dt > 5) {
      const g = G.away(s, dt);
      if (g >= 1) say(`While you were away the sand made ${fmt(g)} glass.`, 6);
      dt = 0.05;
    }
    for (let left = dt; left > 1e-6; left -= 0.05) G.tick(s, Math.min(0.05, left));
    react();
    point(now);
    draw(Math.min(dt, 0.05), now);
    $('glass').textContent = fmt(s.glass);
    $('handn').textContent = `${Math.floor(s.hand)} ${Math.floor(s.hand) === 1 ? 'grain' : 'grains'} in hand`;
    $('hand').querySelector('i').style.width = Math.min(100, (s.hand / G.handCap(s)) * 100) + '%';
    if (s.slip && s.slip.n) {
      showSlide(s.slip, s.slip.pay);
      slideShown = now + 400;
    }
    $('slide').style.opacity = now < slideShown ? 1 : 0;
    if (s.omen) {
      $('omen').querySelector('i').style.width = Math.max(0, (s.omen.t / G.OMEN_TIME) * 100) + '%';
      $('omen').className = s.omen.t < 20 ? 'last' : '';
    }
    if (now > nextPaint) {
      nextPaint = now + 200;
      paint();
    }
    if (now > nextSave) {
      nextSave = now + 10000;
      store();
    }
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) store();
  });
  addEventListener('pagehide', store);
  window.repose = {
    get s() {
      return s;
    },
    set s(v) {
      s = v;
    },
  }; // for tinkering from the console
  requestAnimationFrame(frame);
})();

// ---- controller ----
usePad({ b: ['Escape', 'Put the tool away'], start: ['#helpbtn', 'Help'] });
