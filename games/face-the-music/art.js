// Every drawing, as SVG text. No rules and no page.

const TINTS = { drums: '#ff5d4b', brass: '#ffc02e', strings: '#c08bff', wind: '#35d0a5' };
const INK = '#141a3d';

// A small mark for each section, so that it never depends on colour alone.
const MARKS = {
  drums: '<path d="M4 9v8c0 3 16 3 16 0V9" fill="currentColor"/><ellipse cx="12" cy="9" rx="8" ry="3.4" fill="#fff"/><path d="M4 2l7 6M20 2l-7 6" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>',
  brass: '<path d="M2 11h10c4 0 6-3 9-6v14c-3-3-5-6-9-6H2z" fill="currentColor"/><path d="M6 7v4M9.500 7v4" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"/>',
  strings: '<path d="M12 9c5-1 6 3 4 5 3 2 2 8-4 8s-7-6-4-8c-2-2-1-6 4-5z" fill="currentColor"/><path d="M12 1v13" stroke="currentColor" stroke-width="2.600"/>',
  wind: '<path d="M4 19L18 5l2 2L7 21z" fill="currentColor"/><path d="M16 3l5 5" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path d="M9 16h.1M12 13h.1M15 10h.1" stroke="#fff" stroke-width="2.200" stroke-linecap="round"/>',
};
const mark = section => `<svg class="mark ${section}" viewBox="0 0 24 24" aria-hidden="true">${MARKS[section]}</svg>`;

// ---- the band: 120 wide, 160 high, feet at 156 ----

