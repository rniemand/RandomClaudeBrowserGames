// Shared: news at the top of the screen, a list of notices, and words that float up from the game. Load it after page.js and before main.js.
//
//   toast('<b>Well done!</b>That was the last one.', pics.star, 5);    words, a picture (or null) and seconds
//   sayOnce('rake', '<b>You can buy a rake!</b>', null, 5);            only once until forget()
//   popUp('+$5', 'gold', '50%', '40%');                                floats up and goes. Class, left and top are optional
//   notice([element('b', {}, 'Oh!'), 'It rains.'], 6);                 a line in the list #notes, for 6 seconds
//   messageTick(dt);                                                   in tick(), every frame, for toast()
//
// toast(html, picture, seconds, now)   news waits for the message before it, which is then cut short. `now` is for answers
//                                      to a press: they come at once. `html` must only ever be text from the game itself.
// quiet()                              takes all news away, for when another player starts
// forget()                             lets everything said once be said again
// messages.hurry                       how many seconds a message keeps when another waits. Infinity never cuts one short
// messages.most                        how many may wait, Infinity if left out. What comes after is not said
// messages.left                        how many seconds the message on the screen has left
// notice(inside, seconds, options)     `inside` is a list of elements and texts. Options: `box`, the id of the list, 'notes'
//                                      if left out, and `most`, how many lines it holds, 2. Returns the line
//
// index.html needs <div id="toast" role="status"><img alt=""><p></p></div>, or without the two inside, and <div id="pops" aria-hidden="true"></div>.
// style.css shows #toast when it has the class `on`, and moves `#pops b` with an animation, which takes each one away.

const messages = { left: 0, waiting: [], hurry: 2.5, most: Infinity, said: new Set() };

function toast(html, picture, seconds = 4, now = false) {
  if (messages.left > 0 && !now) {
    if (messages.waiting.length < messages.most) messages.waiting.push([html, picture, seconds]);
    messages.left = Math.min(messages.left, messages.hurry);
    return;
  }
  const box = $('toast'), img = box.querySelector('img');
  (box.querySelector('p') ?? box).innerHTML = html;
  if (picture) img.src = picture;
  else img?.removeAttribute('src');
  box.classList.add('on');
  messages.left = seconds;
}
const messageTick = dt => {
  if ((messages.left -= dt) > 0) return;
  const next = messages.waiting.shift();
  if (next) toast(...next);
  else $('toast').classList.remove('on');
};
const quiet = () => {
  messages.waiting = [];
  messages.left = 0;
  $('toast').classList.remove('on');
};
const sayOnce = (id, ...rest) => {
  if (messages.said.has(id)) return;
  messages.said.add(id);
  toast(...rest);
};
const forget = () => messages.said.clear();

function notice(inside, seconds = 6, { box = 'notes', most = 2 } = {}) {
  const line = element('li', {}, ...inside), list = $(box);
  list.append(line);
  while (list.children.length > most) list.firstChild.remove();
  setTimeout(() => line.remove(), seconds * 1000);
  return line;
}

function popUp(text, className = '', left = '', top = '', most = 6) {
  const b = element('b', { textContent: text, className });
  b.style.left = left;
  b.style.top = top;
  b.onanimationend = () => b.remove();
  $('pops').append(b);
  // A hidden page never ends an animation.
  while ($('pops').children.length > most) $('pops').firstChild.remove();
}
