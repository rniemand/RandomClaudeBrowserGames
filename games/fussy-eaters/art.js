// All drawings, as SVG text. No rules and no page elements. Needs text.js.

const svg = (box, inside, more = '') => `<svg viewBox="${box}" aria-hidden="true" ${more}>${inside}</svg>`;

// ---------------------------------------------------------------- food, in a box of 32 by 32

const FOOD = {
  boots: '<path d="M9 4h10v13l8 4q3 2 3 6H9z" fill="#7a4a2b"/><path d="M9 4h10v4H9z" fill="#a86f45"/><path d="M8 26h22v3H8z" fill="#3c2417"/>',
  socks: '<path d="M11 3h10v14l-7 10q-4 4-9 1-3-4 1-7l5-5z" fill="#e5484d"/><path d="M11 3h10v4H11zM11 10h10v3H11z" fill="#fff1d6"/><path d="M5 28q-3-4 1-7l5 6q-3 3-6 1z" fill="#fff1d6"/>',
  buns: '<path d="M3 21C3 9 9 6 16 6s13 3 13 15q0 4-4 4H7q-4 0-4-4z" fill="#d98a3d"/><path d="M6 17C7 10 11 8 16 8q-7 3-7 9z" fill="#f3b566"/><path d="M13 12l6 5M19 11l-6 6" stroke="#fff1d6" stroke-width="2.5" stroke-linecap="round"/>',
  worms: '<path d="M5 25q4-10 8-5t7-3 6-9" fill="none" stroke="#e58aa0" stroke-width="7" stroke-linecap="round"/><path d="M9 18l3 5M17 17l4 4" stroke="#b95672" stroke-width="2"/><circle cx="26" cy="8" r="1.6" fill="#35204d"/>',
  mushrooms: '<path d="M12 16h8l2 12H10z" fill="#fff1d6"/><path d="M3 18C3 8 10 4 16 4s13 4 13 14z" fill="#d6453d"/><circle cx="11" cy="12" r="2.5" fill="#fff1d6"/><circle cx="20" cy="9" r="2" fill="#fff1d6"/><circle cx="23" cy="15" r="1.7" fill="#fff1d6"/>',
  jellies: '<path d="M8 25l3-14q1-4 5-4t5 4l3 14z" fill="#8b5cd6"/><path d="M11 22l2-10q1-2 3-2l-2 12z" fill="#c4a5f5"/><path d="M3 25h26v3H3z" fill="#fff1d6"/>',
};
const food = name => svg('0 0 32 32', FOOD[name]);

// A pizza with n of d slices, in a box of 40 by 40.
function pizza(n, d) {
  const at = (i, r) => `${(20 + r * Math.sin((i / d) * 2 * Math.PI)).toFixed(2)} ${(20 - r * Math.cos((i / d) * 2 * Math.PI)).toFixed(2)}`;
  const slices = Array.from({ length: d }, (_, i) => `<path d="M20 20L${at(i, 18)}A18 18 0 0 1 ${at(i + 1, 18)}z" fill="${i < n ? '#ffc94d' : 'none'}" stroke="#a4552a" stroke-width="${i < n ? 1.6 : 0.7}"/>${i < n ? `<circle cx="${at(i + 0.5, 11).replace(' ', '" cy="')}" r="${d > 8 ? 1.5 : 2.4}" fill="#d6453d"/>` : ''}`);
  return svg('0 0 40 40', slices.join(''));
}
// Cups with tenths marked, one for every started jug, up to five.
function cups(value) {
  const all = Math.min(5, Math.ceil(value));
  const one = i => {
    const full = Math.min(1, value - i) * 30;
    return `<g transform="translate(${i * 24})"><path d="M3 ${36 - full}h16v${full}H3z" fill="#ff8a3d"/><path d="M3 4v32h16V4" fill="none" stroke="#35204d" stroke-width="2"/>${Array.from({ length: 9 }, (_, t) => `<path d="M3 ${33 - t * 3}h${t === 4 ? 8 : 4}" stroke="#35204d" stroke-width=".8"/>`).join('')}</g>`;
  };
  return svg(`0 0 ${all * 24 - 2} 40`, Array.from({ length: all }, (_, i) => one(i)).join(''));
}

// ---------------------------------------------------------------- guests, in a box of 200 by 210

