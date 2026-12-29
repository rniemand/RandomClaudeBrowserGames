// Every drawing, as SVG text, seen from above. A tile is 100 by 100 with 0,0 in its middle.

const INK = '#1d2440';
const { drawRobot, drawThing, drawRug, drawFurniture, opIcon } = (() => {
  const p = (d, fill, more = '') => `<path d="${d}" fill="${fill}" ${more}/>`;
  const o = (x, y, rx, ry, fill, more = '') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${more}/>`;
  const b = (x, y, w, h, r, fill, more = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${more}/>`;
  const l = (d, colour = INK, width = 3.5) => `<path d="${d}" fill="none" stroke="${colour}" stroke-width="${width}"/>`;
  const inked = inside => `<g stroke="${INK}" stroke-width="3.500" stroke-linejoin="round" stroke-linecap="round">${inside}</g>`;
  const around = (n, one) => Array.from({ length: n }, (_, i) => `<g transform="rotate(${(360 / n) * i})">${one(i)}</g>`).join('');

  const hats = {
    none: '',
    party: around(6, i => p('M0 0L-10-19A21 21 0 0 1 10-19z', i % 2 ? '#ff5d73' : '#ffd23f')) + o(0, 0, 6, 6, '#fff'),
    chef: around(6, () => o(0, -15, 10, 10, '#fff')) + o(0, 0, 14, 14, '#fff', 'stroke="none"') + l('M-6-4q6 6 12 0M-5 6q5-5 10 0', '#c5c8da'),
    spin: around(4, i => p('M0 0L-15-15A21 21 0 0 1 15-15z', ['#ff5d73', '#ffd23f', '#3d8bff', '#5bc46a'][i])) + `<g class="spin">${p('M0 0q-26-14-30 0t30 0q26 14 30 0T0 0z', '#fff')}</g>` + o(0, 0, 5, 5, '#ff5d73'),
    flower: around(10, () => o(0, -19, 7, 11, '#ffc928')) + o(0, 0, 13, 13, '#8a5a2b') + l('M-5-3h.1M4-5h.1M0 3h.1M6 4h.1M-6 5h.1', '#e0a860', 4),
    straw: o(0, 0, 29, 29, '#f3d18a') + o(0, 0, 16, 16, '#ff5d73') + o(0, 0, 12, 12, '#f3d18a') + l('M-22-8q4-10 12-14M22 8q-4 10-12 14', '#c98a2b', 2.5),
    wizard: o(0, 0, 28, 28, '#6a42ad') + p('M-14 8Q-14-14 6-12L28 14Q8 16 0 14z', '#8b5fd0') + p('M-4-6l2 5 5 1-4 3 1 5-4-3-4 3 1-5-4-3 5-1z', '#ffd23f', 'stroke="none"'),
    duck: p('M-6 26q-12-6-16-16-4-14 8-20-6-22 14-24 18 2 14 24 12 6 8 20-4 10-16 16z', '#ffd23f') + p('M-6-32L0-44l6 12z', '#ff8a2b') + o(-7, -24, 2, 2, INK) + o(7, -24, 2, 2, INK) + l('M-12 2q-4 10 4 16M12 2q4 10-4 16', '#d99a00'),
    crown: p('M0-26l7 9 12-6 0 13 9 8-9 8 0 13-12-6-7 9-7-9-12 6 0-13-9-8 9-8 0-13 12 6z', '#ffc928') + o(0, 0, 12, 12, '#d43a5c') + around(4, () => o(0, -17, 2.5, 2.5, '#4cc3d9')),
  };
  // Rusty looks up the page. The page turns the whole drawing.
  const robot = (hat, mood = '') => inked(`<g class="arms">${l('M-30-4Q-44-14-34-32M30-4Q44-14 34-32', INK, 11)}${l('M-30-4Q-44-14-34-32M30-4Q44-14 34-32', '#c9d3e0', 5)}${o(-33, -35, 8, 8, '#fff')}${o(33, -35, 8, 8, '#fff')}</g>${b(-40, -20, 14, 46, 6, '#4a5270')}${b(26, -20, 14, 46, 6, '#4a5270')}${l('M-39-9h11M-39 3h11M-39 15h11M28-9h11M28 3h11M28 15h11', '#8d96b5', 2.5)}${b(-30, -28, 60, 60, 24, '#ff9145')}${l('M-18 26q18 7 36 0', '#c95f1a')}${o(-13, -28, 12, 12, '#fff')}${o(13, -28, 12, 12, '#fff')}${mood === 'dizzy' || mood === 'bonk' ? l('M-18-34l10 10M-8-34l-10 10M8-34l10 10M18-34l-10 10') : o(-13, -32, 5, 5, INK, 'stroke="none"') + o(13, -32, 5, 5, INK, 'stroke="none"')}<g transform="translate(0 6)">${hat === 'none' ? l('M0 0v-1') + o(0, 0, 7, 7, '#ff5d73') + o(0, 0, 14, 14, 'none') : hats[hat]}</g>`);

  const z = (x, y, s) => l(`M${x} ${y}h${s}l${-s} ${s}h${s}`, INK, 3);
  // Before and after Rusty has done it.
  const things = {
    S: done => (done ? '' : p('M-14-30h22v30q0 5 5 8l12 8q8 8 0 15-8 6-16 0L-8 18q-6-5-6-12z', '#ff6fa3') + l('M-14-20h22M-14-10h22', '#fff', 5) + p('M13 8l12 8q8 8 0 15-8 6-16 0z', '#8b5fd0')),
    C: done => l('M16 16q22 6 16-18', INK, 11) + l('M16 16q22 6 16-18', '#8d96b5', 5) + o(0, 12, 24, 17, '#8d96b5') + p('M-24-4l-2-26 14 10h12l14-10-2 26q-4 14-18 14T-24-4z', '#a9b1cc') + (done ? l('M-17-7q3-5 7 0M-3-7q3-5 7 0') + `<g class="float">${p('M22-20q-16-10-9-18 6-4 9 3 3-7 9-3 7 8-9 18z', '#ff5d73')}</g>` : l('M-18-12l8 3M4-12l-8 3') + o(-13, -5, 2.5, 3, INK) + o(0, -5, 2.5, 3, INK)) + l('M-9 2q2 3 5 0', INK, 2.5),
    P: done => (done ? around(5, () => o(0, -17, 9, 12, '#ff8fb1')) + around(5, () => `<g transform="rotate(36)">${p('M0-14q-9-14 0-26 9 12 0 26z', '#5bc46a')}</g>`) + o(0, 0, 9, 9, '#ffd23f') : o(0, 0, 25, 25, '#d9704a') + o(0, 0, 18, 18, '#6b4226') + p('M0 2q-22-2-20-20 14 0 20 20zM0 2q22 4 24-12-14-4-24 12z', '#b5a35e') + l('M0 2q-4 10-14 12', '#8a7a3a')),
    L: done => (done ? `<circle r="46" fill="#fff2a8" opacity=".85" stroke="none"/>` : '') + o(0, 0, 26, 26, done ? '#ffc928' : '#7d86a8') + o(0, 0, 12, 12, done ? '#fffbe0' : '#59617f') + around(8, () => l('M0-14v10', done ? '#ff9145' : '#59617f', 2.5)),
    D: done => o(0, 0, 28, 28, '#fff') + o(0, 0, 18, 18, '#e6edf6') + (done ? l('M-10 0a10 10 0 0 1 8-9', '#fff', 4) + `<g class="float">${p('M22-32l3 8 8 3-8 3-3 8-3-8-8-3 8-3z', '#ffd23f')}</g>` : p('M-12-6q6-10 14-4 12 0 10 10-8 10-18 6-10-2-6-12z', '#a8642a') + o(12, 14, 4, 3, '#5bc46a') + l('M-20 10l6 6', '#a8642a', 5)),
    K: done => o(0, 0, 36, 36, '#fff') + around(8, () => o(0, -21, 9, 8, '#ff8fb1')) + o(0, 0, 23, 23, '#ffd9e5') + around(5, () => (done ? o(0, -13, 6, 7, '#ffc928') : '') + o(0, -11, 3, 3, '#3d8bff')) + (done ? `<g class="float">${p('M-26-34l4 4M26-36l-4 6', 'none')}${o(-32, -30, 4, 4, '#5bc46a')}${o(34, -26, 4, 4, '#ff5d73')}${o(8, -42, 4, 4, '#8b5fd0')}</g>` : ''),
    Z: done => b(-24, -36, 48, 72, 10, '#c98a4a') + b(-18, -30, 36, 60, 6, '#fff') + o(0, -12, 13, 13, '#ffd3b0') + b(-18, 0, 36, 30, 6, '#8fd3f5') + l('M-10 8v14M0 8v14M10 8v14', '#fff', 3) + (done ? o(0, -7, 6, 6, '#a3243b') + l('M-9-16l5 3M9-16l-5 3') + l('M-34-30l-8-6M34-30l8-6M-36-14h-9M36-14h9', '#ff5d73', 5) : l('M-9-13q2 3 5 0M4-13q3 3 5 0') + `<g class="float">${z(18, -40, 9)}${z(31, -47, 6)}</g>`),
  };
  // The rugs differ in shape and pattern as well as in colour.
  const rugs = {
    r: o(0, 0, 45, 45, '#f0475f') + o(0, 0, 36, 36, 'none', 'stroke="#fff" stroke-dasharray="1 10" stroke-width="6"'),
    b: b(-44, -40, 88, 80, 4, '#3d8bff') + l('M-28-38v76M-10-38v76M10-38v76M28-38v76', '#bfdcff', 5) + l('M-44-34h-3M-44-12h-3M-44 12h-3M-44 34h-3M44-34h3M44-12h3M44 12h3M44 34h3', INK, 3),
  };
  const furniture = [
    b(-42, -42, 84, 84, 12, '#5bc4b0') + b(-42, -42, 84, 24, 10, '#3f9f8d') + b(-42, -42, 20, 84, 9, '#3f9f8d') + b(22, -42, 20, 84, 9, '#3f9f8d') + l('M0-18v58'),
    o(0, 0, 42, 42, '#c98a4a') + o(0, 0, 33, 33, 'none', 'stroke="#a86c30"') + o(-8, -8, 11, 11, '#fff') + o(-8, -8, 6, 6, '#7a4327') + b(6, 6, 20, 14, 2, '#ff8fb1', 'transform="rotate(20 16 13)"'),
    b(-43, -30, 86, 60, 3, '#8a5a2b') + ['#ff5d73', '#ffd23f', '#3d8bff', '#5bc46a', '#fff', '#8b5fd0', '#ff9145'].map((c, i) => b(-37 + i * 10.6, -23, 10, 40 + (i % 3) * 3, 1, c)).join(''),
  ];

  const arrow = 'M0 26V-8M-17 6L0-14 17 6';
  const icons = {
    F: l('M0 28V-20M-20 0L0-24 20 0', INK, 9),
    L: l('M22 28V4q0-16-16-16h-22M-6-28L-24-12-6 4', INK, 9),
    R: l('M-22 28V4q0-16 16-16h22M6-28L24-12 6 4', INK, 9),
    A: p('M-16 30V8l-10-12q2-9 11-4l5 5v-24q6-8 11 0v13q6-5 10 1 6-4 9 2 7-1 8 6v20q-2 10-6 15z', '#fff'),
    N: l('M20-16A26 26 0 1 0 26 6M24-30v16H8', INK, 8),
    W: b(-32, -30, 64, 16, 2, '#c9552f') + l('M-10-30v16M12-30v16', '#fff', 3) + l(arrow, INK, 8),
    T: p('M0-32l9 21 23 2-17 15 5 23L0 17l-20 12 5-23-17-15 23-2z', '#ffd23f'),
  };
  return {
    drawRobot: (hat, mood) => robot(hat, mood),
    drawThing: (what, done) => inked(things[what](done)),
    drawRug: colour => inked(rugs[colour]),
    drawFurniture: n => inked(furniture[n % 3]),
    opIcon: op => `<svg viewBox="-46 -46 92 92" aria-hidden="true">${inked(rugs[op] ? `<g transform="scale(.85)">${rugs[op]}</g>` : icons[op])}</svg>`,
  };
})();
