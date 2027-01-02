// The miracles, gods, rivals and offerings of Little Faith: all tables, no page. Needs nothing. Load it before sim.js.
//
// A card: `of` its domain, `cost` and `n` as [plain, gilded] or one number for both, `aim` ('one', 'two', or left out for none),
// `text` with # for n, `play(c, i, n, j)` with the contest, the spot pressed, n and the second spot.
// `only(c, i)` says whom it can be used on. `lost`: gone for this village once played. `habit`: stays in force, and is gone too.
// Never rename an id: saves hold them.

const CARDS = {
  // ---- anybody's ----
  sign: { name: 'Small Sign', of: 'any', start: true, cost: 1, n: [2, 3], aim: 'one', text: 'Sway one person #.', play: (c, i, n) => c.sway(i, n) },
  charm: { name: 'Lucky Charm', of: 'any', start: true, cost: 1, n: [1, 2], aim: 'one', text: 'Charm # on one person and both neighbours.', play: (c, i, n) => { for (const k of c.near(i)) c.charm(k, n); } },
  word: { name: 'Word of Mouth', of: 'any', cost: 1, n: [2, 3], aim: 'one', only: (c, i) => c.mine(i), text: 'Press a follower of yours. Sway both neighbours #.', play: (c, i, n) => { for (const k of c.beside(i)) c.sway(k, n); } },
  leaflets: { name: 'Leaflets', of: 'any', cost: 1, n: [4, 6], text: 'Sway # undecided people 1 each, at random.', play: (c, i, n) => { for (const k of c.some(n, k => c.free(k))) c.sway(k, 1); } },
  miracle: { name: 'Minor Miracle', of: 'any', cost: 2, n: [5, 7], aim: 'one', text: 'Sway one person #. Draw a card.', play: (c, i, n) => { c.sway(i, n); c.draw(1); } },
  picnic: { name: 'Church Picnic', of: 'any', cost: 2, n: [2, 3], aim: 'one', text: 'Sway one person and both neighbours #.', play: (c, i, n) => { for (const k of c.near(i)) c.sway(k, n); } },
  holiday: { name: 'Holy Day', of: 'any', cost: 0, n: [2, 3], lost: true, text: 'Get # prayers.', play: (c, i, n) => c.pray(n) },
  sermon: { name: 'Long Sermon', of: 'any', cost: [1, 0], n: 3, text: 'Draw # cards.', play: (c, i, n) => c.draw(n) },
  saint: { name: 'Patron Saint', of: 'any', cost: 1, n: [1, 2], habit: true, text: 'Every morning, sway # of the people who are not yours 1, at random.', play: (c, i, n) => c.habit('saint', n) },
  brolly: { name: 'Umbrella Stand', of: 'any', cost: 1, n: [1, 2], text: 'Charm # on everybody who follows you.', play: (c, i, n) => { for (const k of c.all(k => c.mine(k))) c.charm(k, n); } },
  testimony: { name: 'Testimony', of: 'any', cost: 1, n: [2, 3], aim: 'one', text: 'Sway one person #, and 1 more for each devout follower of yours.', play: (c, i, n) => c.sway(i, n + c.all(k => c.s.people[k].b === 3).length) },
  bells: { name: 'All the Bells', of: 'any', rare: true, cost: [2, 1], n: 1, lost: true, text: 'Sway everybody who is not yours #.', play: (c, i, n) => { for (const k of c.all(k => !c.mine(k))) c.sway(k, n); } },
  argue: { name: 'Answer Back', of: 'any', cost: 1, n: [3, 5], aim: 'one', text: 'Sway one person 1. If the rival aims at them, Charm # too, and draw a card.', play: (c, i, n) => { c.sway(i, 1); if (c.aimed(i)) { c.charm(i, n); c.draw(1); } } },
  biscuits: { name: 'Tea and Biscuits', of: 'any', cost: 1, n: [1, 2], aim: 'one', text: 'Sway one person #, Charm 2 on them, and draw a card.', play: (c, i, n) => { c.sway(i, n); c.charm(i, 2); c.draw(1); } },

  // ---- doorknobs ----
  knob: { name: 'Turn the Knob', of: 'doors', start: true, cost: 1, n: [1, 2], aim: 'one', text: 'Put a Door there. Sway that person #.', play: (c, i, n) => { c.door(i); c.sway(i, n); } },
  hall: { name: 'Long Corridor', of: 'doors', cost: [2, 1], n: 1, aim: 'one', text: 'Put a Door there and on both sides.', play: (c, i) => { for (const k of c.near(i)) c.door(k); } },
  slam: { name: 'Slam', of: 'doors', cost: 1, n: [3, 5], aim: 'one', only: (c, i) => c.s.doors[i], text: 'Take a Door away. Sway the person there and both neighbours #.', play: (c, i, n) => { c.undoor(i); for (const k of c.near(i)) c.sway(k, n); } },
  knock: { name: 'Knock Knock', of: 'doors', cost: 0, n: [1, 2], aim: 'one', text: 'Sway one person #. If they are at a Door, draw a card.', play: (c, i, n) => { c.sway(i, n); if (c.s.doors[i]) c.draw(1); } },
  open: { name: 'Open House', of: 'doors', cost: 1, n: [1, 2], text: 'Sway everybody at a Door #.', play: (c, i, n) => { for (const k of c.all(k => c.s.doors[k])) c.sway(k, n); } },
  hinge: { name: 'Squeaky Hinge', of: 'doors', cost: [1, 0], n: 1, habit: true, text: 'Whenever you put up a Door, sway the person there #.', play: (c, i, n) => c.habit('hinge', n) },
  key: { name: 'Spare Key', of: 'doors', cost: 1, n: [2, 3], text: 'Put up # Doors at random. Draw a card.', play: (c, i, n) => { for (const k of c.some(n, k => !c.s.doors[k])) c.door(k); c.draw(1); } },
  mat: { name: 'Welcome Mat', of: 'doors', cost: [1, 0], n: 1, habit: true, text: 'Every evening, Charm # on everybody at a Door.', play: (c, i, n) => c.habit('mat', n) },
  grand: { name: 'The Grand Entrance', of: 'doors', rare: true, cost: [1, 0], n: 1, aim: 'one', text: 'Sway one person 1 for each Door in the street.', play: (c, i) => c.sway(i, c.s.doors.filter(Boolean).length) },

  // ---- puddles ----
  splash: { name: 'Splash', of: 'puddles', start: true, cost: 1, n: [2, 3], aim: 'one', text: 'Sway one person 1. Leave a Puddle # deep there.', play: (c, i, n) => { c.sway(i, 1); c.wet(i, n); } },
  drizzle: { name: 'Drizzle', of: 'puddles', cost: 1, n: [4, 6], text: 'Leave a Puddle in # dry places, at random.', play: (c, i, n) => { for (const k of c.some(n, k => !c.s.wet[k])) c.wet(k, 1); } },
  pour: { name: 'Downpour', of: 'puddles', rare: true, cost: [3, 2], n: 1, lost: true, text: 'Every place gets a Puddle, or a deeper one.', play: c => { for (const k of c.all()) c.wet(k, 1); } },
  wellies: { name: 'Wellies', of: 'puddles', cost: 1, n: [2, 3], text: 'Charm # on everybody in a Puddle. Draw a card.', play: (c, i, n) => { for (const k of c.all(k => c.s.wet[k])) c.charm(k, n); c.draw(1); } },
  jump: { name: 'Jump In', of: 'puddles', cost: [1, 0], n: 1, text: 'Sway everybody in a Puddle #. Every Puddle gets 1 shallower.', play: (c, i, n) => { for (const k of c.all(k => c.s.wet[k])) { c.sway(k, n); c.dry(k); } } },
  drain: { name: 'Blocked Drain', of: 'puddles', cost: 1, n: [2, 3], habit: true, text: 'Every morning, # of the dry places get a Puddle, at random.', play: (c, i, n) => c.habit('drain', n) },
  reflect: { name: 'Reflection', of: 'puddles', cost: 0, n: [2, 4], text: 'Draw a card for each Puddle, # at most.', play: (c, i, n) => c.draw(Math.min(n, c.all(k => c.s.wet[k]).length)) },
  ripple: { name: 'Ripple', of: 'puddles', cost: [1, 0], n: 1, aim: 'one', only: (c, i) => c.s.wet[i], text: 'Press a Puddle. The places beside it get as deep, and the one there gets # deeper.', play: (c, i, n) => { const deep = c.s.wet[i]; for (const k of c.beside(i)) if (c.s.wet[k] < deep) c.wet(k, deep - c.s.wet[k]); c.wet(i, n); } },
  deep: { name: 'Deeper Than It Looks', of: 'puddles', cost: 1, n: [3, 4], aim: 'one', only: (c, i) => c.s.wet[i], text: 'Sway one person in a Puddle # times as much as it is deep.', play: (c, i, n) => c.sway(i, n * c.s.wet[i]) },

  // ---- crumbs ----
  crust: { name: 'Crust', of: 'crumbs', start: true, cost: 1, n: [2, 3], aim: 'one', text: 'Sway one person 1. Get # Crumbs.', play: (c, i, n) => { c.sway(i, 1); c.crumb(n); } },
  toast: { name: 'Burnt Toast', of: 'crumbs', cost: 1, n: [3, 4], text: 'Get # Crumbs.', play: (c, i, n) => c.crumb(n) },
  pigeons: { name: 'Pigeons', of: 'crumbs', cost: [1, 0], n: 2, habit: true, text: 'Whenever you play a Crumb, Charm # on a follower of yours, at random.', play: (c, i, n) => c.habit('pigeons', n) },
  plenty: { name: 'Loaf of Plenty', of: 'crumbs', rare: true, cost: [2, 1], n: 5, text: 'Get a Crumb for each follower of yours, # at most.', play: (c, i, n) => c.crumb(Math.min(n, c.count())) },
  butter: { name: 'Butter', of: 'crumbs', cost: [1, 0], n: 1, habit: true, text: 'Your Crumbs sway # more.', play: (c, i, n) => c.habit('butter', n) },
  sweep: { name: 'Sweep Up', of: 'crumbs', cost: 1, n: [1, 3], aim: 'one', text: 'Sway one person #, and 1 more for each card played today before this.', play: (c, i, n) => c.sway(i, n + c.s.played) },
  ducks: { name: 'Ducks', of: 'crumbs', cost: 0, n: [1, 2], text: 'Get a Crumb. Draw a card.', gilt: 'Get # Crumbs. Draw a card.', play: (c, i, n) => { c.crumb(n); c.draw(1); } },
  leftovers: { name: 'Leftovers', of: 'crumbs', cost: 1, n: [1, 2], habit: true, text: 'Every morning, get a Crumb.', gilt: 'Every morning, get # Crumbs.', play: (c, i, n) => c.habit('leftovers', n) },
  comfort: { name: 'Crumb of Comfort', of: 'crumbs', cost: 1, n: [2, 3], aim: 'one', text: 'Charm # on one person. Get 2 Crumbs.', play: (c, i, n) => { c.charm(i, n); c.crumb(2); } },

  // ---- odd socks ----
  odd: { name: 'Odd Sock', of: 'socks', start: true, cost: 0, n: [2, 3], aim: 'one', lost: true, text: 'Sway one person #.', play: (c, i, n) => c.sway(i, n) },
  drawer: { name: 'Bottom Drawer', of: 'socks', start: true, cost: 1, n: [3, 4], aim: 'one', text: 'Sway one person #. Lose the top card of your deck.', play: (c, i, n) => { c.sway(i, n); c.mislay(1); } },
  spin: { name: 'Spin Cycle', of: 'socks', cost: 1, n: [3, 4], text: 'Lose the top 2 cards of your deck. Then draw #.', play: (c, i, n) => { c.mislay(2); c.draw(n); } },
  finders: { name: 'Finders Keepers', of: 'socks', rare: true, cost: [1, 0], n: 1, habit: true, text: 'Whenever you Lose a card, sway somebody who is not yours #, at random.', play: (c, i, n) => c.habit('finders', n) },
  pair: { name: 'Nearly a Pair', of: 'socks', cost: 1, n: [2, 3], aim: 'one', text: 'Sway one person #, and 1 more for every 3 cards you have Lost.', play: (c, i, n) => c.sway(i, n + Math.floor(c.s.gone / 3)) },
  sofa: { name: 'Behind the Sofa', of: 'socks', cost: 0, n: [1, 2], text: 'Take a Lost card back into your hand, at random.', gilt: 'Take # Lost cards back into your hand, at random.', lost: true, play: (c, i, n) => c.find(n) },
  darn: { name: 'Darning', of: 'socks', cost: 1, n: [1, 2], text: 'Charm # on your followers. Lose the top card of your deck, and draw one.', play: (c, i, n) => { for (const k of c.all(k => c.mine(k))) c.charm(k, n); c.mislay(1); c.draw(1); } },
  holes: { name: 'Moth Holes', of: 'socks', cost: 1, n: [2, 3], text: 'Lose your hand. For each card, sway somebody who is not yours #, at random.', play: (c, i, n) => { const k = c.s.hand.length; c.loseHand(); for (let x = 0; x < k; x++) for (const p of c.some(1, p => !c.mine(p))) c.sway(p, n); } },
  tumble: { name: 'Tumble Dryer', of: 'socks', cost: [1, 0], n: 2, aim: 'one', text: 'Lose the top # cards of your deck. Sway one person by what they cost, and 1 more.', play: (c, i, n) => c.sway(i, 1 + c.mislay(n)) },

  // ---- second thoughts ----
  sure: { name: 'Are You Sure?', of: 'doubts', start: true, cost: 1, n: [1, 2], aim: 'one', text: 'Sway one person 1. Then give them # Doubt.', play: (c, i, n) => { c.sway(i, 1); c.doubt(i, n); } },
  leading: { name: 'Leading Question', of: 'doubts', cost: 0, n: [1, 2], aim: 'one', text: 'Give one person # Doubt. Draw a card.', play: (c, i, n) => { c.doubt(i, n); c.draw(1); } },
  rumour: { name: 'Ugly Rumour', of: 'doubts', cost: [1, 0], n: 1, text: 'Give # Doubt to everybody who is not yours.', play: (c, i, n) => { for (const k of c.all(k => !c.mine(k))) c.doubt(k, n); } },
  whatif: { name: 'What If', of: 'doubts', start: true, cost: 1, n: [3, 5], aim: 'one', text: 'Sway one person 1, or # if they follow the rival.', play: (c, i, n) => c.sway(i, c.theirs(i) ? n : 1) },
  heart: { name: 'Change of Heart', of: 'doubts', rare: true, cost: [2, 1], n: 1, aim: 'one', lost: true, only: (c, i) => c.theirs(i), text: 'A follower of the rival believes in you instead, just as much.', play: (c, i) => c.flip(i) },
  coats: { name: 'Turncoats', of: 'doubts', cost: [1, 0], n: 1, habit: true, text: 'Whenever somebody leaves the rival, sway both neighbours #.', play: (c, i, n) => c.habit('coats', n) },
  crisis: { name: 'Crisis of Faith', of: 'doubts', cost: 2, n: [1, 2], text: 'Sway everybody who follows the rival #. Draw a card.', play: (c, i, n) => { for (const k of c.all(k => c.theirs(k))) c.sway(k, n); c.draw(1); } },
  nag: { name: 'Nagging Feeling', of: 'doubts', cost: 1, n: [1, 2], habit: true, text: 'Every morning, give 1 Doubt to # of those who are not yours, at random.', play: (c, i, n) => c.habit('nag', n) },
  regret: { name: 'Regrets', of: 'doubts', cost: 1, n: [2, 3], text: 'Draw a card, and one more for each person in Doubt, # more at most.', play: (c, i, n) => c.draw(1 + Math.min(n, c.all(k => c.s.people[k].d).length)) },

  // ---- queues ----
  after: { name: 'After You', of: 'queues', start: true, cost: 1, n: [1, 2], aim: 'two', text: 'Two people change places. Sway them both #.', play: (c, i, n, j) => { c.swap(i, j); c.sway(i, n); c.sway(j, n); } },
  rope: { name: 'Velvet Rope', of: 'queues', cost: 1, n: [2, 3], aim: 'one', only: (c, i) => c.mine(i), text: 'Press a follower of yours. Charm # on their whole unbroken row. Draw a card.', play: (c, i, n) => { for (const k of c.row(i)) c.charm(k, n); c.draw(1); } },
  pass: { name: 'Pass It On', of: 'queues', start: true, cost: 1, n: [2, 3], aim: 'one', only: (c, i) => c.mine(i), text: 'Press a follower of yours. Sway the people at both ends of their unbroken row #.', play: (c, i, n) => { const r = c.row(i); for (const k of [r[0] - 1, r.at(-1) + 1]) if (c.s.people[k]) c.sway(k, n); } },
  between: { name: 'Peer Pressure', of: 'queues', rare: true, cost: 1, n: [2, 3], habit: true, text: 'Every evening, sway # of the people who stand next to a follower of yours but are not one 1.', play: (c, i, n) => c.habit('between', n) },
  serving: { name: 'Now Serving', of: 'queues', cost: 1, n: [5, 7], aim: 'one', text: 'Sway one person as much as your longest row is long, # at most.', play: (c, i, n) => c.sway(i, Math.min(n, c.longest())) },
  place: { name: 'Save My Place', of: 'queues', cost: 1, n: [3, 5], aim: 'one', text: 'Sway one person 1, Charm # on them, and draw a card.', play: (c, i, n) => { c.sway(i, 1); c.charm(i, n); c.draw(1); } },
  sort: { name: 'Form an Orderly Queue', of: 'queues', rare: true, cost: [1, 0], n: 1, lost: true, text: 'Everybody lines up, yours on the left. Draw a card.', play: c => { c.sort(); c.draw(1); } },
  squeeze: { name: 'Squeeze In', of: 'queues', cost: 0, n: [1, 2], aim: 'two', text: 'Two people change places. Draw a card.', gilt: 'Two people change places. Draw # cards.', play: (c, i, n, j) => { c.swap(i, j); c.draw(n); } },
  ticket: { name: 'Take a Ticket', of: 'queues', cost: 1, n: [2, 3], aim: 'one', text: 'Sway one person #, and 1 more if they stand next to a follower of yours. Draw a card.', play: (c, i, n) => { c.sway(i, c.beside(i).some(k => c.mine(k)) ? n + 1 : n); c.draw(1); } },

  // ---- never in a deck that you build ----
  crumb: { name: 'Crumb', of: 'crumbs', made: true, cost: 0, n: 1, aim: 'one', lost: true, text: 'Sway one person #. Crumbs keep overnight.', play: (c, i, n) => { c.sway(i, n + (c.s.habits.butter ?? 0)); if (c.s.habits.pigeons) for (const k of c.some(1, k => c.mine(k))) c.charm(k, c.s.habits.pigeons); } },
  earworm: { name: 'Earworm', of: 'rival', made: true, cost: 1, n: 1, lost: true, text: 'Does nothing but get it out of your head.', play: () => {} },
};

