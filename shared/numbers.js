// Shared: numbers and times as words. Load it after page.js and before main.js.
//
//   short(1234567)    '1.23 million'           for incrementals. Whole numbers below a million, then words up to quadrillion
//   tiny(1234567)     '1.23m'                  the same for narrow places
//   letters(12345)    '12.3k'                  one decimal and a letter, from ten thousand on
//   compact(12345)    '12.3k'                  three digits and letters, up to a billion billion billions and beyond
//   span(4000)        '1 hour and 6 minutes'   from seconds
//   clock(75)         '1:15'                   from seconds
//
// All of them round down, so that nobody is told they can afford what they cannot. compact() does so only when asked:
//
// compact(n, { ends, down, digits })   for numbers from 1000 on. What to show below that differs, so each game decides.
//                                      `ends` is ENDS (k, m, bn, tn) or CAPITALS (K, M, B, T), or a list like them. `down`
//                                      rounds all digits down. Past the last of `ends` it gives 1.2e40, with `digits`, 1 if
//                                      left out, after the point.

const short = n => {
  for (const [size, word] of [[1e15, 'quadrillion'], [1e12, 'trillion'], [1e9, 'billion'], [1e6, 'million']]) {
    if (n < size) continue;
    const v = n / size, digits = v >= 100 ? 1 : v >= 10 ? 10 : 100;
    return `${(Math.floor(v * digits) / digits).toLocaleString('en')} ${word}`;
  }
  return Math.floor(n).toLocaleString('en');
};
const tiny = n => short(n).replace(/ (\w)\w+$/, (_, letter) => ({ q: 'qd', t: 'tn', b: 'bn', m: 'm' })[letter]);
const letters = n => {
  if (n < 10000) return Math.floor(n).toLocaleString('en');
  const ends = ['', 'k', 'm', 'bn', 'tn', 'qd'], step = Math.min(Math.floor(Math.log10(n) / 3), ends.length - 1), v = n / 1000 ** step;
  return `${v >= 100 ? Math.floor(v).toLocaleString('en') : Math.floor(v * 10) / 10}${ends[step]}`;
};
const ENDS = ['', 'k', 'm', 'bn', 'tn', 'qd', 'qn', 'sx', 'sp', 'oc', 'no', 'dc'];
const CAPITALS = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc'];
const compact = (n, { ends = ENDS, down = false, digits = 1 } = {}) => {
  if (!Number.isFinite(n)) return '∞';
  const step = Math.floor(Math.log10(n) / 3 + 1e-9);
  if (step >= ends.length) return n.toExponential(digits).replace('e+', 'e');
  const v = n / 1000 ** step, after = v < 10 ? 2 : v < 100 ? 1 : 0, by = 10 ** after;
  return (down || !after ? Math.floor(v * by) / by : v).toFixed(after) + ends[step];
};
const span = seconds => {
  const m = Math.floor(seconds / 60);
  return m < 60 ? plural(m, 'minute') : `${plural(Math.floor(m / 60), 'hour')} and ${plural(m % 60, 'minute')}`;
};
const clock = seconds => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
