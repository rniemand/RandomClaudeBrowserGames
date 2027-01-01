// The rules of Snow Problem. No page, drawing or sound. Everything to balance is in the tables below and the getters of Sim.
// Distances are in metres, -z is away from where a job starts. An amount of snow is in square metres of a normal layer.

// What clears the snow. `w` is the blade, `speed` in metres a second, `cap` how much it holds, `range` how far it throws,
// `ahead` how far the blade is in front of the middle, `r` keeps the middle off cars and posts, `turn` in radians a second.
// Each place has the machine with the same number.
const MACHINES = [
  { id: 'shovel', name: 'Little shovel', w: 0.55, speed: 2, cap: 1.5, range: 1.5, ahead: 0.95, r: 0.22, turn: 2.5, text: 'Yours since you were four.' },
  { id: 'scoop', name: 'Push scoop', w: 0.85, speed: 2.4, cap: 3.6, range: 2.6, ahead: 1.05, r: 0.28, turn: 2.3, text: 'Push it like a shopping cart.' },
  { id: 'blower', name: 'Snow blower', w: 1.25, speed: 2.9, cap: 8, range: 4, ahead: 1.35, r: 0.32, turn: 2.1, text: 'Eats snow, spits it far away.' },
  { id: 'tractor', name: 'Garden tractor', w: 1.8, speed: 4, cap: 20, range: 5.5, ahead: 1.9, r: 0.6, turn: 1.8, text: 'Grandpa says you may drive it.' },
  { id: 'pickup', name: 'Pickup with a plow', w: 3, speed: 6, cap: 62, range: 8, ahead: 3.6, r: 1, turn: 1.5, text: 'Heated seats!' },
  { id: 'plow', name: 'Town plow', w: 4.2, speed: 8, cap: 130, range: 11, ahead: 4.9, r: 1.4, turn: 1.35, text: 'Orange light on the roof. Beep, beep.' },
  { id: 'loader', name: 'Giant loader', w: 6.5, speed: 9, cap: 300, range: 16, ahead: 5.2, r: 1.9, turn: 1.3, text: 'The wheels are taller than your mom.' },
  { id: 'highway', name: 'Highway plow', w: 9, speed: 14, cap: 720, range: 20, ahead: 6.4, r: 2, turn: 1.1, text: 'With an extra wing on the side.' },
  { id: 'runway', name: 'Runway blower', w: 15, speed: 20, cap: 1900, range: 32, ahead: 8, r: 2.6, turn: 0.95, text: 'Airports really have these.' },
  { id: 'jet', name: 'Jet plow', w: 20, speed: 24, cap: 3200, range: 40, ahead: 9, r: 3, turn: 0.9, text: 'Somebody put a jet engine on a plow.' },
];

// ---- where the snow is ----
// `area` is what must be cleared, `holes` are left out of it and take snow like any snowbank.
// `things` stand in the way: [what, x, z, turn]. THINGS says how big they are. `marks` are painted on the ground: [x, z, w, d, colour, turn].
// `ease` gives more time where the shape is awkward. `ice` is patches under the snow: [x, z, r]. `ridge` is what the town plow leaves behind: [x, z, w, d].
const box = (x, z, w, d, turn = 0) => ({ x, z, w, d, turn });
const disc = (x, z, r) => ({ x, z, r });
const way = (points, w) => ({ points, w });
const line = (n, make) => Array.from({ length: n }, (_, i) => make(i));
const WHITE = 0xe9e9e4, YELLOW = 0xd9a520;
// Dashes along z, from a to b.
const dashes = (x, a, b, long, w = 0.14, color = WHITE) => line(Math.floor((b - a) / (long * 2.5)), i => [x, a + long * (1.25 + i * 2.5), w, long, color]);
// Parking places: n of them from x on, each `step` wide.
const bays = (x, z, n, step, d) => line(n + 1, i => [x + i * step, z, 0.14, d, WHITE]);
const runwayMarks = (z1, z2, w) => [...dashes(0, z1 + 60, z2 - 60, 24, 1.2), ...[z1 + 22, z2 - 22].flatMap(z => line(8, i => [(i - 3.5) * w / 10 + Math.sign(i - 3.5) * 1.5, z, 2, 26, WHITE])), ...[z1 + 90, z2 - 90].flatMap(z => [-9, 9].map(x => [x, z, 6, 30, WHITE])), ...[-1, 1].map(s => [s * (w / 2 - 1.5), (z1 + z2) / 2, 0.9, z2 - z1, WHITE])];

const THINGS = {
  car: { w: 1.9, d: 4.4 }, bus: { w: 2.6, d: 11 }, plane: { w: 5, d: 34 }, post: { r: 0.18 }, lamp: { r: 0.3 }, hydrant: { r: 0.24 }, mailbox: { r: 0.25 },
  pot: { r: 0.28 }, hoop: { r: 0.22 }, bench: { w: 1.8, d: 0.6 }, booth: { w: 2.4, d: 9 }, tree: { r: 0.9 }, snowman: { r: 0.5 }, present: { w: 7, d: 7 }, cane: { r: 1 },
};

