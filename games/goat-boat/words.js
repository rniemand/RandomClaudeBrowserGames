// Every word the wand knows, and the 30 jobs. No rules. Words and job ids are stored in saves, so never rename them.
//
// Each word has a clue, which must not contain the word, and tags after the bar. Each needs a drawing in art.js.
// Avoid words that are spelled differently or mean something else in other countries.

const WORDS = Object.fromEntries(Object.entries({
  CAT: 'It purrs, and chases mice.', BAT: 'It flies at night and sleeps upside down.|flies', HAT: 'You wear it on your head.', MAT: 'You wipe your feet on it.', RAT: 'Like a mouse, but bigger.',
  MAP: 'It shows you the way.', CAP: 'A soft hat with a flap at the front.', CAPE: 'Superheroes wear one on their back.|warm', CAKE: 'It has candles on your birthday.|food', LAKE: 'A lot of water with land all round.|water',
  RAKE: 'You gather fallen leaves with it.', CAVE: 'A big hole in a rock, where bears sleep.|home', WAVE: 'It rolls in from the sea and splashes.|water', CANE: 'A stick with a bent top, to lean on.', CAGE: 'It has bars all round.',
  CAN: 'Beans come in one, made of metal.', PAN: 'You fry eggs in it.|dish', FAN: 'It blows air to keep you cool.', VAN: 'It has wheels and brings parcels.|wheels', PEN: 'You write with it, in ink.',
  HEN: 'She lays eggs.', PIN: 'Tiny and sharp, with a round head.', PIG: 'It is pink, and says oink.', WIG: 'Hair that you can take off.', PIE: 'Pastry with something tasty inside.|food',
  TWIG: 'A tiny branch.', WING: 'A bird has two of these to fly.', KING: 'He rules, and sits on a throne.', RING: 'You wear it on a finger.|shiny', BAG: 'You carry your shopping in it.',
  BUG: 'A little crawling thing with six legs.', RUG: 'A small carpet.', MUG: 'You drink hot chocolate from it.|dish', JUG: 'You pour milk out of it.', BUS: 'It is long and takes many people to town.|wheels',
  BUN: 'A small round bread.|food', SUN: 'It is hot and shines in the sky.', HUT: 'A tiny house made of wood.|home', NUT: 'Squirrels hide it. It has a hard shell.|food', NET: 'It is full of holes, and catches fish.',
  NEST: 'Birds build it for their eggs.', VEST: 'It has no sleeves, and keeps your chest warm.|warm', CAR: 'It has four wheels and an engine.|wheels', CART: 'It has wheels, and a horse pulls it.|wheels', CARD: 'It says happy birthday when you open it.',
  JAR: 'Jam comes in it, made of glass.', COAT: 'You wear it outside in winter.|warm', GOAT: 'It has horns and a beard, and eats anything.', BOAT: 'It floats, and you row it.|floats', BOOT: 'You wear it to jump in puddles.',
  BOOK: 'It has pages, and a story inside.', HOOK: 'It is bent, and fish bite on it.', COOK: 'A person who makes dinner.', BATH: 'You get in to wash, with bubbles.|water', BALL: 'It is round, and you kick it.',
  BULL: 'A big farm animal with horns and a ring in its nose.', BELL: 'It goes ding dong.|loud', WELL: 'A deep hole with water at the bottom.|water', WALL: 'It is made of bricks.', BELT: 'It holds your trousers up.',
  BEAR: 'It is big and furry, and loves honey.', PEAR: 'A green fruit, fat at the bottom.|food', PEARL: 'A shiny white bead from an oyster.|shiny', BEARD: 'Hair on a chin.', BOARD: 'A flat piece of wood.',
  BEAN: 'It is small, and grows in a pod.|food', HOUSE: 'People live in it.|home', MOUSE: 'It is tiny, squeaks and loves cheese.', HORSE: 'You can ride it. It says neigh.', MOOSE: 'Like a deer, but huge, with giant antlers.',
  SNAIL: 'It is slow, and carries its home.', NAIL: 'You hit it with a hammer.', SAIL: 'It catches the wind on a ship.', PAIL: 'A bucket, to carry water in.', TRAIN: 'It runs on rails.|wheels',
  RAIN: 'It falls from clouds and makes you wet.|water', BRAIN: 'You think with it.', FROG: 'It is green, and jumps in ponds.', FOG: 'A cloud so low that you cannot see.', DOG: 'It barks, and wags its tail.',
  LOG: 'A thick piece of a tree trunk.', FOX: 'It is orange and sly, with a bushy tail.', BOX: 'It is square, and a present comes in it.', BOW: 'A ribbon tied in two loops.', BOWL: 'You eat soup or porridge from it.|dish',
  OWL: 'It is awake all night and says hoo.|flies', COW: 'It gives milk, and says moo.', CROW: 'A big black bird.|flies', CROWN: 'Gold, and worn by a king.|shiny', CLOWN: 'He has a red nose, and makes you laugh.',
  DUCK: 'It swims and says quack.|flies', DOCK: 'Ships are tied up here.', SOCK: 'You wear it inside a shoe.', ROCK: 'A big heavy stone.', LOCK: 'You need a key to open it.',
  CLOCK: 'It tells the time, tick tock.', BLOCK: 'A wooden cube to build towers with.', PLANE: 'It has wings, and flies people on holiday.|flies', PLANT: 'It is green, and grows in a pot.', PLANET: 'A whole world, far out in space.',
  PLATE: 'It is flat and round, and you eat from it.|dish', SHIP: 'A very big thing that sails on the sea.|floats', SHOP: 'You buy things there.', SHOE: 'You wear it on your foot.', CHIP: 'One crunchy slice of fried potato.|food',
  LAMP: 'You switch it on when it is dark.|light', LAMB: 'A baby sheep.', RAMP: 'A slope to roll up or down.',
}).map(([word, text]) => {
  const [clue, tags = ''] = text.split('|');
  return [word, { clue, tags: tags ? tags.split(' ') : [] }];
}));

