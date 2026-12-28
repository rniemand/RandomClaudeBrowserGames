import { UNITS, BUILDINGS, UPGRADES, ABILITIES, BUILD_ORDER, TPS, clamp } from './data.js';
import { icon, TEAM_CSS, unitSprite, WALK_F, ATK_F, DIE_F } from './models.js';

const $ = s => document.querySelector(s),
  el = (t, c, h) => {
    const e = document.createElement(t);
    if (c) e.className = c;
    if (h != null) e.innerHTML = h;
    return e;
  };
export const fmt = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const glyphs = {},
  GL = {
    attack: ['#6e2a22', 'M20 76 62 24l14-6-4 15-44 50zM14 66l20 18M24 78 12 88'],
    move: ['#28506b', 'M16 50h48M46 28l24 22-24 22'],
    stop: ['#5b2630', 'M30 18h40l20 26v18L70 84H30L10 62V44z'],
    hold: ['#2c4a66', 'M50 12 82 24v26c0 20-14 32-32 40-18-8-32-20-32-40V24z'],
    patrol: ['#3f5a35', 'M18 40c6-20 48-28 62-4M80 16v22H58M82 60c-6 20-48 28-62 4M20 84V62h22'],
    build: ['#6b4a24', 'M22 82 56 42M46 22l32 28 8-10-22-24zM40 30l10 10'],
    repair: ['#4b4f5c', 'M24 80 58 44M54 44a18 18 0 1 0 22-26L64 30l8 8 14-10'],
    rally: ['#7a5a1c', 'M28 88V14M28 16l48 14-48 18'],
    lance: ['#8a6a1c', 'M50 8 38 50h14l-8 40 26-52H54l10-30z'],
    kindle: [
      '#7a3418',
      'M52 8c6 18 26 28 26 52a28 28 0 0 1-56 0c0-12 8-20 12-32 8 4 10 10 10 16 8-10 10-22 8-36z',
    ],
    back: ['#333842', 'M66 20 32 50l34 30'],
    cancel: ['#5b2630', 'M24 24l52 52M76 24 24 76'],
    weapon: ['#5a3a3a', 'M24 78 66 24l10-8-4 14-42 54zM18 68l16 16'],
    armor: ['#37475c', 'M26 20 50 28l24-8 10 20-12 6v38H28V46l-12-6z'],
    tools: ['#5b4a2a', 'M26 84 58 34M34 24c18-10 38 0 48 20M58 34l-8-12'],
    range: ['#2f5560', 'M8 50c20-30 64-30 84 0-20 30-64 30-84 0zM50 38a12 12 0 1 0 .1 0z'],
  };
function glyph(k) {
  if (glyphs[k]) return glyphs[k];
  const [bg, d] = GL[k],
    c = document.createElement('canvas');
  c.width = c.height = 100;
  const g = c.getContext('2d'),
    r = g.createRadialGradient(50, 40, 5, 50, 50, 75);
  r.addColorStop(0, bg);
  r.addColorStop(1, '#0c0e13');
  g.fillStyle = r;
  g.fillRect(0, 0, 100, 100);
  g.lineWidth = 9;
  g.lineCap = g.lineJoin = 'round';
  g.translate(16, 16);
  g.scale(0.68, 0.68);
  g.strokeStyle = '#000a';
  g.translate(0, 4);
  g.stroke(new Path2D(d));
  g.translate(0, -4);
  g.strokeStyle = '#f6e3bb';
  g.stroke(new Path2D(d));
  return (glyphs[k] = c);
}
const copy = src => {
  const c = document.createElement('canvas');
  c.width = src.width;
  c.height = src.height;
  c.getContext('2d').drawImage(src, 0, 0);
  return c;
};
const FACE = {
  'Captain Rowan': ['m_hero', 0],
  'Warden Edda': ['m_cav', 0],
  'Sister Ilse': ['m_caster', 0],
  'Warlord Skarn': ['c_hero', 1],
  Scout: ['m_ranged', 0],
  'Militia Sergeant': ['m_melee', 3],
  'Ashmother Vessa': ['c_vessa', 1],
  'Old Ogg': ['c_worker', 1],
  'Krell Houndcaller': ['c_melee', 1],
  Hexer: ['c_caster', 1],
  'Marshal Corvane': ['m_marshal', 0],
};
const cur = (svg, x, y, f) =>
  `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='32' height='32'>${svg}</svg>`)}") ${x} ${y}, ${f}`;
const CUR = {
  arrow: cur(
    "<path d='M3 2l20 11-9 2.5L10 25z' fill='#f3cf85' stroke='#201409' stroke-width='1.8' stroke-linejoin='round'/>",
    3,
    2,
    'default',
  ),
  attack: cur(
    "<g fill='none' stroke='#200' stroke-width='5'><circle cx='16' cy='16' r='9'/><path d='M16 2v8M16 22v8M2 16h8M22 16h8'/></g><g fill='none' stroke='#ff5b4a' stroke-width='2.4'><circle cx='16' cy='16' r='9'/><path d='M16 2v8M16 22v8M2 16h8M22 16h8'/></g>",
    16,
    16,
    'crosshair',
  ),
  gather: cur(
    "<path d='M6 27L20 11' stroke='#201409' stroke-width='6'/><path d='M6 27L20 11' stroke='#b98348' stroke-width='3'/><path d='M9 7c8-3 16 3 18 14' fill='none' stroke='#201409' stroke-width='6'/><path d='M9 7c8-3 16 3 18 14' fill='none' stroke='#e3e8ef' stroke-width='3'/>",
    10,
    8,
    'pointer',
  ),
  target: cur(
    "<g fill='none' stroke='#021' stroke-width='5'><circle cx='16' cy='16' r='9'/></g><g fill='none' stroke='#7dff8a' stroke-width='2.4'><circle cx='16' cy='16' r='9'/><path d='M16 4v6M16 22v6M4 16h6M22 16h6'/></g>",
    16,
    16,
    'crosshair',
  ),
};