// `pay` is what the snow of a job is worth, before bonuses. `depth` is how high the snow lies, in metres.
const PLACES = [
  { id: 'path', name: 'Front walkways', pay: 20, depth: 0.2, jobs: [
    { name: 'Your own front walk', ease: 1.2, text: 'Mom says it needs doing before school.', area: [way([[0, 4.6], [0, -4.6]], 1.8)], start: [0, 4.2, 0] },
    { name: 'The wiggly walk next door', ease: 1.25, text: 'Mind the flower pots.', area: [way([[-1.6, 6.5], [-1.6, 2.5], [1.6, -1.5], [1.6, -6]], 1.9)], things: [['pot', -0.95, 1.1, 0], ['pot', 0.9, -2.8, 0]], start: [-1.6, 6, 0] },
    { name: 'The corner house', text: 'A porch, and a path to the mailbox.', area: [box(0, 0, 1.9, 12), box(0, -6.4, 5.4, 2.8), box(2.8, 1.5, 5.6, 1.7)], things: [['mailbox', 5, 1.5, 0], ['pot', -2.2, -7.2, 0], ['pot', 2.2, -7.2, 0]], ice: [[0, -2, 0.8]], start: [0, 5.5, 0] },
  ] },
  { id: 'drive', name: 'Driveways', pay: 60, depth: 0.24, jobs: [
    { name: 'A short driveway', text: 'Room for one car. Or one snow fort.', area: [box(0, 0, 4.2, 11)], start: [0, 5, 0] },
    { name: 'Somebody is asleep in there', text: 'Clear round the car, and do not bump it!', area: [box(0, 0, 6.6, 12.5)], things: [['car', 1.5, -2.6, 0]], ice: [[-1.6, 1, 1]], start: [0, 5.7, 0] },
    { name: 'The double garage', text: 'Listen for the town plow…', area: [box(0, -1, 7.4, 13), box(0, 6.5, 10, 2.6)], things: [['car', -1.9, -4.6, 0], ['hoop', 3.3, -6.6, 0]], ice: [[1.8, -2, 1.1]], ridge: [0, 6.7, 10, 2.2], start: [0, 7, 0] },
  ] },
  { id: 'walk', name: 'Sidewalks', pay: 180, depth: 0.26, jobs: [
    { name: 'The whole street side', ease: 1.25, text: 'And the walks up to three front doors.', area: [box(0, 0, 2.5, 30), ...[-10, 0, 10].map(z => box(-4, z, 6, 2))], things: [['hydrant', 0.95, -5, 0], ['mailbox', 0.95, 6, 0], ['lamp', 1, -12, 0]], start: [0, 14, 0] },
    { name: 'The way to school', text: 'Both sides, and the crosswalk.', area: [box(-7, 0, 2.6, 24), box(7, 0, 2.6, 24), box(0, 0, 14, 3.4)], marks: line(7, i => [-4.2 + i * 1.4, 0, 0.7, 3.2, WHITE]), things: [['lamp', -6, 7, 0], ['hydrant', 6.1, -6, 0], ['mailbox', -6.1, -8, 0]], ice: [[-7, -4, 1.4], [7, 8, 1.4]], ridge: [0, 0, 11, 3.4], start: [-7, 11, 0] },
    { name: 'Round the duck pond', ease: 1.5, text: 'The ducks are somewhere warm.', area: [disc(0, 0, 11.5), box(0, 13, 2.6, 7)], holes: [disc(0, 0, 8.6)], things: [['bench', -8.6, 3.6, 1.17], ['bench', 8.6, -3.6, 1.17], ['lamp', 8.4, 3.6, 0], ['lamp', -8.4, -3.6, 0]], ice: [[10, 0, 1.5], [-7.1, -7.1, 1.6]], start: [0, 15.5, 0] },
  ] },
  { id: 'close', name: 'Dead-end streets', pay: 540, depth: 0.3, jobs: [
    { name: 'Maple Court', text: 'Everybody is stuck until you come.', area: [box(0, 12, 8.5, 30), disc(0, -9, 11)], things: [['car', -2.9, 11, 0]], start: [0, 25.5, 0] },
    { name: 'Acorn Circle', text: 'Round and round the big tree.', area: [box(0, 14, 8.5, 30), disc(0, -9, 14)], holes: [disc(0, -9, 4.5)], things: [['car', 3, 9, 0], ['car', -10.2, -14, 0.7], ['hydrant', 3.9, 20, 0]], ice: [[0, 8, 2], [9, -9, 2.2]], start: [0, 27.5, 0] },
    { name: 'Two Ends Lane', text: 'A dead end at both ends. Who planned this?', area: [box(0, 0, 8.5, 52), disc(0, -27, 11.5), disc(0, 27, 11.5)], holes: [disc(0, 27, 2.6), disc(0, -27, 2.6)], marks: dashes(0, -15, 15, 2), things: [['car', 3.1, 6, 0], ['car', -3.1, -7, 0], ['car', 8, -30, 0.5]], ice: [[-7, 27, 2.2], [7, -23, 2.2], [0, 0, 2]], start: [0, 35, 0] },
  ] },
  { id: 'school', name: 'Schools', pay: 1600, depth: 0.34, jobs: [
    { name: 'The playground', text: 'Recess is in danger!', area: [box(0, 0, 36, 28)], marks: [...line(6, i => [-11, 8 - i * 1.3, 1.1, 0.08, YELLOW]), ...line(5, i => [-11 + (i % 2 ? 0.55 : -0.55), 7.35 - i * 1.3, 0.08, 1.3, YELLOW]), [8, -2, 14, 0.12, WHITE], [1, -2, 0.12, 20, WHITE], [15, -2, 0.12, 20, WHITE], [8, -12, 14, 0.12, WHITE], [8, 8, 14, 0.12, WHITE]], things: [['hoop', 8, -12.6, 0], ['hoop', 8, 8.6, Math.PI]], start: [-4, 12, 0] },
    { name: 'The bus loop', text: 'The buses want to get out too.', area: [box(0, 0, 44, 40)], holes: [box(0, 0, 24, 18)], marks: [...bays(-20, -15.5, 2, 4, 7), [0, 17.5, 30, 0.14, YELLOW]], things: [['bus', -18, 1, 0], ['bus', 18.4, -4, 0], ['lamp', 12.8, 9.8, 0]], ice: [[-15, 13, 3], [10, -14, 3]], start: [0, 14.5, 1.57] },
    { name: 'Everything before the bell', text: 'Yard, parking and gate.', area: [box(0, -6, 52, 30), box(0, 15, 12, 14)], holes: [box(-8, -6, 8, 3.5)], marks: bays(-2, -17.5, 9, 3, 6), things: [['car', 5.5, -18, 0], ['car', 14.5, -18, 0], ['bus', -22, -8, 0], ['hoop', 23, 3, -1.57], ['lamp', 4, 3, 0]], ice: [[12, -4, 3.2], [-14, 4, 3], [0, 14, 2.5]], start: [0, 20, 0] },
  ] },
  { id: 'main', name: 'Downtown', pay: 4800, depth: 0.38, jobs: [
    { name: 'Main Street', ease: 1.15, text: 'The shops open at nine.', area: [box(0, 0, 16, 140)], marks: dashes(0, -68, 68, 3, 0.18, YELLOW), things: [['car', -6.4, 30, 0], ['car', -6.4, 23.5, 0], ['car', 6.4, 5, 0], ['car', -6.4, -30, 0], ['car', 6.4, -44, 0], ['car', 6.4, -50.5, 0]], start: [0, 65, 0] },
    { name: 'The big crossroads', text: 'Left, right, straight on. All of it.', area: [box(0, 0, 16, 120), box(0, 0, 110, 15)], marks: [...dashes(0, -58, -14, 3, 0.18, YELLOW), ...dashes(0, 14, 58, 3, 0.18, YELLOW), ...line(7, i => [-6 + i * 2, 11, 1, 3, WHITE]), ...line(7, i => [-6 + i * 2, -11, 1, 3, WHITE]), ...[-40, -28, 28, 40].map(x => [x, 0, 4, 0.18, YELLOW])], things: [['car', 6.4, 33, 0], ['car', -6.4, -36, 0], ['car', 34, -6, 1.57], ['car', -30, 6, 1.57], ['lamp', 7.6, 8.4, 0], ['lamp', -7.6, -8.4, 0]], ice: [[0, 0, 4.5], [-40, 0, 4]], start: [0, 55, 0] },
    { name: 'Market Square', text: 'There is a concert tonight.', area: [box(0, 40, 15, 70), box(0, -18, 66, 54), box(0, -58, 15, 34)], holes: [disc(0, -18, 8)], marks: dashes(0, 12, 72, 3, 0.18, YELLOW), things: [['lamp', -18, -32, 0], ['lamp', 18, -32, 0], ['lamp', -18, -4, 0], ['lamp', 18, -4, 0], ['bench', -12, -18, 1.57], ['bench', 12, -18, 1.57], ['car', 5.8, 42, 0], ['car', -5.8, 54, 0]], ice: [[-22, -18, 5], [22, -30, 5], [0, 30, 4]], start: [0, 71, 0] },
  ] },
  { id: 'mall', name: 'Parking lots', pay: 14000, depth: 0.42, jobs: [
    { name: 'The grocery store', ease: 1.1, text: 'They are out of milk until you finish.', area: [box(0, 0, 92, 62)], holes: [box(0, -8, 44, 5), box(0, 12, 44, 5)], marks: [...bays(-21, -13.4, 14, 3, 5.6), ...bays(-21, -2.6, 14, 3, 5.6), ...bays(-21, 6.6, 14, 3, 5.6)], things: [['car', -13.5, -13.6, 0], ['car', 7.5, 6.6, 0], ['lamp', -34, 2, 0], ['lamp', 34, 2, 0]], start: [0, 26, 0] },
    { name: 'The hockey rink', text: 'The game is tonight!', area: [box(0, 0, 112, 74)], holes: [box(-30, 0, 5, 40), box(0, 0, 5, 40), box(30, 0, 5, 40)], marks: [-30, 0, 30].flatMap(x => [-1, 1].flatMap(s => line(13, i => [x + s * 5.4, -18 + i * 3, 5.6, 0.14, WHITE]))), things: [['car', -24.5, -7.5, 1.57], ['car', 5.5, 10.5, 1.57], ['car', 24.5, -13.5, 1.57], ['bus', 48, -12, 0], ['lamp', -45, 20, 0], ['lamp', 45, 20, 0]], ice: [[-15, 20, 6], [15, -22, 6]], start: [0, 32, 1.57] },
    { name: 'The biggest mall', text: 'You could lose a car in here. People have.', area: [box(-10, -10, 120, 70), box(25, 46, 50, 44)], holes: [box(-35, -8, 36, 5), box(20, -8, 36, 5), box(25, 30, 24, 5)], marks: [...[-35, 20].flatMap(x => [-1, 1].flatMap(s => bays(x - 18, -8 + s * 5.4, 12, 3, 5.6))), ...bays(13, 35.4, 8, 3, 5.6)], things: [['car', -45.5, -13.4, 0], ['car', -24.5, -2.6, 0], ['car', 15.5, -13.4, 0], ['car', 33.5, -2.6, 0], ['bus', -62, 0, 0], ['lamp', -8, 14, 0], ['lamp', 42, 50, 0], ['lamp', -62, -32, 0]], ice: [[-50, 12, 7], [36, 12, 6], [12, 52, 6]], start: [25, 62, 0] },
  ] },
  { id: 'highway', name: 'Highways', pay: 42000, depth: 0.5, jobs: [
    { name: 'Highway 1', text: 'Up one side, and down the other.', area: [box(-13, 0, 15, 460), box(13, 0, 15, 460), box(0, -218, 30, 24), box(0, 218, 30, 24)], marks: [-13, 13].flatMap(x => [...dashes(x - 2.4, -225, 225, 6, 0.3), ...dashes(x + 2.4, -225, 225, 6, 0.3), [x - 6.8, 0, 0.3, 455, x < 0 ? WHITE : YELLOW], [x + 6.8, 0, 0.3, 455, x < 0 ? YELLOW : WHITE]]), start: [13, 218, 0] },
    { name: 'The long bend', text: 'With a rest stop. You have earned one.', area: [way([[-36, 230], [-30, 120], [0, 20], [6, -80], [-12, -230]], 17), box(36, 0, 46, 60), way([[-22, 92], [14, 62], [30, 24]], 13), way([[30, -24], [14, -62], [2, -100]], 13)], marks: [...bays(20, 10, 10, 3.4, 8), ...bays(20, -12, 10, 3.4, 8)], things: [['bus', 52, 4, 0], ['car', 25.1, 10, 0], ['car', 38.7, -12, 0], ['lamp', 36, 26, 0]], ice: [[-10, 50, 7], [2, -130, 7], [44, -18, 6]], start: [-35.5, 220, 0] },
    { name: 'The toll plaza', text: 'Go round the booths. Nobody has change.', area: [box(-13, -140, 15, 200), box(13, -140, 15, 200), box(0, 0, 76, 96), box(-13, 140, 15, 200), box(13, 140, 15, 200), box(0, 231, 30, 20), box(0, -231, 30, 20)], marks: [-13, 13].flatMap(x => [...dashes(x, -230, -50, 6, 0.3), ...dashes(x, 50, 230, 6, 0.3)]), things: [...line(5, i => ['booth', -28 + i * 14, 0, 0]), ['car', 34, 30, 0.2]], ice: [[-20, 26, 8], [20, -26, 8], [13, 150, 6]], start: [13, 232, 0] },
  ] },
  { id: 'airport', name: 'The airport', pay: 125000, depth: 0.55, jobs: [
    { name: 'Where the planes park', text: 'Do not scratch the jumbo.', area: [box(0, 0, 230, 120), box(0, 92, 36, 70)], marks: [[0, 30, 210, 0.9, YELLOW], ...[-80, -27, 27, 80].map(x => [x, -10, 0.9, 80, YELLOW])], things: [['plane', -80, -28, Math.PI], ['plane', 27, -28, Math.PI], ['lamp', -108, 50, 0], ['lamp', 108, 50, 0]], start: [0, 115, 0] },
    { name: 'The runway', text: 'Three planes are circling. No pressure.', area: [box(0, 0, 52, 760)], marks: runwayMarks(-378, 378, 50), ice: [[0, 150, 14], [-8, -120, 14]], start: [0, 365, 0] },
    { name: 'The whole airport', text: 'Runway, taxiway and all the bits between.', area: [box(-45, 0, 50, 820), box(45, 0, 30, 820), ...[-395, -130, 130, 395].map(z => box(0, z, 120, 30)), box(95, 0, 80, 130)], marks: [...runwayMarks(-408, 408, 48).map(([x, ...rest]) => [x - 45, ...rest]), [45, 0, 0.9, 790, YELLOW], [95, 0, 70, 0.9, YELLOW]], things: [['plane', 105, -38, -1.57], ['plane', 105, 38, -1.57]], ice: [[-45, 60, 14], [45, -240, 11], [-40, -300, 14]], start: [45, 395, 0] },
  ] },
  { id: 'north', name: 'The North Pole', pay: 375000, depth: 0.7, jobs: [
    { name: 'Practice strip', text: 'For reindeer who are still learning.', area: [box(0, 0, 60, 520)], marks: [...dashes(0, -230, 230, 18, 1.6, 0xb8322c)], things: [...line(4, i => ['cane', i % 2 ? 24 : -24, -180 + i * 120, 0])], start: [0, 248, 0] },
    { name: 'The toy yard', text: 'Forty thousand presents have to get through here.', area: [disc(0, -40, 125), box(0, 130, 50, 130)], holes: [disc(0, -40, 30)], things: [['present', -62, -95, 0.3], ['present', 66, -92, -0.2], ['present', -78, 10, 0.1], ['present', 74, 18, 0.5], ['cane', -20, 90, 0], ['cane', 20, 90, 0]], ice: [[-70, -45, 18], [70, -40, 18], [0, 130, 14]], start: [0, 186, 0] },
    { name: 'Santa’s runway', text: 'It is Christmas Eve. He is counting on you.', area: [box(0, 0, 64, 900), disc(0, -440, 85), disc(0, 440, 70)], holes: [disc(0, -440, 24)], marks: [...runwayMarks(-330, 400, 60)], things: [...line(6, i => ['cane', i % 2 ? 27 : -27, -250 + i * 100, 0]), ['present', -50, -420, 0.3], ['present', 50, -460, 0.1]], ice: [[0, -150, 18], [-10, 220, 18], [40, 440, 15]], start: [0, 495, 0] },
  ] },
];
const JOBS = PLACES.flatMap((place, p) => place.jobs.map((job, k) => ({ ...job, place, p, k, n: p * 3 + k })));

