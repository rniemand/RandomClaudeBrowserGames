// Everything built from simple shapes: bunnies, hats, tools, fluffballs, the rocket. All face +z and stand on y = 0.

const INK = 0x2a2350;
const CAPSULE = new THREE.CapsuleGeometry(1, 2, 4, 10);
const RING = new THREE.TorusGeometry(1, 0.09, 8, 40);
const starShape = (() => {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5, r = i % 2 ? 0.48 : 1;
    s[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r);
  }
  return new THREE.ExtrudeGeometry(s, { depth: 0.3, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 2 }).center();
})();
const group = (parent, at, size, turn) => {
  const g = pose(new THREE.Group(), at, size, turn);
  parent?.add(g);
  return g;
};

// The origin is the top of the head. Ears stand at both sides.
const HAT = {
  chef(g) { put(g, ROD, paint(0xffffff), [0, 0.12, 0], [0.2, 0.26, 0.2]); for (const [x, z] of [[-0.14, 0], [0.14, 0], [0, 0.13], [0, -0.13]]) put(g, BALL, paint(0xffffff), [x, 0.34, z], [0.17]); put(g, BALL, paint(0xf4f4ff), [0, 0.42, 0], [0.18]); },
  bow(g) { for (const s of [-1, 1]) put(g, SPIKE, paint(0xff4d8d), [s * 0.2, 0.12, 0.08], [0.2, 0.34, 0.12], [0, 0, s * Math.PI / 2]); put(g, BALL, paint(0xffd23f), [0, 0.12, 0.1], [0.1]); },
  cap(g) { put(g, BALL, paint(0x2f7bff), [0, 0, 0], [0.3, 0.24, 0.3]); put(g, BOX, paint(0xffd23f), [0, 0.03, 0.32], [0.36, 0.05, 0.3]); put(g, ROD, paint(INK), [0, 0.28, 0], [0.02, 0.14, 0.02]); const s = group(g, [0, 0.36, 0]); s.name = 'spin'; put(s, BOX, paint(0xff4d5e), [0, 0, 0], [0.62, 0.03, 0.1]); },
  mouse(g) { put(g, BALL, paint(0xb9bfd4), [0, 0.17, 0], [0.2, 0.2, 0.22]); for (const s of [-1, 1]) { put(g, BALL, paint(0xffb3c7), [s * 0.16, 0.36, 0], [0.11, 0.11, 0.05]); put(g, BALL, paint(INK), [s * 0.08, 0.22, 0.19], [0.03]); } put(g, BALL, paint(0xff7aa8), [0, 0.15, 0.23], [0.035]); },
  straw(g) { put(g, ROD, paint(0xf6cf6a), [0, 0.02, 0], [0.55, 0.05, 0.55]); put(g, BALL, paint(0xf6cf6a), [0, 0.05, 0], [0.3, 0.26, 0.3]); put(g, ROD, paint(0xff4d5e), [0, 0.08, 0], [0.31, 0.08, 0.31]); },
  pineapple(g) { put(g, BALL, paint(0xffb52e, { flat: true }), [0, 0.24, 0], [0.24, 0.32, 0.24]); for (let i = 0; i < 5; i++) put(g, SPIKE, paint(0x2f9e44), [Math.sin(i * 1.26) * 0.1, 0.62, Math.cos(i * 1.26) * 0.1], [0.07, 0.32, 0.07], [Math.cos(i * 1.26) * 0.5, 0, -Math.sin(i * 1.26) * 0.5]); },
  snorkel(g) { put(g, BOX, paint(0x23c4b0), [0, -0.27, 0.36], [0.66, 0.3, 0.12]); put(g, BOX, paint(0xbff3ff, { clear: 0.6 }), [0, -0.27, 0.43], [0.54, 0.2, 0.04]); put(g, ROD, paint(0xffd23f), [0.42, 0.05, 0.2], [0.05, 0.8, 0.05]); put(g, ROD, paint(0xff4d5e), [0.42, 0.45, 0.2], [0.06, 0.1, 0.06]); },
  duck(g) { put(g, BALL, paint(0xffdc3a), [0, 0.13, 0], [0.24, 0.17, 0.3]); put(g, BALL, paint(0xffdc3a), [0, 0.38, 0.12], [0.16]); put(g, SPIKE, paint(0xff8a1f), [0, 0.36, 0.32], [0.07, 0.14, 0.05], [Math.PI / 2, 0, 0]); for (const s of [-1, 1]) put(g, BALL, paint(INK), [s * 0.08, 0.43, 0.25], [0.025]); },
  wizard(g) { put(g, ROD, paint(0x5a2fd0), [0, 0.02, 0], [0.46, 0.05, 0.46]); put(g, SPIKE, paint(0x5a2fd0), [0, 0.42, 0], [0.28, 0.85, 0.28]); put(g, starShape, paint(0xffd23f, { glow: 0.4 }), [0, 0.3, 0.22], [0.1]); },
  unicorn(g) { put(g, SPIKE, paint(0xffe08a, { glow: 0.2 }), [0, 0.3, 0.14], [0.1, 0.66, 0.1], [0.25, 0, 0]); [0xff8fc0, 0x8fd3ff, 0xb79bff].forEach((c, i) => put(g, BALL, paint(c), [0, 0.06 - i * 0.1, -0.1 - i * 0.14], [0.15])); },
  chick(g) { put(g, BALL, paint(0xffe14d), [0, 0.22, 0], [0.22]); put(g, ROD, paint(0xffffff, { flat: true }), [0, 0.07, 0], [0.27, 0.2, 0.27]); put(g, SPIKE, paint(0xff8a1f), [0, 0.24, 0.24], [0.05, 0.1, 0.05], [Math.PI / 2, 0, 0]); for (const s of [-1, 1]) put(g, BALL, paint(INK), [s * 0.08, 0.3, 0.19], [0.03]); },
  flowers(g) { [0xff5a8a, 0xffffff, 0xffd23f, 0xb79bff, 0xff8a4d, 0x8fd3ff, 0xff8fc0, 0xffffff].forEach((c, i) => { const a = i * Math.PI / 4; put(g, BALL, paint(c), [Math.sin(a) * 0.32, 0, Math.cos(a) * 0.32], [0.12]); put(g, BALL, paint(0xffb52e), [Math.sin(a) * 0.41, 0.03, Math.cos(a) * 0.41], [0.05]); }); },
  party(g) { put(g, SPIKE, paint(0x23c4b0), [0, 0.3, 0], [0.24, 0.62, 0.24]); put(g, BALL, paint(0xff4d8d), [0, 0.63, 0], [0.1]); [[0, 0.16, 0.19], [0.14, 0.28, 0.08], [-0.12, 0.3, 0.08]].forEach(p => put(g, BALL, paint(0xffd23f), p, [0.05])); },
  crown(g) { put(g, ROD, paint(0xffc928, { glow: 0.25 }), [0, 0.07, 0], [0.3, 0.18, 0.3]); for (let i = 0; i < 6; i++) { const x = Math.sin(i * 1.047) * 0.25, z = Math.cos(i * 1.047) * 0.25; put(g, SPIKE, paint(0xffc928, { glow: 0.25 }), [x, 0.26, z], [0.08, 0.24, 0.08]); put(g, BALL, paint(0xff4d5e), [x, 0.4, z], [0.045]); } },
};
const hatModel = id => {
  const g = group(null);
  HAT[id](g);
  return g;
};

