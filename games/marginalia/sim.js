// The rules of Marginalia. No page, drawing or sound. Needs shared/random.js and words.js.
//
// The margin is a list of things, oldest first: { word, grow, full, tint }. `grow` is 1 for big and -1 for small.
// After each word the newest thing acts first, on the oldest thing it can, until nobody can do anything more.

const ROOM = 7; // How many things fit in the margin.
const MOST_STEPS = 60; // More than any page needs. The check makes sure.

const put = (word, more = {}) => ({ word, grow: 0, full: false, tint: null, ...more });
const sizeOf = t => Math.max(1, THINGS[t.word].size + t.grow * 3);
const fits = (word, list) => list.some(x => x === word || THINGS[word].kinds.includes(x));
// 'FOX' or 'FOX*' for one that is asleep, as the pages are written.
const fromText = text => (text ? text.split(' ').map(w => put(w.replace('*', ''), { full: w.endsWith('*') })) : []);

// The deeds that one word can do to another, without regard to how the two are. Worked out once for each pair.
const deedsFor = (() => {
  const known = new Map();
  return (a, b) => {
    const key = `${a}>${b}`;
    let list = known.get(key);
    if (!list) {
      list = DEEDS.filter(d => fits(a, d.who) && fits(b, d.whom) && (d.result !== 'grown' || THINGS[b].to));
      if (a !== b && fits(b, THINGS[a].diet)) list.push({ eats: true, verb: ['MILK', 'ALE', 'WINE'].includes(b) ? 'drinks' : 'eats', result: 'gone', how: ['once'] });
      known.set(key, list);
    }
    return list;
  };
})();
function deedOf(a, b) {
  for (const deed of deedsFor(a.word, b.word)) {
    const { how } = deed;
    if (how.includes('once') && a.full) continue;
    if (how.includes('full') && !b.full) continue;
    if (how.includes('hungry') && b.full) continue;
    if (deed.result === b.word) continue;
    if (deed.eats && THINGS[b.word].living && sizeOf(a) <= sizeOf(b)) continue;
    return deed;
  }
  return null;
}

// Lets everything happen. Changes `things` and returns what happened, in order.
function settle(things, told = []) {
  for (let steps = 0; steps < MOST_STEPS; steps++) {
    let found = null;
    for (let i = things.length - 1; i >= 0 && !found; i--) {
      for (let j = 0; j < things.length; j++) {
        const deed = i !== j && deedOf(things[i], things[j]);
        if (deed) { found = [i, j, deed]; break; }
      }
    }
    if (!found) return told;
    const [i, j, deed] = found;
    const a = things[i], b = things[j];
    const event = { by: a.word, from: i, to: j, verb: deed.verb, whom: b.word, becomes: null, adds: null, spent: false, gone: false };
    const { result } = deed;
    if (result === 'awake' || result === 'asleep') {
      things[j] = { ...b, full: result === 'asleep' };
    } else if (result === 'gone') event.gone = true;
    else {
      event.becomes = result === 'grown' ? THINGS[b.word].to : result;
      things[j] = put(event.becomes, { tint: b.tint });
    }
    if (deed.how.includes('once')) things[i] = { ...a, full: true };
    event.spent = deed.how.includes('spent');
    if (deed.eats && THINGS[a.word].gives) event.adds = THINGS[a.word].gives;
    const leave = new Set([event.gone ? j : -1, event.spent ? i : -1]);
    const rest = things.filter((_, n) => !leave.has(n));
    things.splice(0, things.length, ...rest);
    if (event.adds && !things.some(t => t.word === event.adds)) things.push(put(event.adds));
    else event.adds = null;
    event.after = things.map(t => ({ ...t }));
    told.push(event);
  }
  throw new Error(`Never settles: ${things.map(t => t.word)}`);
}

// Writes a word into the margin. Returns { things, told }, or { no } with the reason.
function writeWord(before, word) {
  const change = own(CHANGES, word) ? CHANGES[word] : null;
  if (!change && !own(THINGS, word)) return { no: PLAIN.has(word) ? 'plain' : 'unknown' };
  const things = before.slice();
  if (change) {
    const last = things.at(-1);
    if (!last) return { no: 'nobody' };
    const next = { ...last };
    if ('grow' in change) next.grow = Math.max(-1, Math.min(1, last.grow + change.grow));
    if ('full' in change) {
      if (!THINGS[last.word].living) return { no: 'lifeless' };
      next.full = change.full;
    }
    if ('tint' in change) next.tint = change.tint;
    if (next.grow === last.grow && next.full === last.full && next.tint === last.tint) return { no: 'same' };
    things[things.length - 1] = next;
  } else {
    if (things.some(t => t.word === word)) return { no: 'there' };
    if (things.length >= ROOM) return { no: 'room' };
    things.push(put(word));
  }
  const first = things.map(t => ({ ...t }));
  return { things, first, told: settle(things), changed: !!change };
}

