// The pictures of Little Faith, as SVG text, all drawn here. Nothing else. Load it after cards.js.
const svg = (box, inside, extra = '') => `<svg viewBox="${box}" aria-hidden="true" ${extra}>${inside}</svg>`;
const at = (x, y, s, inside, turn = 0) => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${s})">${inside}</g>`;
const INK = '#2b2540';

// ---- small parts, each about 20 across around 0, 0 ----
const PART = {
  door: (c = '#d9992b') => `<path d="M-9 14V-5Q-9-15 0-15T9-5V14z" fill="#6b4320"/><path d="M-6.500 14V-4.500Q-6.500-12.500 0-12.500T6.500-4.500V14z" fill="${c}"/><circle cx="3.500" cy="1.500" r="1.800" fill="#fff3c4"/>`,
  ajar: () => '<path d="M-9 14V-5Q-9-15 0-15T9-5V14z" fill="#6b4320"/><path d="M-6.500 14V-4.500Q-6.500-12.500 0-12.500T6.500-4.500V14z" fill="#fff0b0"/><path d="M-6.500 14V-4.500Q-6.500-10-2-9V18z" fill="#d9992b"/>',
  puddle: (c = '#4db4dc') => `<ellipse rx="15" ry="5.500" fill="${c}"/><ellipse cx="-4" cy="-1.200" rx="6" ry="1.600" fill="#c9eefb"/>`,
  drop: () => '<path d="M0-8Q6 0 6 3.500A6 6 0 0 1-6 3.500Q-6 0 0-8z" fill="#4db4dc"/><circle cx="-2" cy="3" r="1.500" fill="#d9f4ff"/>',
  crumb: () => '<path d="M-5-3L1-6 6-1 4 5-4 4z" fill="#dca25a"/><path d="M1-6L6-1 4 5 1 1z" fill="#b2733a"/>',
  loaf: () => '<path d="M-18 8V-2Q-20-12-8-12H10Q20-12 18-2V8Q18 11 14 11H-14Q-18 11-18 8z" fill="#c8803e"/><path d="M-10-7l4 8M-1-8l4 8M8-8l4 8" stroke="#f6d59c" stroke-width="3" stroke-linecap="round"/>',
  sock: (c = '#d6587f') => `<path d="M-6-14H5V2L13 7Q16 14 8 14H-1Q-7 13-6 5z" fill="${c}"/><path d="M-6-14H5V-9H-6z" fill="#fff"/><path d="M-6-4H5V0H-6z" fill="#ffffff88"/><path d="M13 7Q16 14 8 14H6Q11 12 9 4.500z" fill="#ffffff66"/>`,
  ask: (c = '#8f74dc') => `<path d="M-7-6Q-7-14 0-14T7-6Q7-1 1 2V5" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="1" cy="12.500" r="3" fill="${c}"/>`,
  cloud: (c = '#fff') => `<path d="M-14 6A7 7 0 0 1-11-6 9 9 0 0 1 6-8 7.500 7.500 0 0 1 13 6z" fill="${c}"/>`,
  man: (c = '#3f9a63') => `<path d="M-8 15Q-8-2 0-2T8 15z" fill="${c}"/><circle cy="-7" r="6" fill="#f0c6a0"/><path d="M-6-8Q-6-14 0-14T6-8Q0-11-6-8z" fill="#5b3a24"/>`,
  shield: (c = '#e9b53c') => `<path d="M-9-10Q0-8 0-12 0-8 9-10V1Q9 9 0 13-9 9-9 1z" fill="${c}"/><path d="M0-12Q0-8 9-10V1Q9 9 0 13z" fill="#0002"/><path d="M-4 0l3.500 4L5-4" fill="none" stroke="#fff" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/>`,
  card: (c = '#fff') => `<rect x="-7" y="-10" width="14" height="20" rx="2.500" fill="${c}" stroke="${INK}" stroke-width="1.500"/><circle r="3" fill="#e9b53c"/>`,
  heart: (c = '#e0566b') => `<path d="M0 10Q-12 1-11-5-9-12 0-6 9-12 11-5 12 1 0 10z" fill="${c}"/>`,
  rays: (c = '#ffe38a') => `<g stroke="${c}" stroke-width="2.600" stroke-linecap="round">${[0, 45, 90, 135, 180, 225, 270, 315].map(a => `<path d="M0-16V-21" transform="rotate(${a})"/>`).join('')}</g>`,
  swap: (c = '#3f9a63') => `<path d="M-13-3H9M4-8l6 5-6 5M13 6H-9M-4 1l-6 5 6 5" fill="none" stroke="${c}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`,
  candle: () => '<path d="M-4-2H4V13H-4z" fill="#fff6df"/><path d="M0-13Q5-6 0-3-5-6 0-13z" fill="#ffb938"/>',
};
const P = (name, x, y, s = 1, turn = 0, c) => at(x, y, s, PART[name](c), turn);
const lot = (name, places, s, c) => places.map(([x, y, k = 1, t = 0]) => P(name, x, y, s * k, t, c)).join('');
const line = (d, c = INK, w = 3) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;

