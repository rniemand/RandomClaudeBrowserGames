// Drystone: everything 3D. Draws the world it is given and never changes it.

const SKY = `
  uniform vec3 fogColor;
  uniform float under;
  vec3 skyAt(vec3 way) {
    float h = clamp(way.y, 0.0, 1.0);
    vec3 sky = mix(vec3(0.80, 0.84, 0.82), vec3(0.20, 0.43, 0.70), pow(h, 0.55));
    float sun = max(dot(way, normalize(vec3(0.62, 0.42, 0.34))), 0.0);
    sky += vec3(1.0, 0.82, 0.5) * (pow(sun, 900.0) * 1.6 + pow(sun, 14.0) * 0.16);
    return mix(sky, fogColor, under);
  }`;

const BLOCK_VERTEX = `
  attribute vec4 tex;
  attribute vec4 light;
  varying vec3 vTex;
  varying vec3 vLight;
  varying vec3 vWorld;
  void main() {
    vTex = tex.xyz;
    vLight = light.xyz;
    vWorld = position;
    gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
  }`;

// Daylight and lantern light were worked out with the shapes, so there are no lamps in the scene.
const blockFragment = wet => `
  uniform sampler2DArray map;
  uniform float time;
  uniform vec2 fog;
  varying vec3 vTex;
  varying vec3 vLight;
  varying vec3 vWorld;
  ${SKY}
  void main() {
    vec3 way = vWorld - cameraPosition;
    float far = length(way);
    way /= far;
    ${wet ? `
    vec2 at = vWorld.xz * 0.25 + vec2(sin(time * 0.35 + vWorld.z * 0.4), cos(time * 0.3 + vWorld.x * 0.35)) * 0.06;
    vec4 color = texture(map, vec3(at, vTex.z));
    float slant = pow(1.0 - min(abs(way.y), 1.0), 3.0) * (1.0 - under);
    color.a = mix(0.72, 0.94, slant);
    ` : `
    vec4 color = texture(map, vTex);
    if (color.a < 0.5) discard;
    `}
    float day = vLight.y * vLight.y * 0.75 + vLight.y * 0.25;
    vec3 lit = mix(vec3(0.10, 0.11, 0.16), vec3(1.08, 1.03, 0.94), day);
    lit += vec3(1.05, 0.66, 0.30) * pow(vLight.z, 1.6) * (1.0 - day * 0.75);
    vec3 shown = color.rgb * vLight.x * vLight.x * lit;
    ${wet ? 'shown = mix(shown, skyAt(vec3(way.x, abs(way.y), way.z)) * (0.2 + 0.8 * day), slant * 0.6);' : ''}
    float mist = max(smoothstep(fog.x, fog.y, far), under * 0.38);
    gl_FragColor = vec4(mix(shown, skyAt(vec3(way.x, max(way.y, 0.0), way.z)), mist), mix(color.a, 1.0, mist));
    #include <colorspace_fragment>
  }`;

class View {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(70, 1, 0.05, 700);
    this.camera.rotation.order = 'YXZ';

    const map = new THREE.DataArrayTexture(pictureData(), PIX, PIX, PICTURES.length);
    map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.magFilter = THREE.LinearFilter;
    map.minFilter = THREE.LinearMipmapLinearFilter;
    map.generateMipmaps = true;
    map.anisotropy = Math.min(4, this.renderer.capabilities.getMaxAnisotropy());
    map.needsUpdate = true;

    this.shared = {
      map: { value: map }, time: { value: 0 }, under: { value: 0 },
      fog: { value: new THREE.Vector2(70, 190) }, fogColor: { value: new THREE.Color(0x2c6672) },
    };
    const paint = (wet, more) => new THREE.ShaderMaterial({ uniforms: this.shared, vertexShader: BLOCK_VERTEX, fragmentShader: blockFragment(wet), ...more });
    this.solidPaint = paint(false, {});
    this.waterPaint = paint(true, { transparent: true, depthWrite: false, side: THREE.DoubleSide });

