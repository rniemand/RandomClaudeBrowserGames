// Words: towns, travellers, and the five passengers whose stories carry on from run to run. Load it before sim.js.

const TOWN_NAMES = ['Lower Wick', 'Nettlefold', 'Saint Osk', 'Pennywhistle', 'Upper Hush', 'Marrowby', 'Quill', 'Little Anvil', 'Oversoon', 'Mothgate', 'Tumble', 'Far Lamming', 'Candlemas', 'Gantry', 'Hobb’s Lift', 'Thrupp Aloft', 'Dunnock', 'Slate End', 'Winnow', 'Kettlemere'];

const TRAVELLERS = ['A beekeeper', 'A choirmaster', 'A locksmith', 'Two aunts', 'A judge', 'A cartographer', 'A baker’s boy', 'A lighthouse inspector', 'A bride', 'A dentist', 'A juggler', 'A chess champion', 'A mole catcher', 'A retired admiral', 'A poet', 'A bell founder', 'A midwife', 'A cheese taster', 'A clown, off duty', 'A tax collector', 'A geologist', 'A ventriloquist', 'A botanist', 'A hat maker'];

// What happened to a price. `short` puts it up and `glut` puts it down.
const REASONS = {
  short: ['a fire in the warehouse', 'a wedding with six hundred guests', 'a lost convoy', 'a visit from the bishop', 'mice', 'a craze'],
  glut: ['a wreck full of it', 'a record harvest', 'a clerk who added a nought', 'a feud between two merchants', 'a warehouse clearance'],
};

// Each has four chapters, one to a run at most. The fourth leaves a gift that works in every later run.
const CAST = {
  ada: {
    name: 'Ada Fennimore',
    what: 'A retired almanac maker with a trunk full of weather',
    gift: 'Ada’s almanac',
    does: 'Rumours in your notes show which are true',
    chapters: [
      'Ada wrote the weather for forty years, a year ahead, and was wrong once. The ninth of October. She said fine. It took the roof off the corn exchange. “I would like to know what I missed,” she says, and pays in exact change.',
      'She has a list of everybody who kept a diary that October. The one she sees today wrote only: “Rained. Lost hat.” Ada is delighted. She did not know about the hat. She copies it out twice, once for the trunk.',
      'Ada has stopped unpacking the trunk. The fault was not in the sums, she says; she found the sums. They say storm, in her own hand. She looks out at the clouds for some time. “So I must have known,” she says.',
      'There was a wedding on the ninth. The girl had asked her for a fine day, and Ada was fond of her, and wrote one down. “They were married in the cellar,” she tells you. “They say it was the best part.” She leaves you the almanac. The trunk goes over the side.',
    ],
  },
  crake: {
    name: 'Tobias Crake',
    what: 'A piano tuner without a piano',
    gift: 'A tuning fork',
    does: 'Passengers pay a quarter more',
    chapters: [
      'Tobias has heard a note since spring. It is an A, a little flat, and it is always somewhere else. He taps your railings one by one on the way over. None of them is it. He tips you for the railings.',
      'It was not the church bell, or the pump, or the mayor. He has a notebook of things that are not it, now in its second volume. “You learn a great deal about a town,” he says, “by asking it to hum.”',
      'He asks you to stop the engine. You hang there in the quiet, all that air underneath. “There,” says Tobias. You do not hear a thing. He is smiling so hard that you say you do.',
      'It is a kettle. It belongs to a woman in a yellow kitchen who thought that nobody would ever mention it. He has offered to put it right. He has been offering for three hours. He sends the boy down with his fork: he will not need it for a while.',
    ],
  },
  wren: {
    name: 'Wren',
    what: 'Nine years old, with her own ticket and a very large kite',
    gift: 'Wren’s spare kite',
    does: 'Headwinds slow you half as much',
    chapters: [
      'Wren is going to find the end of the wind. She has asked grown-ups where it is, and they all pointed in different directions, which she says proves that they are guessing. The kite has a seat of its own. She paid for it.',
      'She has a map now, made by tying a thread to every railing she passes. The threads all point one way, then the next day another. “It goes round,” she says, disgusted. Then, after a while, in quite another voice: “It goes round.”',
      'Wren wants to know who winds it up. You say you think it is the sun. She writes that down, with your name beside it, in case it is wrong. At the quay she lets out all the string she has, and it is still not enough.',
      'If it goes round, there is no end, so she has decided to be the place where it starts. She stands on the last rock of the last street, lets go of the string, and waves until the kite is a speck. She has another one. She thinks you had better have it.',
    ],
  },
  pell: {
    name: 'Obadiah Pell',
    what: 'An undertaker on his holidays',
    gift: 'A bolt of best black canvas',
    does: 'Your ship can take one more patch of damage',
    chapters: [
      'Mr Pell has not had a holiday for thirty-one years and is not sure how it is done. He has bought a hat. He looks you over kindly at the gangway and says, “Five foot nine,” and then, “I do beg your pardon.”',
      'He has tried bathing. He has tried a donkey. The donkey, he reports, was four foot two. But he did get talking to a widower on the pier, and they talked until the lamps went out, and he forgot about the hat altogether.',
      'People tell Mr Pell things. A man at the next table told him about his brother, and then the whole table did. “It is only that I do not hurry them,” he says. “Nobody comes to me in a hurry.” He has caught the sun.',
      'He is going home. He says that he always thought the job was the box. He has a bolt of canvas he was saving for something important, and has seen the state of your envelope. “Five foot nine,” he says, and shakes your hand. “No rush at all.”',
    ],
  },
  colonel: {
    name: 'The Colonel',
    what: 'A hen, travelling alone. Fare paid in advance',
    gift: 'An egg, still warm',
    does: 'You start every voyage with 80 crowns more',
    chapters: [
      'There is a label around her neck: PLEASE SEND ME ON. She spends the crossing on the chart table, sitting on the one place you need to see. At the quay a man in an apron reads the label, salutes, and carries her off.',
      'The label is new and the writing is different. PLEASE SEND ME ON, it says, and below it, smaller, SHE LIKES THE RADIO. You do not have a radio. You do your best. She seems to know most of the words.',
      'Eleven labels now, on one string. THANK YOU FOR THE LOAN OF HER. SHE SAT WITH MY FATHER. SHE IS NO TROUBLE. SHE IS SOME TROUBLE. You read them all by the binnacle lamp. The Colonel looks straight ahead.',
      'At the quay there is no apron and no salute, only a small girl with a string and no hen. Nobody says anything. The Colonel gets down, walks across, and sits on the girl’s foot. When you go to clear the chart table, there is something on it.',
    ],
  },
};
