// The pictures of Kettle's On, as SVG text. Flat shapes, no files. Needs sim.js. Nothing here knows about the page.
// Gradients that many pictures share are in DEFS, which main.js puts on the page once.
const svg = (w, h, inside, name = '') => `<svg viewBox="0 0 ${w} ${h}" class="${name}" aria-hidden="true">${inside}</svg>`;

// ---- small signs, 40 x 40 ---- Every one has a shape of its own, so that no one needs the colour to tell them apart.
const SIGNS = {
  ember: '<path d="M21 2q2 8 8 13 7 7 5 14-3 9-14 9T6 29q-2-8 6-15 1 5 4 6 4-8 5-18z" fill="#e0632c"/><path d="M21 19q7 6 6 12-2 6-7 6t-7-6q0-5 4-8 1 2 2 3 2-3 2-7z" fill="#ffc25a"/>',
  mint: '<path d="M35 4Q8 4 6 22q0 8 6 12 14 4 20-9 4-9 3-21z" fill="#3fa565"/><path d="M5 38Q12 20 28 11M14 24l-1-9M20 18l0-8M15 24l10 1M21 18l9 1" stroke="#d9f5c8" stroke-width="2.400" fill="none" stroke-linecap="round"/>',
  moon: '<path d="M26 3a17.500 17.500 0 1 0 11 24A15 15 0 0 1 26 3z" fill="#5b8fe0"/><circle cx="14" cy="17" r="2.500" fill="#b9d2ff"/><circle cx="19" cy="28" r="3.200" fill="#b9d2ff"/>',
  rose: '<g fill="#e0568c"><circle cx="20" cy="10" r="8"/><circle cx="30" cy="18" r="8"/><circle cx="26" cy="29" r="8"/><circle cx="14" cy="29" r="8"/><circle cx="10" cy="18" r="8"/></g><circle cx="20" cy="20.500" r="6.500" fill="#ffe2a0"/>',
  fog: '<path d="M5 12q7-7 15 0t15 0M5 21q7-7 15 0t15 0M5 30q7-7 15 0t15 0" stroke="#8c7fae" stroke-width="5.500" fill="none" stroke-linecap="round"/>',
  star: '<path d="M20 2l5.300 11.800 12.700 1.400-9.500 8.600 2.700 12.700L20 30 8.800 36.500l2.700-12.700L2 15.200l12.700-1.400z" fill="#e3ad1e" stroke="#e3ad1e" stroke-width="2" stroke-linejoin="round"/><path d="M20 9l3 7.500-3 2z" fill="#fff3b8"/>',
  milk: '<path d="M12 8h15l-1 5q6 5 6 13 0 11-4 11H11q-4 0-4-11 0-8 6-13z" fill="#fff" stroke="#7d8aa8" stroke-width="2.400" stroke-linejoin="round"/><path d="M9 24h21q0 10-3 10H12q-3 0-3-10z" fill="#cfe0f7"/><path d="M12 8L7 5" stroke="#7d8aa8" stroke-width="2.400" stroke-linecap="round"/>',
  honey: '<path d="M8 15h24q5 6 3 14-2 9-9 9H14q-7 0-9-9-2-8 3-14z" fill="#f0a020"/><path d="M6 20h28v6q-3 5-6 0-3 7-7 0-3 4-6 0-4 6-9 0z" fill="#ffd873"/><rect x="8" y="9" width="24" height="7" rx="3" fill="#a5642a"/><path d="M20 10L30 1" stroke="#a5642a" stroke-width="3" stroke-linecap="round"/>',
  lemon: '<circle cx="20" cy="20" r="17" fill="#f2c912"/><circle cx="20" cy="20" r="13.500" fill="#fffbe0"/><g fill="#f9df4c"><path d="M20 18l-5-9q5-3 10 0zM22 19l5-9q5 3 5 9zM22 22h10q0 6-5 9zM20 23l5 9q-5 3-10 0zM18 22l-5 9q-5-3-5-9zM18 19H8q0-6 5-9z"/></g>',
  web: '<g stroke="#6d6488" stroke-width="2" fill="none" stroke-linecap="round"><path d="M20 2v36M4 11l32 18M4 29l32-18"/><path d="M20 12q3 4 7 4-1 4 0 8-4 0-7 4-3-4-7-4 1-4 0-8 4 0 7-4zM20 5q5 7 13 7-2 8 0 16-8 0-13 7-5-7-13-7 2-8 0-16 8 0 13-7z"/></g>',
  bun: '<path d="M3 20q0-11 17-11t17 11v6q0 7-17 7T3 26z" fill="#b9732f"/><ellipse cx="20" cy="18" rx="17" ry="9.500" fill="#f0c27a"/><g fill="#a8672c"><circle cx="12" cy="17" r="1.800"/><circle cx="18" cy="14" r="1.800"/><circle cx="25" cy="15" r="1.800"/><circle cx="30" cy="19" r="1.600"/><circle cx="17" cy="20" r="1.800"/><circle cx="24" cy="21" r="1.800"/></g><path d="M15 14q5-5 11 0l-1 5q-5 3-9 0z" fill="#ffe680"/>',
  sink: '<path d="M4 20h32q0 15-16 15T4 20z" fill="#dfe8ee"/><path d="M2 17h36v5H2z" fill="#fff"/><path d="M12 17V9q0-6 6-6t6 6" stroke="#8795a5" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M24 11q4 5 0 6-4-1 0-6z" fill="#62a7dd"/>',
  glimmer: '<path d="M20 2q2 15 18 18-16 3-18 18-2-15-18-18Q18 17 20 2z" fill="#ffd56b"/><path d="M20 11q1 8 9 9-8 1-9 9-1-8-9-9 8-1 9-9z" fill="#fff6d6"/>',
  heart: '<path d="M20 36Q3 24 3 13q0-9 9-9 6 0 8 6 2-6 8-6 9 0 9 9 0 11-17 23z" fill="#f0567a"/>',
  chair: '<path d="M9 3h22v19H9z" fill="#b9803f"/><path d="M13 7h4v11h-4zM23 7h4v11h-4z" fill="#7d4f24"/><path d="M7 21h26v6H7z" fill="#d89c55"/><path d="M8 27h4v11H8zM28 27h4v11h-4z" fill="#8f5c2b"/>',
};
const sign = id => svg(40, 40, SIGNS[id], 'sign');

