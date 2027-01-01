// Shared: numbers and times as words. Load it after page.js and before main.js.
//
//   short(1234567)    '1.23 million'           for incrementals. Whole numbers below a million, then words up to quadrillion
//   tiny(1234567)     '1.23m'                  the same for narrow places
//   letters(12345)    '12.3k'                  one decimal and a letter, from ten thousand on
//   span(4000)        '1 hour and 6 minutes'   from seconds
//   clock(75)         '1:15'                   from seconds
//
// All of them round down, so that nobody is told they can afford what they cannot.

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
const span = seconds => {
  const m = Math.floor(seconds / 60);
  return m < 60 ? plural(m, 'minute') : `${plural(Math.floor(m / 60), 'hour')} and ${plural(m % 60, 'minute')}`;
};
const clock = seconds => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
