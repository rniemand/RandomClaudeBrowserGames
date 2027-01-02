// Shared: the library of 3D models that all games draw from. Load it, with `defer`, before the packs and the game's scripts.
// README.md beside this file tells how to find, use and add a model. CATALOG.md lists them all.
//
//   const hound = Assets.object('crypt-foe-hound');       always a three.js object, ready for scene.add()
//   const crowd = Assets.shape('lost-sock');               always one BufferGeometry with vertex colours, for an InstancedMesh
//   const cart = Assets.make('cake-cart');                 just what its maker returns: often { group, and the parts that move }
//   const sprite = Assets.sprite('march-hero', { scale: 2 }, 1);   a flat picture for a 2D canvas (needs sprites.js)
//
// make(id, ...args)        what the maker gives for these arguments. See `looks` in the pack for examples of them.
// maker(id)                a function that does the same
// table(prefix, keys)      { key: maker } for a family of models, such as table('crypt-', ['urn', 'chest']).
//                          A key like bigSlug is found as big-slug.
// made(prefix, keys)       the same, but with each of them made at once
// object(id, ...args)      the same model as an Object3D, whatever its maker returns. Without arguments: its first look.
// shape(id, ...args)       the same model as one geometry without an index, coloured by vertex, for crowds
// sprite(id, options, ...args)  the same model as { img, ox, oy, s }. See sprites.js.
// kit(name)                the paints, textures and helpers that packs of one origin share
// list()                   what is loaded: [{ id, pack, title, tags, looks }]
//
// A pack is a file that calls  Assets.pack('actors/hounds', { id: { title, tags, looks } }, () => { ...; return { id: maker }; })
// Nothing in a pack or kit runs until one of its models is wanted, so loading one costs little. Its names stay inside it.

const Assets = (() => {
  const entries = new Map(), kits = new Map();
  const slug = key => String(key).replace(/([a-z\d])([A-Z])/g, '$1-$2').toLowerCase();
  const fail = text => { throw new Error(`${text} See shared/assets/CATALOG.md.`); };

  const entry = id => entries.get(id) ?? fail(`There is no model '${id}' in the packs on this page.`);
  const raw = id => {
    const e = entry(id);
    e.pack.makers ??= e.pack.build();
    return e.pack.makers[id] ?? fail(`${e.pack.name} lists '${id}' but does not make it.`);
  };
  const make = (id, ...args) => {
    const maker = raw(id);
    // Asked for nothing in particular, a model that needs to be told something shows its first look.
    return maker(...(args.length || !maker.length ? args : Object.values(entry(id).looks ?? {})[0] ?? []));
  };

  // ---- one form for all ----
  const paints = {};
  const paintFor = (g, glow) => {
    const colored = !!g.attributes.color;
    return paints[`${colored} ${!!glow}`] ??= glow
      ? new THREE.MeshBasicMaterial({ vertexColors: colored })
      : new THREE.MeshLambertMaterial({ vertexColors: colored });
  };
  const GLOWING = /^(glow|lit|shine|beam)$/;
  const toObject = (x, glow = false) => {
    if (!x || typeof x !== 'object') return null;
    if (x.isObject3D) return x;
    if (x.isBufferGeometry) {
      const m = new THREE.Mesh(x, paintFor(x, glow));
      m.castShadow = m.receiveShadow = !glow;
      return m;
    }
    if (x.isSpriteMesh) return Sprites.toObject(x);
    if (!Array.isArray(x)) for (const key of ['group', 'root', 'object']) if (x[key]?.isObject3D) return x[key];
    const g = new THREE.Group();
    for (const [key, value] of Object.entries(x)) {
      const o = toObject(value, glow || GLOWING.test(key));
      if (o) g.add(o);
    }
    return g.children.length ? g : null;
  };
  const object = (id, ...args) => {
    const out = make(id, ...args), { show } = entry(id).pack.makers;
    return toObject(show?.[id] ? show[id](out) : out) ?? fail(`'${id}' makes nothing that can be shown.`);
  };
  const shape = (id, ...args) => {
    const root = object(id, ...args), parts = [], white = new THREE.Color(1, 1, 1);
    root.updateMatrixWorld(true);
    root.traverse(m => {
      if (!m.isMesh || !m.visible) return;
      const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone(), n = g.attributes.position.count;
      const own = [m.material].flat()[0], tone = own.color ?? white, old = own.vertexColors && g.attributes.color, colors = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) colors.set([tone.r * (old ? old.getX(i) : 1), tone.g * (old ? old.getY(i) : 1), tone.b * (old ? old.getZ(i) : 1)], i * 3);
      for (const name of Object.keys(g.attributes)) if (name !== 'position' && name !== 'normal') g.deleteAttribute(name);
      g.morphAttributes = {};
      if (!g.attributes.normal) g.computeVertexNormals();
      g.clearGroups();
      g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      const copies = m.isInstancedMesh ? m.count : 1, at = new THREE.Matrix4();
      for (let i = 0; i < copies; i++) {
        if (m.isInstancedMesh) m.getMatrixAt(i, at);
        parts.push((copies > 1 ? g.clone() : g).applyMatrix4(at.clone().premultiply(m.matrixWorld)));
      }
    });
    return THREE.mergeGeometries(parts);
  };
  const sprite = (id, options, ...args) => {
    const out = make(id, ...args);
    return Sprites.bake(out.isSpriteMesh ? out : Sprites.fromShape(shape(id, ...args)), options);
  };

  return {
    slug, make, object, toObject, shape, sprite,
    maker: id => (...args) => make(id, ...args),
    table: (prefix, keys) => Object.fromEntries(keys.map(k => [k, (...args) => make(prefix + slug(k), ...args)])),
    made: (prefix, keys) => Object.fromEntries(keys.map(k => [k, make(prefix + slug(k))])),
    list: () => [...entries].map(([id, { pack, ...about }]) => ({ id, pack: pack.name, ...about })),
    // ---- for packs and kits ----
    pack(name, about, build) {
      const pack = { name, build, makers: null };
      for (const [id, info] of Object.entries(about)) {
        if (entries.has(id)) throw new Error(`Two packs have a model '${id}': ${entries.get(id).pack.name} and ${name}`);
        entries.set(id, { ...info, pack });
      }
    },
    // Entries for a whole table: each('crypt-', THINGS), or each('moon-hat-', HATS, id => hatModel(id)).
    each: (prefix, table, via) => Object.fromEntries(Object.entries(table).map(([key, value]) => {
      const maker = via ? (...args) => via(key, ...args) : typeof value === 'function' ? value : () => value;
      if (via) Object.defineProperty(maker, 'length', { value: Math.max(0, via.length - 1) });
      return [prefix + slug(key), maker];
    })),
    kit(name, build) {
      if (build) { kits.set(name, { build, made: null }); return null; }
      const kit = kits.get(name) ?? fail(`The kit '${name}' is not on this page.`);
      return kit.made ??= kit.build();
    },
  };
})();
