// What lies in the water, what goes with what, and who has lost it. Data only: no rules, drawing or browser features.
//
// THINGS: name, tier (0 light and cheap to 8 huge), note for the notebook, art, and perhaps
//   place   found only there; without it, found everywhere
//   soft    not magnetic, so it has to be carried in something
//   holds   how many soft things it can carry
//   fuse    seconds before it goes off once it is lifted
//   worth   how much more it pays than others of its tier
//   often   how much more often it turns up
//
// Art is a list of shapes in a box from -10 to 10, back to front: 'colour and width|path'.
//   'i|...' filled and outlined, 'i2|...' a line 2 wide with an outline, and a dot in front leaves out the outline.
//   In a path, o(x,y,r) is a circle and b(x,y,w,h) a box.
// Colours are in art.js (INKS).

const THINGS = {
  nail: { name: 'nail', plural: 'nails', tier: 0, often: 1.2, note: 'Somewhere a shelf is not where it was.', art: ['i2.4|M-6 6L4-4', 'i2.4|M1-8L8-1'] },
  cap: { name: 'bottle cap', plural: 'bottle caps', tier: 0, note: 'Twist off, it says. Somebody used their teeth.', art: ['R|M0-8L3-7L6-6L7-3L8 0L7 3L6 6L3 7L0 8L-3 7L-6 6L-7 3L-8 0L-7-3L-6-6L-3-7Z', '.w1.4|o(0,0,4.2)'] },
  spoon: { name: 'spoon', plural: 'spoons', tier: 0, note: 'Bent, but not by the power of the mind.', art: ['i2.2|M0 0L6 8', 'i|M-7-8C-2-11 3-5 1 0C-4 2-10-3-7-8Z'] },
  fork: { name: 'fork', plural: 'forks', tier: 0, note: 'Four prongs. Three opinions.', art: ['i2.2|M0 1L6 9', 'i1.6|M-8-4L-3 2L1 0L2-3L-4-9M-6-6L-1 0M-5-7.500L0-1'] },
  key: { name: 'key', plural: 'keys', tier: 1, note: 'It opens something. Good luck.', art: ['b2.2|M0 0L7 7M7 7L9 5M4.500 4.500L6.500 2.500', 'b2.4|o(-4,-4,4)'] },
  tin: { name: 'tin can', plural: 'tin cans', tier: 1, often: 1.2, note: 'The label has gone. Could be peaches, could be dog food.', art: ['i|M-6-7L-6 7C-6 10 6 10 6 7L6-7Z', 'd|M-6-7C-6-10 6-10 6-7C6-4-6-4-6-7Z', '.R|b(-6,-2,12,6)', '.w1|M-6-2L6-2M-6 4L6 4'] },
  boot: { name: 'steel-toed boot', plural: 'steel-toed boots', tier: 1, note: 'Size nine, left. They are always left.', art: ['r|M-5-9L2-9L2 1C5 2 9 3 9 7L-6 7Z', 'i|M4 2C8 3 9 4 9 7L3 7Z', '.k1.6|M-6 8L9 8', '.w1|M-2-5L2-5M-2-2L2-2'] },
  scissors: { name: 'pair of scissors', plural: 'pairs of scissors', tier: 1, note: 'Somebody ran with them, and look what happened.', art: ['i2|M-4 3L6-9M4 3L-6-9', 'R2.2|o(-5,6,3)', 'R2.2|o(5,6,3)'] },
  padlock: { name: 'padlock', plural: 'padlocks', tier: 2, note: 'Two sets of initials and a heart. The heart has rusted.', art: ['i2.6|M-4 0L-4-4C-4-10 4-10 4-4L4 0', 'b|b(-7,-1,14,10)', '.k|o(0,3,1.7)', '.k1.6|M0 3L0 6.500'] },
  bucket: { name: 'bucket', plural: 'buckets', tier: 2, holds: 3, note: 'It carries things a magnet will not touch. Handy, that.', art: ['i1.5|M-7-5C-6-11 6-11 7-5', 'i|M-8-5L-5 9L5 9L8-5Z', 'd|M-8-5C-6-8 6-8 8-5C6-2-6-2-8-5Z', '.d1|M-7 1L7 1'] },
  horseshoe: { name: 'horseshoe', plural: 'horseshoes', tier: 2, note: 'Lucky for everybody except the horse.', art: ['d3.6|M-4 8C-10-2-6-8 0-8C6-8 10-2 4 8', '.w1|M-6.500 1L-6.400 1.100M-5-4L-4.900-4M6.500 1L6.400 1.100M5-4L4.900-4M0-8L.1-8'] },
  wheel: { name: 'bicycle wheel', plural: 'bicycle wheels', tier: 3, note: 'Buckled into the shape of a crisp.', art: ['k2|o(0,0,8.4)', '.i.8|M-8 0L8 0M0-8L0 8M-6-6L6 6M-6 6L6-6', 'i|o(0,0,1.8)'] },
  anvil: { name: 'anvil', plural: 'anvils', tier: 5, note: 'Last seen above a coyote.', art: ['d|M-10-6L-5-6L-5-8L9-8L9-3C4-3 3 0 3 2L6 6L6 8L-6 8L-6 6L-3 2C-3-2-8-1-10-6Z', '.i1.2|M-4-7L8-7'] },
  bike: { name: 'bicycle', plural: 'bicycles', tier: 4, often: 1.1, note: 'Every canal has at least one. It may be the law.', art: ['k1.6|o(-5.500,4,4.200)', 'k1.6|o(5.500,4,4.200)', 'R1.6|M-5.500 4L-2-3L4-3L0 4L-5.500 4M0 4L-3-5M5.500 4L3-7', 'k1.6|M-5-5.500L-1-5.500M3-7L6-7'] },
  trolley: { name: 'shopping trolley', plural: 'shopping trolleys', tier: 5, holds: 4, often: 1.2, note: 'It has travelled two miles from the shop, and it pulled to the left the whole way.', art: ['i1.3|M-10-8L-7-8L-4 3L7 3L9-6L-6.500-6', '.i.8|M-6-3L8-3M-5 0L7.500 0M-3-6L-1 3M1-6L2 3M5-6L5 3', 'R1.6|M-10-8L-7-8', 'k|o(-3,7,2)', 'k|o(6,7,2)', 'i1.2|M-4 3L-3 5M7 3L6 5'] },
  safe: { name: 'safe', plural: 'safes', tier: 6, note: 'Empty. Whoever threw it in knew that.', art: ['G|b(-9,-9,18,17)', 'g|b(-6.500,-6.500,13,12)', 'b|o(0,-.5,3.200)', '.k1|M0-3L0 2M-2.500-.5L2.500-.5', 'd|b(-8,8,4,2)', 'd|b(4,8,4,2)'] },
  bomb: { name: 'old bomb', plural: 'old bombs', tier: 3, fuse: 8, worth: 5, often: 0.35, note: 'It ticks when you pick it up. The army pays well for it, in one piece.', art: ['d|M-4-3C-7 0-7 7 0 10C7 7 7 0 4-3Z', 'R|M-5-9L5-9L3-3L-3-3Z', '.w1.4|M-5.500 2L5.500 2'] },
  duck: { name: 'rubber duck', plural: 'rubber ducks', tier: 1, soft: true, worth: 4, often: 0.7, note: 'It has been watching all of this.', art: ['y|M-8 2C-9 8 7 9 8 2C9-1 5 0 3 1C6-3 4-9-1-9C-6-9-7-3-4 0C-7 0-8 0-8 2Z', 'O|M-5-6L-9-4L-5-3Z', '.k|o(-2,-6,1)'] },
  ring: { name: 'wedding ring', plural: 'wedding rings', tier: 2, soft: true, worth: 5, often: 0.35, note: 'Gold does not stick to magnets. Neither, it seems, did they.', art: ['y2.4|o(0,2,6)', 'w|M0-9L4-6L0-2L-4-6Z'] },
  teeth: { name: 'set of false teeth', plural: 'sets of false teeth', tier: 1, soft: true, worth: 5, often: 0.45, note: 'Still smiling.', art: ['p|M-9-5C-6-9 6-9 9-5L8 0L-8 0Z', 'p|M-8 1L8 1L9 5C6 9-6 9-9 5Z', 'w|M-7-3L7-3L6 0L-6 0Z', 'w|M-6 1L6 1L7 4L-7 4Z', '.k.7|M-3-3L-3 4M0-3L0 4M3-3L3 4'] },

  bed: { name: 'brass bedstead', plural: 'brass bedsteads', tier: 5, place: 'basin', note: 'Whoever dumped it had made their bed.', art: ['b1.7|M-9 9L-9-5C-9-9 9-9 9-5L9 9M-9 4L9 4', 'b1.2|M-5-7L-5 4M0-8L0 4M5-7L5 4', 'b|o(-9,-6,1.800)', 'b|o(9,-6,1.800)'] },
  pram: { name: 'pram', plural: 'prams', tier: 4, place: 'basin', holds: 3, note: 'No baby. We checked twice.', art: ['B|M-8-2L8-2C8 5-6 5-8-2Z', 'B|M-8-2C-8-9-1-10 1-9L0-2Z', 'i1.4|M8-2L10-7', 'k1.5|o(-4,7,2.400)', 'k1.5|o(5,7,2.400)'] },
  tap: { name: 'brass tap', plural: 'brass taps', tier: 2, place: 'basin', note: 'It was running. It got away.', art: ['b|M-9-3L2-3C7-3 7 2 7 6L3 6C3 3 3 2 0 2L-9 2Z', 'b2|M-3-3L-3-7M-7-8L1-8', '.B|M5 7.500C7 10 3 10 5 7.500Z'] },

  whistle: { name: 'guard’s whistle', plural: 'guard’s whistles', tier: 0, place: 'station', note: 'Blow it and three people check their watches.', art: ['b|M-9-5L3-5C9-5 9 6 3 6C-2 6-2 1-2 0L-9 0Z', '.k|b(-4,-5,3,2.500)', '.k|o(3,.5,1.500)'] },
  lantern: { name: 'railway lantern', plural: 'railway lanterns', tier: 2, place: 'station', note: 'Red for stop, green for go, green all over for canal.', art: ['d1.6|M-4-6C-4-11 4-11 4-6', 'd|M-5-6L5-6L6-3L-6-3Z', 'y|b(-5,-3,10,9)', 'd|b(-6,6,12,3)', 'R|o(0,1.500,2.800)'] },
  suitcase: { name: 'suitcase', plural: 'suitcases', tier: 2, place: 'station', holds: 3, note: 'It went to Crewe. Its owner went to Spain.', art: ['r2|M-3-6L-3-8L3-8L3-6', 'r|b(-9,-6,18,14)', '.b|b(-7,-6,2,14)', '.b|b(5,-6,2,14)', '.w|b(-3,-2,6,4)'] },
  clock: { name: 'station clock', plural: 'station clocks', tier: 4, place: 'station', note: 'Right twice a day, which beats the trains.', art: ['G|o(0,0,9.200)', 'w|o(0,0,7)', '.k1.2|M0 0L0-5M0 0L3.500 2', '.k.8|M0-6.500L0-5.500M6.500 0L5.500 0M0 6.500L0 5.500M-6.500 0L-5.500 0'] },
  signal: { name: 'signal arm', plural: 'signal arms', tier: 5, place: 'station', note: 'It says stop. Nobody down here did.', art: ['w|b(-9,-9,3.500,19)', 'R|M-8-7L10-9L10-3L-8-2Z', '.w1.8|M6-8.500L6-3', 'g|o(-7,-4.500,2)'] },
  driver: { name: 'engine wheel', plural: 'engine wheels', tier: 6, place: 'station', note: 'The rest of the engine is presumably managing.', art: ['d2.6|o(0,0,8)', 'R1.8|M-7 0L7 0M0-7L0 7M-5-5L5 5M-5 5L5-5', 'd|o(0,0,2.600)', 'i2|M0 0L6 4'] },

  mug: { name: 'tin mug', plural: 'tin mugs', tier: 0, place: 'market', holds: 1, note: 'World’s Best Dad. Runner-up.', art: ['w1.8|M5-4C11-5 11 5 5 4', 'w|b(-7,-7,12,14)', '.B1.4|M-7-6.500L5-6.500'] },
  grater: { name: 'cheese grater', plural: 'cheese graters', tier: 1, place: 'market', note: 'The pike uses it to scratch its back.', art: ['d1.6|M-2-7L-2-10L2-10L2-7', 'i|M-4-7L4-7L7 9L-7 9Z', '.k1.3|M-2-3L-1.900-3M2-3L2.100-3M-3 1L-2.900 1M0 1L.1 1M3 1L3.100 1M-4 5L-3.900 5M0 5L.1 5M4 5L4.100 5'] },
  pan: { name: 'frying pan', plural: 'frying pans', tier: 2, place: 'market', holds: 2, note: 'Out of it, and into the canal.', art: ['k2.4|M3-3L10-10', 'd|o(-2,2,7.500)', 'k|o(-2,2,5.500)', '.d1|M-5 0C-4-2-2-3 0-2'] },
  kettle: { name: 'kettle', plural: 'kettles', tier: 2, place: 'market', holds: 1, note: 'It has been in water for sixty years and is still not on.', art: ['k1.8|M-4-4C-5-11 5-11 4-4', 'c|M5 1L10-4L10-1L6 6Z', 'c|M-7 8C-9 0-5-4 0-4C5-4 9 0 7 8Z', 'k|o(0,-4.500,1.300)'] },
  weight: { name: 'grocer’s weight', plural: 'grocer’s weights', tier: 3, place: 'market', worth: 0.9, note: 'Marked seven pounds. Weighs six.', art: ['b2.2|M-3-5C-4-10 4-10 3-5', 'b|M-6-5L6-5L8 8L-8 8Z', '.k1.4|M-3-1L3-1L-1 6'] },
  till: { name: 'cash register', plural: 'cash registers', tier: 4, place: 'market', note: 'NO SALE.', art: ['b|M-5-9L5-9L5-3L-5-3Z', '.w|b(-3.500,-7.500,7,3)', 'b|M-8-3L8-3L9 4L-9 4Z', '.k1.4|M-5-1L-4.900-1M-1.500-1L-1.400-1M2-1L2.100-1M5-1L5.100-1M-5 2L-4.900 2M-1.500 2L-1.400 2M2 2L2.100 2M5 2L5.100 2', 'r|b(-10,4,20,5)', '.b|o(0,6.500,1)'] },
  stove: { name: 'kitchen range', plural: 'kitchen ranges', tier: 6, place: 'market', note: 'There is a pie in it. There was a pie in it.', art: ['k|b(4,-10,4,5)', 'd|b(-9,-6,18,14)', 'k|b(-6.500,-2,8,7)', '.O|M-5 4C-5 1-3 2-2.500-1C-1 1 0 2 0 4Z', '.b|o(5,-1,1.300)', '.b|o(5,3,1.300)', 'd|b(-10,-7,20,2)'] },

  bolt: { name: 'nut and bolt', plural: 'nuts and bolts', tier: 0, place: 'gasworks', note: 'Together after all this time.', art: ['i3|M-3-3L7 7', 'i|M-9-4L-7-8L-3-9L0-6L-2-2L-6-1Z', 'b|M1 5L2 1L6 1L8 4L6 8L2 8Z'] },
  spanner: { name: 'spanner', plural: 'spanners', tier: 1, place: 'gasworks', note: 'Thrown into the works. Missed.', art: ['i3|M-4-4L5 5', 'i|M-9-6L-6-4L-4-6L-6-9C-1-10 1-4-2-2C-5 0-10-1-9-6Z', 'i|o(6,6,3)', '.k|o(6,6,1.300)'] },
  gauge: { name: 'pressure gauge', plural: 'pressure gauges', tier: 2, place: 'gasworks', note: 'The needle is in the red. So is everything else down here.', art: ['b|b(-2,5,4,5)', 'b|o(0,-1,8)', 'w|o(0,-1,6)', '.R1.6|M4-4.500C5.500-2 5.500 0 4 2.500', '.k1.2|M0-1L4-3'] },
  valve: { name: 'valve wheel', plural: 'valve wheels', tier: 3, place: 'gasworks', note: 'Do not turn, it says. Somebody turned it.', art: ['R2.4|o(0,0,7.600)', 'R1.8|M-7 0L7 0M-3.500-6L3.500 6M3.500-6L-3.500 6', 'd|o(0,0,2.200)'] },
  bulb: { name: 'light bulb', plural: 'light bulbs', tier: 2, soft: true, worth: 4, place: 'gasworks', often: 0.8, note: 'Not a scratch on it. Please be careful.', art: ['w|M-3 4C-3 1-7-1-7-4C-7-11 7-11 7-4C7-1 3 1 3 4Z', '.O1|M-2 3L-3-3L0-1L3-3L2 3', 'i|b(-3,4,6,5)', '.k.8|M-3 6.500L3 6.500'] },
  motor: { name: 'electric motor', plural: 'electric motors', tier: 5, place: 'gasworks', note: 'Turns over in its sleep.', art: ['i2.4|M8 0L11 0', 'G|b(-8,-6,16,12)', '.k1|M-5-6L-5 6M-2-6L-2 6M1-6L1 6M4-6L4 6', 'd|b(-6,6,12,3)', 'c|b(-3,-9,6,3)'] },
  boiler: { name: 'boiler', plural: 'boilers', tier: 7, place: 'gasworks', note: 'It once heated the baths, the library and, briefly, the sky.', art: ['d|b(3,-10,4,6)', 'c|M-10-3C-10-6-8-6-6-6L6-6C9-6 10-4 10-2L10 4C10 7 8 7 6 7L-6 7C-9 7-10 6-10 3Z', '.k1|M-4-6L-4 7M4-6L4 7', 'k|o(0,1,2.600)', '.O|o(0,1,1.500)', 'd|b(-8,7,4,3)', 'd|b(4,7,4,3)'] },

  hinge: { name: 'church hinge', plural: 'church hinges', tier: 1, place: 'cathedral', note: 'The door has been a bit drafty since 1540.', art: ['d2|M-7 0L4 0M4 0C8-1 9-5 6-7M4 0C8 1 9 5 6 7M0 0L2-4M0 0L2 4', 'd|b(-10,-5,4,10)', '.i1|M-8-3L-7.900-3M-8 3L-7.900 3'] },
  candlestick: { name: 'candlestick', plural: 'candlesticks', tier: 2, place: 'cathedral', note: 'In the canal, with the lead piping.', art: ['w|b(-1.800,-9,3.600,8)', '.O|M0-12C2-10 1-9 0-9C-1-9-2-10 0-12Z', 'b|M-5-2L5-2L3 1L-3 1Z', 'b|b(-1.300,1,2.600,5)', 'b|M-6 9C-5 5 5 5 6 9Z'] },
  goblet: { name: 'goblet', plural: 'goblets', tier: 2, place: 'cathedral', holds: 2, note: 'If you drink from it you will live for ever, or at least be off work on Monday.', art: ['b|M-6-9L6-9C7-1 3 2 0 2C-3 2-7-1-6-9Z', 'b|b(-1.200,2,2.400,5)', 'b|M-5 9C-4 6 4 6 5 9Z', '.R|o(0,-4,1.700)'] },
  pipe: { name: 'organ pipe', plural: 'organ pipes', tier: 3, place: 'cathedral', note: 'B flat. Very flat, since the lorry.', art: ['i|M-3-10L3-10L3 5L0 10L-3 5Z', 'k|M-2.500 1L2.500 1L1.500 4L-1.500 4Z', '.w1|M-1.500-9L-1.500-1'] },
  cock: { name: 'weathercock', plural: 'weathercocks', tier: 4, place: 'cathedral', note: 'It points down. Outlook: wet.', art: ['d1.6|M0 3L0 10M-6 7L6 7', 'b|M-9-7C-10 0-6 4 0 4C6 4 7-1 6-4L9-4L6-8C3-9 2-6 2-4C-1-2-4-3-5-6C-6-9-8-9-9-7Z', 'R|M4-8L5-11L6-9L8-10L7-7Z', '.k|o(5.500,-6,.8)'] },
  bell: { name: 'church bell', plural: 'church bells', tier: 6, place: 'cathedral', note: 'Ask not for whom it tolled. It fell off.', art: ['b2|M-2-8C-2-11 2-11 2-8', 'k|o(0,8,2.200)', 'b|M-3-8L3-8C6-6 5 2 9 7L-9 7C-5 2-6-6-3-8Z', '.r1|M-6 3L6 3'] },
  angel: { name: 'iron angel', plural: 'iron angels', tier: 5, place: 'cathedral', worth: 1.2, note: 'Fallen.', art: ['w|M-2-2C-9-9-11-3-9 3C-6 1-4 2-2 3Z', 'w|M2-2C9-9 11-3 9 3C6 1 4 2 2 3Z', 'i|M-2-3L2-3L5 9L-5 9Z', 'i|o(0,-5,2.600)', 'y1.2|M-3-9C-2-11 2-11 3-9C2-8-2-8-3-9Z'] },

  hook: { name: 'boat hook', plural: 'boat hooks', tier: 1, place: 'harbour', note: 'You were fishing for it. It was fishing for you.', art: ['i2.2|M2-9L2 3C2 9-7 9-7 2L-4 4', 'b1.6|o(2,-9,1.200)'] },
  chain: { name: 'length of chain', plural: 'lengths of chain', tier: 3, place: 'harbour', note: 'One weak link, and it is not telling which.', art: ['d2|M-9-7C-6-10-2-6-4-4C-6-2-11-5-9-7Z', 'd2|M-4-3C-1-6 3-2 1 0C-1 2-6-1-4-3Z', 'd2|M1 1C4-2 8 2 6 4C4 6-1 3 1 1Z', 'd2|M6 6C7 5 10 7 9 9'] },
  pot: { name: 'lobster pot', plural: 'lobster pots', tier: 3, place: 'harbour', holds: 3, note: 'The lobster asked to stay.', art: ['r|M-9 8L-9 0C-9-9 9-9 9 0L9 8Z', '.w.9|M-9 0L9 0M-9 4L9 4M-5-5L-5 8M0-7L0 8M5-5L5 8', 'k|o(0,2,2.400)', 'O1.4|M-3-7L-1-10'] },
  helmet: { name: 'diving helmet', plural: 'diving helmets', tier: 4, place: 'harbour', holds: 3, note: 'One careful owner.', art: ['c|M-9 9C-9 5-7 5-6 4L6 4C7 5 9 5 9 9Z', 'c|o(0,-2,7.600)', 'b|o(0,-2,4.600)', 'B|o(0,-2,3.300)', '.w1|M-1.500-3.500L0-4', 'b|o(-7,-3,1.400)', 'b|o(7,-3,1.400)'] },
  anchor: { name: 'anchor', plural: 'anchors', tier: 5, place: 'harbour', note: 'There is a very fast ship somewhere.', art: ['d2.4|M0-5L0 9M-5-3L5-3M-9 3C-8 11 8 11 9 3', 'd|M-10 5L-9 0L-6 4Z', 'd|M10 5L9 0L6 4Z', 'd1.8|o(0,-7.500,2)'] },
  propeller: { name: 'propeller', plural: 'propellers', tier: 6, place: 'harbour', note: 'Going nowhere, in circles.', art: ['b|M0 0C-6-3-6-11 0-10C5-9 3-4 0 0Z', 'b|M0 0C6-3 12 2 8 6C5 10 2 5 0 0Z', 'b|M0 0C0 6-7 10-9 6C-11 2-5 0 0 0Z', 'd|o(0,0,2.500)'] },
  message: { name: 'message in a bottle', plural: 'messages in bottles', tier: 2, soft: true, worth: 6, place: 'harbour', often: 0.7, note: '“Please send more bottles.”', art: ['g|M-2-10L2-10L2-5C6-3 6 0 6 9L-6 9C-6 0-6-3-2-5Z', 'w|b(-3,-1,6,8)', '.k.8|M-1.500 1L1.500 1M-1.500 3L1.500 3', 'r|b(-2,-11,4,3)'] },

  arrow: { name: 'arrowhead', plural: 'arrowheads', tier: 0, place: 'moat', note: 'Missed the castle. How do you miss a castle?', art: ['d|M0-10L7 4L2 2L2 9L-2 9L-2 2L-7 4Z', '.i1|M0-7L0 1'] },
  sword: { name: 'sword', plural: 'swords', tier: 3, place: 'moat', note: 'No lady. No lake, strictly speaking. Still counts.', art: ['i2.8|M3-3L-8 8', 'b2|M-2-5L5 2', 'r2|M2-2L7-7', 'b|o(7.500,-7.500,2)'] },
  helm: { name: 'knight’s helm', plural: 'knight’s helms', tier: 3, place: 'moat', holds: 2, note: 'Slightly dented, from the inside.', art: ['R|M0-8C2-14 9-9 5-5Z', 'i|M-7 9L-7-1C-7-10 7-10 7-1L7 9Z', '.k1.8|M-5-1L5-1', '.k1|M0-1L0 8M-3 3L-2.900 3M-3 6L-2.900 6M3 3L3.100 3M3 6L3.100 6'] },
  shield: { name: 'shield', plural: 'shields', tier: 4, place: 'moat', note: 'A lion, or a very upset dog.', art: ['R|M-8-8L8-8L8 0C8 6 2 9 0 10C-2 9-8 6-8 0Z', 'y|M-3-4L0-6L4-4L3 0L4 5L1 2L-2 5L-2 0L-5-1Z', '.i1.2|M-6.500-6.500L6.500-6.500'] },
  crown: { name: 'crown', plural: 'crowns', tier: 4, soft: true, worth: 4, place: 'moat', often: 0.6, note: 'Uneasy lies the head that lost it.', art: ['y|M-9-6L-4 0L0-8L4 0L9-6L7 7L-7 7Z', '.R|o(0,3,1.700)', '.B|o(-4.500,3.500,1.200)', '.B|o(4.500,3.500,1.200)'] },
  cannon: { name: 'cannon', plural: 'cannons', tier: 6, place: 'moat', note: 'Loaded. With mud, mostly.', art: ['d|M-9 1L-8-4L9-8L10-3L-6 4Z', 'k|o(9.500,-5.500,1.600)', 'r2|o(-2,5,4)', '.r1.2|M-6 5L2 5M-2 1L-2 9'] },
  gate: { name: 'portcullis', plural: 'portcullises', tier: 7, place: 'moat', note: 'It came down very suddenly, they say, and kept going.', art: ['d1.9|M-8-9L-8 8M-2.700-9L-2.700 8M2.700-9L2.700 8M8-9L8 8M-9-7L9-7M-9-1.500L9-1.500M-9 4L9 4', 'i|M-9.500 7L-6.500 7L-8 10Z', 'i|M-4.200 7L-1.200 7L-2.700 10Z', 'i|M1.200 7L4.200 7L2.700 10Z', 'i|M6.500 7L9.500 7L8 10Z'] },

  trident: { name: 'trident', plural: 'tridents', tier: 3, place: 'sea', note: 'The owner will be cross.', art: ['b2.2|M0-3L0 10M-6-9L-6-4C-6-1 6-1 6-4L6-9M0-10L0-2'] },
  star: { name: 'fallen star', plural: 'fallen stars', tier: 5, place: 'sea', worth: 1.6, note: 'Solid iron. Somebody wished on this.', art: ['d|M0-10L3-3L10-3L5 2L7 9L0 5L-7 9L-5 2L-10-3L-3-3Z', '.O|o(-1,0,1.600)', '.O|o(3,2,1)', '.i|o(1,-4,1)'] },
  chest: { name: 'treasure chest', plural: 'treasure chests', tier: 5, place: 'sea', holds: 6, note: 'X marks the spot where it was.', art: ['y|M-7-1C-4-5 4-5 7-1Z', 'r|M-9-3C-9-10 9-10 9-3L9-2L-9-4Z', 'r|b(-9,-1,18,10)', '.b|b(-6,-1,2,10)', '.b|b(4,-1,2,10)', 'b|b(-2,0,4,4)'] },
  satellite: { name: 'satellite', plural: 'satellites', tier: 6, place: 'sea', note: 'It would like to report a leak.', art: ['i1.6|M-4 0L4 0', 'B|b(-10,-4,6,8)', 'B|b(4,-4,6,8)', '.w.7|M-7-4L-7 4M-10 0L-4 0M7-4L7 4M4 0L10 0', 'b|b(-3,-5,6,10)', 'w|M-4-6C-3-10 3-10 4-6Z'] },
  pearl: { name: 'pearl', plural: 'pearls', tier: 3, soft: true, worth: 5, place: 'sea', note: 'The oyster wants it noted that this was a bad day.', art: ['p|M-10 3C-9-5 9-5 10 3C8 10-8 10-10 3Z', '.r.9|M-6 8L-5 0M0 9L0-1M6 8L5 0', 'w|o(0,0,5)', '.p|o(-1.500,-1.500,1.400)'] },
  sub: { name: 'submarine', plural: 'submarines', tier: 8, place: 'sea', note: 'They were very good about it.', art: ['i1.4|M1-6L1-10L4-10', 'y|b(-3,-6,7,5)', 'y|M-10 2C-10-3-6-3-2-3L5-3C9-3 10 0 10 2C10 5 8 7 4 7L-4 7C-8 7-10 5-10 2Z', 'B|o(-5,2,1.700)', 'B|o(0,2,1.700)', 'B|o(5,2,1.700)', 'd|M-10 0L-12-3L-12 7L-10 4Z'] },
};

