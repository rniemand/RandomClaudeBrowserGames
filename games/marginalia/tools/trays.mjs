// Writes the letters of the pages that have none yet into pages.js. Usage: node games/marginalia/tools/trays.mjs
// Empty a page's last text first to get new letters for it.
import { readFileSync, writeFileSync } from 'node:fs';
import { loadRules } from '../../../shared/tools/rules.mjs';

const rules = loadRules(import.meta.url, '../../../shared/basics.js', '../../../shared/random.js', '../words.js', '../pages.js', '../sim.js');
const { PAGES, fromText, lettersFor, solve, canSpell, dice, COMMON } = rules;
const file = new URL('../pages.js', import.meta.url);
let text = readFileSync(file, 'utf8');
PAGES.forEach(([title, , start, goals, way, tray], n) => {
  if (tray) return;
  const words = way.split(' '), asks = goals.split(', ');
  for (let seed = 0; seed < 400; seed++) {
    const chance = dice(seed * 1000 + n);
    let letters = lettersFor(words);
    const size = Math.max(n < 5 ? 7 : 9, letters.length + 1);
    while (letters.length < size) letters += chance.pick([...COMMON]);
    // Nothing that is to be made may be simply spelled.
    if (asks.some(g => g.startsWith('have') && !words.includes(g.slice(5)) && !start.split(' ').includes(g.slice(5)) && canSpell(letters, g.slice(5)))) continue;
    const best = solve(fromText(start), asks, letters, words.length, 1e6);
    if (best?.length !== words.length) { if (seed === 399) console.log('No letters for', title, best); continue; }
    const mixed = chance.shuffle([...letters]).join('');
    const line = text.split('\n').find(l => l.startsWith(`  ['${title}',`));
    text = text.replace(line, line.replace(/'[A-Z]*'\],$/, `'${mixed}'],`));
    break;
  }
});
writeFileSync(file, text);
