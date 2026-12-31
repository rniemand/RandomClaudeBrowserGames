// Who and what is in the game: musicians, skills, rumours, places. Names, texts and the numbers that belong to one thing.
// Ids are stored in saves, so never rename them. Some texts repeat numbers used in sim.js: change both.

const SECTIONS = {
  drums: { name: 'Drums', team: 'Your presses hit 60% harder.' },
  brass: { name: 'Brass', team: 'The band does 40% more to bosses.' },
  strings: { name: 'Strings', team: 'The whole band plays 25% louder.' },
  wind: { name: 'Wind', team: 'Monsters drop 40% more coins.' },
};

// cost: of the first level. loud: damage a second for each level. For your own drum: damage a press.
// front: what they do in the front row. teaches: the skill learned at level 25, for good.
const PLAYERS = [
  { id: 'you', name: 'You', plays: 'bass drum', section: 'drums', cost: 5, loud: .03, teaches: 'roll', lessons: ['Bigger stick', 'Both arms', 'A drum you can live in'] },
  { id: 'pip', name: 'Pip', plays: 'triangle', section: 'drums', cost: 20, loud: 1.5, front: 'Presses on the beat hit twice as hard, and groove fades half as fast.', lessons: ['Which end to hold', 'A second triangle', 'The forbidden square'] },
  { id: 'olga', name: 'Olga', plays: 'tuba', section: 'brass', cost: 150, loud: 5, teaches: 'spot', front: 'All brass plays 40% louder for each brass player in the front row.', lessons: ['Oom', 'Pah', 'Oom and pah at once'] },
  { id: 'fenn', name: 'Fenn', plays: 'fiddle', section: 'strings', cost: 1200, loud: 18, teaches: 'hat', front: 'The band gets louder while you do not press, up to double after 10 seconds.', lessons: ['Fresh horsehair', 'Elbow grease', 'Smoke from the bow'] },
  { id: 'wim', name: 'Wim', plays: 'recorder', section: 'wind', cost: 11e3, loud: 38, front: 'Monsters drop 80% more coins. People pay him to stop.', lessons: ['A second note', 'Through the nose', 'One in each nostril'] },
  { id: 'baz', name: 'Baz', plays: 'bin lids', section: 'drums', cost: 12e4, loud: 210, teaches: 'stop', front: 'Every monster turns up with 25% of its health gone already.', lessons: ['Clean lids', 'Dirty lids', 'The whole bin'] },
  { id: 'nell', name: 'Nell', plays: 'trumpet', section: 'brass', cost: 2e6, loud: 1600, teaches: 'swell', front: 'Skills come back 40% faster.', lessons: ['Puffed cheeks', 'High C', 'A C only dogs admire'] },
  { id: 'otto', name: 'Ottoline', plays: 'cello', section: 'strings', cost: 4e7, loud: 14000, front: 'The band does twice the damage to bosses.', lessons: ['A chair', 'A better chair', 'Playing it standing up'] },
  { id: 'idris', name: 'Idris', plays: 'bagpipes', section: 'wind', cost: 1.5e9, loud: 1.9e5, teaches: 'encore', front: 'The band plays 80% louder, but your presses are drowned out and do half.', lessons: ['Deep breath', 'A fourth drone', 'Nobody can find the off switch'] },
  { id: 'rosa', name: 'Rosa', plays: 'trombone', section: 'brass', cost: 8e10, loud: 3.3e6, front: 'The band plays 5% louder for each step of groove.', lessons: ['Longer slide', 'Longer street', 'Slide with its own postcode'] },
  { id: 'kit', name: 'Kit', plays: 'banjo', section: 'strings', cost: 7e12, loud: 8.2e7, front: 'The whole front row hits the sore spot, whatever they play.', lessons: ['Fifth string', 'Sixth finger', 'Tuned, for once'] },
  { id: 'mo', name: 'Mo', plays: 'saxophone', section: 'wind', cost: 1e15, loud: 2.9e9, front: 'Skills last 50% longer.', lessons: ['Sunglasses', 'Darker sunglasses', 'Cannot see a thing'] },
  { id: 'agnes', name: 'Agnes', plays: 'gong', section: 'drums', cost: 3e17, loud: 1.8e11, front: 'The gong sounds every 8 beats, with 5 seconds of band damage in one go.', lessons: ['A run-up', 'A longer run-up', 'Starting from the next town'] },
];
const PLAYER = Object.fromEntries(PLAYERS.map(p => [p.id, p]));
const LESSON_AT = [10, 25, 100];