export class Game {
  constructor(render, audio, settings, hooks) {
    this.r = render;
    this.a = audio;
    this.set = settings;
    this.hooks = hooks;
    this.sel = [];
    this.groups = {};
    this.mode = null;
    this.mouse = null;
    this.keys = new Set();
    this.pings = [];
    this.says = [];
    this.active = false;
    this.paused = false;
    this.acc = 0;
    this.frame = 0;
    this.speed = 1;
    this.bind();
  }
  load(w, title) {
    this.w = w;
    this.title = title;
    this.r.setWorld(w);
    this.sel = [];
    this.groups = {};
    this.mode = null;
    this.drag = null;
    this.hover = null;
    this.pings = [];
    this.says = [];
    this.acc = 0;
    this.last = {};
    this.cardSig = this.infoSig = this.goalSig = '';
    this.pan = null;
    this.active = true;
    this.paused = false;
    this.ended = false;
    this.alertT = 0;
    this.sayT = 0;
    w.updateFog();
    this.r.updateFog(1);
    const c = w.start || [w.n / 2, w.n / 2];
    this.look(c[0] + 2, c[1] + 2);
    this.r.cam.zoom = window.innerWidth > 1700 ? 1.25 : 1.1;
    $('#hud').hidden = false;
    $('#dialog').hidden = true;
    this.warm = this.warmer();
    this.hud(true);
  }
  unload() {
    this.active = false;
    this.w = null;
    $('#hud').hidden = true;
    $('#view').style.cursor = '';
  }
  *warmer() {
    // bake sprites in idle time so the first battle does not stutter
    const w = this.w,
      f = [...new Set(w.units.map(u => u.type))].map(t => [t, w.units.find(u => u.type === t).owner]);
    for (const r of ['melee', 'ranged', 'worker', 'cav', 'caster', 'siege'])
      for (const p of w.players) if (!p.passive && w.allowedOk(p.id, r)) f.push([w.type(p.id, r), p.id]);
    for (const [t, o] of f) {
      const c = w.players[o].color;
      for (let d = 0; d < 8; d++) {
        yield unitSprite(t, c, d, 'i', 0, 0);
        for (let i = 0; i < WALK_F; i++) yield unitSprite(t, c, d, 'w', i, 0);
        for (let i = 0; i < ATK_F; i++) yield unitSprite(t, c, d, 'a', i, 0);
        if (UNITS[t].cls !== 'siege') for (let i = 0; i < DIE_F; i++) yield unitSprite(t, c, d, 'd', i, 0);
      }
    }
  }
  look(x, y) {
    const n = this.w.n;
    this.r.cam.x = clamp(x, 0, n);
    this.r.cam.y = clamp(y, 0, n);
  }
  get units() {
    return this.sel.map(i => this.w.get(i)).filter(e => e && e.u);
  }
  mine(e) {
    return e && e.owner === 0;
  }