// Returns the parts that move. `suit` is the colour of the overalls.
function bunnyModel(fur, suit, hat) {
  const g = group(null), body = group(g), skin = paint(fur), clothes = paint(suit), dark = paint(INK), pink = paint(0xff9ecb);
  put(body, BALL, clothes, [0, 0.46, 0], [0.3, 0.34, 0.27]);
  put(body, BALL, paint(0xffffff), [0, 0.42, -0.29], [0.13]);
  put(body, BALL, paint(0xffd23f), [0, 0.52, 0.255], [0.06]);
  const feet = [-1, 1].map(s => put(body, BALL, skin, [s * 0.16, 0.1, 0.08], [0.12, 0.1, 0.22]));
  const arms = [-1, 1].map(s => put(body, CAPSULE, skin, [s * 0.27, 0.52, 0.2], [0.075, 0.09, 0.075], [1.25, 0, -s * 0.35]));
  const head = group(body, [0, 0.98, 0.03]);
  put(head, BALL, skin, [0, 0, 0], [0.37, 0.33, 0.34]);
  for (const s of [-1, 1]) {
    put(head, BALL, dark, [s * 0.15, 0.03, 0.31], [0.05, 0.075, 0.035]);
    put(head, BALL, paint(0xffffff), [s * 0.137, 0.06, 0.34], [0.018]);
    put(head, BALL, pink, [s * 0.23, -0.09, 0.26], [0.06, 0.04, 0.03]);
  }
  put(head, BALL, pink, [0, -0.045, 0.34], [0.045, 0.032, 0.03]);
  put(head, BOX, paint(0xffffff), [0, -0.15, 0.32], [0.09, 0.09, 0.03]);
  const ears = [-1, 1].map(s => {
    const e = group(head, [s * 0.2, 0.24, -0.06], [1], [-0.12, 0, -s * 0.24]);
    put(e, CAPSULE, skin, [0, 0.3, 0], [0.095, 0.16, 0.06]);
    put(e, CAPSULE, pink, [0, 0.3, 0.035], [0.05, 0.12, 0.035]);
    return e;
  });
  const hatAt = group(head, [0, 0.3, 0]);
  if (hat) hatAt.add(hatModel(hat));
  return { group: g, body, head, ears, feet, arms, spin: hatAt.getObjectByName('spin') };
}
const sackModel = () => {
  const g = group(null);
  put(g, BALL, paint(0xb98a5a), [0, 0, 0], [0.34, 0.36, 0.32]);
  put(g, ROD, paint(0x8d6239), [0, 0.34, 0], [0.12, 0.14, 0.12]);
  put(g, RING, paint(0xffd23f), [0, 0.32, 0], [0.13], [Math.PI / 2, 0, 0]);
  return g;
};

