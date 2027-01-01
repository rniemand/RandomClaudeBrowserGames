// What things are made of. Every picture is worked out here, none is loaded.

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const css = (hex, light = 1) => `rgb(${[16, 8, 0].map(s => Math.round(clamp((hex >> s & 255) * light, 0, 255))).join()})`;

// Noise that repeats without seams, from 0 to 1, 256 by 256.
const GRAIN = 256;
function cloudy(fx, fy, octaves, seed) {
  const { fraction } = dice(seed), out = new Float32Array(GRAIN * GRAIN);
  let loud = 1, least = Infinity, most = -Infinity;
  for (let o = 0; o < octaves; o++, fx *= 2, fy *= 2, loud *= 0.5) {
    const grid = Float32Array.from({ length: fx * fy }, () => fraction());
    for (let y = 0; y < GRAIN; y++) {
      const v = y / GRAIN * fy, y0 = Math.floor(v), ty = (v - y0) ** 2 * (3 - 2 * (v - y0)), a = y0 % fy * fx, b = (y0 + 1) % fy * fx;
      for (let x = 0; x < GRAIN; x++) {
        const u = x / GRAIN * fx, x0 = Math.floor(u), tx = (u - x0) ** 2 * (3 - 2 * (u - x0)), l = x0 % fx, r = (x0 + 1) % fx;
        const top = grid[a + l] + (grid[a + r] - grid[a + l]) * tx, low = grid[b + l] + (grid[b + r] - grid[b + l]) * tx;
        out[y * GRAIN + x] += (top + (low - top) * ty) * loud;
      }
    }
  }
  for (const v of out) { least = Math.min(least, v); most = Math.max(most, v); }
  return out.map(v => (v - least) / (most - least));
}
const FINE = cloudy(32, 32, 3, 11), BROAD = cloudy(4, 4, 5, 12), STREAKS = cloudy(2, 64, 3, 13);

function picture(w, h, draw, repeat) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(...repeat);
  }
  return t;
}
// Noise as a stamp, to lay over a drawing: dark where the noise is low.
const stamps = new Map();
function stamp(noise, strength) {
  const key = `${noise === FINE ? 0 : noise === BROAD ? 1 : 2},${strength}`;
  if (stamps.has(key)) return stamps.get(key);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = GRAIN;
  const c = canvas.getContext('2d'), image = c.createImageData(GRAIN, GRAIN);
  noise.forEach((v, i) => { const light = v > 0.5; image.data.set([light ? 255 : 0, light ? 250 : 0, light ? 240 : 0, Math.abs(v - 0.5) * 2 * strength * 255], i * 4); });
  c.putImageData(image, 0, 0);
  stamps.set(key, canvas);
  return canvas;
}
function weather(c, w, h, noise, strength, size = 256) {
  const s = stamp(noise, strength);
  for (let y = 0; y < h; y += size) for (let x = 0; x < w; x += size) c.drawImage(s, x, y, size, size);
}
// A block with a light edge above and a dark one below, as if lit from the top left.
function block(c, x, y, w, h, color, edge = 3, light = 0.25) {
  c.fillStyle = color;
  c.fillRect(x, y, w, h);
  c.fillStyle = `rgba(255,255,255,${light})`;
  c.fillRect(x, y, w, edge);
  c.fillRect(x, y, edge, h);
  c.fillStyle = `rgba(0,0,0,${light * 1.3})`;
  c.fillRect(x, y + h - edge, w, edge);
  c.fillRect(x + w - edge, y, edge, h);
}