  // ---------- main loop ----------
  update(dt) {
    if (!this.active) return;
    const w = this.w;
    this.frame++;
    if (!this.paused) {
      this.acc += dt * this.speed;
      let k = 0;
      while (this.acc >= 1 / TPS && k++ < 8) {
        this.acc -= 1 / TPS;
        w.step();
        this.events();
        if (w.over && !this.ended) {
          this.ended = true;
          const o = w.over;
          this.a.play(o.win ? 'win' : 'lose');
          setTimeout(() => this.active && this.w === w && this.hooks.over(o), 2200);
        }
      }
      if (k >= 8) this.acc = 0;
      this.scroll(dt);
    }
    this.sel = this.sel.filter(i => {
      const e = w.get(i);
      return e && (e.owner === 0 || e.owner < 0 || !w.fog || (e.b ? e.seen : this.r.seen(e.x, e.y)));
    });
    if (this.mouse && this.frame % 3 === 0) this.hoverAt();
    const t0 = performance.now();
    if (this.warm)
      while (performance.now() - t0 < 4)
        if (this.warm.next().done) {
          this.warm = null;
          break;
        }
    this.r.draw(this.paused || w.over ? 1 : this.acc * TPS, this.paused ? 0 : dt, this);
    for (const p of this.pings) p.t += dt;
    this.pings = this.pings.filter(p => p.t < 6);
    if (this.frame % 6 === 0) {
      this.r.minimap($('#minimap'), this.pings);
      this.hud();
    }
    this.talk(dt);
    if (this.frame % 30 === 0) {
      let h = 0;
      for (const u of w.units) if (u.atk && u.def.role !== 'worker' && this.r.seen(u.x, u.y)) h++;
      if (h > 3) this.a.heat = Math.min(1, this.a.heat + 0.3);
    }
    if (this.frame % 9 === 0)
      for (const u of w.units)
        if (u.working && (u.id + this.frame / 9) % 5 < 1 && this.r.seen(u.x, u.y))
          this.a.play(
            u.working === 2 ? 'hammer' : u.order?.res === 'gold' ? 'mine' : 'chop',
            this.near(u.x, u.y) * 0.7,
          );
  }
  near(x, y) {
    const d = Math.hypot(x - this.r.cam.x, y - this.r.cam.y);
    return clamp(1.15 - d / 20, 0, 1);
  }
  scroll(dt) {
    const k = this.keys,
      c = this.r.cam;
    let dx = 0,
      dy = 0;
    if (k.has('ArrowLeft')) dx--;
    if (k.has('ArrowRight')) dx++;
    if (k.has('ArrowUp')) dy--;
    if (k.has('ArrowDown')) dy++;
    if (this.set.edge && this.mouse && !this.pan && !this.drag && document.hasFocus()) {
      const [x, y] = this.mouse;
      if (x < 5) dx--;
      if (x > innerWidth - 6) dx++;
      if (y < 5) dy--;
      if (y > innerHeight - 6) dy++;
    }
    if (dx || dy) {
      const s = ((900 * dt) / c.zoom) * (this.set.scroll || 1),
        X = (dx * s) / 32,
        Y = ((dy * s) / 16) * 0.8;
      this.look(c.x + (X + Y) / 2, c.y + (Y - X) / 2);
    }
  }
  events() {
    const w = this.w,
      ev = w.events;
    w.events = [];
    for (const e of ev) {
      this.r.fx(e);
      const v = e.x != null ? (this.r.seen(e.x, e.y) ? this.near(e.x, e.y) : 0) : 1,
        a = this.a;
      switch (e.t) {
        case 'hit':
          a.play(e.cls === 'heavy' || e.cls === 'fort' ? 'hit' : 'thud', v);
          break;
        case 'shoot':
          a.play({ arrow: 'arrow', ember: 'ember', hex: 'hex', rock: 'launch', magma: 'launch' }[e.kind], v);
          break;
        case 'impact':
          if (e.kind === 'rock' || e.kind === 'magma') a.play('boom', v);
          else a.play('thud', v * 0.6);
          break;
        case 'die':
          a.play(e.type[0] === 'c' ? 'growl' : 'die', v);
          break;
        case 'collapse':
          a.play('boom', v);
          break;
        case 'heal':
          a.play('heal', v);
          break;
        case 'deposit':
          if (e.res === 'gold') a.play('coin', v * 0.6);
          break;
        case 'timber':
          a.play('thud', v);
          break;
        case 'built':
          if (e.owner === 0) {
            a.play('built');
            this.toast(`${BUILDINGS[e.type].name} complete`);
          }
          break;
        case 'trained':
          if (e.owner === 0) {
            a.play('ready');
            this.last.xy = [e.x, e.y];
          }
          break;
        case 'upgrade':
          if (e.owner === 0) {
            a.play('upgrade');
            this.toast(`${UPGRADES[e.id].name} researched`);
          }
          break;
        case 'rank':
          if (e.owner === 0) a.play('upgrade', 0.6);
          break;
        case 'rally':
          a.play('rally', v);
          break;
        case 'lance':
          a.play('lance', v);
          break;
        case 'kindle':
          a.play('ember', v);
          a.play('growl', v);
          break;
        case 'hearth':
          a.play(e.owner ? 'horn' : 'obj');
          this.toast(e.owner ? 'The March has taken a hearth' : 'Hearth claimed');
          break;
        case 'lancehit':
          a.play('boom', v);
          break;
        case 'dry':
          if (v) this.toast('A gold mine has run dry');
          break;
        case 'err':
          this.toast(e.m);
          a.play('err');
          break;
        case 'say':
          this.says.push(e);
          break;
        case 'ping':
          this.pings.push({ x: e.x, y: e.y, t: 0, c: '#ffd76a' });
          this.last.xy = [e.x, e.y];
          break;
        case 'objective':
          this.goalSig = '';
          break;
        case 'objdone':
          a.play('obj');
          this.goalSig = '';
          break;
        case 'attacked': {
          const s = this.last.atk,
            off = Math.hypot(e.x - this.r.cam.x, e.y - this.r.cam.y) > 13;
          if (off && (!s || w.time - s.t > 9 || Math.hypot(s.x - e.x, s.y - e.y) > 18)) {
            this.last.atk = { x: e.x, y: e.y, t: w.time };
            this.last.xy = [e.x, e.y];
            this.pings.push({ x: e.x, y: e.y, t: 0, c: '#ff5b4a' });
            this.toast(e.b ? 'Your base is under attack' : 'Your forces are under attack');
            a.play('horn');
          }
          break;
        }
      }
    }
  }
  toast(m) {
    const t = $('#toast');
    t.textContent = m;
    t.classList.add('on');
    clearTimeout(this.tt);
    this.tt = setTimeout(() => t.classList.remove('on'), 2400);
  }
  talk(dt) {
    const d = $('#dialog');
    if (this.sayT > 0) {
      this.sayT -= this.paused ? 0 : dt;
      if (this.sayT <= 0) d.hidden = true;
    }
    if (this.sayT > 0 || !this.says.length) return;
    const s = this.says.shift(),
      f = FACE[s.who] || ['m_melee', 0];
    const g = d.querySelector('canvas').getContext('2d');
    g.drawImage(icon(...f), 0, 0);
    d.querySelector('b').textContent = s.who;
    d.querySelector('p').textContent = s.text;
    d.hidden = true;
    void d.offsetWidth;
    d.hidden = false;
    this.sayT = 3 + s.text.length * 0.052;
    this.a.voice(f[0], false);
  }

  // ---------- picking ----------
  tileAt(x, y) {
    return this.r.inv(x, y);
  }
  pick(x, y, own) {
    const w = this.w,
      z = this.r.cam.zoom;
    let best = null,
      bd = 1e9;
    for (const u of w.units) {
      if (u.owner !== 0 && !this.r.seen(u.x, u.y)) continue;
      const [a, b] = this.r.p(u.x, u.y, u.def.role === 'cav' || u.def.role === 'siege' ? 0.55 : 0.42),
        rx = (u.def.r * 34 + 7) * z,
        ry = (u.def.role === 'cav' ? 34 : 27) * z,
        d = ((x - a) / rx) ** 2 + ((y - b) / ry) ** 2;
      if (d < 1 && d + (own && u.owner !== 0 ? 1 : 0) < bd) {
        bd = d;
        best = u;
      }
    }
    if (best) return best;
    for (const h of [0, 0.5, 1, 1.5]) {
      const [a, b] = this.r.inv(x, y + h * 39 * z);
      for (const o of w.blds)
        if (
          a >= o.tx &&
          b >= o.ty &&
          a < o.tx + o.size &&
          b < o.ty + o.size &&
          h <= o.size * 0.42 + 0.1 &&
          (o.owner === 0 || !w.fog || o.seen || (o.type === 'mine' && this.r.anyExp(o)))
        )
          return o;
    }
    return null;
  }
  treeAt(x, y) {
    const w = this.w;
    for (const h of [0.9, 0.5, 0]) {
      const [a, b] = this.r.inv(x, y + h * 39 * this.r.cam.zoom),
        i = w.nav.cell(a, b);
      if (i >= 0 && w.map.tree[i] && w.exp[i]) return [Math.floor(a) + 0.5, Math.floor(b) + 0.5];
    }
    return null;
  }
  hoverAt() {
    const [x, y] = this.mouse;
    if (this.overUI) {
      this.hover = null;
      return;
    }
    const e = this.pick(x, y);
    this.hover = e ? e.id : null;
    let c = 'arrow';
    const us = this.units.filter(u => u.owner === 0),
      wk = us.some(u => u.def.role === 'worker');
    if (this.mode) c = this.mode.k === 'amove' || this.mode.k === 'cast' ? 'attack' : 'target';
    else if (us.length) {
      if (e && this.w.hostile(0, e.owner)) c = 'attack';
      else if (wk && ((e && e.type === 'mine') || (!e && this.treeAt(x, y)))) c = 'gather';
    }
    if (this.curs !== c) {
      this.curs = c;
      $('#view').style.cursor = CUR[c];
    }
  }

