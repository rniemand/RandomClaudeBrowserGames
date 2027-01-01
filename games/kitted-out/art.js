// Every drawing, as SVG text. The avatar stands in the box 0 0 240 290: head centre 120,100, soles at 280. The buddy stands at x 0.
// A skin is drawn once and gets its colours from its rarity: a (main), b (second), c (accent) and d (outline).

const COLOURS = {
  egg: ['#ffc42e', '#fff8ea', '#e4533d', '#4a2a1a'],
  dino: ['#4bb35c', '#f8e48a', '#ff8534', '#1b3b2a'],
  pirate: ['#33479c', '#d93b41', '#fff4dc', '#1c1c3c'],
  robot: ['#93b4c6', '#ff5f57', '#54dfe6', '#22323f'],
  space: ['#eef1fb', '#7a52e0', '#35d3c4', '#2b2354'],
  dragon: ['#cf2f4d', '#ff9f30', '#6b2077', '#3a0f2c'],
};
const TIER_COLOURS = ['#b08350', '#3d9950', '#2c78d8', '#9a3fe0', '#f2a900'];
const SKIN_TONES = ['#ffdcc0', '#f1bd8f', '#cf9160', '#96603a', '#5f3b26', '#8fd46a', '#7cc4f4', '#c79bf2'];
const HAIR_TONES = ['#2b2024', '#6b3f22', '#b5682c', '#f0c14b', '#d8472f', '#ff7ac0', '#3f8cf0', '#38b88a'];

const tinted = (a, b, t) => {
  const part = (hex, i) => parseInt(hex.slice(i, i + 2), 16);
  return `#${[1, 3, 5].map(i => Math.round(part(a, i) * (1 - t) + part(b, i) * t).toString(16).padStart(2, '0')).join('')}`;
};
function shades(world, tier) {
  const [a, b, c, d] = COLOURS[WORLDS[world].id];
  if (tier === 0) return { a: '#c9995f', b: '#e6c796', c: '#a87440', d: '#5f3d20' };
  if (tier === 1) return { a: tinted(a, '#b5aea6', 0.45), b: tinted(b, '#b5aea6', 0.4), c: tinted(c, '#b5aea6', 0.45), d };
  if (tier === 3) return { a: tinted(a, '#8a1cff', 0.3), b: tinted(b, '#ffb3ff', 0.35), c: tinted(c, '#ff4fe0', 0.35), d: '#35085e' };
  if (tier === 4) return { a, b: '#ffc928', c: '#fff3b8', d: '#6d3600' };
  return { a, b, c, d };
}

const p = (d, fill, more = '') => `<path d="${d}" fill="${fill}" ${more}/>`;
const o = (x, y, rx, ry, fill, more = '') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${more}/>`;
const box = (x, y, w, h, r, fill, more = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${more}/>`;
const line = (d, colour, width) => `<path d="${d}" fill="none" stroke="${colour}" stroke-width="${width}"/>`;
const eyes = (x, y, gap, r) => [-gap, gap].map(s => o(x + s, y, r, r * 1.15, '#1f1a2e', 'stroke="none"') + o(x + s + r * 0.35, y - r * 0.4, r * 0.35, r * 0.35, '#fff', 'stroke="none"')).join('');
const both = foot => `<g transform="translate(100 280)">${foot}</g><g transform="translate(144 280)">${foot}</g>`;
const mirror = part => `${part}<g transform="matrix(-1 0 0 1 240 0)">${part}</g>`;
const star = (x, y, r, fill) => {
  const dots = Array.from({ length: 10 }, (_, i) => {
    const angle = (i * Math.PI) / 5 - Math.PI / 2;
    const far = i % 2 ? r * 0.48 : r;
    return `${(x + Math.cos(angle) * far).toFixed(1)} ${(y + Math.sin(angle) * far).toFixed(1)}`;
  });
  return p(`M${dots.join('L')}z`, fill);
};
const skull = (x, y, r, fill, d) => o(x, y, r, r * 0.9, fill) + box(x - r * 0.5, y + r * 0.55, r, r * 0.6, 2, fill) + [-1, 1].map(s => o(x + s * r * 0.4, y, r * 0.24, r * 0.28, d, 'stroke="none"')).join('');
const TRUNK = 'M86 152Q120 141 154 152L164 214Q120 226 76 214z';
const ring = (x, y, R, r, fill) => p(`M${x - R} ${y}a${R} ${R} 0 1 0 ${2 * R} 0a${R} ${R} 0 1 0 ${-2 * R} 0zM${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`, fill, 'fill-rule="evenodd"');

