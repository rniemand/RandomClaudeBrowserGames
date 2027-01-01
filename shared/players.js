// Shared: whose game it is, and saving at the right moments. Load it after save.js and page.js, and before main.js.
// It declares two variables that main.js reads and may set, and so must not declare itself:
//
//   slot      the SaveSlot of whoever plays, or null on the start screen
//   stopped   true once the same game was opened in another tab. This one must then never save again
//
// Three players, who pick a game on a start screen:
//
//   const SLOTS = saveSlots('my-game');                     three, stored as my-game-1 to my-game-3
//   const save = () => { if (slot && !stopped) slot.write(sim.save()); };
//   guardSave(save, { hide: letGo });
//   function showStart() {
//     save();
//     slot = null;
//     showPlayers(SLOTS, { open, about: data => `${new Sim(data).score} points` });
//   }
//   keepOpen('start', 'elsewhere');
//   closeButtons();
//   askFirst(() => { slot.write({}); closeAll(); open(slot); });
//
// guardSave(save, { hide, show, stop })  saves when the page is left or hidden, and stops when another tab takes over.
//                                        hide() comes before that save. show(seconds) comes on return, while somebody
//                                        plays. stop() comes when another tab took over.
// showPlayers(slots, { name, about, open, fresh, art })
//                                        fills the start screen and opens it. about(data) tells how far a game got, as
//                                        text or a list of texts. open(slot) starts one. `name` is 'Player' and `fresh`,
//                                        for a game not begun, is 'New game' if left out. art(data, i), if given, is
//                                        the address of a picture for the button, and `data` is null for a new game.
// askFirst(yes)                          wires "Start again", which cannot be undone, to a question
// closeButtons()                         every button with the class `close` closes its dialog
// keepOpen(...ids)                       dialogs that Escape must not close, because a choice is needed
// index.html needs <dialog id="start"> with <div id="slots">, and <dialog id="elsewhere"> with a button #reload.
// For askFirst: a button #reset, and a hidden #sure with the buttons #yes and #no.
//
// Three players, with a row of buttons to change over and the last one remembered:
//
//   choose(lastPlayer('my-game'));                                 1, 2 or 3
//   rememberPlayer('my-game', n);
//   $('players').replaceChildren(...playerButtons(n, choose));     the button of player `n` is pressed in
//
// One game that goes on while nobody is there:
//
//   slot = new SaveSlot('my-game-save');
//   const save = () => keepGame(sim.save());                       with the time, so that time away can be worked out
//   function start() {
//     const { game, away, damaged } = loadGame(Sim);               `new Sim(stored)`, or `new Sim()` if that fails or there
//     sim = game;                                                  is none. `away` is in seconds and may be below 0, as a
//     if (away) passTime(away);                                    clock can go back. Of a damaged save a copy is kept
//   }
//   guardGame(save, { again: () => { start(); save(); } });
//
// guardGame(save, { again, stop, box })  saves when the page is left or hidden, and stops when another tab takes over.
//                                        stop() comes then. The dialog `box` ('otherBox' if left out) opens, and closing
//                                        it takes the game back: again() comes, and should load it. A game that stores
//                                        in another way must store `tab: thisTab.id`, and the time as `saved` or `at`.

let slot = null, stopped = false;
const saveSlots = (name, n = 3) => Array.from({ length: n }, (_, i) => new SaveSlot(`${name}-${i + 1}`));

function guardSave(save, { hide, show, stop } = {}) {
  let hiddenAt = 0;
  addEventListener('storage', e => {
    if (!slot || stopped || e.key !== slot.key) return;
    stopped = true;
    closeAll();
    stop?.();
    $('elsewhere').showModal();
  });
  $('reload').onclick = () => location.reload();
  addEventListener('pagehide', save);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      hide?.();
      save();
      hiddenAt = Date.now();
    } else if (hiddenAt && slot && !stopped) {
      show?.((Date.now() - hiddenAt) / 1000);
      hiddenAt = 0;
    }
  });
}

function showPlayers(slots, { name = 'Player', about, open, fresh = 'New game', art }) {
  $('slots').replaceChildren(...slots.map((s, i) => {
    const data = s.read(), lines = data ? [about(data)].flat() : [fresh];
    const picture = art ? [element('img', { src: art(data, i), alt: '' })] : [];
    const button = element('button', {}, ...picture, `${name} ${i + 1}`, ...lines.map(text => element('small', {}, text)));
    button.onclick = () => open(s);
    return button;
  }));
  if (!$('start').open) $('start').showModal();
}

const keepOpen = (...ids) => { for (const id of ids) $(id).addEventListener('cancel', e => e.preventDefault()); };
const closeButtons = () => { for (const b of document.querySelectorAll('dialog .close')) b.onclick = () => b.closest('dialog').close(); };
function askFirst(yes) {
  $('reset').onclick = () => {
    $('sure').hidden = false;
    $('sure').scrollIntoView({ block: 'nearest' });
    $('no').focus();
  };
  $('no').onclick = () => { $('sure').hidden = true; };
  $('yes').onclick = yes;
}

const lastPlayer = name => {
  let n = 1;
  try { n = Number(localStorage.getItem(`${name}-player`)); } catch { /* Blocked. */ }
  return [1, 2, 3].includes(n) ? n : 1;
};
const rememberPlayer = (name, n) => { try { localStorage.setItem(`${name}-player`, n); } catch { /* Blocked: it is 1 next time. */ } };
const playerButtons = (now, choose) => [1, 2, 3].map(n => element('button', { ariaPressed: n === now, onclick: () => choose(n) }, `Player ${n}`));

const thisTab = { id: Math.random().toString(36).slice(2), opened: Date.now() };
const keepGame = state => { if (slot && !stopped) slot.write({ saved: Date.now(), tab: thisTab.id, state }); };
function loadGame(Game) {
  slot.damaged = false;
  const stored = slot.read();
  if (stored) {
    try {
      return { game: new Game(stored.state), away: Number.isFinite(stored.saved) ? (Date.now() - stored.saved) / 1000 : 0, damaged: slot.damaged };
    } catch {
      slot.keepDamaged(stored);
    }
  }
  return { game: new Game(), away: 0, damaged: slot.damaged };
}
function guardGame(save, { again, stop, box = 'otherBox' }) {
  addEventListener('storage', e => {
    if (!slot || stopped || e.key !== slot.key || !e.newValue) return;
    const other = slot.read();
    // A page saves as it is left, and that can arrive here after a reload. It is not another tab.
    if (!other?.tab || other.tab === thisTab.id || (other.saved ?? other.at) <= thisTab.opened) return;
    stopped = true;
    closeAll();
    stop?.();
    openDialog(box);
  });
  $(box).addEventListener('close', () => {
    stopped = false;
    again();
  });
  addEventListener('pagehide', save);
  document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
}