const DUETS = [
  { id: 'big', pair: ['pip', 'agnes'], name: 'The long and the short of it', text: 'The gong sounds twice as often.' },
  { id: 'low', pair: ['olga', 'rosa'], name: 'Low blow', text: 'All brass plays twice as loud.' },
  { id: 'tied', pair: ['fenn', 'otto'], name: 'Strings attached', text: 'All strings play twice as loud.' },
  { id: 'gale', pair: ['wim', 'idris'], name: 'Severe weather warning', text: 'All wind plays twice as loud, and skills last 25% longer.' },
  { id: 'reply', pair: ['nell', 'mo'], name: 'Call and answer', text: 'Using a skill takes 6 seconds off the wait for the others.' },
  { id: 'bins', pair: ['baz', 'kit'], name: 'Collection day', text: 'Monsters drop 80% more coins.' },
];

// wait: seconds before it can be used again. last: how long it works.
const SKILLS = [
  { id: 'roll', name: 'Drum roll', last: 12, wait: 60, text: 'Eight presses a second by themselves, all on the beat.' },
  { id: 'spot', name: 'Spotlight', last: 10, wait: 70, text: 'The front row plays four times as loud.' },
  { id: 'hat', name: 'Pass the hat', last: 12, wait: 100, text: 'Three times the coins. Best when monsters fall fast, or just before a boss does.' },
  { id: 'stop', name: 'Dead stop', last: 7, wait: 80, text: 'The band stops for 3 seconds, then plays 6 times as loud for 4.' },
  { id: 'swell', name: 'Crescendo', last: 15, wait: 110, text: 'The band gets louder and louder, up to 6 times at the very end.' },
  { id: 'encore', name: 'Encore', last: 0, wait: 150, text: 'Does the last skill you used again, for free.' },
];
const SKILL = Object.fromEntries(SKILLS.map(s => [s.id, s]));

// What people say about the band: bought with roses, kept for good. cost and grow: roses for the first level, and times what for each next one.
const RUMOURS = [
  { id: 'hat', kind: 'all', name: 'They have a hat with no bottom', text: 'Coins ×1.3 for each level.', cost: 3, grow: 1.5, max: 150 },
  { id: 'long', kind: 'all', name: 'They know a fourteenth verse', text: 'Boss songs last 2 seconds longer for each level.', cost: 4, grow: 1.7, max: 10 },
  { id: 'short', kind: 'all', name: 'Monsters flee the next town over', text: 'One monster fewer in every street for each level.', cost: 5, grow: 2.4, max: 5 },
  { id: 'row', kind: 'all', name: 'They widened the road for them', text: 'One more place in the front row for each level.', cost: 20, grow: 15, max: 2 },
  { id: 'nap', kind: 'all', name: 'They were still playing when I got back', text: 'Time away pays 25% more of the full rate, for 4 more hours, for each level.', cost: 6, grow: 3, max: 2 },
  { id: 'arms', kind: 'thump', name: 'That drummer bends lamp posts', text: 'Your presses hit ×1.4 as hard for each level.', cost: 2, grow: 1.5, max: 150 },
  { id: 'pulse', kind: 'thump', name: 'The whole street was tapping along', text: 'Groove can go 5 steps higher for each level.', cost: 6, grow: 2.2, max: 4 },
  { id: 'jazz', kind: 'thump', name: 'It is meant to sound like that', text: 'Free jazz: every press counts as on the beat.', cost: 60, grow: 1, max: 1 },
  { id: 'sleep', kind: 'doze', name: 'They play in their sleep', text: 'The band plays ×1.3 as loud for each level, once you have not pressed for 5 seconds.', cost: 2, grow: 1.5, max: 150 },
  { id: 'under', kind: 'doze', name: 'They keep a spare bandleader', text: 'The understudy uses your skills against bosses, all at once and with no sense of timing.', cost: 10, grow: 1, max: 1 },
  { id: 'robot', kind: 'doze', name: 'The drum has no drummer', text: 'Your drum also hits once a beat by itself. This does not count as pressing.', cost: 30, grow: 1, max: 1 },
  { id: 'ham', kind: 'show', name: 'The glass broke three doors down', text: 'Spotlight, Dead stop, Crescendo and Drum roll are ×1.25 as strong for each level.', cost: 2, grow: 1.5, max: 150 },
  { id: 'quick', kind: 'show', name: 'They never sit down', text: 'Skills come back 10% sooner for each level.', cost: 5, grow: 1.9, max: 6 },
  { id: 'finish', kind: 'show', name: 'They bow, and then it starts again', text: 'Beating a boss takes 15 seconds off every wait, for each level.', cost: 12, grow: 3, max: 3 },
];
const RUMOUR = Object.fromEntries(RUMOURS.map(r => [r.id, r]));
const RUMOUR_KINDS = { all: 'For any band', thump: 'For thumpers', doze: 'For sleepwalkers', show: 'For show-stoppers' };