// What a word on a card means, for whoever presses it.
const WORDS = {
  Sway: 'moves somebody\'s belief towards you. Rival, undecided, yours: each step is 1. The most is 3, which is devout.',
  Charm: 'shields a person. Each one stops 1 of the rival\'s pull, and is then used up.',
  Door: 'stays in its place. When a card sways somebody at a Door, everybody at the other Doors is swayed 1 too.',
  Puddle: 'stays in its place. Every evening it sways whoever stands there 1, and gets 1 shallower.',
  Crumb: 'is a card that costs nothing and sways 1. It keeps overnight and is Lost when played.',
  Lose: 'takes a card out of your deck until the next village.',
  Doubt: 'makes your next sway on that person count double. One Doubt is used each time.',
};
const WORD_FORMS = { Sway: /\bsway/i, Charm: /\bCharm/, Door: /\bDoors?\b/, Puddle: /\bPuddles?\b/, Crumb: /\bCrumbs?\b/, Lose: /\b(Lose|Lost)\b/, Doubt: /\bDoubt/ };

// The gods to play. `way` is the second way to win: reach `goal` at any moment. `from` is how many villages must have been won.
const GODS = {
  nobb: { name: 'Nobb', of: 'God of Doorknobs', domain: 'doors', color: '#d9992b', from: 0, deck: ['sign', 'sign', 'sign', 'sign', 'sign', 'charm', 'charm', 'charm', 'knob', 'knob'], goal: 8, way: 'Open all hours', wayText: 'Have 8 Doors in the street.', about: 'Every door in the world has passed through his hands, and never a word of thanks.', far: c => c.s.doors.filter(Boolean).length },
  plish: { name: 'Plish', of: 'Goddess of Puddles', domain: 'puddles', color: '#2f9ec4', from: 0, deck: ['sign', 'sign', 'sign', 'sign', 'charm', 'charm', 'charm', 'splash', 'splash', 'splash'], goal: 9, way: 'Wet socks for all', wayText: 'Have Puddles in all 9 places.', about: 'The sea has a goddess with a palace. The puddles have Plish.', far: c => c.s.wet.filter(Boolean).length },
  mumm: { name: 'Mumm', of: 'God of Crumbs', domain: 'crumbs', color: '#c8743a', from: 3, deck: ['sign', 'sign', 'sign', 'sign', 'charm', 'charm', 'charm', 'crust', 'crust', 'crust'], goal: 10, way: 'A feast after all', wayText: 'Play 10 cards in one day.', about: 'He asks for very little, and that is what he gets.', far: c => c.s.played },
  odwin: { name: 'Odwin', of: 'God of Odd Socks', domain: 'socks', color: '#b8486a', from: 8, deck: ['sign', 'sign', 'sign', 'charm', 'charm', 'charm', 'drawer', 'drawer', 'odd', 'odd'], goal: 14, way: 'Nothing left to lose', wayText: 'Lose 14 cards in one village.', about: 'He knows where the other one is. He is not allowed to say.', far: c => c.s.gone },
  hesper: { name: 'Hesper', of: 'Goddess of Second Thoughts', domain: 'doubts', color: '#7d62c9', from: 14, deck: ['sign', 'sign', 'sign', 'charm', 'charm', 'charm', 'sure', 'sure', 'whatif', 'whatif'], goal: 10, way: 'On reflection', wayText: 'Make the rival lose a follower 10 times.', about: 'She was nearly the goddess of something else.', far: c => c.s.turned },
  tarry: { name: 'Tarry', of: 'God of Queues', domain: 'queues', color: '#3f9a63', from: 20, deck: ['sign', 'sign', 'sign', 'charm', 'charm', 'charm', 'pass', 'after', 'after', 'after'], goal: 7, way: 'The perfect queue', wayText: 'Have 7 followers side by side.', about: 'His temple is magnificent. The line to get in goes twice around it.', far: c => c.longest() },
};
const DOMAINS = { any: 'Anybody', doors: 'Doorknobs', puddles: 'Puddles', crumbs: 'Crumbs', socks: 'Odd socks', doubts: 'Second thoughts', queues: 'Queues', rival: 'The rival' };