// ---------------------------------------------------------------- letters

const countLetters = text => {
  const count = {};
  for (const c of text) count[c] = (count[c] ?? 0) + 1;
  return count;
};
function canSpell(tray, word) {
  const left = countLetters(tray);
  for (const c of word) if (!left[c]--) return false;
  return true;
}
// The letters needed to spell each of these words, one at a time.
function lettersFor(words) {
  const need = {};
  for (const w of words) for (const [c, n] of Object.entries(countLetters(w))) need[c] = Math.max(need[c] ?? 0, n);
  return Object.entries(need).map(([c, n]) => c.repeat(n)).join('');
}
const ALIVE = [...Object.keys(THINGS), ...Object.keys(CHANGES)];
const wordsIn = tray => ALIVE.filter(w => w.length <= tray.length && canSpell(tray, w));

// ---------------------------------------------------------------- what a page asks
// 'have FOX', 'gone FIRE', 'full CAT', 'PINK PIG', 'BIG RAT' and '3 bird'

const KIND_NAMES = { bird: 'birds', fish: 'fishes', beast: 'beasts', bug: 'creepy-crawlies', shiny: 'treasures', home: 'buildings', person: 'people', tree: 'trees', flower: 'flowers' };
function isMet(goal, things) {
  const [what, which] = goal.split(' ');
  if (/^\d/.test(what)) return things.filter(t => THINGS[t.word].kinds.includes(which)).length >= Number(what);
  const those = things.filter(t => t.word === which);
  if (what === 'gone') return !those.length;
  if (what === 'have') return those.length > 0;
  return those.some(t => (what === 'full' ? t.full : what === 'BIG' ? t.grow > 0 : t.tint === what));
}
const allMet = (goals, things) => goals.every(g => isMet(g, things));
const some = word => {
  const w = word.toLowerCase();
  if (/^(rain|hay|ice|snow|gold|bread|milk|honey|meat|wool|ash|flour|soup|smoke|grass|wheat|corn|rust|barley|rye|jam|ale|wine|ham|salt|coal|iron|ore|wood|hail|frost|fog|mist|dew|water|ivy|clover|cheese)$/.test(w)) return w;
  return `${/^([aeio]|um|ug)/.test(w) && w !== 'ewe' ? 'an' : 'a'} ${w}`;
};
function goalText(goal) {
  const [what, which] = goal.split(' ');
  const w = which.toLowerCase();
  if (/^\d/.test(what)) return `There are ${what} ${KIND_NAMES[which]}`;
  if (what === 'gone') return `There is no ${w}`;
  if (what === 'have') return `There is ${some(which)}`;
  if (what === 'full' && which === 'WITCH') return 'The witch has cast a spell';
  if (what === 'full') return THINGS[which].kinds.includes('rogue') || which === 'MAGPIE' ? `The ${w} has stolen something` : THINGS[which].living ? `The ${w} is fed or asleep` : `The ${w} has caught something`;
  return `There is a ${what.toLowerCase()} ${w}`;
}

// ---------------------------------------------------------------- the solver

const keyOf = things => things.map(t => `${t.word}${t.grow}${t.full ? '*' : ''}${t.tint ?? ''}`).join(' ');
// The fewest words from `start` to all goals, as a list, or null if there is no way within `deep` words or `most` positions.
function solve(start, goals, tray, deep = 4, most = 40000) {
  if (allMet(goals, start)) return [];
  const painted = goals.some(g => CHANGES[g.split(' ')[0]]?.tint);
  const words = wordsIn(tray).filter(w => painted || !CHANGES[w]?.tint);
  const seen = new Set([keyOf(start)]);
  let level = [{ things: start, path: [] }];
  for (let d = 1; d <= deep; d++) {
    const next = [];
    for (const { things, path } of level) {
      for (const w of words) {
        const result = writeWord(things, w);
        if (result.no) continue;
        const key = keyOf(result.things);
        if (seen.has(key)) continue;
        seen.add(key);
        const way = [...path, w];
        if (allMet(goals, result.things)) return way;
        if (seen.size >= most) return null;
        next.push({ things: result.things, path: way });
      }
    }
    level = next;
  }
  return null;
}

// ---------------------------------------------------------------- pages without end

const COMMON = 'EEEAAAIIOOURRSSTTNNLLDDGGHHMMPPCCBBWWKFY';
const shortWords = Object.keys(THINGS).filter(w => w.length <= 6);
const STARTERS = shortWords.filter(w => THINGS[w].living || ['SEED', 'EGG', 'CHEST', 'RAIN', 'FIRE', 'OAK', 'TREE', 'PINE', 'WHEAT', 'CORN', 'ICE', 'SNOW', 'ROCK', 'STONE', 'GOLD', 'CROWN', 'NUT', 'BEAN', 'WOOL', 'LOG', 'SHIP', 'HUT', 'CANDLE', 'IRON', 'CLOUD', 'POND', 'ROSE', 'CASTLE', 'GRASS'].includes(w));

