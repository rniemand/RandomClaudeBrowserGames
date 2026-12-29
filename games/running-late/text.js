// The words of Running Late, with the small numbers that belong to them: regions, plants, people, stops and pages.
// `gift` is [what it changes, by how much]. sim.js multiplies all gifts of the same kind together (see `gift()` there).

// `grade` is what driving costs. `pace` is how fast the train must go to keep up with the evening: the line winds more and more.
const REGIONS = [
  { name: 'The Saltings', about: 'A sea bed with the sea gone. Everything that ever sank is lying about.', grade: 1, pace: 10, loot: { scrap: 6, parts: 1.5, fuel: 2.4, ice: 1.8, food: 1.4 } },
  { name: 'The Long Orchard', about: 'Farms that went on without the farmers.', grade: 1.25, pace: 10.6, loot: { scrap: 4.5, parts: 1.3, fuel: 3.4, ice: 1.4, food: 2.8 } },
  { name: 'The Chimneys', about: 'A city that made everything, and then made nothing.', grade: 1.5, pace: 11, loot: { scrap: 6.5, parts: 2.8, fuel: 2.6, ice: 0.8, food: 0.8 } },
  { name: 'The Drowned Mile', about: 'It is four hundred miles. The sea that left the Saltings had to go somewhere.', grade: 1.75, pace: 11.5, loot: { scrap: 4.5, parts: 1.8, fuel: 1.8, ice: 3, food: 2 } },
  { name: 'The Shoulder', about: 'The top of the world, uphill. After this there is only Standstill.', grade: 2.1, pace: 12, loot: { scrap: 4.5, parts: 2.2, fuel: 2.6, ice: 3, food: 0.8 } },
];

// What a stretch of line can be like.
const LINES = {
  plain: { name: 'Plain line', about: 'Nothing special about it.' },
  rich: { name: 'Littered line', about: 'Half as much salvage again.' },
  dust: { name: 'Dust', about: 'Solar panels make a third.' },
  gale: { name: 'Gale', about: 'Wind rotors make double. Driving costs 15% more.' },
  snap: { name: 'Cold snap', about: 'Rooms freeze as soon as you are 5 minutes late.' },
  flare: { name: 'Sun flare', about: 'Solar makes half as much again. Rooms overheat from 5 minutes early.' },
  climb: { name: 'Climb', about: 'Driving costs 35% more.' },
  descent: { name: 'Downhill', about: 'Driving costs 40% less.' },
  rocks: { name: 'Rockfalls', about: 'More rocks on the line, and more salvage beside it.' },
  tunnel: { name: 'Tunnel', about: 'Short. No sun, wind, dew or salvage.' },
  low: { name: 'Low bridge', about: 'Short, and rich in salvage. Only for trains of one or two floors.' },
};

const STOPS = {
  depot: { name: 'Depot', about: 'Scrap and parts' },
  halt: { name: 'Halt', about: 'Somebody waiting' },
  garden: { name: 'Wild garden', about: 'A rare plant' },
  works: { name: 'Works', about: 'Plans for a new room' },
  market: { name: 'Market', about: 'Swaps' },
  signal: { name: 'Signal box', about: 'A page, and supplies' },
  odd: { name: 'Unlisted', about: 'Not in the timetable' },
  town: { name: 'Junction', about: 'The last stop of the region: plans, people and supplies' },
  end: { name: 'Standstill', about: 'Where the evening stops' },
};