const PIECES = {
  'egg-hat': c => p('M60 70Q50 46 80 43Q96 22 126 31Q160 24 170 46Q192 58 174 72Q150 84 124 74Q88 86 60 70z', c.b) + o(120, 48, 25, 18, c.a) + o(112, 42, 7, 4, '#fff', 'stroke="none" opacity=".7"'),
  'egg-face': c => ring(98, 104, 21, 9, c.c) + ring(142, 104, 21, 9, c.c) + line('M118 101q2-3 4 0', c.d, 5) + [[86, 95], [99, 89], [111, 113], [90, 116], [130, 96], [144, 89], [155, 111], [138, 119]].map(([x, y], i) => o(x, y, 3, 2, i % 2 ? c.a : c.b, 'stroke="none"')).join(''),
  'egg-body': c => p('M76 158Q64 140 84 139H156Q176 140 164 158L166 218Q120 224 74 218z', tinted(c.a, c.d, 0.25)) + p('M85 160Q76 148 90 148H150Q164 148 155 160L157 209Q120 214 83 209z', c.b) + p('M96 164Q118 152 142 164Q152 182 138 194Q132 206 124 194Q104 204 98 190Q88 178 96 164z', c.c) + box(110, 167, 18, 15, 3, c.a),
  'egg-feet': c => both(p('M-20-13Q-4 2 26-20Q30-4 12 2Q-14 8-20-13z', c.a) + p('M26-20l5-4 3 6-7 5z', c.d)),
  'egg-back': c => p('M90 148C58 176 54 220 36 262Q60 278 82 264Q100 278 120 264Q140 278 158 264Q180 278 204 262C186 220 182 176 150 148z', c.c) + line('M80 172Q62 216 58 262', c.b, 8) + line('M102 200Q96 232 98 262', c.b, 6) + line('M160 172Q178 216 182 262', c.b, 8) + line('M138 200Q144 232 142 262', c.b, 6),
  'egg-pal': c => p('M-18 262L-12 280H12L18 262z', c.a) + o(0, 241, 23, 28, c.b) + p('M-22 232Q-20 211 0 211T22 232L14 226 7 234 0 226-7 234-14 226z', c.c) + eyes(0, 243, 8, 3.5) + line('M-5 252q5 5 10 0', c.d, 3),

  'dino-hat': c => p('M88 44L82 20 106 34zM108 36L120 8 134 36zM136 34L158 20 152 44z', c.c) + p('M60 118Q48 34 120 32T180 118L166 114Q166 70 120 68T74 114z', c.a) + p('M80 86l5-12 9 7zM96 74l9-6 6 10zM144 74l-9-6-6 10zM160 86l-5-12-9 7z', c.b) + mirror(o(90, 50, 10, 11, '#fff') + o(92, 51, 4, 6, c.d, 'stroke="none"')),
  'dino-face': c => p('M88 122Q88 104 120 104T152 122Q152 140 120 140T88 122z', c.a) + mirror(o(108, 114, 3, 4, c.d, 'stroke="none"')) + line('M94 126Q120 134 146 126', c.d, 3) + p('M100 128l5 9 5-8zM130 129l5 8 5-9z', c.b),
  'dino-body': c => p(TRUNK, c.a) + p('M100 156Q120 150 140 156L144 214Q120 220 96 214z', c.b) + line('M99 172H141M98 188H142M97 203H143', tinted(c.b, c.d, 0.35), 3) + mirror(o(86, 178, 4, 5, c.c, 'stroke="none"') + o(83, 198, 5, 4, c.c, 'stroke="none"')),
  'dino-feet': c => both(p('M-20 0Q-22-28 0-28T24 0z', c.a) + p('M-16 1q0-9 6-9t6 9zM-2 1q0-9 6-9t6 9zM12 1q0-9 6-9t6 9z', c.b)),
  'dino-back': c => p('M176 212l10-19 12 16zM202 206l16-13 4 19zM218 184l20-3-6 18zM214 160l17-13 5 18z', c.c) + p('M130 200Q206 226 214 150Q246 232 196 254Q150 268 118 224z', c.a),
  'dino-pal': c => p('M14 262q18 4 18-16q8 28-16 32z', c.a) + p('M-9 226l4-15 10 11 7-10 5 16z', c.c) + p('M-24 238Q-26 218-2 218T20 240Q24 280 0 280T-18 256Q-24 250-24 238z', c.a) + o(0, 265, 11, 12, c.b, 'stroke="none"') + eyes(-6, 236, 8, 3.5) + line('M-14 246q8 6 16 0', c.d, 3),

  'pirate-hat': c => p('M50 74Q56 20 120 16T190 74Q154 54 120 56T50 74z', c.a) + line('M54 69Q86 50 120 51T186 69', c.b, 5) + skull(120, 33, 11, c.c, c.d),
  'pirate-face': c => line('M68 84L174 96', c.d, 6) + p('M84 90L118 94Q118 120 102 120T84 90z', c.a) + star(101, 104, 8, c.c) + line('M150 126l16 8M166 122l-12 14', c.b, 4),
  'pirate-body': c => p(TRUNK, c.a) + p('M104 148H136L120 196z', c.c) + p('M104 148L120 196 100 180zM136 148L120 196 140 180z', c.b) + box(79, 194, 82, 13, 3, c.d) + box(111, 191, 19, 19, 4, c.b) + mirror(o(92, 168, 3.5, 3.5, c.c) + o(90, 182, 3.5, 3.5, c.c)),
  'pirate-feet': c => both(p('M-14-34H10V-16Q24-14 24 0H-16z', c.a) + box(-18, -40, 32, 11, 4, c.b) + box(2, -14, 13, 10, 2, c.c)),
  'pirate-back': c => line('M168 240L192 26', c.d, 11) + line('M168 240L192 26', c.c, 5) + `<g class="flap">${p('M192 34Q214 20 232 32T268 30L262 84Q246 90 228 84T188 88z', c.a)}${skull(226, 55, 13, c.c, c.d)}</g>`,
  'pirate-pal': c => p('M8 262L22 286 6 280z', c.c) + p('M-20 244Q-22 212 0 212T20 244Q20 278 0 278T-20 244z', c.b) + p('M6 240Q26 246 18 270Q4 266 6 240z', c.a) + p('M-18 230q-18 0-14 16q8-2 16-4z', c.c) + p('M-4 213q-2-14 8-12q8-6 10 6q-4 8-10 7z', c.a) + eyes(-2, 230, 8, 3.5) + line('M-6 278v6M6 278v6', c.d, 4),

  'robot-hat': c => line('M120 34V14', c.d, 7) + `<g class="blink">${o(120, 11, 9, 9, c.b)}</g>` + p('M66 78V46Q66 30 82 30H158Q174 30 174 46V78z', c.a) + box(80, 58, 80, 11, 5, c.d) + [90, 105, 120, 135, 150].map((x, i) => o(x, 63.5, 3.5, 3.5, i % 2 ? c.b : c.c, 'stroke="none"')).join('') + mirror(box(56, 50, 14, 24, 4, c.b)),
  'robot-face': c => box(62, 88, 116, 32, 14, c.a) + box(72, 96, 96, 16, 8, c.d) + `<g class="scan">${box(80, 99, 34, 10, 5, c.c, 'stroke="none"')}</g>`,
  'robot-body': c => box(74, 146, 92, 72, 9, c.a) + box(84, 156, 40, 28, 4, c.d) + line('M88 170h8l5-9 7 17 5-8h8', c.c, 3) + o(145, 163, 8, 8, c.b) + o(145, 183, 6, 6, c.c) + box(86, 194, 68, 14, 3, c.b) + line('M98 194v14M110 194v14M122 194v14M134 194v14', c.d, 3),
  'robot-feet': c => both(box(-14, -36, 24, 22, 4, c.b) + box(-23, -20, 48, 21, 10, c.a) + o(-12, -9, 6, 6, c.c) + o(1, -9, 6, 6, c.c) + o(14, -9, 6, 6, c.c)),
  'robot-back': c => `<g class="wind">${box(140, 170, 74, 14, 4, c.b)}${ring(224, 155, 23, 10, c.a)}${ring(224, 199, 23, 10, c.a)}${o(218, 177, 9, 9, c.c)}</g>`,
  'robot-pal': c => line('M-12 266v14M12 266v14', c.d, 7) + p('M-14 222Q-16 200 0 200T14 222z', tinted(c.c, '#c98a45', 0.6)) + box(-27, 220, 54, 48, 11, c.a) + box(-18, 224, 36, 6, 3, c.d) + eyes(0, 242, 9, 4) + line('M-6 254h12', c.d, 4) + o(27, 246, 5, 5, c.b),

  'space-hat': c => line('M120 30V12', c.d, 6) + star(120, 9, 12, c.b) + o(120, 98, 72, 68, c.c, 'fill-opacity=".2"') + line('M70 78Q80 48 108 42', '#fff', 7) + box(76, 150, 88, 14, 7, c.b),
  'space-face': c => line('M108 100h24', c.d, 6) + star(97, 104, 24, c.b) + star(143, 104, 24, c.b) + line('M90 101l7-7M136 101l7-7', c.c, 4),
  'space-body': c => p(TRUNK, c.a) + p('M80 194L160 194 163 208 77 208z', c.b) + box(99, 162, 42, 26, 5, c.b) + o(109, 175, 5, 5, c.c) + box(119, 168, 16, 5, 2, c.c, 'stroke="none"') + box(119, 177, 11, 5, 2, c.a, 'stroke="none"') + p('M96 150Q120 143 144 150L140 157Q120 151 100 157z', c.c),
  'space-feet': c => both(box(-17, -38, 32, 16, 7, c.a) + box(-18, -25, 36, 14, 7, c.b) + p('M-20 0Q-22-15-6-15H12Q27-13 27 0z', c.a)),
  'space-back': c => mirror(`<g class="flame">${p('M52 220Q46 246 63 264Q80 246 74 220z', tinted(c.c, '#ffb02e', 0.6))}</g>` + p('M48 172Q48 142 63 134Q80 142 80 172V216H48z', c.a) + box(45, 182, 38, 12, 4, c.b) + p('M52 216H76L80 226H48z', c.b)),
  'space-pal': c => line('M0 224Q-4 206 8 202', c.d, 5) + o(9, 201, 6, 6, c.b) + p('M-26 256Q-26 220 0 220T26 256Q28 282 17 280T6 281 -6 281 -17 280-26 256z', c.c) + o(0, 244, 13, 14, '#fff') + o(2, 245, 6, 8, '#1f1a2e', 'stroke="none"') + o(4, 241, 2, 2, '#fff', 'stroke="none"') + line('M-6 266q6 6 12 0', c.d, 3),

  'dragon-hat': c => mirror(p('M80 58Q40 54 38 12Q58 38 92 40z', c.c)) + p('M68 74L62 34 92 52 120 22 148 52 178 34 172 74Q120 60 68 74z', c.b) + o(120, 53, 7, 9, c.a) + o(90, 61, 5, 6, c.a) + o(150, 61, 5, 6, c.a),
  'dragon-face': c => p('M120 98Q100 76 74 84Q62 72 58 56Q48 86 64 108Q82 124 104 118Q116 114 120 108Q124 114 136 118Q158 124 176 108Q192 86 182 56Q178 72 166 84Q140 76 120 98zM88 104a13 10 0 1 0 26 0a13 10 0 1 0-26 0zM126 104a13 10 0 1 0 26 0a13 10 0 1 0-26 0z', c.a, 'fill-rule="evenodd"') + mirror(p('M66 76Q58 88 70 102Q76 94 66 76z', c.b, 'stroke="none"')),
  'dragon-body': c => p(TRUNK, c.a) + [[162, 5, 16], [178, 6, 14], [194, 5, 16]].map(([y, n, w]) => Array.from({ length: n }, (_, i) => p(`M${120 + (i - n / 2) * w} ${y - 7}h${w}q0 14 ${-w / 2} 14t${-w / 2}-14z`, i % 2 ? c.b : tinted(c.a, c.b, 0.45))).join('')).join('') + box(77, 203, 86, 12, 4, c.c) + o(120, 209, 9, 9, c.b) + mirror(p('M74 164Q70 144 94 144L98 158Q86 158 74 164z', c.b)),
  'dragon-feet': c => both(p('M-16 0L-18-36 -8-28 0-38 8-28 14-36V-18Q26-14 26 0z', c.a) + p('M6 1q-1-9 6-9 4 1 5 9zM17 1q-1-9 6-9 5 2 6 10z', c.b)),
  'dragon-back': c => mirror(`<g class="flap">${p('M100 172Q50 84-6 62Q10 98-6 132Q20 130 26 158Q44 146 58 176Q76 170 98 200z', c.a) + line('M98 180Q50 100 2 70M92 178Q50 140-2 128M92 184Q62 158 28 152', c.b, 5)}</g>`),
  'dragon-pal': c => mirror2(p('M12 246Q30 218 42 226Q32 236 38 248Q26 246 16 262z', c.b)) + p('M-10 222l-8-16 16 8zM10 222l8-16-16 8z', c.c) + p('M-23 236Q-23 214 0 214T23 236Q24 246 17 252Q22 281 0 281T-17 252Q-24 246-23 236z', c.a) + o(0, 266, 10, 11, c.b, 'stroke="none"') + eyes(0, 234, 9, 4) + line('M-6 245q6 5 12 0', c.d, 3),
};
function mirror2(part) { return `${part}<g transform="scale(-1 1)">${part}</g>`; }

