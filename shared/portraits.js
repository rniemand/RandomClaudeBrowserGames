// Shared: small pictures of 3D models, for buttons and messages. Load it after three.js, before world.js.
//
//   const picture = studio({ ground: 0xc99a90 });
//   img.src = picture('cake', () => cakeModel());             made once for each key, whenever it is first wanted
//   img.src = picture('hat', () => hatModel(), [0.2, 0], 1.4);  turned up and round, and drawn larger
//
//   const pictures = portraits({ cart: () => cartModel() }, { sky: skyPicture(), exposure: 1.25 });
//   img.src = pictures.cart;                                   all at once, for models that need a sky to shine in
//
// studio({ size, sun, sunAt, ground, glow, far })
//     `size` in pixels, strength and place of the sun, colour and strength of the light from below, and how far it sees.
//     It keeps its renderer, as more pictures may be wanted later. The maker returns an object of three.js.
// portraits(makers, { size, sun, sky, skyLight, exposure, near, stand, back, trim })
//     `sky` is a picture that things reflect. `stand` is where the camera is, as shares of its distance, and `back` how
//     far back it goes. trim(id, box) may change the box that has to fit. Its renderer is thrown away at the end, but the
//     sky is not.
//
// index.html must name these three.js classes, in both lists: Box3, DirectionalLight, PerspectiveCamera, Scene, Vector3
// and WebGLRenderer, for studio() also Group, HemisphereLight and Sphere, and for portraits() ACESFilmicToneMapping.

function studio({ size = 192, sun = 2.2, sunAt = [2, 3, 4], ground = 0x999999, glow = 1.9, far = 200 } = {}) {
  const made = new Map();
  let renderer, scene, camera;
  return (key, make, turn = [0.25, -0.5], scale = 1.15) => {
    if (made.has(key)) return made.get(key);
    if (!renderer) {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
      renderer.setSize(size, size, false);
      scene = new THREE.Scene();
      const light = new THREE.DirectionalLight(0xffffff, sun);
      light.position.set(...sunAt);
      scene.add(light, new THREE.HemisphereLight(0xffffff, ground, glow));
      camera = new THREE.PerspectiveCamera(24, 1, 0.1, far);
    }
    const holder = new THREE.Group();
    holder.rotation.set(turn[0], turn[1], 0);
    holder.add(make());
    scene.add(holder);
    const ball = new THREE.Box3().setFromObject(holder).getBoundingSphere(new THREE.Sphere());
    camera.position.copy(ball.center).add(new THREE.Vector3(0, 0, (ball.radius * 4.9) / scale));
    camera.lookAt(ball.center);
    renderer.render(scene, camera);
    const url = renderer.domElement.toDataURL();
    scene.remove(holder);
    made.set(key, url);
    return url;
  };
}

function portraits(makers, { size = 144, sun = 2.6, sky, skyLight = 1, exposure = 1, near = 0.1, stand = [0.42, 0.3, 0.86], back = 2, trim } = {}) {
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
  renderer.setSize(size, size, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = exposure;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(24, 1, near, 500), light = new THREE.DirectionalLight(0xffffff, sun);
  light.position.set(2, 4, 5);
  scene.add(light);
  scene.environment = sky ?? null;
  scene.environmentIntensity = skyLight;
  const box = new THREE.Box3(), mid = new THREE.Vector3(), all = new THREE.Vector3(), out = {};
  for (const [id, make] of Object.entries(makers)) {
    const model = make();
    scene.add(model);
    model.updateMatrixWorld(true);
    box.setFromObject(model);
    trim?.(id, box);
    box.getCenter(mid);
    box.getSize(all);
    const far = Math.max(all.length() * back, all.y * 2.6);
    camera.position.set(mid.x + far * stand[0], mid.y + far * stand[1], mid.z + far * stand[2]);
    camera.lookAt(mid);
    renderer.render(scene, camera);
    out[id] = renderer.domElement.toDataURL();
    scene.remove(model);
  }
  renderer.dispose();
  renderer.forceContextLoss();
  return out;
}