// Things that belong together. Bringing them up in one haul makes that haul worth more, and the first time counts for good.
// `hint` is shown before it is found.
const REUNIONS = {
  setting: { name: 'Table for one', needs: { fork: 1, spoon: 1 }, hint: 'A lonely supper', told: 'Soup or stew. At last there is a choice.' },
  ringof: { name: 'Caretaker', needs: { key: 3 }, hint: 'Which one was it?', told: 'It is always the last one you try, so start with that.' },
  locked: { name: 'Two of a kind', needs: { key: 1, padlock: 1 }, hint: 'It has to fit something', told: 'Click. After thirty years, click.' },
  pair: { name: 'A pair at last', needs: { boot: 2 }, hint: 'The other shoe drops', told: 'Both left. Never mind.' },
  bath: { name: 'Bath night', needs: { duck: 1, bucket: 1 }, hint: 'Something yellow in something round', told: 'The water is cold and brown, but the company is good.' },
  married: { name: 'Golden wedding', needs: { ring: 1, teeth: 1 }, hint: 'Till death, and somewhat after', told: 'Fifty years, and she still says he never listens.' },
  shop: { name: 'The big shop', needs: { trolley: 1, tin: 3 }, hint: 'Ten items or fewer', told: 'Unexpected item in the canal area.' },
  forged: { name: 'Farrier', needs: { anvil: 1, horseshoe: 1, nail: 1 }, hint: 'For want of a nail', told: 'The kingdom was saved. The horse was not told.' },
  inside: { name: 'The inside job', needs: { safe: 1, bomb: 1 }, hint: 'You were only supposed to blow the doors', told: 'The door was open the whole time.' },
  spare: { name: 'Tandem', needs: { bike: 2 }, hint: 'Built for two', told: 'They were riding side by side, holding hands.' },
  sleep: { name: 'Breakfast in bed', needs: { bed: 1, spoon: 1, tin: 1 }, hint: 'A lie-in with peaches', told: 'It was dog food.' },
  baby: { name: 'Quackers', needs: { pram: 1, duck: 1 }, hint: 'Everybody says it has your eyes', told: 'Mother and duckling are doing well.' },
  plumb: { name: 'Drip', needs: { tap: 2, bucket: 1 }, hint: 'Hot and cold', told: 'Both cold.' },
  aboard: { name: 'All aboard', needs: { whistle: 1, lantern: 1 }, hint: 'A noise and a light', told: 'The 6:40 leaves from under platform two.' },
  luggage: { name: 'Left luggage', needs: { suitcase: 2, key: 1 }, hint: 'Did you pack these yourself?', told: 'Swimming trunks. He would have been needing those.' },
  late: { name: 'The 8:15', needs: { clock: 1, driver: 1 }, hint: 'Late, but in good time', told: 'We apologise for the delay, which was caused by a canal.' },
  tea: { name: 'Elevenses', needs: { kettle: 1, mug: 1, spoon: 1 }, hint: 'A hot drink, stirred', told: 'Milk? There is something white floating in it already.' },
  english: { name: 'Full English', needs: { pan: 1, fork: 1, tin: 1 }, hint: 'Beans are involved', told: 'Fried in what, we did not ask.' },
  toast: { name: 'Cheese on toast', needs: { stove: 1, grater: 1 }, hint: 'Grate, then grill', told: 'The oldest cheese ever recorded.' },
  change: { name: 'Exact change', needs: { till: 1, weight: 1 }, hint: 'The honest grocer', told: 'He was not.' },
  tight: { name: 'Righty tighty', needs: { spanner: 1, bolt: 2 }, hint: 'Lefty loosey', told: 'Nobody move. It is holding.' },
  steam: { name: 'Under pressure', needs: { gauge: 1, valve: 1, boiler: 1 }, hint: 'Do not turn it', told: 'It went up one, then it went up all at once.' },
  idea: { name: 'Bright idea', needs: { bulb: 1, motor: 1 }, hint: 'A thought, and the power to have it', told: 'What if we did not throw things in the canal?' },
  supper: { name: 'Candlelit supper', needs: { candlestick: 1, goblet: 1, fork: 1 }, hint: 'Dinner with a bishop', told: 'He brought his own fish.' },
  evensong: { name: 'Evensong', needs: { bell: 1, pipe: 1 }, hint: 'One rings and one hums', told: 'Every heron on the bank took off its hat.' },
  fallen: { name: 'Pride', needs: { angel: 1, cock: 1 }, hint: 'Both were higher up once', told: 'Each says that the other one slipped first.' },
  line: { name: 'Hook, line and sinker', needs: { hook: 1, chain: 1, anchor: 1 }, hint: 'The whole story, swallowed', told: 'It was this big. No, really, bring a tape measure.' },
  post: { name: 'Second class', needs: { message: 1, boot: 1 }, hint: 'The postman always walks twice', told: 'Four to six working decades.' },
  deep: { name: 'Mind the bends', needs: { helmet: 1, propeller: 1 }, hint: 'A brave head and a sharp turn', told: 'He came up slowly. The boat did not.' },
  bathknight: { name: 'Knight of the Bath', needs: { helm: 1, duck: 1 }, hint: 'Arise, Sir Quack', told: 'He fought bravely and floated well.' },
  stone: { name: 'The once and future', needs: { sword: 1, anvil: 1 }, hint: 'Pull it out and see', told: 'You are now king of England. There is paperwork.' },
  king: { name: 'Hail', needs: { crown: 1, shield: 1 }, hint: 'Long may he float', told: 'He dressed quickly and left by the moat.' },
  siege: { name: 'Knock knock', needs: { cannon: 1, gate: 1 }, hint: 'Who is there?', told: 'Cannon. Cannon who? Cannon you open the gate?' },
  neptune: { name: 'His nibs', needs: { trident: 1, pearl: 1 }, hint: 'Lord of all this', told: 'He wants it back by Tuesday.' },
  jones: { name: 'The locker', needs: { chest: 1, key: 2 }, hint: 'Mr Jones will see you now', told: 'A gym kit. All that singing, for a gym kit.' },
  contact: { name: 'First contact', needs: { satellite: 1, star: 1 }, hint: 'One went up and one came down', told: 'They waved.' },
  yellow: { name: 'We all live in it', needs: { sub: 1, duck: 1 }, hint: 'Yellow, twice', told: 'The duck is the captain. Everybody seems happier.' },
};

// Who pins notices to the board.
const PEOPLE = ['Mrs Pell', 'Old Tam', 'Councillor Hobb', 'The twins at number 9', 'Dr Osei', 'Aunt Bea', 'Len from the lock', 'Miss Farthing', 'The vicar', 'Big Sal', 'A man called Kev', 'The school', 'Nana Jo', 'Mr Abara', 'The night porter', 'Dilys', 'Captain Prewitt', 'The museum'];

