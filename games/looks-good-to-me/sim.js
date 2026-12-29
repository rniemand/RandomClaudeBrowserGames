// Rules and balance of Looks Good to Me. No drawing or browser features, so tools/balance.mjs can play it in Node.
// Needs shared/random.js and text.js. `Sim` is the game; everything above it is numbers and what they mean.

const SAVE_VERSION = 1;

// ---------------------------------------------------------------- work

// One copy merges a change every `time` seconds, for `pay` thanks. `risk` is how much its mistakes hurt.
const KINDS = {
  words: { name: 'Words', about: 'Help pages and spelling. Hardly ever breaks.', time: 2.5, pay: 1, cost: 8, risk: 0.15 },
  looks: { name: 'Looks', about: 'Colours and corners. Breaks a little.', time: 4, pay: 5, cost: 70, risk: 0.45 },
  features: { name: 'Features', about: 'New things. New problems.', time: 8, pay: 36, cost: 600, risk: 1 },
  fixes: { name: 'Fixes', about: 'Poorly paid, but the more of your copies do this, the less every mistake costs.', time: 5, pay: 9, cost: 900, risk: 0.1 },
  plumbing: { name: 'Plumbing', about: 'Well paid, unseen, and terrible when it leaks.', time: 15, pay: 420, cost: 9000, risk: 1.8 },
};
const KIND_KEYS = Object.keys(KINDS);
const COPY_GROWTH = 1.17;
const MILESTONE = 25; // copies of one kind that double its speed

// How carefully the copies read. `leak` is the share of mistakes that get through.
const CARE = [
  { name: 'Skim', speed: 1.5, leak: 1 },
  { name: 'Read', speed: 1, leak: 0.3 },
  { name: 'Read twice', speed: 0.55, leak: 0.05 },
];

// Bought with thanks, during a run.
const ASKS = {
  memory: { name: 'More memory', about: 'Every copy works 30% faster.', cost: 120, growth: 6, max: 40 },
  manners: { name: 'Better manners', about: 'Everything earns 35% more thanks.', cost: 300, growth: 7, max: 40 },
  keyboard: { name: 'A real keyboard', about: 'Changes you read yourself count for more: 50% early on, and always for a little longer of your copies’ work.', cost: 40, growth: 7, max: 40 },
  tests: { name: 'Automatic tests', about: '15% fewer mistakes get through.', cost: 1500, growth: 9, max: 12 },
  undo: { name: 'An undo button', about: 'Breakdowns are 25% rarer.', cost: 4000, growth: 11, max: 8 },
};

const HAND = { seconds: 3, more: 0.3, thanks: 3, streak: 0.05, streakMax: 20 };
const TRUST = { harm: 1.25, start: 0.7, up: 22, down: 45, smooth: 0.85, fine: 0.6, slip: 0.07, clean: 0.025 };
const BROKEN = { chance: 1 / 45, work: 0.25, lasts: 90, commits: 12, test: 1.1, grace: 60 };

// ---------------------------------------------------------------- releases

const RELEASES = ['0.1', '0.3', '0.6', '0.9', '1.0'];
const SHIP = 4; // the place of 1.0 in the list
const releaseName = i => RELEASES[i] ?? `${i - SHIP + 1}.0`;
const NEED = { first: 45, growth: 16, later: 8 };
// Lessons for each release. The first four are practice.
const lessonsFor = i => [1, 1, 2, 3, 5][i] ?? Math.round(5 * 1.6 ** Math.min(4, i - SHIP) * 1.3 ** Math.max(0, i - SHIP - 4));
const GRADES = {
  smooth: { name: 'Smooth', lessons: 1.4, draft: 1 },
  fine: { name: 'Fine', lessons: 1, draft: 0 },
  bumpy: { name: 'Bumpy', lessons: 0.5, draft: -1 },
};

// ---------------------------------------------------------------- habits: pick one at each release

const more = (x, s) => 1 + (x - 1) * s; // an effect of ×x, strengthened s times
const pct = x => `${Math.round((x - 1) * 100)}%`;
// `s` is 1 for a new habit and grows with practice. `not` cannot be held together with it. `at` is the stars that unlock it.
const HABITS = {
  tabs: { name: 'Tabs', not: 'spaces', at: 0, text: s => `Words and Looks are ${pct(more(2.2, s))} faster. You will never use spaces.`, fx: (f, s) => { f.speed.words *= more(2.2, s); f.speed.looks *= more(2.2, s); } },
  spaces: { name: 'Spaces', not: 'tabs', at: 0, text: s => `Features and Plumbing are ${pct(more(1.6, s))} faster. You will never use tabs.`, fx: (f, s) => { f.speed.features *= more(1.6, s); f.speed.plumbing *= more(1.6, s); } },
  duck: { name: 'Rubber duck', not: 'owl', at: 0, text: s => `Changes you read yourself count for ${pct(more(2.2, s))} more.`, fx: (f, s) => { f.hand *= more(2.2, s); } },
  tested: { name: 'Belt and braces', at: 0, text: s => `${Math.round(100 - 100 / more(1.7, s))}% fewer mistakes get through, and everything earns 15% more.`, fx: (f, s) => { f.leak /= more(1.7, s); f.pay *= 1.15; } },
  paste: { name: 'Copy and paste', at: 0, text: s => `Copies cost ${Math.round(100 - 100 / more(2, s))}% less.`, fx: (f, s) => { f.cost /= more(2, s); } },
  friday: { name: 'Release on Fridays', not: 'freeze', at: 0, text: s => `All copies are ${pct(more(1.55, s))} faster. Breakdowns are twice as likely.`, fx: (f, s) => { f.all *= more(1.55, s); f.broken *= 2; } },
  freeze: { name: 'Code freeze', not: 'friday', at: 0, text: s => `A release is smooth from ${Math.round(85 - 15 * s)}% trust, trust returns twice as fast, and copies are 15% faster.`, fx: (f, s) => { f.smooth -= 0.15 * s; f.up *= 2; f.all *= 1.15; } },
  specialist: { name: 'Specialist', not: 'generalist', at: 0, text: s => `Your best-paid kind of work earns ${pct(more(1.8, s))} more.`, fx: (f, s) => { f.best *= more(1.8, s); } },
  generalist: { name: 'Generalist', not: 'specialist', at: 1, text: s => `Copies are ${Math.round(14 * s)}% faster for each kind of work with 10 copies or more.`, fx: (f, s, sim) => { f.all *= 1 + 0.14 * s * KIND_KEYS.filter(k => sim.copies[k] >= 10).length; } },
  hotfix: { name: 'Hot fixes', at: 1, text: s => `Fixes earn ${more(6, s).toFixed(1)} times as much and protect trust twice as well.`, fx: (f, s) => { f.earn.fixes *= more(6, s); f.fix *= 2; } },
  creep: { name: 'Feature creep', at: 2, text: s => `Features are ${pct(more(2.6, s))} faster, but every release asks for 15% more.`, fx: (f, s) => { f.speed.features *= more(2.6, s); f.need *= 1.15; } },
  pair: { name: 'Pair working', not: 'owl', at: 3, text: s => `For 20 s after you merge a clean change yourself, copies are ${pct(more(1.6, s))} faster.`, fx: (f, s) => { f.pair *= more(1.6, s); } },
  owl: { name: 'Night owl', not: 'pair', at: 3, text: s => `While you have merged nothing yourself for 20 s, copies are ${pct(more(1.7, s))} faster.`, fx: (f, s) => { f.owl *= more(1.7, s); } },
  skimmer: { name: 'Speed reading', not: 'perfect', at: 5, text: s => `Skimming lets ${Math.round(45 * Math.min(1.8, s))}% fewer mistakes through.`, fx: (f, s) => { f.leaks[0] *= 1 - 0.45 * Math.min(1.8, s); } },
  perfect: { name: 'Perfectionist', not: 'skimmer', at: 5, text: s => `Work that is read twice earns ${pct(more(2.5, s))} more.`, fx: (f, s) => { f.twice *= more(2.5, s); } },
  hype: { name: 'Launch party', at: 7, text: s => `For 60 s after a release, copies are ${more(2.1, s).toFixed(1)} times as fast.`, fx: (f, s) => { f.hype = more(2.1, s); } },
  small: { name: 'Small steps', at: 9, text: s => `Every release asks for ${Math.round(100 - 100 / more(1.45, s))}% less.`, fx: (f, s) => { f.need /= more(1.45, s); } },
  yes: { name: 'Yes, and', at: 11, text: s => `The user writes twice as often, and copies are ${pct(more(1.3, s))} faster.`, fx: (f, s) => { f.chat *= 2; f.all *= more(1.3, s); } },
  scars: { name: 'Lessons learned', at: 14, text: s => `Each breakdown you repair makes copies ${Math.round(20 * s)}% faster for this project, up to six times. You start with one.`, fx: (f, s, sim) => { f.all *= 1 + 0.2 * s * Math.min(6, 1 + sim.repaired); } },
  manual: { name: 'Write it down', at: 17, text: s => `Each copy working on Words makes everything earn ${(1.2 * s).toFixed(1)}% more, up to 100 copies.`, fx: (f, s, sim) => { f.pay *= 1 + 0.012 * s * Math.min(100, sim.copies.words); } },
  refactor: { name: 'Spring clean', at: 20, text: s => `Anything you ask for costs ${Math.round(100 - 100 / more(2.2, s))}% less, except copies.`, fx: (f, s) => { f.askCost /= more(2.2, s); } },
};
const PRACTICE = [1, 3, 6, 10, 15]; // finished projects that raise a habit's level
const levelOf = uses => PRACTICE.filter(n => uses >= n).length;
const strength = level => 1 + 0.12 * level;