const SKINS = ['#f2c4a0', '#8a5234', '#d99a6c', '#5d3826', '#f7d6bd'];
const limb = (d, colour, hand, x, y) => `<path d="${d}" fill="none" stroke="${colour}" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${x}" cy="${y}" r="6" fill="${hand}"/>`;
function person({ skin, coat, dark, hair = '', hat = '', wide = 0, trousers = '#2b3270', front = '', behind = '', eyes = true, mouth = 'M55 55q5 4 10 0' }) {
  const s = SKINS[skin];
  const l = 40 - wide;
  const r = 80 + wide;
  return `${behind}<path d="M${l + 5} 112h${r - l - 10}l-2 38h-12l-4-24-4 24h-14z" fill="${trousers}"/><path d="M${l + 3} 150h16v7h-20q0-6 4-7zM${r - 3} 150h-16v7h20q0-6-4-7z" fill="${INK}"/>
<path d="M${l} 76q20-12 ${r - l} 0l3 42q-23 8-${r - l + 6} 0z" fill="${coat}"/><path d="M60 70q12 0 20 6l3 42q-10 4-23 4z" fill="${dark}" opacity=".55" transform="translate(${wide * 0.6} 0)"/>
<path d="M60 74v44" stroke="#fff" stroke-width="2" opacity=".6"/><circle cx="60" cy="84" r="2.500" fill="#ffe08a"/><circle cx="60" cy="96" r="2.500" fill="#ffe08a"/><circle cx="60" cy="108" r="2.500" fill="#ffe08a"/>
<g class="head"><rect x="54" y="58" width="12" height="16" fill="${s}"/><circle cx="60" cy="45" r="19" fill="${s}"/>${hair}${eyes ? `<circle cx="53" cy="45" r="2.600" fill="${INK}"/><circle cx="67" cy="45" r="2.600" fill="${INK}"/>` : ''}<path d="${mouth}" fill="none" stroke="${INK}" stroke-width="2.400" stroke-linecap="round"/>${hat}</g>${front}`;
}
const shako = (c, plume) => `<path d="M43 34q17-7 34 0l3-24q-20-7-40 0z" fill="${c}"/><path d="M41 35q19-9 38 0l3 4q-22-8-44 0z" fill="${INK}"/><path d="M60 10q-7-12 2-18 9 6 2 18z" fill="${plume}"/><circle cx="60" cy="22" r="4" fill="#ffe08a"/>`;
const R1 = '#e0402f';
const R2 = '#a82318';
const Y1 = '#f2a71b';
const Y2 = '#b8740a';
const P1 = '#9a5fe0';
const P2 = '#6a37ad';
const G1 = '#1fa883';
const G2 = '#0f7358';
const PEOPLE = {
  you: () => person({ skin: 2, coat: '#f4f1ff', dark: '#b9bbe0', hat: shako(R1, '#ffc02e'), hair: '<path d="M41 44q-1-10 4-13h30q5 3 4 13-3-8-6-9H47q-3 1-6 9z" fill="#5b2e1d"/>',
    front: `<g class="drum"><circle cx="66" cy="104" r="33" fill="${R2}"/><circle cx="60" cy="104" r="33" fill="${R1}"/><circle cx="60" cy="104" r="26" fill="#fff6e0"/><path d="M60 88l4 11 12 .4-9 7 3 11-10-6-10 6 3-11-9-7 12-.4z" fill="#ffc02e"/></g>${limb('M38 82Q24 92 32 104', '#f4f1ff', SKINS[2], 34, 104)}<g class="arm"><path d="M97 92L78 100" stroke="#8a5a2b" stroke-width="4"/><circle cx="76" cy="101" r="7" fill="#fff"/>${limb('M82 82Q98 82 97 92', '#f4f1ff', SKINS[2], 97, 93)}</g>` }),
  pip: () => person({ skin: 1, coat: R1, dark: R2, trousers: '#38408c', hair: '<circle cx="42" cy="30" r="10" fill="#241512"/><circle cx="78" cy="30" r="10" fill="#241512"/><path d="M41 42q0-18 19-18t19 18q-8-9-19-9t-19 9z" fill="#241512"/>',
    front: `${limb('M42 82Q28 84 30 72', R1, SKINS[1], 30, 70)}<path d="M30 70l-14 24h28z" fill="none" stroke="#dfe6f5" stroke-width="4" stroke-linejoin="round"/><g class="arm">${limb('M78 82Q84 100 60 98', R1, SKINS[1], 58, 98)}<path d="M58 98L40 88" stroke="#dfe6f5" stroke-width="3.500" stroke-linecap="round"/></g>` }),
  olga: () => person({ skin: 4, coat: Y1, dark: Y2, wide: 9, hair: '<path d="M40 46q-3-24 20-24t20 24q-4-10-9-13-12 5-24 0-4 4-7 13z" fill="#e8893a"/><circle cx="60" cy="20" r="9" fill="#e8893a"/>', mouth: 'M56 55h8',
    behind: `<path d="M88 104V26" stroke="${Y2}" stroke-width="13"/><path d="M62 4q26 22 26 40t24-40z" fill="#ffd257"/><ellipse cx="87" cy="5" rx="26" ry="9" fill="${Y2}"/>`,
    front: `<path d="M88 60v40q0 24-24 24t-24-22q0-16 16-16t16 14-10 12" fill="none" stroke="#ffd257" stroke-width="10" stroke-linecap="round"/><path d="M66 60q14 4 22-2" stroke="#ffd257" stroke-width="5" fill="none"/>${limb('M33 84Q26 100 42 104', Y1, SKINS[4], 44, 104)}<g class="arm">${limb('M88 84Q96 98 78 102', Y1, SKINS[4], 76, 102)}</g>` }),
  fenn: () => person({ skin: 0, coat: P1, dark: P2, hair: '<path d="M39 44q-2-24 22-22 20 1 19 24-6-3-8-12-12 4-22-2-8 3-11 12z" fill="#3a2318"/>',
    front: `<g transform="rotate(-24 50 74)"><path d="M56 62c14-4 16 8 11 12 6 4 3 18-11 16-14 2-17-12-11-16-5-4-3-16 11-12z" fill="#b5562a" transform="rotate(90 56 76)"/><path d="M52 76H14" stroke="#4a2415" stroke-width="5"/><path d="M12 72h6v8h-6z" fill="#4a2415"/></g>${limb('M40 82Q18 100 18 88', P1, SKINS[0], 19, 88)}<g class="arm"><path d="M26 58L82 90" stroke="#f3e2c0" stroke-width="3"/>${limb('M80 82Q96 100 82 91', P1, SKINS[0], 80, 90)}</g>` }),
  wim: () => person({ skin: 0, coat: G1, dark: G2, trousers: '#6b5436', hair: '<path d="M39 42q0-20 21-20t21 20q-8-6-21-6t-21 6z" fill="#f0c34a"/><circle cx="53" cy="45" r="7" fill="none" stroke="#141a3d" stroke-width="2"/><circle cx="67" cy="45" r="7" fill="none" stroke="#141a3d" stroke-width="2"/><path d="M59 45h2" stroke="#141a3d" stroke-width="2"/>', mouth: 'M58 56h4',
    front: `<path d="M57 57h6l3 48H54z" fill="#f5e3bd"/><path d="M60 72v.1M60 80v.1M60 88v.1M60 96v.1" stroke="#7a5320" stroke-width="3.500" stroke-linecap="round"/>${limb('M41 82Q34 98 54 94', G1, SKINS[0], 55, 93)}<g class="arm">${limb('M79 82Q88 92 66 80', G1, SKINS[0], 65, 80)}</g>` }),
  baz: () => person({ skin: 3, coat: R1, dark: R2, wide: 5, hat: '<path d="M39 38q0-20 21-20t21 20z" fill="#38408c"/><path d="M37 35h46v7H37z" fill="#5560bd"/>', mouth: 'M52 54q8 8 16 0z',
    front: `${limb('M36 82Q20 88 28 98', R1, SKINS[3], 28, 98)}<g class="lid"><ellipse cx="38" cy="100" rx="10" ry="25" fill="#8f9bb8"/><ellipse cx="34" cy="100" rx="9" ry="25" fill="#c3cde0"/></g><g class="arm">${limb('M84 82Q100 88 92 98', R1, SKINS[3], 92, 98)}<ellipse cx="82" cy="100" rx="10" ry="25" fill="#c3cde0"/><ellipse cx="86" cy="100" rx="9" ry="25" fill="#8f9bb8"/></g>` }),
  nell: () => person({ skin: 2, coat: Y1, dark: Y2, hat: shako('#2b3270', R1), hair: '<path d="M41 38h38q3 14-1 24-2-14-5-21H47q-3 7-5 21-4-10-1-24z" fill="#1c1430"/>', mouth: 'M57 55h6',
    front: `<path d="M62 56H16" stroke="#ffd257" stroke-width="6"/><path d="M20 56Q6 52 0 40v32q6-12 20-16z" fill="#ffd257"/><path d="M28 56q0 14 10 14h10q8 0 8-14" fill="none" stroke="${Y2}" stroke-width="4.500"/>${limb('M41 82Q26 82 34 68', Y1, SKINS[2], 35, 66)}<g class="arm">${limb('M79 82Q84 72 50 62', Y1, SKINS[2], 48, 62)}</g>` }),
  otto: () => person({ skin: 4, coat: P1, dark: P2, hair: '<path d="M38 52q-6-34 22-32 28-2 22 32-3-14-10-20-12 6-24 0-7 6-10 20z" fill="#c9cfe0"/><circle cx="60" cy="17" r="8" fill="#c9cfe0"/>',
    front: `<path d="M62 84c20-5 22 12 15 19 10 8 8 34-15 33-23 1-25-25-15-33-7-7-5-24 15-19z" fill="#8e3f1c"/><path d="M62 84c20-5 22 12 15 19 10 8 8 34-15 33z" fill="#6f2d12"/><path d="M62 118V44" stroke="#3a1a0e" stroke-width="6"/><path d="M62 136v18" stroke="#c9cfe0" stroke-width="3"/>${limb('M40 82Q30 66 58 64', P1, SKINS[4], 60, 64)}<g class="arm"><path d="M36 112h56" stroke="#f3e2c0" stroke-width="3.500"/>${limb('M80 82Q104 100 92 112', P1, SKINS[4], 92, 112)}</g>` }),
  idris: () => person({ skin: 0, coat: G1, dark: G2, wide: 6, trousers: SKINS[0], hair: '<path d="M42 52q0 24 18 24t18-24q-6 6-18 5-12 1-18-5z" fill="#c8501f"/>', hat: '<path d="M38 36q2-17 24-16 20 0 20 14-20-6-44 2z" fill="#22306e"/><circle cx="62" cy="19" r="5" fill="#ff5d4b"/>', mouth: 'M57 57h6',
    behind: `<path d="M84 78L74 14M92 80l2-62M100 84l16-52" stroke="${INK}" stroke-width="5"/><path d="M74 14l-1-8M94 18V9M116 32l3-8" stroke="#f3e2c0" stroke-width="7"/>`,
    front: `<path d="M33 106q27 8 54 0l4 24q-31 8-62 0z" fill="#b5322a"/><path d="M44 109l-2 22M60 111v22M76 109l2 22M31 119q29 8 58 0" stroke="#ffc02e" stroke-width="2" opacity=".7"/><path d="M58 72q38-6 40 14t-32 18q-20-6-8-32z" fill="#2c7a52"/><path d="M60 58l6 18" stroke="${INK}" stroke-width="4"/><path d="M62 98l-14 26" stroke="${INK}" stroke-width="5"/>${limb('M35 84Q30 108 50 114', G1, SKINS[0], 52, 114)}<g class="arm">${limb('M85 84Q92 104 62 106', G1, SKINS[0], 59, 106)}</g>` }),
  rosa: () => person({ skin: 1, coat: Y1, dark: Y2, hair: '<path d="M36 50q-6-32 24-31 30-1 24 31-2 10-8 12 4-18-4-28-12 5-24 0-8 10-4 28-6-2-8-12z" fill="#7a1f2e"/>', mouth: 'M57 55h6',
    front: `<path d="M64 54H-10q-9 0-9 8t9 8H40" fill="none" stroke="#ffd257" stroke-width="5" class="slide"/><path d="M64 60h22q10 0 10-9t-10-9" fill="none" stroke="${Y2}" stroke-width="5"/><path d="M88 42q-8-10-16-12" stroke="#ffd257" stroke-width="5" fill="none"/>${limb('M41 82Q38 74 52 62', Y1, SKINS[1], 53, 61)}<g class="arm">${limb('M80 82Q70 92 26 72', Y1, SKINS[1], 24, 71)}</g>` }),
  kit: () => person({ skin: 3, coat: P1, dark: P2, trousers: '#4b5bb5', hat: '<path d="M34 34q26-10 52 0 4 4-2 6-24-9-48 0-6-2-2-6z" fill="#e8c56b"/><path d="M45 32q2-20 15-14 13-6 15 14-15-5-30 0z" fill="#e8c56b"/><path d="M45 31q15-5 30 0v-5q-15-5-30 0z" fill="#ff5d4b"/>', mouth: 'M53 54q8 6 14-1',
    front: `<path d="M56 98L10 62" stroke="#7a4a22" stroke-width="6"/><path d="M12 55l-8 8 6 7 9-8z" fill="#7a4a22"/><circle cx="66" cy="104" r="21" fill="#c3cde0"/><circle cx="66" cy="104" r="17" fill="#fff6e0"/><path d="M70 108L14 65" stroke="${INK}" stroke-width="1.200"/>${limb('M40 82Q18 92 28 78', P1, SKINS[3], 28, 77)}<g class="arm">${limb('M80 82Q98 98 72 102', P1, SKINS[3], 70, 102)}</g>` }),
  mo: () => person({ skin: 1, coat: G1, dark: G2, eyes: false, hair: '<path d="M41 40q0-19 19-19t19 19q-8-7-19-7t-19 7z" fill="#241512"/><path d="M43 41h15v7q-7 4-13 0zM62 41h15l-2 7q-6 4-13 0z" fill="#141a3d"/><path d="M41 42h38" stroke="#141a3d" stroke-width="3"/>', mouth: 'M57 56h5',
    front: `<path d="M58 57q-14 0-13 12l3 46q2 14 15 14t13-14l2-10" fill="none" stroke="#ffd257" stroke-width="8" stroke-linecap="round"/><path d="M68 108q12-2 20-14l4 22q-10 8-22 4z" fill="#ffd257"/><path d="M47 80v.1M48 92v.1M49 104v.1" stroke="${Y2}" stroke-width="6" stroke-linecap="round"/>${limb('M41 82Q30 96 45 102', G1, SKINS[1], 47, 102)}<g class="arm">${limb('M79 82Q82 92 50 82', G1, SKINS[1], 49, 82)}</g>` }),
  agnes: () => person({ skin: 4, coat: R1, dark: R2, hair: '<path d="M39 48q-5-28 21-28t21 28q-5-10-9-14-12 5-24 0-5 4-9 14z" fill="#f4f1ff"/>',
    behind: `<path d="M8 154V20h92v134" fill="none" stroke="#6b3a1c" stroke-width="7"/><path d="M30 22v14M78 22v14" stroke="#dfe6f5" stroke-width="2"/><circle cx="56" cy="76" r="44" fill="${Y2}"/><circle cx="52" cy="76" r="42" fill="#ffc02e"/><circle cx="52" cy="76" r="27" fill="#ffd97a"/><circle cx="52" cy="76" r="11" fill="${Y1}"/>`,
    front: `${limb('M42 84Q34 100 40 108', R1, SKINS[4], 40, 108)}<g class="arm">${limb('M80 84Q100 90 98 74', R1, SKINS[4], 98, 72)}<path d="M98 80V50" stroke="#6b3a1c" stroke-width="5"/><rect x="88" y="36" width="20" height="18" rx="7" fill="#f4f1ff"/></g>` }),
};
const DRAWN = {};
const musician = id => (DRAWN[id] ??= `<svg class="musician" viewBox="-22 -12 144 172" aria-hidden="true">${PEOPLE[id]()}</svg>`);

