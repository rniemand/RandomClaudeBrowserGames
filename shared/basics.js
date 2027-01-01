// Shared: small things that need no page, no drawing and no other file, so they also work in Node. Load it first.
//
// Numbers
//   clamp(v, low, high)           keeps v between the two, 0 and 1 if left out. If low is above high, low wins
//   mix(a, b, k)                  from a to b
//   ease(t)                       from 0 to 1, slow at both ends
//   smooth(a, b, v)               0 up to a, 1 from b on, and smoothly between. Works downwards too
//   approach(now, to, rate, dt)   moves towards `to`, quickly at first, the same whatever the frame rate
//   pacer({ frame, after, relief })   a function to call with every frame's `dt`, which is true once a machine has been
//                                 too slow for a while: time to draw less sharply or without shadows. Slow is over `frame`
//                                 seconds, for `after` seconds. Quick frames count against that by `relief`
//
// Checking what a save holds
//   isObject(v)                   true for {...}, false for null and lists
//   own(table, id)                true if `id` is the name of something in the table. 'constructor' is not
//   isWhole(v, low, high)         true for a whole number in that range, from 0 up if left out
//   whole(v, most)                v rounded down, at most `most`, and 0 for anything that is not a number above 0
//   wholeIn(v, low, high, or)     v rounded down and brought into the range. `or` (low if left out) if it is no number
//   wholeOr(v, low, high, or)     v only if it is a whole number in the range, else `or` (low if left out)
//   zeros(table)                  { id: 0 } for every id in the table
//
// Making and choosing
//   once(make)                    a function that makes something the first time and returns the same one ever after
//   keep(key, make)               the same for many things, by name. All of a game's files share the names
//   any(list)                     one of a list, by Math.random: for decoration only. See random.js for what matters
//   capital(text)                 'Text'

const clamp = (v, low = 0, high = 1) => Math.max(low, Math.min(high, v));
const mix = (a, b, k) => a + (b - a) * k;
const ease = t => t * t * (3 - 2 * t);
const smooth = (a, b, v) => ease(clamp((v - a) / (b - a)));
const approach = (now, to, rate, dt) => now + (to - now) * (1 - Math.exp(-rate * dt));
const pacer = ({ frame = 1 / 38, after = 2.5, relief = 0.5 } = {}) => {
  let slow = 0;
  return dt => {
    slow = Math.max(0, slow + (dt > frame ? dt : -dt * relief));
    if (slow < after) return false;
    slow = 0;
    return true;
  };
};

const isObject = v => !!v && typeof v === 'object' && !Array.isArray(v);
const own = (table, id) => (typeof id === 'string' || typeof id === 'number') && Object.hasOwn(table, id);
const isWhole = (v, low = 0, high = Infinity) => Number.isInteger(v) && v >= low && v <= high;
const whole = (v, most = Number.MAX_SAFE_INTEGER) => (Number.isFinite(v) && v > 0 ? Math.min(most, Math.floor(v)) : 0);
const wholeIn = (v, low, high, or = low) => (Number.isFinite(v) ? clamp(Math.floor(v), low, high) : or);
const wholeOr = (v, low, high, or = low) => (isWhole(v, low, high) ? v : or);
const zeros = table => Object.fromEntries(Object.keys(table).map(id => [id, 0]));

const once = make => { let made; return () => (made ??= make()); };
const kept = new Map();
const keep = (key, make) => kept.get(key) ?? kept.set(key, make()).get(key);
const any = list => list[Math.floor(Math.random() * list.length)];
const capital = text => text[0].toUpperCase() + text.slice(1);