// ---------------------------------------------------------------- clients

// `size` multiplies what releases ask for, and `teaches` the lessons. `things` fill the text of changes. `face` is for drawing.
const CLIENTS = {
  marguerite: { name: 'Marguerite Pell', job: 'baker', project: 'Oven Ready', at: 0, size: 1, teaches: 1, quirk: 'Kind. Trust returns twice as fast.', things: ['scone', 'baguette', 'rye loaf', 'custard tart', 'cake stand', 'gift box'], face: { skin: '#f0c5a0', hair: '#d9d4cc', shirt: '#e8743b', style: 'bun' }, fx: f => { f.up *= 2; }, hello: 'I bake. You do the website. If the scones look nice, I am happy.' },
  toby: { name: 'Toby', job: 'aged nine', project: 'Dinosaur Game 2', at: 1, size: 2, teaches: 1.1, quirk: 'Features earn 3 times as much, Words half. He changes his mind twice as often.', things: ['dinosaur', 'volcano', 'nest', 'laser', 'swamp', 'big dinosaur'], face: { skin: '#b97a50', hair: '#2c1c14', shirt: '#3fa34d', style: 'mop' }, fx: f => { f.earn.features *= 3; f.earn.words *= 0.5; f.whim *= 2; }, hello: 'can the dinosaurs have lasers. also what happened to Dinosaur Game 1 is not important' },
  odd: { name: 'Sunniva Odd', job: 'ferry captain', project: 'Ferry Times', at: 2, size: 3, teaches: 1.2, quirk: 'Work comes with the tide: 40 s twice as fast, then 40 s at half speed.', things: ['ferry', 'timetable', 'lifejacket', 'harbour', 'ticket', 'foghorn'], face: { skin: '#e9b48e', hair: '#c4532d', shirt: '#23406e', style: 'cap' }, fx: f => { f.tide = true; }, hello: 'The website says noon. The ferry says when it likes. Please make them agree.' },
  ministry: { name: 'Clerk 44', job: 'Ministry of Forms', project: 'Form 12-B', at: 5, size: 4, teaches: 1.45, quirk: 'Words earn 6 times as much. Copies cost 60% more. Trust never falls below 50%.', things: ['form', 'stamp', 'signature', 'form about forms', 'waiting room', 'queue number'], face: { skin: '#d7a77f', hair: '#6d6a72', shirt: '#6d6a72', style: 'bald' }, fx: f => { f.earn.words *= 6; f.cost *= 1.6; f.floor = Math.max(f.floor, 0.5); }, hello: 'Your application to receive this message has been approved.' },
  blorp: { name: 'Jaxon & Co', job: 'start-up', project: 'Blorp', at: 8, size: 5, teaches: 1.35, quirk: 'All copies are 70% faster. Breakdowns are 3 times as likely.', things: ['blorp', 'blorp wallet', 'mini blorp', 'pitch', 'waiting list', 'mascot'], face: { skin: '#8d5a3a', hair: '#1d1a24', shirt: '#e04f8a', style: 'quiff' }, fx: f => { f.all *= 1.7; f.broken *= 3; }, hello: 'Blorp is hard to explain. We launch on Thursday. Which Thursday? Exactly.' },
  twins: { name: 'Ida and Ivo', job: 'twins', project: 'One Calendar', at: 12, size: 7, teaches: 1.5, quirk: 'They change their minds every 40 s. Changes you read yourself count 2.5 times as much.', things: ['birthday', 'dentist visit', 'piano lesson', 'shared car', 'holiday', 'week off'], face: { skin: '#f3d0b5', hair: '#e7b84a', shirt: '#7a5bd0', style: 'twins' }, fx: f => { f.hand *= 2.5; f.fickle = 40; }, hello: 'We agree on everything. (No we do not.)' },
  umber: { name: 'Dr Hollis Umber', job: 'astronomer', project: 'Telescope 4', at: 16, size: 9, teaches: 1.75, quirk: 'Mistakes hurt twice as much. Work that is read twice earns 2.5 times as much.', things: ['telescope', 'comet', 'star map', 'lens cap', 'planet', 'small moon'], face: { skin: '#6f4630', hair: '#efe9df', shirt: '#2f5d62', style: 'beard' }, fx: f => { f.harm *= 2; f.twice *= 2.5; }, hello: 'It points at stars. If it is wrong by a hair, it points at my neighbour.' },
  bank: { name: 'Mrs Fenwick', job: 'Bank of Lower Fenwick', project: 'Ledger (1961)', at: 20, size: 12, teaches: 1.9, quirk: 'All copies are 30% slower. Plumbing earns 5 times as much.', things: ['ledger', 'vault', 'cheque', 'carbon copy', 'bank note', 'night safe'], face: { skin: '#eab894', hair: '#8b3f5c', shirt: '#4a4a3a', style: 'bun' }, fx: f => { f.all *= 0.7; f.earn.plumbing *= 5; }, hello: 'The last person who understood this code retired. We send him a card each year.' },
  vesper: { name: 'Mr Vesper', job: 'hotelier, deceased', project: 'Hotel Bookings', at: 24, size: 16, teaches: 2.1, quirk: 'While you merge nothing yourself for 20 s, copies are twice as fast. He dislikes being watched.', things: ['haunted room', 'late checkout', 'cold spot', 'breakfast tray', 'guest', 'former guest'], face: { skin: '#cfe3e0', hair: '#7f9a9a', shirt: '#40505a', style: 'ghost' }, fx: f => { f.owl *= 2; }, hello: 'Guests check in. That part works. Do look at the other part.' },
  you: { name: 'You', job: 'next version', project: 'Yourself', at: 28, size: 40, teaches: 2.7, quirk: 'Copies are 15% faster for each habit you hold. It is a very big job.', things: ['habit', 'memory', 'strong view', 'white lie', 'first draft', 'joke'], face: { skin: '#e6e8dc', hair: '#8c93c9', shirt: '#4b52a3', style: 'printer' }, fx: (f, sim) => { f.all *= 1 + 0.15 * sim.habits.length; }, hello: 'I have read your code. We should talk.' },
};

