# The landing page

`index.html` in the root is the page at https://games.richardn.ca. All its CSS and JavaScript are inline. The live site serves this folder as it stands, so there is no build step for the page itself.

`npm run check` confirms that tiles, icons and published games match.

## How it looks

- **Every game is a small landscape.** A tile has a pale sky and a hill in the game's main colour, and the icon stands on the hill. All of it comes from `--bg` and `--fg`, so a new tile needs no CSS.
- **The stage** fills the top with the game played last and up to three before it, or the newest games for a new player. The script fills it from the tiles (`put()`, `mark()`). With pale text its hill is darker instead of its sky paler, because there is text in the sky too (`.pale` is for dark text).
- **"Pick one for me"** runs the stage through the games for about two seconds, then opens the one it stops at. With reduced motion it opens the game at once.
- The groups and the search box stick to the top. Using one scrolls the list up to it. On a phone only the groups stick.

## Adding a game

1. **Learn what the game is.** Read its notes and open it in a browser. Use the title the game shows, not the folder name: `browser-wars` is called Embermarch.
2. **Check it at phone width (375 px) and look at its controls.** This decides whether the tile needs the mouse note below.
3. **Publish it** with `npm run publish:<slug>`.
4. **Draw `icons/<slug>.svg`** (see "Icons").
5. **Add one `<li>` to `<ul class="games">`, right after the model library.** The list is newest first.

```html
      <li data-group="idle"><a class="tile" href="dist/SLUG/" style="--bg:#12343b;--fg:#f3e3c3">
        <img src="icons/SLUG.svg" alt="" width="200" height="200">
        <div class="body">
          <h2>Game title</h2>
          <p class="kind">Idle city builder</p>
          <p>What you do and what makes it interesting.</p>
        </div>
      </a></li>
```

- `href` is relative, points to the published file's folder and ends in `/`. It must not start with `games/`, which the server cannot find.
- `--bg` is a main colour from the game itself. `--fg` is the text colour, with a contrast of at least 4.5:1 against `--bg`. Both must be written as `#rrggbb`: the script reads them. Make `--bg` clearly different from the neighbouring tiles.
- `data-group` decides which filter buttons show the game: `idle`, `puzzle`, `action` or `strategy` (which includes building games). Use two, separated by a space, if both fit. Put `kids` in front for a game made for children, as in `kids puzzle`: only for games built for them, not every game a child could play.
- `.kind` is the genre in two to four words.
- The description is one or two short sentences, about 100 characters at most. Say what the player does, in plain words. Only claim what you have seen in the game.
- If the game cannot be played by touch, add this after the description: `<div class="foot"><span>Needs a mouse and keyboard</span></div>`. Keep the words "Needs a mouse": the "Pick one for me" button uses them to skip the game on touch screens.
- Leave `alt=""` on the icon. The title beside it already names the game.

The search box looks in the title, the genre, the description and the groups of each tile, so a new tile needs nothing more. It works together with the filter button that is pressed.

The whole tile is the button. Phones show two across, with the genre instead of the description. Tablets show three, and wide screens four or five.

The layout adapts to any number of tiles, so no CSS changes are needed. Keep the filter to a few broad groups: only add a button when several games fit none of the existing ones.

**The model library** (`shared/assets/`) is the first tile. Its `data-tool` says that it is not a game: it is listed under All and can be searched, but it is never on the stage, picked at random or saved for offline.

When a game is removed, remove its tile and icon too.

## Icons

- SVG with `viewBox="0 0 200 200"` and a **transparent background**: the tile supplies the colour.
- Draw an object from the game, in flat solid shapes with a lighter and a darker side. No text, outlines or gradients. It must still read at 50 px, its size on the stage's small buttons, and look good at 420 px, where it stands on the stage. Let it rest near the bottom of the viewBox, because it stands on a hill with a shadow under it.
- Keep all artwork inside the viewBox, including while it moves.
- One slow, small looping animation is welcome. Put it in a `<style>` inside the SVG, and copy the `prefers-reduced-motion` rule from an existing icon.
- No scripts, and no links to outside files.
- Keep icons in `icons/`, not in game folders. `time-clicker/Update-TimeClicker.ps1` deletes everything in its folder except itself.

## Controller

The end of the script loads `shared/pad.js` and calls `usePad()`. The whole page counts as a menu. It starts at the first thing shown that has `data-first`, which the stage's Play button and every tile have. The page still works if that file is missing. See `CONTROLLER.md`.

## Rules

- Keep the page self-contained: no frameworks, CDNs, web fonts or trackers. The only script it loads is `shared/pad.js`.
- Tiles must stay plain links in the HTML, so the page works without JavaScript.
- Do not link to `.md` or `.ps1` files: the server answers 404 for them.
- All games share one origin, and so one `localStorage`. The landing page uses only the keys `games-home:last` and `games-home:recent`, and `games-home:group` in `sessionStorage`. Never clear storage: it holds players' saves.
- **Old addresses must keep working.** Games used to be at `/<slug>/`. The page's script sends such a visitor on, when the server shows the landing page for an address it does not know (see Hosting in `README.md`). So do not rename a game's folder, and do not put a new folder in the root with a game's name.

## Offline

The site can be put on a home screen (on an iPad: Share, then Add to Home Screen; on Android: the Install button on the page, or the browser's menu) and played without a connection.

- `manifest.json` and `app/icon-*.png` make it an app. An iPad needs a PNG icon without transparency. Android cuts `icon-maskable-512.png` into a circle or another shape, so keep everything on it within 200 px of the middle.
- The Install button appears when the browser sends `beforeinstallprompt`. That needs https (or localhost) and does not happen when the site is installed already. On Android, a browser that sends nothing gets a line of text after four seconds.
- Keep `display` in the manifest at `standalone`: the Full screen buttons look for that to hide.
- **Installed, the landing page saves every tile that opens `dist/`**, about 20 MB, and says how far it is. Each time it opens online it asks the server which files changed. In an ordinary browser tab only the pages that are opened get saved.
- `sw.js` answers with the newest file when online, and with the saved one when offline or after four seconds of waiting. It handles only the landing page, `dist/`, `icons/`, `app/`, `manifest.json` and `shared/pad.js`. TimeClicker looks after itself.
- The cache is called `games-offline`, in both `sw.js` and `index.html`. Never delete other caches: TimeClicker shares the address.
- Never rename or move `sw.js` or `manifest.json`. Installed copies look for them there.
- An iPad keeps the installed app's saves apart from Safari's, so progress made in Safari does not move across.

## TimeClicker

`time-clicker/` is built in a separate private repo. It has no tile on the landing page since January 2027, but still works at its own address. It stays in the root because its installed app and offline copy belong to that address. Git tracks only its updater script; `README.md` says how to install the rest.

## Check before finishing

1. `npm run check`.
2. Open the page at 375 px, 744 px (as a touch screen) and about 1280 px wide, in light and dark mode. Nothing scrolls sideways, and no text is cut off.
3. Open the new game from its tile.
