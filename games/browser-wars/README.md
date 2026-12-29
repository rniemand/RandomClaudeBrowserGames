# Embermarch

A single-player, browser-based real-time strategy game: gather, build, scout, fight. Two five-mission campaigns, one for each side, plus skirmish against the AI. No dependencies and no asset files; all art and sound is generated in code.

## Play
Run `npm install` in the repo root once, then `npm run build` here, and open `dist/browser-wars/index.html` in the repo root in a current Chrome, Edge, Firefox or Safari.

For development, serve the whole repo (see the main README), or run `npm start` here and visit http://localhost:5173.

## Commands
| Command | What it does |
|---|---|
| `npm start` | Dev server, no build step |
| `npm test` | Simulation and campaign tests |
| `npm run build` | Bundle to `dist/browser-wars/index.html` in the repo root |
| `node tools/balance.mjs` | AI-vs-AI win rates on every skirmish map |
| `node tools/missions.mjs [id ...]` | Scripted playthrough of each mission on each difficulty |

`tools/gallery.html` (through the dev server) shows every sprite.

## Layout
Balance numbers are in `src/data.js`, missions in `src/campaign.js` (The March) and `src/campaign2.js` (The Last Ember), rules in `src/sim.js`, the opponent in `src/ai.js`. The design is in [docs/SPEC.md](docs/SPEC.md).

Progress is stored in the browser's localStorage. Missions cannot be saved part-way.
