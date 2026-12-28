# RandomClaudeBrowserGames

A collection of small browser games built with Claude.

## Playing

Open `index.html` in a browser, or serve the repo locally:

```
python -m http.server 8080
```

Then go to <http://localhost:8080>.

## Layout

```
index.html        Landing page listing every game
games.js          The list of games shown on the landing page
games/<slug>/     One self-contained folder per game, entry point index.html
```

## Adding a game

1. Create `games/<slug>/index.html`, plus any scripts, styles and assets it needs.
2. Add an entry to `games.js`.
