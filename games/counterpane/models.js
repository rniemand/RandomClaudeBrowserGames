// Which models of the shared library Counterpane uses. They live in shared/assets/: change or add them there.
const { part, slab, tube, ball, hoop, around, flat, star } = Assets.kit('counterpane');
const THINGS = Assets.table('bedside-', ['pin1', 'pin2', 'needle', 'volley', 'lamp1', 'lamp2', 'lighthouse', 'tea1', 'tea2',
  'samovar', 'box1', 'box2', 'gramophone', 'candelabra', 'mobile', 'cocoa']);
const DREAMS = Assets.table('dream-', ['fret', 'bogle', 'whatif', 'whatif2', 'whatif3', 'racket', 'shiver', 'moth', 'knot',
  'under', 'draught', 'mare']);
const sleeper = Assets.maker('sleeper');
const cat = Assets.maker('curled-cat');
const book = Assets.maker('bedside-book');

// Counterpane: every thing and every dream, built from simple shapes.
// A model stands on y = 0, is a little under one patch wide and faces +x.
// Each entry returns { solid, glow }: lists of coloured parts, where glowing parts ignore the light.

const KIND_COLOR = { gloom: '#8f6fd8', chill: '#8fd6f2', din: '#ef5b8c' };
const ELEMENT_COLOR = { light: '#ffcf4d', warmth: '#ff7d45', hush: '#5fcfb4' };