// `wants` are two of: warm or cold, damp or dry, light or dark. See `climate()` in sim.js.
const PLANTS = [
  { id: 'kettlefern', name: 'Kettle fern', wants: ['warm', 'damp'], gift: ['water', 1.3], says: 'All water made or gathered on board +30%', look: 'fern', color: 0x4fa86a, about: 'Sweats when it is happy. It whistles, too, but only for company.' },
  { id: 'lampmoss', name: 'Lamp moss', wants: ['dark', 'damp'], gift: ['pile', 1.5], says: 'The engine’s own supply +50%', look: 'moss', color: 0x7df0c8, about: 'Glows just enough to be blamed for things.' },
  { id: 'sunlatch', name: 'Sunlatch', wants: ['light', 'dry'], gift: ['solar', 1.25], says: 'Solar panels +25%', look: 'flower', color: 0xffc93f, about: 'Turns to the sun so firmly that it has been used as a door handle.' },
  { id: 'stokers', name: 'Stoker’s poppy', wants: ['warm', 'dry'], gift: ['boiler', 1.25], says: 'Boilers +25%', look: 'flower', color: 0xff5a3c, about: 'Flowers in cinders. Smells of a job nearly done.' },
  { id: 'icelily', name: 'Ice lily', wants: ['cold', 'damp'], gift: ['ice', 1.5], says: 'Ice you pick up +50%', look: 'flower', color: 0xaee4ff, about: 'Its petals are frozen shut. What it is keeping in there is its own business.' },
  { id: 'windbell', name: 'Windbell', wants: ['cold', 'light'], gift: ['wind', 1.35], says: 'Wind rotors +35%', look: 'bell', color: 0x9db4ff, about: 'Rings a quarter of a minute before the wind gets there.' },
  { id: 'ropevine', name: 'Rope vine', wants: ['light', 'damp'], gift: ['arm', 1.2], says: 'The arm works 20% faster', look: 'vine', color: 0x63b04a, about: 'Will hold anything you hand it. Getting it back is the trick.' },
  { id: 'ironthistle', name: 'Iron thistle', wants: ['dry', 'cold'], gift: ['scrap', 1.25], says: 'Scrap you pick up +25%', look: 'spike', color: 0x8d8fb8, about: 'Grows where trains have been. Rusts in autumn.' },
  { id: 'greaseplum', name: 'Grease plum', wants: ['warm', 'light'], gift: ['traction', 0.88], says: 'Driving costs 12% less', look: 'tree', color: 0x7b4a9e, about: 'Inedible. Excellent on axles.' },
  { id: 'breadroot', name: 'Breadroot', wants: ['dark', 'dry'], gift: ['eat', 0.72], says: 'Everybody eats 28% less', look: 'root', color: 0xd9b27a, about: 'One slice is lunch. Two slices is a mistake.' },
  { id: 'gulp', name: 'Gulpgrass', wants: ['damp', 'light'], gift: ['grow', 1.3], says: 'Bean beds grow 30% more', look: 'grass', color: 0x86c94f, about: 'Drinks first, asks later. The beans look up to it.' },
  { id: 'cogvine', name: 'Cogwheel ivy', wants: ['dry', 'light'], gift: ['parts', 1.35], says: 'Parts you pick up +35%', look: 'vine', color: 0xc98a4b, about: 'The leaves have teeth, and they mesh.' },
  { id: 'hush', name: 'Hushwort', wants: ['dark', 'cold'], gift: ['frost', 4], says: 'Frost comes 4 minutes later', look: 'moss', color: 0x6d7fd1, about: 'Snow falls more quietly near it.' },
  { id: 'fanpalm', name: 'Fanning palm', wants: ['warm', 'light'], gift: ['heat', 4], says: 'Overheating comes 4 minutes later', look: 'tree', color: 0x4fb58a, about: 'Fans itself. If you stand close it will do you as well.' },
  { id: 'punctual', name: 'Punctual daisy', wants: ['light', 'cold'], gift: ['stop', 1], says: 'Every stop costs 1 minute less', look: 'flower', color: 0xffffff, about: 'Opens at six. Nobody has told it that six is over.' },
  { id: 'emberwort', name: 'Emberwort', wants: ['warm', 'dark'], gift: ['fuel', 1.4], says: 'Fuel you pick up +40%', look: 'spike', color: 0xff8a3c, about: 'Has been slightly on fire for eleven years.' },
  { id: 'jarflower', name: 'Jar flower', wants: ['dark', 'dry'], gift: ['charge', 1.35], says: 'Batteries hold 35% more', look: 'bell', color: 0xe0d25a, about: 'Snaps shut on thunder. Do not lend it your spoon.' },
  { id: 'camelroot', name: 'Camelroot', wants: ['dry', 'warm'], gift: ['drink', 0.65], says: 'Everybody drinks 35% less', look: 'root', color: 0xb9835a, about: 'Chew once and forget water exists. Set a reminder.' },
  { id: 'mendleaf', name: 'Mendleaf', wants: ['damp', 'cold'], gift: ['mend', 1], says: 'Broken rooms mend by themselves, slowly', look: 'fern', color: 0x5ad1a5, about: 'Tear it in half and turn your back.' },
  { id: 'bolster', name: 'Bolster bush', wants: ['damp', 'dark'], gift: ['tough', 1], says: 'Rocks break one room fewer', look: 'moss', color: 0xc77fa8, about: 'So soft that mice have been seen paying to get in.' },
];