// ---- colours of tea ----
const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
const teaColor = (leaves, strength = 2) => {
  const mid = leaves.map(id => rgb(LEAVES[id].color)).reduce((a, b) => a.map((v, i) => v + b[i])).map(v => v / leaves.length), pale = [0.55, 0.2, -0.22][strength - 1] ?? 0.8;
  return `rgb(${mid.map(v => Math.round(pale > 0 ? v + (255 - v) * pale : v * (1 + pale))).join(' ')})`;
};
const cupArt = (cup, china) => {
  const rim = china ? '#e2b03c' : '#c3cbe0', tea = teaColor(cup.leaves, cup.strength);
  return svg(80, 62, `<ellipse cx="36" cy="54" rx="33" ry="7" fill="${rim}"/><ellipse cx="36" cy="52" rx="33" ry="6.500" fill="#fff"/><path d="M58 18q17-3 16 9-1 12-20 12" stroke="#fff" stroke-width="5" fill="none"/><path d="M8 13h56q0 38-20 38H28Q8 51 8 13z" fill="#fff"/><path d="M48 15h16q0 36-20 36h-8q12-6 12-36z" fill="#dfe4f2"/><ellipse cx="36" cy="13" rx="28" ry="7.500" fill="${rim}"/><ellipse cx="36" cy="13.500" rx="25" ry="5.500" fill="${tea}"/>${cup.extras.includes('milk') ? '<path d="M24 13q6-4 12 0t12 0" stroke="#fff" stroke-width="2.500" fill="none" stroke-linecap="round"/>' : ''}`, 'cup');
};
// A glass pot. Dry leaves lie on the bottom, and water takes their colour.
const potArt = (leaves, wet, strength) => {
  const tea = wet ? teaColor(leaves, strength) : '', dry = leaves.map((id, i) => `<g transform="translate(${leaves.length > 1 ? 24 + i * 28 : 37} 42) scale(.72)">${SIGNS[id]}</g>`).join('');
  return svg(112, 92, `<path d="M84 44q12 0 15-17l10-2q-2 30-22 36z" fill="#cfe0ee" opacity=".9"/><path d="M26 34Q4 30 6 50t24 16" stroke="#cfe0ee" stroke-width="6.500" fill="none"/>
<path d="M33 27h40q17 11 17 33 0 27-25 27H41Q16 87 16 60q0-22 17-33z" fill="#eaf4fb" opacity=".${leaves.length ? 4 : 26}"/>${wet ? `<path d="M18 50h70q2 5 2 10 0 27-25 27H41Q16 87 16 60q0-5 2-10z" fill="${tea}"/><ellipse cx="53" cy="50" rx="35" ry="5" fill="#fff" opacity=".35"/>` : ''}
<path d="M33 27h40q17 11 17 33 0 27-25 27H41Q16 87 16 60q0-22 17-33z" fill="none" stroke="#f2f8fc" stroke-width="3.500"/>${dry}<path d="M27 47q-5 8-3 20" stroke="#fff" stroke-width="5" opacity=".75" fill="none" stroke-linecap="round"/><path d="M30 27q23-14 46 0z" fill="#c98a4b"/><rect x="29" y="24" width="48" height="6" rx="3" fill="#8f5c2b"/><circle cx="53" cy="14" r="5.500" fill="#8f5c2b"/>`, 'pot');
};
const kettleArt = () => svg(120, 104, `<path d="M28 40Q30 4 60 4t32 36" stroke="#3a2a4a" stroke-width="8" fill="none"/><path d="M90 58q12-4 16-22l12 2q-2 32-26 42z" fill="#a84a2c"/><path d="M26 42h68q16 16 16 36 0 22-22 22H32q-22 0-22-22 0-20 16-36z" fill="#d9653a"/><path d="M76 42h18q16 16 16 36 0 22-22 22H70q18-12 18-30 0-16-12-28z" fill="#b34d2b"/><path d="M28 52Q18 64 20 80" stroke="#ffc39a" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M36 42q24-15 48 0z" fill="#e88254"/><circle cx="60" cy="30" r="6" fill="#3a2a4a"/>`, 'kettleArt');
const forkArt = part => svg(80, 62, `<path d="M6 50q34 12 68 0" stroke="#5a3b2a" stroke-width="5" fill="none"/><g fill="#ff9a3c"><path d="M22 52q-5-9 2-16 0 5 4 7 5 5 0 9zM50 52q-5-9 2-16 0 5 4 7 5 5 0 9z"/></g>${part === null ? '<path d="M14 20h40M54 12v16M54 12h10M54 28h10M54 20h10" stroke="#b9c2d4" stroke-width="3.500" stroke-linecap="round"/>' : `<path d="M4 22h66" stroke="#b9c2d4" stroke-width="3.500" stroke-linecap="round"/><g transform="translate(14 1) scale(1.15)" style="filter:${part >= 1 ? 'none' : 'saturate(.35) brightness(1.3)'}">${SIGNS.bun}</g>`}`, 'fork');

