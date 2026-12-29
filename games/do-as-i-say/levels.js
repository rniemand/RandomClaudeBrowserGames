// The 30 jobs. No rules. Ids are stored in saves, so never rename them.
//
// maps: one room, or two that the same program must do. In a map:
//   # wall   o furniture   . floor   > < ^ v the robot   r red rug   b blue rug
//   S sock   C cat   P plant   L lamp   D dish   K cake   Z sleeping baby, not to be touched. Small letters s and z: the same on a red or blue rug.
// answer: F forward, L left, R right, A do it, T the trick, 3(..) repeat, W(..) until there is a wall, r(..) b(..) only on that rug.
//   What comes after the bar is the trick itself.
// room: how many blocks fit into the robot's memory.

const CHAPTERS = [
  { name: 'One thing at a time', about: 'A program is a list of steps', can: 'FLRA' },
  { name: 'Again, again', about: 'A loop does steps over and over', can: 'FLRAN' },
  { name: 'New tricks', about: 'A function is a trick with a name', can: 'FLRANT' },
  { name: 'Until', about: 'One program for two rooms', can: 'FLRANW' },
  { name: 'Only if', about: 'The robot looks before it acts', can: 'FLRANWrb' },
];

const LEVELS = [
  { id: 'sock', maps: [['>.S']], room: 8, answer: 'FFA', say: 'There is a sock on the floor. Tell Rusty how to get there, and then to do it.', hint: 'Count the steps to the sock. Then: Do it.', yes: 'One sock, sir. I have ironed it.' },
  { id: 'corner', maps: [['>..', '##S']], room: 9, answer: 'FFRFA', say: 'Another sock, round the corner. Rusty turns on the spot.', hint: 'A turn does not move Rusty. After it, you still need a step.', yes: 'It does not match the first one. I checked.' },
  { id: 'pair', maps: [['>S.', '#.#', '#S#']], room: 10, answer: 'FARFFA', say: 'Two socks this time. Whose are they all?', hint: 'Do the first one on the way, before you turn.', yes: 'I have asked the socks. They will not say.' },
  { id: 'cat', maps: [['..C', '.o#', '^..']], room: 10, answer: 'FFRFFA', say: 'The cat wants to be stroked. Mind the furniture.', hint: 'Rusty looks up the page here. Go up first, then right.', yes: 'Purring found. Is it broken?' },
  { id: 'left', maps: [['P.<', '.##', '..D']], room: 12, answer: 'FFALFFLFFA', say: 'Water the plant, then wash the dish. Rusty’s left may not be your left!', hint: 'Pretend that you are Rusty. Which hand is on that side?', yes: 'I washed the plant and watered the dish. No? The other way round, then.' },
  { id: 'round', maps: [['v.S', '.o.', '..L']], room: 12, answer: 'FFLFFALFFA', say: 'Switch on the lamp, then pick up… yes. Another sock.', hint: 'Go down and round. Rusty turns left twice.', yes: 'Now I can see even more socks.' },

  { id: 'hall', maps: [['>.......S']], room: 5, answer: '8(F)A', say: 'What a long hall! Rusty’s memory only holds 5 blocks.', hint: 'Put one Forward inside a Repeat, and set the number with + and −.', yes: 'I counted eight steps. It was very exciting.' },
  { id: 'trail', maps: [['>SSSS']], room: 5, answer: '4(FA)', say: 'Someone undressed while walking.', hint: 'Step, do it, step, do it. What happens again and again?', yes: 'Four socks. Does somebody here have four feet?' },
  { id: 'garden', maps: [['v.P', '.o.', 'P.P']], room: 7, answer: '3(FFAL)', say: 'Three thirsty plants, one in each corner.', hint: 'One side is: forward, forward, do it, turn left. How many sides?', yes: 'They said thank you. I speak plant.' },
  { id: 'stairs', maps: [['>.###', '#..##', '##..#', '###.P']], room: 9, answer: '3(FRFL)FA', say: 'Down the stairs to the plant. Every step of the stairs is the same.', hint: 'One stair is: forward, right, forward, left.', yes: 'Bump, bump, bump. That is how I do stairs.' },
  { id: 'lamps', maps: [['v..L', '.oo.', '.oo.', 'L..L']], room: 7, answer: '3(3(F)AL)', say: 'A lamp in three corners. You can put a loop inside a loop!', hint: 'Along one side is 3 × Forward. Then do it, and turn left. Repeat all of that.', yes: 'It is now brighter than outside. I have closed the curtains.' },
  { id: 'shelves', maps: [['#DDD', '>...']], room: 10, answer: '3(FLFALLFL)', say: 'Three dirty dishes, each in its own corner. Go in, do it, and come out again.', hint: 'After doing it, turn left twice to turn round. End up facing the way you started.', yes: 'I went in and out. The dishes stayed in.' },

  { id: 'first', maps: [['>.S', '##.', 'P.C']], room: 9, can: 'FLRAT', answer: 'TRTRT|FFA', say: 'New! Teach Rusty a trick below, then use the star as often as you like.', hint: 'The trick could be: forward, forward, do it. Then the program only needs stars and turns.', yes: 'I know a trick! Shall I do it again? Please?' },
  { id: 'zigzag', maps: [['>.S##', '##.##', '##C.P']], room: 9, can: 'FLRAT', answer: 'TRTLT|FFA', say: 'Right, then left. A loop is no use here, but a trick is.', hint: 'It is the same trick as before. Only the turns between are different.', yes: 'The cat was on the way. Everything is on the cat’s way.' },
  { id: 'nooks', maps: [['#D##DD', '>.....']], room: 17, can: 'FLRAT', answer: 'FTFFFTFT|LFALLFL', say: 'Dishes in corners again, but not in a neat row.', hint: 'The trick: turn in, step, do it, turn round, step out, and face along the hall again.', yes: 'I found them by the smell. I have no nose.' },
  { id: 'long', maps: [['>...S####', '####.####', '####.####', '####.####', '####C...P']], room: 9, answer: 'TRTLT|4(F)A', say: 'Long halls. A trick can have a loop inside.', hint: 'Trick: repeat 4 × Forward, then do it.', yes: 'I walked twelve steps, and only had to think of one.' },
  { id: 'steps', maps: [['>.S####', '##.####', '##C.P##', '####.##', '####S.C', '######.', '######P']], room: 9, answer: '3(TRTL)|FFA', say: 'And a loop can have a trick inside.', hint: 'Star, right, star, left. Then again.', yes: 'Two cats. Or one cat, very fast.' },
  { id: 'crosses', maps: [['#S##P#', 'S^...L', '#S##D#']], room: 14, answer: '3(T)3(F)4(T)|FALLFR', say: 'Something on every side! Go out, do it, come back, and look to the next side.', hint: 'Trick: forward, do it, turn round, forward, right. Try it a few times and watch.', yes: 'I am dizzy, and everything is tidy. Those two belong together.' },

  { id: 'dark', maps: [['>..S'], ['>.....S']], room: 5, answer: 'W(F)A', say: 'Two rooms, one program! You cannot count the steps now.', hint: 'Put Forward inside “Until wall”. It stops by itself.', yes: 'I walked until I could not. That is my whole life.' },
  { id: 'bend', maps: [['>..', '##.', '##P'], ['>....', '####P']], room: 7, answer: '2(W(F)R)A', say: 'Both halls have a bend, but not in the same place.', hint: 'To the wall, turn right, to the wall, do it.', yes: 'Two plants watered. One of them was plastic.' },
  { id: 'sweep', maps: [['>SSS'], ['>S.SS.S']], room: 5, answer: 'W(FA)', say: 'Socks, and here and there no sock.', hint: 'Doing it where there is nothing does no harm.', yes: 'I also picked up nothing, twice. Very neatly.' },
  { id: 'corners', maps: [['v..L', '.oo.', '.oo.', 'L..L'], ['v....L', 'L....L']], room: 7, answer: '3(W(F)AL)', say: 'Lamps in the corners again, but the rooms are not the same size.', hint: 'You did this with 3 × Forward before. What can you use in its place?', yes: 'Let there be lamps.' },
  { id: 'cellar', maps: [['>.#', '#..', '##C'], ['>.###', '#..##', '##..#', '###..', '####C']], room: 8, answer: 'W(FRFL)A', say: 'The cat is at the bottom of the stairs. How many stairs? It depends.', hint: 'A whole stair can go inside “Until wall”.', yes: 'The cat came up by itself while I went down.' },
  { id: 'spiral', maps: [['>SS', 'SSS'], ['>SSS', 'SooS', 'SSSS']], room: 7, answer: '4(W(FA)R)', say: 'Socks EVERYWHERE. All along the walls.', hint: 'Do one whole side until the wall. Then turn right, and do that again.', yes: 'Fourteen socks. I shall knit them into one big sock.' },

  { id: 'rugs', maps: [['##P', '>.r', '###'], ['###', '>.b', '##P']], room: 10, answer: 'FFr(L)b(R)FA', say: 'Red rug, turn left. Blue rug, turn right. Rusty can look at the rug!', hint: 'What is inside “If red” only happens on a red rug. Add an “If blue” after it.', yes: 'I looked down, and I knew what to do.' },
  { id: 'path', maps: [['>.b##', '##.##', '##r.C'], ['##b.P', '##.##', '>.r##']], room: 9, answer: 'W(Fr(L)b(R))A', say: 'Follow the rugs. Red is left, blue is right, all the way to the wall.', hint: 'Forward, then look at both colours. All of that goes inside “Until wall”.', yes: 'Whoever laid these rugs was either lost, or a genius.' },
  { id: 'baby', maps: [['>szs'], ['>zssz.s']], room: 6, answer: 'W(Fr(A))', say: 'Shhh! Socks lie on red rugs. On blue rugs there are sleeping babies. Do NOT do the babies.', hint: 'Only do it if the rug is red.', yes: 'Whispering: all socks collected. No babies collected.' },
  { id: 'tiptoe', maps: [['>sZb', '###s', '###Z', '###s'], ['>.s.b', 's.Zsb']], room: 8, answer: 'W(Fr(A)b(R))', say: 'Red: pick up the sock. Blue: turn right. Bare floor: hush, a baby.', hint: 'Two Ifs, one after the other, with different things inside.', yes: 'One baby opened an eye. I pretended to be a fridge.' },
  { id: 'signs', maps: [['#P#P', '>r.r'], ['##C#CC', '>.r.rr']], room: 12, answer: 'W(Fr(LFALLFL))', say: 'A red rug means: something is waiting on the left. Go in and come out again.', hint: 'You know this one from the dishes: left, forward, do it, turn round, forward, left. It goes inside “If red”.', yes: 'Three cats now. They come through the wall, I think.' },
  { id: 'party', maps: [['#S#P##', '>r.rb#', '####rC', '####.#'], ['##P##', '>.rb#', '###.#', '#.rb#', '##K##']], room: 14, answer: 'W(Fr(LFALLFL)b(R))', say: 'Tonight is a party! Red: something on the left. Blue: turn right. The last thing is a surprise.', hint: 'It is the last program with one more If. Put it after “If red”, not inside.', yes: 'A cake! For me? It is my first birthday. I would cry, but I would rust.' },
];

// What Rusty says. {n} is a number.
const BONK = ['BONK. You said forward.', 'BONK. That was a wall. You did not mention a wall.', 'BONK. I did exactly as you said.', 'BONK. Forward is full.'];
const NOTHING = 'I did it. There was nothing there, so I did nothing. Very well, I think.';
const DIZZY = 'Round and round and round… I would do this for ever. Stop me with a different program.';
const WOKE = 'WAAAAH! You said do it. I did the baby.';
const LEFT = ['I am finished. The house is not: {n} to go.', 'That was everything you said. {n} to go.', 'Done! Except for {n}, which nobody told me about.'];

// Hats for Rusty, and the stars they cost. The names are stored in saves.
const HATS = [['none', 0, 'Bare head'], ['party', 6, 'Party hat'], ['chef', 14, 'Chef’s hat'], ['spin', 24, 'Propeller cap'], ['flower', 36, 'Sunflower'], ['straw', 48, 'Straw hat'], ['wizard', 62, 'Wizard hat'], ['duck', 76, 'A duck'], ['crown', 88, 'Crown']];