// The rivals. `start` is the belief of each of their first followers. `days` is a routine that goes round, each day a list of
// acts: [what, whom, how many, how much]. Whom: mine (the player's), free, own, any, row (side by side), weak (the player's least
// sure), bond (next to their own). `text` is their trick. Acts: sway, sly (goes through Charms), stubborn, worm, gloom, blow, mix.
const RIVALS = {
  flitter: { name: 'Flitter', of: 'God of Moths', act: 0, color: '#8a7f95', start: [1, 1, 1], text: 'Many small pulls, all over the street.', hello: 'Oh! Is that a light?', days: [[['sway', 'free', 4, 1]], [['sway', 'any', 4, 1]], [['sway', 'mine', 3, 1], ['sway', 'own', 1, 1]]] },
  oompah: { name: 'Oompah', of: 'God of Brass Bands', act: 0, color: '#b5532e', start: [1, 1, 1], text: 'Puts Earworms in your deck.', hello: 'And a one, and a two...', days: [[['sway', 'row', 3, 1], ['worm', '', 0, 1]], [['sway', 'mine', 1, 2], ['sway', 'free', 1, 2]], [['sway', 'row', 4, 1]]] },
  grimble: { name: 'Grimble', of: 'God of Grudges', act: 0, color: '#6d7a3a', start: [2, 2, 1], text: 'His people are Stubborn: it wears off one sway at a time.', hello: 'I have not forgotten. You know what you did.', days: [[['stubborn', 'own', 2, 1], ['sway', 'free', 2, 1]], [['sway', 'mine', 2, 2]], [['sway', 'free', 2, 1], ['sway', 'own', 2, 1]]] },
  monda: { name: 'Monda', of: 'Goddess of Mondays', act: 0, color: '#4d6685', start: [1, 1, 1], text: 'Takes a prayer off your next day.', hello: 'Already? Yes. Already.', days: [[['sway', 'mine', 1, 3], ['sway', 'free', 1, 1]], [['gloom', '', 0, 1], ['sway', 'free', 2, 1]], [['sway', 'free', 2, 2]]] },

  whiff: { name: 'Whiff', of: 'God of Draughts', act: 1, color: '#5d8f97', start: [2, 1, 1, 1], text: 'Blows Charms, Doors and Puddles away, and people about.', hello: 'Did somebody leave something open?', days: [[['blow', 'row', 3, 1], ['sway', 'free', 3, 1]], [['sway', 'mine', 3, 2]], [['mix', '', 0, 1], ['sway', 'any', 3, 2]]] },
  trip: { name: 'Triplicate', of: 'Goddess of Forms', act: 1, color: '#9a6a54', start: [2, 1, 1, 1], text: 'Everything in threes, with Earworms.', hello: 'You will need to fill that in again.', days: [[['sway', 'any', 3, 1], ['worm', '', 0, 1]], [['sway', 'free', 3, 2]], [['sway', 'mine', 3, 1], ['stubborn', 'own', 3, 1]]] },
  ditto: { name: 'Ditto', of: 'God of Copying', act: 1, color: '#a05a8c', start: [1, 1, 1, 1], text: 'Goes straight for whoever believes in you.', hello: 'What a good idea of mine.', days: [[['sway', 'mine', 2, 2], ['sway', 'free', 1, 1]], [['sway', 'mine', 4, 1]], [['sway', 'mine', 2, 3]]] },
  itch: { name: 'Itch', of: 'God of Woolly Jumpers', act: 1, color: '#a8543f', start: [2, 2, 1, 1], text: 'Spreads from his own people to their neighbours.', hello: 'Your grandmother made it specially.', days: [[['sway', 'bond', 3, 1]], [['sway', 'bond', 4, 1], ['sway', 'own', 1, 2]], [['sway', 'bond', 3, 2]]] },

  dreda: { name: 'Dreda', of: 'Goddess of Sunday Evenings', act: 2, color: '#4a4a7c', start: [2, 2, 1, 1], text: 'Gloom, and plenty of it.', hello: 'Well. That was the weekend.', days: [[['gloom', '', 0, 1], ['sway', 'row', 4, 1]], [['sway', 'mine', 3, 2]], [['gloom', '', 0, 1], ['sway', 'any', 3, 2]]] },
  fynn: { name: 'Fynn', of: 'God of Small Print', act: 2, color: '#67737a', start: [2, 2, 2, 1], text: 'His people are Stubborn, and some pulls are Sly: they go through Charms.', hello: 'You did read all of it, I hope?', days: [[['stubborn', 'own', 4, 1], ['sway', 'free', 2, 2]], [['sly', 'mine', 2, 2], ['sway', 'free', 1, 2]], [['sway', 'mine', 2, 3]]] },
  doz: { name: 'Doz', of: 'God of Five More Minutes', act: 2, color: '#577b9c', start: [1, 1, 1, 1], text: 'Hardly stirs at first. Then he wakes up.', hello: 'Mm? No, no. You start.', days: [[['sway', 'free', 3, 1]], [['sway', 'any', 3, 1], ['stubborn', 'own', 2, 1]], [['sway', 'mine', 3, 2]], [['sway', 'any', 5, 2]], [['sway', 'mine', 4, 3]]] },
  glint: { name: 'Glint', of: 'Goddess of Shiny Things', act: 2, color: '#a88a1f', start: [2, 2, 1, 1], text: 'Her pulls are Sly: they go through Charms.', hello: 'Ooh. Is anybody using that?', days: [[['sly', 'mine', 2, 2], ['sway', 'free', 2, 1]], [['sly', 'any', 4, 1]], [['blow', 'row', 4, 1], ['sway', 'mine', 2, 2]]] },

  boomer: { name: 'Boomer', of: 'God of Thunder, semi-retired', act: 0, great: true, color: '#3e4f8a', start: [2, 1, 1, 1], text: 'One bolt at a time, and it is a big one.', hello: 'Speak up! Nobody speaks up these days.', days: [[['sway', 'mine', 1, 4], ['sway', 'free', 2, 1]], [['sway', 'free', 3, 1], ['sway', 'own', 1, 1]], [['sway', 'mine', 2, 3]]] },
  marrow: { name: 'Marrow', of: 'God of Harvest Festivals', act: 0, great: true, color: '#87762b', start: [1, 1, 1, 1], text: 'Plants early and reaps late.', hello: 'Biggest vegetables in the county, these.', days: [[['sway', 'own', 3, 1], ['sway', 'free', 1, 1]], [['stubborn', 'own', 3, 1], ['sway', 'free', 2, 1]], [['sway', 'bond', 4, 1]], [['sway', 'mine', 3, 2]]] },
  brine: { name: 'Brine', of: 'Goddess of the Sea', act: 1, great: true, color: '#23707c', start: [2, 2, 1, 1], text: 'Waves along the street that carry everything off.', hello: 'You may kneel. Mind the seaweed.', days: [[['sway', 'row', 4, 2]], [['blow', 'row', 4, 1], ['sway', 'free', 3, 1]], [['sway', 'row', 5, 2]]] },
  swoon: { name: 'Swoon', of: 'God of Love at First Sight', act: 1, great: true, color: '#c04a63', start: [2, 2, 2, 1], text: 'People fall for him all at once, and then mix.', hello: 'Have we met? We have now.', days: [[['sway', 'mine', 2, 3]], [['mix', '', 0, 1], ['sway', 'bond', 4, 1]], [['sway', 'any', 4, 2]]] },
  solenne: { name: 'Solenne', of: 'Goddess of the Sun', act: 2, great: true, color: '#c8701c', start: [3, 2, 2, 1, 1], text: 'Shines on everybody, and then burns.', hello: 'I do not usually do villages.', days: [[['sway', 'any', 7, 1]], [['sway', 'row', 4, 2], ['stubborn', 'own', 3, 1]], [['sway', 'mine', 3, 3]]] },
  omnia: { name: 'Omnia', of: 'God of Nearly Everything', act: 2, great: true, color: '#5c3f78', start: [2, 2, 2, 1, 1], text: 'A little of all the others.', hello: 'Doorknobs? I do have those, I think. Somewhere.', days: [[['sway', 'mine', 2, 2], ['gloom', '', 0, 1], ['sway', 'free', 1, 2]], [['sway', 'any', 5, 1], ['worm', '', 0, 1], ['sly', 'mine', 1, 2]], [['blow', 'row', 3, 1], ['sway', 'row', 5, 2]]] },
};