// ---- ghosts, 120 x 150 ----
const TINT = [['#dfe9ff', '#8fa9e6'], ['#eadfff', '#a98fe0'], ['#dcfaec', '#7fcdb0'], ['#ffe9dc', '#eaa78c'], ['#fff6d2', '#dcc071'], ['#ffdfec', '#e290b4'], ['#f4f4fb', '#a9abc9']];
const DEFS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${TINT.map(([a, b], i) => `<linearGradient id="tint${i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset=".62" stop-color="${a}"/><stop offset="1" stop-color="${b}" stop-opacity=".35"/></linearGradient><radialGradient id="glow${i}"><stop offset="0" stop-color="${a}" stop-opacity=".55"/><stop offset="1" stop-color="${a}" stop-opacity="0"/></radialGradient>`).join('')}</defs></svg>`;
const HAT = {
  none: '', bowler: '<path d="M36 24Q36 2 60 2t24 22z" fill="#4a3a52"/><path d="M36 17h48v7H36z" fill="#c9566a"/><path d="M26 23q34-6 68 0 0 7-34 7t-34-7z" fill="#37293f"/>',
  bonnet: '<path d="M22 50Q16 6 60 6t38 44q-8-26-38-26T22 50z" fill="#f2b8a0"/><path d="M22 50Q16 6 60 6" stroke="#fff" stroke-width="4" fill="none" stroke-dasharray="1 7" stroke-linecap="round"/><path d="M60 8q-12-10-14 0 2 8 14 0 12 8 14 0-2-10-14 0z" fill="#d8604a"/>',
  beret: '<path d="M28 24Q24 4 62 4q38 2 30 18-6 8-32 8-28 0-32-6z" fill="#b8404e"/><path d="M62 5l3-7" stroke="#b8404e" stroke-width="4" stroke-linecap="round"/>',
  topper: '<path d="M40-16h40l-3 38H43z" fill="#3d3350"/><path d="M42 10h36l-1 8H43z" fill="#7fc0b4"/><path d="M26 22q34-6 68 0 0 7-34 7t-34-7z" fill="#2c243c"/>',
  bow: '<path d="M78 20L62 8q-5 12 0 22zM78 20l17-11q5 12 0 22z" fill="#e0568c"/><circle cx="79" cy="20" r="5" fill="#ffb3cf"/>',
  nightcap: '<path d="M30 28Q36-2 62 0q34 2 42 42l-8 3Q88 22 82 26q-24-6-52 2z" fill="#6f9fd8"/><path d="M28 24q32-9 62 0v8q-32-8-62 0z" fill="#fff"/><circle cx="100" cy="46" r="7" fill="#fff"/>',
  flower: `<g transform="translate(70 4) scale(.65)">${SIGNS.rose}</g>`,
  postman: '<path d="M32 22Q34 0 60 0t28 22z" fill="#33508c"/><path d="M30 18h60v8H30z" fill="#c9382e"/><path d="M34 26q26-7 52 0l6 8q-32-9-64 0z" fill="#1d2f55"/><circle cx="60" cy="11" r="5" fill="#ffd56b"/>',
  bun: '<circle cx="60" cy="4" r="14" fill="#b9b6c9"/><path d="M30 32Q30 10 60 10t30 22q-14-12-30-12T30 32z" fill="#cfccdd"/><path d="M42-10l36 26M78-10L42 16" stroke="#d9a13c" stroke-width="3" stroke-linecap="round"/><circle cx="42" cy="-10" r="3.500" fill="#c9382e"/><circle cx="78" cy="-10" r="3.500" fill="#c9382e"/>',
  bobble: '<path d="M30 30Q30 4 60 4t30 26z" fill="#3fa565"/><path d="M28 25h64v9H28z" fill="#ffd56b"/><circle cx="60" cy="2" r="8" fill="#ffd56b"/>',
  captain: '<path d="M26 14Q40-6 60-6t34 20l-6 10H32z" fill="#f7f7fa"/><path d="M31 18h58v8H31z" fill="#26365c"/><path d="M34 26q26-6 52 0l4 7q-30-9-60 0z" fill="#16213b"/><path d="M60 2v14M54 11q6 8 12 0" stroke="#d9a13c" stroke-width="3" fill="none" stroke-linecap="round"/>',
  tiara: '<path d="M34 24l4-18 12 10L60-4l10 20L82 6l4 18q-26-8-52 0z" fill="#ffd56b"/><circle cx="60" cy="12" r="4" fill="#e0568c"/><circle cx="44" cy="17" r="2.500" fill="#7fc0e8"/><circle cx="76" cy="17" r="2.500" fill="#7fc0e8"/>',
  straw: '<path d="M38 20Q38-2 60-2t22 22z" fill="#e8c26a"/><path d="M38 13h44v7H38z" fill="#4f8a52"/><path d="M14 20q46-8 92 0 0 9-46 9t-46-9z" fill="#f2d68c"/>',
  board: '<path d="M60-10l44 15-44 15L16 5z" fill="#2f2742"/><path d="M36 14v12q24 9 48 0V14L60 22z" fill="#4a3f63"/><path d="M96 7v20" stroke="#ffd56b" stroke-width="3"/><circle cx="96" cy="30" r="4" fill="#ffd56b"/>',
  helmet: '<path d="M22 60V34Q22 2 60 2t38 32v26H84V46H36v14z" fill="#9aa5b8"/><path d="M60 2q38 0 38 32v26H84V46H72Q76 16 60 2z" fill="#77839a"/><path d="M60 2Q56-16 78-14 72-6 64 4z" fill="#c9382e"/><path d="M32 40h56v7H32z" fill="#5b667c"/>',
  waves: '<path d="M22 56Q14 8 60 6q46 2 38 50-6-4-7-16-10-16-31-16T29 40q-1 12-7 16z" fill="#7d5a8c"/><path d="M34 18q10-10 24-8" stroke="#a987b8" stroke-width="4" fill="none" stroke-linecap="round"/>',
  grey: '<path d="M26 48Q20 8 60 8q40 0 34 40-4-20-16-24-22 8-36 0-12 6-16 24z" fill="#e6e6ee"/><path d="M80 16q8 2 11 11" stroke="#f0567a" stroke-width="5" stroke-linecap="round"/>',
  stars: `<path d="M34 28L62-16 88 28q-26-8-54 0z" fill="#39407e"/><path d="M30 26q30-9 62 0v7q-31-8-62 0z" fill="#5a63b0"/><g transform="translate(53 2) scale(.36)">${SIGNS.star}</g>`,
  paint: '<path d="M32 30Q34 8 60 8t28 22z" fill="#f2ead8"/><path d="M28 27q32-8 64 0v6q-32-7-64 0z" fill="#d9ceb4"/><circle cx="50" cy="16" r="3" fill="#3fa565"/><circle cx="66" cy="21" r="4" fill="#3fa565"/>',
  frill: '<path d="M30 30q-6-10 4-12-2-11 9-9 2-10 12-5 5-9 12 0 10-5 11 5 11-1 8 10 10 3 4 12-30-10-60-1z" fill="#fff"/><path d="M33 27q27-9 54 0" stroke="#7fc0b4" stroke-width="4" fill="none"/>',
};
const MORE = {
  bag: '<path d="M28 74Q60 92 94 112" stroke="#7d4f24" stroke-width="5" fill="none"/><path d="M78 98h28v22H78z" fill="#a8672c"/><path d="M78 98h28l-14 12z" fill="#7d4f24"/>',
  scarf: '<path d="M26 72q34 16 68 0v12q-34 16-68 0z" fill="#d8604a"/><path d="M36 82q-4 26 2 42h13q-6-18-2-38z" fill="#d8604a"/><path d="M37 92h13M37 102h12M38 112h12" stroke="#ffd56b" stroke-width="4"/>',
  glasses: '<g stroke="#5a4a6a" stroke-width="3" fill="#fff" fill-opacity=".3"><circle cx="46" cy="52" r="10"/><circle cx="74" cy="52" r="10"/><path d="M56 52h8"/></g>',
  beard: '<path d="M32 62q0 36 28 40 28-4 28-40-12 8-28 2-16 6-28-2z" fill="#fff"/><path d="M52 70q8 7 16 0" stroke="#8d6a6a" stroke-width="3" fill="none" stroke-linecap="round"/>',
  boa: '<g fill="#e0568c"><circle cx="28" cy="78" r="8"/><circle cx="38" cy="84" r="8"/><circle cx="49" cy="88" r="8"/><circle cx="60" cy="89" r="8"/><circle cx="71" cy="88" r="8"/><circle cx="82" cy="84" r="8"/><circle cx="92" cy="78" r="8"/></g>',
  tash: '<path d="M60 62q-10-5-18 4 10 5 18 0 8 5 18 0-8-9-18-4z" fill="#8b6a4a"/>',
  monocle: '<circle cx="74" cy="52" r="11" fill="#fff" fill-opacity=".3" stroke="#d9a13c" stroke-width="3"/><path d="M84 58q6 20 2 34" stroke="#d9a13c" stroke-width="2" fill="none"/>',
  pearls: '<g fill="#fff"><circle cx="36" cy="78" r="4"/><circle cx="44" cy="83" r="4"/><circle cx="53" cy="86" r="4"/><circle cx="62" cy="87" r="4"/><circle cx="71" cy="85" r="4"/><circle cx="79" cy="82" r="4"/><circle cx="86" cy="77" r="4"/></g>',
  apron: '<path d="M38 76h44l6 46q-28 8-56 0z" fill="#fff"/><path d="M38 76q22 6 44 0" stroke="#7fc0b4" stroke-width="5" fill="none"/><path d="M48 96h24v14H48z" fill="#e6f2ef"/>',
  paint: '<path d="M56 60l8-2-2 6z" fill="#3fa565"/>',
};
// How everybody looks. `size` is for the small ones, and `faint` for somebody hard to see.
const LOOK = {
  ferris: { tint: 0, hat: 'postman', face: 1, more: ['tash', 'bag'] }, nan: { tint: 5, hat: 'bun', face: 0, more: ['glasses', 'scarf'] }, pip: { tint: 2, hat: 'bobble', face: 2, size: 0.72 },
  marrow: { tint: 0, hat: 'captain', face: 4, more: ['beard'] }, violetta: { tint: 5, hat: 'tiara', face: 3, more: ['boa'] }, moss: { tint: 2, hat: 'straw', face: 1, more: ['tash'] },
  quill: { tint: 1, hat: 'board', face: 0, more: ['monocle'] }, clank: { tint: 6, hat: 'helmet', face: 4 }, ottoline: { tint: 1, hat: 'waves', face: 3, more: ['pearls'] },
  dot: { tint: 2, hat: 'grey', face: 0, more: ['glasses'] }, halley: { tint: 4, hat: 'stars', face: 2 }, wren: { tint: 6, hat: 'none', face: 4, faint: true }, pell: { tint: 3, hat: 'frill', face: 0, more: ['apron'] },
};
const NAMED = { wren: { tint: 4, hat: 'paint', face: 2, more: ['paint'] } }; // once the whole story is told
const MOUTH = ['<path d="M53 64q7 7 14 0" stroke="#4a3a5a" stroke-width="3" fill="none" stroke-linecap="round"/>', '<path d="M55 65h10" stroke="#4a3a5a" stroke-width="3" stroke-linecap="round"/>', '<path d="M52 62q8 13 16 0z" fill="#8d3f5a"/>', '<ellipse cx="60" cy="66" rx="4" ry="5" fill="#8d3f5a"/>', '<path d="M54 66q6-4 12 0" stroke="#4a3a5a" stroke-width="3" fill="none" stroke-linecap="round"/>'];
// Three pairs of eyes: style.css shows one of them, by the class `glad` or `tired` on something around it.
function ghostArt({ tint = 0, hat = 'none', face = 0, more = [], size = 1, faint = false }) {
  const body = 'M20 66C20 30 36 14 60 14s40 16 40 52v56q-6.500 13-13 0-7-11-14 0-6.500 13-13 0-7-11-14 0-6.500 13-13 0-6.500-11-13 0z', behind = more.filter(m => ['beard', 'tash'].includes(m)), front = more.filter(m => !behind.includes(m));
  return svg(120, 150, `<ellipse cx="60" cy="74" rx="60" ry="74" fill="url(#glow${tint})"/><g transform="translate(${60 - 60 * size} ${128 - 128 * size}) scale(${size})"${faint ? ' opacity=".5"' : ''}><path class="body" d="${body}" fill="url(#tint${tint})"/>
