// Dead Ringer: small pictures for skills, slots and the flask, drawn on a 24 by 24 grid in one colour.

const ICONS = {
  hew: '<path d="M6 21 15 7l2 1L8 22z"/><path d="M13 3c5-1 9 2 9 7-3-2-6-2-9-1z"/>',
  reap: '<path d="M12 3a9 9 0 1 0 9 9h-3a6 6 0 1 1-6-6z"/><path d="m12 0 6 4.500-6 4.500z"/>',
  thump: '<path d="M8 2h8v7H8z"/><path d="M11 9h2v5h-2z"/><path d="M2 21l4-5 3 3 3-4 3 4 3-3 4 5z"/>',
  barge: '<path d="M10 5l9 7-9 7v-4H3v-6h7z"/><path d="M1 5h6v2H1zM1 17h6v2H1z"/>',
  hue: '<path d="M3 9v6h4l7 5V4L7 9z"/><path d="M17 7c3 3 3 7 0 10l-1-1.500c2-2 2-5 0-7zM20 4c5 5 5 11 0 16l-1-1.500c4-4 4-9 0-13z"/>',
  longarm: '<circle cx="12" cy="12" r="3"/><path d="M12 1c6 0 11 5 11 11h-3a8 8 0 0 0-8-8z"/><path d="M12 23C6 23 1 18 1 12h3a8 8 0 0 0 8 8z"/>',
  loose: '<path d="M3 21 17 7l-3-1 7-4-3 7-1-3L4 22z"/>',
  fan: '<path d="M11 22V4L9 6l3-5 3 5-2-2v18z"/><path d="M10 22 4 8l-1 2 0-6 5 3-2 0 6 15zM14 22l6-14 1 2 0-6-5 3 2 0-6 15z"/>',
  snare: '<path d="M2 15a10 7 0 0 0 20 0l-2-6-1.500 4L16 8l-2 5-2-5-2 5-2-5-2.500 5L4 9z"/>',
  tumble: '<path d="M12 4a8 8 0 1 0 8 8h-3a5 5 0 1 1-5-5v3l6-5-6-5z"/>',
  hounds: '<path d="M2 8l5-1 2-4 2 4h6l5-3-2 6v9h-3v-5H10v5H7v-7L3 11z"/>',
  volley: '<path d="M5 2h2v7h2l-3 5-3-5h2zM11 6h2v7h2l-3 5-3-5h2zM17 2h2v7h2l-3 5-3-5h2zM3 20h18v2H3z"/>',
  spark: '<path d="M14 1 4 14h6l-2 9L20 9h-7z"/>',
  brand: '<path d="M12 1c1 5 7 7 7 14a7 7 0 0 1-14 0c0-3 2-5 3-7 1 2 2 2 2 2 1-3 0-6 2-9z"/>',
  hoar: '<path d="M11 1h2v5l3-2 1 2-4 2.500V11l3-1.500V5h2v3l4-2 1 2-4 2 2 1.500-1 1.500-3.500-2L14 12l3 1.500 3.500-2 1 1.500-2 1.500 4 2-1 2-4-2v3h-2v-4.500L13 13v3l4 2.500-1 2-3-2V23h-2v-4.500l-3 2-1-2 4-2.500v-3l-3 1.500V19H6v-3l-4 2-1-2 4-2-2-1.500 1-1.500 3.500 2L10 12l-3-1.500-3.500 2-1-1.500 2-1.500-4-2 1-2 4 2V5h2v4.500l3 1.500V8.500L7 6l1-2 3 2z"/>',
  aside: '<path d="M8 3a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM4 11h8v11H4z" opacity=".4"/><path d="M17 3a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM13 11h8v11h-8z"/>',
  bramble: '<path d="M3 22C3 12 9 12 12 9s3-5 2-8c5 3 5 8 1 12s-7 4-7 9z"/><path d="m5 10 4 3-1 2zM16 13l6-1-5 4zM14 20l5 2-6 0z"/>',
  thunder: '<path d="M6 13a5 5 0 0 1 0-9 6 6 0 0 1 11 1 4 4 0 0 1 1 8z"/><path d="m13 12-5 6h3l-1 6 6-8h-3z"/>',
  pot: '<path d="M2 9h20v3h-1c0 5-2 8-4 9v2h-3v-1h-4v1H7v-2c-2-1-4-4-4-9H2z"/><path d="M8 7c-2-2 1-3 0-6 3 2 3 4 1 6zM14 7c-2-2 1-3 0-6 3 2 3 4 1 6z"/>',
  gem: '<path d="M6 3h12l5 6-11 13L1 9z"/>',
  flask: '<path d="M9 1h6v2h-1v5l6 10a3.500 3.500 0 0 1-3 5H7a3.500 3.500 0 0 1-3-5l6-10V3H9z"/>',
  axe: '<path d="M6 22 15 6l2 1L8 23z"/><path d="M12 2c6-1 10 3 10 9-4-3-7-3-11-2z"/>',
  bow: '<path d="M6 2c12 2 12 18 0 20l0-2c8-2 8-14 0-16z"/><path d="M6 3h1v18H6zM2 11h17v2H2z"/>',
  staff: '<path d="m4 21 11-13 2 1.500L6 23z"/><path d="M17 1l5 4-3 5-5-1-1-5z"/>',
  maul: '<path d="M4 22 12 11l2 1.500L6 23z"/><path d="M9 1l12 9-4 5L5 6z"/>',
  crossbow: '<path d="M4 22 14 9l2 1.500L6 23z"/><path d="M6 4c6-3 14 2 15 11l-2 0C18 8 12 4 7 6zM15 8l5-5 1 1-5 5z"/><path d="M6 5l1-1 13 11-1 1z" opacity=".5"/>',
  wand: '<path d="M3 21 13 10l1.500 1.500L5 23z"/><path d="m16 1 1.500 4.500L22 7l-4.500 1.500L16 13l-1.500-4.500L10 7l4.500-1.500z"/>',
  head: '<path d="M4 14a8 9 0 0 1 16 0v6h-5v-6H9v6H4z"/><path d="M11 3h2v11h-2z"/>',
  chest: '<path d="M3 5l5-3c1 3 7 3 8 0l5 3-2 6-2-1v12H7V10l-2 1z"/>',
  hands: '<path d="M6 22v-8L4 8l2-1 2 4V3h2.500v6V2H13v7l1-6 2 .5L15 10l2-3 2 1-3 7v7z"/>',
  waist: '<path d="M1 8h7v8H1zM16 8h7v8h-7z"/><path d="M7 6h10v12H7zm3 3v6h4V9z" fill-rule="evenodd"/><path d="M11 11h7v2h-7z"/>',
  feet: '<path d="M8 2h7v11l6 4v4H7z"/>',
  neck: '<path d="M4 2c0 8 4 11 8 12 4-1 8-4 8-12h-2c0 7-3 9-6 10-3-1-6-3-6-10z"/><path d="m12 13 4 4-4 6-4-6z"/>',
  ring: '<path d="M12 8a7 7 0 1 0 0 15 7 7 0 0 0 0-15zm0 3a4.500 4.500 0 1 1 0 9 4.500 4.500 0 0 1 0-9z" fill-rule="evenodd"/><path d="M8 2h8l2 3-6 5-6-5z"/>',
};
const icon = id => {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = ICONS[id] ?? '';
  return svg;
};
