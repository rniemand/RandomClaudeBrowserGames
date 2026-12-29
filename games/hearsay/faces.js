// Hearsay: the villagers' portraits, cut like simple block prints. Each is an SVG on a 60 by 60 square.

const INK = '#22242c', PAPER = '#fbf4e2', RED = '#c2402c';
// One for each of CAST. `w` is half the width of the head, `back` is hair behind it and `top` hair over it.
const LOOKS = [
  { skin: '#f0c9a4', coat: '#d79a2b', w: 13, hair: '#8f4a24', back: 'bun', top: 'part', mouth: 'smile', cheeks: true },
  { skin: '#e2ae85', coat: '#7d8a94', w: 14, hair: INK, back: '', top: 'bald', beard: 'full', mouth: 'flat' },
  { skin: '#f3d3b3', coat: '#5b8a64', w: 12, hair: '#dba53a', back: 'plaits', top: 'fringe', mouth: 'smile', cheeks: true },
  { skin: '#8a5a3c', coat: '#a8553c', w: 13, hair: INK, back: 'round', top: 'part', mouth: 'flat' },
  { skin: '#ecd2bb', coat: '#4a4e5c', w: 11, hair: '#b9b4a8', back: '', top: 'wisps', mouth: 'frown', long: true },
  { skin: '#cf9566', coat: '#3f7488', w: 12, hair: INK, back: '', top: 'spikes', mouth: 'smile', brows: true },
  { skin: '#6e4630', coat: '#8a3d2e', w: 14, hair: INK, back: '', top: 'crop', beard: 'chin', mouth: 'smile', brows: true },
  { skin: '#f0cdb0', coat: '#7a5a80', w: 12, hair: '#b9b4a8', back: 'bun', top: 'fringe', mouth: 'flat', long: true },
  { skin: '#d9a273', coat: '#5b8a64', w: 12, hair: '#6b3a20', back: 'long', top: 'part', beard: 'lip', mouth: 'smile' },
  { skin: '#a56f48', coat: '#d79a2b', w: 12, hair: '#3a2118', back: 'long', top: 'fringe', mouth: 'smile' },
  { skin: '#f3cfae', coat: '#3f7488', w: 13, hair: '#c4622d', back: '', top: 'curls', mouth: 'smile', freckles: true, cheeks: true },
  { skin: '#e8bd98', coat: '#3d5a48', w: 11, hair: INK, back: 'bob', top: 'fringe', mouth: 'flat', brows: true },
];
const BACK = {
  '': () => '',
  bun: w => `<circle cx="30" cy="9" r="6.5"/><ellipse cx="30" cy="23" rx="${w + 2}" ry="14"/>`,
  plaits: w => `<ellipse cx="30" cy="23" rx="${w + 2}" ry="14"/><path d="M${28 - w} 26q-7 8-2 22l6-2q-2-10 1-17zM${32 + w} 26q7 8 2 22l-6-2q2-10-1-17z"/>`,
  round: () => '<circle cx="30" cy="21" r="19"/>',
  long: w => `<path d="M${27 - w} 24q0-16 ${w + 3}-16t${w + 3} 16l2 24h-${2 * w + 10}z"/>`,
  bob: w => `<path d="M${26 - w} 24q0-16 ${w + 4}-16t${w + 4} 16v12h-${2 * w + 8}z"/>`,
};
const TOP = {
  bald: w => `<path d="M${29 - w} 27q-2-9 3-11l1 8zM${31 + w} 27q2-9-3-11l-1 8z"/>`,
  part: w => `<path d="M${29 - w} 25q-1-16 ${w + 1}-16t${w + 1} 16q-3-8-${w - 2}-10-3 7-${w + 4} 10z"/>`,
  fringe: w => `<path d="M${29 - w} 24q0-15 ${w + 1}-15t${w + 1} 15q-3-4-${w + 1}-4t-${w + 1} 4z"/>`,
  wisps: w => `<path d="M${29 - w} 28q-4-8 2-11 2 4 1 10zM${31 + w} 28q4-8-2-11-2 4-1 10zM26 12q3-6 9-4-5 1-6 5z"/>`,
  spikes: w => `<path d="M${29 - w} 25l-3-9 6 2-1-8 7 4 3-7 4 7 7-4-1 8 5-1-3 9q-4-7-${w}-7t-${w} 7z"/>`,
  crop: w => `<path d="M${29 - w} 23q0-13 ${w + 1}-13t${w + 1} 13l-3-5h-${2 * w - 4}z"/>`,
  curls: w => `<circle cx="${30 - w}" cy="19" r="5"/><circle cx="${33 - w}" cy="12" r="5.5"/><circle cx="30" cy="9.5" r="6"/><circle cx="${27 + w}" cy="12" r="5.5"/><circle cx="${30 + w}" cy="19" r="5"/>`,
};
const MOUTH = { smile: 'M25.5 35q4.5 4 9 0', flat: 'M26 36h8', frown: 'M26 37q4-3 8 0' };