const ladder = (first, times) => level => Math.round(first * times ** level);
// `most` is the highest level. Ids are stored in saves: never rename one.
const UPS = {
  boots: { name: 'Faster', most: 9, cost: ladder(18, 4), text: () => 'Snow boots, then snow tires. You go quicker' },
  blade: { name: 'Wider', most: 9, cost: ladder(24, 4), text: () => 'A wider edge clears more at once' },
  scoop: { name: 'Deeper', most: 9, cost: ladder(14, 4), text: () => 'Holds more snow before you have to throw it' },
  arm: { name: 'Stronger throw', most: 8, cost: ladder(20, 4.2), text: () => 'Reach a snowbank from further away' },
  salt: { name: 'Ice chopper', most: 5, cost: ladder(90, 8), text: () => 'Break ice in fewer goes' },
  tips: { name: 'Nice manners', most: 8, cost: ladder(40, 4.4), text: () => 'Say “you’re welcome”. Everything pays 10% more' },
  cocoa: { name: 'Bigger mug', most: 5, cost: ladder(120, 8), text: () => 'Hot chocolate lasts two seconds longer' },
  friends: { name: 'Call a friend', most: 5, cost: ladder(150, 9), text: l => (l ? 'One more friend comes along to help' : 'Somebody to clear snow with you') },
  auto: { name: 'Springy blade', most: 1, cost: ladder(2500, 1), text: () => 'Full loads fly off by themselves near a snowbank' },
};
const machineCost = m => [0, 90, 320, 1050, 3200, 9800, 30000, 92000, 280000, 860000][m];