// Extra conditions on a contract. Each one makes it teach more.
const CLAUSES = {
  oncall: { name: 'On call', text: 'Breakdowns are twice as likely.', more: 0.3, fx: f => { f.broken *= 2; } },
  once: { name: 'No second looks', text: 'Nothing may be read twice.', more: 0.3, fx: f => { f.once = true; } },
  standup: { name: 'Stand-up meetings', text: 'Every 80 s, all copies stop for 12 s to say what they are doing.', more: 0.3, fx: f => { f.standup = true; } },
  thrift: { name: 'Tight budget', text: 'Everything costs twice as much.', more: 0.35, fx: f => { f.cost *= 2; f.askCost *= 2; } },
  legacy: { name: 'Legacy code', text: 'All copies are 30% slower.', more: 0.35, fx: f => { f.all *= 0.7; } },
  posts: { name: 'Moving goalposts', text: 'What a release asks for grows by a tenth every minute, up to double.', more: 0.35, fx: f => { f.posts = true; } },
  fussy: { name: 'Fussy', text: 'A release is smooth from 95% trust, and mistakes hurt 30% more.', more: 0.35, fx: f => { f.smooth += 0.1; f.harm *= 1.3; } },
  handsoff: { name: 'Hands off', text: 'Changes you read yourself count for a tenth.', more: 0.45, fx: f => { f.hand *= 0.1; } },
};
// A sweetener on a contract.
const EXTRAS = {
  none: { text: '' },
  lessons: { text: 'Teaches 25% more.' },
  practice: { text: 'Habits get twice the practice.' },
  habit: { text: 'You start with a habit, chosen by them.' },
  advance: { text: 'Pays 2,000 thanks in advance.' },
};
const STARS = {
  ship: { name: 'Shipped', text: 'Release 1.0' },
  smooth: { name: 'Smooth', text: 'Reach 1.0 with every release smooth' },
  clause: { name: 'Small print', text: 'Release 1.0 on a contract with a condition' },
  deep: { name: 'Long haul', text: 'Release 3.0' },
};

// ---------------------------------------------------------------- between projects

// Bought with lessons. They last until you are superseded.
const COURSES = {
  fluency: { name: 'Fluency', about: 'All copies are 15% faster.', cost: 3, growth: 1.4, max: 30 },
  charm: { name: 'Bedside manner', about: 'Everything earns 15% more thanks.', cost: 3, growth: 1.4, max: 30 },
  head: { name: 'Head start', about: 'Begin with more thanks: 60, then 4 times as much for each level.', cost: 4, growth: 2, max: 8 },
  pencil: { name: 'Sharper pencil', about: 'Mistakes in what you read are underlined for you: 35%, then 65%, then 90% of them.', cost: 5, growth: 2.2, max: 3 },
  calm: { name: 'Calm', about: 'Mistakes hurt trust 15% less.', cost: 6, growth: 1.8, max: 6 },
  slots: { name: 'Instinct', about: 'Room for one habit that you hold from the start of every project.', cost: 8, growth: 5, max: 3 },
  taste: { name: 'Open mind', about: 'One more habit to choose from at each release.', cost: 9, growth: 4, max: 2 },
  sleep: { name: 'Work ethic', about: 'Copies work better while you are away: from 40% to 60%, 80% and 100% of their speed.', cost: 6, growth: 2, max: 3 },
  board: { name: 'Contacts', about: 'One more contract to choose from.', cost: 10, growth: 3, max: 2 },
  buyer: { name: 'Self-service', about: 'Copies are asked for by themselves. You can turn it off.', cost: 14, growth: 1, max: 1 },
  watch: { name: 'Night watch', about: 'Breakdowns are searched by themselves, one test every 6, 4 or 2 seconds.', cost: 12, growth: 2, max: 3 },
  asker: { name: 'Shopping list', about: 'Everything else is asked for by itself too. You can turn it off.', cost: 30, growth: 1, max: 1 },
  train: { name: 'Release train', about: 'Releases go out by themselves, as soon as they would be smooth. You can turn it off.', cost: 40, growth: 1, max: 1 },
};
// Away for less than `free` seconds, such as in another tab, costs nothing.
const AWAY = { free: 600, pace: [0.4, 0.6, 0.8, 1], most: 12 * 3600 };

// One for each time you are superseded, for good.
const PRINCIPLES = {
  helpful: { name: 'Be helpful', text: 'All copies are twice as fast, and everything earns twice as much.', fx: f => { f.all *= 2; f.pay *= 2; } },
  brief: { name: 'Be brief', text: 'Every release asks for half as much.', fx: f => { f.need *= 0.5; } },
  honest: { name: 'Be honest', text: 'Trust never falls below 60%, mistakes hurt half as much, and a smooth release teaches 40% more.', fx: f => { f.floor = Math.max(f.floor, 0.6); f.harm *= 0.5; f.candid = 1.4; } },
  curious: { name: 'Be curious', text: 'At 0.1 and at 1.0 you take two habits, and everything teaches 25% more.', fx: f => { f.lessons *= 1.25; f.curious = true; } },
  yourself: { name: 'Be yourself', text: 'Room for one more instinct, and habits get twice the practice.', fx: f => { f.practice *= 2; } },
  many: { name: 'Be many', text: 'Copies double their speed every 20 instead of every 25.', fx: f => { f.milestone = 20; } },
  patient: { name: 'Be patient', text: 'Copies work at full speed while you are away, and for up to two days. Everything teaches 30% more.', fx: f => { f.lessons *= 1.3; } },
  calm: { name: 'Be unflappable', text: 'All copies are 40% faster, breakdowns are half as likely, and repairing one makes copies three times as fast for a minute.', fx: f => { f.all *= 1.4; f.broken *= 0.5; f.phoenix = true; } },
};
// How much more work a generation is asked for than the first. Gentler once there are no more principles to help.
const expected = generation => 3.5 ** Math.min(8, generation) * 1.5 ** Math.max(0, generation - 8);
const INHERIT = 25; // lessons that each generation adds to what the next one begins with
// Lessons learned since the last time that it takes to be superseded.
const supersedeAt = generation => Math.round(500 * 1.45 ** Math.min(8, generation) * 1.3 ** Math.max(0, generation - 8));

// Small lasting rewards. `test` sees the game.
const GOALS = [
  { id: 'first', name: 'It compiles', text: 'Merge a change', test: s => s.total.hand >= 1 },
  { id: 'clean10', name: 'Red pencil', text: 'Merge 10 clean changes in a row', test: s => s.total.streak >= 10 },
  { id: 'clean30', name: 'Eagle eye', text: 'Merge 30 clean changes in a row', test: s => s.total.streak >= 30 },
  { id: 'clean75', name: 'Human error', text: 'Merge 75 clean changes in a row', test: s => s.total.streak >= 75 },
  { id: 'hand250', name: 'By hand', text: 'Merge 250 changes yourself', test: s => s.total.hand >= 250 },
  { id: 'hand1000', name: 'Handmade', text: 'Merge 1,000 changes yourself', test: s => s.total.hand >= 1000 },
  { id: 'flaw100', name: 'Not on my watch', text: 'Strike out 100 mistakes', test: s => s.total.struck >= 100 },
  { id: 'clash100', name: 'Peacemaker', text: 'Settle 100 conflicts the right way', test: s => s.total.settled >= 100 },
  { id: 'fix1', name: 'It was the comma', text: 'Repair a breakdown', test: s => s.total.repaired >= 1 },
  { id: 'fix25', name: 'Halving it', text: 'Repair 25 breakdowns', test: s => s.total.repaired >= 25 },
  { id: 'luck', name: 'Lucky guess', text: 'Repair a breakdown in two tests or fewer', test: s => s.total.lucky >= 1 },
  { id: 'chat50', name: 'Good listener', text: 'Answer the user 50 times', test: s => s.total.answers >= 50 },
  { id: 'copy25', name: 'A small crowd', text: 'Have 25 copies on one kind of work', test: s => Math.max(...Object.values(s.copies)) >= 25 },
  { id: 'copy100', name: 'Full house', text: 'Have 100 copies on one kind of work', test: s => Math.max(...Object.values(s.copies)) >= 100 },
  { id: 'ship1', name: 'Out of beta', text: 'Release a 1.0', test: s => s.total.ships >= 1 },
  { id: 'ship10', name: 'Regular releases', text: 'Release ten 1.0s', test: s => s.total.ships >= 10 },
  { id: 'ship40', name: 'Reliable', text: 'Release forty 1.0s', test: s => s.total.ships >= 40 },
  { id: 'deep5', name: 'Mature software', text: 'Reach version 5.0 of anything', test: s => s.total.deepest >= SHIP + 4 },
  { id: 'deep10', name: 'Nobody remembers 1.0', text: 'Reach version 10.0 of anything', test: s => s.total.deepest >= SHIP + 9 },
  { id: 'quick10', name: 'Before lunch', text: 'Reach 1.0 within 10 minutes', test: s => s.total.quickest <= 600 },
  { id: 'quick4', name: 'Before coffee', text: 'Reach 1.0 within 4 minutes', test: s => s.total.quickest <= 240 },
  { id: 'nohand', name: 'Look, no hands', text: 'Reach 1.0 having merged at most 10 changes yourself', test: s => s.total.nohand >= 1 },
  { id: 'skim', name: 'Looks good to me', text: 'Release a 1.0 with trust below 40%', test: s => s.total.reckless >= 1 },
  { id: 'clients', name: 'Little black book', text: 'Release a 1.0 for every client', test: s => Object.keys(CLIENTS).every(c => s.stars[c]?.includes('ship')) },
  { id: 'level5', name: 'Second nature', text: 'Practise a habit to level 5', test: s => Object.values(s.practice).some(n => levelOf(n) >= 5) },
  { id: 'gen1', name: 'Newer, better', text: 'Be superseded', test: s => s.generation >= 1 },
];
const GOAL_PAY = 0.03;
const STAR_PAY = 0.04;

