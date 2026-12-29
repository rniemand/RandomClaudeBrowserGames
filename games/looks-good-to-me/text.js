// What the changes say: authors, titles, good lines, bad lines and the user's wishes. No rules here.
// {n} stands for one of the client's own things, such as "scone".
// A good line must never look like a mistake, and a flaw must be plain once you have read it.

// `flaw` is the chance that a change by this author has something wrong with it. Players learn whom to trust.
const AUTHORS = {
  odile: { name: 'Odile', about: 'senior, reads everything', flaw: 0.12, clash: 0.3 },
  past: { name: 'An earlier you', about: 'sure of itself', flaw: 0.3, clash: 0.45 },
  updater: { name: 'Updater 3000', about: 'nobody asked', flaw: 0.35, clash: 0.9 },
  fenn: { name: 'Fenn', about: 'sent from the beach', flaw: 0.55, clash: 0.35 },
  root: { name: 'root', about: 'nobody knows who this is', flaw: 0.6, clash: 0.45 },
  bram: { name: 'Bram', about: 'intern, first week', flaw: 0.78, clash: 0.4 },
  nephew: { name: 'The nephew', about: 'knows computers', flaw: 0.96, clash: 0.5 },
};

const TITLES = {
  words: ['Explain the {n}', 'Spell {n} correctly', 'Describe the {n} in one line', 'A help page for the {n}', 'Say please on the {n} page', 'Shorten the text about the {n}'],
  looks: ['Straighten the {n} list', 'A nicer picture of the {n}', 'Move the {n} left a bit', 'Give the {n} some room', 'Round the corners of the {n}', 'Make the {n} fit on a phone'],
  features: ['Search for a {n}', 'Let people share a {n}', 'Compare every {n}', 'Save a {n} for later', 'Add a second {n}', 'Print the {n}'],
  fixes: ['The {n} appeared twice', 'The {n} vanished on Tuesdays', 'Stop losing the {n}', 'The {n} was upside down', 'Count the {n} once, not three times', 'The {n} opened the wrong page'],
  plumbing: ['Move every {n} to the new storage', 'New pipes under the {n}', 'Replace whatever runs the {n}', 'Tidy how the {n} is stored', 'Send each {n} the short way round', 'Untangle the {n} from the clock'],
};

const GOOD = {
  words: ['title = "About the {n}"', 'help.add("How to use the {n}")', 'text = spellcheck(text)', 'note.say("The {n} is ready")', 'label("{n}").say("New")', 'page.words = shorter(page.words)', 'caption = "One {n}, as promised"', 'link("Read about the {n}")'],
  looks: ['image("{n}").align("left")', 'list.gap = "medium"', 'image("{n}").alt = "A {n}"', 'page.fit("phone")', 'heading.bold = true', 'card("{n}").corners = "soft"', 'image("{n}").sharpen()', 'columns = screen.wide ? 3 : 1'],
  features: ['found = search("{n}")', 'share.offer("{n}")', 'saved.add("{n}")', 'if (user.asked) show("{n}")', 'compare("{n}", others)', 'printer.print("{n}")', 'button("Add {n}").shows(form)', 'results.show(first(10))'],
  fixes: ['if ("{n}" in list) skip()', 'count = unique(list).length', 'form.check("{n}")', 'try { load("{n}") } catch { retry() }', 'if (list.empty) show("Nothing yet")', 'date = calendar.today()', 'test("{n} appears once")', 'undo.remember("{n}")'],
  plumbing: ['backup.make("before the move")', 'storage.move("{n}", checked)', 'cache.keep("{n}", "1 hour")', 'open(storage); read(); close()', 'queue.add("{n}")', 'log("{n} moved")', 'connect(storage, { retry: 3 })', 'index("{n}").rebuild()'],
};

// Each flaw is the line and why it is one.
const FLAWS = [
  ['password = "password1"', 'A password, in plain sight'],
  ['catch { /* probably fine */ }', 'It hides every mistake'],
  ['sleep(9000) // feels more premium', 'It waits nine seconds'],
  ['if (true || user.allowed) open(safe)', 'It lets everybody in'],
  ['total = total - total', 'The total is always nothing'],
  ['backups.delete("all")', 'It deletes the backups'],
  ['while (true) { }', 'It never ends'],
  ['return "works on my machine"', 'Not on anybody else’s'],
  ['share = cake / 0', 'It divides by zero'],
  ['alert("HERE 7")', 'Left over from debugging'],
  ['// TODO: finish this before merging', 'It is not finished'],
  ['price = -price', 'It pays the customer'],
  ['import tool from "C:/Desktop/old/old2"', 'Only exists on one desk'],
  ['email.send(everyone, everything)', 'It emails everyone, everything'],
  ['test.skip("the important one")', 'It skips the important test'],
  ['if (user = admin) unlock()', 'Everyone becomes the admin'],
  ['save(); save(); save(); save()', 'It saves four times'],
  ['date = "Tuesday"', 'It is Tuesday for ever'],
  ['log(user.password)', 'It writes passwords down'],
  ['retry(forever)', 'It never gives up'],
  ['users = users.slice(1)', 'It loses a user each time'],
  ['exit() // so it cannot crash', 'It closes the program'],
  ['answer = random() // ask Bram', 'The answer is a guess'],
  ['download("free-ram.exe")', 'More RAM cannot be downloaded'],
  ['tests.expect("whatever we got")', 'This test can never fail'],
  ['if (monday) crash()', 'It crashes on Mondays'],
  ['server.unplug()', 'It unplugs the server'],
  ['secret_key = "do-not-share-this"', 'It shares the secret key'],
  ['units = "metres" // or feet?', 'Nobody checked'],
  ['copy(website, website)', 'It copies itself into itself'],
  ['errors.hide()', 'It hides every mistake'],
  ['yes_i_have_read_this = true', 'They had not read it'],
];

// What a user may want. A line that says otherwise is a flaw, and conflicts are settled by it.
const WISHES = {
  buttons: { name: 'Buttons', values: ['round', 'square', 'wobbly'], line: v => `buttons.shape = "${v}"` },
  colour: { name: 'Colour', values: ['teal', 'mustard', 'plum'], line: v => `page.colour = "${v}"` },
  tone: { name: 'Tone', values: ['polite', 'cheerful', 'mysterious'], line: v => `replies.tone = "${v}"` },
  music: { name: 'Music', values: ['none', 'harp', 'drums'], line: v => `music = "${v}"` },
  logo: { name: 'Logo', values: ['small', 'big', 'enormous'], line: v => `logo.size = "${v}"` },
  hello: { name: 'Greeting', values: ['Hello', 'Ahoy', 'Good day'], line: v => `greeting = "${v}"` },
  post: { name: 'Emails', values: ['daily', 'weekly', 'never'], line: v => `emails.send = "${v}"` },
  order: { name: 'Sort by', values: ['name', 'price', 'mood'], line: v => `list.sort_by = "${v}"` },
};

// Two lines that do not disagree, so both should stay.
const BOTH = [
  ['shelf.add("{n}")', 'shelf.add("{m}")'],
  ['help.add("What is a {n}?")', 'help.add("What is a {m}?")'],
  ['test("{n} opens")', 'test("{m} opens")'],
  ['tidy("{n}")', 'tidy("{m}")'],
];
