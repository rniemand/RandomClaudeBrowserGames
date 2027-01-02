// Everything anybody says in Kettle's On. Ids are those of sim.js. A chapter is a list of pages, each short enough for a phone.
// Plain text: it is never put on the page as HTML.

// What Mrs. Pell says before each evening.
const SAYS = {
  first: 'You found the key, then. I kept this tea room for forty years, and I have been haunting it for eleven. Put the lamp in the window, dear. They will come.',
  lights: 'Some like it pale and some like it dark. Count the lights on the pot, and pour when there are as many as they asked for.',
  milk: 'The dairy still delivers. I have never asked how. Milk goes in the cup, once the tea is in it.',
  honey: 'Honey tonight. They cannot taste much any more, poor loves, but everybody remembers sweet.',
  draught: 'Hear that draught? They will all want Ember. It is the nearest thing to sitting by a fire.',
  full: 'They are coming in pairs tonight. When the kettle is low, fill it before you need it. That is the whole secret of tea rooms.',
  rose: 'I have opened up the glasshouse. The roof leaks, but ghosts do not mind, and the roses have gone quite mad in there.',
  blend: 'Two leaves in one pot, then the water. My mother called that vulgar. My mother was wrong about a great many things.',
  drip: 'Rain on glass makes people think of gardens. Keep the Mint within reach.',
  lemon: 'The lemon tree has fruited. First time since I died. I am trying not to take that personally.',
  two: 'Some of them will want two things in the cup tonight. Look twice and pour once.',
  storm: 'Listen to it come down! Everybody will be in, and everybody will be damp. Be kind first and quick second.',
  fog: 'There are stairs behind the dresser. There always were. The attic has its own sort of weather, and it makes a very good tea.',
  crumpet: 'I have found my toasting fork. A crumpet takes as long as it takes, and then it waits for you. More people should be like that.',
  books: 'The reading circle comes in threes. They have been on the same book since 1911. Nobody will admit to not finishing it.',
  web: 'A pinch of cobweb. Do not make that face, it is only old sugar that has had time to think.',
  creak: 'The house is creaking tonight. That is not them, that is just the house. They like a cup of Fog when it creaks.',
  trunk: 'They come up out of the old trunks, two by two, smelling of camphor. Mind your shins.',
  star: 'Up the ladder, mind the cat. You have not seen this town until you have seen it from the roof, at one in the morning, with a teapot.',
  moths: 'The moths have found the lamp. So has everybody else. It will be Moonflower they want.',
  chimneys: 'On a clear night they come straight up out of the chimneys, three at a time. It saves on doors.',
  owls: 'This is the long one, dear. You will be busy. You will also be very good at it. Both things can be true.',
  comet: 'Seventy-six years it has been away. I have told them all there will be Starlight, so do not run out.',
  last: 'A small request. When the rest have gone, would you put out one more chair? Somebody is coming who has never once sat down in here.',
  full_house: 'The lamp is lit and word has got round. Sixteen of them tonight. They come for the tea, but they stay because it is you.',
};