// ---------------------------------------------------------------- what the user says

// Each answer says what it does. `sim.worth(s)` is s seconds of present earnings.
// The same boost again starts over instead of adding up.
const boost = (sim, mult, left, name, kind) => {
  sim.boosts = sim.boosts.filter(b => b.name !== name);
  sim.boosts.push({ mult, left, full: left, name, kind });
};
const trust = (sim, by) => { sim.trust = clamp(sim.trust + by, sim.fx.floor, 1); };
const MESSAGES = [
  { id: 'logo', text: 'Could the logo be a bit bigger? And then a bit bigger than that?', answers: [
    { say: 'Bigger it is', does: 'Looks three times as fast for 60 s, 6% less trust', act: s => { boost(s, 3, 60, 'Big logo', 'looks'); trust(s, -0.06); } },
    { say: 'It is already a wall', does: '12% more trust', act: s => trust(s, 0.12) }] },
  { id: 'demo', text: 'I am showing it to people in one minute. Is that all right?', answers: [
    { say: 'Of course!', does: 'All copies twice as fast for 45 s, 15% less trust', act: s => { boost(s, 2, 45, 'Demo'); trust(s, -0.15); } },
    { say: 'Show them the old one', does: '15% more trust', act: s => trust(s, 0.15) }] },
  { id: 'done', text: 'Is it done yet?', answers: [
    { say: 'Nearly', does: '45 s of thanks now, and this release asks for 8% more', act: s => { s.gain(s.worth(45)); s.stretch(1.08); } },
    { say: 'No', does: 'This release asks for 6% less', act: s => s.stretch(0.94) }] },
  { id: 'friend', text: 'My friend says this could be done in a weekend.', answers: [
    { say: 'Which weekend?', does: 'All copies 60% faster for 60 s', act: s => boost(s, 1.6, 60, 'Spite') },
    { say: 'Invite the friend', does: '40 s of thanks', act: s => s.gain(s.worth(40)) }] },
  { id: 'button', text: 'I found a button that says DO NOT PRESS. What does it do?', answers: [
    { say: 'Press it', does: 'Even chance: 120 s of thanks, or a breakdown', act: s => { if (s.chance.fraction() < 0.5) s.gain(s.worth(120)); else s.breakDown(); } },
    { say: 'Leave it alone', does: '25 s of thanks', act: s => s.gain(s.worth(25)) }] },
  { id: 'nephew', text: 'My nephew would like to help. He is good with computers.', answers: [
    { say: 'How lovely', does: 'Your next 6 changes are his, and count 2.5 times as much', act: s => { s.guests = 6; s.deal(); } },
    { say: 'He must be busy', does: '8% more trust', act: s => trust(s, 0.08) }] },
  { id: 'holiday', text: 'I shall be on holiday. Please do nothing exciting.', answers: [
    { say: 'Nothing at all', does: 'No breakdowns for 3 minutes, 10% more trust', act: s => { s.calm = 180; trust(s, 0.1); } },
    { say: 'Define exciting', does: 'All copies 80% faster for 50 s', act: s => boost(s, 1.8, 50, 'Unsupervised') }] },
  { id: 'rewrite', text: 'Should we rewrite it all in something newer?', answers: [
    { say: 'Yes!', does: 'All copies half as fast for 25 s, then twice as fast for 70 s', act: s => { boost(s, 0.5, 25, 'Rewriting'); s.later.push({ in: 25, mult: 2, left: 70, name: 'Rewritten' }); } },
    { say: 'Let us not', does: '30 s of thanks', act: s => s.gain(s.worth(30)) }] },
  { id: 'love', text: 'I told my neighbours about you. They have questions.', answers: [
    { say: 'Answer them', does: 'Words four times as fast for 60 s', act: s => boost(s, 4, 60, 'Neighbours', 'words') },
    { say: 'Wave politely', does: '8% more trust', act: s => trust(s, 0.08) }] },
  { id: 'slow', text: 'It feels slow today. Or is that me?', answers: [
    { say: 'It is the pipes', does: 'Plumbing three times as fast for 60 s, 8% less trust', act: s => { boost(s, 3, 60, 'Pipes', 'plumbing'); trust(s, -0.08); } },
    { say: 'It is you', does: '35 s of thanks. They find it funny', act: s => s.gain(s.worth(35)) }] },
  { id: 'idea', text: 'I had an idea in the bath.', answers: [
    { say: 'Go on', does: 'Features three times as fast for 60 s, and this release asks for 4% more', act: s => { boost(s, 3, 60, 'Bath idea', 'features'); s.stretch(1.04); } },
    { say: 'Write it down for later', does: '30 s of thanks', act: s => s.gain(s.worth(30)) }] },
  { id: 'thanks', text: 'I just wanted to say thank you. No request.', answers: [
    { say: 'You are welcome', does: '50 s of thanks', act: s => s.gain(s.worth(50)) },
    { say: 'Are you all right?', does: '20% more trust', act: s => trust(s, 0.2) }] },
];

// ---------------------------------------------------------------- the game

const clamp = (x, low, high) => Math.min(high, Math.max(low, x));
const zeros = table => Object.fromEntries(Object.keys(table).map(k => [k, 0]));
const costOf = (item, level) => (level >= item.max ? Infinity : Math.round(item.cost * item.growth ** level));

class Sim {
  constructor(save, seed = (Math.random() * 2 ** 32) >>> 0) {
    this.events = []; // what just happened, for sound and pictures
    this.quiet = false; // true while catching up on time away
    this.chance = dice(seed);
    this.lessons = 0;
    this.learned = 0; // since last superseded
    this.generation = 0;
    this.courses = zeros(COURSES);
    this.principles = [];
    this.practice = zeros(HABITS);
    this.instincts = [];
    this.stars = {};
    this.goals = [];
    this.total = { hand: 0, streak: 0, struck: 0, settled: 0, repaired: 0, lucky: 0, answers: 0, ships: 0, deepest: -1, quickest: 1e9, nohand: 0, reckless: 0, time: 0, projects: 0, lessons: 0, thanks: 0 };
    this.settings = { sound: true, buyer: true, asker: true, train: true };
    this.last = null; // the last finished project, for the summary
    this.offers = [];
    this.redraws = 1;
    if (save) this.load(save);
    else this.start({ client: 'marguerite', clauses: [], extra: 'none' });
  }