const LAYER = (inside, d, width = 3.5) => `<g stroke="${d}" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round">${inside}</g>`;
function piece(id, tier) {
  const c = shades(SKIN[id].world, tier);
  const drawn = PIECES[id](c);
  // Epic and legendary skins glow: the same shape again, behind, with a wide soft edge.
  const halo = tier >= 3 ? `<g class="halo" opacity=".55" style="--halo:${tier === 4 ? '#ffdd4a' : '#d65cff'}">${drawn}</g>` : '';
  return halo + LAYER(drawn, c.d);
}

const CROP = { hat: [40, -10, 160, 132], face: [48, 48, 144, 96], body: [56, 130, 128, 102], feet: [66, 232, 116, 58], back: [-14, 20, 290, 264], pal: [-44, 192, 90, 98] };
const CROPS = { 'egg-back': [28, 140, 184, 142], 'dino-back': [108, 142, 140, 130], 'pirate-back': [152, 8, 124, 116], 'robot-back': [130, 118, 128, 116], 'space-back': [36, 126, 168, 146], 'dragon-back': [-14, 48, 268, 164], 'space-hat': [36, -12, 168, 186] };
// One skin as a picture by itself. Not owned: only its shadow.
const icon = (id, tier) => `<svg viewBox="${(CROPS[id] ?? CROP[SKIN[id].slot]).join(' ')}" class="${tier < 0 ? 'shadow' : ''}" aria-hidden="true">${piece(id, Math.max(0, tier))}</svg>`;