// Lost under the snow, one in each place. Each adds a twentieth to the pay for ever. Stored by number: never reorder.
const FINDS = [
  { id: 'mitten', name: 'One mitten', text: 'The other one is still out there.' },
  { id: 'gnome', name: 'Garden gnome', text: 'Frozen stiff. So nothing has changed.' },
  { id: 'skate', name: 'Ice skate', text: 'Somebody hopped home.' },
  { id: 'stick', name: 'Hockey stick', text: 'He shoots, he loses it in the snow.' },
  { id: 'lunch', name: 'Lunch box', text: 'It is an ice cream sandwich now.' },
  { id: 'cone', name: 'Traffic cone', text: 'Not the ice cream kind.' },
  { id: 'cart', name: 'Shopping cart', text: 'One wheel still squeaks.' },
  { id: 'antler', name: 'Moose antler', text: 'The moose would like it back.' },
  { id: 'suitcase', name: 'Suitcase', text: 'It was meant to go to Hawaii.' },
  { id: 'bell', name: 'Sleigh bell', text: 'Keep it safe until Christmas Eve.' },
];

const DONE = 0.95; // The last crumbs of snow come along by themselves.
const STAR_TWO = 1.45; // Two stars for up to this many times the time for three.
const TIP = [0, 0.25, 0.5, 1]; // Of the pay, for each number of stars.
const COCOA = 9; // Seconds.
const SIPS = 7; // Full throws that fill the mug.
const FLAKE_LASTS = 26;
const ICE = 0.7; // What a square metre of ice counts for.

const whole = (v, most = Number.MAX_SAFE_INTEGER) => (Number.isFinite(v) && v > 0 ? Math.min(most, Math.floor(v)) : 0);
const between = (v, a, b) => Math.max(a, Math.min(b, v));

// How far a place is from a shape's edge. Below 0 is inside.
function off(s, x, z) {
  if (s.r) return Math.hypot(x - s.x, z - s.z) - s.r;
  if (s.points) {
    let best = Infinity;
    for (let i = 1; i < s.points.length; i++) {
      const [ax, az] = s.points[i - 1], [bx, bz] = s.points[i], dx = bx - ax, dz = bz - az;
      const k = between(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1);
      best = Math.min(best, Math.hypot(x - ax - dx * k, z - az - dz * k));
    }
    return best - s.w / 2;
  }
  const c = Math.cos(s.turn), n = Math.sin(s.turn), dx = x - s.x, dz = z - s.z;
  return Math.max(Math.abs(dx * c - dz * n) - s.w / 2, Math.abs(dx * n + dz * c) - s.d / 2);
}
const reachOf = s => (s.r ? [s.x - s.r, s.x + s.r, s.z - s.r, s.z + s.r] : s.points ? [Math.min(...s.points.map(p => p[0])) - s.w / 2, Math.max(...s.points.map(p => p[0])) + s.w / 2, Math.min(...s.points.map(p => p[1])) - s.w / 2, Math.max(...s.points.map(p => p[1])) + s.w / 2] : [s.x - s.w / 2, s.x + s.w / 2, s.z - s.d / 2, s.z + s.d / 2]);

const SNOWBANK = 0, CLEAR = 1, BLOCKED = 2;
const ROUND = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];

