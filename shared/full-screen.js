// Shared: a full screen button. Load it anywhere, then put this in index.html, as often as is useful:
//
//   <button data-full-screen hidden>Full screen</button>
//
// Nothing else is needed. The button appears only where full screen works: not in an installed app, nor on an iPhone.
// A button with only text says "Leave full screen" while it is on. One with a picture in it keeps its picture.
// It does not need page.js and declares no names, so it also works in the older games.
//
// A game must fit itself to the window on `resize`, which is all that full screen changes.

{
  const ready = () => {
    const root = document.documentElement;
    const go = root.requestFullscreen ?? root.webkitRequestFullscreen;
    const isOn = () => !!(document.fullscreenElement ?? document.webkitFullscreenElement);
    const works = go && (document.fullscreenEnabled ?? document.webkitFullscreenEnabled) && !matchMedia('(display-mode: standalone)').matches;
    // Some games give their buttons a `display`, which would show a hidden one.
    const style = document.createElement('style');
    style.textContent = '[data-full-screen][hidden] { display: none !important; }';
    document.head.append(style);
    const show = () => {
      for (const b of document.querySelectorAll('[data-full-screen]')) {
        b.hidden = !works;
        if (!b.children.length) b.textContent = isOn() ? 'Leave full screen' : 'Full screen';
      }
    };
    for (const type of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(type, show);
    // Heard here rather than on the buttons, so that it also works for those a game makes later.
    document.addEventListener('click', e => {
      const button = e.target.closest?.('[data-full-screen]');
      if (!button || !works) return;
      // So that Space goes back to the game.
      button.blur();
      const change = isOn() ? (document.exitFullscreen ?? document.webkitExitFullscreen).call(document) : go.call(root);
      change?.catch?.(() => {});
    });
    show();
    // For buttons that a game makes later.
    new MutationObserver(list => {
      if (list.some(m => [...m.addedNodes].some(n => n.matches?.('[data-full-screen]') || n.querySelector?.('[data-full-screen]')))) show();
    }).observe(document.body, { childList: true, subtree: true });
  };
  if (globalThis.document?.body) ready();
  else globalThis.document?.addEventListener?.('DOMContentLoaded', ready);
}
