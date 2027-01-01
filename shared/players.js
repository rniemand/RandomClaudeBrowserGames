// Shared: several children with a game each, and saving at the right moments. Load it after save.js and page.js, and
// before main.js. It declares two variables that main.js reads and may set:
//
//   slot      the SaveSlot of whoever plays, or null on the start screen
//   stopped   true once the same game was opened in another tab. This one must then never save again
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
// showPlayers(slots, { name, about, open, fresh })
//                                        fills the start screen and opens it. about(data) tells how far a game got, as
//                                        text or a list of texts. open(slot) starts one. `name` is 'Player' and `fresh`,
//                                        for a game not begun, is 'New game' if left out.
// askFirst(yes)                          wires "Start again", which cannot be undone, to a question
// closeButtons()                         every button with the class `close` closes its dialog
// keepOpen(...ids)                       dialogs that Escape must not close, because a choice is needed
// closeAll()                             closes every dialog
//
// index.html needs <dialog id="start"> with <div id="slots">, and <dialog id="elsewhere"> with a button #reload.
// For askFirst: a button #reset, and a hidden #sure with the buttons #yes and #no.

let slot = null, stopped = false;
const saveSlots = (name, n = 3) => Array.from({ length: n }, (_, i) => new SaveSlot(`${name}-${i + 1}`));
const closeAll = () => { for (const d of document.querySelectorAll('dialog[open]')) d.close(); };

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

function showPlayers(slots, { name = 'Player', about, open, fresh = 'New game' }) {
  $('slots').replaceChildren(...slots.map((s, i) => {
    const data = s.read(), lines = data ? [about(data)].flat() : [fresh];
    const button = element('button', {}, `${name} ${i + 1}`, ...lines.map(text => element('small', {}, text)));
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
