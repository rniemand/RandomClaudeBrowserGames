# Murmuration

Steer a flock of starlings through a dusk sky. Each roost it passes adds an instrument, so the flight becomes the song. Nobody can lose. An evening lasts under five minutes. For anybody, so there is one save and no players to choose from.

Built in January 2027 from `IDEAS.md`.

## Files

- `tune.js`: the music as notes. `MODES`, `PLAYERS` (the 16 instruments, with their places), `Tune` (key, chords and melody from a seed), `Song` (what one flight makes of it), `Replay` and `checkRecord()`.
- `sim.js`: `Evening` (name, land, roosts, phrases in the air) and `Flight` (the leader of the flock, what it finds, the falcon). Also `GUESTS`.
- `world.js`: `World` draws a `Flight` and never changes it. The birds are only here: the rules know how many there are and where the leader is.
- `models.js`: which models it uses. `sound.js`: the instruments. `main.js`: input, dialogs, songbook, saving, loop.
- `tools/balance.mjs`: the check. `tools/listen.html`: a plain page to hear and measure the sound, on the dev server. It is not published.

From `shared/` it uses `basics.js`, `random.js`, `save.js`, `sound.js`, `page.js`, `messages.js`, `textures.js`, `scene.js`, `sprites.js`, `portraits.js`, `full-screen.js` and `pad.js`, and in the check `tools/rules.mjs`. Library: three.js.

Its models are in the library: `actors/evening-birds` and `scenery/evening-places` were made for it, and it borrows from `scenery/roll-places` and `nature/ember-woods`. **Add every new one there**, not here: see [its README](../../shared/assets/README.md).

These are classic scripts sharing globals. `flight.step()` pushes to `flight.events`, and `happen()` in `main.js` turns them into pictures and sound.

## The music must sound good however it is flown

- **Every note is of the chord, or goes through `Tune.fit()`**, which also keeps a caught note from grating. Everything is on the beat: a caught note waits for the next sixteenth, a burst for the next beat.
- One instrument of each role plays at a time (`who()`), and they take turns every eight bars. A full band would be mud otherwise. Who has just joined plays first, and louder, for four bars.
- Height moves the music up, one note of the chord at a time. Turning (`wild`) doubles the running notes. Gathering (`close`) hushes all but the long notes and closes a filter.
- The melody has four phrases. Each hangs in the air as a string of golden notes, as high as they sound and as far apart as they last. 60% caught is enough, and then the band plays it.
- The falcon's bars have only a drum roll and the chord.
- Notes are told `LEAD` seconds ahead. `Sound.when()` turns the rules' time into the sound card's, smoothly. Do not schedule by frames.

**Changing `MODES`, `Tune` or `Song` changes the songs in players' songbooks**, as only the flight is kept and the notes are worked out again. Changing `Evening` changes tonight's land, and the land behind old songs.

## How it plays

- **Roosts:** seven an evening, one of each role and one more, laid out as a round trip. A roost that is nearly ahead draws the flock a little. A flock that nobody steers drifts from roost to roost, without the phrases.
- **Gather** (`hold`): held, the flock draws together. Let go, it bursts open. Held for 1.7 seconds, it also shakes a star loose.
- **The falcon** comes once, from the second evening on. Gathered, she gives up and 15 birds join. Otherwise 30% flee and are back in nine seconds.
- **A guest** of another kind, one an evening, flies along on every evening after. Small flocks only add birds.
- **Home:** in the last eight bars the flock flies to the lake by itself, as fast as it must to be in time.
- **Tonight** is the same for everybody, by their own date. Any other evening is random.
- "My band" lets one instrument come along from the start.

## Balance

From the check, with 60 evenings each: nobody steering finds 7 instruments and 1.4 phrases, clumsy random steering 3.4 instruments, and a sure hand everything a little before the middle. Those are programs that know where everything is. Real people have not been measured.

## Controls

- **Touch:** drag anywhere, which is a stick where the finger lands. Gather is the round button, or a second finger.
- **Mouse:** the flock follows it, and a held button gathers. It counts only once it has moved 30 pixels.
- **Keys:** arrows or WASD, Space or Enter to gather, Esc or P to pause.
- **Controller:** the map is at the end of `main.js`.

## Saving

`localStorage` key `murmuration`: sound, who has been met (`met`, `guests`), who comes along (`bring`), best, hints seen, and the newest 20 songs (`songs`), about 2 to 4 KB each. Those with a star stay longest. Ids of `PLAYERS` and `GUESTS` are stored: never rename one.

A song is its evening's seed, `beats` (two letters for every beat: height and wildness, closeness) and `log` (what happened at which step). `checkSong()` and `checkRecord()` check all of it. If there is no room, older songs go.

Who is met is saved at once. The flight itself is not: leaving or reloading ends the evening without a song.

When testing in a browser, remove only this game's key. All games at the same address share localStorage.

## Checks

- `node games/murmuration/tools/balance.mjs` from the root (about 6 s; a number after it sets the evenings): notes in key, land, four kinds of player, songs the same when played again, timing, broken saves.
- `tools/listen.html`: "Measure all voices" gives loudness. Voices of a role should be within a few dB of each other, and all sixteen at once should peak below -3 dB.
- `npm run publish:murmuration`, then play at 375x812, 744x1133, 740x360 and 1280x800.
- In the console `flight`, `save`, `world` and `tick(dt)` are reachable by name, and `begin(12)` starts an evening.
- Measured: up to 1,700 birds, about 400,000 triangles, 41 draw calls, and about half a millisecond of script a frame on a desktop.

## Status

Complete. Played in the app's built-in browser (Chromium) at the sizes above, mostly by script, with made touches and a made controller.

Not tested: **nobody has listened to it yet.** Pitch, loudness, timing and harmony were measured, not heard. Nor a real iPad or phone (touch feel, frame rate, sound), Safari, a real controller, or how hard it is for real people.
