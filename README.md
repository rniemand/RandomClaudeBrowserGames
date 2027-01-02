# RandomClaudeBrowserGames

A collection of small browser games built with Claude.

## Playing

Serve the repo locally:

```
python -m http.server 8080
```

Then go to <http://localhost:8080>. The landing page opens the published games.

To play a game from its source, open <http://localhost:8080/games/aloft/> (or another folder). Most load three.js from a CDN, so that needs an internet connection.

To install the site on an iPad, open it in Safari, press Share, then Add to Home Screen. On Android, open it in Chrome and press Install at the top of the page, or Install in the browser's menu. Open it once from the home screen while online and wait until it says that all games are ready to play offline.

Every game can go full screen in a desktop browser, with the button in its menu, and can be played with a controller (see `CONTROLLER.md`).

## Publishing

Each game has a script that builds it into one self-contained, minified file, with three.js included:

```
npm install                       (first time only)
node games/aloft/publish.mjs      (one game)
npm run publish:all               (every game)
```

The result is `dist/<slug>/index.html`. It can be opened from disk or uploaded to any web host. **Commit it with the change that made it**: the site serves these files, so a game that is not published again stays as it was.

To build every game and check the site in one go, run `.\build.ps1`. It installs the npm packages too.

`npm run check` finds games that were changed but not published, and games missing from the landing page.

## Hosting

This folder is the site at <https://games.richardn.ca>. Serve it as static files, with `index.html` at the root. Nothing has to be built on the server.

- **TimeClicker** is not in git, because it comes from another repo. In a fresh clone, run `time-clicker/Update-TimeClicker.ps1` to install it. When replacing the served folder, carry the old `time-clicker/` across.
- **Everything in the folder is public.** The server should refuse hidden folders and files that only matter to developers. For nginx:

```nginx
# Everything in dist/ is served. Elsewhere, hide what only developers need.
location ~ ^/(?!(?:games/)?dist/)(?:.*/)?\.(?!well-known/) { return 404; }
location ~ ^/(?:games/)?(?:node_modules|_ingest|tools)(?:/|$) { return 404; }
location ~* ^/(?!(?:games/)?dist/).*\.(?:md|ps1|mjs|zip)$ { return 404; }
```

- **Old addresses** such as `/undertow/` still work if the server answers unknown addresses with the landing page, which then sends the player on. For that, every `try_files` for this folder must end in `/index.html`.
- **Addresses starting with `/games/` do not reach the `games/` folder.** On the server, `/games/` is a second address for the root of this repo, kept for old links. So `/dist/aloft/` works, and `/games/aloft/` looks for a folder `aloft` in the root. That is why published games are in `dist/`.

## Layout

```
index.html        Landing page, with a tile for every game
icons/<slug>.svg  The picture on each tile
games/<slug>/     One folder per game: entry point index.html, build script publish.mjs
dist/<slug>/      The published game, which the site serves
manifest.json, sw.js, app/   What makes the site installable and playable offline
time-clicker/     TimeClicker, built in another repo. Only its updater script is in git
tools/            The build shared by every publish script, and the check of the site
shared/           Helpers for games: chance, saving, players, sound, page, messages, controller, 3D, check scripts
shared/assets/    The 3D models of all games, and the page that shows them
```

## Guides

- [NEW-GAME.md](NEW-GAME.md): making a game, from idea to published
- [shared/README.md](shared/README.md): the helpers, by what you want to do
- [shared/assets/README.md](shared/assets/README.md): the library of 3D models, with a viewer at `/shared/assets/`
- [CONTROLLER.md](CONTROLLER.md): playing with a controller, the Steam Controller, and giving a game its map
- [LANDING.md](LANDING.md): the landing page, tiles and icons

## Adding a game

`NEW-GAME.md` has all of this in more detail.

1. Create `games/<slug>/index.html`, plus any scripts, styles and assets it needs. Use the helpers in `shared/` where they fit; the top of each file explains how.
2. Copy `publish.mjs` from another game and add a `publish:<slug>` script to `package.json`.
3. Write a `CLAUDE.md` for it, using another game's as a guide. Add the game to the table in the root `CLAUDE.md`.
4. Draw its icon and add its tile to `index.html`, as `LANDING.md` explains.
5. Run `npm run publish:<slug>`, then `npm run check`. Commit `dist/` with the rest.

## Updating a game

Change it, run its own check, then `npm run publish:<slug>` and `npm run check`. Commit `dist/` in the same commit.

After changing anything in `shared/`, run `node shared/tools/check.mjs` and check every game that uses it.