const HAIR = [
  h => ['', p('M64 98Q58 46 120 46T176 98Q168 78 150 72Q120 84 92 72Q72 80 64 98z', h)],
  h => [p('M60 92Q56 42 120 42T180 92L184 166Q162 174 150 160H90Q78 174 56 166z', h), p('M64 100Q60 46 120 46T176 100Q166 74 128 66Q92 72 64 100z', h)],
  h => ['', [[72, 78, 17], [88, 58, 19], [112, 48, 19], [136, 50, 19], [156, 62, 18], [168, 82, 15]].map(([x, y, r]) => o(x, y, r, r, h)).join('')],
  h => ['', p('M64 96L52 64 78 66 78 34 104 48 122 22 138 48 166 34 164 66 190 64 176 96Q164 76 120 74T64 96z', h)],
  h => [mirror(p('M66 90Q26 78 30 130Q36 158 50 134Q58 116 70 110z', h)), p('M64 98Q58 46 120 46T176 98Q160 70 120 70T64 98z', h) + mirror(o(63, 92, 6, 6, '#ff6d6d'))],
  () => ['', ''],
];

// worn: { hat: 'egg-hat', ... }. tiers: { 'egg-hat': 2, ... }. hammer: on the stage.
function avatar({ look, worn, tiers, hammer = false }) {
  const skin = SKIN_TONES[look.skin];
  const ink = '#2c2036';
  const on = slot => (worn[slot] ? `<g class="on-${slot}">${piece(worn[slot], tiers[worn[slot]])}</g>` : '');
  const [behind, front] = HAIR[look.hair](HAIR_TONES[look.colour]).map(h => LAYER(h, ink));
  const cloth = worn.body ? shades(SKIN[worn.body].world, tiers[worn.body]).a : '#9ad7ee';
  const limb = (d, fill) => line(d, ink, 23) + line(d, fill, 16);
  // Pyjamas, until there is something better.
  const pyjamas = LAYER(p(TRUNK, '#9ad7ee') + line('M94 152L90 214M120 148V218M146 152L150 214', '#fff', 5), ink);
  const mallet = hammer ? LAYER(line('M190 206L198 128', '#6b4226', 11) + line('M190 206L198 128', '#e0a35c', 5) + box(168, 96, 64, 38, 10, '#ff5b6e') + box(168, 96, 14, 38, 6, '#ffd23f') + box(218, 96, 14, 38, 6, '#ffd23f'), ink) : '';
  return `<g class="me">${on('back')}${behind}<g class="legs">${limb('M104 208V266', '#9ad7ee')}${limb('M138 208V266', '#9ad7ee')}${LAYER(both(p('M-14-2Q-14-16-2-16T20-2Q20 1 16 1H-10Q-14 1-14-2z', skin)), ink)}${on('feet')}</g>
${limb('M88 164Q66 178 62 200', cloth)}${LAYER(o(61, 205, 11, 11, skin), ink)}
${worn.body ? on('body') : pyjamas}
<g class="head">${LAYER(mirror(o(66, 104, 9, 11, skin)) + o(120, 100, 56, 51, skin), ink)}${eyes(120, 104, 20, 7)}${line('M108 124q12 11 24 0', ink, 4)}<g opacity=".35">${mirror(o(86, 120, 8, 5, '#ff5f6d'))}</g>${front}${on('face')}${on('hat')}</g>
<g class="arm">${mallet}${limb('M152 164Q178 176 186 198', cloth)}${LAYER(o(188, 203, 11, 11, skin), ink)}</g></g>${worn.pal ? `<g class="pal">${on('pal')}</g>` : ''}`;
}
const portrait = who => `<svg viewBox="-40 -22 320 316" aria-hidden="true">${avatar(who)}</svg>`;

