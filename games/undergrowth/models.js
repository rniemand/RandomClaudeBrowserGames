// Which models of the shared library Undergrowth uses. They live in shared/assets/: change or add them there.
const makeBeetle = () => Assets.make('shell-beetle', 0x3fae62, 0x2a8450);
const makeHat = id => Assets.object(({ cap: 'beetle-hat-cap', lily: 'beetle-hat-lily', scarf: 'beetle-hat-scarf', crown: 'beetle-hat-crown' })[id]);
const makeLadybird = () => Assets.make('lost-ladybird');
const makeLamp = () => Assets.make('storm-lamp');
// The neighbours: how to make one, its size, and which way it looks. 1 is a little to the right.
const NEIGHBOURS = {
  mother: [() => Assets.make('mother-ladybird'), 1, -0.5], snail: [() => ({ group: Assets.object('garden-snail') }), 0.75, -0.9], ant: [() => Assets.make('busy-ant'), 1.1, -0.7], gnome: [() => ({ group: Assets.object('giant-gnome') }), 1.1, 0.35],
  spider: [() => Assets.make('sock-spider'), 1.1, -0.6], moth: [() => Assets.make('lamp-moth'), 1.25, 0.35], toad: [() => Assets.make('pond-toad'), 1.05, -0.5], bee: [() => { const group = new THREE.Group(), body = Assets.object('bee'), wings = Assets.object('bee-wings'); group.add(body, wings); return { group, wings }; }, 2, -0.6],
  mole: [() => ({ group: Assets.object('helmet-mole') }), 1.2, -0.7], worm: [() => Assets.make('earth-worm'), 1.15, 0.5],
};
const makeThing = id => Assets.object(({ cap: 'beetle-hat-cap', lens: 'storm-lens', scarf: 'beetle-hat-scarf' })[id]);
const makeLedge = (look, w) => (look === 'pad' ? Assets.object('storm-pad', w, w > 2) : look === 'shelf' ? Assets.object('storm-shelf', w) : look === 'root' ? Assets.object('storm-root', w) : look === 'basket' ? Assets.object('storm-basket', w) : Assets.object('storm-leaf', w));
// What stands about, by hand: model, x, y, how far back, size, turn.
const PROPS = [
  ['storm-house', 64, 50, -3.1, 1.25, 0], ['giant-daisy', 51, 50, -4.6, 1.15, 0], ['giant-violet', 58, 50, -6, 1.5, 0.4], ['giant-tulip', 73, 50, -5.5, 1.4, 0], ['giant-daisies', 80, 50, -5, 1.5, 0.8], ['giant-toadstool', 87, 50, -5.4, 1.3, 0], ['giant-wild-daisies', 44, 50, -4.8, 1.2, 0.3], ['giant-bud', 70, 52, -3, 1.2, 0],
  ['garden-stones', 40.5, 50, -3.2, 0.7, 0], ['giant-tulip', 48, 50, -8, 2, 0], ['giant-daisy', 76, 50, -9, 1.9, 0.3], ['giant-violet', 84, 50, -9, 1.8, 0], ['storm-fern', 56, 50, -2.7, 1, 0], ['storm-fern', 82, 50, -2.8, 1.1, 1], ['giant-grass', 62, 50, -6, 1.3, 0], ['giant-grass', 90, 50, -5, 1.4, 0], ['giant-pumpkin', 106, 50, -6.5, 1.9, 0],
  ['storm-fern', 105.5, 50, -3, 1, 0], ['giant-grass', 110, 47.5, -4.5, 1.5, 0], ['giant-grass', 123, 46, -5, 1.9, 1], ['giant-grass', 136, 46, -6, 2.1, 2], ['giant-grass', 150, 47, -5, 1.7, 0],
  ['storm-fern', 12, 75, -2.6, 0.9, 0], ['storm-fern', 33, 75, -2.7, 1, 2], ['giant-toadstool', 7, 75, -2.2, 0.5, 0],
  ['giant-tomato-pot', 156, 50, -1.9, 0.85, 0], ['giant-tomato-pot', 170, 69, -1.6, 0.6, 1], ['storm-heater', 162.5, 50, -0.6, 1, 0], ['storm-heater', 185, 50, -0.9, 0.75, 0], ['storm-heater', 194.5, 50, -0.6, 1, 0], ['storm-heater', 206.5, 50, -0.6, 1, 0], ['giant-tulip', 181.3, 61, -1.9, 0.6, 0], ['storm-fern', 177.5, 61, -1.6, 0.8, 1], ['giant-lettuce', 198, 50, -1.9, 0.8, 0], ['giant-carrot', 172.5, 50, -2, 0.7, 0], ['giant-wild-daisies', 211, 50, -2, 0.7, 0],
  ['storm-glow-shrooms', 67, 36, -1.4, 1.1, 0], ['storm-glow-shrooms', 81, 36, -1.5, 1, 0], ['storm-glow-shrooms', 54, 26, -1.7, 1.2, 0], ['storm-glow-shrooms', 45, 33, -1.6, 0.9, 0], ['storm-glow-shrooms', 58, 16, -1.6, 1.3, 0], ['storm-glow-shrooms', 76, 16, -1.6, 1.1, 0], ['storm-glow-shrooms', 35, 32, -1.5, 1, 0], ['storm-glow-shrooms', 13, 42, -1.5, 1, 0], ['storm-glow-shrooms', 84, 27, -1.5, 0.7, 0], ['storm-glow-shrooms', 47.6, 46, -1.5, 0.5, 0],
  ['storm-crystals', 198, 30, -1.6, 1.4, 0], ['storm-crystals', 211, 30, -1.5, 1.7, 0], ['storm-crystals', 188.5, 30, -1.6, 1.1, 0], ['storm-crystals', 173.8, 24, -1.6, 1, 0], ['storm-crystals', 142, 18, -1.6, 1.6, 0], ['storm-crystals', 131.5, 18, -1.6, 1.2, 0], ['storm-crystals', 152, 38, -1.5, 1.2, 0], ['storm-crystals', 118, 18, -1.6, 1, 0], ['storm-crystals', 114.5, 10, -1.6, 1.3, 0], ['storm-crystals', 62, 8, -1.5, 1.1, 0], ['storm-crystals', 77.5, 10, -1.5, 0.8, 0],
  ['storm-buried', 208, 31, -2.3, 0.9, 0.3, 'marble'], ['storm-buried', 177.5, 25, -2.3, 1.2, 0.2, 'ammonite'], ['storm-buried', 148, 17.1, -2.3, 1.7, -0.4, 'robot'], ['storm-buried', 109, 10, -2.3, 1.4, 0.5, 'key'], ['storm-buried', 68, 8, -2.4, 0.8, 1.35, 'bone'], ['storm-buried', 60, 26, -2.4, 1, 0.3, 'spoon'],
];
const PROP_LOOKS = { 'storm-glow-shrooms': i => [i % 3 ? 0x6fd8ff : 0xff9be0, i], 'storm-crystals': i => [i % 2 ? 0xffb84a : 0xb18aff, i], 'storm-fern': i => [i], 'giant-bush': () => [0x4fa045] };
// Ids written out, so that the link tool finds them: Assets.object needs 'storm-house' 'giant-daisy' 'giant-violet' 'giant-tulip' 'giant-daisies' 'giant-toadstool' 'giant-wild-daisies' 'giant-bud' 'garden-stones' 'storm-fern' 'giant-grass' 'giant-pumpkin' 'giant-tomato-pot' 'storm-heater' 'giant-lettuce' 'giant-carrot' 'storm-glow-shrooms' 'storm-crystals' 'storm-buried'
const makeProp = (id, i, more) => Assets.object(id, ...(more ? [more] : PROP_LOOKS[id]?.(i) ?? []));
const makeCap = () => Assets.object('storm-cap');
const makeThorns = (w, seed, warm) => (warm ? Assets.object('storm-cactus', w, seed) : Assets.object('storm-thorns', w, seed));
const makeBulrush = () => Assets.object('storm-bulrush');
const makeSunflower = () => Assets.object('storm-sunflower');