// ---- the walls, as they look from the front. 1020 by 612: 34 pixels to a block. ----
const B = 34;
const FRONTS = {
  boxes(c, w, h, { fraction }) {
    c.fillStyle = '#6e4c2b';
    c.fillRect(0, 0, w, h);
    let y = 0;
    for (const high of [4, 5, 4, 5]) {
      for (let x = 0; x < WIDE;) {
        const wide = Math.min(WIDE - x, 4 + Math.floor(fraction() * 4)), px = x * B + 2, py = y * B + 2, pw = wide * B - 4, ph = high * B - 4;
        block(c, px, py, pw, ph, css(0xbd8f5b, 0.86 + fraction() * 0.2), 3, 0.16);
        c.fillStyle = 'rgba(222,196,150,.75)';
        c.fillRect(px, py + ph * 0.42, pw, 24);
        c.strokeStyle = c.fillStyle = 'rgba(60,38,20,.7)';
        c.lineWidth = 4;
        c.font = '700 26px Arial, sans-serif';
        if (fraction() < 0.55) c.fillText(['FRAGILE', 'SOCKS', 'THIS WAY UP', 'OLD TOYS', 'HATS', 'DO NOT OPEN'][Math.floor(fraction() * 6)], px + 14, py + ph - 14, pw - 28);
        else { c.beginPath(); c.moveTo(px + 26, py + 44); c.lineTo(px + 26, py + 14); c.moveTo(px + 16, py + 26); c.lineTo(px + 26, py + 13); c.lineTo(px + 36, py + 26); c.stroke(); }
        x += wide;
      }
      y += high;
    }
    weather(c, w, h, FINE, 0.1);
    weather(c, w, h, BROAD, 0.1, 512);
  },
  plaster(c, w, h, { fraction }) {
    c.fillStyle = '#d9d2c2';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#8fb0a8';
    c.fillRect(0, h * 0.62, w, h);
    c.fillStyle = '#5d7f78';
    c.fillRect(0, h * 0.62, w, 9);
    weather(c, w, h, BROAD, 0.28, 512);
    weather(c, w, h, FINE, 0.1);
    c.strokeStyle = 'rgba(70,62,50,.5)';
    for (let i = 0; i < 9; i++) {
      let x = fraction() * w, y = fraction() * h, a = fraction() * 6.3;
      c.beginPath();
      c.moveTo(x, y);
      for (let k = 0; k < 9; k++) { a += (fraction() - 0.5) * 1.5; x += Math.cos(a) * 24; y += Math.sin(a) * 24; c.lineTo(x, y); }
      c.lineWidth = 1 + fraction() * 2;
      c.stroke();
    }
  },
  brick(c, w, h, { fraction }) {
    c.fillStyle = '#a89c8c';
    c.fillRect(0, 0, w, h);
    for (let j = 0; j < HIGH; j++) for (let i = -1; i < WIDE / 2; i++) block(c, (i * 2 + (j % 2)) * B + 3, j * B + 3, B * 2 - 6, B - 6, css([0x9a4a36, 0x8a4130, 0xa7553d, 0x7b3a2d][Math.floor(fraction() * 4)], 0.88 + fraction() * 0.24), 2, 0.16);
    weather(c, w, h, FINE, 0.3);
    weather(c, w, h, BROAD, 0.2, 512);
  },
  cheese(c, w, h, { fraction }) {
    c.fillStyle = '#eebd48';
    c.fillRect(0, 0, w, h);
    weather(c, w, h, BROAD, 0.16, 512);
    for (let i = 0; i < 70; i++) {
      const x = fraction() * w, y = fraction() * h, r = 6 + fraction() ** 3 * 44, g = c.createRadialGradient(x - r * 0.2, y - r * 0.3, r * 0.2, x, y, r);
      g.addColorStop(0, '#9c6a14');
      g.addColorStop(0.85, '#c98f25');
      g.addColorStop(1, '#f7d57c');
      c.fillStyle = g;
      c.beginPath();
      c.ellipse(x, y, r, r * 0.86, 0, 0, 7);
      c.fill();
    }
  },
  wood(c, w, h, { fraction }) {
    for (let i = 0; i < WIDE / 3; i++) {
      c.fillStyle = css(0x85552f, 0.85 + fraction() * 0.3);
      c.fillRect(i * B * 3, 0, B * 3, h);
    }
    c.save();
    c.translate(w, 0);
    c.rotate(Math.PI / 2);
    weather(c, h, w, STREAKS, 0.42);
    c.restore();
    for (let i = 0; i < WIDE / 6; i++) for (let j = 0; j < 2; j++) {
      const x = i * B * 6 + 20, y = [22, h * 0.56][j], pw = B * 6 - 40, ph = [h * 0.48, h * 0.38][j];
      c.strokeStyle = 'rgba(30,14,4,.55)'; c.lineWidth = 7; c.strokeRect(x, y, pw, ph);
      c.strokeStyle = 'rgba(255,215,160,.28)'; c.lineWidth = 3; c.strokeRect(x + 6, y + 6, pw, ph);
    }
  },
  toys(c, w, h, { fraction }) {
    c.fillStyle = '#333';
    c.fillRect(0, 0, w, h);
    for (let j = 0; j < HIGH; j += 2) for (let i = -(j / 2 % 2) * 2; i < WIDE;) {
      const long = 2 + Math.floor(fraction() * 2) * 2;
      block(c, i * B + 1, j * B + 1, long * B - 2, B * 2 - 2, css([0xc9302c, 0x2b62b4, 0xe2b11f, 0x2f8f4e, 0xe9e6dc][Math.floor(fraction() * 5)]), 4, 0.28);
      // Pegs, seen from the front as round studs.
      for (let k = 0; k < long; k += 2) {
        const x = (i + k + 1) * B, y = (j + 1) * B, g = c.createRadialGradient(x - 6, y - 7, 2, x, y, 18);
        g.addColorStop(0, 'rgba(255,255,255,.5)'); g.addColorStop(0.7, 'rgba(255,255,255,.06)'); g.addColorStop(1, 'rgba(0,0,0,.35)');
        c.fillStyle = g;
        c.beginPath();
        c.arc(x, y, 18, 0, 7);
        c.fill();
      }
      i += long;
    }
  },
  tiles(c, w, h, { fraction }) {
    c.fillStyle = '#e4e8e4';
    c.fillRect(0, 0, w, h);
    const wave = i => 9 + Math.round(Math.sin(i * 0.6) * 1.7);
    for (let j = 0; j < HIGH; j++) for (let i = 0; i < WIDE; i++) {
      const d = j - wave(i);
      block(c, i * B + 2, j * B + 2, B - 4, B - 4, css(d === 0 ? 0xf2f4f0 : d > 0 ? (d > 4 ? 0x1f6f8c : 0x3693a8) : (i * 7 + j * 3) % 23 === 0 ? 0xe7b64a : 0x9ed0d4, 0.9 + fraction() * 0.18), 2, 0.3);
    }
    weather(c, w, h, BROAD, 0.1, 512);
  },
  ice(c, w, h, { fraction }) {
    c.fillStyle = '#a5d2e6';
    c.fillRect(0, 0, w, h);
    weather(c, w, h, BROAD, 0.5, 512);
    for (let j = 0; j < HIGH; j += 3) for (let i = -(j % 2) * 3; i < WIDE; i += 6) {
      c.strokeStyle = 'rgba(255,255,255,.65)'; c.lineWidth = 5; c.strokeRect(i * B, j * B, 6 * B, 3 * B);
      c.strokeStyle = 'rgba(40,110,150,.35)'; c.lineWidth = 2; c.strokeRect(i * B + 5, j * B + 5, 6 * B, 3 * B);
    }
    for (let i = 0; i < 240; i++) {
      const x = fraction() * w, y = fraction() * h, long = 5 + fraction() * 50, a = fraction() * 6.3;
      c.strokeStyle = `rgba(255,255,255,${fraction() * 0.5})`;
      c.lineWidth = 1 + fraction() * 2;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * long, y + Math.sin(a) * long); c.stroke();
    }
  },
  stone(c, w, h, { fraction }) {
    c.fillStyle = '#4b4842';
    c.fillRect(0, 0, w, h);
    for (let j = 0; j < HIGH; j += 3) for (let i = -(j / 3 % 2) * 2; i < WIDE;) {
      const long = 3 + Math.floor(fraction() * 3);
      block(c, i * B + 4, j * B + 4, long * B - 8, 3 * B - 8, css([0x8b8a84, 0x7d7a72, 0x96938a][Math.floor(fraction() * 3)], 0.85 + fraction() * 0.25), 6, 0.14);
      i += long;
    }
    weather(c, w, h, FINE, 0.4);
    weather(c, w, h, BROAD, 0.3, 512);
  },
  chocolate(c, w, h) {
    c.fillStyle = '#3b1f11';
    c.fillRect(0, 0, w, h);
    for (let j = 0; j < HIGH; j += 3) for (let i = 0; i < WIDE; i += 5) {
      const x = i * B + 5, y = j * B + 5, pw = 5 * B - 10, ph = 3 * B - 10;
      block(c, x, y, pw, ph, '#54301c', 10, 0.13);
      block(c, x + 16, y + 16, pw - 32, ph - 32, '#5f3822', 4, 0.1);
      c.fillStyle = 'rgba(30,12,4,.4)';
      c.font = 'italic 700 30px Georgia, serif';
      c.textAlign = 'center';
      c.fillText('Yum', x + pw / 2, y + ph / 2 + 10);
    }
    weather(c, w, h, BROAD, 0.12, 512);
  },
  steel(c, w, h, { fraction }) {
    c.fillStyle = '#8d969d';
    c.fillRect(0, 0, w, h);
    weather(c, w, h, STREAKS, 0.3);
    for (let j = 0; j < HIGH; j += 6) for (let i = 0; i < WIDE; i += 10) {
      c.strokeStyle = 'rgba(20,26,32,.7)'; c.lineWidth = 6; c.strokeRect(i * B, j * B, 10 * B, 6 * B);
      c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 2; c.strokeRect(i * B + 5, j * B + 5, 10 * B, 6 * B);
      for (let k = 0; k < 10; k++) for (const y of [0.5, 5.5]) {
        const x = (i + k + 0.5) * B, py = (j + y) * B, g = c.createRadialGradient(x - 3, py - 3, 1, x, py, 9);
        g.addColorStop(0, '#dfe5e9'); g.addColorStop(0.8, '#69737b'); g.addColorStop(1, 'rgba(30,36,42,.5)');
        c.fillStyle = g;
        c.beginPath(); c.arc(x, py, 9, 0, 7); c.fill();
      }
    }
    weather(c, w, h, BROAD, 0.18, 512);
    for (let i = 0; i < 60; i++) { c.fillStyle = `rgba(255,255,255,${fraction() * 0.3})`; c.fillRect(fraction() * w, fraction() * h, 20 + fraction() * 90, 1); }
  },
  gold(c, w, h, { fraction }) {
    c.fillStyle = '#6b4710';
    c.fillRect(0, 0, w, h);
    for (let j = 0; j < HIGH; j += 2) for (let i = -(j / 2 % 2) * 2; i < WIDE; i += 4) {
      block(c, i * B + 2, j * B + 2, 4 * B - 4, 2 * B - 4, css(0xe3ae3c, 0.86 + fraction() * 0.2), 8, 0.28);
      c.fillStyle = 'rgba(110,70,8,.55)';
      c.font = '700 20px Arial, sans-serif';
      c.textAlign = 'center';
      c.fillText('999.9', (i + 2) * B, (j + 1) * B + 7);
    }
    weather(c, w, h, BROAD, 0.14, 512);
  },
};
// What a wall is like inside: colour, roughness, metal. `same` shows the front's picture all the way in.
const INSIDE = {
  boxes: [0xa97d4c, 0.95, 0], plaster: [0xcfc5b2, 0.95, 0], brick: [0x93503c, 0.95, 0, true], cheese: [0xf0c558, 0.6, 0], wood: [0xa9743f, 0.8, 0], toys: [0xb8352f, 0.35, 0, true],
  tiles: [0xc9c0ae, 0.55, 0], ice: [0xb9dff0, 0.16, 0.05], stone: [0x86837b, 0.95, 0, true], chocolate: [0x54301c, 0.42, 0], steel: [0x9aa4ab, 0.42, 0.75, true], gold: [0xe3ae3c, 0.32, 0.85, true],
};
const fronts = new Map();
const frontOf = id => fronts.get(id) ?? fronts.set(id, picture(WIDE * B, HIGH * B, (c, w, h) => FRONTS[id](c, w, h, dice(hash(id))))).get(id);
let grains = null;
const grain = () => (grains ??= picture(256, 256, c => { c.fillStyle = '#ccc'; c.fillRect(0, 0, 256, 256); weather(c, 256, 256, FINE, 0.45); weather(c, 256, 256, BROAD, 0.4); }, [1, 1]));

