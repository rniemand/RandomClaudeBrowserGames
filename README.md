# RandomClaudeBrowserGames

A collection of small browser games built with Claude.

## Playing

Serve the repo locally:

```
python -m http.server 8080
```

Then go to <http://localhost:8080>.

The games load three.js from a CDN, so this needs an internet connection.

## Publishing

Each game has a script that builds it into one self-contained, minified file, with three.js included:

```
npm install                       (first time only)
node games/aloft/publish.mjs      (one game)
npm run publish:all               (every game)
```

The result is `games/<slug>/dist/index.html`. It can be opened from disk or uploaded to any web host. `dist/` is not committed.

## Layout

```
index.html        Landing page listing every game
games.js          The list of games shown on the landing page
games/<slug>/     One folder per game: entry point index.html, build script publish.mjs
tools/publish.mjs The build shared by every publish script
shared/           Helpers for new games: chance, saving, sound, page, 3D shapes, check scripts
```

## Adding a game

1. Create `games/<slug>/index.html`, plus any scripts, styles and assets it needs. Use the helpers in `shared/` where they fit; the top of each file explains how.
2. Copy `publish.mjs` from another game and add a `publish:<slug>` script to `package.json`.
3. Add an entry to `games.js`.
4. Write a `CLAUDE.md` for it, using another game's as a guide. Add the game to the table in the root `CLAUDE.md`.

After changing anything in `shared/`, run `node shared/tools/check.mjs` and check every game that uses it.