<g fill="#f58aa8" opacity=".45"><ellipse cx="36" cy="62" rx="7" ry="4.500"/><ellipse cx="84" cy="62" rx="7" ry="4.500"/></g>${MOUTH[face]}${behind.map(m => MORE[m]).join('')}
<g class="eyes open"><ellipse cx="46" cy="52" rx="4.800" ry="6.500" fill="#3a2a4a"/><ellipse cx="74" cy="52" rx="4.800" ry="6.500" fill="#3a2a4a"/><circle cx="48" cy="49.500" r="1.900" fill="#fff"/><circle cx="76" cy="49.500" r="1.900" fill="#fff"/></g>
<path class="eyes glad" d="M39 54q7-9 14 0M67 54q7-9 14 0" stroke="#3a2a4a" stroke-width="3.500" fill="none" stroke-linecap="round"/><path class="eyes tired" d="M39 51q7 7 14 0M67 51q7 7 14 0" stroke="#3a2a4a" stroke-width="3.500" fill="none" stroke-linecap="round"/>
${front.map(m => MORE[m]).join('')}${HAT[hat] ?? ''}</g>`, 'ghostArt');
}
const lookOf = (id, named) => (named && NAMED[id]) || LOOK[id];

// ---- what they leave behind, 60 x 60, standing on y = 58 ----
const KEEPSAKES = {
  ferris: '<path d="M6 24h48v32H6z" fill="#fbf1dc"/><path d="M6 24l24 18 24-18z" fill="#e2d2ac"/><path d="M42 44h8v8h-8z" fill="#c9382e"/><path d="M12 47q6-3 12 0" stroke="#7d8aa8" stroke-width="2" fill="none"/>',
  nan: '<path d="M8 58q-4-14 10-14h26q12 0 8 14z" fill="#d8604a"/><path d="M12 45q-2-13 10-13h18q10 0 8 13z" fill="#e8866c"/><path d="M14 51h34M18 38h24" stroke="#ffd56b" stroke-width="4"/>',
  pip: '<circle cx="30" cy="44" r="14" fill="#62b9d8"/><path d="M20 46q10-14 20-2-8 12-20 2z" fill="#3fa565"/><circle cx="25" cy="38" r="3.500" fill="#fff"/>',
  marrow: '<path d="M4 34h38q12 0 12 11T42 56H4z" fill="#cfe8ef" opacity=".75"/><path d="M52 39h7v12h-7z" fill="#a8672c"/><path d="M12 48h24l-5 6H16z" fill="#8f5c2b"/><path d="M24 46V35l10 10zM22 46V37l-7 8z" fill="#fff"/>',
  violetta: '<path d="M10 28h16v28H10zM34 28h16v28H34z" fill="#8d3f6a"/><path d="M8 24h20v8H8zM32 24h20v8H32zM26 36h8v8h-8z" fill="#ffd56b"/><path d="M50 40L58 14" stroke="#ffd56b" stroke-width="3.500" stroke-linecap="round"/>',
  moss: '<path d="M18 40h24l-4 18H22z" fill="#c8693c"/><path d="M30 42V22" stroke="#3fa565" stroke-width="4"/><path d="M30 34q-10-1-12-9 10 0 12 9z" fill="#3fa565"/><path d="M30 26Q16 20 18 6l7 5 5-9 5 9 7-5q2 14-12 20z" fill="#3f6fe0"/>',
  quill: '<path d="M8 42h44v15H8z" fill="#7d2f45"/><path d="M12 45h40v9H12z" fill="#fbf1dc"/><path d="M8 40h44v4H8z" fill="#a5405c"/><path d="M26 40q4-20 22-32-2 18-18 32z" fill="#fff"/><path d="M26 41q6-16 16-26" stroke="#8795a5" stroke-width="2" fill="none"/>',
  clank: '<circle cx="18" cy="36" r="11" fill="none" stroke="#c99a3c" stroke-width="6"/><path d="M28 40l24 14M42 48l-4 8M49 52l-4 7" stroke="#c99a3c" stroke-width="6" stroke-linecap="round"/>',
  ottoline: '<path d="M16 58h28l-4-8H20z" fill="#fff"/><path d="M22 50q2-12 1-18h14q-1 6 1 18z" fill="#eef0f8"/><path d="M30 8q12 10 8 24H22Q18 18 30 8z" fill="#fff"/><path d="M32 14l6 9" stroke="#8795a5" stroke-width="3"/><circle cx="30" cy="7" r="3.500" fill="#fff"/>',
  dot: '<path d="M30 4q-16 8-4 24M30 4q16 8 4 24" stroke="#f0567a" stroke-width="4" fill="none"/><circle cx="30" cy="34" r="7" fill="none" stroke="#b9c2d4" stroke-width="5"/><path d="M30 41v16M30 48h8M30 55h7" stroke="#b9c2d4" stroke-width="5"/>',
  halley: '<path d="M8 40l30-20 7 11-30 20z" fill="#c99a3c"/><path d="M36 17l8-5 11 17-8 5z" fill="#8f5c2b"/><path d="M26 42l-8 16M28 42l10 16" stroke="#8f5c2b" stroke-width="4" stroke-linecap="round"/>',
  wren: '<path d="M8 54L36 28l5 5-28 26z" fill="#d89c55"/><path d="M34 26l9 9 4-4-9-9z" fill="#b9c2d4"/><path d="M38 22q4-14 18-16 0 16-9 25z" fill="#3fa565"/>',
  pell: '<path d="M30 4v8" stroke="#c99a3c" stroke-width="5" stroke-linecap="round"/><path d="M20 12h20l2 12 8 32q-20 6-40 0l8-32z" fill="#fff"/><path d="M18 24h24" stroke="#7fc0b4" stroke-width="5"/><path d="M22 36h16v10H22z" fill="#dcece8"/>',
};
const keepsake = id => svg(60, 60, KEEPSAKES[id], 'keepsake');

// ---- the rooms, 1200 x 600 ---- Seen from the top down, cut off at the sides on a narrow screen and below on a wide one.
const many = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
const stars = (n, seed, w, h) => { const c = dice(seed); return many(n, () => `<circle cx="${c.upTo(w)}" cy="${c.upTo(h)}" r="${(0.8 + c.fraction() * 1.6).toFixed(1)}" fill="#fff6d6" opacity="${(0.35 + c.fraction() * 0.6).toFixed(2)}"/>`); };
const lamp = (x, y, r = 210) => `<circle cx="${x}" cy="${y + 20}" r="${r}" fill="url(#lampGlow)"/><path d="M${x} -10V${y - 24}" stroke="#2a1c30" stroke-width="5"/><path d="M${x - 46} ${y + 12}q8-38 46-38t46 38z" fill="#e8a040"/><path d="M${x - 46} ${y + 12}h92v6h-92z" fill="#b87428"/><circle cx="${x}" cy="${y + 22}" r="13" fill="#fff3c4"/>`;
const shelf = (y, color) => `<path d="M330 ${y}h540v12H330z" fill="${color}"/><path d="M330 ${y + 12}h540v5H330z" fill="#0004"/><path d="M372 ${y + 12}v20l18-20zM828 ${y + 12}v20l-18-20z" fill="${color}"/>`;
const SKY = '<linearGradient id="night" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#141a3c"/><stop offset=".7" stop-color="#3a3a74"/><stop offset="1" stop-color="#7a5a8c"/></linearGradient><radialGradient id="lampGlow"><stop offset="0" stop-color="#ffdf94" stop-opacity=".62"/><stop offset=".45" stop-color="#ffc46a" stop-opacity=".2"/><stop offset="1" stop-color="#ffc46a" stop-opacity="0"/></radialGradient>';
const ROOM_ART = {
  front: { floor: ['#6a4334', '#4a2c2a'], shelf: 112, art: () => `<path d="M0 0h1200v600H0z" fill="#6b3a55"/><g fill="#7a4662">${many(20, i => `<path d="M${i * 62} 0h26v430h-26z"/>`)}</g><g fill="#a06a78" opacity=".55">${many(60, i => `<path d="M${(i % 20) * 62 + 44} ${50 + Math.floor(i / 20) * 130 + (i % 2) * 60}q-9-12 0-20 9 8 0 20z"/>`)}</g>