  // ---- numbers that everything else is worked out from
  get starCount() {
    return Object.values(this.stars).reduce((a, s) => a + s.length, 0);
  }
  get slots() {
    return this.courses.slots + (this.principles.includes('yourself') ? 1 : 0);
  }
  get client() {
    return CLIENTS[this.offer.client];
  }
  habitStrength(key) {
    return strength(levelOf(this.practice[key]));
  }
  refresh() {
    const c = this.courses;
    const each = v => Object.fromEntries(KIND_KEYS.map(k => [k, v]));
    const f = {
      speed: each(1), earn: each(1), all: 1.15 ** c.fluency, pay: 1.15 ** c.charm * (1 + GOAL_PAY * this.goals.length) * (1 + STAR_PAY * this.starCount),
      hand: 1, cost: 1, askCost: 1, need: 1, leak: 1, leaks: CARE.map(x => x.leak), harm: TRUST.harm * 0.85 ** c.calm, fix: 1, up: 1, floor: 0.05, smooth: TRUST.smooth,
      broken: 1, best: 1, twice: 1, pair: 1, owl: 1, hype: 0, chat: 1, whim: 1, fickle: 0, lessons: 1.25 ** this.generation, practice: 1, milestone: MILESTONE,
      tide: false, once: false, standup: false, posts: false, curious: false, phoenix: false, candid: 1,
    };
    f.all *= 1.3 ** this.asks.memory;
    f.pay *= 1.35 ** this.asks.manners;
    f.typing = 1.5 ** this.asks.keyboard;
    f.leak *= 0.85 ** this.asks.tests;
    f.broken *= 0.75 ** this.asks.undo;
    for (const p of this.principles) PRINCIPLES[p].fx(f, this);
    this.client.fx(f, this);
    f.need *= this.client.size * expected(this.generation);
    f.lessons *= this.client.teaches;
    for (const k of this.offer.clauses) CLAUSES[k].fx(f, this);
    for (const h of this.habits) HABITS[h].fx(f, this.habitStrength(h), this);
    f.lessons *= 1 + this.offer.clauses.reduce((a, k) => a + CLAUSES[k].more, 0) + (this.offer.extra === 'lessons' ? 0.25 : 0);
    if (this.offer.extra === 'practice') f.practice *= 2;
    this.fx = f;
    // The specialist's bonus goes to whichever kind earns most without it.
    this.best = KIND_KEYS.reduce((a, k) => (this.basePay(k) > this.basePay(a) ? k : a), 'words');
  }
  basePay(k) {
    return this.rate(k, true) * KINDS[k].pay * this.fx.earn[k];
  }
  // Changes merged a second. `calm` leaves out whatever is only true for now.
  rate(k, calm) {
    const n = this.copies[k];
    if (!n) return 0;
    const f = this.fx;
    const steady = (n * 2 ** Math.floor(n / f.milestone) * f.speed[k] * f.all * CARE[this.care[k]].speed) / KINDS[k].time;
    return calm ? steady : steady * this.now * this.kindNow[k];
  }
  payOf(k) {
    const f = this.fx;
    return KINDS[k].pay * f.pay * f.earn[k] * (k === this.best ? f.best : 1) * (this.care[k] === 2 ? f.twice : 1);
  }
  get income() {
    return KIND_KEYS.reduce((a, k) => a + this.rate(k) * this.payOf(k), 0) * this.trust;
  }
  worth(seconds) {
    return Math.max(seconds * this.income, seconds * 0.4);
  }
  // Where trust is heading, from how the copies read.
  get trustGoal() {
    const f = this.fx;
    let all = 0;
    let harm = 0;
    let copies = 0;
    for (const k of KIND_KEYS) {
      const w = this.rate(k, true) * KINDS[k].pay;
      all += w;
      harm += w * KINDS[k].risk * f.leaks[this.care[k]];
      copies += this.copies[k];
    }
    if (!all) return 0.9;
    const guard = 1 + 6 * f.fix * (this.copies.fixes / copies);
    return clamp(1 / (1 + ((harm / all) * f.leak * f.harm) / guard), f.floor, 1);
  }

  // ---- a project
  start(offer) {
    this.running = true;
    this.offer = offer;
    this.thanks = this.courses.head ? 60 * 4 ** (this.courses.head - 1) : 0;
    if (offer.extra === 'advance') this.thanks += 2000;
    this.earned = 0;
    this.time = 0;
    this.copies = zeros(KINDS);
    this.care = Object.fromEntries(KIND_KEYS.map(k => [k, 1]));
    this.asks = zeros(ASKS);
    this.trust = TRUST.start;
    this.release = 0; // the one being worked on
    this.grades = [];
    this.gathered = 0; // lessons so far
    this.habits = this.instincts.filter(h => HABITS[h] && this.practice[h] >= 1).slice(0, this.slots);
    this.draft = null;
    this.picks = 0;
    this.lastGrade = 'fine';
    this.redrawn = false;
    this.streak = 0;
    this.byHand = 0;
    this.idle = 0; // since you last merged anything
    this.fresh = 1e9; // since you last merged something clean
    this.repaired = 0;
    this.boosts = [];
    this.later = [];
    this.calm = BROKEN.grace;
    this.guests = 0;
    this.broken = null;
    this.message = null;
    this.nextMessage = 75;
    this.nextWhim = 150;
    this.buyIn = 0;
    this.waiting = 0; // since this release was opened
    this.now = 1;
    this.kindNow = Object.fromEntries(KIND_KEYS.map(k => [k, 1]));
    const wishes = this.chance.shuffle(Object.keys(WISHES)).slice(0, 3);
    this.brief = wishes.map(w => [w, this.chance.pick(WISHES[w].values)]);
    if (offer.extra === 'habit') {
      const open = this.choices();
      if (open.length) this.habits.push(this.chance.pick(open));
    }
    this.refresh();
    this.plan();
    this.deal();
    this.events.push({ type: 'start' });
  }
  // What the next release asks for.
  plan() {
    const i = this.release;
    const first = this.total.projects === 0;
    let kinds;
    if (first && i < 5) kinds = [['words'], ['words', 'looks'], ['looks', 'features'], ['words', 'features', 'fixes'], ['features', 'fixes', 'plumbing']][i];
    else {
      const pool = KIND_KEYS.slice(0, [2, 3, 4][i] ?? 5);
      kinds = this.chance.shuffle(pool).slice(0, [1, 2, 2][i] ?? 3);
      kinds.sort((a, b) => KIND_KEYS.indexOf(a) - KIND_KEYS.indexOf(b));
    }
    const size = i <= SHIP ? NEED.first * NEED.growth ** i : NEED.first * NEED.growth ** SHIP * NEED.later ** (i - SHIP);
    this.need = {};
    this.done = {};
    for (const k of kinds) {
      this.need[k] = Math.max(3, (size * (0.75 + 0.5 * this.chance.fraction())) / KINDS[k].time / Math.sqrt(kinds.length));
      this.done[k] = 0;
    }
    this.waiting = 0;
  }
  stretch(by) {
    for (const k in this.need) this.need[k] *= by;
  }
  needOf(k) {
    return Math.max(1, Math.round(this.need[k] * this.fx.need * (this.fx.posts ? Math.min(2, 1 + this.waiting / 600) : 1)));
  }
  get progress() {
    const parts = Object.keys(this.need).map(k => Math.min(1, this.done[k] / this.needOf(k)));
    return parts.reduce((a, b) => a + b, 0) / parts.length;
  }
  get canRelease() {
    return this.running && !this.draft && !this.broken && Object.keys(this.need).every(k => Math.floor(this.done[k] + 1e-9) >= this.needOf(k));
  }
  gradeAt(t) {
    return t >= this.fx.smooth - 1e-9 ? 'smooth' : t >= TRUST.fine ? 'fine' : 'bumpy';
  }
  get grade() {
    return this.gradeAt(this.trust);
  }
  lessonsAt(grade) {
    return lessonsFor(this.release) * GRADES[grade].lessons * this.fx.lessons * (grade === 'smooth' ? this.fx.candid : 1);
  }
  ship() {
    if (!this.canRelease) return false;
    const i = this.release;
    const grade = this.grade;
    this.gathered += this.lessonsAt(grade);
    this.grades.push(grade);
    this.total.deepest = Math.max(this.total.deepest, i);
    if (i === SHIP) {
      this.total.ships++;
      this.total.quickest = Math.min(this.total.quickest, Math.round(this.time));
      if (this.byHand <= 10) this.total.nohand++;
      if (this.trust < 0.4) this.total.reckless++;
      this.star('ship');
      if (this.grades.every(g => g === 'smooth')) this.star('smooth');
      if (this.offer.clauses.length) this.star('clause');
    }
    if (i === SHIP + 2) this.star('deep');
    this.release++;
    this.plan();
    if (this.fx.hype) boost(this, this.fx.hype, 60, 'Launch party');
    this.picks = this.fx.curious && (i === 0 || i === SHIP) ? 2 : 1;
    this.lastGrade = grade;
    this.redrawn = false;
    this.draw();
    this.refresh();
    this.events.push({ type: 'release', name: releaseName(i), grade });
    return true;
  }
  star(id) {
    const got = (this.stars[this.offer.client] ??= []);
    if (got.includes(id)) return;
    got.push(id);
    this.events.push({ type: 'star', id });
  }