// The ground of one job, in squares. The same job always gives the same ground.
class Ground {
  constructor(job) {
    const machine = MACHINES[job.p], { fraction } = dice(hash(`snow-problem ${job.n}`));
    this.job = job;
    this.cell = machine.w / 6;
    this.edge = Math.ceil(Math.max(12, machine.range * 0.5 / this.cell)); // Squares of snowbank around it.
    const reach = job.area.map(reachOf), { cell, edge } = this;
    this.x0 = Math.min(...reach.map(r => r[0])) - edge * cell;
    this.z0 = Math.min(...reach.map(r => r[2])) - edge * cell;
    this.nx = Math.ceil((Math.max(...reach.map(r => r[1])) - this.x0) / cell) + edge;
    this.nz = Math.ceil((Math.max(...reach.map(r => r[3])) - this.z0) / cell) + edge;
    const { nx, nz } = this, size = nx * nz;
    this.kind = new Uint8Array(size);
    this.snow = new Float32Array(size); // On the ground to clear, about 1.
    this.ice = new Float32Array(size); // From 0 to 1.
    this.bank = new Float32Array(size); // Thrown snow, in metres on top of what lies there.
    this.free = new Uint8Array(size); // Where the middle of the machine can go.
    const things = (job.things ?? []).map(([what, x, z, turn]) => ({ ...THINGS[what], what, x, z, turn }));
    this.things = things;
    const wave = line(5, () => [fraction() * 6.28, 0.25 + fraction() * 0.5, 0.25 + fraction() * 0.5]);
    for (let i = 0; i < size; i++) {
      const x = this.x(i), z = this.z(i);
      const inside = job.area.some(s => off(s, x, z) < 0) && !(job.holes ?? []).some(s => off(s, x, z) < 0);
      if (!inside) continue;
      const gap = Math.min(Infinity, ...things.map(t => off(t, x, z)));
      this.kind[i] = gap < 0 ? BLOCKED : CLEAR;
      if (gap < 0) continue;
      // Somebody trod a place to stand in.
      const trod = Math.hypot(x - job.start[0], z - job.start[1]) < machine.ahead * 1.15;
      this.free[i] = gap > machine.r ? 1 : 0;
      let drift = 1;
      for (const [o, a, b] of wave) drift += Math.sin(o + (x * a + z * b) / (cell * 6)) * 0.07;
      this.snow[i] = trod ? 0 : drift + (fraction() - 0.5) * 0.1;
      if ((job.ice ?? []).some(([ix, iz, r]) => Math.hypot(x - ix, z - iz) < r * (0.85 + 0.15 * Math.sin(Math.atan2(z - iz, x - ix) * 5)))) this.ice[i] = 1;
    }
    // No blade gets into a gap behind a parked car, so its snow may stay.
    const { far } = this.nearest(i => this.free[i]);
    for (let i = 0; i < size; i++) if (this.kind[i] === CLEAR && far[i] * cell > machine.ahead * 0.5) { this.kind[i] = SNOWBANK; this.snow[i] = this.ice[i] = 0; }
    this.near = this.nearest(i => this.kind[i] === SNOWBANK).near;
    this.total = this.left = this.sum();
    this.units = this.total;
    // The lost thing lies in the second job of a place.
    const spots = [];
    for (let i = 0; i < size; i++) if (this.free[i]) spots.push(i);
    this.spots = spots;
    this.hidden = job.k === 1 ? spots[Math.floor((0.25 + fraction() * 0.4) * spots.length)] : -1;
  }
  x(i) { return this.x0 + (i % this.nx + 0.5) * this.cell; }
  z(i) { return this.z0 + (Math.floor(i / this.nx) + 0.5) * this.cell; }
  at(x, z) {
    const i = Math.floor((x - this.x0) / this.cell), j = Math.floor((z - this.z0) / this.cell);
    return i < 0 || j < 0 || i >= this.nx || j >= this.nz ? -1 : j * this.nx + i;
  }
  sum() {
    let all = 0;
    for (let i = 0; i < this.snow.length; i++) all += this.snow[i] + this.ice[i] * ICE;
    return all * this.cell ** 2;
  }
  // For every square, the closest one that passes the test, and how many squares away it is.
  nearest(test) {
    const { nx, nz } = this, near = new Int32Array(nx * nz).fill(-1), far = new Float32Array(nx * nz).fill(1e9);
    for (let i = 0; i < near.length; i++) if (test(i)) { near[i] = i; far[i] = 0; }
    const pass = (from, to, step, steps) => {
      for (let i = from; i !== to; i += step) for (const [dx, dz] of steps) {
        const a = i % nx + dx, b = Math.floor(i / nx) + dz;
        if (a < 0 || b < 0 || a >= nx || b >= nz) continue;
        const n = near[b * nx + a];
        if (n < 0) continue;
        const d = Math.hypot(n % nx - i % nx, Math.floor(n / nx) - Math.floor(i / nx));
        if (d < far[i]) { far[i] = d; near[i] = n; }
      }
    };
    for (let k = 0; k < 2; k++) {
      pass(0, near.length, 1, [[-1, 0], [0, -1], [-1, -1], [1, -1], [1, 0]]);
      pass(near.length - 1, -1, -1, [[1, 0], [0, 1], [1, 1], [-1, 1], [-1, 0]]);
    }
    return { near, far };
  }
  // Steps to the closest snow from every square, going round what is in the way. `wanted(i)` picks the snow that counts.
  paths(wanted) {
    const { nx, kind, free, snow, ice } = this, steps = new Int32Array(kind.length).fill(-1), queue = [];
    for (let i = 0; i < kind.length; i++) if (kind[i] === CLEAR && snow[i] + ice[i] > 0.12 && (!wanted || wanted(i))) { steps[i] = 0; queue.push(i); }
    for (let k = 0; k < queue.length; k++) {
      const i = queue[k];
      for (const [dx, dz] of ROUND) {
        const n = i + dx + dz * nx;
        // Squares close to a thing can be left, but not gone through.
        if (steps[n] >= 0 || kind[n] !== CLEAR || (free[i] && !free[n])) continue;
        steps[n] = steps[i] + 1;
        queue.push(n);
      }
    }
    return queue.length ? steps : null;
  }
  // Snow lands on a snowbank.
  pile(i, amount) {
    const { nx, nz, kind, bank, cell } = this, deep = this.job.place.depth, r = Math.ceil(between(Math.sqrt(amount) * 0.6 / cell, 4, 9)), top = deep * 2.2 + 0.35;
    const ci = i % nx, cj = Math.floor(i / nx), add = amount * deep * 1.4 / (r * r * cell * cell);
    for (let j = Math.max(1, cj - r); j <= Math.min(nz - 2, cj + r); j++) for (let k = Math.max(1, ci - r); k <= Math.min(nx - 2, ci + r); k++) {
      const n = j * nx + k, d = Math.hypot(k - ci, j - cj) / r;
      if (d < 1 && kind[n] === SNOWBANK) bank[n] += add * (1 - d * d) ** 2 * Math.max(0, 1 - bank[n] / top);
    }
  }
}