const OFFERINGS = {
  sandals: { name: 'Worn Sandals', text: 'Draw 2 more cards on the first day of a village.' },
  handbell: { name: 'Handbell', text: 'One more prayer on the first day of a village.' },
  crustbag: { name: 'Paper Bag', text: 'Start each village with 2 Crumbs.' },
  doorstep: { name: 'Doorstep', text: 'Each village has 2 Doors already.' },
  bucket: { name: 'Leaking Bucket', text: 'Each village has 3 Puddles already.' },
  pamphlet: { name: 'Sceptical Pamphlet', text: 'Three people are in Doubt when you come.' },
  button: { name: 'Odd Button', text: 'The first time you Lose a card each day, draw one.' },
  stool: { name: 'Milking Stool', text: 'Each prayer left in the evening puts 2 Charms on a follower of yours.' },
  goose: { name: 'Holy Goose', text: 'Every fourth card you play in a day sways somebody who is not yours 1.' },
  aunt: { name: 'Somebody\'s Aunt', text: 'One devout follower is waiting in every village.' },
  ladle: { name: 'Soup Ladle', text: 'Two more prayers on the last day.' },
  quill: { name: 'Goose Quill', text: 'Choose from four miracles after a village, not three.' },
  scales: { name: 'Bent Scales', text: 'You count as having one more follower in the evening of the last day.' },
  parasol: { name: 'Parasol', text: 'The rival\'s first pull each day is 1 weaker.' },
  incense: { name: 'Cheap Incense', text: 'The first miracle each day that costs 2 or more costs 1 less.' },
  ledger: { name: 'Parish Ledger', text: 'Draw a card each time somebody starts to follow you, once a day.' },
};

