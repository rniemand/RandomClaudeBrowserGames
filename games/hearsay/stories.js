// Hearsay: what went wrong in Nether Mutter. One story for each case of the year, in order, eight to a season.
// `truth` is told at the end. {who} becomes the names of the liars.
const STORIES = [
  // Spring
  { title: 'The Loose Geese', crime: 'Somebody left the goose pen open, and forty geese spent the morning in the chapel.', truth: '{who} only wanted to look at one goose.' },
  { title: 'The Bitten Bun', crime: 'The prize bun was judged at noon. By one it had a bite out of it.', truth: '{who} thought it was a sample.' },
  { title: 'A Bell at Midnight', crime: 'The chapel bell rang thirteen times in the night, and the whole village got dressed.', truth: '{who} leaned on the rope to do up a boot.' },
  { title: 'The Blue Sheep', crime: 'The flock came down from the hill this morning. It is blue.', truth: '{who} had a little paint left over.' },
  { title: 'The Missing Rung', crime: 'Every ladder in the village has lost its third rung.', truth: '{who} needed them for a very small ladder.' },
  { title: 'The Wrong Seeds', crime: 'The village green was sown with grass seed. It has come up as turnips.', truth: '{who} mixed up two sacks and said nothing.' },
  { title: 'The Maypole', crime: 'The maypole has been put up sideways, and with great care.', truth: '{who} had read the plan sideways too.' },
  { title: 'Two Left Boots', crime: 'Every pair of boots left out for mending came back as two left ones.', truth: '{who} shared the right ones out by mistake, then panicked.' },
  // Summer
  { title: 'The Drained Pond', crime: 'The duck pond was full on Sunday. Now it is a hole with ducks in it.', truth: '{who} pulled out a plug to see what it was for.' },
  { title: 'Honey on the Handles', crime: 'Every door handle in the village has been smeared with honey, and the wasps have heard.', truth: '{who} was only trying to stop a squeak.' },
  { title: 'The Scarecrow’s Trousers', crime: 'The scarecrow has been left standing in the barley without its trousers.', truth: '{who} had torn a pair and had a wedding to go to.' },
  { title: 'The Backwards Clock', crime: 'The clock now runs backwards, and breakfast has been served after supper.', truth: '{who} mended it from the wrong side.' },
  { title: 'The Regatta', crime: 'Six boats set out in the summer regatta. All six sank at the first bend.', truth: '{who} had borrowed the corks.' },
  { title: 'The Portrait', crime: 'The old squire’s portrait has been given a moustache. It does look better.', truth: '{who} had waited years to do it.' },
  { title: 'The Vanishing Jam', crime: 'Thirty jars of plum jam were set out for the fair. Thirty clean jars remain.', truth: '{who} began with one spoonful, to be sure.' },
  { title: 'The Signpost', crime: 'The signpost has been turned round, and a wedding party has gone to the bog.', truth: '{who} swung on it, just the once.' },
  // Autumn
  { title: 'The Great Marrow', crime: 'The great marrow was as long as a cart. It was found this morning, hollow, with a chair in it.', truth: '{who} had wanted somewhere quiet to sit.' },
  { title: 'Sneezing Sunday', crime: 'Somebody put pepper in the hymn books, and nobody got past the first verse.', truth: '{who} had spilt it, and shut the book quickly.' },
  { title: 'The Cider Barrel', crime: 'The harvest cider has been swapped for cold tea.', truth: '{who} meant to put it back before anyone was thirsty.' },
  { title: 'The Haystack', crime: 'The haystack has moved two fields to the left overnight.', truth: '{who} had lost a needle, and got carried away.' },
  { title: 'The Smoking Chimneys', crime: 'Every chimney on the lane was stuffed with straw, and supper was eaten outdoors.', truth: '{who} was building homes for owls.' },
  { title: 'The Pig in the Parlour', crime: 'A pig was found asleep in the best parlour, wearing a nightcap.', truth: '{who} could not bear to think of it out in the rain.' },
  { title: 'The Lantern Walk', crime: 'Someone led the lantern walk three times round the same hedge.', truth: '{who} had been certain of a short cut.' },
  { title: 'The Weathervane', crime: 'The brass cockerel has gone from the chapel roof, and nobody knows which way the wind is blowing.', truth: '{who} took it down to polish it and dropped it in the well.' },
  // Winter
  { title: 'The Snowman', crime: 'Somebody has built a snowman exactly like the parson, and it is not kind.', truth: '{who} insists that the nose was an accident.' },
  { title: 'The Frozen Pump', crime: 'The village pump was left running all night. The lane is now a slide.', truth: '{who} went in to warm up, and fell asleep.' },
  { title: 'The Pudding', crime: 'The midwinter pudding took nine weeks to make. It has been dropped from a height.', truth: '{who} wished to know whether it would bounce.' },
  { title: 'The Carol Singers', crime: 'The carol singers were paid by every house to go away, and somebody kept the money.', truth: '{who} had meant to own up after buying a hat.' },
  { title: 'The Candle Shortage', crime: 'There were two hundred candles in the store on Monday. There are now none, and it is dark.', truth: '{who} had been reading a very long book.' },
  { title: 'The Bridge Toll', crime: 'Somebody has been charging a toll on the footbridge, in a false beard.', truth: '{who} still has the beard.' },
  { title: 'The Stolen Hush', crime: 'The village sleeps through every winter storm. Last night somebody practised the trombone.', truth: '{who} is getting better at it, and will not stop.' },
  { title: 'Old Year’s Night', crime: 'The parish book is gone, with a whole year of cases in it, on the very last night of the year.', truth: '{who} had hoped to read what was written about them. Nothing unkind was.' },
];
const storyOf = n => STORIES[(n - 1) % STORIES.length];
