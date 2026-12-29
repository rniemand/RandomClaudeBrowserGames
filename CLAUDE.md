# RandomClaudeBrowserGames

A collection of small, independent browser games. The source runs as static files with no build step. npm packages are only needed for publishing.

## Games

Work on any game from the repo root. Find it here by its title or its folder, read `games/<slug>/CLAUDE.md` first, then change only that folder unless the task says otherwise.

| Title | Folder | What it is | Rules and balance | Check after changing the rules (from the root) |
|---|---|---|---|---|
| Aloft | `games/aloft` | Incremental city builder on a floating island | `sim.js` | None yet |
| Angle of Repose | `games/angle-of-repose` | Incremental sandpile | `game.js` | None yet |
| Embermarch | `games/browser-wars` | Real-time strategy with two campaigns | `src/data.js`, `src/sim.js` | `npm test --prefix games/browser-wars` |
| Clearfell | `games/clearfell` | Incremental tree cutting | `sim.js` | `node games/clearfell/tools/balance.mjs 4` |
| Counterpane | `games/counterpane` | Tower defense on a patchwork quilt | `sim.js` | `node games/counterpane/tools/balance.mjs` |
| Crabwise | `games/crabwise` | Endless shooter and runner | `sim.js` | `node games/crabwise/tools/balance.mjs 10` |
| Drystone | `games/drystone` | First-person block building on an island | `sim.js` | `node games/drystone/tools/check.mjs` |
| Every Crumb | `games/every-crumb` | Incremental ant colony | `sim.js` | `node games/every-crumb/tools/balance.mjs` |
| Hearsay | `games/hearsay` | Deduction puzzles about who is lying | `sim.js` | `node games/hearsay/tools/balance.mjs` |
| Lamplighter | `games/lamplighter` | Daily light puzzle with mirrors and prisms | `sim.js` | `node games/lamplighter/tools/balance.mjs 25` |
| Switchback | `games/switchback` | Weekly downhill racer in a soapbox cart | `sim.js` | `node games/switchback/tools/balance.mjs` |
| Syzygy | `games/syzygy` | Rhythm-flavoured incremental orbits | `sim.js` | None yet |
| Undertow | `games/undertow` | Roguelike dice battler in a submarine | `sim.js` | `node games/undertow/tools/balance.mjs` |

Games still to build are described in `IDEAS.md`, with a status for each. Update the status when a game is started and when it is built.

- If a request does not say which game it means and the context does not settle it, ask.
- Players keep long-running saves in these games. Before changing what a game stores, read the Saving section of its notes.
- Build one game with `npm run publish:<slug>`, or all of them with `npm run publish:all`. Run `npm install` first on a fresh clone.
- Shared files are `index.html` and `games.js` (landing page), `tools/publish.mjs` (used by every game's build) and `package.json`. After changing `tools/publish.mjs`, build every game.

## Conventions

- Each game lives in `games/<slug>/` (kebab-case) with its own `index.html`, and shares no code with other games.
- Register every new game in `games.js` so it appears on the landing page.
- Every game has its own `CLAUDE.md` covering its files, features, balance, saving, checks and status. Read it before changing the game, and update it in the same change. Write one for every new game, and add the game to the table above.
- Default to plain HTML, CSS and JavaScript. Never commit a library: load it from jsdelivr in `index.html` with an import map pinned to an exact version, and add the same version to `devDependencies` so publishing can bundle it.
- Use relative paths only, so games work from any base URL.
- Use classic scripts rather than local ES modules. Mark them `defer` when they need a library, so they run after the inline module that sets its global (see `games/syzygy/index.html`).
- Exception: `games/browser-wars` (Embermarch) uses ES modules, so its source needs a web server. Run `npm test` there after changing it.
- Every game has a `publish.mjs` that builds `dist/index.html`, one self-contained file. `dist/` is ignored by git.
- Each game links back to the landing page (`../../index.html`). Give that link the `data-all-games` attribute, which hides it in the published file.

## Running

`python -m http.server 8080` from the repo root, or the `games` entry in `.claude/launch.json`.
Play a game in the browser and check the console for errors before calling it done.
