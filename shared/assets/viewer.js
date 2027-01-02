// The page that shows the library of 3D models: index.html beside this file. It only reads index.json and the packs, so a new
// model shows up by itself after `npm run assets -- catalog`. An address such as #moon-bunny or #moon-bunny/Ginger opens a model.

const $ = id => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };

// A title may go on after its first sentence, to tell how the model moves.
const nameOf = m => m.title.split('. ')[0], noteOf = m => m.title.split('. ').slice(1).join('. ').replaceAll('`', '');

// ---- loading, one pack at a time and only when wanted ----
const files = new Map();
const loadFile = src => {
  if (!files.has(src)) files.set(src, new Promise((done, fail) => document.head.append(el('script', { src, async: false, onload: done, onerror: () => fail(new Error(`${src} did not load`)) }))));
  return files.get(src);
};
// scene.js, textures.js and the like are on the page already.
const loadPack = pack => Promise.all([...pack.needs.filter(n => n.includes('/')), `${pack.name}.js`].map(loadFile));

// ---- a place to look at a model ----
function makeSet(canvas, size) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.shadowMap.enabled = true;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(28, 1, 0.01, 1000);
  const sun = new THREE.DirectionalLight(0xfff4e2, 1.9), sky = new THREE.HemisphereLight(0xffffff, 0x8a8f9c, 1.05);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  const pmrem = new THREE.PMREMGenerator(renderer);
  // Only shiny materials look at it. Metal is black without.
  scene.environment = pmrem.fromScene(new THREE.RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.5;
  scene.add(sun, sun.target, sky);
  if (size) renderer.setSize(size, size, false);
  return { renderer, scene, camera, sun };
}
// The space that what can be seen of a model takes up.
function boxOf(object) {
  const box = new THREE.Box3(), one = new THREE.Box3();
  object.updateMatrixWorld(true);
  object.traverseVisible(o => {
    if (!o.geometry) return;
    if (o.isInstancedMesh) { o.computeBoundingBox(); one.copy(o.boundingBox); } else { o.geometry.computeBoundingBox(); one.copy(o.geometry.boundingBox); }
    if (!one.isEmpty()) box.union(one.applyMatrix4(o.matrixWorld));
  });
  return box;
}
// Looks at a box from a side, as near as it fits. Returns its middle.
const AHEAD = [0.62, 0.42, 1];
function frame({ camera, sun }, box, room = 1.12) {
  const mid = box.getCenter(new THREE.Vector3()), radius = Math.max(0.001, box.getSize(new THREE.Vector3()).length() / 2);
  const way = new THREE.Vector3(...AHEAD).normalize(), right = new THREE.Vector3(0, 1, 0).cross(way).normalize(), up = way.clone().cross(right);
  const tall = Math.tan((camera.fov * Math.PI) / 360) / room, wide = tall * camera.aspect, p = new THREE.Vector3();
  let far = 0;
  for (let i = 0; i < 8; i++) {
    p.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).sub(mid);
    far = Math.max(far, p.dot(way) + Math.max(Math.abs(p.dot(right)) / wide, Math.abs(p.dot(up)) / tall));
  }
  camera.position.copy(mid).addScaledVector(way, far);
  camera.near = radius / 50;
  camera.far = far + radius * 20;
  camera.lookAt(mid);
  camera.updateProjectionMatrix();
  sun.target.position.copy(mid);
  sun.position.copy(mid).add(new THREE.Vector3(0.9, 1.7, 1.2).multiplyScalar(radius * 2));
  Object.assign(sun.shadow.camera, { left: -radius, right: radius, top: radius, bottom: -radius, near: radius * 0.5, far: radius * 8 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias = radius * 0.012;
  return mid;
}
// Gives back the graphics memory. Shapes and textures that other models share are simply sent again when they are next drawn.
const release = object => object.traverse(o => {
  o.geometry?.dispose();
  if (o.isInstancedMesh) o.dispose();
  for (const m of [o.material].flat()) if (m) for (const v of Object.values(m)) if (v?.isTexture) v.dispose();
});

// ---- the shelf ----
const models = new Map(), waiting = new Set();
let packs = [], small = null, kind = '', busy = false;

function buildShelf() {
  const shelf = $('shelf'), seen = new IntersectionObserver(list => {
    for (const { target, isIntersecting } of list) if (isIntersecting) waiting.add(target.dataset.id); else waiting.delete(target.dataset.id);
    takePictures();
  }, { root: shelf, rootMargin: '300px' });
  for (const pack of packs) {
    const row = el('div', { className: 'row' });
    for (const m of pack.models) {
      const card = el('button', { className: 'card', title: m.id }, el('i'), el('span', { textContent: nameOf(m) }));
      card.dataset.id = m.id;
      card.onclick = () => { location.hash = m.id; };
      models.set(m.id, { ...m, pack, card, words: `${m.id} ${m.title} ${m.tags} ${pack.name} ${pack.from ?? ''}`.toLowerCase() });
      row.append(card);
      seen.observe(card);
    }
    pack.section = el('section', {}, el('h2', { textContent: pack.name }), el('p', { textContent: `${pack.about.replace(/^\w+: /, '').replaceAll('`', '').replace(/^./, c => c.toUpperCase())}${pack.from ? ` From ${pack.from}.` : ''}` }), row);
    shelf.append(pack.section);
  }
  shelf.append(el('p', { id: 'none', hidden: true, textContent: 'No model fits. Try a shorter word, or All.' }));
}
async function takePictures() {
  if (busy) return;
  busy = true;
  small ??= makeSet(document.createElement('canvas'), 248);
  while (waiting.size) {
    const id = waiting.values().next().value, m = models.get(id);
    waiting.delete(id);
    if (m.pictured) continue;
    m.pictured = true;
    try {
      await loadPack(m.pack);
      const object = Assets.object(id, ...argsOf(m));
      small.scene.add(object);
      frame(small, boxOf(object));
      small.renderer.render(small.scene, small.camera);
      m.card.firstChild.style.backgroundImage = `url(${small.renderer.domElement.toDataURL('image/webp', 0.85)})`;
      small.scene.remove(object);
      release(object);
    } catch (e) {
      console.error(id, e);
      m.card.classList.add('wrong');
      m.card.title = e.message;
    }
    await new Promise(done => setTimeout(done)); // Lets the page scroll in between.
  }
  busy = false;
}
function sift() {
  const words = $('search').value.toLowerCase().split(/\s+/).filter(Boolean), from = $('from').value;
  let count = 0;
  for (const pack of packs) {
    let any = false;
    for (const { id } of pack.models) {
      const m = models.get(id), fits = (!kind || pack.name.startsWith(`${kind}/`)) && (!from || pack.from === from) && words.every(w => m.words.includes(w));
      m.card.hidden = !fits;
      if (fits) { any = true; count++; }
    }
    pack.section.hidden = !any;
  }
  $('count').textContent = `${count} model${count === 1 ? '' : 's'}`;
  $('none').hidden = count > 0;
  for (const b of $('kinds').children) b.setAttribute('aria-pressed', b.value === kind);
}

// ---- the stage ----
const stage = makeSet($('solid')), turns = new THREE.OrbitControls(stage.camera, $('view'));
turns.enableDamping = true;
turns.autoRotateSpeed = 2.4;
const floor = new THREE.Mesh(new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: 0.22 }));
floor.receiveShadow = true;
stage.scene.add(floor);
const on = { turn: !matchMedia('(prefers-reduced-motion: reduce)').matches, dark: false, wire: false, sprite: false };
let shown = null, asked = 0;

const headOf = id => Assets.list().find(a => a.id === id);
const argsOf = (m, look) => { const { looks } = headOf(m.id); return looks ? looks[look] ?? Object.values(looks)[0] : []; };
// What the page would write for these arguments. A whole number this big is a colour.
const say = v => (Number.isInteger(v) && v > 0xffff ? `0x${v.toString(16).padStart(6, '0')}` : typeof v === 'function' ? '…' : typeof v === 'string' ? `'${v}'` : Array.isArray(v) ? `[${v.map(say).join(', ')}]` : v && typeof v === 'object' ? `{ ${Object.entries(v).map(([k, x]) => `${k}: ${say(x)}`).join(', ')} }` : String(v));
const round = n => String(+n.toPrecision(3));

async function choose() {
  const [id, name] = decodeURIComponent(location.hash.slice(1)).split('/'), m = models.get(id), turn = ++asked;
  if (!m) {
    if (shown) { stage.scene.remove(shown.object); release(shown.object); shown = null; }
    stage.renderer.clear();
    document.querySelector('.card[aria-current]')?.removeAttribute('aria-current');
    $('title').textContent = `There is no model '${id}'`;
    for (const part of ['looks', 'facts', 'code']) $(part).replaceChildren();
    return;
  }
  document.querySelector('.card[aria-current]')?.removeAttribute('aria-current');
  m.card.setAttribute('aria-current', 'true');
  m.card.scrollIntoView({ block: 'nearest' });
  const look = m.looks?.includes(name) ? name : m.looks?.[0];
  $('title').textContent = nameOf(m);
  $('looks').hidden = !(m.looks?.length > 1);
  $('looks').replaceChildren(...(m.looks ?? []).map(l => {
    const b = el('button', { textContent: l, onclick: () => { location.hash = `${id}/${l}`; } });
    b.setAttribute('aria-pressed', l === look);
    return b;
  }));
  let object, args;
  try {
    await loadPack(m.pack);
    if (turn !== asked) return; // Something else was chosen in the meantime.
    args = argsOf(m, look);
    object = Assets.object(id, ...args);
  } catch (e) {
    console.error(id, e);
    $('facts').replaceChildren(el('dt', { textContent: 'Broken' }), el('dd', { textContent: e.message }));
    return;
  }
  if (shown) { stage.scene.remove(shown.object); release(shown.object); }
  shown = { id, args, object, box: boxOf(object), look };
  stage.scene.add(object);
  const size = shown.box.getSize(new THREE.Vector3());
  floor.position.set((shown.box.min.x + shown.box.max.x) / 2, shown.box.min.y - size.length() * 0.002, (shown.box.min.z + shown.box.max.z) / 2);
  floor.scale.setScalar(size.length() * 1.5);
  fit();
  turns.target.copy(frame(stage, shown.box, 1.35));
  let triangles = 0, meshes = 0;
  object.traverseVisible(o => { if (o.isMesh) { meshes++; triangles += ((o.geometry.index ?? o.geometry.attributes.position).count / 3) * (o.isInstancedMesh ? o.count : 1); } });
  const facts = {
    Id: id, Pack: `${m.pack.name}.js`, 'Made for': m.pack.from ?? 'the library',
    Size: `${round(size.x)} wide, ${round(size.y)} high, ${round(size.z)} deep`,
    ...(noteOf(m) && { 'To know': noteOf(m) }),
    Weight: `${Math.round(triangles).toLocaleString('en')} triangles in ${meshes} mesh${meshes === 1 ? '' : 'es'}`,
  };
  $('facts').replaceChildren(...Object.entries(facts).flatMap(([k, v]) => [el('dt', { textContent: k }), el('dd', { textContent: v })]));
  $('code').textContent = `Assets.object(${[id, ...args].map(say).join(', ')})`;
  apply();
}
function apply() {
  for (const k of Object.keys(on)) $(k).setAttribute('aria-pressed', on[k]);
  $('view').classList.toggle('dark', on.dark);
  turns.autoRotate = on.turn;
  stage.scene.overrideMaterial = on.wire ? apply.wires ??= new THREE.MeshBasicMaterial({ color: 0x3f8f86, wireframe: true }) : null;
  floor.visible = !on.wire;
  $('solid').hidden = on.sprite;
  $('flat').hidden = !on.sprite;
  if (on.sprite && shown) drawSprite();
}
// The same model as the picture that a game on a 2D canvas would draw.
function drawSprite() {
  const canvas = $('flat'), g = canvas.getContext('2d'), { clientWidth: w, clientHeight: h } = $('view'), size = shown.box.getSize(new THREE.Vector3());
  canvas.width = w;
  canvas.height = h;
  const across = Math.max((size.x + size.z) * Sprites.HW, (size.x + size.z) * Sprites.HH + size.y * Sprites.Z_PX), scale = (Math.min(w, h) * 0.8) / across;
  const s = Assets.sprite(shown.id, { scale }, ...shown.args), x = (w - s.w) / 2, y = (h - s.h) / 2;
  if (s.sh) {
    g.globalAlpha = 0.3;
    g.drawImage(s.sh.img, x + s.ox - s.sh.ox * scale, y + s.oy - s.sh.oy * scale, s.sh.img.width * scale, s.sh.img.height * scale);
    g.globalAlpha = 1;
  }
  g.drawImage(s.img, x, y);
}
function fit() {
  const { clientWidth: w, clientHeight: h } = $('view');
  if (!w || !h) return;
  stage.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  stage.renderer.setSize(w, h, false);
  stage.camera.aspect = w / h;
  stage.camera.updateProjectionMatrix();
}
function draw(now) {
  requestAnimationFrame(draw);
  if (!shown || on.sprite) return;
  if (on.turn) shown.object.traverse(o => o.userData.move?.(now / 1000));
  turns.update();
  stage.renderer.render(stage.scene, stage.camera);
}

// ---- starting ----
for (const k of Object.keys(on)) $(k).onclick = () => { on[k] = !on[k]; apply(); };
$('copy').onclick = async () => {
  const done = await navigator.clipboard.writeText($('code').textContent).then(() => 'Copied', () => 'Not copied');
  $('copy').textContent = done;
  setTimeout(() => { $('copy').textContent = 'Copy'; }, 1500);
};
$('search').oninput = $('from').onchange = sift;
new ResizeObserver(() => { fit(); if (on.sprite && shown) drawSprite(); }).observe($('view'));
addEventListener('hashchange', choose);

fetch('index.json').then(r => r.json()).then(list => {
  ({ packs } = list);
  const kinds = [...new Set(packs.map(p => p.name.split('/')[0]))];
  $('kinds').append(...['', ...kinds].map(k => el('button', { value: k, textContent: k ? k[0].toUpperCase() + k.slice(1) : 'All', onclick: () => { kind = k; sift(); $('shelf').scrollTop = 0; } })));
  $('from').append(el('option', { value: '', textContent: 'From any game' }), ...[...new Set(packs.map(p => p.from).filter(Boolean))].sort().map(f => el('option', { value: f, textContent: f })));
  buildShelf();
  sift();
  if (!models.has(decodeURIComponent(location.hash.slice(1)).split('/')[0])) history.replaceState(null, '', `#${packs[0].models[0].id}`);
  choose();
  requestAnimationFrame(draw);
}).catch(e => {
  console.error(e);
  $('title').textContent = 'The list of models did not load';
  $('facts').replaceChildren(el('dt', { textContent: 'Try' }), el('dd', { textContent: 'This page needs a web server: run "python -m http.server 8080" in the root, and open /shared/assets/ there.' }));
});

// A game controller, as on the landing page: all of the page is a menu. See CONTROLLER.md.
usePad({ play: () => false, left: [() => {}, 'Choose'], dpad: null, right: [() => {}, 'Scroll'], a: [() => {}, 'Look at it'], b: ['#back', 'All games'], start: ['#back', 'All games'] });