// A page whose shortest way is exactly `length` words. The same seed always gives the same page.
function makePage(seed, length) {
  const chance = dice(seed);
  for (let tries = 0; tries < 3000; tries++) {
    const start = [];
    for (let n = chance.between(1, length > 2 ? 3 : 2); n > 0; n--) {
      const word = chance.pick(STARTERS);
      if (!start.some(t => t.word === word)) start.push(put(word, { full: THINGS[word].living && chance.upTo(8) === 0 }));
    }
    const still = start.map(t => ({ ...t }));
    if (settle(still).length) continue;
    // Play on at random, with words that make something happen.
    let things = start;
    const way = [], deeds = [];
    for (let n = 0; n < length * 12 && way.length < length; n++) {
      const word = chance.pick(shortWords);
      if (way.includes(word) || lettersFor([...way, word]).length > 9) continue;
      const result = writeWord(things, word);
      if (result.no || (!result.told.length && way.length !== 0)) continue;
      things = result.things;
      way.push(word);
      deeds.push(...result.told);
    }
    if (way.length < length || deeds.length < length - 1) continue;
    const asks = [], keep = [];
    for (const t of things) {
      const was = start.find(s => s.word === t.word);
      if (asks.some(g => g.endsWith(` ${t.word}`))) continue;
      if (!was && !way.includes(t.word)) asks.push(`have ${t.word}`);
      else if (t.full && !was?.full) asks.push(`full ${t.word}`);
      // Asked for only if one of the words could do it harm.
      else if (was && way.some(w => w !== t.word && deedOf(put(w), put(t.word))?.result === 'gone')) keep.push(`have ${t.word}`);
    }
    for (const s of start) if (!things.some(t => t.word === s.word)) asks.push(`gone ${s.word}`);
    const goals = [...chance.shuffle(asks).slice(0, length > 2 ? 3 : 2), ...keep].slice(0, 3);
    if (!goals.length || allMet(goals, start)) continue;
    // A page that only asks for what is there already, or for one thing to go, is dull.
    if (length > 2 && goals.length < 2) continue;
    let tray = lettersFor(way);
    while (tray.length < 9) tray += COMMON[chance.upTo(COMMON.length)];
    if (!/[AEIOU].*[AEIOU]/.test(tray) || (tray.match(/[AEIOU]/g).length > 5)) continue;
    // No product may be simply spelled.
    if (goals.some(g => g.startsWith('have') && !start.some(s => s.word === g.slice(5)) && canSpell(tray, g.slice(5)))) continue;
    if (solve(start, goals, tray, length - 1, 1e6)) continue;
    return { start, goals, tray: chance.shuffle([...tray]).join(''), way, par: length };
  }
  throw new Error(`No page for seed ${seed}`);
}

// ---------------------------------------------------------------- which page

const isDay = text => typeof text === 'string' && /^\d{4}-\d\d-\d\d$/.test(text);
const dayText = date => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
// Sunday's page is the long one.
const dailyPage = day => ({ ...makePage(hash(`marginalia ${day}`), new Date(`${day}T12:00:00Z`).getUTCDay() === 0 ? 4 : 3), title: 'The page of the day', text: 'The same for every scribe today.' });
// Number `n` from 0: first the written pages, then pages without end.
function bookPage(n) {
  if (n < PAGES.length) {
    const [title, text, start, goals, way, tray] = PAGES[n];
    return { title, text, start: fromText(start), goals: goals.split(', '), way: way.split(' '), tray, par: way.split(' ').length };
  }
  const seed = hash(`marginalia book ${n}`);
  return { ...makePage(seed, [2, 3, 2, 3, 3][n % 5]), title: `Leaf ${n + 1}`, text: LEAF_LINES[seed % LEAF_LINES.length] };
}

// ---------------------------------------------------------------- a game on one page

class Page {
  constructor(page, words = []) {
    Object.assign(this, page);
    this.words = [];
    this.past = [];
    this.things = page.start.map(t => ({ ...t }));
    // A saved game is the words that were written. One that no longer fits is left off, with all after it.
    for (const w of words) if (typeof w !== 'string' || !this.allows(w) || this.write(w).no) break;
  }
  allows(word) { return this.tray === null || canSpell(this.tray, word); }
  get done() { return this.goals.length > 0 && allMet(this.goals, this.things); }
  write(word) {
    const result = writeWord(this.things, word);
    if (result.no) return result;
    this.past.push(this.things);
    this.things = result.things;
    this.words.push(word);
    return result;
  }
  undo() {
    if (!this.past.length) return false;
    this.things = this.past.pop();
    this.words.pop();
    return true;
  }
  // The next word on a way to the end, or null if there is none near.
  hint() {
    if (this.words.every((w, i) => w === this.way[i])) return this.way[this.words.length] ?? null;
    return solve(this.things, this.goals, this.tray, 3, 15000)?.[0] ?? null;
  }
}

