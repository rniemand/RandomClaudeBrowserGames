// Embermarch: turns models into sprites, and keeps them. The models are in the library, shared/assets/, and `Sprites` is
// the renderer, shared/sprites.js. Both are classic scripts that load before the modules.
import { UNITS, BUILDINGS } from './data.js';

const { Mesh, bake } = Sprites;
export const TEAM_CSS = ['#5b93ff', '#ff6a45', '#b98aff', '#6fd79a'];
const PI = Math.PI;
// A type such as m_worker is march-worker in the library, and c_worker is cinder-worker.
const MARCH = Assets.table('march-', ['worker', 'melee', 'ranged', 'caster', 'hero', 'cav', 'siege', 'marshal', 'hall', 'farm', 'camp', 'barracks', 'smithy', 'tower', 'sanctum', 'workshop', 'spire']);
const CINDER = Assets.table('cinder-', ['worker', 'melee', 'ranged', 'caster', 'hero', 'cav', 'siege', 'vessa', 'cart', 'hall', 'farm', 'camp', 'barracks', 'smithy', 'tower', 'sanctum', 'workshop', 'pyre', 'throne']);
const mine = Assets.maker('ember-mine');
const TREES = Assets.table('ember-tree-', ['green', 'autumn', 'snow', 'ash']);
const model = type => (type === 'mine' ? mine : (type[0] === 'm' ? MARCH : CINDER)[type.slice(2)]);

// ---------------- caches ----------------
const cache = new Map(),
  memo = (k, f) => {
    let v = cache.get(k);
    if (!v) cache.set(k, (v = f()));
    return v;
  };
export const WALK_F = 8;
export const ATK_F = 7;
export const DIE_F = 4;
export function unitSprite(type, tm, dir, act, f, variant = 0) {
  return memo(`u${type},${tm},${dir},${act},${f},${variant}`, () => {
    const m = new Mesh(),
      p = { carry: variant % 3, tool: variant >= 3 ? 2 : 1 };
    if (act === 'w') p.walk = (f / WALK_F) * 6.283;
    if (act === 'a') p.atk = f / (ATK_F - 1);
    const fall = act === 'd' ? (f + 1) / DIE_F : 0;
    m.push(0, 0, 0, (dir * PI) / 4);
    if (fall) m.push(-fall * 0.1, 0, fall * 0.12, 0, fall * 1.45);
    model(type)(tm, p, m);
    const s = bake(m, { scale: 1.5, shadow: act !== 'd' });
    return s;
  });
}
export const STAGES = 4;
export function buildingSprite(type, tm, stage = STAGES) {
  return memo(`b${type},${tm},${stage}`, () => {
    const { WOODL } = Assets.kit('embermarch');
    const m = new Mesh(),
      s = BUILDINGS[type].size;
    model(type)(tm, m);
    let clip = 1e9;
    if (stage < STAGES) {
      const z = 2.4 * [0.12, 0.3, 0.52, 0.75][stage];
      clip = z;
      m.box(0, 0, 0, s * 0.92, s * 0.92, 0.05, { c: 0x8a6f4c, p: 'wood' });
      const w = s * 0.46;
      for (const [x, y] of [
        [-w, -w],
        [w, -w],
        [-w, w],
        [w, w],
        [0, w],
        [w, 0],
      ])
        m.box(x, y, 0, 0.07, 0.07, z, WOODL);
      for (let q = 0.4; q < z; q += 0.55)
        m.box(0, w, q, s * 0.95, 0.05, 0.05, WOODL).box(w, 0, q, 0.05, s * 0.95, 0.05, WOODL);
    }
    return bake(m, { scale: 1.5, selfShadow: stage === STAGES, clip });
  });
}
export const treeSprite = (theme, v, k) =>
  memo(`t${theme},${v},${k}`, () => {
    const m = new Mesh();
    m.push(0, 0, 0, k * 1.7, 0, 0, 0.92 + k * 0.13);
    TREES[theme](v, m);
    return bake(m, { scale: 1.5, selfShadow: true });
  });
export const rockSprite = (theme, v) =>
  memo(`r${theme},${v}`, () => {
    return bake(Assets.make('ember-rock', v, theme), { scale: 1.5, selfShadow: true });
  });
export const decorSprite = k =>
  memo('d' + k, () => {
    const m = k.startsWith('hearth') ? Assets.make('ember-hearth', +k.slice(6) + 1) : Assets.make(k === 'pit' ? 'ember-pit' : 'ember-shrine');
    return bake(m, { scale: 1.5 });
  });
export function icon(type, tm, size = 96) {
  return memo(`i${type},${tm},${size}`, () => {
    const m = new Mesh(),
      u = UNITS[type];
    let s;
    if (u) {
      m.push(0, 0, 0, 0.55);
      model(type)(tm, {}, m);
      s = bake(m, { scale: 2.6, shadow: false });
    } else {
      model(type)(tm, m);
      s = bake(m, { scale: 1.2, shadow: false });
    }
    const cv = document.createElement('canvas');
    cv.width = cv.height = size;
    const g = cv.getContext('2d'),
      gr = g.createRadialGradient(size / 2, size * 0.4, 4, size / 2, size / 2, size * 0.75),
      cold = type[0] !== 'c';
    gr.addColorStop(0, cold ? '#5b6f86' : '#7a4a3a');
    gr.addColorStop(1, cold ? '#1c2634' : '#2a1512');
    g.fillStyle = gr;
    g.fillRect(0, 0, size, size);
    g.imageSmoothingQuality = 'high';
    const big = u && (u.role === 'cav' || u.role === 'siege' || u.role === 'cart');
    if (u && !big) {
      const k = (size / s.w) * 1.02,
        h = s.h * k;
      g.drawImage(s.img, (size - s.w * k) / 2, h > size ? size * 0.05 : (size - h) / 2, s.w * k, h);
    } else {
      const k = Math.min(size / s.w, size / s.h) * 0.97;
      g.drawImage(s.img, (size - s.w * k) / 2, (size - s.h * k) / 2, s.w * k, s.h * k);
    }
    return cv;
  });
}
export const cacheSize = () => cache.size;
