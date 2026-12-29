// Names and lines. No rules. World, slot and upgrade ids are stored in saves, so never rename them.

const SLOTS = ['hat', 'face', 'body', 'feet', 'back', 'pal'];
const SLOT_NAMES = { hat: 'hat', face: 'face', body: 'outfit', feet: 'shoes', back: 'back', pal: 'buddy' };
const BARE = { hat: 'No hat', face: 'Nothing on your face', body: 'No outfit, just pyjamas', feet: 'Bare feet', back: 'Nothing on your back', pal: 'No buddy' };
const TIERS = ['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary'];
// What each rarity is made of.
const MADE_OF = ['Cardboard and tape.', 'A bit faded, but real.', 'Brand new and shiny.', 'It glows in the dark!', 'Gold trim. The best there is!'];

const NAMES = {
  egg: { theme: 'Breakfast', place: 'Breakfast Beach', hat: 'Fried Egg Hat', face: 'Doughnut Glasses', body: 'Jam Toast Suit', feet: 'Banana Slippers', back: 'Bacon Cape', pal: 'Eggbert' },
  dino: { theme: 'Dino', place: 'Dino Valley', hat: 'Dino Hood', face: 'Dino Snout', body: 'Dino Suit', feet: 'Stompers', back: 'Spiky Tail', pal: 'Baby Dino' },
  pirate: { theme: 'Pirate', place: 'Pirate Cove', hat: 'Captain’s Hat', face: 'Eye Patch', body: 'Captain’s Coat', feet: 'Buckle Boots', back: 'Skull Flag', pal: 'Parrot' },
  robot: { theme: 'Robot', place: 'Robot City', hat: 'Antenna Helmet', face: 'Laser Visor', body: 'Button Box', feet: 'Tank Treads', back: 'Wind-up Key', pal: 'Toaster Bot' },
  space: { theme: 'Space', place: 'Crater Town', hat: 'Bubble Helmet', face: 'Star Shades', body: 'Space Suit', feet: 'Moon Boots', back: 'Jet Pack', pal: 'Pocket Alien' },
  dragon: { theme: 'Dragon', place: 'Dragon Mountain', hat: 'Horned Crown', face: 'Fire Mask', body: 'Scale Armour', feet: 'Claw Boots', back: 'Dragon Wings', pal: 'Tiny Dragon' },
};

// Who wants a photo.
const CLIENTS = [
  'Gran wants a photo for the fridge.', 'The school newspaper needs a front page.', 'A cereal box needs a face.', 'The bus driver wants a new poster.',
  'A very famous dog wants to look like you.', 'The mayor lost a bet.', 'Your cousin does not believe you.', 'A museum has an empty frame.',
  'Someone is making a birthday cake of you.', 'The king wants ideas for Tuesday.', 'A scarecrow is asking for tips.', 'Aliens want to know what humans wear.',
];
const CHEERS = ['Perfect!', 'What a look!', 'Say cheese!', 'Superstar!', 'They love it!'];