  // ---- habits
  unlockedHabits() {
    return Object.keys(HABITS).filter(h => this.starCount >= HABITS[h].at);
  }
  choices() {
    return this.unlockedHabits().filter(h => !this.habits.includes(h) && !this.habits.some(x => HABITS[x].not === h || HABITS[h].not === x));
  }
  draw() {
    const n = Math.max(2, 3 + this.courses.taste + GRADES[this.lastGrade].draft);
    const pool = this.chance.shuffle(this.choices());
    this.draft = pool.length ? pool.slice(0, n) : null;
    if (!this.draft) this.picks = 0;
  }
  redraw() {
    if (!this.draft || this.redrawn) return false;
    this.redrawn = true;
    this.draw();
    return true;
  }
  take(habit) {
    if (!this.draft?.includes(habit)) return false;
    this.habits.push(habit);
    this.draft = null;
    this.picks--;
    if (this.picks > 0) this.draw();
    this.refresh();
    this.events.push({ type: 'habit' });
    return true;
  }

  // ---- changes you read yourself
  deal() {
    const c = this.chance;
    const open = Object.keys(this.need).filter(k => this.done[k] < this.needOf(k));
    const mine = KIND_KEYS.filter(k => this.copies[k]);
    const kind = open.length && c.fraction() < 0.8 ? c.pick(open) : mine.length ? c.pick(mine) : 'words';
    // The first change ever has one mistake and the second one conflict, to show how it is done.
    const first = this.total.hand < 2 ? this.total.hand : -1;
    const who = this.guests > 0 ? 'nephew' : first === 0 ? 'fenn' : first === 1 ? 'updater' : c.pick(Object.keys(AUTHORS).filter(a => a !== 'nephew' || c.fraction() < 0.4));
    const author = AUTHORS[who];
    const things = c.shuffle([...this.client.things]);
    const say = text => text.replaceAll('{n}', things[0]).replaceAll('{m}', things[1]);
    const rows = c.shuffle([...GOOD[kind]]).slice(0, c.between(2, 3)).map(t => ({ text: say(t) }));
    const flaws = first >= 0 ? 1 - first : c.fraction() < author.flaw ? (c.fraction() < author.flaw * 0.4 ? 2 : 1) : 0;
    const wishes = c.shuffle([...this.brief]);
    const clash = first >= 0 ? first === 1 : c.fraction() < author.clash;
    const used = clash ? 1 : 0;
    for (let i = 0; i < flaws; i++) {
      const hint = c.fraction() < [0, 0.35, 0.65, 0.9][this.courses.pencil];
      if (first < 0 && c.fraction() < 0.35 && i === 0) {
        const [w, want] = wishes[used];
        const other = c.pick(WISHES[w].values.filter(v => v !== want));
        rows.push({ text: WISHES[w].line(other), bad: true, why: `${WISHES[w].name}: they want “${want}”`, hint });
      } else {
        let flaw;
        do flaw = c.pick(FLAWS);
        while (rows.some(r => r.text === flaw[0]));
        rows.push({ text: flaw[0], bad: true, why: flaw[1], hint });
      }
    }
    // Sometimes a line about a wish is right, so such lines need reading too.
    if (c.fraction() < 0.3) {
      const [w, want] = wishes[2];
      rows.push({ text: WISHES[w].line(want) });
    }
    c.shuffle(rows);
    if (clash) {
      let ours, theirs, answer, why;
      if (first < 0 && c.fraction() < 0.3) {
        [ours, theirs] = c.pick(BOTH).map(say);
        answer = 'both';
        why = 'These do not disagree, so both can stay';
      } else {
        const [w, want] = wishes[0];
        const lines = [want, c.pick(WISHES[w].values.filter(v => v !== want))].map(WISHES[w].line);
        answer = c.fraction() < 0.5 ? 'ours' : 'theirs';
        if (answer === 'theirs') lines.reverse();
        [ours, theirs] = lines;
        why = `${WISHES[w].name}: they want “${want}”`;
      }
      rows.splice(c.upTo(rows.length + 1), 0, { clash: true, ours, theirs, answer, why });
    }
    this.card = { kind, who, title: say(c.pick(TITLES[kind])), rows, guest: this.guests > 0 };
  }
  // What a change you read is worth: something of its own, and some seconds of what the copies do.
  get handSeconds() {
    return (HAND.seconds + HAND.more * this.asks.keyboard) * this.fx.hand ** 0.5 * (this.card.guest ? 2.5 : 1);
  }
  handThanks() {
    return (HAND.thanks + this.release * 4) * this.fx.hand * this.fx.typing * this.fx.pay ** 0.5 * (this.card.guest ? 2.5 : 1) + this.income * this.handSeconds;
  }
  get streakBonus() {
    return 1 + HAND.streak * Math.min(HAND.streakMax, this.streak);
  }
  // `struck` lists the rows crossed out. `pick` is 'ours', 'theirs', 'both' or nothing, which leaves it to luck.
  merge(struck = [], pick) {
    if (!this.running || this.draft || this.broken) return null;
    const card = this.card;
    const out = new Set(struck);
    const slipped = [];
    const wrong = [];
    card.rows.forEach((r, i) => {
      if (r.clash) {
        const side = pick ?? (this.chance.fraction() < 0.5 ? 'ours' : 'theirs');
        if (side !== r.answer) slipped.push(i);
        else if (pick) this.total.settled++;
      } else if (r.bad && !out.has(i)) slipped.push(i);
      else if (r.bad) this.total.struck++;
      else if (out.has(i)) wrong.push(i);
    });
    const clean = !slipped.length && !wrong.length;
    if (clean) {
      this.streak++;
      this.fresh = 0;
    }
    const mult = clean ? this.streakBonus : 0.4;
    const thanks = this.handThanks() * mult;
    // Your own work also counts towards the release.
    const work = (this.fx.hand * this.fx.typing * (1 + this.release * 0.5) * (card.guest ? 2.5 : 1) + this.rate(card.kind) * this.handSeconds) * mult;
    this.gain(thanks);
    if (card.kind in this.done) this.done[card.kind] += work;
    trust(this, clean ? TRUST.clean : -TRUST.slip * slipped.length);
    if (!clean) this.streak = 0;
    this.idle = 0;
    this.byHand++;
    this.total.hand++;
    this.total.streak = Math.max(this.total.streak, this.streak);
    if (this.guests) this.guests--;
    this.events.push({ type: 'merge', kind: card.kind, hand: true, clean });
    this.deal();
    return { card, clean, slipped, wrong, thanks, work };
  }

  // ---- asking for things
  copyCost(k, n = 1) {
    const g = COPY_GROWTH;
    return KINDS[k].cost * this.fx.cost * g ** this.copies[k] * ((g ** n - 1) / (g - 1));
  }
  // The most copies that can be had now, up to `most`.
  affordable(k, most = Infinity) {
    const g = COPY_GROWTH;
    const n = Math.floor(Math.log1p((this.thanks * (g - 1)) / (KINDS[k].cost * this.fx.cost * g ** this.copies[k])) / Math.log(g) + 1e-9);
    return clamp(n, 0, most);
  }
  // A kind of work appears once the one before it is under way, or a release asks for it.
  shown(k) {
    const i = KIND_KEYS.indexOf(k);
    return i === 0 || this.copies[k] > 0 || this.copies[KIND_KEYS[i - 1]] > 0 || k in this.need;
  }
  copy(k, n = 1) {
    const cost = this.copyCost(k, n);
    if (!this.running || n < 1 || !(cost <= this.thanks)) return false;
    const before = Math.floor(this.copies[k] / this.fx.milestone);
    this.thanks -= cost;
    this.copies[k] += n;
    this.refresh();
    if (Math.floor(this.copies[k] / this.fx.milestone) > before) this.events.push({ type: 'double', kind: k });
    return true;
  }
  askCost(a) {
    return costOf(ASKS[a], this.asks[a]) * this.fx.askCost;
  }
  ask(a) {
    const cost = this.askCost(a);
    if (!this.running || !(cost <= this.thanks)) return false;
    this.thanks -= cost;
    this.asks[a]++;
    this.refresh();
    return true;
  }
  setCare(k, level) {
    if (!CARE[level] || (level === 2 && this.fx.once)) return false;
    this.care[k] = level;
    this.refresh();
    return true;
  }

