// Looks after the library of 3D models in shared/assets/. Run from the repo root:
//
//   node tools/assets.mjs                 builds every model, checks every game's links, and fails at anything wrong. About 20 seconds
//   node tools/assets.mjs catalog         writes shared/assets/CATALOG.md and index.json, the list the viewer loads
//   node tools/assets.mjs find rabbit     models whose name, title or tags fit
//   node tools/assets.mjs link my-game    puts the packs, kits and three.js classes that a game uses into its index.html
//
// `npm run assets -- find rabbit` does the same.
import { readdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { createContext, runInContext, Script } from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), home = path.join(root, 'shared/assets');
const read = file => readFileSync(path.join(root, file), 'utf8').replaceAll('\r\n', '\n');
const ADDONS = { mergeGeometries: 'utils/BufferGeometryUtils.js', toCreasedNormals: 'utils/BufferGeometryUtils.js', RoundedBoxGeometry: 'geometries/RoundedBoxGeometry.js' };

// ---------------------------------------------------------------- reading the library

const packFiles = () => readdirSync(home, { withFileTypes: true }).filter(d => d.isDirectory() && d.name !== 'kits')
  .flatMap(d => readdirSync(path.join(home, d.name)).filter(f => f.endsWith('.js')).map(f => `${d.name}/${f.slice(0, -3)}`)).sort();