// ---- piñatas, one shape for each world, all covered in the same paper frills

const SHAPES = [
  ['M100 20C146 20 168 92 168 122A68 62 0 0 1 32 122C32 92 54 20 100 20z', ['#ffd23f', '#ffffff', '#ff7a59']],
  ['M22 96Q18 40 76 38L88 16 102 36 120 14 128 40Q182 48 180 102Q180 166 122 168H60Q24 160 22 96z', ['#57c26a', '#ffe066', '#ff8f3f']],
  ['M26 78Q26 34 70 34H130Q174 34 174 78V160Q174 170 164 170H36Q26 170 26 160z', ['#a65b34', '#ffcf40', '#d93b41']],
  ['M40 34H160Q172 34 172 46V150Q172 162 160 162H146V176H122V162H78V176H54V162H40Q28 162 28 150V46Q28 34 40 34z', ['#8fb6ca', '#ff5f57', '#54dfe6']],
  ['M100 24A74 74 0 1 1 99.900 24z', ['#7a52e0', '#ff8ad8', '#35d3c4']],
  ['M100 16L122 40 150 24 150 56 180 66 164 94 184 122 154 134 148 166 118 156 100 180 82 156 52 166 46 134 16 122 36 94 20 66 50 56 50 24 78 40z', ['#cf2f4d', '#ff9f30', '#ffd23f']],
];
function pinata(world, { giant = false, golden = false } = {}) {
  const [shape, colours] = SHAPES[world];
  const paper = golden ? ['#ffd23f', '#fff3b8', '#f2a900'] : colours;
  const row = i => {
    const y = 8 + i * 22;
    let d = `M0 ${y}V${y + 22}`;
    for (let x = 0; x < 200; x += 20) d += `l10 9 10-9`;
    return p(`${d}V${y}z`, paper[i % 3]);
  };
  return `<svg viewBox="0 -60 200 250" aria-hidden="true"><clipPath id="paper${world}"><path d="${shape}"/></clipPath>${line('M100-900V34', '#5a4a42', 5)}<g clip-path="url(#paper${world})">${Array.from({ length: 9 }, (_, i) => row(8 - i)).join('')}</g><path d="${shape}" fill="none" stroke="#2c2036" stroke-width="6" stroke-linejoin="round"/>${world === 4 ? p('M20 116Q-14 144 16 142Q100 134 190 78Q212 58 178 72Q186 82 178 90Q110 126 26 128z', paper[1], 'stroke="#2c2036" stroke-width="5" stroke-linejoin="round"') : ''}${eyes(100, 98, 24, 11)}${giant ? `${line('M62 78l24 9M138 78l-24 9', '#2c2036', 7)}${line('M80 132q20-14 40 0', '#2c2036', 6)}` : line('M84 122q16 16 32 0', '#2c2036', 6)}</svg>`;
}

