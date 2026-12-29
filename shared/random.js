// Shared: seeded chance that is the same in every browser, for daily puzzles, generated levels and replays.
// Needs nothing else, so it also works in Node. Load it before sim.js.
//
//   hash('my-game 2026-12-31')   a whole number from 0 to 4294967295, the same for the same text
//   const chance = dice(seed)    a new run of chance from a whole number
//   chance.next()                a whole number from 0 to 4294967295
//   chance.upTo(6)               a whole number from 0 to 5
//   chance.between(2, 5)         a whole number from 2 to 5, both included
//   chance.fraction()            from 0 up to, but never, 1
//   chance.pick(list)            one of a list
//   chance.shuffle(list)         mixes the list itself, and returns it
//
// If every player must get the same puzzle, do not mix in Math.random, Math.sin, Math.pow and the like:
// browsers may give slightly different answers.
// Changing anything here changes the puzzles of every game that uses it, past ones too. tools/check.mjs pins the results.

const hash = text => {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
};

const dice = seed => {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return (t ^ (t >>> 14)) >>> 0;
  };
  const upTo = n => next() % n;
  return {
    next,
    upTo,
    between: (low, high) => low + upTo(high - low + 1),
    fraction: () => next() / 4294967296,
    pick: list => list[upTo(list.length)],
    shuffle: list => {
      for (let i = list.length - 1; i > 0; i--) {
        const j = upTo(i + 1);
        [list[i], list[j]] = [list[j], list[i]];
      }
      return list;
    },
  };
};