// The line `// Needs: scene.js, kits/can-do.js` in a pack or kit names the other files it cannot do without:
// those with a folder are in shared/assets/, the rest in shared/.
const needsOf = file => read(`shared/assets/${file}.js`).match(/^\/\/ Needs: (.+?)\.?$/m)?.[1].split(/, */) ?? [];
const allNeeds = (file, seen = new Set()) => {
  for (const need of needsOf(file)) {
    if (seen.has(need)) continue;
    seen.add(need);
    if (need.includes('/')) allNeeds(need.slice(0, -3), seen);
  }
  return seen;
};
// The three.js classes that a pack, kit or game needs: those it names, and those behind the shared helpers it calls.
// For a game only the first and those behind Assets, as the headers of the helpers tell what they want.
const BEHIND = [
  [/\bput\(/, 'Mesh'], [/\bpaint\(/, 'MeshLambertMaterial'], [/\bboth: true/, 'DoubleSide'], [/\blathe\(/, 'LatheGeometry', 'Vector2'], [/\bpart\(/, 'BufferAttribute', 'Color', 'Object3D'],
  [/\bstandard\(/, 'MeshStandardMaterial'], [/\bcanvasTexture\(/, 'CanvasTexture', 'RepeatWrapping', 'SRGBColorSpace'],
  [/\bAssets\.(shape|sprite)\(/, 'mergeGeometries', 'BufferAttribute', 'Color', 'Matrix4'], [/\bAssets\.(object|shape|sprite)\(/, 'Group', 'Mesh', 'MeshBasicMaterial', 'MeshLambertMaterial'],
];
const threeIn = (text, helpers = true) => {
  const code = text.replace(/^\s*\/\/.*$/gm, '');
  return [...[...code.matchAll(/\bTHREE\.([A-Za-z]\w+)/g)].map(m => m[1]), ...BEHIND.filter(([sign]) => (helpers || sign.source.includes('Assets')) && sign.test(code)).flatMap(([, ...names]) => names)];
};

// What the heads of the packs say. It runs them without building anything.
function library() {
  const packs = packFiles().map(name => {
    const text = read(`shared/assets/${name}.js`), models = [];
    runInContext(text, createContext({ Assets: { pack(said, about) {
      if (said !== name) throw new Error(`shared/assets/${name}.js calls itself '${said}'`);
      for (const [id, a] of Object.entries(about)) models.push({ id, title: a.title, tags: a.tags ?? '', looks: a.looks ? Object.keys(a.looks) : undefined });
    } } }));
    return { name, about: text.match(/^\/\/ (.+)/)[1].replace(/ First made for .*/, ''), from: text.match(/^\/\/ .+ First made for (.+?)\. How to/)?.[1], needs: [...allNeeds(name)], models };
  });
  const ids = new Map();
  for (const p of packs) for (const m of p.models) {
    if (ids.has(m.id)) throw new Error(`Two packs have a model '${m.id}': ${ids.get(m.id).name} and ${p.name}`);
    if (!/^[a-z\d]+(-[a-z\d]+)*$/.test(m.id)) throw new Error(`'${m.id}' in ${p.name} should be in small letters with hyphens`);
    if (!m.title) throw new Error(`'${m.id}' in ${p.name} has no title`);
    ids.set(m.id, p);
  }
  return { packs, ids };
}

// ---------------------------------------------------------------- the catalogue

const kits = () => readdirSync(path.join(home, 'kits')).filter(f => f.endsWith('.js')).sort();
function catalog({ packs }) {
  const count = packs.reduce((n, p) => n + p.models.length, 0), lines = [
    '# Catalogue of 3D models', '', `Written by \`npm run assets -- catalog\`. Do not edit it. ${count} models in ${packs.length} packs. [README.md](README.md) tells how to use them, and \`npm run assets -- find <word>\` searches.`, '',
    'A model with several looks takes arguments. They are in the head of its pack.', ''];
  let category = '';
  for (const p of packs) {
    const now = p.name.split('/')[0];
    if (now !== category) lines.push(`## ${category = now}`, '');
    lines.push(`### [${p.name}](${p.name}.js)`, '', `${p.about}${p.from ? ` (${p.from})` : ''}`, '', ...p.models.map(m => `- \`${m.id}\` ${m.title}${m.looks?.length > 1 ? ` (${m.looks.length} looks)` : ''}`), '');
  }
  lines.push('## Kits', '', 'Paints, textures and helpers. `const { steel } = Assets.kit(\'can-do\');` gets one from its kit.', '');
  for (const f of kits()) {
    const text = read(`shared/assets/kits/${f}`), names = text.match(/\n  return \{([^}]*)\};\n\}\);/)?.[1].trim().split(/,\s*/).filter(Boolean) ?? [];
    lines.push(`- [${f.slice(0, -3)}](kits/${f}): ${text.match(/^\/\/ Kit: (.+?) Made for/)?.[1] ?? ''} ${names.map(n => `\`${n}\``).join(', ')}`);
  }
  return {
    'CATALOG.md': lines.join('\n') + '\n',
    'index.json': `{ "packs": [\n${packs.map(p => JSON.stringify(p)).join(',\n')}\n] }\n`,
  };
}

// ---------------------------------------------------------------- what a game uses

const games = () => readdirSync(path.join(root, 'games')).filter(g => existsSync(path.join(root, 'games', g, 'index.html')));
const scriptsOf = html => [...html.replace(/<!--[\s\S]*?-->/g, '').matchAll(/<script\b[^>]*\bsrc="([^"]+)"/g)].map(m => m[1]);
const ownText = slug => {
  const dir = path.join(root, 'games', slug), out = [];
  for (const d of ['', 'src/']) if (existsSync(path.join(dir, d))) for (const f of readdirSync(path.join(dir, d))) if (f.endsWith('.js')) out.push(read(`games/${slug}/${d}${f}`));
  return out.join('\n');
};
// The packs and kits named in a game's calls of Assets. A name that ends in a hyphen stands for all models that begin with it.
const slugOf = key => key.replace(/([a-z\d])([A-Z])/g, '$1-$2').toLowerCase();
function used(slug, { packs, ids }) {
  const packNames = new Set(), files = new Set(), unknown = [];
  // A family that names its members is exact. What is left is read line by line.
  const text = ownText(slug).replace(/Assets\.(?:table|made)\(\s*'([^']+)',\s*\[([^\]]*)\]\)/g, (_, prefix, keys) => {
    for (const [, key] of keys.matchAll(/['"]([^'"]+)['"]|(?<![\w'"])\d+/g)) {
      const id = prefix + slugOf(key);
      if (ids.has(id)) packNames.add(ids.get(id).name); else unknown.push(id);
    }
    return '';
  });
  for (const line of text.split('\n')) {
    for (const [, kit] of line.matchAll(/Assets\.kit\('([\w-]+)'\)/g)) files.add(`kits/${kit}.js`);
    if (!/Assets\.(make|maker|made|table|object|shape|sprite)\b/.test(line)) continue;
    for (const [, name] of line.matchAll(/['`]([a-z\d]+(?:-[a-z\d]+)*-?)(?=['`$])/g)) {
      const hits = name.endsWith('-') ? packs.filter(p => p.models.some(m => m.id.startsWith(name))) : ids.has(name) ? [ids.get(name)] : [];
      if (!hits.length && name.includes('-')) unknown.push(name);
      hits.forEach(p => packNames.add(p.name));
    }
  }
  if (!packNames.size && !files.size) return { files: [], shared: [], unknown };
  const shared = new Set();
  for (const file of [...packNames, ...[...files].map(f => f.slice(0, -3))]) for (const need of allNeeds(file)) (need.includes('/') ? files : shared).add(need);
  packNames.forEach(n => files.add(`${n}.js`));
  const order = f => `${f.startsWith('kits/') ? 0 : 1}${f}`;
  return { files: ['library.js', ...[...files].sort((a, b) => (order(a) < order(b) ? -1 : 1))], shared: [...shared], unknown };
}
const usesThree = html => /from 'three'/.test(html);
function classesMissing(slug, html) {
  if (!usesThree(html)) return [];
  const whole = /import \* as THREE/.test(html); // has every class of three.js itself, so only the addons can be missing
  const have = html.match(/THREE(?: =|:) \{([\s\S]*?)\}/)?.[1] ?? '', wanted = new Set(threeIn(ownText(slug), false));
  for (const src of scriptsOf(html)) if (/shared\/assets\/.+\//.test(src)) threeIn(read(path.posix.join('games', slug, src))).forEach(n => wanted.add(n));
  return [...wanted].filter(n => (!whole || ADDONS[n]) && !new RegExp(`\\b${n}\\b`).test(have)).sort();
}

function link(slug, lib) {
  const file = `games/${slug}/index.html`, { files, shared, unknown } = used(slug, lib);
  let html = read(file);
  if (unknown.length) throw new Error(`${slug} asks for models that are in no pack: ${unknown.join(', ')}`);
  html = html.replace(/<script defer src="\.\.\/\.\.\/shared\/assets\/[^"]+"><\/script>\n/g, '');
  for (const need of shared) if (!html.includes(`shared/${need}"`)) {
    html = html.replace(/<script defer src="\.\.\/\.\.\/shared\/(?:full-screen|pad)\.js"><\/script>\n/, all => `<script defer src="../../shared/${need}"></script>\n${all}`);
  }
  const last = html.lastIndexOf('<script defer src="../../shared/'), at = html.indexOf('\n', last) + 1;
  html = html.slice(0, at) + files.map(f => `<script defer src="../../shared/assets/${f}"></script>\n`).join('') + html.slice(at);
  const missing = classesMissing(slug, html);
  if (missing.length) {
    const plain = missing.filter(n => !ADDONS[n]), addons = missing.filter(n => ADDONS[n]);
    if (plain.length) html = html.replace(/,?(\s*)\}(\s*)from 'three';/, (_, a, b) => `,\n    ${plain.join(', ')},\n  }${b}from 'three';`);
    for (const n of addons) if (!new RegExp(`import \\{[^}]*\\b${n}\\b`).test(html)) html = html.replace(/from 'three';\n/, all => `${all}  import { ${n} } from 'three/addons/${ADDONS[n]}';\n`);
    if (!/import \* as THREE/.test(html)) html = html.replace(/(THREE = \{[\s\S]*?),?(\s*)\};/, (_, a) => `${a},\n    ${missing.join(', ')},\n  };`);
    else if (/\.\.\.THREE,/.test(html)) html = html.replace('...THREE,', () => `...THREE, ${missing.join(', ')},`);
    else html = html.replace(/globalThis\.THREE = THREE;|\{ THREE,/, all => all.replace(/THREE;|THREE,/, t => `${t === 'THREE,' ? 'THREE: ' : ''}{ ...THREE, ${missing.join(', ')} }${t.at(-1)}`));
  }
  if (html === read(file)) return console.log(`${slug}: nothing to add`);
  writeFileSync(path.join(root, file), html);
  console.log(`${slug}: ${files.length} files of the library${missing.length ? `, and named ${missing.join(', ')}` : ''}`);
}

// ---------------------------------------------------------------- building everything, without a browser

// Stands in for a canvas: takes any call, and gives pictures that are all zeros.
const pretend = () => {
  const any = new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'width' ? 10 : any), set: () => true, apply: () => any });
  const canvas = (w = 300, h = 150) => ({ width: w, height: h, style: {}, toDataURL: () => '', addEventListener() {},
    getContext() {
      return new Proxy({ canvas: this }, { set: () => true, get: (t, k) => k === 'canvas' ? t.canvas
        : k === 'measureText' ? () => ({ width: 10 })
        : k === 'createImageData' || k === 'getImageData' ? (a, b, c, d) => { const w = Math.round(c ?? a), h = Math.round(d ?? b); return { width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }; } : any });
    } });
  return { createElement: () => canvas(), createElementNS: () => canvas(), OffscreenCanvas: function (w, h) { return canvas(w, h); } };
};
async function buildAll({ packs }) {
  const three = await import('three'), addons = { ...await import('three/addons/utils/BufferGeometryUtils.js'), ...await import('three/addons/geometries/RoundedBoxGeometry.js') };
  const base = { ...three, mergeGeometries: addons.mergeGeometries, toCreasedNormals: addons.toCreasedNormals, RoundedBoxGeometry: addons.RoundedBoxGeometry };
  const wrong = [];
  let built = 0;
  for (const pack of packs) {
    // Each pack gets a page of its own, with only the files it says it needs, so a missing one is found here.
    const fake = pretend(), at = createContext({ THREE: { ...base }, document: fake, OffscreenCanvas: fake.OffscreenCanvas, console, performance, Float32Array, Uint16Array, Uint32Array, devicePixelRatio: 1, matchMedia: () => ({ matches: false }), ImageData: class { constructor(a, w, h) { Object.assign(this, { data: a, width: w, height: h }); } } });
    const load = file => runInContext(read(file), at, { filename: file });
    try {
      pack.needs.filter(n => !n.includes('/')).forEach(n => load(`shared/${n}`));
      load('shared/assets/library.js');
      pack.needs.filter(n => n.includes('/')).forEach(n => load(`shared/assets/${n}`));
      load(`shared/assets/${pack.name}.js`);
    } catch (e) { wrong.push(`${pack.name}: ${e.message}`); continue; }
    const { bad, n } = runInContext(`(() => {
      const bad = [], box = new THREE.Box3();
      let n = 0;
      for (const { id, looks, pack } of Assets.list()) if (pack === ${JSON.stringify(pack.name)}) for (const [look, args] of Object.entries(looks ?? { '': [] })) {
        try {
          n++;
          const o = Assets.object(id, ...args);
          box.setFromObject(o);
          if (box.isEmpty() || ![...box.min, ...box.max].every(Number.isFinite)) bad.push(id + ' ' + look + ': is empty, or has a place that is not a number');
        } catch (e) { bad.push(id + ' ' + look + ': ' + e.message + ' ' + (e.stack.split('\\n')[1] ?? '').trim()); }
      }
      return { bad, n };
    })()`, at);
    const listed = pack.models.reduce((sum, m) => sum + (m.looks?.length ?? 1), 0);
    if (n !== listed) wrong.push(`${pack.name}: lists ${listed} looks, but only ${n} were tried`);
    built += n;
    bad.forEach(b => wrong.push(`${pack.name}: ${b}`));
  }
  return { built, wrong };
}

// ---------------------------------------------------------------- what to do

// Quick checks, also made by tools/check-site.mjs: the catalogue is up to date and each game loads what it uses.
export function checkLinks() {
  const wrong = [], lib = library();
  for (const [name, text] of Object.entries(catalog(lib))) if (!existsSync(path.join(home, name)) || read(`shared/assets/${name}`) !== text) wrong.push(`shared/assets/${name} is out of date. Run npm run assets -- catalog`);
  for (const slug of games()) {
    const html = read(`games/${slug}/index.html`), { files, shared, unknown } = used(slug, lib), have = scriptsOf(html);
    for (const id of unknown) wrong.push(`${slug} asks for the model '${id}', which is in no pack`);
    const lost = [...files.map(f => `../../shared/assets/${f}`), ...shared.map(f => `../../shared/${f}`)].filter(f => !have.includes(f));
    const spare = have.filter(f => f.startsWith('../../shared/assets/') && !files.includes(f.slice(20)));
    const classes = classesMissing(slug, html);
    // Classic scripts share their names, so two that declare the same one stop the game. Read as one, they do so here.
    try { new Script(have.filter(f => !/^(https?:)?\/\//.test(f) && !new RegExp(`type="module"[^>]*src="${f}"`).test(html)).map(f => read(path.posix.join('games', slug, f))).join('\n;\n')); } catch (e) { wrong.push(`${slug}: its scripts do not go together. ${e.message}. If a shared file has that name, use it, or give the game's own another`); }
    if (lost.length || spare.length || classes.length) wrong.push(`${slug}: ${[lost.length && `does not load ${lost.join(', ')}`, spare.length && `loads ${spare.join(', ')} for nothing`, classes.length && `does not name ${classes.join(', ')} in its THREE`].filter(Boolean).join('; ')}. Run npm run assets -- link ${slug}`);
  }
  return wrong;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [what, ...words] = process.argv.slice(2);
  if (what === 'catalog') {
    for (const [name, text] of Object.entries(catalog(library()))) writeFileSync(path.join(home, name), text);
    console.log('Wrote shared/assets/CATALOG.md and index.json.');
  } else if (what === 'find') {
    for (const p of library().packs) for (const m of p.models) if (words.every(w => `${m.id} ${m.title} ${m.tags} ${p.name}`.toLowerCase().includes(w.toLowerCase()))) console.log(`${m.id.padEnd(30)} ${m.title}  [${p.name}]${m.looks ? `  looks: ${m.looks.join(', ')}` : ''}`);
  } else if (what === 'link') {
    const lib = library();
    for (const slug of words[0] === 'all' ? games().filter(g => used(g, lib).files.length) : words) link(slug, lib);
  } else if (what) {
    console.error(`There is no '${what}'. Use catalog, find, link, or nothing at all to check.`);
    process.exit(1);
  } else {
    const { built, wrong } = await buildAll(library());
    wrong.push(...checkLinks());
    wrong.forEach(w => console.error(w));
    console.log(wrong.length ? `${wrong.length} things are wrong with the models.` : `All ${built} looks of the models can be built, and every game loads what it uses.`);
    process.exit(wrong.length ? 1 : 0);
  }
}