    const dome = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 24), new THREE.ShaderMaterial({
      uniforms: this.shared,
      side: THREE.BackSide,
      depthWrite: false,
      vertexShader: 'varying vec3 way; void main() { way = position; gl_Position = projectionMatrix * viewMatrix * vec4(position + cameraPosition, 1.0); }',
      fragmentShader: `varying vec3 way; ${SKY} void main() { gl_FragColor = vec4(skyAt(normalize(way)), 1.0); \n#include <colorspace_fragment>\n}`,
    }));
    dome.frustumCulled = false;
    dome.renderOrder = -1;
    this.scene.add(dome);
    this.addSea();

    this.frame = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.006, 1.006, 1.006)), new THREE.LineBasicMaterial({ color: 0x1d1a22, transparent: true, opacity: 0.75 }));
    this.frame.visible = false;
    this.scene.add(this.frame);
    this.chunks = [];
  }

  shape({ position, tex, light, index }, paint) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(position), 3));
    geometry.setAttribute('tex', new THREE.BufferAttribute(new Float32Array(tex), 4));
    geometry.setAttribute('light', new THREE.BufferAttribute(new Uint8Array(light), 4, true));
    geometry.setIndex(new THREE.BufferAttribute(new Uint32Array(index), 1));
    geometry.computeBoundingSphere();
    const mesh = new THREE.Mesh(geometry, paint);
    this.scene.add(mesh);
    return mesh;
  }

  // Open sea and sea bed beyond the edges of the world.
  addSea() {
    const far = 420;
    for (const [height, picture, paint] of [[SEA + WATER_TOP, 'water', this.waterPaint], [5, 'sand', this.solidPaint]]) {
      const sea = { position: [], tex: [], light: [], index: [] };
      for (const [x0, z0, x1, z1] of [[-far, -far, WIDE + far, 0], [-far, WIDE, WIDE + far, WIDE + far], [-far, 0, 0, WIDE], [WIDE, 0, WIDE + far, WIDE]]) {
        const first = sea.position.length / 3;
        for (const [x, z] of [[x0, z1], [x1, z1], [x1, z0], [x0, z0]]) {
          sea.position.push(x, height, z);
          sea.tex.push(x, z, PICTURES.indexOf(picture), 0);
          sea.light.push(255, 255, 0, 0);
        }
        sea.index.push(first, first + 1, first + 2, first, first + 2, first + 3);
      }
      this.shape(sea, paint);
    }
  }

  show(world) {
    this.world = world;
    for (let c = 0; c < ACROSS * ACROSS; c++) world.dirty.add(c);
    this.refresh();
  }

  // Redraws the chunks that have changed.
  refresh() {
    for (const c of this.world.dirty) {
      for (const mesh of this.chunks[c] ?? []) { this.scene.remove(mesh); mesh.geometry.dispose(); }
      const { solid, water } = this.world.mesh(c);
      this.chunks[c] = [[solid, this.solidPaint], [water, this.waterPaint]].filter(([data]) => data.index.length).map(([data, paint]) => this.shape(data, paint));
    }
    this.world.dirty.clear();
  }

  resize() {
    const { clientWidth: w, clientHeight: h } = this.canvas;
    if (!w || !h) return;
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.fov = w < h ? 82 : 68;
    this.camera.updateProjectionMatrix();
  }

  render(player, aimed, dt) {
    this.refresh();
    this.camera.position.set(...player.eye);
    this.camera.rotation.set(player.pitch, player.yaw, 0);
    this.frame.visible = Boolean(aimed);
    if (aimed) this.frame.position.set(...aimed.block.map(v => v + 0.5));
    const { under, fog, time } = this.shared;
    under.value = player.under ? 1 : 0;
    fog.value.set(...(player.under ? [0, 22] : [70, 190]));
    time.value += dt;
    this.renderer.render(this.scene, this.camera);
  }
}