// What the wand may do. A chapter adds to the ones before it.
const CHAPTERS = [
  { name: 'Swap', about: 'Change one letter', can: ['swap'] },
  { name: 'Step by step', about: 'Through one word to another', can: ['swap'] },
  { name: 'Add', about: 'Squeeze in a new letter', can: ['swap', 'add'] },
  { name: 'Take away', about: 'Pull a letter out', can: ['swap', 'cut'] },
  { name: 'Everything', about: 'Swap, add and take away', can: ['swap', 'add', 'cut'] },
];

// who: the picture of who asks. ok: words or #tags that will do. yes: what they say to the first word of `ok`, or to anything else if it has {thing}.
const JOBS = [
  { id: 'river', who: 'PIG', from: 'GOAT', ask: 'I must get across the water. All I have is this goat.', ok: ['BOAT', '#floats'], yes: 'A boat! It still smells a bit of goat.' },
  { id: 'kitchen', who: 'HEN', from: 'BEAR', ask: 'There is a bear in my kitchen! Turn it into something I can eat.', ok: ['#food'], yes: 'Much better. This {thing} does not growl.' },
  { id: 'bald', who: 'CLOWN', from: 'PIG', ask: 'The wind took my hair! Can you make me some new hair?', ok: ['WIG'], yes: 'It is pink and curly. I look wonderful!' },
  { id: 'dinner', who: 'COOK', from: 'BALL', ask: 'Dinner is ready, but nobody hears me shout. I need something loud.', ok: ['#loud'], yes: 'DING DONG! Here they all come. Mind the soup!' },
  { id: 'dark', who: 'MOUSE', from: 'LAMB', ask: 'It is so dark down here, and this lamb does not shine at all.', ok: ['#light'], yes: 'Now I can see. Oh. I should have tidied up.' },
  { id: 'home', who: 'DOG', from: 'MOOSE', ask: 'I want to live somewhere warm. This moose keeps sitting on me.', ok: ['#home'], yes: 'A {thing} of my own! No moose allowed.' },

  { id: 'thief', who: 'COOK', from: 'DUCK', ask: 'Somebody steals my pies at night. How do I keep the cupboard shut?', ok: ['LOCK'], yes: 'Click! Wait. Where did I put the key?' },
  { id: 'slow', who: 'SNAIL', from: 'HAT', ask: 'I am tired of being slow. I want something with wheels!', ok: ['#wheels'], yes: 'Beep beep! Out of the way, a snail in a {thing}!' },
  { id: 'fish', who: 'CAT', from: 'BOAT', ask: 'I can see the fish. I cannot catch the fish. Help me catch the fish.', ok: ['HOOK', 'NET'], yes: 'Fish! Fish! FISH! Thank you.' },
  { id: 'lost', who: 'FOX', from: 'PAN', ask: 'I have walked round this tree nine times. I think I am lost.', ok: ['MAP'], yes: 'Oh! I live behind this tree.' },
  { id: 'crumbs', who: 'DOG', from: 'HEN', ask: 'I promised not to eat the hen. I am still very hungry, though.', ok: ['PIE', '#food'], yes: 'Gulp. It is gone. Was it nice?' },
  { id: 'wet', who: 'CROW', from: 'RUG', ask: 'It has rained for a month. I am growing mushrooms. Can you do something?', ok: ['SUN'], yes: 'Aaah. Now I need sunglasses.' },

  { id: 'party', who: 'MOUSE', from: 'CAR', ask: 'It is my friend’s birthday. I want to write something nice in something nice.', ok: ['CARD'], yes: 'Dear elephant, please do not sit on me. Love, mouse.' },
  { id: 'cold', who: 'OWL', from: 'BAT', ask: 'Brrr! It is freezing at night. I need something warm to wear.', ok: ['#warm'], yes: 'A {thing}! I am the best dressed owl in the wood.' },
  { id: 'space', who: 'BUG', from: 'PLATE', ask: 'I am from far, far away. I want to go home, and home is a whole world.', ok: ['PLANET'], yes: 'Home! The one with the ring. Come and visit!' },
  { id: 'shiny', who: 'CROW', from: 'BEAR', ask: 'Shiny! I want something shiny! This bear is not shiny.', ok: ['#shiny'], yes: 'Ooooh. A {thing}. Mine, mine, mine.' },
  { id: 'eggs', who: 'HEN', from: 'HUT', ask: 'I have four eggs and nowhere soft to put them.', ok: ['NEST'], yes: 'Perfect. Now everybody be quiet for three weeks.' },
  { id: 'oink', who: 'PIG', from: 'BOX', ask: 'Oink. Oink! (He points at the top of his head, and looks very royal for a pig.)', ok: ['CROWN'], yes: 'Oink! (He bows. Is this really a pig?)' },

  { id: 'dry', who: 'COOK', from: 'TRAIN', ask: 'My carrots are thirsty, and this train is standing on them.', ok: ['#water'], yes: 'Lovely! The carrots say thank you. Drip, drip.' },
  { id: 'guard', who: 'HEN', from: 'BOWL', ask: 'Somebody has to guard my eggs all night, without falling asleep.', ok: ['OWL'], yes: 'Hoo is there? Nobody gets past this one.' },
  { id: 'wind', who: 'RAT', from: 'SNAIL', ask: 'I am Captain Rat. My ship does not move! How can it catch the wind?', ok: ['SAIL'], yes: 'We are off! Which way is the cheese?' },
  { id: 'brave', who: 'LAMB', from: 'BOARD', ask: 'The fox laughs at me. I need a very big, very furry friend.', ok: ['BEAR'], yes: 'Hello, fox. Have you met my friend?' },
  { id: 'milk', who: 'COOK', from: 'CLOWN', ask: 'No milk for the pancakes! And this clown is no help.', ok: ['COW', 'GOAT'], yes: 'Moo! Pancakes for everyone.' },
  { id: 'snack', who: 'BEAR', from: 'TWIG', ask: 'I slept all winter. I have had one twig. ONE TWIG.', ok: ['#food'], yes: 'Munch. That {thing} was good. Do you have forty more?' },

  { id: 'hoof', who: 'HORSE', from: 'CHIP', ask: 'Clip, clop, clip, … Hear that? One is missing!', ok: ['SHOE'], yes: 'Clip, clop, clip, clop. Much better!' },
  { id: 'porridge', who: 'BEAR', from: 'FOX', ask: 'I made porridge. It is on the floor. What did I forget?', ok: ['#dish'], yes: 'A {thing}! So that is how people do it.' },
  { id: 'fly', who: 'COW', from: 'COOK', ask: 'I want to go over the moon, like in the song. Something that flies, please!', ok: ['#flies'], yes: 'Moooooo! Up we go. Do not look down.' },
  { id: 'winter', who: 'BEAR', from: 'VAN', ask: 'Yaaawn. It is time for my winter sleep. I like it dark, and made of rock.', ok: ['CAVE'], yes: 'Zzzzzz. (Do not disturb until March.)' },
  { id: 'birthday', who: 'COOK', from: 'CART', ask: 'It is the king’s birthday today! What do we need? And where IS the king?', ok: ['CAKE'], yes: 'With candles! Now we only need a king.' },
  { id: 'king', who: 'COOK', from: 'PIG', ask: 'Wait. That pig has a crown on! Was that YOUR first spell? Turn him back!', ok: ['KING'], yes: 'The king is back! He says being a pig was the best week of his life.' },
];
// {a} is the word with its article.
const NOT_THAT = ['{a}? No, thank you.', 'I like {a}, but it does not help.', 'What would I do with {a}?', 'Hmm, {a}. Not that. But you are good at this!'];
const FIZZ = ['The wand only sneezes.', 'Pfffft. Pink smoke.', 'The wand has never heard of that.', 'Nothing. The wand shakes its head.'];