  // ---------- input ----------
  bind() {
    const v = $('#view'),
      on = (t, e, f, o) => t.addEventListener(e, x => this.active && f(x), o);
    window.addEventListener('mousemove', e => {
      this.mouse = [e.clientX, e.clientY];
      this.overUI = e.target !== v;
      if (!this.active) return;
      if (this.pan) {
        const c = this.r.cam,
          dx = (this.pan[0] - e.clientX) / c.zoom / 32,
          dy = (this.pan[1] - e.clientY) / c.zoom / 16;
        this.pan = [e.clientX, e.clientY];
        this.look(c.x + (dx + dy) / 2, c.y + (dy - dx) / 2);
      }
      if (this.down) {
        const [a, b] = this.down;
        if (this.drag || Math.hypot(e.clientX - a, e.clientY - b) > 6)
          this.drag = [a, b, e.clientX, e.clientY];
      }
    });
    document.addEventListener('mouseleave', () => {
      this.mouse = null;
    });
    on(v, 'mousedown', e => {
      if (this.paused) return;
      e.preventDefault();
      if (e.button === 1) {
        this.pan = [e.clientX, e.clientY];
        return;
      }
      if (e.button === 0) {
        if (this.mode) return this.modeClick(e.clientX, e.clientY, e.shiftKey);
        this.down = [e.clientX, e.clientY];
      }
      if (e.button === 2) {
        if (this.mode) {
          this.mode = null;
          return;
        }
        this.command(e.clientX, e.clientY, e.shiftKey);
      }
    });
    window.addEventListener('mouseup', e => {
      if (e.button === 1) this.pan = null;
      if (e.button !== 0) return;
      if (this.active && this.down) {
        if (this.drag) this.boxSel(this.drag, e.shiftKey);
        else this.clickSel(e.clientX, e.clientY, e.shiftKey, e.ctrlKey || e.metaKey);
      }
      this.down = this.drag = null;
      this.mdrag = false;
    });
    window.addEventListener('contextmenu', e => {
      if (this.active) e.preventDefault();
    });
    window.addEventListener('blur', () => {
      this.keys.clear();
      this.down = this.drag = this.pan = null;
    });
    on(
      v,
      'wheel',
      e => {
        e.preventDefault();
        const c = this.r.cam,
          a = this.r.inv(e.clientX, e.clientY);
        c.zoom = clamp(c.zoom * Math.exp(-e.deltaY * 0.0012), 0.55, 2);
        const b = this.r.inv(e.clientX, e.clientY);
        this.look(c.x + a[0] - b[0], c.y + a[1] - b[1]);
      },
      { passive: false },
    );
    const mm = $('#minimap'),
      mp = e => {
        const r = mm.getBoundingClientRect(),
          n = this.w.n,
          a = ((e.clientX - r.left) / r.width - 0.5) * 2 * n,
          b = ((e.clientY - r.top) / r.height) * 2 * n;
        return [clamp((a + b) / 2, 0, n - 0.1), clamp((b - a) / 2, 0, n - 0.1)];
      };
    on(mm, 'mousedown', e => {
      if (this.paused) return;
      const [x, y] = mp(e);
      if (e.button === 2) {
        const us = this.units.filter(u => u.owner === 0);
        if (us.length) {
          this.w.smart(
            us.map(u => u.id),
            x,
            y,
            0,
            e.shiftKey,
          );
          this.r.mark(x, y, '#7dff8a');
          this.a.voice(us[0].type, true);
        } else this.rally(x, y, null);
      } else if (this.mode && ['amove', 'move', 'patrol'].includes(this.mode.k)) {
        this.w.order(
          this.units.map(u => u.id),
          { t: this.mode.k, x, y },
          e.shiftKey,
        );
        this.mode = null;
      } else {
        this.mdrag = true;
        this.look(x, y);
      }
    });
    on(window, 'mousemove', e => {
      if (this.mdrag) this.look(...mp(e));
    });
    window.addEventListener('keyup', e => this.keys.delete(e.key));
    window.addEventListener('keydown', e => this.active && this.key(e));
    $('#dialog').addEventListener('click', () => {
      this.sayT = 0.001;
    });
    $('#menu-btn').addEventListener('click', () => this.hooks.pause());
    $('#idle').addEventListener('click', () => this.idle());
  }
  key(e) {
    if (e.target.tagName === 'INPUT') return;
    const k = e.key;
    if (k === 'F10' || (k === 'p' && e.altKey) || k === 'Pause') {
      e.preventDefault();
      return this.hooks.pause();
    }
    if (k === 'Escape') {
      e.preventDefault();
      if (this.paused) return this.hooks.pause();
      if (this.mode) this.mode = null;
      else if (this.menu) {
        this.menu = null;
        this.cardSig = '';
      } else if (this.sel.length) this.select([]);
      else this.hooks.pause();
      return;
    }
    if (this.paused) return;
    if (k.startsWith('Arrow')) {
      this.keys.add(k);
      e.preventDefault();
      return;
    }
    const dg = e.code.match(/^Digit([0-9])$/);
    if (dg) {
      e.preventDefault();
      const g = dg[1];
      if (e.ctrlKey || e.metaKey || e.altKey) {
        this.groups[g] = [...this.sel];
        this.toast(`Group ${g} set`);
      } else if (e.shiftKey) {
        this.groups[g] = [...new Set([...(this.groups[g] || []), ...this.sel])];
      } else {
        const l = (this.groups[g] || []).filter(i => this.w.get(i));
        if (l.length) {
          const now = performance.now();
          if (this.lastG === g && now - this.lastGT < 350) {
            const q = this.w.get(l[0]);
            this.look(q.x, q.y);
          }
          this.lastG = g;
          this.lastGT = now;
          this.select(l);
        }
      }
      return;
    }
    if (e.ctrlKey || e.metaKey) {
      if (k.toLowerCase() === 'a') {
        e.preventDefault();
        this.select(this.w.units.filter(u => u.owner === 0 && u.def.role !== 'worker').map(u => u.id));
      }
      return;
    }
    if (k === ' ') {
      e.preventDefault();
      if (this.last.xy) this.look(...this.last.xy);
      return;
    }
    if (k === '.') return this.idle();
    if (k === 'Alt') {
      e.preventDefault();
      this.bars = !this.bars;
      return;
    }
    if (k === '+' || k === '=') return this.setSpeed(1);
    if (k === '-') return this.setSpeed(-1);
    if (k === 'Tab') {
      e.preventDefault();
      const h = this.w.units.find(u => u.owner === 0 && u.def.role === 'hero');
      if (h) {
        this.select([h.id]);
        this.look(h.x, h.y);
      }
      return;
    }
    const c = this.cmds.find(c => c.key === k.toUpperCase());
    if (c && !e.repeat) {
      e.preventDefault();
      this.run(c, e.shiftKey);
    }
  }
  setSpeed(d) {
    const S = [0.5, 0.75, 1, 1.5, 2],
      i = clamp(S.indexOf(this.speed) + d, 0, 4);
    this.speed = S[i];
    this.toast(`Game speed ${S[i]}x`);
  }
  idle() {
    const l = this.w.units.filter(u => u.owner === 0 && u.def.role === 'worker' && !u.order);
    if (!l.length) return;
    this.ii = ((this.ii ?? -1) + 1) % l.length;
    const u = l[this.ii];
    this.select([u.id]);
    this.look(u.x, u.y);
  }
  select(ids) {
    this.sel = ids;
    this.mode = null;
    this.menu = null;
    const e = this.w.get(ids[0]);
    if (e && e.u && e.owner === 0) this.a.voice(e.type, false);
    else if (e) this.a.play('click');
    this.hud(true);
  }
  clickSel(x, y, add, ctrl) {
    const e = this.pick(x, y, true),
      now = performance.now();
    if (!e) {
      if (!add) this.select([]);
      return;
    }
    const dbl = this.lastC === e.id && now - this.lastCT < 330;
    this.lastC = e.id;
    this.lastCT = now;
    if (e.owner === 0 && e.u && (dbl || ctrl)) {
      const l = this.w.units
        .filter(u => u.owner === 0 && u.type === e.type && this.onScreen(u))
        .map(u => u.id);
      return this.select(add ? [...new Set([...this.sel, ...l])] : l);
    }
    if (e.owner === 0 && e.b && dbl)
      return this.select(
        this.w.blds.filter(b => b.owner === 0 && b.type === e.type && this.onScreen(b)).map(b => b.id),
      );
    if (
      add &&
      e.owner === 0 &&
      this.sel.length &&
      this.mine(this.w.get(this.sel[0])) &&
      !!this.w.get(this.sel[0]).u === !!e.u
    )
      return this.select(this.sel.includes(e.id) ? this.sel.filter(i => i !== e.id) : [...this.sel, e.id]);
    this.select([e.id]);
  }
  onScreen(e) {
    const [x, y] = this.r.p(e.x, e.y);
    return x > 0 && y > 0 && x < innerWidth && y < innerHeight - 160;
  }
  boxSel([a, b, c, d], add) {
    const x0 = Math.min(a, c),
      x1 = Math.max(a, c),
      y0 = Math.min(b, d),
      y1 = Math.max(b, d);
    let l = this.w.units.filter(u => {
      if (u.owner !== 0) return false;
      const [x, y] = this.r.p(u.x, u.y, 0.4);
      return x > x0 && x < x1 && y > y0 && y < y1;
    });
    if (l.some(u => u.def.role !== 'worker')) l = l.filter(u => u.def.role !== 'worker');
    const ids = l.map(u => u.id);
    if (add) this.select([...new Set([...this.sel.filter(i => this.w.get(i)?.u), ...ids])]);
    else if (ids.length || !this.sel.length) this.select(ids);
    else this.select([]);
  }
  command(x, y, q) {
    const [wx, wy] = this.r.inv(x, y),
      e = this.pick(x, y),
      us = this.units.filter(u => u.owner === 0),
      tr = !e && this.treeAt(x, y);
    if (!us.length) return this.rally(tr ? tr[0] : wx, tr ? tr[1] : wy, e);
    const wk = us.some(u => u.def.role === 'worker'),
      p = tr && wk ? tr : [wx, wy],
      r = this.w.smart(
        us.map(u => u.id),
        p[0],
        p[1],
        e?.id || 0,
        q,
      );
    this.r.mark(
      e ? e.x : p[0],
      e ? e.y : p[1],
      r === 'attack' ? '#ff5b4a' : r === 'gather' ? '#ffd75e' : '#7dff8a',
    );
    this.a.voice(us[0].type, true);
  }
  rally(x, y, e) {
    const l = this.sel.map(i => this.w.get(i)).filter(b => b && b.b && b.owner === 0 && b.def.trains);
    if (!l.length) return;
    for (const b of l)
      b.rally = e && e.id === b.id ? null : { x: e ? e.x : x, y: e ? e.y : y, id: e?.id || 0 };
    this.r.mark(x, y, '#ffffff');
    this.a.play('click');
  }
  modeClick(x, y, q) {
    const m = this.mode,
      w = this.w,
      [wx, wy] = this.r.inv(x, y),
      ids = this.units.map(u => u.id),
      e = this.pick(x, y);
    let keep = q;
    if (m.k === 'build') {
      const s = BUILDINGS[m.type].size,
        tx = Math.round(wx - s / 2),
        ty = Math.round(wy - s / 2);
      if (!w.canPlace(m.type, tx, ty, 0)) {
        this.toast('Cannot build there');
        this.a.play('err');
        return;
      }
      const ws = this.units
        .filter(u => u.def.role === 'worker')
        .sort((a, b) => Math.hypot(a.x - tx, a.y - ty) - Math.hypot(b.x - tx, b.y - ty));
      if (ws.length)
        w.order([ws[0].id], { t: 'build', type: m.type, x: tx, y: ty }, q || ws[0].order?.t === 'build');
      this.a.voice(ws[0]?.type || 'm_worker', true);
      if (!q) this.menu = null;
    } else if (m.k === 'cast') {
      const h = this.units.find(u => u.def.abil?.includes(m.ab) && w.castOk(u, m.ab));
      if (h) w.order([h.id], { t: 'cast', ab: m.ab, x: wx, y: wy });
      keep = false;
    } else if (m.k === 'amove') {
      if (e && w.hostile(0, e.owner)) w.order(ids, { t: 'attack', id: e.id }, q);
      else w.order(ids, { t: 'amove', x: wx, y: wy }, q);
      this.r.mark(wx, wy, '#ff5b4a');
      this.a.voice(this.units[0]?.type || 'm_melee', true);
    } else if (m.k === 'repair') {
      if (e && e.b && e.owner === 0) w.order(ids, { t: 'repair', id: e.id }, q);
      else this.toast('Choose one of your buildings');
    } else if (m.k === 'rally') this.rally(wx, wy, e);
    else {
      w.order(ids, { t: m.k, x: wx, y: wy }, q);
      this.r.mark(wx, wy, '#7dff8a');
      this.a.voice(this.units[0]?.type || 'm_melee', true);
    }
    if (!keep) this.mode = null;
    this.cardSig = '';
  }