// ---- monsters: 200 by 200, standing on 190 ----

const sleepy = (x, y, gap, r = 12) => [x - gap, x + gap].map(cx => `<circle cx="${cx}" cy="${y}" r="${r}" fill="#fff"/><circle cx="${cx - r * 0.2}" cy="${y + r * 0.25}" r="${r * 0.5}" fill="${INK}"/><path d="M${cx - r} ${y}a${r} ${r} 0 0 1 ${2 * r} 0z" fill="#0000" class="lid" style="fill:var(--lid)"/>`).join('');
const shush = (x, y) => `<path d="M${x - 9} ${y}q9-7 18 0" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`;
const feet = (l, r, c = INK) => `<ellipse cx="${l}" cy="188" rx="17" ry="8" fill="${c}"/><ellipse cx="${r}" cy="188" rx="17" ry="8" fill="${c}"/>`;
const BEASTS = {
  fluff: ['#cfd8ee', `<path d="M78 170v16M122 170v16" stroke="${INK}" stroke-width="8"/>${feet(74, 126)}<path d="M100 40c24-14 48 2 46 24 24 4 30 36 10 50 8 26-16 46-40 36-12 14-38 12-46-2-28 8-46-18-34-40-18-20-6-48 18-48 0-22 28-34 46-20z" fill="#fff"/><path d="M146 64c24 4 30 36 10 50 8 26-16 46-40 36-12 14-38 12-46-2 50 6 84-24 76-84z" fill="#cfd8ee"/>${sleepy(96, 96, 22, 14)}${shush(94, 126)}`],
  pillow: ['#8fb4f0', `${feet(70, 130, '#3e5fae')}<path d="M24 46q-10-20 14-16 62 14 124 0 24-4 14 16-10 50 0 102 8 22-14 18-62-12-124 0-22 4-14-18 10-52 0-102z" fill="#8fb4f0"/><path d="M162 30q24-4 14 16-10 50 0 102 8 22-14 18-20-4-42-5 30-60 42-131z" fill="#6a92da"/><path d="M36 60q8 40 0 78M60 40q40 6 80 0" stroke="#fff" stroke-width="4" fill="none" stroke-dasharray="9 9"/>${sleepy(96, 92, 26, 16)}<path d="M82 128q14 12 28 0z" fill="${INK}"/>`],
  slipper: ['#ff8f7a', `<path d="M10 176q-6-40 26-58 26-14 38-50 6-20 34-14 40 8 54 56 26 14 28 66 0 12-14 12H24q-13 0-14-12z" fill="#ff8f7a"/><path d="M108 54q40 8 54 56 26 14 28 66 0 12-14 12h-40q20-70-28-134z" fill="#e0654f"/><path d="M8 172h184v10q0 10-14 10H22q-14 0-14-10z" fill="#7a3b46"/><path d="M64 84q8-44 50-34 42 8 54 56-14-22-46-28-30-6-58 6z" fill="#fff3e6"/><circle cx="40" cy="128" r="17" fill="#fff3e6"/>${sleepy(106, 122, 21, 14)}${shush(104, 152)}`],
  book: ['#3fae8a', `${feet(74, 126)}<path d="M40 24h112q10 0 10 10v130q0 12-12 12H40z" fill="#2c8468"/><path d="M50 158h108v14H50z" fill="#fff6e0"/><path d="M34 34q0-12 12-12h100v136H46q-12 0-12 12z" fill="#3fae8a"/><path d="M34 34q0-12 12-12h8v136h-8q-12 0-12 12z" fill="#236b54"/><path d="M118 14h16v42l-8-8-8 8z" fill="#ff5d4b"/>${sleepy(100, 88, 22, 15)}<path d="M86 122q14-10 28 0" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`],
  snail: ['#ffcf8a', `<path d="M6 188q0-20 26-22l16-76q2-14 16-10 10 4 6 18l-6 56h110q20 4 20 34z" fill="#ffcf8a"/><path d="M44 84l-12-26M66 82l6-28" stroke="#ffcf8a" stroke-width="7" stroke-linecap="round"/><circle cx="126" cy="114" r="56" fill="#a563c9"/><path d="M126 58a56 56 0 0 1 0 112q34-50 0-112z" fill="#8246a6"/><path d="M126 114q0-14 14-12 16 4 14 22-4 22-28 20-26-4-26-32 2-30 34-32" fill="none" stroke="#ffd9f2" stroke-width="7" stroke-linecap="round"/><g transform="translate(-48 -34)">${sleepy(100, 88, 20, 12)}</g>${shush(48, 116)}`],
  cap: ['#d9e4ff', `<path d="M38 190V96q0-62 62-62t62 62v94l-20-16-21 16-21-16-21 16-21-16z" fill="#f1f5ff"/><path d="M100 34q62 0 62 62v94l-20-16-21 16q22-70-21-156z" fill="#c5d2f5"/><path d="M34 74q14-60 72-62 44 2 74 48-6 2-12-2-30-18-46-6l34 24q-60-26-122-2z" fill="#4a58c9"/><circle cx="180" cy="66" r="13" fill="#fff"/><path d="M34 72q62-26 126 2v14q-64-26-126-2z" fill="#fff"/>${sleepy(96, 112, 23, 14)}<ellipse cx="94" cy="142" rx="9" ry="11" fill="${INK}"/>`],
  owl: ['#b07a4a', `<path d="M76 172v14M124 172v14" stroke="#ffb71b" stroke-width="9"/><path d="M42 40l22 14q36-14 72 0l22-14q10 26 6 50 12 88-64 88T36 90q-4-24 6-50z" fill="#b07a4a"/><path d="M158 40q10 26 6 50 12 88-64 88 60-40 36-124z" fill="#8a5a31"/><ellipse cx="98" cy="140" rx="34" ry="32" fill="#f0d6a8"/><path d="M84 130q7 8 14 0 7 8 14 0M84 148q7 8 14 0 7 8 14 0" stroke="#b07a4a" stroke-width="4" fill="none"/>${sleepy(98, 84, 27, 23)}<path d="M90 98h16l-8 16z" fill="#ffb71b"/><path d="M22 84q0-66 78-66t78 66" fill="none" stroke="#2b3270" stroke-width="9"/><rect x="10" y="72" width="28" height="42" rx="13" fill="#ff5d4b"/><rect x="162" y="72" width="28" height="42" rx="13" fill="#c93a2a"/>`],
  moth: ['#e7c8a0', `<g class="wings"><path d="M96 90Q40 20 8 50q-10 34 26 56-20 40 18 52 30 0 44-48z" fill="#d39a62"/><path d="M104 90q56-70 88-40 10 34-26 56 20 40-18 52-30 0-44-48z" fill="#b57a45"/><circle cx="44" cy="72" r="14" fill="#fff3e6"/><circle cx="156" cy="72" r="14" fill="#fff3e6"/><circle cx="44" cy="72" r="6" fill="${INK}"/><circle cx="156" cy="72" r="6" fill="${INK}"/></g><ellipse cx="100" cy="112" rx="30" ry="58" fill="#e7c8a0"/><path d="M100 54a30 58 0 0 1 0 116q22-60 0-116z" fill="#cfa877"/><path d="M90 58Q80 30 60 28M110 58q10-28 30-30" stroke="${INK}" stroke-width="5" fill="none" stroke-linecap="round"/>${sleepy(99, 90, 14, 12)}${shush(98, 116)}<path d="M76 134q24 10 48 0M78 148q22 10 44 0" stroke="#a87848" stroke-width="6" fill="none"/>`],
  tourist: ['#ffd9b8', `<path d="M76 150l-2 36M122 150l4 36" stroke="#ffd9b8" stroke-width="14"/><path d="M60 182h26v8H56zM114 182h26l4 8h-30z" fill="#7a4a22"/><path d="M52 92q48-18 96 0l8 66q-56 14-112 0z" fill="#ffc02e"/><path d="M70 104l8 10-8 10-8-10zM104 116l8 10-8 10-8-10zM136 100l8 10-8 10-8-10zM78 138l6 8-6 8-6-8z" fill="#ff5d4b"/><circle cx="98" cy="62" r="32" fill="#ffd9b8"/><path d="M44 46q54-22 108 0-10 12-54 10-44 2-54-10z" fill="#fff"/><path d="M66 44q4-34 32-34t32 34q-32-10-64 0z" fill="#fff"/><path d="M66 42q32-10 64 0v-8q-32-10-64 0z" fill="#1fa883"/><circle cx="86" cy="66" r="4" fill="${INK}"/><circle cx="112" cy="66" r="4" fill="${INK}"/><ellipse cx="99" cy="81" rx="6" ry="7" fill="${INK}"/><rect x="74" y="112" width="48" height="32" rx="6" fill="#2b3270"/><circle cx="98" cy="128" r="11" fill="#8fb4f0"/>`],
  neighbour: ['#f0a58a', `<path d="M72 160v26M124 160v26" stroke="#8fb4f0" stroke-width="22"/>${feet(66, 132, '#ff8f7a')}<path d="M42 92q56-26 114 0l12 76q-68 16-138 0z" fill="#7d6bd6"/><path d="M100 82q30 0 56 10l12 76q-30 8-68 8z" fill="#5f4db5"/><path d="M84 82l16 30 16-30z" fill="#fff"/><path d="M50 130h100" stroke="#ffc02e" stroke-width="8"/><circle cx="100" cy="56" r="36" fill="#f0a58a"/><path d="M64 50q-4 8 0 16M136 50q4 8 0 16" stroke="#8a8fae" stroke-width="9" stroke-linecap="round"/><path d="M74 46l20 8M126 46l-20 8" stroke="${INK}" stroke-width="6" stroke-linecap="round"/><circle cx="86" cy="60" r="4.500" fill="${INK}"/><circle cx="114" cy="60" r="4.500" fill="${INK}"/><path d="M84 80q16-12 32 0z" fill="${INK}"/><g class="fist"><path d="M46 104Q16 90 22 58" stroke="#7d6bd6" stroke-width="20" fill="none" stroke-linecap="round"/><circle cx="22" cy="46" r="17" fill="#f0a58a"/><path d="M12 44h20M12 52h20" stroke="#c97a5f" stroke-width="3"/></g><path d="M154 104q28 14 14 44" stroke="#5f4db5" stroke-width="20" fill="none" stroke-linecap="round"/>`],
  cushion: ['#e85a86', `${feet(64, 136, '#8f2450')}<path d="M16 60Q4 30 34 38q66 14 132 0 30-8 18 22-14 46 0 88 12 30-18 24-66-14-132 0-30 6-18-24 14-42 0-88z" fill="#e85a86"/><path d="M166 38q30-8 18 22-14 46 0 88 12 30-18 24-24-6-52-8 46-54 52-126z" fill="#c03d68"/><path d="M12 34l14 14M188 34l-14 14M12 176l14-14M188 176l-14-14" stroke="#ffc02e" stroke-width="13" stroke-linecap="round"/><circle cx="98" cy="58" r="9" fill="#ffc02e"/>${sleepy(98, 100, 32, 21)}<path d="M76 142q22 16 44 0z" fill="${INK}"/><path d="M34 66q10 40 0 80M166 66q-10 40 0 80" stroke="#ff9dbb" stroke-width="4" fill="none"/>`],
  librarian: ['#e9c6a6', `<path d="M60 96q40-18 80 0l22 92H38z" fill="#2f7d6b"/><path d="M100 88q24 0 40 8l22 92h-62z" fill="#1f5c4e"/><circle cx="100" cy="60" r="35" fill="#e9c6a6"/><path d="M62 62q-8-42 38-42t38 42q-6-18-16-22-22 8-44 0-10 4-16 22z" fill="#8f94b5"/><circle cx="100" cy="16" r="16" fill="#8f94b5"/><path d="M92 6l28 18" stroke="#ff5d4b" stroke-width="5"/><path d="M66 54h28l-4 18H72zM106 54h28l-6 18h-18zM94 58h12" fill="#fff" stroke="${INK}" stroke-width="4"/><circle cx="82" cy="63" r="4" fill="${INK}"/><circle cx="118" cy="63" r="4" fill="${INK}"/><path d="M92 86q8-5 16 0" stroke="${INK}" stroke-width="4" fill="none"/><g class="fist"><path d="M62 108q-24 20 30 6" stroke="#2f7d6b" stroke-width="17" fill="none" stroke-linecap="round"/><path d="M98 112V80" stroke="#e9c6a6" stroke-width="9" stroke-linecap="round"/></g><rect x="118" y="112" width="42" height="54" rx="4" fill="#ff5d4b" transform="rotate(8 139 139)"/><rect x="124" y="122" width="26" height="8" fill="#fff6e0" transform="rotate(8 139 139)"/>`],
  lugs: ['#b9d06a', `${feet(74, 128)}<g class="ears"><path d="M50 76Q-12 20 6 104q10 34 48 20z" fill="#b9d06a"/><path d="M40 82q-34-26-24 20 8 18 26 12z" fill="#f5a3a3"/><path d="M150 76q62-56 44 28-10 34-48 20z" fill="#94ab48"/><path d="M160 82q34-26 24 20-8 18-26 12z" fill="#d98282"/></g><path d="M50 128q50-20 100 0l10 56H40z" fill="#4b3aa8"/><path d="M56 128l44 24 44-24-44-10z" fill="#fff"/><path d="M100 34q56 0 54 54t-54 54-54-54 54-54z" fill="#b9d06a"/><path d="M100 34q56 0 54 54t-54 54q44-46 0-108z" fill="#94ab48"/><path d="M62 38l8-26 18 14 12-20 12 20 18-14 8 26q-38-12-76 0z" fill="#ffc02e"/><g class="open">${sleepy(98, 86, 23, 15)}</g><path d="M84 118q14-9 28 0" stroke="${INK}" stroke-width="5" fill="none" stroke-linecap="round"/><g class="hands"><circle cx="38" cy="92" r="25" fill="#b9d06a"/><circle cx="162" cy="92" r="25" fill="#94ab48"/><path d="M28 78v24M40 74v26M160 74v26M172 78v24" stroke="#7b8f36" stroke-width="4" stroke-linecap="round"/></g>`],
  giant: ['#8fa3c9', `<path d="M12 188q-8-60 40-76 48-30 100-4 46 14 40 80z" fill="#e85a86"/><path d="M152 108q46 14 40 80h-60q38-30 20-80z" fill="#c03d68"/><path d="M34 140l18 12M70 124l12 18M116 126l-4 20M160 140l-14 14M60 168h20M110 166h24" stroke="#ffc02e" stroke-width="9" stroke-linecap="round"/><circle cx="94" cy="76" r="50" fill="#8fa3c9"/><path d="M94 26a50 50 0 0 1 0 100q38-46 0-100z" fill="#7085b0"/><path d="M46 60q10-46 58-42 40 2 74 46-14 6-28-4-20-14-34-10l26 12q-50-18-96-2z" fill="#1fa883"/><circle cx="180" cy="68" r="13" fill="#fff"/><path d="M64 80q9 9 18 0M100 80q9 9 18 0" stroke="${INK}" stroke-width="5" fill="none" stroke-linecap="round"/><ellipse class="snore" cx="92" cy="106" rx="12" ry="10" fill="${INK}"/><circle cx="91" cy="92" r="9" fill="#a9bbdc"/><g class="zed" fill="#fff"><path d="M140 6h22v6l-12 14h12v7h-23v-6l12-14h-11z"/></g>`],
  hush: ['#3a3170', `<path d="M4 190Q2 132 34 120q-14-86 66-104 80 18 66 104 32 12 30 70l-24-18-24 18-24-18-24 18-24-18-24 18-24-18z" fill="#3a3170"/><path d="M100 16q80 18 66 104 32 12 30 70l-24-18-24 18-24-18q30-90-24-156z" fill="#29215a"/><path d="M60 92q0-52 40-56 40 4 40 56 0 50-40 54-40-4-40-54z" fill="#120d33"/><g class="open"><ellipse cx="82" cy="84" rx="11" ry="14" fill="#fff"/><ellipse cx="118" cy="84" rx="11" ry="14" fill="#fff"/><circle cx="82" cy="88" r="5" fill="${INK}"/><circle cx="118" cy="88" r="5" fill="${INK}"/></g><path d="M100 140v-30" stroke="#d9d2ff" stroke-width="9" stroke-linecap="round"/><path d="M86 116q14-7 28 0" stroke="#d9d2ff" stroke-width="4" fill="none"/><path d="M60 158q10-24 40-18" stroke="#4d4390" stroke-width="22" fill="none" stroke-linecap="round"/><g class="hands"><ellipse cx="50" cy="84" rx="22" ry="27" fill="#5a4fa3"/><ellipse cx="150" cy="84" rx="22" ry="27" fill="#4d4390"/></g>`],
};
const beast = id => `<svg class="beast ${id}" viewBox="0 0 200 200" style="--lid:${BEASTS[id][0]}" aria-hidden="true">${BEASTS[id][1]}</svg>`;