const wheel = (g, x, y, z, r, w = 0.18) => {
  const turn = group(g, [x, y, z]);
  put(turn, ROD, paint(INK), [0, 0, 0], [r, w, r], [0, 0, Math.PI / 2]);
  put(turn, ROD, paint(0xffd23f), [0, 0, 0], [r * 0.5, w + 0.04, r * 0.5], [0, 0, Math.PI / 2]);
  put(turn, BOX, paint(0xffffff), [0, 0, 0], [w + 0.06, r * 0.9, r * 0.2]);
  return turn;
};
// A turning brush with stripes, lying across.
const roller = (g, y, z, r, wide, a, b) => {
  const turn = group(g, [0, y, z]), n = Math.max(3, Math.round(wide * 4));
  for (let i = 0; i < n; i++) {
    put(turn, new THREE.CylinderGeometry(1, 1, 1, 7), paint(i % 2 ? a : b, { flat: true }), [((i + 0.5) / n - 0.5) * wide * 2, 0, 0], [r, (wide * 2) / n, r], [i * 0.5, 0, Math.PI / 2]);
  }
  return turn;
};
const bristles = (g, z, wide, color, high = 0.2) => {
  const n = Math.round(wide * 9);
  for (let i = 0; i < n; i++) put(g, SPIKE, paint(color), [((i + 0.5) / n - 0.5) * wide * 2, high / 2, z], [0.09, high * 1.3, 0.12]);
};
// Returns { group, seat, spin, blades }. With a seat the bunny rides, at that height and depth.
function toolModel(level) {
  const { wide } = TOOLS[level], g = group(null), spin = [], z = wide * 0.75;
  let seat = null, blades = null;
  const pole = (color, from = 0.62) => {
    const dy = from - 0.2, dz = z - 0.25;
    put(g, ROD, paint(color), [0, 0.2 + dy / 2, 0.25 + dz / 2], [0.04, Math.hypot(dy, dz), 0.04], [-Math.atan2(dz, dy), 0, 0]);
  };
  if (level === 0) {
    pole(0x8d6239);
    [0xff5a8a, 0xffd23f, 0x35c8e0, 0xb79bff, 0xff8a4d].forEach((c, i) => put(g, BALL, paint(c), [(i - 2) * 0.2, 0.17 + (i % 2) * 0.05, z + 0.1 - Math.abs(i - 2) * 0.07], [0.16, 0.13, 0.24], [0, (i - 2) * 0.35, 0]));
  } else if (level === 1) {
    put(g, BOX, paint(0xff4d5e), [0, 0.35, z - 0.12], [0.16, 0.12, 0.55], [0.5, 0, 0]);
    put(g, BOX, paint(0xff4d5e), [0, 0.25, z + 0.1], [wide * 2, 0.12, 0.28]);
    bristles(g, z + 0.1, wide, 0xffe9b0);
  } else if (level === 2 || level === 3) {
    pole(level === 2 ? 0xc98f4e : 0xffd23f, 0.75);
    put(g, BOX, paint(level === 2 ? 0x2f7bff : 0xff4d8d), [0, 0.28, z + 0.05], [wide * 2, 0.14, 0.3]);
    bristles(g, z + 0.05, wide, level === 2 ? 0xf2c35b : 0x35c8e0, 0.24);
    if (level === 3) bristles(g, z + 0.24, wide, 0xffffff, 0.2);
  } else if (level < 6) {
    const c = level === 4 ? 0x23c4b0 : 0xff4d5e;
    pole(0x8b90ad, 0.75);
    put(g, BOX, paint(c), [0, 0.16, z + 0.05], [wide * 2, 0.2, 0.4]);
    put(g, BOX, paint(0xfff3a8, { glow: 0.9 }), [0, 0.18, z + 0.26], [wide * 1.7, 0.08, 0.04]);
    for (const s of level === 4 ? [1] : [-1, 1]) {
      put(g, CAPSULE, paint(c), [s * 0.62, 0.38, -0.25], [0.2, 0.16, 0.2]);
      put(g, BALL, paint(0xffffff), [s * 0.62, 0.5, -0.03], [0.09]);
      if (level === 5) put(g, SPIKE, paint(0xff8a1f, { glow: 0.8 }), [s * 0.62, 0.3, -0.55], [0.13, 0.4, 0.13], [-Math.PI / 2, 0, 0]);
    }
  } else if (level === 6) {
    seat = [0.42, -0.1];
    put(g, BOX, paint(0xb79bff), [0, 0.34, 0], [0.62, 0.14, 1.5]);
    put(g, ROD, paint(0xffffff), [0, 0.85, 0.62], [0.05, 1, 0.05], [-0.15, 0, 0]);
    put(g, BOX, paint(INK), [0, 1.3, 0.55], [0.8, 0.08, 0.08]);
    put(g, BALL, paint(0xfff3a8, { glow: 0.9 }), [0, 1.1, 0.68], [0.13]);
    spin.push(wheel(g, 0, 0.26, -0.72, 0.26, 0.4), roller(g, 0.27, z, 0.27, wide, 0xff8fc0, 0xffffff));
  } else if (level === 7) {
    seat = [0.95, -0.35];
    put(g, BOX, paint(0x2f9e44), [0, 0.85, 0.15], [0.8, 0.55, 1.5]);
    put(g, BOX, paint(0x247a35), [0, 1.0, -0.75], [0.9, 0.5, 0.15]);
    put(g, BOX, paint(0xffffff), [0, 0.9, 0.92], [0.6, 0.3, 0.04]);
    for (const s of [-1, 1]) put(g, BALL, paint(0xfff3a8, { glow: 0.9 }), [s * 0.25, 1.05, 0.93], [0.1]);
    put(g, ROD, paint(INK), [0.28, 1.4, 0.55], [0.07, 0.7, 0.07]);
    spin.push(wheel(g, -0.62, 0.6, -0.4, 0.6, 0.3), wheel(g, 0.62, 0.6, -0.4, 0.6, 0.3), wheel(g, -0.5, 0.35, 0.55, 0.35, 0.2), wheel(g, 0.5, 0.35, 0.55, 0.35, 0.2), roller(g, 0.34, z + 0.35, 0.34, wide, 0xffd23f, 0x2f9e44));
  } else if (level === 8) {
    seat = [1.35, -0.35];
    put(g, BALL, paint(0x9a4dff), [0, 0.95, -0.1], [1.05, 0.8, 1.2]);
    put(g, BOX, paint(0x4a1f8f), [0, 0.6, z - 0.1], [wide * 1.9, 0.75, 0.7]);
    for (const s of [-1, 1]) {
      put(g, BALL, paint(0xffffff), [s * 0.5, 1.6, 0.6], [0.27]);
      put(g, BALL, paint(INK), [s * 0.5, 1.64, 0.82], [0.12]);
      spin.push(wheel(g, s * 1.05, 0.42, -0.6, 0.42, 0.28));
    }
    for (let i = 0; i < 7; i++) put(g, SPIKE, paint(0xffffff), [(i - 3) * wide * 0.27, 0.85, z + 0.3], [0.17, 0.4, 0.12], [Math.PI, 0, 0]);
    spin.push(roller(g, 0.36, z + 0.25, 0.36, wide, 0xff5a8a, 0xffd23f));
  } else {
    seat = [1.2, 0.2];
    put(g, BALL, paint(0xff8a1f), [0, 1.35, 0], [0.8, 0.65, 1.1]);
    put(g, CAPSULE, paint(0xff8a1f), [0, 1.55, -1.5], [0.17, 0.5, 0.17], [Math.PI / 2, 0, 0]);
    const tail = group(g, [0.2, 1.6, -2.3]);
    put(tail, BOX, paint(0xffffff), [0, 0, 0], [0.06, 0.8, 0.14]);
    spin.push(tail);
    put(g, ROD, paint(INK), [0, 2.5, -0.7], [0.07, 1.6, 0.07]);
    blades = group(g, [0, 3.3, -0.7]);
    for (const r of [0, Math.PI / 2]) put(blades, BOX, paint(0xffffff), [0, 0, 0], [4, 0.06, 0.26], [0, r, 0]);
    put(g, ROD, paint(0xffd23f), [0, 0.6, 0.8], [0.1, 0.8, 0.1]);
    spin.push(roller(g, 0.4, z, 0.4, wide, 0x35c8e0, 0xffffff), roller(g, 0.28, z - 0.6, 0.28, wide * 0.9, 0xff5a8a, 0xffd23f));
  }
  return { group: g, seat, spin, blades };
}