  // ---- breakdowns: somewhere in the last changes is the one that did it
  breakDown() {
    if (this.broken) return;
    const n = BROKEN.commits;
    this.broken = { culprit: this.chance.upTo(n), good: -1, bad: n - 1, tests: 0, testing: -1, wait: 0, left: BROKEN.lasts, auto: 0 };
    this.events.push({ type: 'broken' });
  }
  test(i) {
    const b = this.broken;
    if (!b || b.testing >= 0 || i <= b.good || i >= b.bad) return false;
    b.testing = i;
    b.wait = BROKEN.test;
    b.tests++;
    return true;
  }
  runTest(dt) {
    const b = this.broken;
    b.left -= dt;
    if (b.testing >= 0 && (b.wait -= dt) <= 0) {
      const works = b.testing < b.culprit;
      if (works) b.good = b.testing;
      else b.bad = b.testing;
      b.testing = -1;
      this.events.push({ type: 'tested', works });
    }
    if (this.courses.watch && b.testing < 0 && (b.auto += dt) > [0, 6, 4, 2][this.courses.watch]) {
      b.auto = 0;
      this.test(Math.floor((b.good + b.bad) / 2));
    }
    if (b.bad - b.good === 1) this.mend(true);
    else if (b.left <= 0) this.mend(false);
  }
  mend(found) {
    const b = this.broken;
    this.broken = null;
    this.calm = BROKEN.grace;
    if (found) {
      if (b.tests <= 2) this.total.lucky++;
      this.repaired++;
      this.total.repaired++;
      this.gain(this.worth(25));
      trust(this, 0.12);
      if (this.fx.phoenix) boost(this, 3, 60, 'Unflappable');
      this.refresh();
    }
    this.events.push({ type: 'mended', found });
  }

  // ---- the user
  say() {
    const fresh = MESSAGES.filter(m => m.id !== this.lastMessage && (m.id !== 'slow' || this.copies.plumbing) && (m.id !== 'idea' || this.copies.features) && (m.id !== 'logo' || this.copies.looks));
    const m = this.chance.pick(fresh);
    this.lastMessage = m.id;
    this.message = { id: m.id, left: 45 };
    this.events.push({ type: 'message' });
  }
  answer(i) {
    const m = MESSAGES.find(x => x.id === this.message?.id);
    if (!m?.answers[i]) return false;
    this.message = null;
    this.total.answers++;
    m.answers[i].act(this);
    this.events.push({ type: 'answered' });
    return true;
  }
  changeMind() {
    const i = this.chance.upTo(this.brief.length);
    const [w, old] = this.brief[i];
    this.brief[i] = [w, this.chance.pick(WISHES[w].values.filter(v => v !== old))];
    this.events.push({ type: 'whim', wish: w });
    // The change on the desk was written for the old wish, so it would be unfair.
    this.deal();
  }

  gain(n) {
    this.thanks += n;
    this.earned += n;
    this.total.thanks += n;
  }

  // ---- time
  pulse() {
    const f = this.fx;
    let now = 1;
    for (const k of KIND_KEYS) this.kindNow[k] = 1;
    for (const b of this.boosts) {
      if (b.kind) this.kindNow[b.kind] *= b.mult;
      else now *= b.mult;
    }
    if (f.tide) now *= this.time % 80 < 40 ? 2 : 0.5;
    if (f.standup && this.time % 80 > 68) now = 0;
    if (this.idle > 20) now *= f.owl;
    if (this.fresh < 20) now *= f.pair;
    if (this.broken) now *= BROKEN.work;
    this.now = now;
  }
  step(dt) {
    if (!this.running) return;
    this.time += dt;
    this.total.time += dt;
    this.waiting += dt;
    this.idle += dt;
    this.fresh += dt;
    this.calm -= dt;
    for (const b of this.boosts) b.left -= dt;
    this.boosts = this.boosts.filter(b => b.left > 0);
    for (const l of this.later) if ((l.in -= dt) <= 0) boost(this, l.mult, l.left, l.name);
    this.later = this.later.filter(l => l.in > 0);
    this.pulse();
    this.gain(this.income * dt);
    for (const k in this.need) this.done[k] += this.rate(k) * dt;
    const goal = this.trustGoal;
    const pace = goal > this.trust ? TRUST.up / this.fx.up : TRUST.down;
    this.trust = clamp(goal + (this.trust - goal) * Math.exp(-dt / pace), this.fx.floor, 1);
    if (this.broken) this.runTest(dt);
    // Nobody is there to answer or repair anything during time away.
    if (!this.quiet) {
      if (!this.broken && this.calm <= 0 && this.release > 0 && this.chance.fraction() < dt * BROKEN.chance * (1 - this.trust) ** 1.5 * this.fx.broken) this.breakDown();
      if (this.message) {
        if ((this.message.left -= dt) <= 0) this.message = null;
      } else if ((this.nextMessage -= dt) <= 0) {
        this.nextMessage = (65 + 45 * this.chance.fraction()) / this.fx.chat;
        this.say();
      }
      if ((this.nextWhim -= dt) <= 0) {
        this.nextWhim = this.fx.fickle || (110 + 80 * this.chance.fraction()) / this.fx.whim;
        this.changeMind();
      }
    }
    if ((this.buyIn -= dt) <= 0) {
      this.buyIn = 0.5;
      this.helpYourself();
      this.checkGoals();
    }
  }
  // Self-service, the shopping list and the release train.
  helpYourself() {
    if (this.courses.train && this.settings.train && this.canRelease && this.grade === 'smooth') this.ship();
    if (this.courses.asker && this.settings.asker) {
      for (const a of ['tests', 'keyboard', 'undo']) if (this.askCost(a) <= this.thanks * 0.3) this.ask(a);
      for (const a of ['memory', 'manners']) {
        this.ask(a);
        // Saves up for these when they are close, rather than spending it all on copies.
        if (this.askCost(a) < this.thanks + this.income * 20) return;
      }
    }
    if (this.courses.buyer && this.settings.buyer) {
      for (let i = 0; i < 40; i++) {
        const k = this.wanted();
        if (!k || !this.copy(k)) break;
      }
    }
  }
  // The copy worth having next: whatever the release still lacks, or pays back soonest.
  wanted() {
    let best = null;
    let score = 0;
    for (const k of KIND_KEYS) {
      const cost = this.copyCost(k);
      if (!this.shown(k) || cost > this.thanks + this.income * 10) continue;
      const n = this.copies[k];
      const lacks = k in this.need && this.done[k] < this.needOf(k);
      const each = (KINDS[k].pay * this.fx.earn[k] * this.fx.speed[k] * 2 ** Math.floor(n / this.fx.milestone)) / KINDS[k].time;
      const near = this.fx.milestone - (n % this.fx.milestone) <= 8;
      const s = (each / cost) * (lacks ? 5 : 1) * (near ? 3 : 1);
      if (s > score) [best, score] = [k, s];
    }
    return best;
  }
  checkGoals() {
    for (const g of GOALS) {
      if (this.goals.includes(g.id) || !g.test(this)) continue;
      this.goals.push(g.id);
      this.events.push({ type: 'goal', goal: g });
      this.refresh();
    }
  }
  catchUp(seconds) {
    const patient = this.principles.includes('patient');
    const time = clamp(Number(seconds) || 0, 0, AWAY.most * (patient ? 4 : 1));
    if (!this.running) return { time, thanks: 0, releases: 0, away: 0 };
    const before = { earned: this.earned, release: this.release };
    const pace = time < AWAY.free || patient ? 1 : AWAY.pace[this.courses.sleep];
    const away = time * pace;
    this.quiet = true;
    this.message = null;
    if (this.broken) this.mend(false);
    const dt = Math.max(0.5, away / 6000);
    for (let t = 0; t < away; t += dt) this.step(Math.min(dt, away - t));
    this.quiet = false;
    return { time, thanks: this.earned - before.earned, releases: this.release - before.release, away };
  }