// ---- the street behind it all ----

const uri = svg => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
// sky, far, houses, their darker side, windows, road
const LOOKS = [
  ['#5b7fe0', '#6f92ec', '#3d55b0', '#31469a', '#ffd97a', '#28357f'],
  ['#f08a5d', '#f7a274', '#b1485b', '#963a50', '#ffe6a8', '#5c2246'],
  ['#4fb3a9', '#69c5b8', '#257a80', '#1c666f', '#ffe08a', '#13474f'],
  ['#8a6fd1', '#9d84de', '#57409c', '#483486', '#ffc6d9', '#2e2061'],
  ['#e9a93a', '#f2bb55', '#c2662b', '#a85323', '#fff3c9', '#6e3118'],
  ['#5aa2c9', '#74b6d8', '#2c5f8a', '#244f77', '#ffdf9a', '#16334f'],
  ['#3f7d55', '#51936a', '#21523d', '#194433', '#f7f0a0', '#0f2c22'],
  ['#d1688a', '#e08099', '#8b2f63', '#762553', '#ffdca8', '#47143a'],
];
function scenery(place) {
  const [sky, far, wall, shade, light, road] = LOOKS[place % LOOKS.length];
  const chance = dice(place + 7);
  let back = '';
  for (let x = 0; x < 800; x += 80) {
    const h = chance.between(90, 200);
    back += `<path d="M${x} 300V${300 - h}l40-${chance.between(10, 46)} 40 ${chance.between(10, 40)}V300z" fill="${far}"/>`;
  }
  let front = '';
  for (let x = 0; x < 800;) {
    const w = Math.min(800 - x, chance.between(100, 170));
    const h = chance.between(110, 210);
    const top = 300 - h;
    const roof = chance.upTo(3);
    front += `<path d="M${x} 300V${top}h${w}v${h}z" fill="${wall}"/><path d="M${x + w - 18} 300V${top}h18v${h}z" fill="${shade}"/>`;
    front += roof === 0 ? `<path d="M${x - 6} ${top}l${w / 2 + 6}-52 ${w / 2 + 6} 52z" fill="${shade}"/>` : roof === 1 ? `<path d="M${x - 5} ${top - 12}h${w + 10}v16H${x - 5}z" fill="${shade}"/><path d="M${x + 16} ${top - 44}h20v36h-20z" fill="${shade}"/>` : `<path d="M${x} ${top}q${w / 2}-60 ${w} 0z" fill="${shade}"/>`;
    for (let y = top + 20; y < 262; y += 44) for (let i = x + 16; i < x + w - 34; i += 38) front += `<path d="M${i} ${y}h20v26h-20z" fill="${chance.upTo(3) ? light : shade}"/>`;
    x += w;
  }
  const wrap = (body, h) => uri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 ${h}" preserveAspectRatio="xMidYMax slice">${body}</svg>`);
  return { sky, road, far: wrap(back, 300), near: wrap(front, 300) };
}