const TRADES = {
  stoker: { name: 'Stoker', gift: ['boiler', 1.2], says: 'Boilers +20%' },
  gardener: { name: 'Gardener', gift: ['grow', 1.2], says: 'Bean beds +20%' },
  cook: { name: 'Cook', gift: ['eat', 0.88], says: 'Everybody eats 12% less' },
  navvy: { name: 'Navvy', gift: ['arm', 1.12], says: 'The arm is 12% faster' },
  driver: { name: 'Driver', gift: ['traction', 0.93], says: 'Driving costs 7% less' },
  electrician: { name: 'Electrician', gift: ['solar', 1.15], says: 'Solar panels +15%' },
  plumber: { name: 'Plumber', gift: ['water', 1.15], says: 'Water made or gathered +15%' },
  dealer: { name: 'Scrap dealer', gift: ['scrap', 1.12], says: 'Scrap you pick up +12%' },
  fitter: { name: 'Fitter', gift: ['parts', 1.15], says: 'Parts you pick up +15%' },
  guard: { name: 'Guard', gift: ['stop', 0.5], says: 'Every stop costs half a minute less' },
  rigger: { name: 'Rigger', gift: ['wind', 1.2], says: 'Wind rotors +20%' },
};
const NAMES = ['Odile', 'Bram', 'Teasel', 'Marguerite', 'Cosmo', 'Ines', 'Hob', 'Wilhelmina', 'Pascoe', 'Juniper', 'Aurelio', 'Dot', 'Fenwick', 'Sabine', 'Tolly', 'Ngozi', 'Ivo', 'Clementine', 'Rafe', 'Hester', 'Yusuf', 'Linnet', 'Barnaby', 'Maeve', 'Otto', 'Priya', 'Gus', 'Tamsin', 'Emeka', 'Dilys', 'Lorcan', 'Beatrix', 'Kenji', 'Petra', 'Alban', 'Rosalind', 'Miro', 'Edda', 'Quill', 'Saffron'];

