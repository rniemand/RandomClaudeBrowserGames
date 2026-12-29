// The words, the places, the guests and the shop. No rules here.

// The café flies to the next one after every shift. Each has three guests who live there.
const STOPS = ['Puddle Lane', 'Treetop Wood', 'Cloud Corner', 'Snowy Peak', 'Wobbly Desert', 'Seaweed Bay', 'Grumble Volcano', 'The Moon'];

// What a guest can ask for. `from` is the first shift in which it turns up.
const KINDS = {
  add: { name: 'Bags', about: 'adding', from: 0 },
  tray: { name: 'Trays', about: 'times tables', from: 0 },
  room: { name: 'Room left', about: 'taking away', from: 1 },
  share: { name: 'Sharing', about: 'dividing', from: 2 },
  pizza: { name: 'Pizza', about: 'fractions', from: 3 },
  soup: { name: 'Bean pot', about: 'hundreds, tens and ones', from: 4 },
  juice: { name: 'Juice', about: 'decimals', from: 5 },
};

// Looks are drawn by guest() in art.js. `skin` is the colour, `top` what is on the head.
const guests = (stop, ...list) => list.map(([id, name, food, body, skin, eyes, top, extra, about, secret]) => ({ id, name, stop, food, body, skin, eyes, top, extra, about, secret }));
const GUESTS = [
  ...guests(0,
    ['mudge', 'Mudge', 'boots', 'blob', '#b98a5e', 2, 'ears', 'spots', 'Jumps in every puddle. Then says sorry to it.', 'Mudge has never found the other boot.'],
    ['drizzle', 'Drizzle', 'socks', 'tall', '#5fa8e8', 1, 'tuft', 'teeth', 'Only happy when it rains on somebody else.', 'Drizzle owns nine umbrellas and has eaten six.'],
    ['bollard', 'Bollard', 'buns', 'square', '#f2a33a', 3, 'none', 'stripes', 'Stood still once. People tied a dog to it.', 'Bollard kept in touch with the dog.']),
  ...guests(1,
    ['twigsy', 'Twigsy', 'worms', 'tall', '#8cc152', 2, 'horns', 'stripes', 'Pretends to be a tree. Birds keep moving in.', 'Three of the birds pay rent.'],
    ['fuzz', 'Aunt Fuzz', 'mushrooms', 'fluffy', '#d98cc0', 2, 'ears', 'teeth', 'Hugs everyone. Loses things in her fur.', 'There is a whole bicycle in there.'],
    ['nib', 'Nib', 'jellies', 'round', '#ffcf4d', 1, 'antennae', 'spots', 'The smallest guest with the loudest voice.', 'Nib practises shouting inside a bucket.']),
  ...guests(2,
    ['puff', 'Sir Puff', 'jellies', 'fluffy', '#a9c7ff', 2, 'none', 'teeth', 'A knight. Has not told anyone who for.', 'Sir Puff is scared of small spoons.'],
    ['gusty', 'Gusty', 'socks', 'pear', '#7fd6c2', 3, 'tuft', 'stripes', 'Sneezes so hard that Tuesday came early.', 'Gusty is allergic to Wednesdays.'],
    ['loaf', 'Loaf', 'buns', 'square', '#e0b070', 2, 'ears', 'none', 'Says "I am not bread." Nobody asked.', 'Loaf is a little bit bread.']),
  ...guests(3,
    ['brr', 'Brrr', 'boots', 'pear', '#9fdcf0', 2, 'horns', 'teeth', 'Wears a scarf on every arm. Has two arms.', 'Brrr is really from somewhere hot.'],
    ['snowdrop', 'Snowdrop', 'mushrooms', 'round', '#e7a0b4', 1, 'spikes', 'spots', 'Rolls downhill to save time. Walks up slowly.', 'Snowdrop has rolled past the café twice.'],
    ['chill', 'Big Chill', 'worms', 'blob', '#6f8fe0', 4, 'none', 'stripes', 'Very calm. Fell off a mountain and said "oh".', 'Big Chill hums to help the snow sleep.']),
  ...guests(4,
    ['spike', 'Prickle', 'buns', 'tall', '#6bbf73', 2, 'spikes', 'stripes', 'Gives great advice and terrible hugs.', 'Prickle pops one balloon every birthday.'],
    ['dune', 'Dune', 'socks', 'blob', '#f0bd5b', 1, 'tuft', 'none', 'Has sand in everything. Even in soup. Even in songs.', 'Dune is saving up for a beach.'],
    ['mirage', 'Mirage', 'jellies', 'pear', '#c79bf2', 3, 'antennae', 'spots', 'May not really be here. Eats a lot anyway.', 'Mirage has never seen Mirage either.']),
  ...guests(5,
    ['barnaby', 'Barnacle Bob', 'boots', 'round', '#ef7a62', 2, 'spikes', 'teeth', 'Stuck to a rock for a year. Liked the rock.', 'Bob and the rock still write.'],
    ['glub', 'Glub', 'worms', 'blob', '#45b8ac', 3, 'fin', 'spots', 'Says "glub". Means it every time.', '"Glub" means "nice hat".'],
    ['squish', 'Squish', 'jellies', 'pear', '#f28fb1', 1, 'antennae', 'stripes', 'Has no bones and no worries.', 'Squish once slept in a teapot.']),
  ...guests(6,
    ['cinder', 'Cinder', 'mushrooms', 'pear', '#f06a3c', 2, 'horns', 'spots', 'Breathes fire when surprised. Loves surprises.', 'Cinder toasts her own birthday cake.'],
    ['rumble', 'Rumble', 'buns', 'square', '#a08bb8', 4, 'spikes', 'teeth', 'That noise is his tummy. Probably.', 'It was not his tummy.'],
    ['ash', 'Little Ash', 'socks', 'fluffy', '#9aa5b1', 1, 'ears', 'none', 'Naps in the volcano. Asks for one more blanket.', 'Little Ash is 400 years old.']),
  ...guests(7,
    ['zorp', 'Zorp', 'boots', 'tall', '#9be15d', 3, 'antennae', 'spots', 'Came in peace. Stayed for the snacks.', 'Zorp parked the spaceship on a farm.'],
    ['crater', 'Crater', 'worms', 'round', '#c9c3d9', 1, 'none', 'spots', 'Says there is no cheese up here. Looks guilty.', 'Crater ate the cheese.'],
    ['nova', 'Queen Nova', 'mushrooms', 'fluffy', '#b583f0', 4, 'horns', 'stripes', 'Rules the moon, but only on weekends.', 'On other days she drives the moon bus.']),
];