// ---- places: a far strip and a near strip, each 800 wide and repeating

const SKIES = [['#ffd9a0', '#ffb27a', '#f6e3b4', '#e8c98a'], ['#a9e4d2', '#5dae87', '#7cc65a', '#5da543'], ['#8fd6f2', '#3f9ccb', '#f3dfa8', '#dcbf7c'], ['#c4c9ee', '#8288c4', '#6d7590', '#565d78'], ['#1d1b46', '#3b3780', '#c9cbe0', '#a4a7c6'], ['#ffb08a', '#a3425a', '#6a3247', '#4f2236']];
const FAR = [
  c => o(200, 300, 190, 110, c) + o(590, 300, 230, 150, c) + o(560, 60, 46, 30, '#fff') + o(560, 58, 20, 14, '#ffc42e') + o(130, 90, 34, 22, '#fff') + o(130, 88, 15, 10, '#ffc42e'),
  c => p('M40 300L170 90 210 90 340 300z', c) + p('M172 90q18 16 36 0l14 24q-32 26-64 0z', '#ff8534') + o(570, 300, 210, 130, c) + [420, 720].map(x => line(`M${x} 300q-6-60 6-110`, '#7a5a3a', 12) + p(`M${x + 6} 190q-50-30-70 10 40-14 70-10zM${x + 6} 190q50-30 70 10-40-14-70-10zM${x + 6} 190q-10-46-46-40 36 10 46 40zM${x + 6} 190q10-46 46-40-36 10-46 40z`, '#2f8a57')).join(''),
  c => box(0, 200, 800, 100, 0, c) + p('M470 210h170l-26 44H500z', '#7a4a2c') + line('M556 210V90', '#5b3620', 8) + p('M562 100q70 16 60 92h-60zM548 110q-46 20-40 82h40z', '#fff4dc') + o(150, 214, 110, 34, '#e9cf8f') + line('M150 190q-6-50 10-84', '#8a6239', 11) + p('M160 106q-54-26-68 16 36-16 68-16zM160 106q54-26 68 16-36-16-68-16z', '#3b9a5c'),
  c => [[20, 130, 90], [120, 70, 70], [205, 160, 110], [340, 100, 80], [440, 150, 100], [560, 50, 84], [660, 120, 120]].map(([x, y, w]) => box(x, y, w, 260, 6, c) + Array.from({ length: 6 }, (_, i) => box(x + 14 + (i % 2) * (w / 2 - 4), y + 18 + Math.floor(i / 2) * 32, w / 2 - 24, 14, 2, i % 3 ? '#ffe27a' : '#646aa8')).join('')).join(''),
  c => Array.from({ length: 34 }, (_, i) => o((i * 173) % 800, (i * 67) % 210, 1 + (i % 3), 1 + (i % 3), '#fff')).join('') + o(590, 92, 58, 58, '#4aa3e8') + p('M556 62q30-22 44 6t38 18q-6 40-30 40t-26-26-26-38z', '#63c77a') + o(180, 320, 200, 90, c) + o(620, 330, 240, 90, c),
  c => p('M-40 300L130 70 190 130 260 40 440 300z', c) + p('M400 300L560 90 620 150 690 60 850 300z', c) + p('M130 70l-26 36 26-8 14 14 18-10zM260 40l-32 42 28-8 16 18 20-10z', '#ffcf40') + [510, 300].map(x => o(x, 250, 26, 6, '#ffcf40')).join(''),
];
const strip = (inside, height) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 ${height}" preserveAspectRatio="none">${inside}</svg>`)}")`;
const scene = world => {
  const [sky, far, ground, dark] = SKIES[world];
  return {
    sky,
    ground,
    far: strip(FAR[world](far), 300),
    near: strip(box(0, 0, 800, 100, 0, ground) + box(0, 0, 800, 8, 0, dark) + Array.from({ length: 14 }, (_, i) => o((i * 131 + 40) % 780 + 10, 28 + ((i * 37) % 60), 12 + (i % 4) * 5, 4 + (i % 3), dark)).join(''), 100),
  };
};