const KIT_SUITS = [0xffd23f, 0xff8fc0, 0x59d8a1, 0x8fd3ff, 0xff8a4d];
function kitModel(i) {
  const b = bunnyModel(FURS[(i * 3 + 1) % FURS.length], KIT_SUITS[i % 5], null);
  const brush = group(b.body, [0, 0, 0.1]);
  put(brush, ROD, paint(0xc98f4e), [0, 0.42, 0.45], [0.04, 0.8, 0.04], [-0.9, 0, 0]);
  put(brush, BOX, paint(0xff4d5e), [0, 0.2, 0.75], [0.8, 0.14, 0.25]);
  bristles(brush, 0.75, 0.4, 0xffe9b0);
  return b;
}
function ballModel() {
  const g = group(null), body = group(g, [0, 0.5, 0]);
  const c = paint(0xd9d2f2), d = paint(0xb9aede);
  put(body, BALL, c, [0, 0, 0], [0.42]);
  for (let i = 0; i < 14; i++) {
    const y = 1 - (i + 0.5) / 7, a = i * 2.4, s = Math.sqrt(1 - y * y);
    if (Math.sin(a) * s > 0.75) continue;
    put(body, BALL, i % 2 ? c : d, [Math.cos(a) * s * 0.36, y * 0.36, Math.sin(a) * s * 0.36], [0.2]);
  }
  for (const s of [-1, 1]) {
    put(body, BALL, paint(0xffffff), [s * 0.17, 0.1, 0.45], [0.14]);
    put(body, BALL, paint(INK), [s * 0.17, 0.1, 0.56], [0.07]);
    put(g, BALL, paint(0xff8a4d), [s * 0.18, 0.07, 0.1], [0.13, 0.08, 0.19]);
  }
  put(body, BALL, paint(INK), [0, -0.13, 0.53], [0.07, 0.05, 0.04]);
  return { group: g, body };
}
function rocketModel() {
  const g = group(null);
  put(g, ROD, paint(0xffffff), [0, 1.7, 0], [0.6, 2, 0.6]);
  put(g, SPIKE, paint(0xff4d5e), [0, 3.25, 0], [0.62, 1.1, 0.62]);
  put(g, ROD, paint(0xff4d5e), [0, 0.85, 0], [0.63, 0.25, 0.63]);
  put(g, ROD, paint(0x8b90ad), [0, 0.5, 0], [0.42, 0.5, 0.42]);
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + Math.PI / 4;
    put(g, BOX, paint(0x2f7bff), [Math.sin(a) * 0.75, 0.6, Math.cos(a) * 0.75], [0.12, 1.2, 0.6], [0, a, 0]);
  }
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2;
    put(g, BALL, paint(0x35c8e0, { glow: 0.3 }), [Math.sin(a) * 0.52, 2.1, Math.cos(a) * 0.52], [0.24, 0.24, 0.24]);
  }
  return g;
}
function binModel() {
  const g = group(null);
  put(g, new THREE.CylinderGeometry(0.75, 0.6, 1, 16), paint(0x23c4b0), [0, 0.6, 0], [1, 1.1, 1]);
  put(g, RING, paint(0xffffff), [0, 1.15, 0], [0.76, 0.76, 1.2], [Math.PI / 2, 0, 0]);
  put(g, ROD, paint(INK), [0, 1.13, 0], [0.68, 0.06, 0.68]);
  put(g, starShape, paint(0xffd23f, { glow: 0.5 }), [0, 2.1, 0], [0.4]).name = 'sign';
  return g;
}
function chestModel() {
  const g = group(null);
  put(g, BOX, paint(0xff5a8a), [0, 0.32, 0], [0.8, 0.6, 0.8]);
  put(g, BOX, paint(0xff8fb3), [0, 0.68, 0], [0.92, 0.18, 0.92]);
  put(g, BOX, paint(0xffd23f), [0, 0.4, 0], [0.18, 0.78, 0.94]);
  put(g, BOX, paint(0xffd23f), [0, 0.4, 0], [0.94, 0.78, 0.18]);
  for (const s of [-1, 1]) put(g, BALL, paint(0xffd23f), [s * 0.17, 0.87, 0], [0.18, 0.12, 0.09], [0, 0, s * 0.5]);
  return g;
}
const starModel = () => {
  const g = group(null);
  put(g, starShape, paint(0xffd23f, { glow: 0.6 }), [0, 0, 0], [0.6]);
  return g;
};
// Pictures for the shop.
const shopModel = {
  boots() { const g = group(null); for (const s of [-1, 1]) { put(g, BALL, paint(0xff4d5e), [s * 0.36, 0.2, 0.2], [0.27, 0.22, 0.45]); put(g, ROD, paint(0xff4d5e), [s * 0.36, 0.55, -0.05], [0.24, 0.6, 0.24]); put(g, ROD, paint(0xffffff), [s * 0.36, 0.85, -0.05], [0.28, 0.16, 0.28]); put(g, BOX, paint(INK), [s * 0.36, 0.03, 0.15], [0.5, 0.1, 0.9]); } return g; },
  bag: sackModel,
  kits: () => kitModel(1).group,
  treats() { const g = group(null, [0, 0, 0], [1], [0, 0, -0.5]); put(g, SPIKE, paint(0xff8a1f), [0, 0, 0], [0.3, 1.3, 0.3], [Math.PI, 0, 0]); for (const s of [-1, 0, 1]) put(g, SPIKE, paint(0x2f9e44), [s * 0.12, 0.85, 0], [0.1, 0.6, 0.1], [0, 0, -s * 0.4]); return g; },
  stars: starModel,
};