// Drawn on the café by cafe() in art.js, which uses the ids.
const SHOP = [
  { id: 'flowers', name: 'Flower boxes', cost: 12, about: 'They smell of flowers. Mostly.' },
  { id: 'flag', name: 'Spoon flag', cost: 16, about: 'So everyone knows you own a spoon.' },
  { id: 'duck', name: 'Roof duck', cost: 20, about: 'Looks left. Keeps looking left.' },
  { id: 'lights', name: 'Party lights', cost: 24, about: 'It is always somebody\'s birthday.' },
  { id: 'gnome', name: 'Door gnome', cost: 28, about: 'Greets guests. Blinks when you do not look.' },
  { id: 'stripes', name: 'Stripy balloon', cost: 32, about: 'Stripes make it faster. Ask anyone.' },
  { id: 'propeller', name: 'Propeller', cost: 36, about: 'It is not plugged in to anything.' },
  { id: 'bunting', name: 'Bunting', cost: 40, about: 'Little flags for the big flag.' },
  { id: 'face', name: 'Balloon face', cost: 46, about: 'The balloon can see you now.' },
  { id: 'crown', name: 'Giant crown', cost: 60, about: 'For the best café in the sky.' },
];

const YUM = ['Yum! Exactly right.', 'Just right! My tummy says thank you.', 'Perfect! Not a crumb too many.', 'Spot on! I could dance.', 'Exactly what I wanted!', 'Lovely! You are a proper cook.'];
const BURPS = [['Burp!', 'Brap!', 'Bup!'], ['BUURP!', 'BRAAAP!', 'Blurrrp!'], ['BUUUUURRRP!', 'BRRRRAAAAAP!', 'BA-BUUURRRP!']];