// What a village gives when it is won.
const GIFTS = {
  gild: { name: 'Gilding', text: 'Make a miracle of yours better.' },
  drop: { name: 'A quiet word', text: 'Take a card out of your deck for good.' },
  offering: { name: 'An offering', text: 'Choose one of two lasting things.' },
  copy: { name: 'Carbon paper', text: 'Get a second one of a card in your deck.' },
  candle: { name: 'A candle', text: 'Light one of your candles again.' },
};

// Harder, step by step. Each one counts together with those before it.
const RANKS = ['No doubts', 'The rival starts with firmer followers', 'The rival pulls one more person each day', 'You have two candles, not three', 'Great gods start with one more follower', 'An Earworm is in your deck from the start'];

const ACTS = ['The Hamlets', 'The Market Towns', 'The City'];
const PLACES = [['Nether Wobbling', 'Upper Sock', 'Little Dithering', 'Mudge', 'Goosewick', 'Plum Bottom', 'Hatch End'], ['Market Fumbling', 'Great Dithering', 'Tuppence', 'Cheesebridge', 'Long Tarrying', 'Buttonhole', 'St. Bob'], ['Tallow Street', 'The Fishmarket', 'Candle Row', 'Upper Crust', 'Old Gate', 'Pudding Steps', 'Bishop\'s Elbow']];
