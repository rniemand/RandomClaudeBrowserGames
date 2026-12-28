# RandomClaudeBrowserGames

A collection of small, independent browser games. The source runs as static files with no build step. npm packages are only needed for publishing.

## Conventions

- Each game lives in `games/<slug>/` (kebab-case) with its own `index.html`, and shares no code with other games.
- Register every new game in `games.js` so it appears on the landing page.
- Every game has its own `CLAUDE.md` covering its files, features, balance, saving, checks and status. Read it before changing the game, and update it in the same change. Write one for every new game.
- Default to plain HTML, CSS and JavaScript. Never commit a library: load it from jsdelivr in `index.html` with an import map pinned to an exact version, and add the same version to `devDependencies` so publishing can bundle it.
- Use relative paths only, so games work from any base URL.
- Use classic scripts rather than local ES modules. Mark them `defer` when they need a library, so they run after the inline module that sets its global (see `games/syzygy/index.html`).
- Exception: `games/browser-wars` (Embermarch) uses ES modules, so its source needs a web server. Run `npm test` there after changing it.
- Every game has a `publish.mjs` that builds `dist/index.html`, one self-contained file. `dist/` is ignored by git.
- Each game links back to the landing page (`../../index.html`). Give that link the `data-all-games` attribute, which hides it in the published file.

## Running

`python -m http.server 8080` from the repo root, or the `games` entry in `.claude/launch.json`.
Play a game in the browser and check the console for errors before calling it done.