  // ---------- command card ----------
  get cmds() {
    const w = this.w,
      e = w.get(this.sel[0]);
    if (!e || e.owner !== 0) return [];
    const P = w.players[0],
      out = [],
      col = P.color,
      need = (d, role) => {
        if (!w.reqOk(0, d))
          return (
            'Requires ' +
            d.req
              .filter(r => !w.count(0, r))
              .map(r => BUILDINGS[w.type(0, r)].name)
              .join(', ')
          );
        return null;
      };
    if (e.u) {
      const us = this.units,
        ids = us.map(u => u.id),
        wk = us.some(u => u.def.role === 'worker'),
        md = k => () => {
          this.mode = { k };
        };
      if (this.menu === 'build' && wk) {
        BUILD_ORDER.forEach((r, i) => {
          if (!w.allowedOk(0, r)) return;
          const t = w.type(0, r),
            d = BUILDINGS[t];
          out.push({
            slot: i,
            key: d.key,
            img: () => icon(t, col),
            name: d.name,
            desc: d.desc,
            cost: d,
            no: need(d),
            act: () => {
              if (!w.afford(0, d)) {
                this.toast(P.gold < d.gold ? 'Not enough gold' : 'Not enough wood');
                this.a.play('err');
                return;
              }
              this.mode = { k: 'build', type: t };
            },
          });
        });
        out.push({
          slot: 14,
          key: 'X',
          img: () => glyph('back'),
          name: 'Back',
          desc: 'Return to orders. Esc also works.',
          act: () => {
            this.menu = null;
          },
        });
        return out;
      }
      out.push(
        {
          slot: 0,
          key: 'A',
          img: () => glyph('attack'),
          name: 'Attack',
          desc: 'Click the ground to advance and fight anything on the way, or click a target.',
          act: md('amove'),
          on: 'amove',
        },
        {
          slot: 1,
          key: 'M',
          img: () => glyph('move'),
          name: 'Move',
          desc: 'Move without stopping to fight. Right-click does the same.',
          act: md('move'),
          on: 'move',
        },
        {
          slot: 2,
          key: 'S',
          img: () => glyph('stop'),
          name: 'Stop',
          desc: 'Drop all orders.',
          act: () => w.order(ids, { t: 'stop' }),
        },
        {
          slot: 3,
          key: 'H',
          img: () => glyph('hold'),
          name: 'Hold',
          desc: 'Stand still. Attack only what comes in range.',
          act: () => w.order(ids, { t: 'hold' }),
        },
        {
          slot: 4,
          key: 'P',
          img: () => glyph('patrol'),
          name: 'Patrol',
          desc: 'Walk back and forth, fighting on the way.',
          act: md('patrol'),
          on: 'patrol',
        },
      );
      if (wk)
        out.push(
          {
            slot: 5,
            key: 'B',
            img: () => glyph('build'),
            name: 'Build',
            desc: 'Choose a building. Hold Shift to place several.',
            act: () => {
              this.menu = 'build';
            },
          },
          {
            slot: 6,
            key: 'R',
            img: () => glyph('repair'),
            name: 'Repair',
            desc: 'Repair or help build. Right-clicking a damaged building also works.',
            act: md('repair'),
            on: 'repair',
          },
        );
      const h = us.find(u => u.def.abil);
      if (h)
        h.def.abil.forEach((a, i) => {
          const A = ABILITIES[a];
          out.push({
            slot: 10 + i,
            key: A.key,
            img: () => glyph(a),
            name: A.name[P.faction === 'm' ? 0 : 1],
            desc: A.desc + ` ${A.mana} mana.`,
            cd: (h.acd[a] || 0) / (A.cd * TPS),
            dim: h.mana < A.mana,
            act: () => {
              if (!w.castOk(h, a)) {
                this.toast(h.mana < A.mana ? 'Not enough mana' : 'Not ready yet');
                this.a.play('err');
                return;
              }
              if (A.target) this.mode = { k: 'cast', ab: a };
              else w.order([h.id], { t: 'cast', ab: a });
            },
          });
        });
      return out;
    }
    if (!e.done)
      return [
        {
          slot: 14,
          key: 'X',
          img: () => glyph('cancel'),
          name: 'Cancel construction',
          desc: 'Refunds 75% of the cost.',
          act: () => w.cancel(e.id),
        },
      ];
    const same = this.sel.map(i => w.get(i)).filter(b => b && b.type === e.type && b.done);
    (e.def.trains || []).forEach((r, i) => {
      if (!w.allowedOk(0, r)) return;
      const t = w.type(0, r),
        d = UNITS[t];
      out.push({
        slot: i,
        key: d.key,
        img: () => icon(t, col),
        name: d.name,
        desc: d.desc,
        cost: d,
        no: need(d) || (d.unique && w.hasUnique(0, t) ? 'Only one hero at a time' : null),
        act: () => {
          const b = same.sort((p, q) => p.queue.length - q.queue.length)[0],
            x = w.train(b.id, t);
          if (x) {
            this.toast(
              {
                gold: 'Not enough gold',
                wood: 'Not enough wood',
                full: 'Queue is full',
                req: need(d) || '',
                unique: 'Only one hero at a time',
              }[x] || 'Not available',
            );
            this.a.play('err');
          } else this.a.play('click');
        },
      });
    });
    (e.def.ups || []).forEach((id, i) => {
      const u = UPGRADES[id],
        l = P.up[id];
      if (!w.allowedOk(0, id)) return;
      if (l >= u.max) return;
      const c = w.upCost(0, id);
      out.push({
        slot: 5 + i,
        key: u.key,
        img: () => glyph(id),
        name: u.name + (u.max > 1 ? ' ' + 'I'.repeat(l + 1) : ''),
        desc: u.desc,
        cost: { ...c, time: u.time },
        act: () => {
          const x = w.research(e.id, id);
          if (x) {
            this.toast(
              {
                gold: 'Not enough gold',
                wood: 'Not enough wood',
                busy: 'Already being researched',
                full: 'Queue is full',
              }[x] || 'Not available',
            );
            this.a.play('err');
          } else this.a.play('click');
        },
      });
    });
    if (e.def.trains)
      out.push({
        slot: 13,
        key: 'Y',
        img: () => glyph('rally'),
        name: 'Rally point',
        desc: 'Where new units go. Right-clicking also sets it; use a mine or tree to send workers straight to work.',
        act: () => {
          this.mode = { k: 'rally' };
        },
        on: 'rally',
      });
    if (e.queue.length)
      out.push({
        slot: 14,
        key: 'X',
        img: () => glyph('cancel'),
        name: 'Cancel last',
        desc: 'Full refund.',
        act: () => w.cancel(e.id),
      });
    return out;
  }
  run(c, shift) {
    if (c.no) {
      this.toast(c.no);
      this.a.play('err');
      return;
    }
    c.act();
    if (shift && c.cost && c.cost.time && !this.mode && this.w.get(this.sel[0])?.b)
      for (let i = 0; i < 4; i++) c.act();
    this.hud(true);
  }
  tip(c) {
    const t = $('#tip');
    if (!c) {
      t.hidden = true;
      return;
    }
    const k = c.cost;
    t.innerHTML =
      `<b>${c.name}</b> <span class="sub">[${c.key}]</span>` +
      (k
        ? `<div class="cost">${k.gold ? `<span class="g">${k.gold} gold</span>` : ''}${k.wood ? `<span class="w">${k.wood} wood</span>` : ''}${k.sup && !k.size ? `<span class="s">${k.sup} supply</span>` : ''}${k.time ? `<span class="s">${k.time}s</span>` : ''}</div>`
        : '') +
      `<p>${c.desc}</p>` +
      (c.no ? `<p class="need">${c.no}</p>` : '');
    t.hidden = false;
  }