function face(cast, traits = []) {
  const k = LOOKS[cast];
  const { w } = k;
  const chin = k.long ? 16 : 14.5;
  const has = t => traits.includes(t);
  const line = `fill="none" stroke="${INK}" stroke-width="1.7" stroke-linecap="round"`;
  return `<svg viewBox="0 0 60 60" aria-hidden="true" focusable="false">
    <g fill="${k.hair}">${BACK[k.back](w)}</g>
    <path d="M5 61q0-15 16-17l9 2 9-2q16 2 16 17z" fill="${k.coat}" stroke="${INK}" stroke-width="1.6"/>
    <path d="M25 36h10v9q-5 5-10 0z" fill="${k.skin}" stroke="${INK}" stroke-width="1.4"/>
    <ellipse cx="30" cy="26" rx="${w}" ry="${chin}" fill="${k.skin}" stroke="${INK}" stroke-width="1.6"/>
    ${k.cheeks ? `<g fill="${RED}" opacity=".35"><circle cx="${32 - w}" cy="32" r="2.6"/><circle cx="${28 + w}" cy="32" r="2.6"/></g>` : ''}
    ${k.freckles ? `<path d="M22 31h.01M25 32.5h.01M35 32.5h.01M38 31h.01" stroke="#a4552e" stroke-width="1.4" stroke-linecap="round"/>` : ''}
    <g fill="${k.hair}">
      ${k.beard === 'full' ? `<path d="M${30 - w} 27q0 18 ${w} 18t${w}-18q-3 5-6 5h-${2 * w - 12}q-3 0-6-5z"/>` : ''}
      ${k.beard === 'chin' ? '<path d="M24 38q6 3 12 0-1 7-6 7t-6-7z"/>' : ''}
      ${k.beard === 'lip' ? '<path d="M30 32q5-1 8 2-5 1-8-1-3 2-8 1 3-3 8-2z"/>' : ''}
      ${TOP[k.top](w)}
    </g>
    <path d="${MOUTH[k.mouth]}" fill="none" stroke="${k.beard === 'full' ? PAPER : INK}" stroke-width="1.7" stroke-linecap="round"/>
    <path d="M30 26l-1.5 4h2" ${line}/>
    ${k.brows ? `<path d="M22 21.5l5 .8M38 21.5l-5 .8" ${line}/>` : ''}
    <g fill="${INK}"><circle cx="25" cy="25.5" r="1.7"/><circle cx="35" cy="25.5" r="1.7"/></g>
    ${has('specs') ? `<g fill="#fff" fill-opacity=".45" stroke="${INK}" stroke-width="2"><circle cx="24.5" cy="25.5" r="5"/><circle cx="35.5" cy="25.5" r="5"/><path d="M29.5 25h1M19.5 25l-3-1.5M40.5 25l3-1.5"/></g>` : ''}
    ${has('scarf') ? `<path d="M17 43q13 7 26 0l2 6q-5 3-9 3.5l1 8h-8l-1-7.5q-8 0-13-4z" fill="${RED}" stroke="${INK}" stroke-width="1.6"/><path d="M22 45.5l-1 5M28 47v5M34 47l1 5M39 45.5l2 4M29 56h7" stroke="${PAPER}" stroke-width="1.7"/>` : ''}
    ${has('hat') ? `<path d="M19 15l2-12q9-4 18 0l2 12z" fill="${INK}"/><path d="M19.5 12q10 3 21 0l.6 4h-22z" fill="#d79a2b"/><path d="M9 16q21-5 42 0-2 4-21 4T9 16z" fill="${INK}"/>` : ''}
  </svg>`;
}