<path d="M86 60h190v300H86zM924 60h190v300H924z" fill="#3d2130"/><path d="M98 72h166v276H98zM936 72h166v276H936z" fill="url(#night)"/><g transform="translate(98 72)">${stars(26, 4, 166, 180)}</g><g transform="translate(936 72)">${stars(24, 9, 166, 180)}<circle cx="110" cy="62" r="26" fill="#fff3cf"/><circle cx="100" cy="56" r="5" fill="#e8d6a4"/></g><path d="M98 300l40-26 34 20 40-34 52 30v58H98zM936 312l50-34 44 24 72-40v86H936z" fill="#1c1a3a"/><path d="M181 72v276M98 200h166M1019 72v276M936 200h166" stroke="#3d2130" stroke-width="8"/>
<path d="M66 44h60q-4 170-30 340H56q16-180 10-340zM236 44h60q-6 160 10 340h-40q-26-170-30-340zM904 44h60q-4 170-30 340h-40q16-180 10-340zM1074 44h60q-6 160 10 340h-40q-26-170-30-340z" fill="#c05a4a"/><path d="M50 36h262v14H50zM888 36h262v14H888z" fill="#d9a13c"/><path d="M0 430h1200v170H0z" fill="#4a2a3c"/><path d="M0 424h1200v14H0z" fill="#8a5448"/><g fill="#5a3548">${many(13, i => `<path d="M${i * 96 + 10} 456h76v130h-76z"/>`)}</g><path d="M392 190h92v112h-92z" fill="#d9a13c"/><path d="M399 197h78v98h-78z" fill="#efe0c4"/><circle cx="438" cy="238" r="17" fill="#6a5a7a"/><path d="M412 290q26-44 52 0v5h-52z" fill="#6a5a7a"/><path d="M716 190h92v112h-92z" fill="#d9a13c"/><path d="M723 197h78v98h-78z" fill="#a9cfd8"/><path d="M723 270q20-30 40-8 18-22 38 4v29h-78z" fill="#4f8a72"/><circle cx="780" cy="216" r="9" fill="#fff3cf"/><path d="M556 208h88v72h-88z" fill="#d9a13c"/><path d="M563 215h74v58h-74z" fill="#f3d9c0"/><path d="M578 262q0-26 22-26t22 26z" fill="#c9532c"/><path d="M590 234q10-12 20 0" stroke="#33203a" stroke-width="4" fill="none"/>${shelf(130, '#8a5448')}${lamp(600, 34, 330)}` },
  glass: { floor: ['#5b6f66', '#39504c'], shelf: 112, art: () => `<path d="M0 0h1200v600H0z" fill="url(#night)"/>${stars(70, 21, 1200, 240)}<path d="M0 420Q150 330 300 400t300-30 300 30 300-40v240H0z" fill="#1f3a44"/><path d="M0 470q200-60 400-10t400-10 400 0v150H0z" fill="#234a44"/><g stroke="#9fd0d0" opacity=".28" stroke-width="2.500">${many(46, i => `<path d="M${(i * 137) % 1200} ${(i * 71) % 420}l-8 34"/>`)}</g>