// What the band is known for on this tour. Chosen when a new tour starts, free.
const FAMES = [
  { id: 'thump', name: 'Thumpers', text: 'Your presses hit 4 times as hard. The band plays at three quarters.' },
  { id: 'doze', name: 'Sleepwalkers', text: 'The band plays twice as loud once you have not pressed for 5 seconds. Skills take 50% longer to come back.' },
  { id: 'show', name: 'Show-stoppers', text: 'Skills come back in half the time. Monsters drop 20% fewer coins.' },
];

// Five streets each. After the last one they start again.
const PLACES = ['Pillow Lane', 'Library Row', 'Tiptoe Terrace', 'Muffler Mews', 'Siesta Square', 'Cotton Wharf', 'Whisper Wood', 'Velvet Heights'];
const SORE = ['brass', 'drums', 'strings', 'wind', 'drums', 'strings', 'brass', 'wind', 'strings', 'drums', 'wind', 'brass'];

const MONSTERS = [
  { id: 'fluff', name: 'Cotton Wool Lump' },
  { id: 'pillow', name: 'Pillow Ghoul' },
  { id: 'slipper', name: 'Lost Slipper' },
  { id: 'book', name: 'Overdue Book' },
  { id: 'snail', name: 'Snail in No Hurry' },
  { id: 'cap', name: 'Nightcap Ghost' },
  { id: 'owl', name: 'Owl on Nights' },
  { id: 'moth', name: 'Jumper Moth' },
];
const TOURIST = { id: 'tourist', name: 'Lost Tourist' };

// time and health: compared with an ordinary boss.
const BOSSES = [
  { id: 'neighbour', name: 'The Man from Number Nine', text: 'Bangs on the wall. The song is a third shorter, and he has a third less health.', time: 2 / 3, health: 2 / 3 },
  { id: 'cushion', name: 'The Great Cushion', text: 'Too soft to thump. Your presses do half.', time: 1, health: 0.8 },
  { id: 'librarian', name: 'The Head Librarian', text: 'Shushes one section after another. A mixed band suffers less.', time: 1, health: 0.9 },
  { id: 'lugs', name: 'Lord Lugs', text: 'Covers his ears now and then, and hardly hears you. When he lets go, everything hits double for 3 seconds.', time: 1, health: 1 },
  { id: 'giant', name: 'The Sleeping Giant', text: 'Snores himself better all the time. Beat him quickly.', time: 1, health: 0.75 },
];
const HUSH = { id: 'hush', name: 'The Hush', text: 'It wants the whole world quiet. It shushes sections and covers its ears.', time: 1.5, health: 2 };
