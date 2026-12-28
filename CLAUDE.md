# RandomClaudeBrowserGames

A collection of small, independent browser games. Static files only, with no dependencies to install.

## Conventions

- Each game lives in `games/<slug>/` (kebab-case) with its own `index.html`, and shares no code with other games.
- Register every new game in `games.js` so it appears on the landing page.
- Default to plain HTML, CSS and JavaScript. If a game really needs a library, keep a copy in that game's folder rather than loading it from a CDN.
- Use relative paths only, so games work from any base URL.
- Use classic scripts rather than ES modules, so games also run when opened directly from disk.
- Exception: `games/browser-wars` (Embermarch) uses ES modules, with tests and a bundler. After changing its `src/`, run `npm test` and `npm run build` there and commit the updated `dist/`.
- Each game links back to the landing page (`../../index.html`).

## Running

`python -m http.server 8080` from the repo root, or the `games` entry in `.claude/launch.json`.
Play a game in the browser and check the console for errors before calling it done.