<g stroke="#d8ece4" stroke-width="9" fill="none">${many(9, i => `<path d="M${i * 150} 0v470"/>`)}<path d="M0 90h1200M0 290h1200"/></g><g stroke="#8fb5ac" stroke-width="3" fill="none">${many(9, i => `<path d="M${i * 150 + 5} 0v470"/>`)}</g><path d="M0 462h1200v140H0z" fill="#7c5a4a"/><path d="M0 456h1200v14H0z" fill="#a87a5c"/><g stroke="#664638" stroke-width="3">${many(5, i => `<path d="M0 ${496 + i * 26}h1200"/>`)}</g>
<g fill="#2f7a55">${many(14, i => { const left = i < 7, x = left ? 20 + i * 34 : 1180 - (i - 7) * 34, y = 440 - (i % 7) * 46 - (i % 2) * 20; return `<path d="M${x} ${y}q-34-50 0-96 34 46 0 96z" transform="rotate(${left ? 30 - i * 10 : -30 + (i - 7) * 10} ${x} ${y})"/>`; })}</g><g>${many(12, i => `<g transform="translate(${i < 6 ? 14 + i * 40 : 1146 - (i - 6) * 40} ${390 - (i % 6) * 48 + (i % 2) * 40}) scale(1.05)">${SIGNS.rose}</g>`)}</g>${shelf(130, '#a87a5c')}${lamp(600, 34, 330)}` },
  attic: { floor: ['#5c4438', '#3c2c2c'], shelf: 112, art: () => `<path d="M0 0h1200v600H0z" fill="#4f4468"/><g stroke="#43395a" stroke-width="4">${many(12, i => `<path d="M0 ${i * 42 + 20}h1200"/>`)}</g><path d="M0 0h250L0 420zM1200 0H950l250 420z" fill="#372e4c"/><path d="M236 0h34L0 460v-54zM964 0h-34l270 460v-54z" fill="#7a5440"/><path d="M0 0h1200v26H0z" fill="#7a5440"/>
