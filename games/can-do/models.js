// Which models of the shared library Can Do uses. They live in shared/assets/: change or add them there.
const { DARK, GRAIN, FINE, BROAD, worn, steel, rusty, timber, zinc, rubber, lamp, plain, GOLD, RED, group, fix, hose, bake, sign,
  CanField, ANVIL, drumShape, TYRE, PERCH } = Assets.kit('can-do');
const oneCan = Assets.maker('soda-can');
const pressModel = level => Assets.make('can-press', level, PRESS[level].plate);
const tubModel = Assets.maker('scrap-tub');
const carryModel = Assets.maker('can-carrier');
const handModel = Assets.maker('work-glove');
const truckModel = Assets.maker('scrap-truck');
const HELPER_MODELS = Assets.table('can-helper-', ['raccoon', 'hammer', 'elephant', 'roller', 'dinosaur', 'robot', 'moon']);
const findModel = (id, ...args) => Assets.make('can-find-' + Assets.slug(id), ...args);
const machineModel = Assets.maker('billion-machine');
const SHOP_PICTURES = Assets.table('can-shop-', ['speed', 'shoes', 'shine', 'lucky', 'chute', 'motor', 'belt']);

// Everything in the yard. Models face +z and stand on y = 0 unless they say otherwise.

// The colours of confetti. The cans have their own, in INKS.
const LABELS = [0xb3262b, 0x1f5796, 0x2d7a48, 0xd0701f, 0xc9ccd0, 0xc9a13a, 0x8e2f4e, 0x2b8088];

// A square of heaped cans, photographed from above. It repeats without seams.
function heapMaps(renderer) {
  const size = 1024, wide = 17, { fraction } = dice(7), scene = new THREE.Scene(), field = new CanField(scene, 3200);
  field.begin();
  for (let i = 0; i < 2100; i++) {
    const x = (fraction() - 0.5) * wide, z = (fraction() - 0.5) * wide, y = (i / 2100) * 1.6, k = Math.floor(fraction() * 8), flat = fraction() < 0.22 ? 1 : 0;
    const turn = [1.57 + (fraction() - 0.5) * 1.1, fraction() * 6.3, fraction() * 6.3], clean = 0.45 + fraction() * 0.5;
    for (const ox of [-wide, 0, wide]) for (const oz of [-wide, 0, wide]) if (Math.abs(x + ox) < wide / 2 + 0.7 && Math.abs(z + oz) < wide / 2 + 0.7) field.add(x + ox, y, z + oz, 1, k, flat, flat ? turn[0] - 1.57 : turn[0], turn[1], turn[2], clean);
  }
  field.end();
  const sun = new THREE.DirectionalLight(0xffffff, 2.2);
  sun.position.set(3, 9, 5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 25 });
  scene.add(sun);
  scene.environment = sky();
  scene.background = new THREE.Color(0x1a1a1a);
  const camera = new THREE.OrthographicCamera(-wide / 2, wide / 2, wide / 2, -wide / 2, 0.1, 20);
  camera.position.y = 8;
  camera.rotation.x = -Math.PI / 2;
  renderer.setPixelRatio(1);
  renderer.setSize(size, size, false);
  const tone = renderer.toneMapping;
  renderer.toneMapping = THREE.NoToneMapping;
  const shoot = data => canvasTexture(size, size, c => { renderer.render(scene, camera); c.drawImage(renderer.domElement, 0, 0); }, { data, repeat: 1 });
  const map = shoot(false);
  scene.overrideMaterial = new THREE.MeshNormalMaterial();
  scene.background = new THREE.Color().setRGB(0.5, 0.5, 1, THREE.SRGBColorSpace);
  const normalMap = shoot(true);
  renderer.toneMapping = tone;
  sun.shadow.map?.dispose();
  return { map, normalMap };
}

// Where they stand, seconds for one crush, how wide the cans under them lie, and where friends of the same kind go.
const HELPER_SPOTS = {
  raccoon: { at: [-5.6, 0, -8.4], beat: 0.9, wide: 0.5, more: [[-7, 0, -7.8], [-6.7, 0, -9.7]] },
  hammer: { at: [5.4, 0, -9], beat: 0.8, wide: 0.6, front: 0.55, more: [[6.9, 0, -8.6], [8.4, 0, -8.2]] },
  elephant: { at: [-10, 0, -13], beat: 1.6, wide: 1.3, front: 0.5, more: [[-13.8, 0, -12], [-6.4, 0, -15]] },
  roller: { at: [9.5, 0, -14], beat: 1, wide: 2.4, front: 1, more: [[13, 0, -13], [6.4, 0, -16]] },
  dinosaur: { at: [-16.5, 0, -21], beat: 1.9, wide: 2, front: 0.5, more: [[-24, 0, -19], [-9.5, 0, -23]] },
  robot: { at: [18, 0, -27], beat: 2.6, wide: 3.5, front: 0.6, more: [[29, 0, -25], [8, 0, -30]] },
  moon: { at: [0, 24, -62], beat: 3.6, wide: 0, more: [] },
};

const PICTURES = {
  press: level => pressModel(level).group,
  carry: level => {
    if (level) return carryModel(level).group;
    const g = group();
    g.add(pose(handModel(-1), [-0.12, 0, 0]), pose(handModel(1), [0.12, 0, 0]));
    return g;
  },
  ...SHOP_PICTURES,
};
