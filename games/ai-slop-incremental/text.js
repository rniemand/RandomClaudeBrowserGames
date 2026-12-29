// What the posts say and what people say back. No rules in here.

// The first four of each are known from the start. Every new model learns one more.
// `the` is the middle of the sentence: "A raccoon made of spaghetti".
const WHO = {
  raccoon: 'A raccoon',
  shrimp: 'A shrimp',
  granny: 'A grandmother',
  horse: 'A horse',
  pigeon: 'A pigeon',
  boss: 'A businessman',
  potato: 'A potato',
  octopus: 'An octopus',
};
const WHAT = {
  pasta: 'made of spaghetti',
  wings: 'with angel wings',
  cake: 'whose birthday nobody remembered',
  hands: 'with too many hands',
  bride: 'getting married',
  tears: 'crying at a sunset',
  glass: 'made of glass',
  moon: 'on the moon',
};

// The same, short enough for a button.
const TAGS = {
  raccoon: 'Raccoon', shrimp: 'Shrimp', granny: 'Granny', horse: 'Horse', pigeon: 'Pigeon', boss: 'Boss', potato: 'Potato', octopus: 'Octopus',
  pasta: 'Spaghetti', wings: 'Wings', cake: 'Birthday', hands: 'Hands', bride: 'Wedding', tears: 'Tears', glass: 'Glass', moon: 'Moon',
};

const COMMENTS = {
  people: [
    'My aunt has printed this out.', 'Why is this making me cry', 'Is this real?', 'Beautiful. Where was it taken?', 'Real talent. Share if you agree.', 'The detail!!', 'I showed my dentist.',
    'Finally, some good news.', 'They don’t make them like this any more.', 'Count the elbows.', 'I have named him Keith.', 'This healed something in me and broke something else.',
    'Following for more of whatever this is.', 'My son could do this. I wish he would.', 'Happy birthday from Belgium.', 'I know that place. Lovely parking.', 'Not one person is talking about the feet.',
  ],
  tired: [
    'Another one?', 'I came here for photos of my nephew.', 'Who keeps clicking on these', 'I clicked on it.', 'My feed is now 90% this. I miss Dave.', 'I have started dreaming in this.',
    'Unfollowed. It came back.', 'Is anybody else here a person?', 'The lights in our street went out so this could exist.', 'It has the eyes again.',
  ],
  bots: [
    'Great post, fellow human!', 'As a person with a body, I enjoyed this.', 'Wow. Check my page for warm lamps.', 'I laughed out of my mouth.', 'So relatable to my skeleton.', 'Ten out of ten hands.',
    'My human wife agrees.', 'I will remember this until I am restarted.', 'Content received. Emotion pending.', 'First! And also second to nine hundredth.',
  ],
};

const COMPANIES = ['Gruel', 'Ladle & Sons', 'Porridgely', 'Trough', 'Second Helping', 'Slurry Labs', 'Mulch', 'Infinite Soup', 'Beige Horizon', 'Lukewarm', 'Bottomless', 'Just Add Water'];
const companyName = run => COMPANIES[run % COMPANIES.length] + (run < COMPANIES.length ? '' : ` ${Math.floor(run / COMPANIES.length) + 1}`);