// ---------------------------------------------------------------- saves

const MOST_PAGES = 100000;
function loadSave(data) {
  const save = { version: 1, sound: true, page: 0, seals: {}, found: {}, plain: [], words: [], helped: false, day: null, days: 0, goldDays: 0 };
  if (!isObject(data)) return save;
  save.sound = data.sound !== false;
  save.page = wholeOr(data.page, 0, MOST_PAGES);
  // 2 is gold and 1 is red.
  if (isObject(data.seals)) for (const [n, s] of Object.entries(data.seals)) if (/^(0|[1-9]\d{0,5})$/.test(n) && Number(n) < save.page && (s === 1 || s === 2)) save.seals[n] = s;
  if (isObject(data.found)) for (const w of Object.keys(data.found)) if (own(THINGS, w) || own(CHANGES, w)) save.found[w] = 1;
  if (Array.isArray(data.plain)) save.plain = [...new Set(data.plain.filter(w => PLAIN.has(w)))];
  const wordList = list => (Array.isArray(list) ? list.filter(w => typeof w === 'string' && /^[A-Z]{2,12}$/.test(w)).slice(0, 200) : []);
  save.words = wordList(data.words);
  save.helped = data.helped === true;
  if (isObject(data.day) && isDay(data.day.date)) save.day = { date: data.day.date, words: wordList(data.day.words), helped: data.day.helped === true, seal: wholeOr(data.day.seal, 0, 2) };
  save.days = wholeOr(data.days, 0, 1e6);
  save.goldDays = Math.min(save.days, wholeOr(data.goldDays, 0, 1e6));
  return save;
}

// ---------------------------------------------------------------- the word book, in words

const sayList = list => (list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`);
const SEL_NAMES = {
  beast: 'beasts', bird: 'birds', fish: 'fish', bug: 'creepy-crawlies', person: 'people', monster: 'monsters', grain: 'grain', greens: 'green plants', food: 'food', fruit: 'fruit', burn: 'whatever burns',
  flower: 'flowers', bread: 'bread', fire: 'fire', light: 'lamps', iron: 'iron', mist: 'mist and smoke', breezy: 'hats, flags and kites', boat: 'boats', night: 'what belongs to the night', ice: 'ice and snow', still: 'still water', tree: 'trees',
  clay: 'pots and cups', dust: 'dust and webs', veg: 'vegetables', stone: 'stones', wild: 'wild beasts', shiny: 'treasure', rogue: 'thieves', spirit: 'spirits', lay: 'people', royal: 'royalty', home: 'buildings', water: 'water', holy: 'holy people', gust: 'wind',
};
const selName = s => SEL_NAMES[s] ?? some(s);
function describe(word) {
  const change = own(CHANGES, word) ? CHANGES[word] : null;
  if (change) return 'Changes the last thing in the margin.';
  const t = THINGS[word], lines = [];
  if (t.living) lines.push(`Size ${t.size}.`);
  for (const d of DEEDS) {
    if (!fits(word, d.who)) continue;
    const then = d.result === 'gone' || d.result === 'awake' || d.result === 'asleep' ? '' : d.result === 'grown' ? ', which grow' : `, and leaves ${some(d.result)}`;
    lines.push(`${capital(d.verb)} ${sayList(d.whom.map(selName))}${then}.`);
  }
  const prey = k => LIVING.includes(k) || THINGS[k]?.living;
  if (t.diet.length) lines.push(`Eats ${sayList([...t.diet.filter(prey).map(k => (LIVING.includes(k) ? `smaller ${selName(k)}` : selName(k))), ...t.diet.filter(k => !prey(k)).map(selName)])}.`);
  if (t.gives) lines.push(`Fed, it leaves ${some(t.gives)}.`);
  if (t.to) lines.push(`Watered, it grows into ${some(t.to)}.`);
  // For one that does nothing by itself, who does something with it.
  if (!lines.length) {
    const users = Object.keys(THINGS).filter(w => deedsFor(w, word).length).map(w => w.toLowerCase());
    lines.push(users.length ? `Of interest to ${users.length > 8 ? `${users.filter((_, i) => i % Math.ceil(users.length / 7) === 0).join(', ')} and others` : sayList(users)}.` : 'Nobody in the margin has any use for it.');
  }
  return lines.join(' ');
}
