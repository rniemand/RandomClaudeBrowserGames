// Every drawing, as SVG text. Parts are drawn round 0,0 and fit between two nails that are 100 apart.

const INK = '#14262e';
const f = (d, fill, more = '') => `<path d="${d}" fill="${fill}" ${more}/>`;
const oval = (x, y, rx, ry, fill, more = '') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${more}/>`;
const rect = (x, y, w, h, r, fill, more = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${more}/>`;
const line = (d, colour, width) => `<path d="${d}" fill="none" stroke="${colour}" stroke-width="${width}"/>`;
const inked = (inside, width = 3) => `<g stroke="${INK}" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round">${inside}</g>`;

// power: 0 off, 1 weak, 2 full, 3 too much.
const GADGETS = {
  P: n => {
    const light = ['#2f3a2c', '#e0913a', '#fff27a', '#ffffff'][n];
    const skin = ['#a8613a', '#d9772b', '#ff8f1f', '#ffb03a'][n];
    return f('M-3-24q-2-12 8-14l4 7q-5 1-5 8z', '#4f8a3c') + oval(-17, 2, 17, 25, skin) + oval(17, 2, 17, 25, skin) + oval(0, 2, 17, 27, skin) + `<g stroke="none">${f('M-20-4l8-11 8 11zM20-4l-8-11-8 11zM-22 8q22 8 44 0-4 16-14 16l-3-6-6 7-6-7-4 6Q-19 22-22 8z', light)}</g>`;
  },
  T: n => `<g class="wing left">${f('M-6-4Q-24-26-42-12q-4 12-2 20 8-8 14 1 8-6 12 3 6-6 14 2z', n ? '#5b4a9c' : '#5a6070')}</g><g class="wing right">${f('M6-4Q24-26 42-12q4 12 2 20-8-8-14 1-8-6-12 3-6-6-14 2z', n ? '#5b4a9c' : '#5a6070')}</g>` + f('M-11-14l-3-14 9 7h10l9-7-3 14q6 12 0 24-6 10-11 10t-11-10q-6-12 0-24z', n ? '#7360bd' : '#747b8a') + (n ? `<g stroke="none">${oval(-5, -8, 4, 5, '#fff27a') + oval(5, -8, 4, 5, '#fff27a') + oval(-5, -7, 1.6, 2.5, INK) + oval(5, -7, 1.6, 2.5, INK) + f('M-6 2h12l-3 6-3-4-3 4z', '#fff')}</g>` : line('M-8-7h6M2-7h6', INK, 2.5)),
  O: n => rect(-30, -4, 60, 32, 5, n ? '#8c3b4a' : '#6d5a58') + [-22, -11, 0, 11, 22].map((x, i) => rect(x - 5, [-22, -30, -36, -30, -22][i], 10, [20, 28, 34, 28, 20][i], 3, n ? '#ffd257' : '#a39d86')).join('') + rect(-24, 6, 48, 11, 2, '#fff') + line('M-15 6v7M-6 6v7M3 6v7M12 6v7', INK, 4) + (n ? `<g class="notes" stroke="none" fill="${INK}"><path d="M30-26v-16l12-3v15a5 4 0 1 1-3-4v-7l-6 2v13a5 4 0 1 1-3 0z"/><path d="M-42-22v-14l3-1v14a5 4 0 1 1-3 1z"/></g>` : ''),
  E: n => rect(-29, -35, 58, 68, 5, '#c99a3c') + rect(-21, -27, 42, 52, 2, n ? '#3e6b62' : '#4a5654') + f('M-17 25q2-14 17-14t17 14z', '#2c3f4a') + oval(0, -3, 13, 16, n ? '#e9d9c0' : '#9fa49a') + f('M-14-8q0-16 14-16t14 16q-8-7-14-7t-14 7z', '#5b5148') + (n ? `<g stroke="none">${oval(-6, -4, n > 1 ? 6 : 4, n > 1 ? 6.5 : 2.5, '#fff') + oval(6, -4, n > 1 ? 6 : 4, n > 1 ? 6.5 : 2.5, '#fff')}<g class="look">${oval(-6, -4, 2.4, 2.6, '#c1221f') + oval(6, -4, 2.4, 2.6, '#c1221f')}</g></g>` : line('M-9-4h6M3-4h6', INK, 2)) + line('M-4 7h8', INK, 2),
};
const ITEMS = {
  S: () => rect(-10, -4, 48, 8, 4, '#c3ccd2') + oval(-22, 0, 20, 12, '#dfe6ea'),
  W: () => rect(-10, -4, 50, 8, 4, '#a86f3d') + oval(-22, 0, 20, 12, '#c58a50'),
  K: () => rect(-10, -4, 48, 8, 2, '#e6b93f') + f('M22 4h6v10h-6zM32 4h6v8h-6z', '#e6b93f') + f('M-40 0a16 15 0 1 1 32 0a16 15 0 1 1-32 0zM-31 0a7 6 0 1 0 14 0a7 6 0 1 0-14 0z', '#f3cd5d', 'fill-rule="evenodd"'),
  F: () => f('M-38-10l12-8 12 6 13-8 14 7 12-7 13 9-4 11 5 10-14 6-12-6-12 8-14-7-13 6-12-8 5-10z', '#d5dde2') + line('M-24-6l10 7M-4-8l6 12M16-5l8 8', '#8fa0aa', 2),
  H: () => f('M-34-16h16q-6 28 18 28T18-16h16Q42 28 0 28T-34-16z', '#8fa0aa', 'transform="translate(0 -5)"') + [[-25, -8], [-20, 8], [20, 8], [25, -8]].map(([x, y]) => oval(x, y, 2, 2, INK)).join(''),
  U: () => f('M-34 6q-4-14 6-12 8 6 16 2-4-20 12-20t14 16q0 6-4 9 16 4 14 14-4 11-28 11T-34 6z', '#ffd93b') + f('M12-11l14 3-13 6z', '#ff8a1f') + oval(3, -11, 2.4, 3, INK, 'stroke="none"'),
  R: () => oval(-8, 0, 28, 20, '#e8485b') + f('M20 0l9-6v12z', '#e8485b') + line('M29 0q6-6 10 0', INK, 2) + oval(-18, -8, 6, 4, '#fff', 'opacity=".6" stroke="none"'),
  G: () => oval(0, 0, 21, 21, '#7fd0e8') + `<g stroke="none">${f('M-14 8Q0-18 15-4 2-6-6 14z', '#2f7fc0') + oval(-8, -9, 5, 4, '#fff')}</g>`,
};
const SWITCHES = {
  // `on` is whether it joins the wire, `used` whether somebody uses it.
  m: (on, used) => rect(-34, used ? 6 : 2, 68, 12, 4, '#b3563b') + line('M-24 8h48', '#ffd257', 3) + line(on ? 'M-34-6H34' : 'M-34-6L-10-6M34-6L10-6', '#d9822b', 7) + (on ? '' : line('M-10-6L10-20', '#d9822b', 7)),
  c: (on, used) => line('M-34 0H-14M14 0H34', '#d9822b', 7) + line(on ? 'M-14 0H14' : 'M-14 0L11-18', '#d9822b', 7) + line(`M0 4V${used ? 30 : 20}`, '#dfe6ea', 4) + oval(0, used ? 34 : 24, 7, 7, '#e8485b'),
  d: (on, used) => f('M-34 2h68l-8 20h-52z', '#6b4a36') + line('M-34-4H-20M20-4H34', '#d9822b', 6) + `<g transform="${used ? 'rotate(-28 -34 0)' : ''}">${f('M-36-8h72v9h-72z', '#8d6448') + oval(0, -12, 5, 4, '#ffd257')}</g>`,
};
const battery = `${rect(-34, -17, 62, 34, 6, '#2f8f74')}${rect(8, -17, 20, 34, 5, '#ffd257')}${rect(28, -8, 7, 16, 2, '#dfe6ea')}${line('M18-6v12M12 0h12M-27 0h11', INK, 3.5)}`;

