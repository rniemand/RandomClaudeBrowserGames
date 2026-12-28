# Game ideas

Games we have agreed to build, in the suggested order. Titles are provisional. When one is started, move it to "Built" with a link to its folder. Its own `CLAUDE.md` takes over from there.

They were picked to fill gaps. In December 2026 four of the eight games were incrementals and the others were mostly real-time, so nothing here is an incremental.

## To build

### 1. Lamplighter: a daily light puzzle

- **Play:** place mirrors and prisms to bend one beam of light through every lantern in a small 3D town at dusk. Pieces are limited, and the town lights up as lanterns catch.
- **Why come back:** one generated puzzle a day, the same for everyone (seeded by date), a streak, a spoiler-free result to share, and an endless mode.
- **Main problem:** generating good puzzles. Build each from a solved layout, then have a solver confirm that it can be solved, and rate its difficulty by how many layouts work and how far it must search.
- **Size:** small. A visit is about five minutes.

### 2. Hearsay: a deduction game

- **Play:** a village of 8 to 12 people, one liar, and statements that contradict each other. Mark who you believe, then accuse.
- **Why come back:** generated cases that grow harder, with new kinds of statement and later more than one liar.
- **Main problem:** every case must have exactly one solution, reachable by reasoning and not guessing. Check each by trying every possible liar.
- **Size:** small. Mostly interface, so it may not need three.js.

### 3. Switchback: a downhill racer

- **Play:** drift a runaway soapbox cart down a generated mountain road. There is no engine, so speed comes only from the slope and clean cornering.
- **Why come back:** race your own ghost. Everyone gets the same track each week (seeded by week). Medals for time.
- **Main problem:** how the drifting feels, on touch as well as keys. Make one road fun before adding anything else.
- **Size:** medium. A run is one to two minutes.

### 4. Deadweight: a stacking game

- **Play:** a crane swings odd cargo onto a rocking ship. Stack it high without capsizing, then ride out a storm to bank the score.
- **Why come back:** score chasing, new cargo, ships with different decks.
- **Main problem:** stable physics. It probably needs a physics library, which makes the published file bigger. Try a plain stack of 20 boxes on a tilting deck first, and drop the idea if it jitters.
- **Size:** small to medium.

### 5. Nightshift: a stealth game

- **Play:** a museum cat burglar who is actually a cat. Dodge torch beams, knock things over to distract guards, and steal one shiny object from each floor.
- **Why come back:** hand-made floors, with ratings for speed, not being seen, and how much was broken.
- **Main problem:** guards must be easy to read: what they see, hear and will do next. Needs level design, so it is the biggest of these.
- **Size:** medium to large.

## Built

- **Undertow**, a roguelike dice battler in a submarine: [games/undertow](games/undertow).