  // ---------- HUD ----------
  hud(force) {
    const w = this.w;
    if (!w) return;
    const P = w.players[0],
      tx = (s, v) => {
        const e = $(s);
        if (e.textContent !== v) e.textContent = v;
      };
    tx('#r-gold', String(Math.floor(P.gold)));
    tx('#r-wood', String(Math.floor(P.wood)));
    tx('#r-sup', `${P.sup}/${P.cap}`);
    $('.res.sup').classList.toggle('short', P.sup >= P.cap);
    tx('#clock', fmt(w.time));
    const idle = w.units.filter(u => u.owner === 0 && u.def.role === 'worker' && !u.order).length;
    tx('#idle b', String(idle));
    $('#idle').classList.toggle('none', !idle);
    const cd = $('#countdown');
    cd.hidden = !w.countdown && !w.status;
    if (w.status) tx('#countdown', w.status);
    else if (w.countdown) tx('#countdown', `${w.countdown.text} ${fmt(Math.max(0, w.countdown.t - w.time))}`);
    const gs = w.objectives.map(o => o.text + o.done).join();
    if (gs !== this.goalSig || force) {
      this.goalSig = gs;
      const g = $('#goals');
      g.innerHTML = `<h3>${this.title}</h3>`;
      const l = w.objectives.filter(o => !o.done),
        dn = w.objectives.filter(o => o.done).slice(-2);
      for (const o of [...l, ...dn]) {
        const d = el('div', (o.done ? 'done ' : '') + (o.opt ? 'opt' : ''));
        d.textContent = o.text;
        if (o.opt) d.prepend(el('em', '', 'Optional: '));
        g.append(d);
      }
    }
    this.info(force);
    const cs = this.cmds,
      sig =
        this.sel.join() +
        this.menu +
        (this.mode ? this.mode.k : '') +
        cs
          .map(c => c.name + (c.no || '') + (c.cost && !w.afford(0, c.cost) ? 1 : 0) + (c.dim ? 1 : 0))
          .join();
    if (sig !== this.cardSig) {
      this.cardSig = sig;
      const box = $('#card');
      box.replaceChildren();
      this.tip(null);
      for (let i = 0; i < 15; i++) {
        const c = cs.find(c => c.slot === i);
        if (!c) {
          box.append(el('span'));
          continue;
        }
        const b = el(
          'button',
          (c.no || c.dim || (c.cost && !w.afford(0, c.cost)) ? 'off ' : '') +
            (this.mode && c.on === this.mode.k ? 'on' : ''),
        );
        b.setAttribute('aria-label', c.name);
        b.append(copy(c.img()), el('kbd', '', c.key));
        if (c.cd != null) {
          b.append(el('div', 'cd'));
          b.dataset.cd = c.name;
        }
        b.onclick = e => {
          b.blur();
          this.run(c, e.shiftKey);
        };
        b.onmouseenter = () => this.tip(c);
        b.onmouseleave = () => this.tip(null);
        box.append(b);
      }
    }
    for (const b of document.querySelectorAll('#card [data-cd]')) {
      const c = cs.find(c => c.name === b.dataset.cd);
      if (c) b.querySelector('.cd').style.transform = `scaleY(${clamp(c.cd, 0, 1)})`;
    }
  }
  info(force) {
    const w = this.w,
      box = $('#info'),
      l = this.sel.map(i => w.get(i)).filter(Boolean);
    box.classList.toggle('empty', !l.length);
    if (!l.length) {
      this.infoSig = '';
      box.replaceChildren();
      return;
    }
    const e = l[0],
      sig =
        l.map(x => x.id + '' + (x.rank || 0) + (x.done === false ? 0 : 1)).join() +
        (l.length === 1 && e.b ? (e.queue || []).map(q => q.id).join() : '') +
        Object.values(w.players[0].up).join('') +
        (l.length > 1 && e.b ? 'b' : '');
    if (sig !== this.infoSig || force) {
      this.infoSig = sig;
      box.replaceChildren();
      const col = w.players[e.owner]?.color ?? 0;
      if (l.length > 1) {
        const g = el('div', 'group');
        for (const x of l.slice(0, 42)) {
          const b = el('button');
          b.append(copy(icon(x.type, col)), el('i'));
          b.dataset.id = x.id;
          b.title = x.def.name;
          b.onclick = ev => this.select(ev.shiftKey ? this.sel.filter(i => i !== x.id) : [x.id]);
          g.append(b);
        }
        box.append(g);
      } else {
        const f = el('div', 'face');
        f.append(copy(icon(e.type, col)));
        f.append(el('div', 'meter hpbar', '<i></i>'));
        if (e.def.mana) f.append(el('div', 'meter mana', '<i></i>'));
        f.append(el('div', 'hp'));
        const r = el('div', 'txt'),
          d = e.def;
        r.append(
          el('h2', '', d.name),
          el('div', 'sub', e.u && e.rank ? ['', 'Veteran', 'Elite'][e.rank] : d.desc || ''),
        );
        const p = w.players[e.owner],
          s = [],
          up = v => (v > 0 ? ` <u>+${v}</u>` : '');
        if (d.dmg && e.owner >= 0 && e.done !== false) {
          s.push(
            `<span>${d.heal ? 'Healing' : 'Damage'} <b>${d.heal ? 11 : d.dmg}</b>${d.heal ? '' : up(Math.round(d.dmg * (p.up.weapon * 0.15 + (e.rank || 0) * 0.12)))}</span>`,
          );
          s.push(`<span>Range <b>${d.range < 1 ? 'melee' : w.range(e).toFixed(1)}</b></span>`);
        }
        if (e.u) {
          s.push(
            `<span>Armour <b>${d.armor}</b>${up(p.up.armor)}</span>`,
            `<span>Speed <b>${d.speed}</b></span>`,
            `<span>Kills <b class="k">0</b></span>`,
          );
        }
        if (e.type === 'mine') s.push('<span>Gold left <b class="gl"></b></span>');
        if (d.sup && e.b) s.push(`<span>Supply <b>+${d.sup}</b></span>`);
        r.append(el('div', 'stats', s.join('')));
        if (e.b && e.owner === 0) {
          if (!e.done)
            r.append(
              el('div', 'sub', 'Under construction. More workers finish it faster.'),
              el('div', 'meter prog', '<i></i>'),
            );
          else if (e.queue.length) {
            const q = el('div', 'queue');
            e.queue.forEach((x, i) => {
              const b = el('button');
              b.title = 'Cancel ' + (x.k === 'u' ? UNITS[x.id].name : UPGRADES[x.id].name);
              b.append(copy(x.k === 'u' ? icon(x.id, col) : glyph(x.id)));
              b.onclick = () => w.cancel(e.id, i);
              q.append(b);
            });
            r.append(q, el('div', 'meter prog', '<i></i>'));
          }
        }
        box.append(f, r);
      }
    }
    if (l.length > 1) {
      for (const b of box.querySelectorAll('[data-id]')) {
        const x = w.get(+b.dataset.id);
        if (x) b.querySelector('i').style.width = (x.hp / x.maxhp) * 100 + '%';
      }
      return;
    }
    const q = (s, f) => {
        const x = box.querySelector(s);
        if (x) f(x);
      },
      hf = e.hp / e.maxhp;
    if (e.type === 'mine') {
      q('.hpbar', x => {
        x.hidden = true;
      });
      q('.gl', x => {
        x.textContent = e.gold;
      });
    } else {
      q('.hpbar i', x => {
        x.style.width = hf * 100 + '%';
        x.style.background = hf > 0.6 ? '' : hf > 0.3 ? '#ffc93c' : '#ff5140';
      });
      q('.hp', x => {
        x.textContent =
          `${Math.ceil(e.hp)} / ${Math.round(e.maxhp)}` + (e.def.mana ? ` · ${Math.floor(e.mana)} mana` : '');
      });
    }
    q('.mana i', x => {
      x.style.width = (e.mana / e.def.mana) * 100 + '%';
    });
    q('.k', x => {
      x.textContent = e.kills;
    });
    q('.prog i', x => {
      x.style.width = (e.done ? (e.queue[0] ? e.queue[0].t / e.queue[0].T : 0) : e.prog) * 100 + '%';
    });
  }
}