<g transform="translate(-170 -20)"><circle cx="930" cy="290" r="78" fill="#7a5440"/><circle cx="930" cy="290" r="64" fill="url(#night)"/><g transform="translate(880 240)">${stars(14, 3, 100, 90)}</g><circle cx="946" cy="276" r="20" fill="#fff3cf"/><path d="M930 226v128M866 290h128" stroke="#7a5440" stroke-width="7"/></g><g transform="translate(160 0)">
<path d="M170 250h200v210H170z" fill="#6a4636"/><g>${many(30, i => { const c = ['#b8404e', '#3f7f7a', '#d9a13c', '#6a6ab0', '#8d3f6a', '#5f8a52'][(i * 5) % 6], h = 44 + (i * 7) % 12; return `<path d="M${180 + (i % 10) * 18} ${316 + Math.floor(i / 10) * 66 - h}h15v${h}h-15z" fill="${c}"/>`; })}</g><path d="M170 316h200v7H170zM170 382h200v7H170zM170 448h200v12H170z" fill="#4c3028"/></g>
<path d="M780 400h210v76H780z" fill="#8a5a3c"/><path d="M780 400q0-40 30-40h150q30 0 30 40z" fill="#a06c48"/><path d="M870 388h30v30h-30z" fill="#d9a13c"/><g stroke="#c9c3de" stroke-width="2" fill="none" opacity=".6"><path d="M270 26q30 60 90 0M290 26q20 110 130 0M300 50q20 10 44 0"/><path d="M930 26q-30 60-90 0M910 26q-20 110-130 0"/></g><path d="M0 470h1200v130H0z" fill="#3a3050"/><path d="M0 462h1200v12H0z" fill="#7a5440"/>${shelf(130, '#8a5a3c')}${lamp(600, 34, 330)}` },
  roof: { floor: ['#54456a', '#332a4a'], shelf: 112, art: () => `<path d="M0 0h1200v600H0z" fill="url(#night)"/>${stars(150, 77, 1200, 420)}<g transform="translate(150 110)"><path d="M210 60q160-40 330 50-160-40-330-30z" fill="#fff3cf" opacity=".5"/><circle cx="212" cy="70" r="13" fill="#fff3cf"/></g><g transform="translate(-210 110)"><circle cx="1000" cy="110" r="56" fill="#fff3cf"/><g fill="#e8d6a4"><circle cx="980" cy="96" r="10"/><circle cx="1018" cy="126" r="14"/><circle cx="1012" cy="84" r="6"/></g></g>