class Sim {
  // `data` is a save, in which nothing is trusted.
  constructor(data = {}, chance = Math.random) {
    this.chance = chance;
    this.events = [];
    this.money = whole(data.money);
    this.machine = whole(data.machine, MACHINES.length - 1);
    this.winter = whole(data.winter, 99);
    this.stars = JOBS.map((_, n) => whole(data.stars?.[n], 3));
    // A job counts only if the one before it does.
    for (let n = 1; n < JOBS.length; n++) if (!this.stars[n - 1] || this.machine < JOBS[n].p) this.stars[n] = 0;
    this.found = FINDS.map((_, n) => data.found?.[n] === true);
    this.ups = Object.fromEntries(Object.entries(UPS).map(([id, u]) => [id, whole(data.ups?.[id], u.most)]));
    this.cleared = Number.isFinite(data.cleared) && data.cleared > 0 ? data.cleared : 0; // Square metres, ever.
    this.time = Number.isFinite(data.time) && data.time > 0 ? data.time : 0;
    this.throws = whole(data.throws);
    this.won = data.won === true;
    this.change = 0; // Of a dollar.
    this.stick = { x: 0, z: 0 };
    this.ground = null;
    const job = data.job;
    if (job && typeof job === 'object' && Number.isInteger(job.n) && this.open(job.n)) this.resume(job);
  }
  save() {
    const { money, machine, winter, stars, found, ups, cleared, time, throws, won } = this;
    return { version: 1, money, machine, winter, stars, found, ups, cleared, time, throws, won, job: this.ground && !this.over ? this.pack() : null };
  }
  // A job half done: a digit for the snow on every square and one for the ice.
  pack() {
    const { ground, me } = this, digits = list => ground.spotsAll().map(i => Math.round(between(list[i], 0, 1.95) * 8).toString(16)).join('');
    return { n: ground.job.n, snow: digits(ground.snow), ice: digits(ground.ice), clock: this.clock, ridged: this.ridged, total: ground.total, x: me.x, z: me.z, yaw: me.yaw };
  }
  resume(job) {
    this.begin(job.n);
    const { ground, me } = this, all = ground.spotsAll();
    if (typeof job.snow !== 'string' || typeof job.ice !== 'string' || job.snow.length !== all.length || job.ice.length !== all.length || !/^[0-9a-f]*$/.test(job.snow + job.ice)) return;
    all.forEach((i, k) => {
      ground.snow[i] = parseInt(job.snow[k], 16) / 8;
      ground.ice[i] = Math.min(1, parseInt(job.ice[k], 16) / 8);
    });
    ground.left = ground.sum();
    ground.total = Number.isFinite(job.total) ? between(job.total, ground.left, ground.units * 2) : Math.max(ground.total, ground.left);
    this.clock = Number.isFinite(job.clock) && job.clock > 0 ? job.clock : 0;
    this.ridged = job.ridged === true;
    if (ground.hidden >= 0 && ground.snow[ground.hidden] < 0.1) ground.hidden = -1;
    // What was thrown before lies evenly along the edge.
    const edge = all.filter((i, k) => k % 9 === 0 && ground.near[i] >= 0).map(i => ground.near[i]), gone = Math.max(0, ground.total - ground.left);
    for (const i of edge) ground.pile(i, gone / edge.length);
    const i = ground.at(job.x, job.z);
    if (i >= 0 && ground.free[i] && Number.isFinite(job.yaw)) Object.assign(me, { x: job.x, z: job.z, yaw: job.yaw });
  }

  // ---- how good everything is ----
  get tool() { return MACHINES[this.ground?.job.p ?? this.machine]; }
  get warm() { return this.cocoaLeft > 0; }
  get width() { return this.tool.w * (1 + 0.055 * this.ups.blade) * (this.warm ? 1.35 : 1); }
  get cap() { return this.tool.cap * 1.13 ** this.ups.scoop; }
  get range() { return this.tool.range * (1 + 0.12 * this.ups.arm); }
  get pace() { return this.tool.speed * (1 + 0.055 * this.ups.boots) * (this.warm ? 1.35 : 1); }
  get chop() { return 0.36 + 0.16 * this.ups.salt; }
  get worth() { return (1 + 0.1 * this.ups.tips) * (1 + 0.05 * this.found.filter(Boolean).length) * (1 + this.winter); }
  get cocoaTime() { return COCOA + 2 * this.ups.cocoa; }
  get bonus() { return 1 + 0.1 * Math.min(5, this.streak); }
  get progress() { return this.ground ? between(1 - this.ground.left / this.ground.total, 0, 1) : 0; }
  // Nobody has to hunt for crumbs for ever.
  get enough() { return this.clock > this.par() * 2 ? DONE - 0.05 : DONE; }
  // The time for three stars, in seconds. Later places expect some upgrades, and every winter wants it quicker.
  par(n = this.ground.job.n) {
    const { p, k } = JOBS[n], m = MACHINES[p];
    this.sizes ??= [];
    this.sizes[n] ??= (this.ground?.job.n === n ? this.ground : new Ground(JOBS[n])).units;
    const ready = (1 + 0.055 * (p + k / 3) * 0.8) ** 2;
    return Math.round(((this.sizes[n] / (m.w * m.speed)) * (p < 4 ? 3.9 - p * 0.3 : 2.7) / ready + 20) * (JOBS[n].ease ?? 1) * 0.93 ** Math.min(5, this.winter));
  }
  get starsNow() {
    const par = this.par();
    return this.clock <= par ? 3 : this.clock <= par * STAR_TWO ? 2 : 1;
  }

  // ---- the shop ----
  cost(id) {
    if (id === 'machine') return this.machine < MACHINES.length - 1 ? machineCost(this.machine + 1) : null;
    return this.ups[id] < UPS[id].most ? UPS[id].cost(this.ups[id]) : null;
  }
  canBuy(id) {
    const cost = this.cost(id);
    return cost !== null && cost <= this.money;
  }
  // A thing stays hidden until it is nearly affordable, so the shop starts small.
  shown(id) { return id === 'machine' || this.ups[id] > 0 || UPS[id].cost(0) <= Math.max(25, this.money * 3, machineCost(this.machine) * 2); }
  buy(id) {
    if (!this.canBuy(id)) return false;
    this.money -= this.cost(id);
    if (id === 'machine') this.machine++;
    else this.ups[id]++;
    if (id === 'friends' && this.ground) this.call();
    this.events.push({ type: 'buy', id });
    return true;
  }

  // ---- jobs ----
  open(n) { return !!JOBS[n] && this.machine >= JOBS[n].p && (n === 0 || this.stars[n - 1] > 0); }
  // The first job without a star, or the last one.
  get next() {
    const n = this.stars.indexOf(0);
    return n < 0 ? JOBS.length - 1 : n;
  }
  begin(n) {
    if (!this.open(n)) return false;
    const job = JOBS[n], ground = this.ground = new Ground(job);
    const [x, z, yaw] = job.start;
    this.me = { x, z, yaw, go: 0, spin: 0 };
    this.load = 0;
    this.streak = 0;
    this.clock = 0;
    this.sips = 0;
    this.cocoaLeft = 0;
    this.full = false;
    this.bumped = 0;
    this.ridged = !job.ridge;
    this.over = null;
    this.earned = 0;
    this.flake = null;
    this.flakeIn = 22;
    this.perSquare = job.place.pay * [0.85, 1.05, 1.35][job.k] / ground.units;
    if (this.found[job.p]) ground.hidden = -1;
    this.friends = [];
    this.call();
    return true;
  }
  // Friends come and stand behind the player.
  call() {
    while (this.friends.length < this.ups.friends) {
      const { spots } = this.ground, { me } = this, k = this.friends.length;
      const at = spots.reduce((best, i) => { const d = Math.abs(Math.hypot(this.ground.x(i) - me.x, this.ground.z(i) - me.z) - this.tool.w * (1.5 + k)); return d < best[1] ? [i, d] : best; }, [spots[0], Infinity])[0];
      this.friends.push({ x: this.ground.x(at), z: this.ground.z(at), yaw: me.yaw, k, think: 0, steps: null, held: 0 });
    }
  }
  leave() {
    this.ground = null;
    this.over = null;
    this.steer(0, 0);
  }