// The regulars: who they are, what they tell, and what they leave behind. `gone` is said as they go.
const STORIES = {
  ferris: {
    about: 'A postman with one letter left in his bag',
    chapters: [
      ['Evening. Oddy, Ferris Oddy, Royal Mail. Thirty-one years and I never lost a letter.', 'Well. One. It is still in the bag, you see. The rain got at the address. All I can make out is an O, and something about stairs.'],
      ['I have tried every door in the Row with an O behind it. The Olivers. The Ormerods. A parrot called Oscar.', 'People think a letter is paper. It is somebody waiting. I cannot put the bag down while somebody is waiting.'],
      ['I have been thinking. I always believed it had to be me who knocked. But a postman does not do it alone, does he? There is the sorter, and the train, and the lad with the bicycle.', 'You are here every night. Everybody comes past you in the end. Would you take it the last bit of the way? An O, and stairs. You will know.'],
    ],
    gone: 'He puts the letter on the counter, and squares it up with one finger. Then he takes off the bag.',
    keepsake: 'The last letter',
  },
  nan: {
    about: 'She is knitting a scarf, and cannot stop',
    chapters: [
      ['Do not mind the wool, love, it gets everywhere. I am making a scarf for my grandson. He feels the cold.', 'He is four. He has a red nose from October to May, and he will not wear a hat.'],
      ['It is eleven feet long now. I keep meaning to cast off. But then I think, what if he has grown? And I do another row.', 'He came in here once, you know. With a beard! I nearly dropped a stitch. He had no scarf on.'],
      ['He was by the window yesterday, with a little girl. He took off his own scarf and put it round her neck. Twice round, and tucked in. That is how I do it.', 'So he had it all along, you see. The part that matters. I think I can cast off now, love. Pass me the scissors.'],
    ],
    gone: 'She snips the wool, holds the scarf up to the lamp and says it will do. It is very, very long.',
    keepsake: 'Eleven feet of scarf',
  },
  pip: {
    about: 'The best hider in the whole Row',
    chapters: [
      ['Shh! Do not look at me. I am hiding. My sister is It, and she counts to a hundred, and then she comes.', 'I am the best at hiding in our whole street. I have been behind your coal scuttle for ages and you never knew.'],
      ['I think she must be stuck on the big numbers. She always goes wrong after seventy-nine.', 'I could come out. But then I would lose. And she would think I did not wait for her. So I will just stay a bit longer.'],
      ['Somebody was counting up here. I heard it all the way down in the coal scuttle! Ninety-eight, ninety-nine, a hundred. She got it right!', 'She sounds different. But she still says "ready or not" in the silly voice. Should I make a noise? Just a little one, so she can find me?'],
    ],
    gone: 'A very small sneeze, from behind the chimney. Then somebody says: "Found you." And then there is a great deal of laughing.',
    keepsake: 'A marble, for luck',
  },
  marrow: {
    about: 'A captain with a great many stories of the sea',
    chapters: [
      ['Captain Marrow! Forty years before the mast! I have wrestled squid. I have been becalmed off places that have no name.', 'This tea is nearly as black as the water round the Horn. Nearly. Another time I shall tell you about the whale.'],
      ['The whale, yes. It was as big as, oh, as a big whale. And I said to it... I said...', 'You have a kind face. It is very hard to lie to somebody who remembers how you take your tea.'],
      ['My boat was called Patience. I built her myself, in the yard. She was beautiful. And I never untied her. Something always wanted painting.', 'Forty years of lovely mornings. I was not afraid of the sea, you know. I was afraid it would not be as good as I had made it. There is a tide tonight. I think I shall go and see.'],
    ],
    gone: 'He salutes, rather badly. Outside there is no sea for sixty miles, and quite distinctly, the sound of a rope being untied.',
    keepsake: 'Patience, in a bottle',
  },
  violetta: {
    about: 'A singer with one note missing',
    chapters: [
      ['You may have heard of me, darling. Violetta Crumb. The Crumb. I have been covered in roses in nine cities.', 'I do not sing now. I am resting my voice. I have been resting it since 1926.'],
      ['The last night, the last song, the very last note. A high one. I opened my mouth and there was nothing there at all.', 'Two thousand people, holding their breath for me. I can hear them holding it still. It is so terribly quiet.'],
      ['Somebody was humming in here this evening, while the pots warmed. It was you, darling. Flat as a tray! And you went on anyway, because you were happy and the kettle was on.', 'Nobody ever told me one could do that. Move the cups, would you? This may be dreadful.'],
    ],
    gone: 'It is not dreadful. Every pane in the glasshouse rings with it, and somewhere, two thousand people breathe out.',
    keepsake: 'Her opera glasses',
  },
  moss: {
    about: 'A gardener who is waiting for one bulb',
    chapters: [
      ['Loam. Head gardener, up at the big house. I will not sit on the good chair, I am all over soil.', 'I am only waiting on a bulb. I put it in the week before I went. I would like to see what colour it is, and then I will be off.'],
      ['Still no sign of it. I go and look every night. My wife gave it me in a paper bag. I asked her what it was, and she would not say.', 'She said, you will have to wait and see, Arthur. She knew I was no good at waiting. Forty years of gardening and I still dig things up to look.'],
      ['It is up! Tonight, by your back step, in the rain. It must have walked. It is blue. It is the exact blue of her good coat.', 'She was wearing that coat the day we met. I said what a colour, I have never got a flower to do that. And she remembered. All those years, she was looking for one.'],
    ],
    gone: 'He goes out by the back step and takes off his hat to it. You could swear that somebody in a blue coat takes his arm.',
    keepsake: 'The blue flower',
  },
  quill: {
    about: 'She wrote a dictionary, all but one word',
    chapters: [
      ['Quill. I wrote the dictionary. Not a dictionary. Two hundred thousand words, and every one of them in its place.', 'Except one. I left a gap on page 611 and meant to come back to it. It is a dreadful thing, to be dead with a gap on page 611.'],
      ['It comes between "homesick" and "homeward", I know that much. It is for the feeling when you come in from the cold and somebody has already put the kettle on.', 'There has to be a word for it. Everybody has had the feeling. I have looked in eleven languages.'],
      ['I watched you tonight. Somebody came in at the door, quite grey with tiredness, and you looked up and you said two words. And their whole face changed.', 'I have been such a fool. I was looking for one word. It was two, and a child could spell them. Might I borrow your pencil?'],
    ],
    gone: 'On page 611, in very small, neat writing, it says: "kettle\'s on".',
    keepsake: 'The dictionary, finished',
  },
  clank: {
    about: 'A knight who has been guarding a door for some time',
    chapters: [
      ['HALT. Who goes there? Oh. It is you who goes there. It is your tea room. Carry on.', 'I am guarding the door. The king said, "Stay there until I get back." That was in the spring of 1402.'],
      ['I do not wish to speak ill of a king. But I have started to wonder if he forgot.', 'It is not that I mind the standing. It is that I was never any good at anything else, and this I have done very well. If I stop, what was it for?'],
      ['A thing happened tonight. A small child was frightened on the attic stairs. I said HALT, as I always do. And the child said, "Oh good, somebody is here."', 'Six hundred years I thought I was keeping people out. Perhaps I was only ever being there. I believe I can do that sitting down. Is this chair taken?'],
    ],
    gone: 'He sits. It makes a noise like a cutlery drawer. When it stops, there is only the key, still warm.',
    keepsake: 'The key to the door',
  },
  ottoline: {
    about: 'She plays chess by post, and it is not her move',
    chapters: [
      ['Good evening. Vane, up in the attic. Do you play? No, do not tell me, I shall only get my hopes up.', 'I have a game on. By post, with a man called Edmund whom I have never met. It is his move. It has been his move for rather a long time.'],
      ['He had me in trouble, you know. Forty-one letters, and always a line at the end that was not about chess. "Snow here." "I have bought a hat."', 'And then nothing. I thought perhaps I had been too clever. Or not clever enough. One does go over it.'],
      ['Is that for me? It has my name on, or the beginning of it. It has been rained on. That is his hand.', '"Dear O. Bishop takes knight, and I believe that is mate. I am so sorry. I have put off winning for a month, because then you would have no reason to write. May I come up the stairs and say hello instead? Edmund."'],
    ],
    gone: 'She reads it three times. Then she laughs, lays her king down on its side, and goes to see about a man with a hat.',
    keepsake: 'The white bishop',
  },
  dot: {
    about: 'She is looking for somebody small',
    chapters: [
      ['Ninety-one, ninety-two... Oh, do excuse me. It is a habit. I am eighty-four, and I still count on the stairs.', 'I am looking for my brother. We were playing hide and seek. It was getting dark and they called me in for supper. He was always so very good at it.'],
      ['I looked every summer. I had children of my own, and I looked. I used to leave the back door on the latch.', 'I do wish I had told him he had won. He will be so cross with me. Would you mind if I counted once more, up here? It carries better from a roof. Ready or not!'],
      ['Behind the chimney! He sneezed. He always sneezes. Seventy-six years, and he has still got jam on his sleeve.', 'I told him he had won. And do you know what he said? He said, "Good. Your turn to hide." So I am afraid I must be off. He only counts to ten.'],
    ],
    gone: 'She is eighty-four, and then she is eight, and then there are only two sets of footsteps, running.',
    keepsake: 'A latch-key on a ribbon',
  },
  halley: {
    about: 'An astronomer who is waiting for a comet',
    chapters: [
      ['Mind the tripod! Finch, Halley Finch. Named after the comet. My father held me up to the window to see it when I was one day old.', 'I do not remember that, of course. So I did the sums for when it would come round again. I missed it by a fortnight.'],
      ['Fourteen nights! After seventy-six years! I had sandwiches made.', 'But it has one great advantage over other things one has missed. It comes back. I can wait. I have a very good chair, and now I have tea.'],
      ['There! Do you see it? Over the chimney with the crooked pot. Oh, it is smaller than I thought. It is so much better than I thought.', 'I have just understood something. My father was not showing me the comet, that night. I was one day old. He was showing the comet me.'],
    ],
    gone: 'For a moment there are two tails in the sky, one long and one short. The short one is going as fast as it can.',
    keepsake: 'A pocket telescope',
  },
  wren: {
    about: 'Very faint, and not sure of the name',
    chapters: [
      ['I am sorry. I do not think I have a name to put it under. I had one. It was quite short.', 'I only came up because of the sign over your door. It has such a nice K. I do not know why, but I always stop to look at that K.'],
      ['I remembered something! Paint. Green paint, under the nails. And standing on a ladder with my tongue sticking out.', 'You leave room for the apostrophe. Everybody forgets the apostrophe, and then they have to squash it in. I did not squash it. I was so pleased.'],
      ['I went down to look, with a candle. In the corner, under the ivy, where you would sign a thing if you thought nobody would mind. There is a little bird.', 'A wren. It is a wren! That is me. I painted your sign, when I was nineteen, for two shillings and a bun. Could you say it, please? I would like to hear somebody say it.'],
    ],
    gone: '"Good night, Wren," you say. And there she is, as clear as day, with green paint on her nose.',
    keepsake: 'A brush, still green',
  },
  pell: {
    about: 'She kept this tea room for forty years',
    chapters: [
      ['So this is what it looks like from here. I never knew that the lamp made that pattern on the ceiling. Forty years, and I never once sat down.', 'I always said, in a minute. When the cups are done. When the last one has gone. And then it turned out that the last one was me.', 'I did not stay on to haunt you, dear. I stayed because I did not know who would put the kettle on. And now I do.', 'That was a very good cup of tea. I shall not tell you it was better than mine. But I did drink all of it.'],
    ],
    gone: 'She carries her own cup to the sink, out of habit. Then she looks at it, and laughs, and leaves it for you.',
    keepsake: 'Her apron, on its hook',
  },
};
const NAME_LATER = { wren: 'Wren' }; // once the whole story is told

const ENDING = ['The lamp is still in the window. The sign still has its very nice K.', 'There will be others. There is always somebody out there who has forgotten to finish something, and who could do with sitting down for a minute.', 'You had better put the kettle on.'];

// What guests say when a cup is not for them, and when they only get a hello.
const NOT_YET = { leaf: 'Not my tea', less: 'A bit much in it', milk: 'Milk, please?', honey: 'Honey, please?', lemon: 'Lemon, please?', web: 'Cobweb, please?' };
const HELLOS = ['Oh, hello!', 'How kind', 'No hurry', 'Nice to be seen', 'I can wait'];
const WHY = {
  'busy': 'Every pot is in use', 'water': 'Now water from the kettle', 'boiling': 'Wait for the whistle', 'full': 'The kettle is full', 'empty': 'Leaves first', 'early': 'Not ready yet',
  'tray': 'The tray is full', 'nocup': 'Pour a cup first', 'has': 'It has that already', 'nothing': 'Nothing to pour away',
};