const BODY = {
  blob: '<path d="M28 196C16 112 44 44 100 44s84 68 72 152z"/>',
  tall: '<path d="M52 196V82C52 18 148 18 148 82v114z"/>',
  square: '<path d="M30 196V74q0-20 20-20h100q20 0 20 20v122z"/>',
  round: '<circle cx="100" cy="122" r="76"/>',
  pear: '<path d="M100 40c36 0 40 36 46 60 16 26 38 96 14 96H40c-24 0-2-70 14-96 6-24 10-60 46-60z"/>',
  fluffy: `<circle cx="100" cy="122" r="66"/>${Array.from({ length: 12 }, (_, i) => `<circle cx="${(100 + 60 * Math.sin((i * Math.PI) / 6)).toFixed(0)}" cy="${(122 - 60 * Math.cos((i * Math.PI) / 6)).toFixed(0)}" r="20"/>`).join('')}`,
};
const HEAD = {
  none: () => '',
  horns: (y, c) => `<path d="M66 ${y + 14}Q44 ${y - 6} 52 ${y - 28}q8 16 30 26zM134 ${y + 14}q22-20 14-42-8 16-30 26z" fill="#fff1d6"/>`,
  ears: (y, c) => `<ellipse cx="62" cy="${y + 4}" rx="18" ry="24" fill="${c}"/><ellipse cx="138" cy="${y + 4}" rx="18" ry="24" fill="${c}"/><ellipse cx="62" cy="${y + 4}" rx="9" ry="14" fill="#0003"/><ellipse cx="138" cy="${y + 4}" rx="9" ry="14" fill="#0003"/>`,
  antennae: (y, c) => `<path d="M84 ${y + 8}Q76 ${y - 14} 62 ${y - 20}M116 ${y + 8}q8-22 22-28" fill="none" stroke="${c}" stroke-width="7" stroke-linecap="round"/><circle cx="60" cy="${y - 20}" r="9" fill="#ffcf4d"/><circle cx="140" cy="${y - 20}" r="9" fill="#ffcf4d"/>`,
  tuft: (y, c) => `<path d="M80 ${y + 10}L72 ${y - 20}l18 14 10-26 10 26 18-14-8 30z" fill="${c}"/>`,
  spikes: (y, c) => `<path d="M56 ${y + 22}l-2-32 22 18 4-32 20 22 20-22 4 32 22-18-2 32z" fill="${c}"/>`,
  fin: (y, c) => `<path d="M76 ${y + 12}Q86 ${y - 34} 132 ${y - 26}q-18 14-8 38z" fill="${c}"/>`,
};
const TOP_OF = { blob: 44, tall: 34, square: 54, round: 46, pear: 40, fluffy: 44 };

function guest(g) {
  const eye = (x, y, r) => `<g class="eye"><circle cx="${x}" cy="${y}" r="${r}" fill="#fff"/><circle cx="${x + 1}" cy="${y + 2}" r="${r * 0.5}" fill="#25143a"/><circle cx="${x + 1 + r * 0.2}" cy="${y + 2 - r * 0.2}" r="${r * 0.17}" fill="#fff"/></g>`;
  const eyes = {
    1: eye(100, 86, 24),
    2: eye(80, 88, 16) + eye(120, 88, 16),
    3: eye(74, 92, 13) + eye(100, 78, 13) + eye(126, 92, 13),
    4: eye(84, 74, 10) + eye(116, 74, 10) + eye(76, 98, 11) + eye(124, 98, 11),
  }[g.eyes];
  const extra = {
    none: '',
    teeth: '',
    spots: '<g fill="#0002"><circle cx="70" cy="164" r="9"/><circle cx="92" cy="180" r="6"/><circle cx="130" cy="168" r="11"/></g>',
    stripes: '<path d="M66 160q34 12 68 0M66 178q34 12 68 0" fill="none" stroke="#0002" stroke-width="8" stroke-linecap="round"/>',
  }[g.extra];
  const teeth = g.extra === 'teeth' ? '<path d="M86 122l5 11 6-9zM104 124l6 9 5-11z" fill="#fff"/>' : '';
  const shade = `<g opacity=".13">${BODY[g.body]}</g>`;
  return svg('0 0 200 210', `
    <ellipse cx="100" cy="200" rx="78" ry="8" fill="#0003"/>
    <g class="arms" fill="none" stroke="${g.skin}" stroke-width="15" stroke-linecap="round"><path class="left" d="M48 140q-26 4-30 28"/><path class="right" d="M152 140q26 4 30 28"/></g>
    ${HEAD[g.top](TOP_OF[g.body], g.skin)}
    <g class="body"><g fill="${g.skin}">${BODY[g.body]}</g><g transform="translate(100 196) scale(.86 .4) translate(-100 -196)">${shade}</g>${extra}</g>
    ${eyes}
    <g class="mouth">
      <g class="smile"><path d="M76 120q24 22 48 0" fill="none" stroke="#25143a" stroke-width="6" stroke-linecap="round"/>${teeth}</g>
      <g class="open"><ellipse cx="100" cy="130" rx="25" ry="19" fill="#25143a"/><ellipse cx="100" cy="141" rx="14" ry="7" fill="#e8607a"/></g>
      <g class="hmm"><path d="M82 128q9-8 18 0t18 0" fill="none" stroke="#25143a" stroke-width="6" stroke-linecap="round"/></g>
    </g>`);
}