// One part. Batteries turn with the wire, everything else stays upright.
function partArt(ch, { power = 0, on = false, used = false, turn = 0 } = {}) {
  const { kind } = PARTS[ch];
  const drawn = kind === 'gadget' ? GADGETS[ch](power) : kind === 'item' ? ITEMS[ch]() : kind === 'switch' ? SWITCHES[ch](on, used) : kind === 'battery' ? `<g transform="rotate(${turn})">${battery}</g>` : line('M-38 0H38', '#d9822b', 10);
  const glow = kind === 'gadget' && power ? `<circle class="glow" r="${[0, 36, 56, 66][power]}" fill="${power === 3 ? '#ff5a3c' : '#ffe98a'}" opacity="${[0, 0.35, 0.6, 0.7][power]}"/>` : '';
  return `${glow}<g class="art ${kind === 'gadget' ? `is-${ch} p${power}` : ''}">${inked(drawn)}</g>`;
}
const partIcon = ch => `<svg viewBox="-46 -46 92 92" aria-hidden="true">${partArt(ch, { power: PARTS[ch].kind === 'gadget' ? 2 : 0, on: !!PARTS[ch].closed })}</svg>`;

const COATS = ['#e8485b', '#2f7fc0', '#e6b93f', '#4f8a3c', '#7360bd', '#d9772b', '#2f8f74'];
const FACES = ['#ffdcc0', '#cf9160', '#8a5a3a', '#f1bd8f', '#5f3b26'];
// A visitor, feet at 0,0 and about 110 high. The hair and hat depend on n.
function visitor(n, scared = false) {
  const coat = COATS[n % 7];
  const skin = FACES[n % 5];
  const hair = ['#2b2024', '#b5682c', '#d9d9d9', '#f0c14b'][n % 4];
  const hat = [
    '', f('M-19-88q0-16 19-16t19 16z', coat) + rect(-22, -91, 44, 6, 3, coat), f('M-13-92v-24h26v24z', INK) + rect(-21, -95, 42, 6, 3, INK),
    f('M-17-93l6-16 11 8 11-8 6 16z', '#ffd257'), oval(0, -96, 9, 9, hair),
  ][n % 5];
  const top = scared
    ? f('M-19-82l-8-20 11 6 1-20 11 14 6-18 6 18 11-14 0 20 9-6-8 20Q0-94-19-82z', hair) + `<g class="hat">${hat}</g>`
    : f('M-18-78q-2-20 18-20t18 20Q0-90-18-78z', hair) + hat;
  const arms = scared ? 'M-17-50L-34-78M17-50L34-78' : 'M-17-50L-24-26M17-50L24-26';
  return inked(`<g class="legs">${line('M-8-18V-4M8-18V-4', INK, 8)}${rect(-17, -6, 15, 7, 3, '#3a2c28')}${rect(3, -6, 15, 7, 3, '#3a2c28')}</g>${line(arms, INK, 11)}${line(arms, coat, 6)}${f('M-18-54h36l5 38h-46z', coat)}${oval(0, -73, 19, 20, skin)}${top}<g stroke="none">${scared ? oval(-7, -75, 6, 7, '#fff') + oval(7, -75, 6, 7, '#fff') + oval(-7, -75, 2, 2, INK) + oval(7, -75, 2, 2, INK) + oval(0, -62, 6, 7, '#7a1f2a') : oval(-6, -74, 2.5, 3, INK) + oval(8, -74, 2.5, 3, INK)}</g>${scared ? '' : line('M-4-64q5 4 9 0', INK, 2.5)}`);
}
// Great-Aunt Ohm, the ghost you work for.
const ghost = `<svg class="ghost" viewBox="-46 -58 92 112" aria-hidden="true">${inked(f('M-32 44Q-38-50 0-50T32 44l-11-9-10 11-11-10-11 10-10-11z', '#f4fbff') + `<g fill="none">${line('M-20-14a9 9 0 1 0 18 0a9 9 0 1 0-18 0M4-14a9 9 0 1 0 18 0a9 9 0 1 0-18 0M-2-14h6', INK, 3)}</g>` + `<g class="blink" stroke="none">${oval(-11, -13, 4, 5, INK) + oval(13, -13, 4, 5, INK)}</g>` + line('M-7 5q9 9 17 0', INK, 3) + oval(-14, -48, 11, 8, '#c9d8e2') + oval(2, -53, 12, 8, '#c9d8e2') + oval(17, -46, 10, 7, '#c9d8e2'))}</svg>`;

const WALLS = ['#b9d8c2', '#f0c9a0', '#a9c8de', '#e3b9c6', '#c8c2e0'];
const roomPart = (room, i) => {
  const all = [...room.map.join('')].concat(Object.keys(room.stock ?? {})).filter(ch => PARTS[ch]?.kind === 'gadget');
  return room.guess ? '?' : all[(i + Math.floor(i / 5)) % all.length];
};
// What a room looks like in the picture of the house.
const roomArt = (room, i, stars) => {
  const ch = roomPart(room, i);
  const lit = stars > 0;
  return `<svg viewBox="-60 -50 120 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect x="-150" y="-90" width="300" height="180" fill="${lit ? '#ffe08a' : WALLS[Math.floor(i / 5)]}" opacity="${lit ? 1 : 0.28}"/>${line('M-150 24H150', INK, 5)}<g transform="translate(0 -7) scale(.8)">${ch === '?' ? `<text y="22" text-anchor="middle" font-size="62" font-weight="900" fill="${lit ? '#c1221f' : '#dfeee9'}">?</text>` : partArt(ch, { power: lit ? 2 : 0 })}</g></svg>`;
};