// Each option: what it says, the minutes it costs, what must be paid, what it gives, and what happens then.
// With `odds`, `lose` happens instead that share of the time. Amounts grow a little from region to region.
// `person`, `plant` and `print` (plans for a room) let the player pick one from a few.
const EVENTS = [
  // ---- depots ----
  { id: 'sleepers', kind: 'depot', title: 'Sleepers', text: 'A goods yard, forty wagons deep in salt. The doors are rusted shut. The walls, luckily, are rusted open.', options: [
    { say: 'Strip the nearest wagons', min: 4, give: { scrap: 16 }, then: 'You take the doors, the walls, and a sign saying PLEASE LEAVE AS FOUND.' },
    { say: 'Work through the whole yard', min: 8, give: { scrap: 26, parts: 3 }, then: 'It takes an age. Behind you the stars have come out, and they look interested.' }] },
  { id: 'crane', kind: 'depot', title: 'The Yard Crane', text: 'A crane has been holding the same crate over the same spot for sixty years. It looks tired.', options: [
    { say: 'Cut the cable', min: 3, odds: 0.35, give: { parts: 5 }, then: 'The crate lands well. Bearings, in grease, as good as new.', lose: { give: { scrap: 8 }, then: 'The crate lands badly. It used to be bearings.' } },
    { say: 'Winch it down properly', min: 6, give: { parts: 5, scrap: 6 }, then: 'It touches down like a feather. The crane creaks, and seems to stand up straighter.' }] },
  { id: 'coalstage', kind: 'depot', title: 'Coal Stage', text: 'Somebody has swept it. The heap is squared off and a shovel leans against it, handle towards you.', options: [
    { say: 'Load up', min: 4, give: { fuel: 24 }, then: 'You leave the shovel as you found it.' },
    { say: 'Load up, and take the shed as well', min: 6, give: { fuel: 22, scrap: 14 }, then: 'You leave the shovel. It has nothing to lean on now.' }] },
  { id: 'lostproperty', kind: 'depot', title: 'Lost Property', text: 'Four thousand umbrellas, a stuffed pike and a strongbox. The ledger ends: “Nobody in today. Nobody in today. Nobody.”', options: [
    { say: 'Take the umbrellas', min: 3, give: { scrap: 14 }, then: 'Good steel ribs. It has not rained since your grandmother’s time.' },
    { say: 'Open the strongbox', min: 5, give: { parts: 4, page: 1 }, then: 'Clockwork, spare fuses, and a folded page.' }] },
  { id: 'breaker', kind: 'depot', title: 'Breaker’s Row', text: 'Locomotives, nose to tail, waiting to be scrapped by people who never came to work.', options: [
    { say: 'Take the easy metal', min: 4, give: { scrap: 18 }, then: 'You pat the last one on the buffer. It seems only polite.' },
    { say: 'Swap 10 scrap for the good motors', min: 5, pay: { scrap: 10 }, give: { parts: 7 }, then: 'You wedge the frames up with your scrap and draw the motors out from below.' }] },
  { id: 'pumphouse', kind: 'depot', title: 'Pumping Station', text: 'Still running. No one has asked it to stop.', options: [
    { say: 'Fill the tanks', min: 3, give: { water: 36 }, then: 'Cold, clear, and with a faint taste of pennies.' },
    { say: 'Ask it to stop, and take the pump', min: 5, give: { parts: 4, scrap: 8, water: 12 }, then: 'The quiet afterwards is much bigger than the pump was.' }] },
  // ---- halts ----
  { id: 'bench', kind: 'halt', title: 'People on a Bench', text: 'They have a flask, a suitcase each and a timetable from another century. “There you are,” one says. “We said you would be along.”', options: [
    { say: 'Offer one of them a bunk', min: 3, give: { person: 1 }, then: 'The rest wave you off. They have decided to wait for the next one.' },
    { say: 'Trade a little water for news', min: 2, pay: { water: 8 }, give: { scrap: 10, page: 1 }, then: 'Most of the news is old. One page of it is very old.' }] },
  { id: 'choir', kind: 'halt', title: 'The Platform Choir', text: 'You hear them two miles off. They walk to stay in the evening and sing to stay in step, and they are a little flat on both counts.', options: [
    { say: 'Take on a singer', min: 3, give: { person: 1 }, then: 'The choir loses a voice. If anything, it helps.' },
    { say: 'Give them a lift to the next bend', min: 5, give: { food: 16, fuel: 8 }, then: 'They pay in turnips and harmony. You are glad of the turnips.' }] },
  { id: 'cyclist', kind: 'halt', title: 'The Cyclist', text: 'Someone is pedalling along the ballast beside you, very upright, towing a trailer. They have been overtaking the night like this for a month.', options: [
    { say: 'Haul them in, bicycle and all', min: 2, give: { person: 1, scrap: 5 }, then: 'They sleep for two days. Their legs keep going.' },
    { say: 'Buy what is in the trailer (12 food)', min: 2, pay: { food: 12 }, give: { parts: 6 }, then: 'Lamps, chains, brake blocks. A fair price for soup.' }] },
  { id: 'schoolroom', kind: 'halt', title: 'Lessons', text: 'A teacher is explaining noon to a class who do not believe it.', options: [
    { say: 'Invite somebody aboard', min: 3, give: { person: 1 }, then: 'They bring chalk, and opinions about your signs.' },
    { say: 'Tell the class about the day side', min: 4, give: { page: 1, food: 12 }, then: 'They do not believe you either, but they share their lunch.' }] },
  { id: 'wedding', kind: 'halt', title: 'A Wedding', text: 'They have been holding it at a walk, all afternoon, so as not to lose the light. The cake is on wheels.', options: [
    { say: 'Stay for the cake', min: 5, give: { food: 24 }, then: 'Three tiers. You leave the couple the top one.' },
    { say: 'Take a guest who has had enough', min: 3, give: { person: 1 }, then: 'They get on without looking back, still holding a fork.' }] },
  { id: 'twosignals', kind: 'halt', title: 'A Lamp, Waving', text: 'Somebody at a farm crossing is waving a lamp: the old signal for “stop, danger”. They are smiling, though.', options: [
    { say: 'Stop', min: 3, odds: 0.25, give: { person: 1, fuel: 8 }, then: '“I only know the one signal,” they say, and hand up a sack of coal.', lose: { give: { person: 1 }, hurt: 1, then: 'There was danger. You find it with the third car. They are very sorry, and good with their hands.' } },
    { say: 'Throw them a parcel and take theirs', min: 1, pay: { food: 6 }, give: { scrap: 14 }, then: 'It is a neat catch at both ends.' }] },
  // ---- wild gardens ----
  { id: 'glass', kind: 'garden', title: 'A Broken Glasshouse', text: 'The glass went long ago. What was inside has not noticed, or does not care.', options: [
    { say: 'Dig up a plant', min: 4, give: { plant: 1 }, then: 'You wrap the roots in your second-best coat.' },
    { say: 'Gather what can be eaten', min: 3, give: { food: 20 }, then: 'Something like a tomato. Something like a tomato’s big brother.' }] },
  { id: 'verge', kind: 'garden', title: 'The Verge', text: 'Every seed that ever blew out of a carriage window ended up here. It is standing room only.', options: [
    { say: 'Choose one', min: 4, give: { plant: 1 }, then: 'The others lean in to fill the gap before you have even stood up.' },
    { say: 'Choose one, and cut firewood', min: 6, give: { plant: 1, fuel: 14 }, then: 'You work quickly. It feels like being watched by salad.' }] },
  { id: 'monks', kind: 'garden', title: 'The Allotment Order', text: 'They carry their garden with them in barrows, a mile a day, singing to the marrows. Their vow is of punctuality.', options: [
    { say: 'Give 10 water for a cutting', min: 3, pay: { water: 10 }, give: { plant: 1 }, then: 'It comes with a card of instructions. The card is a hymn.' },
    { say: 'Help push for a while', min: 5, give: { plant: 1, food: 12 }, then: 'Blisters, a cutting and a bag of beans. You feel oddly forgiven.' }] },
  { id: 'embankment', kind: 'garden', title: 'Station in Bloom', text: '“BEST KEPT STATION, THIRD PLACE.” The gardens have since won, by some distance. You can no longer see the station.', options: [
    { say: 'Take a plant from the display', min: 4, give: { plant: 1 }, then: 'First place, in your view.' },
    { say: 'Look for the station', min: 5, odds: 0.4, give: { plant: 1, page: 1, scrap: 10 }, then: 'It is all still in there: ticket window, clock, and a page pinned up by the clock.', lose: { give: { scrap: 6 }, then: 'You find a hedge, a hedge, a drainpipe and a hedge.' } }] },
  { id: 'seedvault', kind: 'garden', title: 'Seed Vault', text: 'A steel door in a hillside. The keypad wants a password. Below it someone has scratched: “it is password”.', options: [
    { say: 'Go in', min: 5, give: { plant: 1, parts: 2 }, then: 'Drawers and drawers, all labelled. You take one that has already begun to sprout.' },
    { say: 'Take the door', min: 5, give: { scrap: 24 }, then: 'It is a very good door. The seeds blink in the light.' }] },
  // ---- works ----
  { id: 'drawing', kind: 'works', title: 'The Drawing Office', text: 'Plans in long flat drawers. Each is signed, dated, and marked NEVER BUILT in the same disappointed hand.', options: [
    { say: 'Study a set of plans', min: 4, give: { print: 1 }, then: 'You blow off the dust. Somebody would have been pleased.' },
    { say: 'Burn the rest for warmth', min: 4, give: { fuel: 20, scrap: 6 }, then: 'They burn blue, naturally.' }] },
  { id: 'inventor', kind: 'works', title: 'A Workshop with the Light On', text: 'An inventor lives here. They would like you to know that all of it works, and that most of it works on purpose.', options: [
    { say: 'Ask to see the plans', min: 4, give: { print: 1 }, then: 'You get the plans, and forty minutes on why they are misunderstood.' },
    { say: 'Test something for them', min: 3, odds: 0.45, give: { print: 1, parts: 3 }, then: 'It works. They look as surprised as you do.', lose: { give: { parts: 3 }, hurt: 1, then: 'It works, but in the wrong direction. They pay for the damage in cogs.' } }] },
  { id: 'model', kind: 'works', title: 'The Model Railway', text: 'A whole works, one-twelfth size, still running. Tiny carriages go round with tiny rooms you have never seen before.', options: [
    { say: 'Copy one of the rooms', min: 4, give: { print: 1 }, then: 'Multiply by twelve. How hard can it be?' },
    { say: 'Pocket the motors', min: 3, give: { parts: 5 }, then: 'The little trains coast to a stop. You do not look at the little people.' }] },
  { id: 'apprentice', kind: 'works', title: 'Apprentices', text: 'They have kept the works going for three generations without knowing what it is for. They would love to be told.', options: [
    { say: 'Show them, and take plans', min: 5, give: { print: 1, scrap: 10 }, then: '“Trains!” they say to each other. “It is for trains!”' },
    { say: 'Offer one a place', min: 3, give: { person: 1 }, then: 'They pack a hammer, a spare hammer and a photograph of a hammer.' }] },
  // ---- markets ----
  { id: 'caravan', kind: 'market', title: 'Evening Market', text: 'The stalls are on sledges, so the market can keep up with its own closing time.', options: [
    { say: 'Swap 14 scrap for parts', min: 2, pay: { scrap: 14 }, give: { parts: 6 }, then: 'Weighed, bitten and wrapped in newspaper.' },
    { say: 'Swap 14 fuel for food and water', min: 2, pay: { fuel: 14 }, give: { food: 16, water: 24 }, then: 'They throw in an onion. It is always an onion.' },
    { say: 'Swap 12 food for a plant', min: 3, pay: { food: 12 }, give: { plant: 1 }, then: '“It bites a little,” the trader says, once you have paid.' }] },
  { id: 'fuelman', kind: 'market', title: 'The Coal Baron', text: 'One man, one heap, one top hat. He calls it a cartel.', options: [
    { say: 'Buy 26 fuel for 4 parts', min: 2, pay: { parts: 4 }, give: { fuel: 26 }, then: 'He raises the hat. There is coal under it.' },
    { say: 'Buy 14 fuel for 10 scrap', min: 2, pay: { scrap: 10 }, give: { fuel: 14 }, then: '“A pleasure robbing you,” he says warmly.' }] },
  { id: 'library', kind: 'market', title: 'The Lending Library', text: 'It is a van on railway wheels. The fines are remarkable.', options: [
    { say: 'Swap 5 parts for a set of plans', min: 3, pay: { parts: 5 }, give: { print: 1 }, then: 'Due back in a fortnight, whatever that is.' },
    { say: 'Read by the window', min: 3, give: { page: 1, food: 6 }, then: 'There is tea, and a page someone used as a bookmark.' }] },
  { id: 'agency', kind: 'market', title: 'The Exchange', text: 'A row of people, each holding up a sign with what they can do. One sign just says “most things”.', options: [
    { say: 'Pay 8 parts for two sets of plans', min: 3, pay: { parts: 8 }, give: { print: 2 }, then: 'You shake hands on it, and then with everyone else, to be safe.' },
    { say: 'Hire someone for 8 food', min: 2, pay: { food: 8 }, give: { person: 1 }, then: 'They fold up the sign and keep it. You never know.' }] },
  // ---- signal boxes ----
  { id: 'lever', kind: 'signal', title: 'Lever Frame', text: 'Sixty levers, polished with use. A cloth hangs from lever nineteen. It is still damp.', options: [
    { say: 'Read the log book', min: 2, give: { page: 1 }, then: 'You tear out one page and put the cloth back on the right lever.' },
    { say: 'Search the lockers', min: 4, give: { page: 1, parts: 3, fuel: 8 }, then: 'Sandwiches, turned to stone. Spares, turned to use.' }] },
  { id: 'telegraph', kind: 'signal', title: 'The Telegraph', text: 'It is ticking. Somebody, somewhere, is sending the same message, again and again.', options: [
    { say: 'Write it down', min: 3, give: { page: 1, power: 20 }, then: 'You copy it out, and borrow some charge from the line it came along.' },
    { say: 'Answer it', min: 3, odds: 0.5, give: { person: 1 }, then: '“STAY THERE,” it says. A minute later someone comes running up the line.', lose: { give: { page: 1 }, then: 'The ticking stops. Then, slowly: “WHO IS THIS.” You leave with the page.' } }] },
  { id: 'clockroom', kind: 'signal', title: 'The Clock Room', text: 'Clocks for every station on the line. All of them say six. All of them are right.', options: [
    { say: 'Take the page behind the biggest', min: 2, give: { page: 1 }, then: 'It has been folded small to stop the clock rattling. The clock rattles.' },
    { say: 'Take the clocks', min: 5, give: { parts: 6, page: 1 }, then: 'You get used to the ticking. You never get used to it all stopping at once.' }] },
  { id: 'fogman', kind: 'signal', title: 'The Fogman', text: 'He sits by his brazier with a flag, in case of fog. There has been no fog. He is not going to be caught out.', options: [
    { say: 'Share your supper (8 food)', min: 2, pay: { food: 8 }, give: { page: 1, fuel: 22 }, then: 'He gives you half his coal and a page he has been using to light it.' },
    { say: 'Ask what he has seen', min: 2, give: { page: 1 }, then: '“No fog,” he says, with deep satisfaction.' }] },
  // ---- unlisted ----
  { id: 'othertrain', kind: 'odd', title: 'The Other Train', text: 'It is coming the other way, on the other line, lit up from end to end. There is nobody on it at all. It slows down as you do.', options: [
    { say: 'Step across', min: 5, odds: 0.3, give: { parts: 5, food: 14, page: 1 }, then: 'Tables laid, soup still warm. You take what you can carry. The doors wait politely until you are off.', lose: { give: { parts: 2 }, late: 4, then: 'The doors close. It takes you four minutes to persuade them.' } },
    { say: 'Dip your lamps and pass', min: 0, give: { power: 25 }, then: 'It dips its lamps too. Every battery on your train is suddenly fuller.' }] },
  { id: 'whale', kind: 'odd', title: 'Whale', text: 'The bones cross the line like the arches of a station. Something has built nests in the ceiling.', options: [
    { say: 'Collect eggs and driftwood', min: 4, give: { food: 16, fuel: 14 }, then: 'The birds watch you with one eye each.' },
    { say: 'Look at what grows in the ribs', min: 4, give: { plant: 1 }, then: 'A little garden, exactly where the heart was.' }] },
  { id: 'duel', kind: 'odd', title: 'Right of Way', text: 'A hand-pumped trolley is on your line. Its crew of two have the look of people who are in the right.', options: [
    { say: 'Back up and let them by', min: 6, give: { parts: 5, scrap: 10 }, then: 'They are so astonished that they give you their cargo.' },
    { say: 'Race them to the next loop', min: 1, odds: 0.5, give: { scrap: 18 }, then: 'You win. They pay up, furious, and ask for another go.', lose: { hurt: 1, then: 'They win. They have not stopped waving since, and you have lost a wall.' } }] },
  { id: 'vending', kind: 'odd', title: 'The Vending Machine', text: 'It stands alone on the plain, humming. It is lit. It takes anything.', options: [
    { say: 'Put in 6 scrap', min: 1, pay: { scrap: 6 }, odds: 0.35, give: { food: 20, water: 14 }, then: 'It thinks, clunks, and gives you eleven tins of peaches.', lose: { give: { water: 6 }, then: 'It thinks, clunks, and gives you a wet clunk.' } },
    { say: 'Take the whole machine', min: 5, give: { scrap: 12, parts: 4 }, then: 'It hums all the way down the corridor. Then it stops, and you rather miss it.' }] },
  { id: 'nightpost', kind: 'odd', title: 'Someone in the Dark', text: 'Behind you, just inside the night, there is a light. It is keeping pace.', options: [
    { say: 'Wait for it', min: 7, give: { person: 1, print: 1 }, then: 'A walker, frost to the eyebrows, with a tube of drawings under one arm. “Is it always this bright?” they ask.' },
    { say: 'Leave a lamp on the line', min: 1, pay: { fuel: 4 }, give: { page: 1 }, then: 'At the next halt there is a page nailed up, addressed to you.' }] },
  { id: 'museum', kind: 'odd', title: 'Museum of the Sea', text: 'It was built on the shore to celebrate it. The shore left. The museum is doing its best.', options: [
    { say: 'Empty the aquarium', min: 3, give: { water: 34 }, then: 'One crab, still in residence, supervises.' },
    { say: 'Take the diving gear', min: 4, give: { parts: 5, scrap: 8 }, then: 'Brass, rubber and glass. The gift shop you leave alone. You are not animals.' }] },
  // ---- junctions, one at the end of each of the first four regions ----
  { id: 'town0', kind: 'town', title: 'Low Water Junction', text: 'The last harbour, with ships leaning on it. They know about the night here. They have already packed.', options: [
    { say: 'Trade for plans', min: 4, give: { print: 1, food: 8 }, then: 'The harbour master stamps them, twice, out of habit.' },
    { say: 'Take on a passenger', min: 3, give: { person: 1, water: 14 }, then: 'They have a sea-chest and no sea.' },
    { say: 'Load supplies', min: 3, give: { scrap: 16, fuel: 14 }, then: 'Anchor chain, mostly. It will do.' }] },
  { id: 'town1', kind: 'town', title: 'Windfall Junction', text: 'Everybody here is on a ladder. The harvest does not wait for you to finish your sentence.', options: [
    { say: 'Trade for plans', min: 4, give: { print: 1, fuel: 10 }, then: 'Paid for in ladders held.' },
    { say: 'Take on a passenger', min: 3, give: { person: 1, food: 14 }, then: 'They come down off the ladder, look at the ground, and get straight on.' },
    { say: 'Ask for a plant', min: 4, give: { plant: 1, water: 12 }, then: '“That one? Nobody has ever wanted that one,” they say, delighted.' }] },
  { id: 'town2', kind: 'town', title: 'Great Works Junction', text: 'Eleven platforms. One lamp lit. Under it, a queue, because someone started one.', options: [
    { say: 'Trade for two sets of plans', min: 5, give: { print: 2 }, then: 'The clerk finds them at once. He has had a long time to do the filing.' },
    { say: 'Take on a passenger', min: 3, give: { person: 1, scrap: 14 }, then: 'The front of the queue turns out to be somebody.' },
    { say: 'Load parts', min: 3, give: { parts: 9 }, then: 'New, in boxes, with the invoices. You sign for them.' }] },
  { id: 'town3', kind: 'town', title: 'Far Shore Junction', text: 'The line comes up out of the water here, and the hills begin. They hand round hot bricks for your pockets.', options: [
    { say: 'Trade for plans', min: 4, give: { print: 1, parts: 4 }, then: '“You will want that up there,” they say. They do not say why.' },
    { say: 'Take on a passenger', min: 3, give: { person: 1, food: 16 }, then: 'They have seen the hills before. They bring four hats.' },
    { say: 'Load for the climb', min: 4, give: { fuel: 26, food: 14 }, then: 'Every corner is full of coal. So is the soup.' }] },
];