// ---------------------------------------------------------------- places, in a box of 400 by 400 of which the edges may be cut off

const repeat = (list, draw) => list.map(v => draw(...v)).join('');
const cloud = (x, y, s, fill = '#fff') => `<g transform="translate(${x} ${y}) scale(${s})" fill="${fill}"><circle r="16"/><circle cx="18" cy="-8" r="20"/><circle cx="40" r="16"/><path d="M0 0h40v16H0z"/></g>`;
const PLACE = [
  { sky: ['#8fb7d9', '#dcebf2'], ground: '#7f8ba0', draw: () => `${cloud(50, 60, 1.4, '#f4f8fb')}${cloud(280, 90, 1.2, '#f4f8fb')}${repeat([[10, 170, '#c96f5b'], [90, 200, '#e3b04f'], [250, 180, '#6fa08c'], [330, 160, '#c96f5b']], (x, y, c) => `<path d="M${x} 320V${y}l32-32 32 32v140z" fill="${c}"/><path d="M${x + 12} ${y + 16}h14v20h-14zM${x + 38} ${y + 16}h14v20h-14z" fill="#fff1d6"/>`)}` , front: '<ellipse cx="90" cy="366" rx="56" ry="11" fill="#b9d8ea"/><ellipse cx="310" cy="350" rx="44" ry="8" fill="#b9d8ea"/>' },
  { sky: ['#9ad7c9', '#eef6cf'], ground: '#4f8a4b', draw: () => repeat([[30, 150, 1.2, '#3f7a4a'], [110, 190, 1, '#5b9a50'], [280, 180, 1.05, '#5b9a50'], [360, 140, 1.25, '#3f7a4a']], (x, y, s, c) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-9 0h18v190H-9z" fill="#7d5636"/><circle cy="-14" r="46" fill="${c}"/><circle cx="-30" cy="16" r="30" fill="${c}"/><circle cx="30" cy="16" r="30" fill="${c}"/></g>`), front: '<g fill="#e5484d"><circle cx="60" cy="350" r="8"/><circle cx="330" cy="362" r="10"/></g>' },
  { sky: ['#6fb1f5', '#e3f2ff'], ground: '#ffffff', draw: () => `<circle cx="310" cy="80" r="34" fill="#ffd95e"/>${cloud(20, 120, 1.8)}${cloud(250, 190, 1.6)}${cloud(100, 230, 2, '#eef6ff')}${cloud(330, 280, 2.4, '#eef6ff')}`, front: `${cloud(10, 330, 2.2, '#f3f9ff')}${cloud(270, 340, 2.4, '#f3f9ff')}` },
  { sky: ['#7ea3d8', '#f2e3ee'], ground: '#f4fafd', draw: () => `<path d="M-20 320L90 130l70 100 90-150 170 240z" fill="#8d9fc4"/><path d="M90 130l-29 50 24-8 18 14 20-8zM250 80l-38 63 30-10 24 18 26-14z" fill="#fff"/><g fill="#fff">${repeat([[40, 60], [120, 90], [200, 40], [330, 70], [370, 150], [60, 190], [180, 160]], (x, y) => `<circle cx="${x}" cy="${y}" r="4"/>`)}</g>`, front: '<path d="M40 370l16-50 16 50zM330 366l18-56 18 56z" fill="#4c7a75"/>' },
  { sky: ['#ffb25e', '#ffe9b8'], ground: '#e2a552', draw: () => `<circle cx="80" cy="90" r="38" fill="#fff3c4"/><path d="M-20 330q90-90 190 0zM140 330q120-120 290 0z" fill="#d18f43"/>${repeat([[60, 230, 1], [345, 210, 1.2]], (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})" fill="none" stroke="#3e8a5c" stroke-width="20" stroke-linecap="round"><path d="M0 0v110M0 60h-28V34M0 76h28V44"/></g>`)}`, front: '' },
  { sky: ['#2f9fb5', '#a5e6de'], ground: '#f0d69a', draw: () => `<g fill="none" stroke="#1f7a70" stroke-width="14" stroke-linecap="round"><path d="M40 330q-24-50 0-90t0-90M80 330q20-40 0-80t4-60M350 330q-24-50 0-100t0-90"/></g><g fill="#ffffff80">${repeat([[130, 90, 9], [150, 150, 6], [290, 110, 11], [270, 60, 6], [200, 40, 7]], (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}"/>`)}</g><path d="M290 200q24-24 48 0l16-12v28l-16-10q-24 20-48-6z" fill="#ff9a56"/>`, front: '<path d="M320 340l7 14 16 2-12 11 3 16-14-8-14 8 3-16-12-11 16-2z" fill="#e5654f"/>' },
  { sky: ['#5b2a50', '#f08a4b'], ground: '#4a2f3f', draw: () => `<path d="M-20 330L130 120q20 14 40 0t40 0l210 210z" fill="#7a4152"/><path d="M130 120q20 14 40 0t40 0l14 22q-14 40-26 6-14 60-30 4-16 30-24-4z" fill="#ffc23d"/><g fill="#d9b3b3">${repeat([[150, 80, 20], [180, 50, 26], [215, 30, 22]], (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}"/>`)}</g>`, front: '<path d="M30 372q40-18 90 0zM270 372q50-22 100 0z" fill="#ffc23d"/>' },
  { sky: ['#1b1740', '#4a3b80'], ground: '#c8c4d8', draw: () => `<g fill="#fff">${repeat([[30, 50, 2], [90, 110, 3], [150, 40, 2], [210, 90, 2], [380, 60, 3], [350, 200, 2], [40, 210, 3], [130, 200, 2], [250, 30, 2]], (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}"/>`)}</g><circle cx="305" cy="110" r="42" fill="#4f9fe0"/><path d="M280 88q20-16 34 2t-8 24-26-6zM312 128q18-10 26 0-10 18-24 16z" fill="#7ccf7a"/>`, front: '<g fill="#a9a4c0"><ellipse cx="80" cy="350" rx="40" ry="10"/><ellipse cx="320" cy="362" rx="52" ry="12"/></g>' },
];
const place = stop => {
  const { sky, ground, draw, front } = PLACE[stop];
  return svg('0 0 400 400', `<defs><linearGradient id="sky${stop}" x2="0" y2="1"><stop stop-color="${sky[0]}"/><stop offset=".8" stop-color="${sky[1]}"/></linearGradient></defs><path d="M-400-400H800V800H-400z" fill="url(#sky${stop})"/>${draw()}<path d="M-400 316q300-24 600-8t600 0V800H-400z" fill="${ground}"/>${front}`, 'preserveAspectRatio="xMidYMax slice"');
};

// ---------------------------------------------------------------- the café, in a box of 400 by 440

function cafe(owned) {
  const has = id => owned.includes(id);
  const stripe = has('stripes');
  return svg('0 0 400 440', `
    <ellipse cx="200" cy="118" rx="104" ry="104" fill="#f7b32b"/>
    ${stripe ? '<path d="M200 14C120 40 120 196 200 222 280 196 280 40 200 14z" fill="#e5484d"/><path d="M200 14c-30 40-30 168 0 208 30-40 30-168 0-208z" fill="#fff1d6"/>' : '<path d="M130 60q24-32 60-30-40 20-48 60-20 0-12-30z" fill="#ffd36b"/>'}
    ${has('face') ? '<g><circle cx="166" cy="104" r="17" fill="#fff"/><circle cx="234" cy="104" r="17" fill="#fff"/><circle cx="169" cy="108" r="8" fill="#25143a"/><circle cx="237" cy="108" r="8" fill="#25143a"/><path d="M160 146q40 36 80 0" fill="none" stroke="#25143a" stroke-width="8" stroke-linecap="round"/></g>' : ''}
    ${has('crown') ? '<path d="M150 34l-10-34 28 14L200-8l32 22 28-14-10 34q-50-18-100 0z" fill="#ffe27a" stroke="#c98a1c" stroke-width="3"/><circle cx="200" cy="14" r="6" fill="#e5484d"/>' : ''}
    <path d="M128 196L104 284M272 196l24 88M176 220l-8 60M224 220l8 60" stroke="#6b4630" stroke-width="4"/>
    ${has('propeller') ? '<path d="M318 340h30" stroke="#6b4630" stroke-width="8"/><g class="spin"><path d="M350 340q-16-34 0-52 16 18 0 52zM350 340q-16 34 0 52 16-18 0-52z" fill="#c9d2dc"/></g><circle cx="350" cy="340" r="7" fill="#35204d"/>' : ''}
    <path d="M86 300l24-32h180l24 32z" fill="#8a4b32"/>
    ${has('duck') ? '<g><path d="M230 268q-8-24 14-24h26q12-2 14-10 8 34-22 34z" fill="#ffd83d"/><circle cx="238" cy="236" r="14" fill="#ffd83d"/><path d="M226 234l-14 4 14 5z" fill="#f08a24"/><circle cx="235" cy="233" r="2.5" fill="#25143a"/></g>' : ''}
    ${has('flag') ? '<path d="M130 268v-54" stroke="#6b4630" stroke-width="5"/><path class="wave" d="M132 214h50l-10 14 10 14h-50z" fill="#5b4bb5"/><ellipse cx="148" cy="228" rx="7" ry="5" fill="#fff"/><path d="M154 228h14" stroke="#fff" stroke-width="3"/>' : ''}
    <path d="M96 300h208v124H96z" fill="#2f8f8a"/><path d="M96 300h208v20H96z" fill="#0002"/>
    <path d="M118 344h96v50h-96z" fill="#ffe9b0"/><path d="M118 344h96v50h-96zM166 344v50" fill="none" stroke="#fff1d6" stroke-width="6"/>
    <path d="M236 346h46v78h-46z" fill="#8a4b32"/><circle cx="272" cy="388" r="4" fill="#ffd83d"/>
    ${Array.from({ length: 8 }, (_, i) => `<path d="M${84 + i * 29} 300h29v18q-14.500 18-29 0z" fill="${i % 2 ? '#fff1d6' : '#e5484d'}"/>`).join('')}
    ${has('lights') ? `<path d="M84 336q58 16 116 2t116-2" fill="none" stroke="#35204d" stroke-width="2"/>${[96, 126, 156, 186, 216, 246, 276, 304].map((x, i) => `<circle class="glow" style="animation-delay:${i * -0.3}s" cx="${x}" cy="${344 - (i > 3 ? 4 : 0)}" r="6" fill="${['#ffd83d', '#ff7a8a', '#7fe0ff'][i % 3]}"/>`).join('')}` : ''}
    ${has('bunting') ? `<path d="M104 284q96 30 192 0" fill="none" stroke="#35204d" stroke-width="2"/>${[122, 152, 182, 212, 242, 268].map((x, i) => `<path d="M${x} ${291 + Math.min(i, 5 - i) * 2.5}h16l-8 18z" fill="${['#7fe0ff', '#ffd83d', '#f28fb1'][i % 3]}"/>`).join('')}` : ''}
    ${has('flowers') ? `<path d="M112 392h108v14H112z" fill="#8a4b32"/>${[122, 142, 162, 182, 204].map((x, i) => `<path d="M${x} 392v-12" stroke="#3e8a3c" stroke-width="3"/><circle cx="${x}" cy="378" r="7" fill="${['#ff7a8a', '#fff', '#ffd83d'][i % 3]}"/><circle cx="${x}" cy="378" r="2.5" fill="#a4552a"/>`).join('')}` : ''}
    ${has('gnome') ? '<g><path d="M306 424q-2-34 14-34t14 34z" fill="#5b4bb5"/><circle cx="320" cy="386" r="10" fill="#f3c39a"/><path d="M310 388q10 26 20 0z" fill="#fff"/><path d="M308 382l12-32 12 32z" fill="#e5484d"/></g>' : ''}
    <path d="M80 424h240v12H80z" fill="#6b4630"/>`, 'overflow="visible"');
}