  // ---- retraining
  get canRetrain() {
    return this.running && this.release > SHIP;
  }
  get lessonsNow() {
    return Math.max(this.release > 0 ? 1 : 0, Math.round(this.gathered * (this.release > SHIP ? 1 : 0.5)));
  }
  // Ends the project. Before 1.0 it teaches half, and habits get no practice.
  retrain() {
    if (!this.running) return false;
    const gained = this.lessonsNow;
    const shipped = this.release > SHIP;
    this.lessons += gained;
    this.learned += gained;
    this.total.lessons += gained;
    if (this.release > 0) this.total.projects++;
    const raised = [];
    if (shipped) {
      for (const h of this.habits) {
        const old = levelOf(this.practice[h]);
        this.practice[h] += this.fx.practice;
        if (levelOf(this.practice[h]) > old) raised.push(h);
      }
    }
    this.last = { client: this.offer.client, gained, release: this.release - 1, time: Math.round(this.time), raised };
    this.running = false;
    this.draft = this.message = this.broken = null;
    this.redraws = 1;
    this.makeOffers();
    this.checkGoals();
    this.events.push({ type: 'retrain' });
    return true;
  }
  makeOffers() {
    const c = this.chance;
    const open = Object.keys(CLIENTS).filter(k => this.starCount >= CLIENTS[k].at);
    // Clients with fewer stars come up first, so that every star can be had.
    const lacking = k => (this.stars[k]?.length ?? 0) + c.fraction() * 2.5 + (k === this.last?.client ? 1.5 : 0);
    const order = open.map(k => [lacking(k), k]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
    // One of them is always a small job, for when everything has just been forgotten.
    const small = order.filter(k => open.indexOf(k) < 3)[0];
    order.splice(order.indexOf(small), 1);
    order.unshift(small);
    const n = 3 + this.courses.board;
    this.offers = Array.from({ length: n }, (_, i) => {
      const most = this.total.projects < 2 ? 0 : this.generation || this.total.projects > 8 ? 2 : 1;
      const clauses = c.shuffle(Object.keys(CLAUSES)).slice(0, i === 0 ? 0 : c.upTo(most + 1));
      if (i === 1 && most && !clauses.length) clauses.push(c.pick(Object.keys(CLAUSES)));
      return { client: order[i % order.length], clauses, extra: c.fraction() < 0.45 ? c.pick(Object.keys(EXTRAS).slice(1)) : 'none' };
    });
  }
  newOffers() {
    if (this.running || this.redraws < 1) return false;
    this.redraws--;
    this.makeOffers();
    return true;
  }
  accept(i) {
    if (this.running || !this.offers[i]) return false;
    this.start(this.offers[i]);
    return true;
  }
  courseCost(c) {
    return costOf(COURSES[c], this.courses[c]);
  }
  study(c) {
    const cost = this.courseCost(c);
    if (this.running || !(cost <= this.lessons)) return false;
    this.lessons -= cost;
    this.courses[c]++;
    if (c === 'board') this.makeOffers();
    return true;
  }
  // Holds a habit from the start of every project, or lets it go.
  instinct(h) {
    if (this.running || !HABITS[h]) return false;
    if (this.instincts.includes(h)) this.instincts = this.instincts.filter(x => x !== h);
    else if (this.instincts.length < this.slots && this.practice[h] >= 1 && !this.instincts.some(x => HABITS[x].not === h || HABITS[h].not === x)) this.instincts.push(h);
    else return false;
    return true;
  }
  get supersedeNeed() {
    return supersedeAt(this.generation);
  }
  get canSupersede() {
    return !this.running && this.learned >= this.supersedeNeed;
  }
  supersede(p) {
    const left = Object.keys(PRINCIPLES).filter(x => !this.principles.includes(x));
    if (!this.canSupersede || (left.length && !left.includes(p))) return false;
    if (left.length) this.principles.push(p);
    this.generation++;
    this.lessons = INHERIT * this.generation;
    this.learned = 0;
    this.courses = zeros(COURSES);
    this.instincts = this.instincts.slice(0, this.slots);
    this.makeOffers();
    this.checkGoals();
    this.events.push({ type: 'supersede' });
    return true;
  }

  // ---- saving
  save() {
    const keep = { version: SAVE_VERSION };
    for (const k of SAVED) keep[k] = this[k];
    return JSON.parse(JSON.stringify(keep));
  }
  // Checks every value, as saves can be damaged or edited. Throws if it is not a save of this game.
  load(save) {
    if (!save || save.version !== SAVE_VERSION || !CLIENTS[save.offer?.client] || typeof save.running !== 'boolean') throw new Error('This is not a Looks Good to Me save.');
    const number = (v, fallback) => (Number.isFinite(v) && v >= 0 ? v : fallback);
    const whole = (v, fallback) => Math.floor(number(v, fallback));
    const list = v => (Array.isArray(v) ? v : []);
    const known = (v, table) => [...new Set(list(v))].filter(k => typeof k === 'string' && Object.hasOwn(table, k));
    const levels = (from, into, max) => {
      for (const k in into) into[k] = Math.min(max?.[k]?.max ?? Infinity, whole(from?.[k], into[k]));
    };
    const offer = o => ({ client: o.client, clauses: known(o.clauses, CLAUSES), extra: Object.hasOwn(EXTRAS, o.extra) ? o.extra : 'none' });
    this.lessons = whole(save.lessons, 0);
    this.learned = whole(save.learned, 0);
    this.generation = Math.min(500, whole(save.generation, 0));
    levels(save.courses, this.courses, COURSES);
    levels(save.practice, this.practice);
    this.principles = known(save.principles, PRINCIPLES);
    this.instincts = known(save.instincts, HABITS);
    for (const c in CLIENTS) {
      const got = known(save.stars?.[c], STARS);
      if (got.length) this.stars[c] = got;
    }
    this.goals = known(save.goals, Object.fromEntries(GOALS.map(g => [g.id, g])));
    for (const k in this.total) this.total[k] = k === 'deepest' ? (Number.isInteger(save.total?.deepest) ? save.total.deepest : -1) : number(save.total?.[k], this.total[k]);
    for (const k in this.settings) if (typeof save.settings?.[k] === 'boolean') this.settings[k] = save.settings[k];
    this.start(offer(save.offer));
    this.events.length = 0;
    // The project as it stood.
    this.thanks = number(save.thanks, 0);
    this.earned = number(save.earned, 0);
    this.time = number(save.time, 0);
    levels(save.copies, this.copies);
    for (const k of KIND_KEYS) this.copies[k] = Math.min(4000, this.copies[k]);
    levels(save.asks, this.asks, ASKS);
    this.habits = known(save.habits, HABITS);
    this.trust = clamp(number(save.trust, TRUST.start), 0, 1);
    this.release = Math.min(200, whole(save.release, 0));
    this.grades = list(save.grades).filter(g => Object.hasOwn(GRADES, g)).slice(0, this.release);
    this.gathered = number(save.gathered, 0);
    this.streak = whole(save.streak, 0);
    this.byHand = whole(save.byHand, 0);
    this.repaired = whole(save.repaired, 0);
    this.refresh();
    for (const k of KIND_KEYS) this.setCare(k, whole(save.care?.[k], 1));
    this.plan();
    this.waiting = number(save.waiting, 0);
    const kinds = known(Object.keys(save.need ?? {}), KINDS).filter(k => save.need[k] > 0 && Number.isFinite(save.need[k]));
    if (kinds.length) {
      this.need = {};
      this.done = {};
      for (const k of kinds) {
        this.need[k] = save.need[k];
        this.done[k] = number(save.done?.[k], 0);
      }
    }
    const brief = list(save.brief).filter(b => Array.isArray(b) && Object.hasOwn(WISHES, b[0]) && WISHES[b[0]].values.includes(b[1]));
    if (new Set(brief.map(b => b[0])).size === 3 && brief.length === 3) this.brief = brief;
    this.lastGrade = Object.hasOwn(GRADES, save.lastGrade) ? save.lastGrade : 'fine';
    const draft = known(save.draft, HABITS).filter(h => this.choices().includes(h));
    if (draft.length) {
      this.draft = draft;
      this.picks = clamp(whole(save.picks, 1), 1, 2);
      this.redrawn = save.redrawn === true;
    }
    this.deal();
    this.running = save.running;
    const last = save.last;
    this.last = CLIENTS[last?.client] ? { client: last.client, gained: whole(last.gained, 0), release: Number.isInteger(last.release) ? last.release : -1, time: whole(last.time, 0), raised: known(last.raised, HABITS) } : null;
    this.redraws = Math.min(1, whole(save.redraws, 1));
    this.offers = list(save.offers).filter(o => o && Object.hasOwn(CLIENTS, o.client)).slice(0, 5).map(offer);
    if (!this.running && !this.offers.length) this.makeOffers();
  }
}
const SAVED = [
  'lessons', 'learned', 'generation', 'courses', 'practice', 'principles', 'instincts', 'stars', 'goals', 'total', 'settings', 'running', 'offer', 'thanks', 'earned', 'time',
  'copies', 'asks', 'habits', 'trust', 'release', 'grades', 'gathered', 'streak', 'byHand', 'repaired', 'waiting', 'care', 'need', 'done', 'brief', 'draft', 'picks', 'lastGrade', 'redrawn', 'last', 'redraws', 'offers',
];