  // ---- what the player does ----
  // From -1 to 1: to the right, and back.
  steer(x, z) {
    this.stick.x = x;
    this.stick.z = z;
  }
  // The closest snowbank: its square and how far it is.
  get aim() {
    const { ground, me } = this, here = ground.at(me.x, me.z), i = here < 0 ? -1 : ground.near[here];
    return i < 0 ? null : { i, x: ground.x(i), z: ground.z(i), far: Math.hypot(ground.x(i) - me.x, ground.z(i) - me.z) };
  }
  get inReach() {
    const { aim } = this;
    return !!aim && aim.far <= this.range;
  }
  throw(auto = false) {
    if (!this.ground || this.over) return false;
    const { aim, load } = this;
    if (load < this.cap * 0.02) {
      if (!auto) this.events.push({ type: 'nothing' });
      return false;
    }
    if (!this.inReach) {
      if (!auto) this.events.push({ type: 'far' });
      return false;
    }
    const share = load / this.cap, good = share >= 0.85;
    if (good) this.streak++;
    else if (share < 0.5 && this.progress < 0.9) this.streak = 0;
    this.load = 0;
    this.full = false;
    this.throws++;
    this.ground.pile(aim.i, load);
    const pay = this.pay(load * (good ? this.bonus : 1));
    this.events.push({ type: 'throw', x: aim.x, z: aim.z, share, good, pay, streak: this.streak });
    if (good && !this.warm) this.sip(1 / SIPS);
    return true;
  }
  sip(part) {
    if ((this.sips += part) < 0.999) return;
    this.sips = 0;
    this.cocoaLeft = this.cocoaTime;
    this.events.push({ type: 'cocoa' });
  }
  pay(amount) {
    const all = amount * this.perSquare * this.worth + this.change, pay = Math.floor(all + 1e-9);
    this.change = Math.max(0, all - pay);
    this.money += pay;
    this.earned += pay;
    return pay;
  }

