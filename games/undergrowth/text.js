// Every word that somebody in Undergrowth says, and the cards for new skills. Needs map.js and sim.js.
const NAMES = { mother: 'Mrs. Seven', snail: 'Hurry', ant: 'Number 412', gnome: 'The gnome', spider: 'Netty', moth: 'Dusty', toad: 'Bert', bee: 'Bea', mole: 'Digby', worm: 'Wendell' };
// What each says now: lines that follow each other. Short ones, as children read them on the way.
const TALK = {
  mother: s => {
    const n = LOST.length - s.lost.size;
    if (!n) return ['All thirty of you! I counted twice.', 'You are the best beetle in the whole garden.'];
    if (s.lost.size === 0) return ['Oh, little beetle! The storm blew my children all over the garden.', 'There are thirty of them. Will you send them home?', 'And nobody has seen the sun since. It must be stuck up there.'];
    return [`${plural(s.lost.size, 'child', 'children')} home! ${n === 1 ? 'Only one' : n} still out there.`, s.sun ? 'With the sun out, your map shows where they are.' : 'They call when you come near. Listen!'];
  },
  snail: s => (s.given.has('cap') ? ['My cap! Now I can really get going.', 'I made one for you as well. Look under Shells and hats.'] : s.things.has('cap') ? ['Is that… my cap?'] : !s.skills.climb ? ['I am Hurry. I am on my way to lunch. Since Tuesday.', 'See that hole? Netty lives down there. She knits boots that stick to walls.', 'The wind blew my acorn cap down there too.'] : ['Nice boots! I only have the one foot.', 'My acorn cap is still down there, between the thorns.']),
  ant: s => (!s.skills.climb ? ['Number 412, reporting! Jump on a red cap and up you go.', 'I am carrying this to the nest. The nest blew away. I am still carrying it.'] : s.sun ? ['Sunshine! Permission to put the cake down?', 'Permission granted. Thank you, me.'] : ['Under that blue pot there is soft soil in the floor.', 'Somebody who could dig would get right up to the sunflower.']),
  gnome: s => (s.sun ? ['…', 'Lovely day.'] : ['…', '…', 'I do not talk.']),
  spider: s => (!s.skills.glide ? ['Sticky boots, all six! Push against a wall, and up you go.', 'They slip on glass, on wet bark and on shiny pots.', 'Do try the old stump, left of your home. Dusty lives on top.'] : ['How do the boots fit?', 'I am on my next sock. I always have another leg to do.']),
  moth: s => (!s.skills.dig ? ['Wet wings? Mine too. Come and dry them at my lamp.', 'There! Jump off something high and keep holding jump.', 'Warm air lifts you. There is plenty of it in the greenhouse, far across the pond.'] : ['You fly nearly as well as I do.', 'I never fly into lamps. I greet them.']),
  toad: s => (s.given.has('lens') ? ['Ah! So that is what flies look like.', 'Here, have a water lily. It suits you better than me.'] : s.things.has('lens') ? ['What have you got there? I cannot see it!'] : ['Who is there? I lost my reading glass.', 'The wind took it into the greenhouse. I have been reading the same page all day.', ...(s.skills.glide ? [] : ['The pond is wide. Climb the tall reeds, if you can. But to get across you need wings.'])]),
  bee: s => (s.sun ? ['Sun! Flowers! Bzzz!'] : ['I keep bumping into the sky. It is very hard here.', 'Oh! It has a hole in it. I knew that.', 'Digby is at the far end. He came up through the floor, and everybody is cross.']),
  mole: s => (!s.sun ? ['Hello! Is this the beach?', 'No? Then I do not need my spare claws. You have them!', 'Dig in where the soil is soft. My halls start right here.', 'They come out close to the big blue pot, with the sunflower in it.'] : ['So that is the sun. Nice. Very bright.', 'I think I will go back down.']),
  worm: s => (s.given.has('scarf') ? ['Warm from top to… well, to the other top.', 'I knitted one for you. It is much shorter.'] : s.things.has('scarf') ? ['Brr. Is that what I think it is?'] : ['I am Wendell. This is my front end. I think.', 'My red scarf blew away. It was last seen on a big leaf, beside the blue pot.', 'Go left from here. It is a long way, but there are lamps.']),
};
// A card for each new skill. `touch` and `keys` say how to do it.
const SKILL_CARDS = {
  climb: { title: 'Sticky boots!', who: 'spider', say: 'Netty knitted them for all six feet.', touch: 'Push the stick against a wall to climb it. Press Jump to let go.', keys: 'Push against a wall to climb it. Jump to let go.', more: 'They slip on anything wet or shiny.' },
  glide: { title: 'Dry wings!', who: 'moth', say: "Dusty's lamp did them good.", touch: 'Jump, and keep holding Jump to fly.', keys: 'Jump, and keep holding jump to fly.', more: 'Warm air, full of little sparks, lifts you up.' },
  dig: { title: 'Digging claws!', who: 'mole', say: 'Digby had a spare pair.', touch: 'Push into soft soil to dig. You can go any way you like in it.', keys: 'Push into soft soil to dig, and go any way you like in it.', more: 'Soft soil is the crumbly kind with little white stones.' },
};
const GOALS = {
  climb: 'Find Netty the spider. She lives deep down in the roots, below the hole next to Hurry the snail.',
  glide: 'Climb the old stump, left of your home. Dusty the moth lives on top.',
  dig: 'Fly across the pond and into the greenhouse. Digby the mole is at the far end.',
  sun: 'Dig up into the big blue pot, and climb the sunflower to the very top.',
  rest: 'The sun is out! Your map shows everybody who is still lost.',
  done: 'Everybody is home. The garden is all yours.',
};
const THING_NAMES = { cap: "Hurry's acorn cap", lens: "Bert's reading glass", scarf: "Wendell's red scarf" };
const needsText = ({ lost, dew }) => (lost ? `${lost} ladybirds` : dew ? `${dew} drops of dew` : '');