// The blocks of a wall. An instance's colour carries how hurt it is (red), what it is (green: 0 plain, 0.5 gold, 1 the lost thing) and its shade (blue).
function wallPaint(id) {
  const [color, roughness, metalness, same] = INSIDE[id];
  const m = new THREE.MeshStandardMaterial({ roughness, metalness });
  m.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, { front: { value: frontOf(id) }, grain: { value: grain() }, inside: { value: new THREE.Color(color) }, same: { value: same ? 1 : 0 } });
    shader.vertexShader = shader.vertexShader
      .replace('void main() {', 'varying vec3 vPlace;\nvarying vec3 vIn;\nvarying vec3 vSide;\nvoid main() {')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vIn = position; vSide = normal;
        vPlace = instanceMatrix[3].xyz + position * ${CELL.toFixed(3)};`);
    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', `uniform sampler2D front; uniform sampler2D grain; uniform vec3 inside; uniform float same;
        varying vec3 vPlace; varying vec3 vIn; varying vec3 vSide;
        void main() {`)
      .replace('#include <color_fragment>', `
        vec3 side = abs(vSide);
        bool facing = side.z > 0.5;
        float layer = floor(-vPlace.z / ${CELL.toFixed(3)} + 0.01);
        vec2 flatUv = facing ? vPlace.xy : side.x > 0.5 ? vPlace.zy : vPlace.xz;
        vec3 rough = texture2D(grain, flatUv * 0.9 + 0.5).rgb * 1.35;
        vec3 body = inside * rough;
        vec2 wallUv = vec2(vPlace.x / ${WALL_W.toFixed(3)} + 0.5, vPlace.y / ${WALL_H.toFixed(3)});
        if (facing && (layer < 0.5 || same > 0.5)) body = texture2D(front, fract(wallUv + vec2(layer * 0.134, 0.0))).rgb * (layer < 0.5 ? 1.0 : 0.85);
        else if (same > 0.5) body = mix(body, texture2D(front, fract(flatUv * vec2(0.159, 0.265) + 0.3)).rgb, 0.6);
        body *= 0.93 + vColor.b * 0.14;
        // Hurt blocks show their edges and crack.
        float hurt = vColor.r;
        vec2 f = facing ? vIn.xy : side.x > 0.5 ? vIn.zy : vIn.xz;
        float edge = smoothstep(0.38, 0.5, max(abs(f.x), abs(f.y)));
        body *= 1.0 - edge * (0.12 * step(0.5, layer) + 0.45 * smoothstep(0.0, 0.35, hurt));
        float vein = abs(texture2D(grain, flatUv * 1.7 + vColor.b * 3.0).r - 0.62);
        body *= 1.0 - 0.75 * smoothstep(0.1 * hurt + 0.004, 0.0, vein) * step(0.02, hurt);
        float special = vColor.g;
        if (special > 0.25) body = special < 0.75 ? vec3(0.95, 0.62, 0.12) * (0.8 + 0.3 * rough.r) : vec3(0.12, 0.5, 0.52) * (0.8 + 0.3 * rough.r);
        diffuseColor.rgb = body;`)
      .replace('#include <emissivemap_fragment>', 'if (vColor.g > 0.25) totalEmissiveRadiance += diffuseColor.rgb * 0.55;');
  };
  m.customProgramCacheKey = () => 'wall';
  return m;
}

// ---- rooms and things ----
const made = new Map();
const keep = (key, make) => made.get(key) ?? made.set(key, make()).get(key);
// Any plain thing: paint, cloth, plastic, metal.
const stuff = (color, rough = 0.7, metal = 0, glow = 0) => keep(`stuff${[color, rough, metal, glow]}`, () => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, emissive: glow ? color : 0, emissiveIntensity: glow }));
const glassy = (color, opacity = 0.45) => keep(`glass${color},${opacity}`, () => new THREE.MeshStandardMaterial({ color, roughness: 0.08, metalness: 0.1, transparent: true, opacity }));
const timber = (color = 0x8a5f3a) => keep(`wood${color}`, () => new THREE.MeshStandardMaterial({ color, roughness: 0.75, map: keep('grainwood', () => picture(256, 256, c => { c.fillStyle = '#d8d0c8'; c.fillRect(0, 0, 256, 256); weather(c, 256, 256, STREAKS, 0.6); }, [1, 1])) }));
// Surfaces of a room: [how it is drawn, colour, second colour].
const SURFACES = {
  plain: (c, a) => { c.fillStyle = css(a); c.fillRect(0, 0, 512, 512); weather(c, 512, 512, BROAD, 0.22, 512); weather(c, 512, 512, FINE, 0.12); },
  tiles: (c, a, b) => { c.fillStyle = css(a, 0.7); c.fillRect(0, 0, 512, 512); for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) block(c, i * 64 + 2, j * 64 + 2, 60, 60, css((i + j) % 2 ? a : b, 0.95 + (i * 5 + j * 3) % 4 * 0.03), 2, 0.18); weather(c, 512, 512, BROAD, 0.12, 512); },
  bricks: (c, a, b) => { c.fillStyle = css(b); c.fillRect(0, 0, 512, 512); for (let j = 0; j < 16; j++) for (let i = -1; i < 8; i++) block(c, i * 64 + (j % 2) * 32 + 2, j * 32 + 2, 60, 28, css(a, 0.85 + ((i * 7 + j * 5) % 6) * 0.05), 2, 0.14); weather(c, 512, 512, FINE, 0.3); },
  planks: (c, a) => { for (let j = 0; j < 8; j++) { c.fillStyle = css(a, 0.86 + (j * 5 % 4) * 0.07); c.fillRect(0, j * 64, 512, 64); } weather(c, 512, 512, STREAKS, 0.4); c.fillStyle = 'rgba(20,10,4,.6)'; for (let j = 0; j < 8; j++) { c.fillRect(0, j * 64, 512, 3); c.fillRect((j * 197) % 512, j * 64, 3, 64); } },
  stripes: (c, a, b) => { for (let i = 0; i < 8; i++) { c.fillStyle = css(i % 2 ? a : b); c.fillRect(i * 64, 0, 64, 512); } weather(c, 512, 512, FINE, 0.1); weather(c, 512, 512, BROAD, 0.1, 512); },
};
const surface = ([how, a, b], rough, u, v) => new THREE.MeshStandardMaterial({ roughness: rough, map: picture(512, 512, c => SURFACES[how](c, a, b), [u, v]) });

// Light from all round, and what metal mirrors: a bright ceiling, darker below, with a few lamps.
const around = () => keep('around', () => {
  const t = picture(512, 256, c => {
    const g = c.createLinearGradient(0, 0, 0, 256);
    for (const [at, color] of [[0, '#fff3df'], [0.3, '#d9cdbd'], [0.52, '#9b9189'], [1, '#4c443e']]) g.addColorStop(at, color);
    c.fillStyle = g;
    c.fillRect(0, 0, 512, 256);
    c.fillStyle = '#fff';
    for (const x of [40, 170, 300, 430]) c.fillRect(x, 34, 60, 26);
  });
  t.mapping = THREE.EquirectangularReflectionMapping;
  return t;
});
const gardenSky = () => keep('garden', () => {
  const t = picture(1024, 512, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h);
    for (const [at, color] of [[0, '#3f7fc4'], [0.5, '#c5e2f2'], [0.52, '#86a765'], [1, '#4d6b36']]) g.addColorStop(at, color);
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    const { fraction } = dice(9);
    for (let i = 0; i < 130; i++) {
      const a = Math.floor(i / 13), x = a * 103 + fraction() * 110, y = 90 + a * 37 % 90 + fraction() * 24, r = 12 + fraction() * 24, k = c.createRadialGradient(x, y, 0, x, y, r);
      k.addColorStop(0, 'rgba(255,255,255,.7)'); k.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = k;
      c.fillRect(x - r, y - r, r * 2, r * 2);
    }
  });
  t.mapping = THREE.EquirectangularReflectionMapping;
  return t;
});
