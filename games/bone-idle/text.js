// The bones, what they do to a name, and what the Professor writes when he spots them. No rules in here.

// The first four are known from the start. The next four turn up further down.
// `pre` and `end` make up the name of a beast. `odd` ones were never alive.
const KINDS_OF_BONE = {
  duck: { name: 'Duck', pre: 'Quacko', mid: 'waddlo', end: 'mallardus' },
  cow: { name: 'Cow', pre: 'Moo', mid: 'trundlo', end: 'swishodon' },
  fish: { name: 'Fish', pre: 'Haddo', mid: 'flappo', end: 'codsaurus' },
  kitchen: { name: 'Kitchen', pre: 'Teapoto', mid: 'forko', end: 'ladlodon', odd: true },
  lizard: { name: 'Lizard', pre: 'Bitey', mid: 'clawdo', end: 'whipsaurus' },
  bat: { name: 'Bat', pre: 'Squeako', mid: 'flitto', end: 'danglops' },
  bicycle: { name: 'Bicycle', pre: 'Tringo', mid: 'wheelo', end: 'chainosaurus', odd: true },
  mammoth: { name: 'Mammoth', pre: 'Tusko', mid: 'stompo', end: 'rumpodon' },
};
const PARTS = { head: 'head', limb: 'limb', tail: 'tail' };

// What each bone is called on its card.
const BONES = {
  duck: { head: 'Duck head', limb: 'Webbed foot', tail: 'Duck tail' },
  cow: { head: 'Cow head', limb: 'Hoof', tail: 'Cow tail' },
  fish: { head: 'Fish head', limb: 'Fin', tail: 'Fish tail' },
  kitchen: { head: 'Teapot', limb: 'Fork', tail: 'Ladle' },
  lizard: { head: 'Big jaw', limb: 'Claw', tail: 'Long tail' },
  bat: { head: 'Bat head', limb: 'Wing', tail: 'Bat tail' },
  bicycle: { head: 'Handlebars', limb: 'Wheel', tail: 'Bicycle chain' },
  mammoth: { head: 'Tusks', limb: 'Huge leg', tail: 'Rump' },
};

// The bone that gives a beast away. All of them can be collected.
const OBJECTIONS = {
  'duck head': 'Sir, it is a duck. I have fed this duck.',
  'duck limb': 'The foot is webbed. The rest of it lives up a mountain. Explain.',
  'duck tail': 'I pulled the tail and it quacked. That was you.',
  'cow head': 'It is chewing. Skeletons do not chew. Please check on your cow.',
  'cow limb': 'This hoof has a shoe on it. A left shoe. A brogue.',
  'cow tail': 'You say it swatted “prehistoric flies the size of doors”. Produce a fly.',
  'fish head': 'I could not help noticing the slice of lemon.',
  'fish limb': 'It has fins, and you found it in a tree?',
  'fish tail': 'Still damp.',
  'kitchen head': 'The skull is a teapot. It was warm. I had some.',
  'kitchen limb': 'I count four toes, all of them stainless steel.',
  'kitchen tail': 'There is soup on the tail. There is soup on my sleeve.',
  'lizard head': 'The teeth are lovely. They are also piano keys.',
  'lizard limb': 'A terrible claw, I agree. It says “garden centre” on the back.',
  'lizard tail': 'The tail goes out of the window and round the building. My cab is parked on it.',
  'bat head': 'The label says “sabre-toothed”. The bat looked as surprised as I was.',
  'bat limb': 'With wings that size it could fly for a second, straight down.',
  'bat tail': 'You have hung it the right way up. Bats everywhere are laughing.',
  'bicycle head': 'When I leaned in for a closer look, it rang.',
  'bicycle limb': 'Nature never invented the wheel. She certainly never invented the puncture kit.',
  'bicycle tail': 'I have oil on my good trousers, and a question.',
  'mammoth head': 'Those are not tusks. Those are two bananas and a lot of confidence.',
  'mammoth limb': 'The leg has an umbrella in it. It is an umbrella stand.',
  'mammoth tail': 'I have looked at this end for an hour. It is also the front end of something.',
};

const TIMES = ['', '', 'Bi', 'Tri', 'Quadri', 'Quinti', 'Sexy', 'Septi', 'Octo', 'Nona', 'Deca', 'Undeca', 'Dodeca'];
// "Bi-quacko-forko-codsaurus": how many heads, whose head, whose limbs, whose tail.
function beastName(bones) {
  const first = part => bones.map(b => b.split(' ')).find(b => b[1] === part)?.[0];
  const heads = bones.filter(b => b.endsWith('head')).length;
  const [head, limb, tail] = [first('head'), first('limb'), first('tail')];
  const name = `${TIMES[heads]}${head ? KINDS_OF_BONE[head].pre : 'Acephalo'}${limb ? KINDS_OF_BONE[limb].mid : ''}${tail ? KINDS_OF_BONE[tail].end : 'stumpus'}`.toLowerCase();
  return name[0].toUpperCase() + name.slice(1);
}

const REVIEWS = [
  'The Professor was charmed. He bought a pencil.', 'The Professor says it changed his mind about ducks.', 'The Professor asked to hold a rib. It went well.',
  'The Professor wept, then took the wrong hat.', 'The Professor will tell the others. All three of them.', 'The Professor nodded for eleven minutes.',
];
const SCANDALS = [
  'He read the sign out loud, slowly, twice.', 'He asked what it ate. Three guides gave three answers.', 'He found the glue. He found the price of the glue.', 'He measured it. Nobody had thought he would measure it.',
];
// What visitors say in the gallery.
const VISITORS = [
  'Which end does it eat with?', 'My uncle walks like that.', 'It’s smaller than on the poster.', 'Mum, it’s got our teapot.', 'So that’s where my bicycle went.', 'Is there a café?', 'I’d have kept it as a pet.',
  'You can tell it was shy.', 'Did it really invent the bus?', 'I liked the gift shop.', 'It’s looking at me. With what, I don’t know.', 'They don’t build them like that any more.', 'He would have loved this. He’s in the café.', 'How did it do stairs?',
];