<g fill="#2a2450"><path d="M0 400l90-70 90 70v200H0zM200 430l110-90 110 90v170H200zM760 420l120-90 120 90v180H760zM1020 390l90-70 90 70v210h-180z"/><path d="M440 440h300v160H440z"/><path d="M60 320h26v50H60zM330 330h28v50h-28zM900 318h26v50h-26zM1130 310h28v60h-28zM560 400h40v50h-40z"/></g><g fill="#ffcf7a">${many(16, i => `<path d="M${[40, 110, 250, 330, 370, 480, 530, 640, 690, 800, 860, 940, 1050, 1120, 300, 590][i]} ${[440, 470, 470, 500, 450, 480, 500, 470, 500, 470, 510, 470, 440, 480, 440, 470][i]}h18v24h-18z"/>`)}</g>
<path d="M0 520h1200v80H0z" fill="#6b4a5c"/><g fill="#7f5a6c">${many(25, i => `<path d="M${i * 50} 520q25 30 50 0v34q-25 20-50 0z"/>`)}</g><path d="M0 512h1200v12H0z" fill="#3f3050"/><path d="M420 190v340M780 190v340" stroke="#6a4636" stroke-width="10"/>${shelf(130, '#8a5a3c')}${lamp(600, 34, 330)}` },
};
const PRETTY = {
  lights: () => `<path d="M0 30q150 60 300 0t300 0 300 0 300 0" stroke="#2a1c30" stroke-width="3" fill="none"/>${many(24, i => { const x = i * 50 + 25, y = 30 + Math.sin(x / 300 * Math.PI) * (Math.floor(x / 300) % 2 ? -30 : 30) * 1; return `<circle class="bulb" style="animation-delay:${-(i % 5) * 0.6}s" cx="${x}" cy="${(y + 7).toFixed(0)}" r="7" fill="${['#ffd56b', '#ff9a8c', '#8fe0c4', '#9fc4ff'][i % 4]}"/>`; })}`,
  ferns: () => [330, 870].map(x => `<path d="M${x} 0v190" stroke="#2a1c30" stroke-width="3"/><path d="M${x - 30} 190h60l-10 36h-40z" fill="#c8693c"/><g stroke="#4fa56a" stroke-width="7" fill="none" stroke-linecap="round"><path d="M${x} 190q-50-40-70 30M${x} 190q-30-50-44 60M${x} 190q50-40 70 30M${x} 190q30-50 44 60M${x} 190q-4-40 0-44"/></g>`).join(''),
};
const catArt = () => svg(110, 90, '<path class="tail" d="M84 74q24 4 20-24" stroke="#b8652e" stroke-width="10" fill="none" stroke-linecap="round"/><path d="M30 84q-4-40 26-42 34 2 32 42z" fill="#d98442"/><path d="M14 24l4-20 14 11h12L58 4l4 20q2 26-24 26T14 24z" fill="#d98442"/><path d="M24 30q5 5 10 0M42 30q5 5 10 0" stroke="#4a2a1c" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M35 37h6l-3 4z" fill="#f58aa8"/><path d="M40 84v-20M52 84v-18" stroke="#b8652e" stroke-width="5" stroke-linecap="round"/>', 'catArt');
