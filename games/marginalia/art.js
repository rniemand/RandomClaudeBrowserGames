// A drawing for every thing, as SVG text in a box of 100 by 100. Living things look to the right, and all stand on y = 94.
// draw('PIG', 'PINK') gives the inside of an <svg>. Beasts, birds, people, trees and so on are one shape each with options.

const INK = '#3b2415';
const TINTS = { RED: '#cf3f2c', PINK: '#f09aa8', BLUE: '#3f72b0', GREEN: '#5f9a46', GREY: '#a39a8c', BROWN: '#8d5b36', WHITE: '#fbf5e6', BLACK: '#4b4040', YELLOW: '#efc53f', ORANGE: '#e08030', PURPLE: '#8c5a94' };
const draw = (() => {
  const [R, B, G, Y, N, W, K, E, P, V, O, L, T] = ['#c8402c', '#4a78ad', '#6a8f4a', '#dfa93a', '#9a683f', '#f8efd9', '#5a4a44', '#aca292', '#e9a59c', '#8a5a86', '#d9772f', '#9dba63', '#cfae7c'];
  const p = (d, fill = 'none', more = '') => `<path d="${d}" fill="${fill}" ${more}/>`;
  const o = (x, y, rx, ry = rx, fill = W) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}"/>`;
  const b = (x, y, w, h, fill, r = 2) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`;
  const l = (d, colour = INK, width = 2.5) => `<path d="${d}" fill="none" stroke="${colour}" stroke-width="${width}"/>`;
  const rope = (d, colour, width = 4) => l(d, INK, width + 4) + l(d, colour, width);
  const dot = (x, y, r = 2, fill = INK) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r}" fill="${fill}" stroke="none"/>`;
  const at = (x, y, s, inside, turn = 0) => `<g transform="translate(${x} ${y}) scale(${s}) rotate(${turn})">${inside}</g>`;
  const many = (list, f) => list.map(f).join('');

  function beast(c, opts, belly = W) {
    const has = w => opts.split(' ').includes(w), low = has('low'), y = low ? 12 : 0;
    const [hx, hy] = has('neck') ? [78, 28] : [74, 44 + y];
    let s = '';
    // tail
    if (has('thin')) s += l(`M20 ${62 + y}q-16 2-12-16`);
    if (has('bush')) s += p(`M22 ${60 + y}q-20 4-17-22 12 2 12 10 8 4 9 10z`, c);
    if (has('tuft')) s += l(`M20 54q-12 2-10 20`) + o(10, 76, 4, 6, K);
    if (has('curl')) s += l(`M20 56q-12 0-9-8 6-5 7 2-1 6-8 4`);
    if (has('hair')) s += p('M21 48q-16 4-13 32 9-6 15-22z', K);
    if (has('stub')) s += o(18, 54 + y, 6, 5, c);
    if (has('big')) s += p(`M22 ${70 + y}q-24 6-18-24 4-22 18-14 8 8-3 11-8 10 6 18z`, c);
    // legs, body, neck
    const top = 60 + y;
    s += many([26, 36, 56, 65], x => b(x, top, 8, 94 - top, c));
    if (has('neck')) s += p(`M54 50L68 26l16 8-14 34z`, c);
    s += has('wool') ? p(`M18 ${58 + y}q-6-10 4-14 0-10 11-9 6-8 15-3 10-6 15 3 11 0 10 10 8 8 0 15-3 10-13 8-6 8-16 4-10 5-15-2-10-1-11-12z`, c) : p(`M18 ${56 + y}q2-16 24-16h18q16 2 15 18-2 15-20 15H36q-17-1-18-17z`, c);
    if (has('hump')) s += p('M30 43q12-26 25-1z', c);
    if (has('stripes')) s += l(`M30 ${42 + y}v14M40 ${41 + y}v17M50 ${41 + y}v14`, K, 4);
    if (has('spots')) s += dot(34, 54, 6, belly) + dot(50, 60, 5, belly) + dot(48, 48, 3, belly);
    if (has('quills')) s += p('M16 72l-6-8 9-2-4-10 10 2-1-11 10 6 3-10 7 8 7-8 3 10 9-5 0 12 8 2-7 7z', K);
    if (has('udder')) s += o(50, 74, 7, 5, P);
    // behind the head
    if (has('mane')) s += many([0, 45, 90, 135], a => `<g transform="rotate(${a} ${hx} ${hy})">${b(hx - 19, hy - 19, 38, 38, N, 9)}</g>`);
    if (has('crest')) s += p(`M${hx - 6} ${hy - 14}q-14 6-22 32l-9-4q4-26 24-36z`, K);
    const horn = '#efe2bd';
    if (has('antler')) s += rope(`M${hx - 4} ${hy - 10}q-8-10-4-24M${hx - 8} ${hy - 22}l-9-5M${hx + 2} ${hy - 10}q8-10 6-24M${hx + 7} ${hy - 22}l9-6`, N, 2);
    if (has('goat')) s += p(`M${hx - 6} ${hy - 9}q-4-18-16-20 16-4 22 18z`, horn);
    if (has('bull')) s += p(`M${hx - 6} ${hy - 10}q-12-2-10-16 4 8 14 8zM${hx + 4} ${hy - 11}q12-3 12-16-5 8-14 8z`, horn);
    if (has('uni')) s += p(`M${hx - 1} ${hy - 11}l9-26-1 28z`, Y);
    // ears
    if (has('up')) s += p(`M${hx - 11} ${hy - 7}l0-16 11 9zM${hx + 1} ${hy - 12}l9-11 1 15z`, c);
    if (has('round')) s += o(hx - 9, hy - 12, 7, 7, c) + o(hx + 5, hy - 13, 6, 6, c);
    if (has('long')) s += at(hx - 6, hy - 24, 1, o(0, 0, 4.5, 15, c), -14) + at(hx + 3, hy - 25, 1, o(0, 0, 4.5, 15, c), 8);
    // head
    if (has('snout')) s += p(`M${hx - 12} ${hy - 8}q10-8 18-1l15 11q3 6-4 8l-18 2q-12-3-11-20z`, c) + dot(hx + 20, hy + 5, 2.5);
    else if (has('horse')) s += p(`M${hx - 11} ${hy - 9}q9-8 17 0l12 16q3 9-6 10l-10-3q-13-4-13-23z`, c) + dot(hx + 14, hy + 11, 1.6);
    else s += o(hx, hy, 14, 13, c);
    if (has('pig')) s += o(hx + 12, hy + 3, 6, 7, P) + dot(hx + 11, hy + 2, 1.4) + dot(hx + 14, hy + 3, 1.4);
    if (has('muzzle')) s += o(hx + 8, hy + 6, 8, 6, belly) + dot(hx + 13, hy + 3, 2.4);
    if (has('trunk')) s += rope(`M${hx + 9} ${hy + 2}q12 8 8 26t8 16`, c, 9) + p(`M${hx + 4} ${hy + 10}q10 8 16 2-4 14-18 6z`, W);
    if (has('flap')) s += p(`M${hx - 8} ${hy - 11}q-20 0-14 22 12 8 17-9z`, c);
    if (has('flop')) s += p(`M${hx - 7} ${hy - 11}q-12 2-8 20 9 1 11-14z`, belly);
    if (has('ram')) s += l(`M${hx - 4} ${hy - 8}q-16-2-14 11 4 9 11 3 2-6-4-6`, INK, 7) + l(`M${hx - 4} ${hy - 8}q-16-2-14 11 4 9 11 3 2-6-4-6`, horn, 3.5);
    if (has('beard')) s += p(`M${hx + 4} ${hy + 10}l4 14 6-14z`, W);
    if (has('tusk')) s += p(`M${hx + 7} ${hy + 8}q8 1 8-9 4 13-8 14z`, W);
    if (has('mask')) s += l(`M${hx - 8} ${hy - 9}l10 18M${hx + 2} ${hy - 12}l9 14`, W, 5);
    if (has('whisk')) s += l(`M${hx + 7} ${hy + 5}l13-2M${hx + 7} ${hy + 7}l12 4`, INK, 1.4) + dot(hx + 12, hy + 3, 2);
    return s + dot(hx + 3, hy - 3, 2.2);
  }
  function bird(c, opts, wing = c, beakC = Y) {
    const has = w => opts.split(' ').includes(w), tall = has('tall'), neck = has('neck'), y = tall ? -18 : 0;
    const [hx, hy] = neck ? [70, 30 + y / 2] : [66, 42 + y];
    let s = l(tall ? 'M44 62v31h9M54 62v31h9' : 'M44 82v11h8M54 82v11h8', O, 3);
    if (has('fan')) s += many([-60, -40, -20, 0, 20], a => at(34, 62, 1, o(0, -34, 7, 20, G) + dot(0, -44, 4, B) + dot(0, -44, 1.8, Y), a - 10));
    else if (has('cock')) s += p('M28 62Q4 54 8 30q10 6 14 12 2-10 8-10 6 14 12 22z', wing);
    else s += p(`M30 ${64 + y}l-22-8 4 14 20 6z`, wing);
    s += p(`M22 ${60 + y}q20 2 32-14 22 4 20 20-4 18-24 18T22 ${60 + y}z`, c);
    if (neck) s += rope(`M62 ${62 + y}q14-10 4-20t4-${12 - y / 3}`, c, 7);
    const beak = has('hook') ? `M${hx + 7} ${hy - 5}q14-1 11 12-4-6-12-4z` : has('bill') ? `M${hx + 8} ${hy - 3}q9 1 14 3 0 5-14 4z` : has('lance') ? `M${hx + 8} ${hy - 4}l24 5-25 4z` : `M${hx + 8} ${hy - 4}l11 5-12 4z`;
    s += p(beak, beakC);
    if (has('comb')) s += p(`M${hx - 8} ${hy - 9}l1-9 5 5 3-8 4 8 6-3-3 9z`, R) + p(`M${hx + 7} ${hy + 5}q6 8 0 10-5-3-2-10z`, R);
    if (has('horned')) s += p(`M${hx - 10} ${hy - 6}l-1-13 9 6 5 0 8-6 0 13z`, c);
    s += o(hx, hy, 11, 11, c);
    if (has('breast')) s += p(`M${hx - 3} ${hy + 10}q16 4 9 24-16 0-18-20z`, R);
    if (has('pied')) s += p(`M44 ${78 + y}q18 4 24-10-14-2-24 10z`, W);
    s += p(`M30 ${62 + y}q16-6 28 0-4 16-28 0z`, wing);
    if (has('owl')) s += o(hx - 3, hy - 1, 5.5, 5.5, W) + o(hx + 7, hy - 1, 5, 5, W) + dot(hx - 2, hy - 1, 2.5) + dot(hx + 7, hy - 1, 2.5);
    else s += dot(hx + 3, hy - 2, 2.2);
    return s;
  }
  function fish(c, opts = '', fin = c) {
    const has = w => opts.split(' ').includes(w);
    if (has('eel')) return rope('M8 74q12-26 26-8t26 2 28-8', c, 11) + dot(86, 57, 2.4);
    if (has('whale')) return l('M58 26q-12-14-16-2M58 30V16q10-12 16 0', B, 3) + p('M92 66q-6 26-46 26Q16 90 14 62L2 48q12-2 16 2 4-8 12-8 2 10-6 20 10 6 24-10 16-18 34-10 14 8 10 24z', c) + p('M90 74q-22 16-46 10 20 12 38 0z', W) + dot(76, 62, 2.6);
    const shape = has('long') ? 'M92 64q-16-18-50-14L12 44l8 20-8 20 30-6q34 4 50-14z' : 'M92 62q-14-24-42-20-14 4-20 14L10 42l4 20-4 20 20-12q6 10 20 14 28 4 42-22z';
    return p(has('shark') ? 'M46 50l8-26 16 28z' : 'M46 44q8-14 22-6l-4 10z', fin) + p(shape, c) + l('M70 52q-7 10 0 20') + (has('spots') ? many([[44, 56], [54, 66], [36, 64], [56, 52]], ([x, y]) => dot(x, y, 2.4, R)) : has('shark') ? l('M76 72l4-4 3 4 4-5', INK, 2) : l('M40 56q5 5 0 10M50 54q6 7 0 14', INK, 1.8)) + dot(80, 58, 2.6);
  }
  function bug(c, opts, wing = W) {
    const has = w => opts.split(' ').includes(w);
    let s = '';
    if (has('legs')) s += l('M36 76l-8 17M48 78l-2 15M60 77l6 16');
    if (has('wings')) s += at(44, 46, 1, o(0, 0, 11, 22, wing), -28) + at(58, 46, 1, o(0, 0, 10, 20, wing), 16);
    if (has('waist')) s += o(26, 68, 16, 12, c) + o(50, 68, 9, 8, c);
    else s += o(44, 68, 24, 14, c);
    if (has('stripes')) s += l(has('waist') ? 'M20 58v20M30 57v22' : 'M32 57v22M44 55v26M55 57v22', K, 5);
    if (has('shell')) s += l('M30 56q20 12 38 8M46 64L30 79');
    return s + l('M78 58q2-12 10-12M74 57q-2-12 4-16') + o(74, 66, 10, 9, c) + dot(78, 64, 2);
  }
  // Someone in a robe: a hat, and one of the other drawings in the hand.
  function person(c, hat, item, { skin = '#f0cda6', hair = N, trim = Y, beard = false, small = false } = {}) {
    const hats = {
      crown: p('M33 20l-3-15 10 7 7-10 7 10 10-7-3 15z', Y), tiara: p('M35 19l4-7 4 3 4-9 4 9 4-3 4 7z', Y), hood: '', veil: '', bald: '',
      halo: '', helm: p('M31 32V20q2-13 16-14 14 1 16 14v12l-8-4v-6H39v6z', E) + p('M47 6q-2-8-14-4 6 2 8 7z', R), pointed: p('M24 22h46l-16-5L47-4l-9 21z', K), cap: p('M31 20q0-13 16-13t16 13z', trim),
      chef: p('M34 20v-8q-8-9 4-12 9-7 18 0 12 3 4 12v8z', W), feather: p('M30 20q4-12 18-12 10 0 16 12z', G) + p('M58 14q8-14 18-12-4 10-16 14z', R), fool: p('M33 21Q28 6 14 12q6-14 20-9 8-4 13 6 5-10 13-6 14-5 20 9-14-6-19 9z', R) + dot(15, 14, 4, Y) + dot(80, 14, 4, Y),
      scarf: p('M31 21q0-13 16-13t16 13zM32 20l-12 6 6-10z', R), brim: p('M24 20h46l-12-4q-2-10-11-10t-11 10z', T), mitre: p('M34 20Q30 4 47-4q17 8 13 24z', W) + l('M47-2v20M38 10h18', Y, 3),
    };
    const long = hat === 'tiara' || hat === 'veil' || hat === 'hair' || hat === 'pointed';
    let s = '';
    if (hat === 'halo') s += o(47, 24, 24, 24, Y);
    if (hat === 'hood') s += p('M26 46q-2-40 21-40t21 40z', c);
    else if (hat === 'veil') s += p('M26 52q-2-46 21-46t21 46z', trim);
    else if (long) s += p('M28 50q-2-38 19-38t19 38z', hair);
    s += l('M38 86v8h-6M56 86v8h7', INK, 4) + p('M34 42h26l14 46q-27 8-54 0z', c) + l('M36 62q12 5 23 0', trim, 4);
    s += rope('M58 48q10 8 18 12', c, 6) + rope('M36 48q-9 8-10 18', c, 6);
    s += o(47, 29, 14, 14, skin) + dot(43, 28, 1.8) + dot(53, 28, 1.8) + l('M43 35q5 4 9 0', INK, 1.8);
    if (!long && !['hood', 'halo', 'helm', 'bald'].includes(hat)) s += p('M33 27q0-13 14-12 14-1 14 12-4-7-14-7t-14 7z', hair);
    if (hat === 'bald') s += p('M33 31q-3-10 4-14-2 8-2 14zM61 31q3-10-4-14 2 8 2 14z', hair);
    if (beard) s += p('M36 34q11 8 22 0 1 18-11 22-12-4-11-22z', beard);
    s += hats[hat] ?? '';
    if (item) s += at(60, 38, 0.4, item);
    return small ? at(12, 19, 0.8, s) : s;
  }
  const devil = (c, big) => l('M30 70q-24 4-20-22', INK, 3) + p('M4 50l6-12 7 11z', c) + p('M34 44Q14 20 6 30q10 6 8 20 12-2 22 12zM60 44q20-24 28-14-10 6-8 20-12-2-22 12z', K) + l('M40 78v16h-7M54 78v16h7', INK, 4) + p('M34 46h26l6 34q-19 8-38 0z', c) + p('M35 20L28 4q12 2 15 11zM59 20L66 4q-12 2-15 11z', W) + o(47, 31, 16, 16, c) + o(41, 29, 4, 4, W) + o(54, 29, 4, 4, W) + dot(42, 29, 2) + dot(55, 29, 2) + p('M38 37q9 9 18 0l-4 0-2 4-3-4-3 4-2-4z', W) + (big ? rope('M74 94V40M64 30v10h20V30M74 40V26', N, 2) : '');
  const ogre = (c, dress, teeth) => rope('M70 58l14-26', N, 9) + l('M36 84v9M60 84v9', INK, 9) + p('M22 50q26-16 52 0l4 34q-30 10-60 0z', c) + p('M20 66q28 8 57 0l2 20q-30 9-62 0z', dress) + o(48, 32, 20, 19, c) + o(27, 32, 5, 7, c) + o(69, 32, 5, 7, c) + dot(41, 28, 2.4) + dot(56, 28, 2.4) + o(49, 35, 6, 5, c) + l('M37 43q12 6 23 0') + (teeth ? p('M40 44l3-7 3 8zM52 45l3-8 3 7z', W) : '') + p('M30 20q6-16 18-9 14-6 18 8-18-6-36 1z', K);

  const stem = '#54783c';
  const leaves = l('M50 94V46', stem, 4) + p('M50 80q-18 0-20-16 16 0 20 16zM50 72q16-2 18-17-16 2-18 17z', G);
  const petals = (c, n, rx, ry, mid = Y, far = 13) => leaves + many(Array.from({ length: n }, (_, i) => (i * 360) / n), a => at(50, 32, 1, o(0, -far, rx, ry, c), a)) + o(50, 32, 8, 8, mid);
  const tree = (top) => p('M44 94q4-18 0-34h12q-4 16 0 34z', N) + top;
  const round = c => p('M22 58q-14-10-2-22 0-18 18-16 12-14 26-2 18-2 18 16 12 12-2 24-14 10-28 4-16 8-30-4z', c);
  const fir = c => p('M50 4l18 26h-9l16 22h-10l18 24H17l18-24H25l16-22h-9z', c);
  const fruit = (c, d) => p(d, c) + l('M50 36q0-12 6-18', N, 4) + p('M54 26q6-14 22-10-6 14-22 10z', G);
  const ear = (c, spikes) => l('M50 94V40', '#b58a3a', 4) + (spikes ? many([0, 1, 2, 3], i => l(`M44 ${20 + i * 12}l-12-14M56 ${20 + i * 12}l12-14`, '#b58a3a', 1.6)) : '') + many([0, 1, 2, 3], i => at(42, 56 - i * 11, 1, o(0, 0, 5, 9, c), -24) + at(58, 56 - i * 11, 1, o(0, 0, 5, 9, c), 24)) + o(50, 12, 5, 9, c);
  const seedy = (c, d) => p(d, c);
  const cloud = (c, y = 0) => p(`M20 ${62 + y}q-14-4-8-18 6-8 14-6 4-20 24-18 16 2 18 14 18-4 20 12 0 14-14 16z`, c);
  const wet = (c, d, more = '') => p(d, c) + l('M22 82q7-5 14 0M44 86q7-5 14 0M62 80q7-5 14 0', W, 2.5) + more;
  const flame = (c, s = 1) => p('M50 8q4 18 18 30 12 14 8 32-6 20-26 22-22-2-26-24 0-14 8-22 2 8 8 10-4-26 10-48z', c) + p('M51 46q12 16 10 30-3 12-11 13-11-2-11-14 0-8 5-12 2 4 4 4-2-10 3-21z', Y);
  const gust = c => l('M6 40h56q14-2 12-13-6-10-15-2M6 54h72q16 2 13 15-7 10-16 1M14 68h40q10 2 8 12-6 6-11 0', INK, 8) + l('M6 40h56q14-2 12-13-6-10-15-2M6 54h72q16 2 13 15-7 10-16 1M14 68h40q10 2 8 12-6 6-11 0', c, 4);
  const wheel = (x, y, r, c = N) => o(x, y, r, r, c) + o(x, y, r - 5, r - 5, W) + l(`M${x - r + 5} ${y}h${2 * r - 10}M${x} ${y - r + 5}v${2 * r - 10}`) + dot(x, y, 4);
  const boat = (hull, sail, more = '') => l('M50 72V10', N, 4) + sail + p('M8 66h84q-4 26-24 27H30Q12 92 8 66z', hull) + l('M12 76h76') + more;
  const gold = c => p('M26 90q-14-30 14-46l-8-16q18 8 34-2l-7 18q30 16 15 46z', N) + l('M38 46h24', Y, 5) + o(50, 70, 11, 11, c);
  const house = (wall, roof, d = 'M6 46L50 12l44 34z') => b(16, 44, 68, 50, wall) + p(d, roof) + p('M42 94V68q8-10 16 0v26z', K) + b(24, 56, 11, 11, Y) + b(65, 56, 11, 11, Y);
  const tower = (x, w, top, c) => p(`M${x} 94V${top}h${w}V94z`, c) + p(`M${x - 4} ${top + 8}V${top - 6}h${(w + 8) / 5}v5h${(w + 8) / 5}v-5h${(w + 8) / 5}v5h${(w + 8) / 5}v-5h${(w + 8) / 5}V${top + 8}z`, c);
  const sword = c => p('M46 66V12l4-9 4 9v54z', c) + b(32, 64, 36, 7, Y) + b(46, 71, 8, 16, N) + o(50, 90, 5, 5, Y);
  const shaft = b(46, 12, 8, 82, N);
  const bow = p('M28 6q50 44 0 88', 'none') + rope('M30 8q44 42 0 84', N, 4) + l('M30 8v84', INK, 1.8) + l('M14 50h66M70 42l12 8-12 8', INK, 3);
  const spear = shaft + p('M50-6l12 22-12 8-12-8z', E);

  // [colour, drawing]. A tint takes the colour's place.
  const A = {
    MOUSE: [E, c => beast(c, 'low round thin snout whisk')], RAT: [K, c => beast(c, 'low round thin snout whisk')], CAT: [E, c => beast(c, 'up thin whisk stripes')], KITTEN: [O, c => beast(c, 'low up thin whisk stripes')],
    DOG: [T, c => beast(c, 'muzzle thin flop', N)], HOUND: [W, c => beast(c, 'snout thin flop spots', N)], FOX: [O, c => beast(c, 'up snout bush')], WOLF: [E, c => beast(c, 'up snout bush muzzle', '#c9c1b2')], BEAR: [N, c => beast(c, 'round stub muzzle', T)],
    LION: [Y, c => beast(c, 'mane round tuft muzzle', W)], TIGER: [O, c => beast(c, 'round thin muzzle stripes')], HARE: [N, c => beast(c, 'low long stub muzzle')], RABBIT: [W, c => beast(c, 'low long stub muzzle', P)], GOAT: [W, c => beast(c, 'goat snout stub beard')],
    SHEEP: [W, c => beast(c, 'wool stub muzzle', T)], EWE: ['#efe0c4', c => beast(c, 'wool stub muzzle flop', T)], LAMB: ['#fffaf0', c => beast(c, 'low wool stub muzzle', P)], RAM: ['#e8d9b8', c => beast(c, 'wool stub muzzle ram', T)], PIG: [P, c => beast(c, 'pig up curl')], HOG: ['#cf9078', c => beast(c, 'pig flop curl spots', K)],
    BOAR: [N, c => beast(c, 'pig tusk up thin')], COW: [W, c => beast(c, 'bull tuft muzzle spots udder', N)], CALF: [T, c => beast(c, 'low round tuft muzzle')], OX: [N, c => beast(c, 'bull tuft muzzle', T)], BULL: [K, c => beast(c, 'bull tuft muzzle', P)],
    HORSE: [N, c => beast(c, 'neck horse up hair crest')], MARE: [W, c => beast(c, 'neck horse up hair crest')], FOAL: [T, c => beast(c, 'horse up hair')], PONY: [E, c => beast(c, 'neck horse up hair crest spots')], MULE: [K, c => beast(c, 'neck horse long tuft')], DONKEY: [E, c => beast(c, 'neck horse long tuft')],
    CAMEL: [T, c => beast(c, 'neck hump snout round tuft')], DEER: [O, c => beast(c, 'neck snout up stub spots')], DOE: [T, c => beast(c, 'neck snout up stub')], STAG: [N, c => beast(c, 'neck snout antler stub')], HART: [O, c => beast(c, 'neck snout antler stub spots')],
    MONKEY: [N, c => beast(c, 'round thin muzzle', T)], APE: [K, c => beast(c, 'round muzzle', T)], MOLE: [K, c => beast(c, 'low snout stub')], BADGER: [K, c => beast(c, 'low round stub snout mask')], OTTER: [N, c => beast(c, 'low round bush whisk')], WEASEL: [O, c => beast(c, 'low round bush snout')],
    STOAT: [W, c => beast(c, 'low round bush snout')], HEDGEHOG: [T, c => beast(c, 'low quills snout')], SQUIRREL: [R, c => beast(c, 'low up big whisk')], ELEPHANT: [E, c => beast(c, 'trunk flap thin')], UNICORN: [W, c => beast(c, 'neck horse up uni hair crest')],
    SEAL: [K, c => p('M6 92q0-14 14-10 20 4 32-18 2-34 22-34 18 2 16 20-2 40-44 42z', c) + p('M52 82l-8 12h20z', c) + dot(78, 42, 2.6) + dot(89, 47, 3) + l('M84 52l10 3M84 54l8 7', INK, 1.5)],
    SNAKE: [G, c => rope('M14 88h46q20-2 14-16-6-10-26-8-22 0-18-14 4-12 26-8', c, 10) + o(64, 43, 11, 8, c) + dot(67, 41, 2.2) + l('M75 44h10l5-4M85 44l5 4', R, 2)], ADDER: [N, c => rope('M10 88h52q16-4 10-16-8-8-28-6-18-2-14-16 6-10 24-6', c, 10) + l('M14 88h46', K, 3) + o(62, 44, 11, 8, c) + dot(65, 42, 2.2) + l('M73 45h10l5-4M83 45l5 4', R, 2)],
    FROG: [G, c => o(28, 78, 16, 13, c) + p('M18 92q0-34 34-38 30-2 32 18-4 20-34 20z', c) + o(58, 50, 8, 9, c) + o(76, 50, 8, 9, c) + dot(60, 48, 3) + dot(78, 48, 3) + l('M56 70q14 8 26-2M20 93h16M56 93h18')], TOAD: [N, c => o(26, 80, 16, 12, c) + p('M14 92q0-36 38-38 32 0 34 20-4 18-34 18z', c) + o(58, 54, 7, 7, c) + o(76, 54, 7, 7, c) + dot(59, 53, 2.6) + dot(77, 53, 2.6) + l('M54 72q16 6 30-2M18 93h16M56 93h18') + dot(36, 68, 3) + dot(28, 78, 2.4) + dot(44, 78, 3)],
    NEWT: [O, c => l('M34 80l-8 13M40 82l4 11M58 80l-2 13M62 78l10 14', INK, 4) + p('M4 88q16-2 26-14 20-10 34-6 8-10 22-4 10 8 0 16-10 6-22 4-22 8-36 0-10 6-24 4z', c) + dot(84, 68, 2.4)], BAT: [K, c => p('M44 50Q30 22 4 30q12 8 8 24 10-4 16 6 8-4 16 6zM56 50q14-28 40-20-12 8-8 24-10-4-16 6-8-4-16 6z', c) + o(50, 56, 11, 16, c) + p('M40 44l1-16 8 9 3 0 8-9 1 16z', c) + dot(46, 48, 2, Y) + dot(54, 48, 2, Y)],

    HEN: [N, c => bird(c, 'comb')], DUCK: [W, c => bird(c, 'bill neck', E, O)], GOOSE: [E, c => bird(c, 'bill neck', W, O)], SWAN: ['#fffaf0', c => bird(c, 'neck bill', W, O)], CHICK: ['#f3cf55', c => at(14, 24, 0.75, bird(c, '', c, O))], CROW: [K, c => bird(c, '', '#3f3634', E)], RAVEN: ['#47454f', c => bird(c, 'hook', '#332f38', E)],
    OWL: [N, c => bird(c, 'owl horned', T)], HAWK: [T, c => bird(c, 'hook', N)], EAGLE: [N, c => bird(c, 'hook horned', K)], ROBIN: [N, c => bird(c, 'breast', N, K)], WREN: [T, c => at(10, 19, 0.8, bird(c, 'cock', N, K))], LARK: [T, c => bird(c, 'horned', N, K)], DOVE: [W, c => bird(c, '', E, P)],
    CRANE: [E, c => bird(c, 'tall neck lance', K, R)], STORK: [W, c => bird(c, 'tall neck lance', K, R)], HERON: [B, c => bird(c, 'tall neck lance', E)], GULL: [W, c => bird(c, 'hook', E)], PARROT: [R, c => bird(c, 'hook cock', G, K)], MAGPIE: [K, c => bird(c, 'pied', B, K)], PEACOCK: [B, c => bird(c, 'fan neck', T, K)],
    FISH: [O, c => fish(c, '', Y)], EEL: [K, c => fish(c, 'eel')], TROUT: [T, c => fish(c, 'long spots', N)], CARP: [Y, c => fish(c, '', O)], COD: [E, c => fish(c, 'long')], PIKE: [G, c => fish(c, 'long', L)], SHARK: [E, c => fish(c, 'long shark')], WHALE: [B, c => fish(c, 'whale')],
    CRAB: [R, c => l('M26 74L10 92M36 80l-8 13M64 80l8 13M74 74l16 18', INK, 4) + p('M24 60Q4 54 10 32q6 8 12 4 4-10-2-14 20 6 14 34zM76 60q20-6 14-28-6 8-12 4-4-10 2-14-20 6-14 34z', c) + o(50, 68, 30, 18, c) + l('M42 54v-10M58 54v-10') + dot(42, 42, 4) + dot(58, 42, 4)],
    BEE: [Y, c => bug(c, 'wings stripes')], WASP: [Y, c => bug(c, 'wings stripes waist')], FLY: [K, c => bug(c, 'wings legs')], GNAT: [E, c => at(20, 24, 0.7, bug(c, 'wings legs waist'))], MOTH: [T, c => bug(c, 'wings', T)], ANT: [K, c => bug(c, 'legs waist')], BEETLE: [B, c => bug(c, 'legs shell')],
    SPIDER: [K, c => l('M50 4v40') + l('M40 56Q20 36 10 64M38 64Q20 56 14 84M60 56q20-20 30 8M62 64q18-8 24 20M44 74q-14 2-14 20M56 74q14 2 14 20') + o(50, 58, 18, 17, c) + o(50, 76, 9, 8, c) + dot(47, 77, 1.8, W) + dot(53, 77, 1.8, W)], WORM: [P, c => rope('M10 90q14 2 18-14t18-6 16 14 18-20', c, 9) + dot(81, 62, 2)],
    SNAIL: [T, c => l('M78 66l4-18M86 68l8-15') + dot(82, 47, 3) + dot(95, 52, 3) + p('M8 93q30-4 56-6 8-20 18-22 12 2 9 16-6 12-20 12z', c) + o(42, 64, 25, 24, O) + l('M42 88q-22-4-18-26 8-18 26-12 14 8 6 22-10 10-18 0-2-10 8-10')], SLUG: [K, c => l('M78 70l4-18M86 72l8-15') + p('M6 93q10-22 40-20 20 2 32-8 14 0 13 14-4 14-20 14z', c)],

    MAN: [N, c => person(c, 'cap', '', { trim: G })], KING: [R, c => person(c, 'crown', '', { beard: N })], QUEEN: [B, c => person(c, 'tiara', '')], PRINCE: [G, c => person(c, 'crown', '')], PRINCESS: [P, c => person(c, 'tiara', A.ROSE[1](R), { hair: Y })], LORD: [V, c => person(c, 'feather', A.RING[1](Y))], LADY: [Y, c => person(c, 'veil', '', { trim: R })],
    BOY: [B, c => person(c, 'cap', A.KITE[1](R), { small: true })], GIRL: [R, c => person(c, 'hair', A.DAISY[1](W), { small: true })], MONK: [N, c => person(c, 'bald', A.BOOK[1](R), { trim: T })], NUN: [K, c => person(c, 'veil', '', { trim: K })], PRIEST: [K, c => person(c, 'cap', A.BOOK[1](B), { trim: W })], ABBOT: [W, c => person(c, 'mitre', shaft)], SAINT: [B, c => person(c, 'halo', A.LILY[1](W))],
    HERMIT: [E, c => person(c, 'hood', A.LANTERN[1](Y), { beard: W })], KNIGHT: [E, c => person(c, 'helm', sword(W), { trim: R })], HERO: [Y, c => person(c, 'hair', sword(W), { trim: R })], GUARD: [R, c => person(c, 'helm', spear)], THIEF: [K, c => person(c, 'hood', gold(Y))], ROBBER: [G, c => person(c, 'hood', sword(E), { beard: K })], PIRATE: [W, c => person(c, 'scarf', sword(Y), { trim: R, beard: K })],
    WITCH: [V, c => person(c, 'pointed', A.BROOM[1](T), { hair: E })], COOK: [W, c => person(c, 'chef', A.POT[1](K), { trim: R })], BAKER: [T, c => person(c, 'chef', A.BREAD[1](O))], SMITH: [N, c => person(c, 'bald', A.HAMMER[1](E), { beard: K, trim: K })], MASON: [E, c => person(c, 'cap', A.BRICK[1](R))], MINER: [K, c => person(c, 'cap', A.LAMP[1](Y), { beard: E })],
    FARMER: [G, c => person(c, 'brim', A.WHEAT[1](Y))], TAILOR: [V, c => person(c, 'cap', A.COAT[1](B), { trim: P })], BUILDER: [O, c => person(c, 'brim', A.SAW[1](E), { trim: N })], HUNTER: [G, c => person(c, 'feather', bow)], ARCHER: [R, c => person(c, 'hood', bow)], BARD: [B, c => person(c, 'feather', A.LUTE[1](O))], FOOL: [Y, c => person(c, 'fool', A.DRUM[1](B), { trim: R })],

    DRAGON: [G, c => p('M44 52Q34 12 6 16q12 10 6 26 12-2 16 10 8-2 16 12z', R) + p('M24 74Q2 80 4 92q10-8 24-6z', c) + many([32, 54], x => b(x, 74, 10, 20, c)) + p('M16 74q4-22 30-22 10-2 14-16 2-16 20-16l16 10q0 8-10 8l-8 0q-2 44-30 46-32 4-32-10z', c) + p('M62 34l-8-6 9-3-4-9 12 4z', R) + dot(78, 26, 2.5) + l('M86 37l2-4 3 4', INK, 2) + p('M94 34q6-6 4 3 8 2 1 7-7-2-5-10z', O) + l('M44 76q14-2 20-20', Y, 4)],
    GIANT: [B, c => ogre('#eec39a', c)], OGRE: [L, c => ogre(c, N, true)], TROLL: [E, c => ogre(c, G, true)], GRIFFIN: [Y, c => p('M44 52Q40 14 12 14q8 10 2 22 12 0 14 12 8 0 12 10z', W) + beast(c, 'up tuft') + p('M84 42q16 0 12 14-4-7-13-5z', O)], DEMON: [V, c => devil(c, true)], DEVIL: [R, c => devil(c, true)], IMP: [R, c => at(14, 24, 0.75, devil(c, false))],
    GHOST: ['#fffdf4', c => p('M22 92V42q2-30 28-32 26 2 28 32v50l-10-10-9 10-9-10-9 10-9-10z', c) + o(41, 40, 4, 6, K) + o(59, 40, 4, 6, K) + o(50, 56, 5, 7, K)],

    SEED: [N, c => seedy(c, 'M50 54q22 18 14 32-14 12-28 0-8-14 14-32z')], BEAN: [G, c => seedy(c, 'M28 90q-16-20 2-34 12-6 18 4 6 8 18 4 16-2 18 12-2 18-24 18-20 2-32-4z')], NUT: [N, c => p('M50 46q26 4 24 24-6 22-24 24-18-2-24-24-2-20 24-24z', c) + p('M24 66q0-22 26-22t26 22q-26 8-52 0z', T)], ACORN: [T, c => p('M30 62h40q0 26-20 32-20-6-20-32z', c) + p('M24 62q2-18 26-18t26 18q-26 8-52 0z', N) + l('M50 44V32', INK, 5)],
    FLOWER: [P, c => petals(c, 5, 9, 12)], ROSE: [R, c => leaves + o(50, 32, 22, 21, c) + l('M50 22q12 2 10 14-8 8-18 0-4-18 12-20M34 34q6 16 24 12')], LILY: [W, c => petals(c, 6, 6, 16, Y, 14)], DAISY: [W, c => petals(c, 10, 4.5, 13)], TULIP: [R, c => leaves + p('M30 16l10 8 10-14 10 14 10-8q6 32-20 34-26-2-20-34z', c)], THISTLE: [V, c => leaves + p('M32 8l8 10 4-14 6 12 7-12 3 14 8-10-4 28H36z', c) + o(50, 38, 15, 11, G)],
    GRASS: [G, c => p('M10 94q2-30-4-46 14 16 16 40 2-40 12-60 2 30 4 58 6-44 18-66-2 36-2 64 8-26 20-44-6 24-8 46 8-16 22-22-10 14-12 30z', c)], HAY: [Y, c => p('M10 94q-2-40 38-62 42 20 42 62z', c) + l('M26 88l10-20M42 90l4-24M60 88l-6-26M74 86l-8-16M48 52l4-14')], WEED: [L, c => l('M50 94Q48 60 54 28', stem, 4) + p('M50 88q-28 2-34-20 24 0 34 20zM50 76q26-2 34-24-28 2-34 24zM51 58q-22-2-26-20 20 2 26 20zM53 42q0-22 14-28 4 18-14 28z', c)],
    CLOVER: [G, c => l('M50 94V54', stem, 4) + o(36, 42, 16, 15, c) + o(64, 42, 16, 15, c) + o(50, 24, 16, 15, c) + l('M50 52V30M50 50L36 42M50 50l14-8', L, 2)], HERB: [G, c => l('M50 94V20M50 74L30 58M50 74l20-16M50 52L34 38M50 52l16-14', stem, 3) + many([[30, 56], [70, 56], [34, 36], [66, 36], [50, 18], [40, 70], [60, 70]], ([x, y]) => o(x, y, 8, 7, c))], REED: [N, c => l('M36 94V30M52 94V18M66 94V36', stem, 4) + b(31, 20, 10, 30, c, 5) + b(47, 6, 10, 32, c, 5) + b(61, 28, 10, 28, c, 5) + p('M44 94Q30 70 14 62q20 4 34 32z', G)],
    LEAF: [O, c => p('M20 90q-10-50 26-66 20-8 38-10-2 44-24 62-18 12-40 14z', c) + l('M12 94q24-36 52-60M34 68l2-22M46 54l18 2')], FERN: [G, c => l('M30 94q4-50 44-78', stem, 4) + many([0, 1, 2, 3, 4], i => at(33 + i * 7.5, 78 - i * 14, 1, o(-12, -4, 12 - i, 4.5, c) + o(13, 5, 13 - i, 4.5, c), 20))], IVY: [G, c => l('M30 94q30-16 12-40t24-50', N, 4) + many([[28, 74], [56, 60], [32, 38], [66, 26]], ([x, y]) => at(x, y, 1, p('M0 12L-12 6l4-6-7-9 11 0L0-14 5-9l10 0-6 9 5 6z', c)))],
    VINE: [G, c => l('M20 94q50-20 20-44t40-44', stem, 5) + l('M44 66q20 0 16-12-8-6-8 4', stem, 2.5) + many([[30, 70], [56, 40], [34, 36], [72, 20]], ([x, y]) => o(x, y, 11, 9, c)) + many([[60, 64], [68, 64], [64, 72], [72, 72], [68, 80]], ([x, y]) => o(x, y, 5, 5, V))], THORN: [N, c => rope('M8 86q30 6 42-26T92 26', c, 4) + p('M24 84l-4-18 12 15zM44 70l-14-10 18 1zM58 46l-4-18 13 11zM72 34l8 16 4-20z', c)],
    CABBAGE: [L, c => p('M10 70q-6-30 22-36 18-16 36 0 28 6 22 36-8 24-40 24T10 70z', c) + o(50, 64, 22, 22, '#c3d48c') + l('M50 86V50M50 66l-12-10M50 66l12-10')], LEEK: [W, c => p('M44 54Q26 30 30 4l14 20L52 2l6 22L72 6q0 26-14 48z', G) + p('M43 50h16l2 36q-10 6-20 0z', c) + l('M44 90l-4 5M50 91v5M57 90l4 5', INK, 1.5)], CARROT: [O, c => p('M50 42Q34 20 36 8l12 16L52 4l6 20L70 10q0 20-16 32z', G) + p('M32 44q20-10 38 0-4 34-20 51-14-17-18-51z', c) + l('M38 56h10M54 66h9M42 74h8')], TURNIP: [W, c => p('M50 42Q34 20 36 8l12 16L52 4l6 20L70 10q0 20-16 32z', G) + p('M50 95q-4-8-16-14-20-12-10-30 10-12 26-10 18-2 26 10 10 18-10 30-12 6-16 14z', c) + p('M22 58q0-18 28-17 28-1 28 17-28 8-56 0z', V)],
    ONION: [T, c => p('M50 12q4 24 22 34 18 16 6 36-10 12-28 12t-28-12q-12-20 6-36 18-10 22-34z', c) + l('M50 30q-16 30-6 62M50 30q16 30 6 62')], PEA: [G, c => p('M8 62q40 26 84-14-4 42-44 42Q16 88 8 62z', c) + many([34, 50, 66], x => o(x, 76 - (x - 34) / 5, 8, 8, L))], MUSHROOM: [R, c => p('M40 54h20l4 36q-14 8-28 0z', W) + p('M10 56q4-42 40-42t40 42q-40 12-80 0z', c) + o(34, 38, 6, 5, W) + o(58, 30, 7, 6, W) + o(70, 48, 5, 4, W)],
    WHEAT: [Y, c => ear(c, true)], BARLEY: ['#d8bd6a', c => ear(c, true)], RYE: [T, c => ear(c, false)], OAT: ['#e9d6a0', c => l('M50 94V14M50 60L28 46M50 60l22-14M50 42L32 26M50 42l18-16', '#b58a3a', 3) + many([[28, 52], [72, 52], [32, 32], [68, 32], [50, 14]], ([x, y]) => o(x, y, 6, 10, c))], CORN: [Y, c => o(50, 46, 17, 38, c) + l('M42 16v56M50 10v64M58 16v56M34 34h32M33 46h34M34 58h32', N, 1.5) + p('M50 94Q20 84 24 40q20 18 26 54 6-36 26-54 4 44-26 54z', G)],
    APPLE: [R, c => fruit(c, 'M50 38q30-14 34 16 0 34-26 40-8-4-16 0-26-6-26-40 4-30 34-16z')], PEAR: [L, c => fruit(c, 'M50 28q16 0 16 18 16 12 14 28-6 20-30 20T20 74q-2-16 14-28 0-18 16-18z')], PLUM: [V, c => fruit(c, 'M50 36q28-4 30 26 0 30-30 32-30-2-30-32 2-30 30-26z') + l('M50 38q-10 24 0 54')], FIG: [V, c => p('M50 20q6 18 22 32 16 42-22 42T28 52q16-14 22-32z', c) + l('M50 30q-12 30-6 60M50 30q12 30 6 60')],
    BERRY: [B, c => p('M34 34q16-24 34 0-18 10-34 0z', G) + o(36, 56, 17, 17, c) + o(64, 56, 17, 17, c) + o(50, 76, 18, 17, c) + dot(31, 50, 3, W) + dot(59, 50, 3, W) + dot(45, 70, 3, W)], GRAPE: [V, c => l('M50 30V12h10', N, 4) + p('M50 24q-26-12-28 8 16 10 28-8z', G) + many([[32, 40], [50, 38], [68, 40], [40, 54], [59, 54], [50, 68], [36, 66], [64, 66], [50, 84]], ([x, y]) => o(x, y, 10, 10, c))],
    TREE: [G, c => tree(round(c))], OAK: ['#7f9a45', c => tree(round(c) + many([[34, 40], [60, 32], [70, 50]], ([x, y]) => o(x, y, 3.5, 5, N)))], ELM: [L, c => tree(p('M50 4q36 10 30 42-6 24-30 22-24 2-30-22Q14 14 50 4z', c))], PINE: ['#4f7a4a', c => p('M44 74h12v20H44z', N) + fir(c)], FIR: ['#3f6b52', c => p('M44 74h12v20H44z', N) + fir(c) + l('M38 44q12 6 24 0M32 66q18 8 36 0', W, 2.5)], YEW: ['#56704a', c => tree(p('M50 2q22 30 24 62-24 10-48 0Q28 32 50 2z', c) + many([[42, 40], [58, 52], [48, 22]], ([x, y]) => dot(x, y, 3.5, R)))],
    PALM: [G, c => p('M44 94q0-36 8-60l8 2q-8 24-4 58z', N) + p('M54 34Q30 12 8 36q24-8 46-2zM54 34Q40 4 18 6q24 6 36 28zM54 34Q66 2 90 10 64 14 54 34zM54 34q28-12 40 14-18-16-40-14z', c) + o(50, 40, 5, 5, N) + o(60, 41, 5, 5, N)], WILLOW: [L, c => tree(p('M14 76Q8 20 50 12q42 8 36 64l-8-22-4 26-8-28-6 24-9-26-9 26-7-24-8 28-5-26z', c))],

    BREAD: [O, c => p('M10 78Q8 50 50 48t40 30q-2 14-14 14H24Q12 92 10 78z', c) + l('M32 58l8 14M48 54l8 16M64 56l7 13', W, 4)], LOAF: [T, c => p('M16 92V58q-10-16 12-22h44q22 6 12 22v34z', c) + l('M30 50h40')], BUN: [O, c => p('M12 80q0-36 38-36t38 36q-4 14-38 14T12 80z', c) + l('M50 50v26M36 62h28', W, 5)], CAKE: [P, c => b(14, 62, 72, 32, T) + b(24, 36, 52, 28, c) + l('M14 64q9 12 18 0 9 12 18 0 9 12 18 0 9 12 18 0', W, 5) + o(50, 30, 7, 7, R)],
    PIE: [O, c => p('M12 66h76l-8 28H20z', E) + p('M8 66q6-26 42-26t42 26z', c) + l('M38 50l6 10M50 47v12M62 50l-6 10') + l('M44 32q-6-6 0-12M58 32q-6-6 0-12', E, 2)], TART: [Y, c => p('M10 64l8 30h64l8-30z', T) + o(50, 62, 41, 13, c) + many([[32, 60], [50, 56], [68, 60], [42, 67], [60, 67]], ([x, y]) => o(x, y, 6, 5, R))], CHEESE: [Y, c => p('M8 62l60-30q24 8 24 30z', c) + b(8, 62, 84, 32, c) + o(28, 78, 7, 7, N) + o(54, 74, 5, 5, N) + o(74, 82, 6, 6, N)], HAM: [P, c => p('M58 32q34 6 32 34-6 26-34 26-30-2-30-28 4-26 32-32z', c) + o(62, 62, 13, 13, W) + rope('M34 46L16 30', W, 6) + o(13, 31, 6, 6, W) + o(18, 24, 6, 6, W)],
    EGG: [W, c => p('M50 34q26 14 24 40-4 20-24 20T26 74q-2-26 24-40z', c)], SOUP: [O, c => p('M10 58h80q-4 34-40 34T10 58z', N) + o(50, 58, 40, 11, c) + l('M38 42q-8-8 0-18M56 42q-8-8 0-18', E, 3)], HONEY: [Y, c => p('M26 40h48q14 26 4 50-28 8-56 0-10-24 4-50z', c) + b(24, 30, 52, 12, T) + l('M36 58l8-5 8 5v10l-8 5-8-5zM52 58l8-5 8 5v10l-8 5-8-5z')], JAM: [R, c => b(24, 40, 52, 54, c, 8) + p('M18 42q6-20 32-20t32 20q-32 8-64 0z', W) + b(34, 58, 32, 20, W)],
    MEAT: [R, c => p('M16 70q-6-34 34-38 40 2 38 30-8 32-38 30-28-2-34-22z', c) + o(56, 58, 9, 9, W) + l('M26 70q4 12 20 14', W, 4)], BONE: [W, c => p('M26 56q-14-6-8-16 10-6 14 4l38 26q14-4 14 6 0 10-12 8-4 8-12 2-4-6 2-10L28 54q-8 10-14 2z', c)], MILK: ['#fffdf4', c => p('M34 34h32v14l10 10v36H24V58l10-10z', T) + p('M26 66h48v26H26z', c) + b(31, 26, 38, 10, N)], FLOUR: [W, c => p('M24 92q-10-28 8-48l-6-14h48l-6 14q18 20 8 48z', T) + p('M28 32q22-20 44 0-22 10-44 0z', c)], SALT: [W, c => p('M14 92q16-44 36-44t36 44z', c) + dot(40, 76, 2) + dot(56, 66, 2) + dot(62, 84, 2) + dot(34, 86, 2)],
    ALE: [Y, c => b(24, 42, 42, 52, c, 4) + l('M66 52h14v28H66', INK, 5) + p('M20 46q0-12 12-10 4-10 14-4 14-4 14 6 12 0 10 10z', W) + l('M36 56v30M50 56v30', N, 2.5)], WINE: [R, c => p('M28 14h44q4 38-22 42-26-4-22-42z', c) + l('M50 56v34M32 93h36', INK, 5)],

    SUN: [Y, c => many([0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330], a => at(50, 50, 1, p('M-6-28L0-46l6 18z', a % 60 ? O : c), a)) + o(50, 50, 28, 28, c) + dot(41, 46, 2.6) + dot(59, 46, 2.6) + l('M40 58q10 8 20 0M50 48v6')], MOON: ['#f3e3ae', c => p('M62 8Q20 14 20 50t42 42Q36 74 38 48 40 24 62 8z', c) + dot(35, 42, 2.6) + l('M28 62q6 4 11 0')], STAR: [Y, c => p('M50 8l11 28 30 2-23 19 8 30-26-17-26 17 8-30L9 38l30-2z', c)], RAIN: [E, c => cloud(c, -10) + l('M24 62l-6 16M42 60l-8 24M60 62l-6 16M78 60l-8 24', B, 4)], CLOUD: [W, c => cloud(c, 8)],
    FOG: [E, c => l('M10 40h60M26 54h66M8 68h70M24 82h56', INK, 10) + l('M10 40h60M26 54h66M8 68h70M24 82h56', c, 6)], MIST: [W, c => l('M14 46q12-10 24 0t24 0 24 0M8 62q12-10 24 0t24 0 24 0M18 78q12-10 24 0t24 0 24 0', INK, 9) + l('M14 46q12-10 24 0t24 0 24 0M8 62q12-10 24 0t24 0 24 0M18 78q12-10 24 0t24 0 24 0', c, 5)], DEW: [B, c => p('M8 84Q40 40 92 50 70 90 8 84z', G) + o(42, 70, 9, 9, c) + o(64, 62, 7, 7, c) + o(26, 79, 5, 5, c)], SMOKE: [E, c => p('M44 94q-20-16-4-30-18-10-6-26 4-22 24-20 22 2 20 20-2 14-14 16 8 20-8 40z', c) + l('M50 34q10 0 8 10-8 6-12-2')],
    RAINBOW: [R, c => many([[42, c], [35, O], [28, Y], [21, G], [14, B], [7, V]], ([r, fill]) => `<path d="M${50 - r} 90a${r} ${r * 1.5} 0 0 1 ${2 * r} 0" fill="none" stroke="${fill}" stroke-width="7"/>`) + l('M4 90a46 66 0 0 1 92 0M47 90q3-8 6 0')], WIND: [B, c => gust(c)], GALE: [E, c => gust(c)], STORM: [K, c => cloud(c, -12) + p('M48 48L30 74h14l-8 22 30-32H50l10-16z', Y) + l('M22 58l-6 16M80 56l-8 18', B, 4)], FROST: [B, c => l('M50 10v84M14 30l72 44M86 30L14 74M50 24l-9-9M50 24l9-9M50 80l-9 9M50 80l9 9M26 38l-12 2M26 38l-2-12M74 38l12 2M74 38l2-12M26 66l-12-2M26 66l-2 12M74 66l12-2M74 66l2 12', c, 5)],
    SNOW: [W, c => cloud(c, -14) + many([[22, 64], [44, 74], [66, 62], [30, 88], [58, 90], [80, 82]], ([x, y]) => o(x, y, 5, 5, c))], HAIL: [E, c => cloud(c, -14) + many([[24, 64], [46, 72], [70, 64], [36, 88], [62, 88]], ([x, y]) => p(`M${x - 6} ${y}l6-7 7 6-5 8z`, W))], ICE: ['#c5dde6', c => p('M14 44l20-16h52v44L68 92H14z', c) + l('M14 44h54v48M68 44l18-16') + l('M24 56l10 12M46 54l8 10', W, 3)],
    SEA: [B, c => wet(c, 'M2 94V54q10-16 20 0 10-16 20 0 10-16 20 0 10-16 20 0 8-12 16-4v44z')], LAKE: [B, c => wet(c, 'M4 76q4-22 46-22t46 22q-4 18-46 18T4 76z', l('M78 62V36M86 64V42', G, 4))], POND: ['#6d9a9c', c => wet(c, 'M8 78q4-18 42-18t42 18q-4 16-42 16T8 78z', o(66, 72, 9, 4, G) + o(30, 70, 7, 3.5, G))], POOL: [B, c => wet(c, 'M12 66h76l8 28H4z')], PUDDLE: [B, c => p('M10 82q-4-12 16-12 8-10 26-4 16-8 24 4 18 2 14 14-8 10-40 10T10 82z', c) + l('M30 80q8-5 16 0M56 84q7-5 14 0', W)], RIVER: [B, c => p('M40 6q24 22 0 38T56 94h36Q56 70 72 46T62 6z', c) + l('M54 20q6 14-2 24M58 62q0 14 12 26', W)], STREAM: ['#7fa9c4', c => p('M6 40q22-14 44 4t44 2v28q-24 14-44-2T6 68z', c) + l('M12 54q18-12 36 2t40 2', W)],
    WELL: [E, c => l('M22 56V20M78 56V20', N, 6) + p('M12 24L50 4l38 20z', R) + b(16, 56, 68, 38, c) + l('M16 68h68M16 80h68M34 56v12M60 56v12M48 68v12M72 68v12') + l('M50 20v22') + b(42, 40, 16, 14, N)], WATER: [B, c => p('M26 24h48l-7 70H33z', W) + p('M29 46h42l-5 46H34z', c)], WAVE: [B, c => p('M2 94q2-64 50-68 36 4 34 28-4 14-18 10 8-6 2-14-18-10-24 14 2 20 52 30z', c) + l('M14 84q6-36 34-42', W, 3)], TEAR: [B, c => p('M50 22q26 34 22 52-6 20-22 20T28 74q-4-18 22-52z', c) + l('M40 72q2 10 10 12', W, 3)],
    FIRE: [R, c => p('M10 92l8-10 72 4-4 8zM12 84l6-6 74 10-2 6z', N) + at(4, 0, 0.92, flame(c))], FLAME: [O, c => flame(c)], TORCH: [O, c => p('M42 50h16l-4 44h-8z', N) + at(18, -8, 0.64, flame(c))], LAMP: [Y, c => p('M10 74q0-16 24-16h26q14-2 30-14 0 20-20 32-10 18-36 18-22-2-24-20z', c) + l('M12 66q-12-12 6-12') + p('M90 42q-8-10 2-22 8 12-2 22z', O)], CANDLE: [W, c => b(38, 40, 24, 48, c) + b(24, 86, 52, 8, Y) + l('M50 40v-8') + p('M50 32q-12-10 0-28 12 18 0 28z', O)], LANTERN: [Y, c => l('M34 24q16-26 32 0', INK, 3) + p('M26 34l24-14 24 14z', K) + b(30, 34, 40, 50, c) + b(24, 84, 52, 10, K) + p('M50 76q-12-8 0-28 12 20 0 28z', O) + l('M30 34v50M70 34v50')],
    ASH: [E, c => p('M8 94q16-34 40-34 30 2 44 34z', c) + dot(40, 78, 2.5) + dot(56, 70, 2.5) + dot(64, 86, 3) + dot(28, 88, 2) + l('M48 52q-6-8 0-16t0-14', E, 3)], COAL: [K, c => p('M8 92l8-26 20-6 8-20 24 2 8 20 16 10 2 20z', c) + l('M36 60l10 14 30-12M46 74l-6 18', E)], RUST: [O, c => p('M14 92q-6-20 14-26 2-18 22-14 16-10 22 10 20 4 14 30z', c) + dot(34, 76, 3, N) + dot(52, 66, 3, N) + dot(66, 82, 4, N)], LOG: [N, c => b(8, 56, 76, 36, c, 16) + o(78, 74, 13, 18, T) + o(78, 74, 6, 9, T) + l('M20 68h30M28 80h28')], WOOD: [N, c => b(6, 76, 78, 17, c, 8) + b(16, 60, 78, 17, c, 8) + b(10, 44, 76, 17, c, 8) + o(82, 84, 5, 8, T) + o(90, 68, 5, 8, T) + o(83, 52, 5, 8, T)], STICK: [N, c => rope('M14 90L82 18M52 50l4-24M38 64l26 2', c, 5)],
    STONE: [E, c => p('M10 92q-6-24 18-34 30-14 50 6 18 14 12 28z', c) + l('M32 68q10-8 22-4')], ROCK: [E, c => p('M6 93l8-34 20-26 28-2 22 22 12 40z', c) + l('M34 33l8 24-14 20M42 57l26 6')], BRICK: [R, c => p('M10 56l14-14h66v32L76 90H10z', c) + l('M10 56h66v34M76 56l14-14')],
    AXE: [E, c => shaft + p('M54 14Q76 4 88 8 78 32 88 54 70 50 54 42z', c)], SAW: [E, c => p('M30 30l64 30-4 12-6 2-5-6-7 2-4-7-7 2-4-7-7 2-4-7-7 2z', c) + p('M8 18h22l6 30H14q-10-16-6-30zM15 26l3 14h9l-3-14z', N)], HAMMER: [E, c => shaft + b(22, 8, 56, 24, c, 4)], KEY: [Y, c => b(44, 38, 10, 56, c) + b(54, 72, 16, 8, c) + b(54, 84, 20, 8, c) + o(49, 24, 20, 20, c) + o(49, 24, 9, 9, W)], BROOM: [T, c => b(46, 4, 8, 56, N) + p('M38 56h24l12 38H26z', c) + l('M36 66h28', R, 4) + l('M40 76l-4 16M50 76v16M60 76l4 16')],
    NET: [N, c => p('M18 30q32-20 64 0-2 50-32 62Q20 80 18 30z', W) + l('M30 24q-4 40 20 68M50 20v72M70 24q4 40-20 68M19 46q30 12 62 0M26 66q24 10 48 0', c, 2.5) + o(50, 28, 33, 11, 'none')], TRAP: [E, c => p('M6 84q0-44 44-44t44 44l-9-9-7 9-9-9-7 9-12-9-12 9-7-9-9 9-7-9z', c) + b(6, 84, 88, 9, N)], CAGE: [Y, c => l('M50 14V4') + p('M18 88V46q2-32 32-32t32 32v42z', W) + l('M30 24v64M42 16v72M58 16v72M70 24v64M18 50h64', c, 3) + b(12, 86, 76, 8, c)], WEB: [E, c => l('M50 6v88M6 50h88M19 19l62 62M81 19L19 81', c, 3) + l('M50 22l20 8 8 20-8 20-20 8-20-8-8-20 8-20zM50 36l10 4 4 10-4 10-10 4-10-4-4-10 4-10z')], NEST: [N, c => many([36, 52, 66], x => o(x, 58, 9, 12, W)) + p('M8 60q42 14 84 0-4 32-42 34T8 60z', c) + l('M18 72q30 10 64-4M26 84q24 4 46-6M4 62l12 6M96 62l-12 8', T, 2.5)],
    SWORD: [W, sword], IRON: [E, c => p('M8 92l10-22h50l10 22zM30 70l9-20h50l9 20 0 2-22 0z', c)], ORE: [N, c => p('M8 92l10-36 26-18 32 10 16 44z', c) + o(36, 62, 7, 6, E) + o(60, 58, 6, 6, E) + o(50, 78, 8, 6, E) + o(74, 78, 6, 5, E)], CHEST: [N, c => p('M8 54q0-26 20-26h44q20 0 20 26z', c) + b(8, 54, 84, 38, c) + l('M22 30v62M78 30v62', Y, 6) + b(42, 48, 16, 18, Y) + dot(50, 57, 3)],
    POT: [K, c => l('M18 46q32-50 64 0', INK, 4) + p('M12 46h76q8 44-22 46H34Q4 90 12 46z', c) + b(8, 40, 84, 10, c, 5)], JUG: [B, c => l('M70 40q22 0 18 20-4 14-18 14', INK, 5) + p('M34 14h32l-4 20q20 20 10 50-22 16-44 0-10-30 10-50z', c) + l('M30 58h40', W, 4)], CUP: [Y, c => p('M22 24h56q2 40-28 42-30-2-28-42z', c) + p('M46 66h8l2 18h14v10H30V84h14z', c)], BOWL: [T, c => p('M8 56h84q-6 34-34 36H42Q14 90 8 56z', c) + o(50, 56, 42, 10, N)], BOOK: [R, c => p('M16 14h60q8 0 8 8v60H24q-8 2-8 8z', c) + p('M16 90q0-8 8-8h60v12H24q-8 0-8-4z', W) + b(34, 30, 32, 26, Y) + l('M26 14v68')], SCROLL: [W, c => b(20, 18, 56, 70, c) + b(12, 10, 72, 14, T, 7) + b(12, 80, 72, 14, T, 7) + l('M30 36h36M30 48h36M30 60h24')], MAP: [T, c => p('M8 26l28-10 28 10 28-10v66L64 92 36 82 8 92z', c) + l('M36 16v66M64 26v66') + l('M18 74l10-14 14 6 12-22 16 4', R, 3) + l('M72 36l10 10M82 36L72 46', R, 4)], QUILL: [W, c => p('M84 4Q30 14 30 70l6 4Q84 60 84 4z', c) + l('M84 4Q44 40 20 94')],
    BELL: [Y, c => o(50, 86, 8, 8, N) + p('M50 10q26 4 26 40 0 20 12 32H12q12-12 12-32 0-36 26-40z', c) + l('M26 66h48') + o(50, 10, 6, 6, c)], HORN: [T, c => p('M4 32q10 34 46 28 20-4 24-26l22 32Q70 96 40 88 4 76 4 32z', c) + l('M24 62l-8 14M60 56l8 30', Y, 5)], DRUM: [R, c => b(14, 42, 72, 46, c, 4) + o(50, 42, 36, 12, W) + l('M14 50l18 38 18-34 18 34 18-38', Y, 3) + l('M28 8l18 30M78 8L58 36', N, 5)], HARP: [Y, c => l('M34 30v46M44 24v44M54 24v36M64 24v26', INK, 1.8) + p('M14 94V14q16-12 32 0t38-6l6 10q-26 18-46 8-18-6-20 2v52l58-58 8 6L30 94z', c)], LUTE: [O, c => b(54, -2, 9, 50, N) + p('M46 2l20-8 3 8-18 7z', N) + p('M52 32q34 24 20 50-20 20-44 4-12-32 24-54z', c) + o(52, 62, 9, 9, K) + l('M56 10L46 84M60 10l-8 76', W, 1.4)], KISS: [R, c => p('M50 88Q4 56 14 30q16-20 36 2 20-22 36-2 10 26-36 58z', c)],
    WOOL: [W, c => o(50, 62, 34, 31, c) + l('M22 50q30-10 52 24M30 36q36 4 48 30M18 68q24-6 44 24M78 84q16 10 18 2')], COAT: [B, c => p('M34 12h32l24 20-10 20-10-6v48H30V46l-10 6-10-20z', c) + l('M50 12v82') + dot(56, 40, 3, Y) + dot(56, 56, 3, Y) + dot(56, 72, 3, Y)], ROBE: [V, c => p('M36 8h28l28 44-14 8-8-10 10 44H20l10-44-8 10-14-8z', c) + l('M33 52h34', Y, 6) + l('M50 8v40')], HAT: [G, c => p('M6 78q44 20 88 0-6-12-22-12-2-42-22-42T28 66q-16 0-22 12z', c) + l('M28 64q22 8 44 0', R, 6)],
    KITE: [R, c => p('M56 4l28 30-24 36-30-34z', c) + l('M56 4l4 66M30 36l54-2') + l('M60 70q-20 6-24 14t-24 8', INK, 2) + p('M40 74l-10 2 6 8zM22 84l-8 2 5 7z', Y)], FLAG: [R, c => b(14, 6, 7, 88, N) + p('M21 12q18-8 34 0t34 0v42q-16 8-34 0t-34 0z', c) + o(54, 33, 9, 9, Y)], BOOT: [N, c => p('M30 10h32v44q26 4 28 22v10H30z', c) + b(28, 84, 64, 9, K) + l('M30 24h32', Y, 5)], SHOE: [R, c => p('M10 56q14 8 30-2 14 16 46 16 10 6 8 14H10z', c) + b(8, 82, 86, 9, N) + o(36, 60, 5, 5, Y)], ROPE: [T, c => many([0, 1, 2], i => rope(`M18 ${50 + i * 16}q32 20 64 0t-32-14-32 14`, c, 6)) + rope('M80 52q12-20 4-36', c, 6)], LADDER: [N, c => l('M36 26h28M34 42h32M33 58h34M32 74h36', INK, 7) + l('M36 26h28M34 42h32M33 58h34M32 74h36', T, 3) + p('M30 6h8l-4 88h-9zM62 6h8l5 88h-9z', c)],
    BED: [R, c => b(4, 36, 9, 58, N) + b(87, 52, 9, 42, N) + b(10, 64, 80, 16, N) + p('M30 52h58v20H30z', c) + b(14, 48, 24, 18, W, 7)], STOOL: [N, c => p('M28 56h10l-8 38h-9zM62 56h10l7 38h-9z', c) + b(16, 46, 68, 12, c, 5)], TABLE: [N, c => b(14, 50, 9, 44, c) + b(77, 50, 9, 44, c) + b(4, 40, 92, 12, c)], DOOR: [N, c => p('M20 94V36q30-50 60 0v58z', c) + l('M40 16v78M60 16v78M20 42h14M20 76h14') + o(70, 60, 4, 4, Y)], CART: [N, c => b(10, 42, 62, 26, c) + l('M72 60h24M24 42v26M40 42v26M56 42v26', INK, 3) + wheel(40, 74, 20, T)], WHEEL: [N, c => wheel(50, 54, 40, c) + l('M26 30l48 48M74 30L26 78')],
    CROWN: [Y, c => p('M12 84L6 34l22 18 22-34 22 34 22-18-6 50z', c) + o(50, 68, 7, 7, R) + o(28, 70, 5, 5, B) + o(72, 70, 5, 5, B)], RING: [Y, c => o(50, 64, 29, 29, c) + o(50, 64, 19, 19, W) + p('M36 26l8-12h12l8 12-14 16z', R)], GOLD: [Y, gold], COIN: [Y, c => o(50, 60, 33, 33, c) + o(50, 60, 24, 24, c) + p('M36 70l-3-18 9 6 8-12 8 12 9-6-3 18z', N)], GEM: [B, c => p('M8 46l20-24h44l20 24-42 48z', c) + l('M8 46h84M36 46l14 48 14-48-14-24z')], RUBY: [R, c => p('M26 22h48l18 28-18 42H26L8 50z', c) + l('M26 22l10 16h28l10-16M36 38L24 50l12 24h28l12-24-12-12M26 92l10-18M74 92L64 74')], PEARL: [W, c => p('M6 66q44 40 88 0-10 28-44 28T6 66z', P) + o(50, 62, 19, 19, c) + dot(43, 55, 4, '#fff')],
    OVEN: [R, c => b(66, 4, 16, 34, E) + p('M8 94V52q4-30 42-30t42 30v42z', c) + p('M28 94V70q22-24 44 0v24z', K) + p('M50 92q-18-6-4-24 2 8 8 4 12 14-4 20z', O) + l('M10 58h16M74 58h16M20 40h14M64 40h14')], MILL: [W, c => p('M32 94l6-54h24l6 54z', c) + p('M34 42q16-26 32 0z', R) + b(44, 74, 12, 20, N) + many([45, 135, 225, 315], a => at(50, 38, 1, b(-2, -40, 4, 40, N) + b(2, -40, 11, 28, T), a)) + dot(50, 38, 4)],
    HUT: [N, c => house(c, Y, 'M4 50Q30 14 50 8q20 6 46 42-46 10-92 0z')], BARN: [R, c => b(14, 42, 72, 52, c) + p('M6 46l14-24 30-14 30 14 14 24z', N) + b(32, 58, 36, 36, W) + l('M32 58l36 36M68 58L32 94')], TENT: [Y, c => l('M50 14V2') + p('M50 12L96 94H4z', c) + p('M50 30l16 64H34z', K) + p('M50 2l18 5-18 6z', R)], HOUSE: [W, c => b(66, 10, 11, 26, R) + house(c, R) + l('M16 70h26M58 70h26', N, 3)], INN: [T, c => house(c, N) + l('M84 48h12', INK, 4) + b(86, 50, 12, 16, Y)],
    TOWER: [E, c => tower(28, 44, 18, c) + p('M42 94V76q8-10 16 0v18z', N) + p('M46 52V40q4-6 8 0v12z', K) + l('M32 62h12M56 68h12M34 32h10')], CASTLE: [E, c => b(18, 50, 64, 44, c) + tower(8, 20, 34, c) + tower(72, 20, 34, c) + tower(36, 28, 24, c) + p('M40 94V76q10-12 20 0v18z', N) + l('M50 18V2') + p('M50 2l16 5-16 5z', R)], CHURCH: [W, c => b(36, 48, 58, 46, c) + p('M32 50l8-20h46l12 20z', R) + b(10, 36, 28, 58, c) + p('M6 38L24 2l18 36z', B) + p('M16 94V78q8-10 16 0v16zM52 80V64q5-8 10 0v16zM74 80V64q5-8 10 0v16z', K)],
    BOAT: [N, c => boat(c, p('M54 12q28 20 30 46H54z', W))], SHIP: [N, c => boat(c, p('M20 18q30 8 60 0 8 20 0 40-30 8-60 0 8-20 0-40z', W) + l('M50 22v38M26 40h50', R, 5), p('M50 2l18 5-18 6z', R))], ARK: [T, c => p('M28 64V36h44v28z', W) + p('M20 38l30-20 30 20z', R) + p('M4 60h92q-4 32-24 33H28Q8 92 4 60z', c) + l('M10 72h80M18 84h64')], RAFT: [N, c => l('M50 74V8', INK, 5) + p('M54 12q22 16 24 40H54z', W) + b(4, 72, 92, 10, c, 5) + b(8, 83, 88, 10, c, 5) + l('M24 70v24M76 70v24', T, 4)],
  };
  return (word, tint) => A[word][1](TINTS[tint] ?? A[word][0]);
})();
// A whole <svg> as text. A sleeper has closed eyes drawn by the page, as letters that float up.
const picture = (word, tint) => `<svg viewBox="-4 -10 108 108" aria-hidden="true"><g stroke="${INK}" stroke-width="2.500" stroke-linejoin="round" stroke-linecap="round">${draw(word, tint)}</g></svg>`;