  // ---- time passes ----
  step(dt) {
    if (!this.ground || this.over) return;
    this.time += dt;
    this.clock += dt;
    this.cocoaLeft = Math.max(0, this.cocoaLeft - dt);
    this.bumped = Math.max(0, this.bumped - dt);
    const before = this.ground.left, moved = this.move(dt);
    if (moved > 0) this.sweep(moved);
    if (this.ups.auto && this.load >= this.cap * 0.98) this.throw(true);
    for (const f of this.friends) this.help(f, dt);
    this.cleared += Math.max(0, before - this.ground.left);
    this.snowflake(dt);
    this.town();
    if (this.progress >= this.enough) this.finish();
  }
  move(dt) {
    const { me, stick, ground, tool } = this, push = Math.min(1, Math.hypot(stick.x, stick.z));
    // Up and sideways go forward and turn. Only straight back is backwards.
    let go = 0, spin = 0;
    if (push > 0.12) {
      const angle = Math.atan2(stick.x, -stick.z), back = Math.abs(angle) > 2.1;
      go = back ? -0.5 * push : push * Math.max(0.3, Math.cos(angle));
      spin = -Math.sin(angle) * push;
    }
    const heavy = this.warm ? 1 : 1 - 0.3 * this.load / this.cap;
    const here = ground.at(me.x, me.z), deep = here >= 0 && ground.snow[here] > 0.3 ? 0.7 : 1;
    const quick = 1 - Math.exp(-dt * 7);
    me.go += (go * this.pace * heavy * deep - me.go) * quick;
    me.spin += (spin * tool.turn * (this.warm ? 1.2 : 1) - me.spin) * (1 - Math.exp(-dt * 10));
    me.yaw += me.spin * dt;
    const dx = -Math.sin(me.yaw) * me.go * dt, dz = -Math.cos(me.yaw) * me.go * dt, x = me.x, z = me.z;
    const ok = (a, b) => { const i = ground.at(a, b); return i >= 0 && ground.free[i] === 1; };
    if (ok(x + dx, z + dz)) { me.x += dx; me.z += dz; }
    else {
      // Slides along whatever is in the way.
      if (ok(x + dx, z)) me.x += dx;
      else if (ok(x, z + dz)) me.z += dz;
      const i = ground.at(x + dx * 3 - Math.sin(me.yaw) * tool.r, z + dz * 3 - Math.cos(me.yaw) * tool.r);
      if (i >= 0 && ground.kind[i] === BLOCKED && me.go > this.pace * 0.5 && !this.bumped) {
        this.bumped = 1.5;
        this.streak = 0;
        const thing = ground.things.slice().sort((a, b) => off(a, ground.x(i), ground.z(i)) - off(b, ground.x(i), ground.z(i)))[0];
        this.events.push({ type: 'bump', what: thing.what, x: ground.x(i), z: ground.z(i) });
        me.go *= -0.4;
      }
    }
    return me.go > 0.05 ? me.go * dt : 0;
  }
  // The blade takes what is in front of it, as far as there is room.
  sweep(moved) {
    const { ground, me, tool, chop } = this, { cell, nx, snow, ice, kind } = ground, fx = -Math.sin(me.yaw), fz = -Math.cos(me.yaw);
    const bx = me.x + fx * tool.ahead, bz = me.z + fz * tool.ahead, half = this.width / 2, thick = Math.max(cell * 0.8, moved / 2 + cell * 0.5), r = Math.hypot(half, thick), area = cell * cell;
    const a = Math.floor((bx - r - ground.x0) / cell), b = Math.ceil((bx + r - ground.x0) / cell), c = Math.floor((bz - r - ground.z0) / cell), d = Math.ceil((bz + r - ground.z0) / cell);
    let room = this.cap - this.load, took = 0, chopped = 0;
    for (let j = Math.max(0, c); j <= Math.min(ground.nz - 1, d); j++) for (let k = Math.max(0, a); k <= Math.min(nx - 1, b); k++) {
      const i = j * nx + k;
      if (kind[i] !== CLEAR || (snow[i] <= 0 && ice[i] <= 0)) continue;
      const x = ground.x0 + (k + 0.5) * cell - bx, z = ground.z0 + (j + 0.5) * cell - bz;
      if (Math.abs(x * fx + z * fz) > thick || Math.abs(x * fz - z * fx) > half) continue;
      if (snow[i] > 0) {
        const n = Math.min(snow[i], room / area);
        snow[i] = snow[i] - n < 0.005 ? 0 : snow[i] - n;
        room -= n * area;
        took += n * area;
        if (!snow[i] && i === ground.hidden) this.find();
      } else {
        const n = Math.min(ice[i], chop * moved / (thick * 2));
        ice[i] = ice[i] - n < 0.02 ? 0 : ice[i] - n;
        chopped += n * area * ICE;
      }
    }
    this.load = Math.min(this.cap, this.load + took);
    ground.left = Math.max(0, ground.left - took - chopped);
    if (chopped) {
      // Ice pays double, at once.
      this.pay(chopped * 2);
      this.events.push({ type: 'chop', x: bx, z: bz });
    }
    if (took) this.events.push({ type: 'scrape', n: took, x: bx, z: bz });
    if (!this.full && this.load >= this.cap * 0.995) {
      this.full = true;
      this.events.push({ type: 'full' });
    }
  }
  find() {
    const { ground } = this, { p } = ground.job, i = ground.hidden;
    ground.hidden = -1;
    if (this.found[p]) return;
    this.found[p] = true;
    this.events.push({ type: 'find', find: FINDS[p], x: ground.x(i), z: ground.z(i) });
  }
  // A friend walks to the closest snow in their own part, and clears it at their own pace.
  help(f, dt) {
    const { ground, tool } = this, { nx, snow, ice, cell } = ground;
    if ((f.think -= dt) <= 0) {
      f.think = 1.2 + f.k * 0.17;
      const n = this.friends.length, mid = ground.nx / 2, half = ground.nz / 2;
      f.steps = (n > 1 && ground.paths(i => Math.floor((Math.atan2(Math.floor(i / nx) - half, i % nx - mid) / 6.2832 + 0.5) * n * 0.9999) === f.k)) || ground.paths();
    }
    const here = ground.at(f.x, f.z);
    if (!f.steps || here < 0) return;
    let best = here;
    // A few steps on, so that they walk smoothly.
    for (let s = 0; s < 3; s++) for (const [dx, dz] of ROUND) {
      const n = best + dx + dz * nx;
      if (f.steps[n] >= 0 && f.steps[n] < f.steps[best]) { best = n; break; }
    }
    const tx = best === here ? f.tx ?? f.x : ground.x(best), tz = best === here ? f.tz ?? f.z : ground.z(best), far = Math.hypot(tx - f.x, tz - f.z);
    const speed = tool.speed * 0.42 * (1 + 0.03 * this.ups.boots);
    if (far > cell * 0.3) {
      const want = Math.atan2(f.x - tx, f.z - tz), turn = Math.atan2(Math.sin(want - f.yaw), Math.cos(want - f.yaw));
      f.yaw += turn * (1 - Math.exp(-dt * 6));
      const go = Math.min(speed * dt, far) / far, i = ground.at(f.x + (tx - f.x) * go, f.z + (tz - f.z) * go);
      if (i >= 0 && ground.kind[i] === CLEAR) { f.x += (tx - f.x) * go; f.z += (tz - f.z) * go; }
    }
    const r = tool.w * 0.27, ci = here % nx, cj = Math.floor(here / nx), R = Math.ceil(r / cell);
    let took = 0;
    for (let j = cj - R; j <= cj + R; j++) for (let k = ci - R; k <= ci + R; k++) {
      const i = j * nx + k;
      if (k < 0 || j < 0 || k >= nx || j >= ground.nz || ground.kind[i] !== CLEAR || Math.hypot(k - ci, j - cj) * cell > r) continue;
      if (snow[i] > 0) {
        const n = Math.min(snow[i], dt * 6);
        snow[i] -= n;
        took += n * cell * cell;
        if (snow[i] < 0.005) { snow[i] = 0; if (i === ground.hidden) this.find(); }
      } else if (ice[i] > 0) {
        const n = Math.min(ice[i], dt * 1.4);
        ice[i] -= n;
        took += n * cell * cell * ICE;
      }
    }
    if (!took) return;
    ground.left = Math.max(0, ground.left - took);
    f.held += took;
    this.pay(took * 0.5);
    if (f.held > this.tool.cap * 0.3 && ground.near[here] >= 0) {
      const i = ground.near[here];
      ground.pile(i, f.held);
      f.held = 0;
      this.events.push({ type: 'toss', k: f.k, x: ground.x(i), z: ground.z(i) });
    }
  }
  // A golden snowflake is worth a good throw or two, and half a mug of hot chocolate.
  snowflake(dt) {
    const { ground, me, tool } = this;
    if (this.flake) {
      const { flake } = this;
      if (Math.hypot(me.x - Math.sin(me.yaw) * tool.ahead * 0.6 - flake.x, me.z - Math.cos(me.yaw) * tool.ahead * 0.6 - flake.z) < tool.w * 0.9) {
        this.flake = null;
        const pay = this.pay(Math.min(this.cap * 2, ground.units * 0.1)) + 1;
        this.money++;
        this.events.push({ type: 'gold', pay, x: flake.x, z: flake.z });
        if (!this.warm) this.sip(0.5);
      } else if ((flake.t += dt) > FLAKE_LASTS) this.flake = null;
      return;
    }
    if ((this.flakeIn -= dt) > 0 || this.progress > 0.85) return;
    this.flakeIn = 28 + this.chance() * 16;
    for (let tries = 0; tries < 20; tries++) {
      const i = ground.spots[Math.floor(this.chance() * ground.spots.length)], x = ground.x(i), z = ground.z(i), far = Math.hypot(x - me.x, z - me.z);
      if (far < tool.w * 5 || far > tool.speed * 11) continue;
      this.flake = { x, z, t: 0 };
      this.events.push({ type: 'flake' });
      return;
    }
  }
  // The town plow drives by once, and leaves its snow on what was just cleared.
  town() {
    if (this.ridged || this.progress < 0.6) return;
    this.ridged = true;
    const { ground } = this, [x, z, w, d] = ground.job.ridge, s = box(x, z, w, d);
    let more = 0;
    for (let i = 0; i < ground.snow.length; i++) {
      if (ground.kind[i] !== CLEAR || off(s, ground.x(i), ground.z(i)) > 0) continue;
      const n = Math.max(0, 1.15 - ground.snow[i]);
      ground.snow[i] += n;
      more += n * ground.cell ** 2;
    }
    ground.left += more;
    ground.total += more;
    this.events.push({ type: 'town', x, z });
  }
  finish() {
    const { ground } = this, { job } = ground, stars = this.starsNow;
    // What is left comes along, and is paid for.
    this.pay(ground.left + this.load);
    this.cleared += ground.left;
    if (ground.hidden >= 0) this.find();
    ground.snow.fill(0);
    ground.ice.fill(0);
    ground.left = this.load = 0;
    this.full = false;
    this.flake = null;
    const tip = Math.round(job.place.pay * [0.85, 1.05, 1.35][job.k] * this.worth * TIP[stars]);
    this.money += tip;
    const before = this.stars[job.n];
    this.stars[job.n] = Math.max(before, stars);
    this.over = { n: job.n, stars, before, tip, earned: this.earned, clock: this.clock, last: job.n === JOBS.length - 1 && !before };
    if (this.over.last) this.won = true;
    this.events.push({ type: 'done', ...this.over });
  }
  // After Santa's runway: the same jobs with fresh snow, double pay and less time.
  nextWinter() {
    if (!this.stars[JOBS.length - 1]) return false;
    this.winter++;
    this.stars.fill(0);
    this.leave();
    return true;
  }
}
Ground.prototype.spotsAll = function () {
  return (this.every ??= [...this.kind.keys()].filter(i => this.kind[i] === CLEAR));
};