// ---- cards: 100 by 64 ----
const CARD_ART = {
  sign: () => `${P('rays', 50, 30, 1.100)}<path d="M50 14Q62 14 62 28 62 40 50 40T38 28Q38 14 50 14z" fill="#fff3c4"/><path d="M50 60V40" stroke="#8a5a33" stroke-width="5"/><path d="M34 20H62L70 28 62 36H34z" fill="#c98b4a"/>${line('M41 28H57', '#fff3c4')}`,
  charm: () => `<path d="M30 8Q50 30 70 8" fill="none" stroke="#a8703a" stroke-width="2.500"/>${P('shield', 50, 36, 1.700)}`,
  word: () => `${P('man', 26, 44, 1.100, 0, '#e9a13a')}${P('man', 76, 44, 1.100, 0, '#8b93a6')}<path d="M36 12H62Q66 12 66 16V24Q66 28 62 28H46L38 34 40 28H36Q32 28 32 24V16Q32 12 36 12z" fill="#fff"/>${line('M39 18H59M39 23H52', '#8b93a6', 2)}`,
  leaflets: () => lot('card', [[24, 24, 1, -18], [50, 38, 1, 8], [76, 22, 1, 20], [34, 50, .8, 30], [68, 52, .8, -25]], 1.050),
  miracle: () => `${P('rays', 50, 32, 1.450, 10)}${P('rays', 50, 32, 1.100, 32, '#fff')}<path d="M50 12L55 26 70 27 58 36 62 51 50 42 38 51 42 36 30 27 45 26z" fill="#ffcf4a"/>`,
  picnic: () => `<path d="M10 52H90L80 62H20z" fill="#e0566b"/><path d="M24 52l-4 10M42 52l-2 10M60 52l2 10M78 52l4 10" stroke="#fff" stroke-width="5"/><path d="M34 30H66V50H34z" fill="#c98b4a"/>${line('M36 30Q50 6 64 30', '#8a5a33', 4)}${line('M34 37H66M34 44H66', '#8a5a33', 2)}`,
  holiday: () => `<path d="M0 46Q50 30 100 46V64H0z" fill="#8fc46a"/><path d="M26 12L30 48M74 12L70 48" stroke="#8a5a33" stroke-width="5"/><path d="M28 24Q50 54 72 24 68 46 50 46T28 24z" fill="#e0566b"/><circle cx="36" cy="27" r="6" fill="#f0c6a0"/>`,
  sermon: () => `<path d="M34 64L30 34H70L66 64z" fill="#8a5a33"/><path d="M26 28H74V36H26z" fill="#b97a44"/>${at(50, 24, 1, '<path d="M0 0Q-10-8-20-3V-15Q-10-19 0-11 10-19 20-15V-3Q10-8 0 0z" fill="#fff"/>')}${line('M36 12l8 3M36 17l8 3M64 12l-8 3M64 17l-8 3', '#8b93a6', 1.500)}`,
  saint: () => `<path d="M34 64V30Q34 10 50 10T66 30V64z" fill="#8a97b5"/>${P('man', 50, 42, 1.300, 0, '#fff')}<ellipse cx="50" cy="23" rx="10" ry="3" fill="none" stroke="#ffcf4a" stroke-width="3"/>`,
  brolly: () => `<path d="M20 34Q24 8 50 8T80 34Q72 28 65 34 58 28 50 34 42 28 35 34 28 28 20 34z" fill="#e0566b"/>${line('M50 32V54Q50 60 44 60T39 55', '#8a5a33', 4)}${lot('drop', [[14, 16], [88, 18], [10, 44], [90, 46]], .700)}`,
  testimony: () => `${P('man', 50, 42, 1.400, 0, '#e9a13a')}${line('M36 40L24 20M64 40L76 20', '#e9a13a', 6)}${P('rays', 50, 24, .900)}`,
  bells: () => lot('bell', [], 1) + [[28, 30, .900, -14], [72, 30, .900, 14], [50, 34, 1.200, 0]].map(([x, y, s, t]) => at(x, y, s, '<path d="M-14 12Q-9 8-9-4-9-14 0-14T9-4Q9 8 14 12z" fill="#e9b53c"/><path d="M0-14Q9-14 9-4 9 8 14 12H4Q5-4 0-14z" fill="#c08a22"/><circle cy="15" r="3.500" fill="#8a5a33"/>', t)).join(''),
  argue: () => `<path d="M12 10H46Q50 10 50 14V30Q50 34 46 34H26L16 42 18 34H12Q8 34 8 30V14Q8 10 12 10z" fill="#8b93a6"/><path d="M54 26H88Q92 26 92 30V46Q92 50 88 50H84L86 60 74 50H54Q50 50 50 46V30Q50 26 54 26z" fill="#ffcf4a"/><path d="M71 31V40M71 45V45.500" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`,
  biscuits: () => `<path d="M24 26H62V42Q62 54 50 54H36Q24 54 24 42z" fill="#fff"/>${line('M62 30Q74 30 72 38T60 44', '#fff', 5)}<ellipse cx="43" cy="26" rx="19" ry="5" fill="#b2733a"/>${line('M34 18q-4-5 0-10M46 18q-4-5 0-10', '#ffffffaa', 2.500)}<circle cx="80" cy="54" r="9" fill="#dca25a"/><circle cx="77" cy="52" r="1.500" fill="#6b4320"/><circle cx="83" cy="55" r="1.500" fill="#6b4320"/>`,

  knob: () => `<path d="M22 0H78V64H22z" fill="#b97a44"/><path d="M30 0H70V22H30zM30 44H70V64H30z" fill="#a0652f"/><circle cx="50" cy="33" r="11" fill="#e9b53c"/><circle cx="46" cy="29" r="4" fill="#fff3c4"/>${line('M68 20A22 22 0 0 1 70 44M70 44l-7-2M70 44l4-7', '#fff', 3)}`,
  hall: () => `<path d="M0 0H100V64H0z" fill="#7d6a52"/><path d="M34 16H66V44H34z" fill="#4d3c2a"/><path d="M0 64L34 44H66L100 64z" fill="#c75a4d"/>${P('door', 50, 32, .750)}${P('door', 18, 34, 1.400)}${P('door', 82, 34, 1.400)}`,
  slam: () => `${P('door', 46, 34, 1.700)}${line('M72 14l12-8M76 32h16M72 50l12 8M20 14L8 6M18 32H4M20 50L8 58', '#fff', 4)}`,
  knock: () => `<path d="M0 0H56V64H0z" fill="#b97a44"/><path d="M8 8H46V30H8zM8 38H46V64H8z" fill="#a0652f"/><path d="M56 30Q60 20 74 22L100 26V52L76 54Q60 54 56 44z" fill="#f0c6a0"/>${line('M58 31H70M57 38H70M59 45H70', '#c98b63', 2)}${line('M44 14l-6-6M48 52l-8 8M40 36H30', '#fff', 3)}`,
  open: () => lot('ajar', [[20, 36], [50, 32, 1.300], [80, 36]], 1.250),
  hinge: () => `<path d="M12 14H46V50H12zM54 14H88V50H54z" fill="#9aa5b8"/><path d="M44 10H56V54H44z" fill="#6f7a90"/>${[[20, 22], [20, 42], [34, 32], [80, 22], [80, 42], [66, 32]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" fill="${INK}"/>`).join('')}${line('M50 4v-2M62 6l3-4M38 6l-3-4', '#fff', 3)}`,
  key: () => `<circle cx="32" cy="32" r="14" fill="none" stroke="#e9b53c" stroke-width="7"/><path d="M45 29H86V36H45zM72 36H78V46H72zM82 36H87V44H82z" fill="#e9b53c"/>`,
  mat: () => `${P('door', 50, 26, 1.500)}<path d="M18 48H82L92 62H8z" fill="#8a5a33"/><path d="M26 51H74L79 59H21z" fill="#c98b4a"/>${P('heart', 50, 55, .400)}`,
  grand: () => `<path d="M14 64V26H86V64zM8 26L50 2 92 26z" fill="#efe4cb"/><path d="M20 30h8v34h-8zM72 30h8v34h-8z" fill="#cdbf9f"/>${P('door', 50, 46, 1.300)}`,

  splash: () => `${P('puddle', 50, 52, 2.200)}${line('M50 44V22M36 44L26 26M64 44L74 26', '#4db4dc', 5)}${lot('drop', [[50, 12], [20, 18], [80, 18]], .800)}`,
  drizzle: () => `${P('cloud', 34, 20, 1.300, 0, '#9fb0c8')}${P('cloud', 66, 16, 1.400, 0, '#c6d2e2')}${lot('drop', [[22, 42], [40, 52], [58, 40], [76, 52]], .700)}`,
  pour: () => `${P('cloud', 50, 18, 2.400, 0, '#5f7190')}${line('M22 36l-6 24M36 36l-6 24M50 36l-6 24M64 36l-6 24M78 36l-6 24', '#4db4dc', 4)}`,
  wellies: () => `${[30, 60].map(x => `<path d="M${x} 10H${x + 16}V40Q${x + 28} 42 ${x + 28} 54H${x}z" fill="#e9b53c"/><path d="M${x} 10H${x + 16}V17H${x}z" fill="#c08a22"/><path d="M${x} 52H${x + 29}V57H${x}z" fill="${INK}"/>`).join('')}`,
  jump: () => `${P('puddle', 50, 56, 2.200)}${P('man', 50, 24, 1.200, 0, '#e0566b')}${line('M40 24L28 12M60 24L72 12', '#e0566b', 5)}${lot('drop', [[18, 40], [82, 40]], .800)}`,
  drain: () => `<path d="M0 40H100V64H0z" fill="#7b869b"/><path d="M26 44H74V60H26z" fill="${INK}"/>${line('M34 44V60M44 44V60M54 44V60M64 44V60', '#a9b3c6', 3)}<path d="M8 44Q24 28 50 34T94 44 50 52 8 44z" fill="#4db4dc"/>${P('crumb', 40, 38, .900, 0)}<path d="M54 36q8-10 14 0-6 6-14 0z" fill="#8fc46a"/>`,
  reflect: () => `${P('man', 50, 18, .900, 0, '#e9a13a')}<path d="M0 34H100V64H0z" fill="#4db4dc"/><g opacity=".550" transform="translate(50 49) scale(.9 -.9)">${PART.man('#e9a13a')}</g>${line('M14 42H34M66 54H88M20 58H32', '#c9eefb', 2.500)}`,
  ripple: () => [40, 27, 14].map((r, i) => `<ellipse cx="50" cy="36" rx="${r}" ry="${r * .550}" fill="${['#2f88b4', '#4db4dc', '#a6e0f5'][i]}"/>`).join(''),
  deep: () => `<path d="M0 22H100V64H0z" fill="#2f88b4"/><path d="M0 40H100V64H0z" fill="#1d5f86"/><path d="M0 22Q25 16 50 22T100 22V27Q75 21 50 27T0 27z" fill="#a6e0f5"/><path d="M42 24L38 0H62L58 24z" fill="#e0566b"/><circle cx="26" cy="50" r="3" fill="#ffcf4a"/><circle cx="34" cy="50" r="3" fill="#ffcf4a"/>`,

  crust: () => `<path d="M22 50V24Q16 8 34 8H66Q84 8 78 24V50Q78 56 72 56H28Q22 56 22 50z" fill="#b2733a"/><path d="M29 48V24Q26 14 36 14H64Q74 14 71 24V48z" fill="#f3d6a0"/><circle cx="80" cy="14" r="15" fill="#c8743a" opacity=".001"/>${lot('crumb', [[86, 54], [14, 56, .800]], .800)}`,
  toast: () => `<path d="M28 46V26Q24 14 36 14H64Q76 14 72 26V46Q72 50 68 50H32Q28 50 28 46z" fill="#5b3a24"/><path d="M34 42V27Q32 20 38 20H62Q68 20 66 27V42z" fill="#8a5a33"/>${line('M38 10q-4-4 0-8M50 10q-4-4 0-8M62 10q-4-4 0-8', '#c6ccd8', 2.500)}${lot('crumb', [[24, 58], [50, 58], [76, 58]], .700)}`,
  pigeons: () => [[32, 36, 1], [70, 40, .850]].map(([x, y, s]) => at(x, y, s, '<path d="M-20 4Q-6-8 4-8L8-18Q16-22 18-14L24-11 18-9Q18 14 0 14-12 14-20 4z" fill="#8d9ab4"/><path d="M-14 4Q0-2 8 2 2 12-14 4z" fill="#6b7896"/><circle cx="13" cy="-14" r="1.800" fill="#2b2540"/><path d="M-2 14v7M4 14v7" stroke="#e0866b" stroke-width="2.500"/>')).join('') + lot('crumb', [[52, 58], [90, 60]], .500),
  plenty: () => `${P('rays', 50, 34, 1.500, 20)}${P('loaf', 50, 36, 1.650)}`,
  butter: () => `<path d="M10 50H90L82 58H18z" fill="#fff"/><path d="M26 30H64L76 22H38z" fill="#fff0a8"/><path d="M26 30H64V50H26z" fill="#ffdc5c"/><path d="M64 30L76 22V42L64 50z" fill="#e5b93a"/>`,
  sweep: () => `<path d="M70 4L46 38" stroke="#8a5a33" stroke-width="5" stroke-linecap="round"/><path d="M36 30L56 44 44 62Q26 60 18 46z" fill="#e9b53c"/>${line('M30 52l8-12M38 57l8-12', '#c08a22', 2)}${lot('crumb', [[66, 54], [78, 58], [72, 46, .700], [90, 54, .700]], .800)}`,
  ducks: () => `<path d="M0 44H100V64H0z" fill="#4db4dc"/>${[[34, 36, 1.100], [74, 42, .800]].map(([x, y, s]) => at(x, y, s, '<path d="M-20 0Q-8 4 0-4V-14Q2-22 10-20T16-10Q16 10 0 12-16 12-20 0z" fill="#fff"/><path d="M16-15l9 3-9 3z" fill="#f0973a"/><circle cx="9" cy="-14" r="1.800" fill="#2b2540"/>')).join('')}`,
  leftovers: () => `<ellipse cx="50" cy="44" rx="38" ry="12" fill="#fff"/><ellipse cx="50" cy="42" rx="26" ry="7" fill="#dfe5ee"/>${lot('crumb', [[42, 40], [56, 42, .800], [50, 36, .600]], .900)}<path d="M20 20H80" stroke="#0000"/>${line('M66 8a10 10 0 1 0 10 14 9 9 0 0 1-10-14', '#ffcf4a', 2)}`,
  comfort: () => `${P('heart', 50, 34, 2.300)}${P('crumb', 50, 30, 1.700)}`,

  odd: () => `${P('sock', 48, 32, 1.800, 8)}`,
  drawer: () => `<path d="M14 18H86V50H14z" fill="#8a5a33"/><path d="M8 34H92V60H8z" fill="#b97a44"/><circle cx="50" cy="47" r="4" fill="#ffe38a"/>${P('sock', 34, 20, .950, -30)}${P('sock', 62, 20, .950, 25, '#5a9ac4')}<path d="M8 34H92V38H8z" fill="#a0652f"/>`,
  spin: () => `<path d="M22 2H78V64H22z" fill="#eef1f6"/><circle cx="50" cy="36" r="21" fill="#8b93a6"/><circle cx="50" cy="36" r="16" fill="#3a6f94"/>${P('sock', 44, 34, .600, 40)}${P('sock', 57, 38, .600, 200, '#ffcf4a')}<circle cx="30" cy="9" r="3" fill="#e0566b"/>`,
  finders: () => `<path d="M58 40L78 60" stroke="#8a5a33" stroke-width="8" stroke-linecap="round"/><circle cx="44" cy="28" r="22" fill="#e9b53c"/><circle cx="44" cy="28" r="17" fill="#dff1f8"/>${P('sock', 43, 28, .850)}`,
  pair: () => `${P('sock', 32, 32, 1.450)}${P('sock', 70, 32, 1.450, 0, '#5a9ac4')}`,
  sofa: () => `${P('sock', 56, 10, .800, 70)}<path d="M18 16H82V46H18z" fill="#3f8f86"/><path d="M8 28H24V56H8zM76 28H92V56H76z" fill="#2f6f68"/><path d="M24 40H76V54H24z" fill="#57ada3"/><path d="M14 56h6v6h-6zM80 56h6v6h-6z" fill="#8a5a33"/>`,
  darn: () => `${P('sock', 42, 32, 1.700)}${line('M30 22l10 8M40 20l-10 10', INK, 2)}<path d="M62 8L88 46" stroke="#c6ccd8" stroke-width="4" stroke-linecap="round"/>${line('M62 8Q40 0 36 24', '#e9b53c', 2)}`,
  holes: () => `${P('sock', 40, 32, 1.700)}<circle cx="38" cy="22" r="4" fill="${INK}"/><circle cx="46" cy="48" r="4" fill="${INK}"/>${at(76, 26, 1, `<path d="M0 0Q-14-14-16-2T0 6Q14 10 16-2T0 0z" fill="#cbbfae"/><path d="M0-4V9" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`)}`,
  tumble: () => `<path d="M20 4H80V62H20z" fill="#c6ccd8"/><circle cx="50" cy="34" r="22" fill="#eef1f6"/><circle cx="50" cy="34" r="17" fill="#7a3550"/>${line('M40 30a11 11 0 0 1 20-2M60 28l1-7M60 28l-7-1M60 40a11 11 0 0 1-20 2M40 42l-1 7M40 42l7 1', '#ffcf9a', 3)}`,

  sure: () => `${P('man', 32, 42, 1.300, 0, '#8b93a6')}<circle cx="68" cy="28" r="21" fill="#fff"/><path d="M52 40l-8 8 14-3z" fill="#fff"/>${P('ask', 68, 28, 1)}`,
  leading: () => `${P('ask', 32, 32, 1.700)}${line('M56 32H86M74 20l13 12-13 12', '#fff', 5)}`,
  rumour: () => `${lot('man', [[20, 46], [50, 46], [80, 46]], 1)}${[35, 65].map(x => `<path d="M${x - 11} 12H${x + 11}V26H${x + 2}L${x - 4} 32V26H${x - 11}z" fill="#fff"/>`).join('')}${P('ask', 35, 19, .400)}${P('ask', 65, 19, .400)}`,
  whatif: () => `<path d="M48 64V34L22 12M52 64V34L78 12" stroke="#c98b4a" stroke-width="9" fill="none"/>${line('M14 18L20 10 30 12M86 18L80 10 70 12', '#fff', 3)}${P('ask', 50, 20, .800)}`,
  heart: () => `<path d="M26 32a24 24 0 0 1 44-12M74 32a24 24 0 0 1-44 12" fill="none" stroke="#8f74dc" stroke-width="5"/><path d="M62 20H74V8zM38 44H26V56z" fill="#8f74dc"/>${P('heart', 50, 33, 1.300)}`,
  coats: () => `<path d="M36 10L50 16 64 10 84 26 74 36 68 32V60H32V32L26 36 16 26z" fill="#e0566b"/><path d="M50 16L64 10 84 26 74 36 68 32V60H50z" fill="#5a9ac4"/><circle cx="50" cy="30" r="2.200" fill="#fff"/><circle cx="50" cy="42" r="2.200" fill="#fff"/>`,
  crisis: () => `<path d="M24 64V26L50 6 76 26V64z" fill="#efe4cb"/><path d="M50 6L44 24 56 34 46 48 52 64" fill="none" stroke="${INK}" stroke-width="4"/><path d="M34 40h8v24h-8zM60 40h8v24h-8z" fill="#8f74dc"/>`,
  nag: () => `<path d="M12 26Q12 8 50 8T88 26V64H12z" fill="#35406b"/><path d="M12 48H88V64H12z" fill="#e6ecf7"/><circle cx="40" cy="38" r="10" fill="#f0c6a0"/>${line('M34 37h5M43 37h5', INK, 2)}${P('ask', 68, 26, .700)}`,
  regret: () => `${P('cloud', 50, 20, 2, 0, '#8f74dc')}${lot('card', [[34, 46, 1, -14], [50, 48], [66, 46, 1, 14]], .900)}`,

  after: () => `${P('man', 22, 42, 1.200)}${P('man', 78, 42, 1.200, 0, '#e9a13a')}${P('swap', 50, 26, 1.100, 0, '#fff')}`,
  rope: () => `${[18, 82].map(x => `<path d="M${x - 3} 18H${x + 3}V54H${x - 3}z" fill="#e9b53c"/><circle cx="${x}" cy="14" r="6" fill="#ffe38a"/><path d="M${x - 11} 54H${x + 11}V60H${x - 11}z" fill="#c08a22"/>`).join('')}${line('M20 22Q50 58 80 22', '#c8324d', 8)}`,
  pass: () => `${lot('man', [[38, 44], [62, 44]], 1.100)}${line('M24 30H8M14 22L6 30l8 8M76 30H92M86 22l8 8-8 8', '#fff', 4)}`,
  between: () => `${P('man', 22, 42, 1.200)}${P('man', 78, 42, 1.200)}${P('man', 50, 46, 1, 0, '#8b93a6')}${line('M34 26l6 6M66 26l-6 6', '#fff', 4)}`,
  serving: () => `<path d="M14 8H86V44H14z" fill="${INK}"/><text x="50" y="36" font-size="28" font-weight="700" font-family="monospace" text-anchor="middle" fill="#ff8a5c">042</text>${line('M30 44V60M70 44V60', '#8b93a6', 4)}`,
  place: () => `<path d="M10 36H90V44H10z" fill="#b97a44"/>${line('M20 44V62M80 44V62', '#8a5a33', 5)}${at(50, 24, 1, '<path d="M-16 12V-4Q-16-14-4-12L10-12Q16-12 16-4V12z" fill="#e0566b"/><path d="M-8-12Q-8-20 0-20T8-12" fill="none" stroke="#a83a50" stroke-width="3"/>')}`,
  sort: () => `${lot('man', [[12, 44, .700], [31, 42, .850]], 1.100)}${P('man', 52, 40, 1.100, 0, '#8b93a6')}${P('man', 78, 37, 1.400, 0, '#b8486a')}<path d="M0 61H100" stroke="#fff" stroke-width="3"/>`,
  squeeze: () => `${lot('man', [[20, 42], [80, 42]], 1.300)}${at(50, 42, 1, `<g transform="scale(.6 1.3)">${PART.man('#e9a13a')}</g>`)}`,
  ticket: () => `<path d="M22 14H78V26A6 6 0 0 0 78 38V50H22V38A6 6 0 0 0 22 26z" fill="#ffcf4a"/>${line('M60 18V46', '#c08a22', 2)}<path d="M32 24H52M32 32H52M32 40H44" stroke="${INK}" stroke-width="3"/>`,

  crumb: () => `${P('crumb', 50, 34, 3.200)}${P('crumb', 78, 54, 1)}`,
  earworm: () => `<path d="M30 20Q34 2 54 6T72 32Q70 42 60 46T50 60Q36 62 34 46" fill="#f0c6a0"/>${line('M42 24Q46 14 56 18T58 36', '#c98b63', 3)}<path d="M60 36Q72 30 76 42T92 40" fill="none" stroke="#e0566b" stroke-width="7" stroke-linecap="round"/><circle cx="91" cy="38" r="1.600" fill="${INK}"/>`,
};
const DOMAIN_COLORS = { any: '#5f83a8', doors: '#9a5f2c', puddles: '#2b7197', crumbs: '#a75a2a', socks: '#8d3854', doubts: '#5b459c', queues: '#2f7a4e', rival: '#565064' };
const cardArt = id => svg('0 0 100 64', CARD_ART[id.replace('+', '')]?.() ?? '', 'preserveAspectRatio="xMidYMid slice"');

// ---- faces of the gods: 100 by 100 ----
const eyes = (x, y, gap = 11, r = 3.600, lid = '') => `<circle cx="${x - gap}" cy="${y}" r="${r}" fill="${INK}"/><circle cx="${x + gap}" cy="${y}" r="${r}" fill="${INK}"/><circle cx="${x - gap + 1.200}" cy="${y - 1.200}" r="1.200" fill="#fff"/><circle cx="${x + gap + 1.200}" cy="${y - 1.200}" r="1.200" fill="#fff"/>${lid ? line({ cross: `M${x - gap - 5} ${y - 8}l9 4M${x + gap + 5} ${y - 8}l-9 4`, sad: `M${x - gap - 5} ${y - 5}l9-4M${x + gap + 5} ${y - 5}l-9-4`, high: `M${x - gap - 4} ${y - 8}q4-4 8 0M${x + gap - 4} ${y - 8}q4-4 8 0` }[lid], INK, 2.600) : ''}`;
const mouth = (x, y, kind = 'smile') => line({ smile: `M${x - 7} ${y}q7 7 14 0`, flat: `M${x - 6} ${y}h12`, frown: `M${x - 7} ${y + 4}q7-7 14 0`, wry: `M${x - 7} ${y + 2}q8 3 14-4` }[kind], INK, 2.800) + (kind === 'o' ? '' : '');
const oh = (x, y) => `<ellipse cx="${x}" cy="${y + 2}" rx="4" ry="5" fill="${INK}"/>`;
const halo = (y = 12) => `<ellipse cx="50" cy="${y}" rx="20" ry="5" fill="none" stroke="#ffd95e" stroke-width="4"/>`;
const GOD_ART = {
  nobb: () => `${halo(9)}<path d="M36 74H64L70 94H30z" fill="#9a6a1c"/><circle cx="50" cy="48" r="31" fill="#e9b53c"/><path d="M50 17A31 31 0 0 1 50 79Q70 50 50 17z" fill="#c08a22"/><circle cx="38" cy="30" r="6" fill="#fff3c4"/>${eyes(50, 47, 11, 3.600, 'high')}${mouth(50, 59)}`,
  plish: () => `${halo(14)}<path d="M50 20Q64 40 70 54 88 60 88 74T50 90 12 74 30 54Q36 40 50 20z" fill="#4db4dc"/><path d="M50 20Q64 40 70 54 88 60 88 74T50 90Q74 70 50 20z" fill="#2f88b4"/>${eyes(50, 58, 10)}${mouth(50, 69, 'smile')}<ellipse cx="30" cy="75" rx="9" ry="3" fill="#c9eefb"/>`,
  mumm: () => `${halo(10)}<path d="M18 70V42Q10 20 34 20H66Q90 20 82 42V70Q82 84 68 84H32Q18 84 18 70z" fill="#b2733a"/><path d="M26 68V42Q21 28 36 28H64Q79 28 74 42V68Q74 77 65 77H35Q26 77 26 68z" fill="#f3d6a0"/>${eyes(50, 50, 11, 3.600, 'sad')}${mouth(50, 62)}${lot('crumb', [[14, 90], [84, 92, .800]], 1)}`,
  odwin: () => `${halo(8)}<path d="M28 16H66V54L88 66Q96 88 76 90H44Q26 88 28 66z" fill="#d6587f"/><path d="M28 16H66V28H28z" fill="#fff"/><path d="M88 66Q96 88 76 90H66Q82 84 76 60z" fill="#a83a5c"/>${eyes(47, 46, 10, 3.600, 'high')}${mouth(47, 58, 'wry')}<path d="M28 74H54V80H30z" fill="#ffffff66"/>`,
  hesper: () => `${halo(10)}<path d="M50 90Q20 90 20 54T50 18 80 54 50 90z" fill="#efdcf8"/><path d="M20 54Q14 20 50 16T82 54Q72 34 50 36T20 54z" fill="#7d62c9"/>${eyes(50, 56, 11, 3.600)}${line('M34 46l9 1M57 44q4-4 9 0', INK, 2.600)}${mouth(50, 70, 'wry')}${P('ask', 86, 24, .800)}`,
  tarry: () => `${halo(8)}<path d="M30 92V40Q30 20 50 20T70 40V92z" fill="#3f9a63"/><circle cx="50" cy="44" r="23" fill="#f0c6a0"/><path d="M26 34Q28 16 50 16T74 34z" fill="#2c6e46"/><path d="M22 32H78V38H22z" fill="#235a39"/>${eyes(50, 46, 10)}${mouth(50, 56, 'flat')}<path d="M40 72H60V86H40z" fill="#ffcf4a"/><path d="M44 79h12" stroke="${INK}" stroke-width="3"/>`,

  flitter: () => `<path d="M48 50Q10 6 6 40T44 62Q12 76 24 88T50 66Q64 100 76 88T56 62Q98 68 94 40T52 50z" fill="#cbbfae"/><circle cx="22" cy="40" r="6" fill="#8a7f95"/><circle cx="78" cy="40" r="6" fill="#8a7f95"/><ellipse cx="50" cy="56" rx="15" ry="22" fill="#9a8fa6"/>${line('M44 36Q38 18 28 16M56 36Q62 18 72 16', '#9a8fa6', 3)}${eyes(50, 50, 6, 4)}${oh(50, 60)}`,
  oompah: () => `<path d="M14 30Q50 4 86 30L72 56H28z" fill="#e9b53c"/><ellipse cx="50" cy="28" rx="36" ry="11" fill="#9a6a1c"/><path d="M28 50H72Q82 88 50 92 18 88 28 50z" fill="#c08a22"/>${eyes(50, 62, 11, 3.600, 'high')}${oh(50, 72)}<path d="M76 64h14M76 74h12" stroke="#c08a22" stroke-width="5" stroke-linecap="round"/>`,
  grimble: () => `<path d="M16 88Q8 50 26 30L34 14 46 26H58L70 14 76 32Q92 52 84 88z" fill="#7f8c48"/><path d="M58 26L70 14 76 32Q92 52 84 88H62Q84 60 58 26z" fill="#5f6b32"/>${eyes(50, 52, 13, 4, 'cross')}${mouth(50, 68, 'frown')}`,
  monda: () => `<path d="M18 16H82V90H18z" fill="#eef1f6"/><path d="M18 16H82V34H18z" fill="#e0566b"/>${line('M34 10V22M66 10V22', INK, 5)}${eyes(50, 54, 12, 3.600)}${line('M32 50H44M56 50H68', INK, 3)}${mouth(50, 70, 'flat')}<path d="M82 90H64L82 74z" fill="#b9c3d6"/>`,
  whiff: () => `<path d="M10 60A18 18 0 0 1 20 32 24 24 0 0 1 64 24 20 20 0 0 1 86 60Q80 74 62 72H26Q14 72 10 60z" fill="#a9d3d8"/>${eyes(44, 46, 11)}${oh(60, 56)}${line('M70 62H92M66 74H86M72 86H94', '#fff', 4)}`,
  trip: () => `${[[24, 18, '#f2b8a0'], [18, 12, '#f8e09a'], [12, 6, '#fff']].map(([x, y, c]) => `<path d="M${x + 4} ${y + 6}H${x + 62}V${y + 76}H${x + 4}z" fill="${c}" stroke="${INK}" stroke-width="2"/>`).join('')}${line('M24 24H66M24 32H56', '#8b93a6', 3)}${eyes(46, 50, 11, 3.600, 'cross')}<circle cx="35" cy="50" r="8" fill="none" stroke="${INK}" stroke-width="2"/><circle cx="57" cy="50" r="8" fill="none" stroke="${INK}" stroke-width="2"/>${mouth(46, 66, 'flat')}`,
  ditto: () => `<circle cx="64" cy="50" r="30" fill="#d79cc6"/><circle cx="40" cy="54" r="32" fill="#a05a8c"/>${eyes(40, 50, 11)}${mouth(40, 64, 'wry')}<circle cx="82" cy="46" r="3" fill="${INK}"/>${line('M74 60q6 4 11-2', INK, 2.500)}`,
  itch: () => `<path d="M30 20L42 14Q50 22 58 14L70 20 94 44 82 58 74 50V90H26V50L18 58 6 44z" fill="#c8674e"/><path d="M26 60h48v7H26zM26 76h48v7H26z" fill="#f3d6a0"/>${eyes(50, 40, 10, 3.600, 'high')}${mouth(50, 50, 'wry')}${line('M14 40l-6-6M86 40l7-7M30 88l-6 7M70 88l6 7', '#c8674e', 3)}`,
  dreda: () => `<circle cx="50" cy="54" r="38" fill="#4a4a7c"/><path d="M50 16A38 38 0 0 1 50 92Q80 54 50 16z" fill="#35355e"/><path d="M12 60Q50 74 88 60A38 38 0 0 1 12 60z" fill="#e08a5c"/>${eyes(50, 46, 12, 4, 'sad')}${mouth(50, 74, 'frown')}`,
  fynn: () => `<path d="M26 12H74Q84 50 70 90H30Q16 50 26 12z" fill="#dfe3e6"/>${[22, 28, 74, 80].map(y => line(`M32 ${y}H68`, '#9aa3a8', 1.800)).join('')}<circle cx="60" cy="48" r="13" fill="#fff" stroke="#67737a" stroke-width="5"/><path d="M70 58l12 12" stroke="#67737a" stroke-width="6" stroke-linecap="round"/><circle cx="38" cy="48" r="3.500" fill="${INK}"/><circle cx="60" cy="48" r="7" fill="${INK}"/>${mouth(46, 66, 'wry')}`,
  doz: () => `<path d="M12 46Q12 16 50 14T88 46L96 62H4z" fill="#577b9c"/><circle cx="96" cy="64" r="6" fill="#fff"/><path d="M18 56Q18 92 50 92T82 56Q50 44 18 56z" fill="#f0c6a0"/>${line('M32 64q5 4 10 0M58 64q5 4 10 0', INK, 3)}${oh(50, 76)}`,
  glint: () => `<path d="M26 20H74L94 46 50 92 6 46z" fill="#f4dc7a"/><path d="M26 20L36 46 50 92 64 46 74 20z" fill="#fff3c4"/><path d="M74 20L94 46 50 92 64 46z" fill="#d6b53c"/>${eyes(50, 48, 11, 4.500, 'high')}${mouth(50, 62)}${line('M88 12v12M82 18h12', '#fff', 3)}`,
  boomer: () => `<path d="M10 52A18 18 0 0 1 20 24 24 24 0 0 1 64 16 22 22 0 0 1 90 52Q84 64 68 62H26Q14 62 10 52z" fill="#5a6b9e"/>${eyes(50, 38, 13, 4, 'cross')}<path d="M26 46Q36 60 50 52 64 60 74 46 66 50 50 46 34 50 26 46z" fill="#fff"/><path d="M56 62H40L32 80H46L40 98 66 72H52z" fill="#ffcf4a"/>`,
  marrow: () => `<ellipse cx="50" cy="60" rx="40" ry="32" fill="#e08a34"/><ellipse cx="50" cy="60" rx="22" ry="32" fill="#f0a24a"/><path d="M46 30Q44 14 56 8L62 14Q54 18 55 30z" fill="#5f8a3a"/><path d="M58 22Q76 8 86 22 72 30 58 22z" fill="#7fae4c"/>${eyes(50, 54, 13, 4)}${mouth(50, 68)}`,
  brine: () => `<path d="M6 92Q4 40 40 22 74 6 90 30 76 24 70 38 92 50 94 92z" fill="#2f8f9c"/><path d="M40 22Q74 6 90 30 76 24 70 38 60 30 46 40 36 32 40 22z" fill="#dff6f5"/>${eyes(48, 58, 12, 4, 'cross')}${mouth(48, 73, 'flat')}<path d="M22 44l4-12 8 8 6-10 6 10" fill="none" stroke="#ffd95e" stroke-width="4"/>`,
  swoon: () => `<path d="M50 92Q2 56 8 32 18 4 50 26 82 4 92 32 98 56 50 92z" fill="#e0566b"/><path d="M50 26Q82 4 92 32 98 56 50 92 84 50 50 26z" fill="#b83a52"/>${eyes(48, 46, 12, 4, 'high')}${mouth(48, 59, 'wry')}<path d="M20 28q6-8 12-6" stroke="#ffc2cc" stroke-width="5" fill="none" stroke-linecap="round"/>`,
  solenne: () => `<g fill="#f2a33a">${Array.from({ length: 12 }, (_, i) => `<path d="M44 20L50 2 56 20z" transform="rotate(${i * 30} 50 50)"/>`).join('')}</g><circle cx="50" cy="50" r="31" fill="#ffd95e"/><path d="M50 19A31 31 0 0 1 50 81Q72 50 50 19z" fill="#f2b83a"/>${eyes(50, 48, 11, 3.600)}${line('M34 44h10M56 44h10', INK, 2.600)}${mouth(50, 62, 'flat')}`,
  omnia: () => `<path d="M50 6L62 20 82 18 80 38 94 50 80 62 82 82 62 80 50 94 38 80 18 82 20 62 6 50 20 38 18 18 38 20z" fill="#7a569c"/><circle cx="50" cy="50" r="28" fill="#efdcf8"/>${eyes(50, 52, 12, 3.600)}<circle cx="50" cy="38" r="4" fill="${INK}"/><circle cx="51" cy="37" r="1.300" fill="#fff"/>${mouth(50, 64, 'wry')}`,
};
const godArt = id => svg('0 0 100 100', GOD_ART[id]());

// ---- villagers: 60 by 100. The coat takes the colour --robe ----
const SKINS = ['#f4cba6', '#e0aa7c', '#b97a50', '#8a5636', '#f0c6a0', '#cf9468'], HAIRS = ['#3a2a22', '#7a4a2a', '#c98b3a', '#d8d3cc', '#a8442a', '#1f1c28'];
const TOPS = [
  h => `<path d="M17 26Q15 9 30 9T43 26Q38 17 30 18T17 26z" fill="${h}"/>`,
  h => `<path d="M15 40Q12 9 30 9T45 40L40 38Q42 20 30 19T20 38z" fill="${h}"/>`,
  () => '<path d="M14 20Q16 6 30 6T46 20z" fill="#8a5a33"/><path d="M9 19H51V23H9z" fill="#6b4320"/>',
  () => '<path d="M17 22Q15 2 30 4T43 22z" fill="#c8546a"/><circle cx="30" cy="3" r="4" fill="#fff"/><path d="M16 19H44V24H16z" fill="#fff"/>',
  h => `<circle cx="30" cy="9" r="6" fill="${h}"/><path d="M17 25Q17 11 30 11T43 25Q36 18 30 18T17 25z" fill="${h}"/>`,
  () => '<path d="M14 28Q12 8 30 8T46 28L42 40Q42 18 30 18T18 40z" fill="#4f7fae"/>',
  h => `<path d="M17 24l2-12 6 5 5-9 5 9 6-5 2 12Q36 17 30 18T17 24z" fill="${h}"/>`,
  () => '<path d="M19 18V2H41V18z" fill="#35304a"/><path d="M12 17H48V21H12z" fill="#35304a"/><path d="M19 12H41V16H19z" fill="#c8546a"/>',
];
function folkArt(n) {
  const skin = SKINS[(n * 5 + 1) % SKINS.length], hair = HAIRS[(n * 7 + 2) % HAIRS.length], wide = [0, 3, -2, 1, 4, -1][n % 6];
  return svg('0 0 60 100', `<path d="M${12 - wide} 92Q${13 - wide} 42 30 42T${48 + wide} 92Q30 97 ${12 - wide} 92z" fill="var(--robe)"/><path d="M30 42Q${47 + wide} 42 ${48 + wide} 92 40 95 34 95 44 66 30 42z" fill="#0002"/>${n % 3 === 1 ? '<path d="M21 54H39V86H21z" fill="#fffa"/>' : n % 3 === 2 ? '<path d="M20 44Q30 54 40 44V50Q30 59 20 50z" fill="#fff9"/>' : ''}<circle cx="30" cy="28" r="14" fill="${skin}"/>${TOPS[(n * 3 + 1) % TOPS.length](hair)}<circle cx="25" cy="29" r="1.900" fill="${INK}"/><circle cx="35" cy="29" r="1.900" fill="${INK}"/><path class="up" d="M25 34q5 5 10 0" fill="none" stroke="${INK}" stroke-width="1.800" stroke-linecap="round"/><path class="flat" d="M26 35.500h8" stroke="${INK}" stroke-width="1.800" stroke-linecap="round"/>${n % 5 === 3 ? `<path d="M20 34Q30 52 40 34 30 40 20 34z" fill="${hair}"/>` : ''}`);
}
const FOLK = ['Agnes the baker', 'Old Tom', 'the miller', 'Widow Crump', 'young Edith', 'the blacksmith', 'Pa Tuttle', 'the postman', 'Nan Briggs', 'the schoolmaster', 'Little Wilf', 'the ferryman', 'Dora from the inn', 'the clockmaker', 'Cousin Bert', 'the egg lady'];

// ---- the street: houses, hills ----
const WALLS = ['#e8cfa4', '#d9a98c', '#c9d1c0', '#e3dcc6', '#c8b4c6', '#dcbf8a', '#b9cad3'], ROOFS = ['#9c5040', '#6d6a86', '#7d5a3c', '#4f7170'];
function houseArt(n) {
  const wall = WALLS[n % WALLS.length], roof = ROOFS[(n * 3 + 1) % ROOFS.length], top = 30 + (n * 17) % 34;
  const win = (x, y) => `<path d="M${x} ${y}h18v20h-18z" fill="#3c4a66"/><path class="lit" d="M${x + 2} ${y + 2}h6v7h-6zM${x + 10} ${y + 2}h6v7h-6zM${x + 2} ${y + 11}h6v7h-6zM${x + 10} ${y + 11}h6v7h-6z" fill="#8fb0c8"/>`;
  return svg('0 0 100 200', `<path d="M4 ${top + 22}H96V200H4z" fill="${wall}"/><path d="M70 ${top + 22}H96V200H70z" fill="#0001"/>${n % 2 ? `<path d="M-2 ${top + 26}L50 ${top - 12} 102 ${top + 26}z" fill="${roof}"/>` : `<path d="M-2 ${top + 26}L12 ${top}H88L102 ${top + 26}z" fill="${roof}"/>`}${n % 3 ? `<path d="M72 ${top - 12}h12v22h-12z" fill="#8c6a58"/>` : ''}${win(18, top + 38)}${win(62, top + 38)}`, 'preserveAspectRatio="xMidYMax slice"');
}
const HILLS = act => svg('0 0 900 300', [
  '<path d="M0 190Q140 90 320 170T640 140 900 180V300H0z" class="far"/><path d="M0 230Q200 150 460 220T900 200V300H0z" class="close"/><path d="M690 168v-40l9-20 9 20v40z" class="close"/>',
  '<path d="M0 200Q200 130 420 180T900 160V300H0z" class="far"/><path d="M120 230V120l22-46 22 46v110zM164 230v-70h80v70zM640 230v-90h60v90zM640 140l30-30 30 30z" class="close"/><path d="M0 225H900V300H0z" class="close"/>',
  '<path d="M60 240V110h70v130zM200 240V70l30-50 30 50v170zM420 240V120q50-70 100 0v120zM466 88V54h8v34zM640 240V90h50v150zM760 240V60l26-40 26 40v180z" class="far"/><path d="M0 240V170h110v-30h80v40h120v-50h90v50h110v-30h90v20h110v-50h80v40h110v110H0z" class="close"/>',
][act], 'preserveAspectRatio="xMidYMax slice"');

// ---- small signs ----
const SIGNS = {
  prayer: PART.candle(), charm: PART.shield(), doubt: PART.ask('#8f74dc'), door: PART.door(), wet: PART.puddle(), deck: PART.card(),
  stubborn: `<path d="M-10-8H10V12H-10z" fill="#8b93a6"/><path d="M-10-1H10M0-8V-1M-5-1V6M5-1V6M-10 6H10" stroke="${INK}" stroke-width="2"/>`,
  gloom: PART.cloud('#565f86'), worm: '<path d="M-5 10V-9L9-12V7" fill="none" stroke="#e0566b" stroke-width="3.500"/><ellipse cx="-8" cy="10" rx="5" ry="4" fill="#e0566b"/><ellipse cx="6" cy="7" rx="5" ry="4" fill="#e0566b"/>',
  blow: line('M-13-5H5Q11-5 10-10T4-12M-13 2H10Q15 3 13 8T7 9M-13 9H0', '#7fc0cc', 3.500), mix: PART.swap('#e0866b'),
  lost: PART.sock(), crumb: at(0, 0, 1.800, PART.crumb()), ask: PART.ask(), queue: [[-9, 0], [0, 0], [9, 0]].map(([x, y]) => P('man', x, y, .750)).join(''),
};
const sign = id => svg('-16 -16 32 32', SIGNS[id]);
const WAY_SIGNS = { nobb: 'door', plish: 'wet', mumm: 'deck', odwin: 'lost', hesper: 'doubt', tarry: 'queue' };
const GIFT_ART = { gild: () => `${P('card', 0, 0, 1.100, 0, '#ffe38a')}${P('rays', 0, 0, .700)}`, drop: () => `${P('card', -2, -1, 1)}${line('M-11 11L11-11', '#e0566b', 4)}`, offering: () => '<path d="M-12-2H12V12H-12z" fill="#e0566b"/><path d="M-14-6H14V0H-14zM-2.500-6H2.500V12H-2.500z" fill="#ffcf4a"/><path d="M0-6Q-10-15-9-7M0-6Q10-15 9-7" fill="none" stroke="#ffcf4a" stroke-width="3"/>', copy: () => `${P('card', -4, -3, .950)}${P('card', 4, 3, .950)}`, candle: PART.candle };
const giftArt = id => svg('-16 -16 32 32', GIFT_ART[id]());
const OFFERING_ART = {
  sandals: () => '<path d="M-11-10Q-5-14-3-8L-4 11Q-8 14-11 10zM11-10Q5-14 3-8L4 11Q8 14 11 10z" fill="#b97a44"/><path d="M-11-3L-3 1M11-3L3 1" stroke="#e0566b" stroke-width="3"/>',
  handbell: () => '<path d="M-12 9Q-7 5-7-3T0-9 7-3 12 9z" fill="#e9b53c"/><path d="M-2-16H2V-8H-2z" fill="#8a5a33"/><circle cy="11" r="3" fill="#8a5a33"/>',
  crustbag: () => `<path d="M-10-7L-6-10-2-7 2-10 6-7 10-10V13H-10z" fill="#d9b382"/>${P('crumb', 0, 4, .900)}`, doorstep: () => `${P('door', 0, -2, .900)}<path d="M-13 9H13V14H-13z" fill="#a9b3c6"/>`,
  bucket: () => `<path d="M-10-6H10L7 11H-7z" fill="#8b93a6"/><path d="M-10-6Q0-18 10-6" fill="none" stroke="#565f86" stroke-width="2"/>${P('drop', 11, 9, .600)}`, pamphlet: () => `${P('card', 0, 0, 1.300)}<circle r="5" fill="#fff"/>${P('ask', 0, 0, .700)}`,
  button: () => `<circle r="12" fill="#d6587f"/><circle r="8.500" fill="none" stroke="#a83a5c" stroke-width="2"/>${[[-3, -3], [3, -3], [-3, 3], [3, 3]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.700" fill="${INK}"/>`).join('')}`,
  stool: () => '<path d="M-9-3L-12 13M9-3L12 13M0-3V13" stroke="#8a5a33" stroke-width="3.500"/><ellipse cy="-5" rx="13" ry="5" fill="#c98b4a"/>', goose: () => '<path d="M-14 2Q-4 4 0-2V-10Q2-16 7-14T10-6Q14 12-2 12-12 12-14 2z" fill="#fff"/><path d="M10-11l6 2-6 2z" fill="#f0973a"/><circle cx="6" cy="-10" r="1.400" fill="#2b2540"/><ellipse cx="5" cy="-17" rx="6" ry="1.800" fill="none" stroke="#ffcf4a" stroke-width="1.800"/>',
  aunt: () => `${P('man', 0, 1, 1, 0, '#8d3854')}<circle cy="-14" r="4" fill="#d8d3cc"/>`, ladle: () => '<path d="M8-14L-1 5" stroke="#8b93a6" stroke-width="3.500" stroke-linecap="round"/><path d="M-13 1H3Q3 12-5 12T-13 1z" fill="#8b93a6"/><ellipse cx="-5" cy="1" rx="8" ry="2.500" fill="#e0866b"/>',
  quill: () => '<path d="M12-14Q-8-12-8 6L-11 13-7 9Q12 6 12-14z" fill="#fff"/><path d="M12-14Q0-4-11 13" fill="none" stroke="#8b93a6" stroke-width="1.800"/>', scales: () => `${line('M0-12V11M-7 12H7M-11-5L11-11', '#c08a22', 2.800)}<path d="M-16 1H-6Q-11 8-16 1zM6-5H16Q11 2 6-5z" fill="#e9b53c"/>`,
  parasol: () => `<path d="M-14-1Q-12-14 0-14T14-1z" fill="#e0866b"/><path d="M-5-1Q-4-14 0-14T5-1z" fill="#fff"/>${line('M0-1V13', '#8a5a33', 2.800)}`, incense: () => `<path d="M-9 6H9L6 13H-6z" fill="#8d3854"/>${line('M0 6V-3', '#8a5a33', 2.500)}${line('M0-5q-5-4 0-9', '#c6ccd8', 2.500)}`,
  ledger: () => '<path d="M-10-13H10V13H-10z" fill="#3f6f5a"/><path d="M-7-13H-4V13H-7z" fill="#2c5142"/><path d="M-1-7H7V0H-1z" fill="#fff3c4"/>',
};
const offeringArt = id => svg('-16 -18 32 34', OFFERING_ART[id]());