// Found one at a time, in order, and kept for ever.
const PAGES = [
  ['A notice, printed', 'From Monday the 14th, noon will last two minutes longer. Passengers need take no action.'],
  ['A letter to a newspaper', 'Sir, my sundial and my watch no longer agree. I have written to the makers of both. The maker of the watch was civil.'],
  ['A school exercise book', 'The Earth has got slower because it is tired. My father says it is because of the tides and the companies. I got six out of ten.'],
  ['Minutes of a meeting', 'Resolved: that the day is now thirty hours, that staff be paid for twenty-four of them, and that this not be discussed on platforms.'],
  ['A recipe card', 'Leave to rise overnight. Someone has crossed out “overnight” and written “do not”.'],
  ['A telegram', 'HAVE SOLD HOUSE STOP BOUGHT TICKET WEST STOP SUNSET LASTED ALL SUPPER STOP IT WAS LOVELY STOP COME'],
  ['An engineer’s pocket book', 'Walking pace at the 80th parallel. A slow train at the 60th. At the equator you would need to fly, and nobody can say for how long. So: rails, and north by west, and do not stop.'],
  ['A timetable, foreword', 'The Evening Service calls at all stations, once. It cannot call twice, for by then they will be somewhere else, in the sense of being dark.'],
  ['A company memorandum', 'We are asked how many lines to build. Build all of them. We do not know which way people will have to run.'],
  ['On the back of a ticket', 'He said he would catch the next one. I have the seat with my coat on it. I have had it like that for a year.'],
  ['A surveyor’s report', 'Beyond the Shoulder the needle wanders and so does the sun, round and round the hills at the height of a door handle. It does not set. I put my pack down. I had not put it down in nine weeks.'],
  ['The same report, later', 'Told the men. One of them took his boots off. We have marked the place on the plan as a station, since the form has no box for anything else.'],
  ['A child’s drawing', 'A train, a house, a sun. The house has no wheels. An adult has written underneath: “Imagined?”'],
  ['A form, never sent', 'Name of station: Standstill. Trains per day: one. Reason for stopping: '],
  ['The log of an earlier train', 'Lost the garden car at the Mile and four good people at the Shoulder. If you are reading this you have come further than we planned for. Bring seeds. There is soil, and time.'],
  ['The last page', 'You asked how we will know we have arrived. The kettle will boil and nobody will look out of the window. That is how.'],
];

const HOMES = [
  [0, 'a lamp in a window', 'It is not much. It is not moving, either.'],
  [130, 'a camp', 'Somebody has already put up a washing line.'],
  [170, 'a village', 'There is talk of a pub. There is more talk than pub.'],
  [205, 'a town', 'It has a bandstand, a feud and a very good bakery.'],
  [245, 'a garden city', 'Children who have never been on a train ask what the rails are for.'],
];
