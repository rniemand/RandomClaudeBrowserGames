# EMBERMARCH — design spec

A single-player, browser-based real-time strategy game in the tradition of Warcraft II/III,
StarCraft and Age of Empires. Original setting, no external assets, no runtime dependencies.

## 1. Pillars
1. **Readable, snappy control.** Smart right-click, attack-move, control groups, queues, rally
   points, double-click select. Orders respond on the next 50 ms tick.
2. **Short, dense matches.** A mission takes 6–15 minutes. Economy ramps quickly, armies are 15–40 units.
3. **Every mission asks a different question.** Build, lead, hold, raid, conquer.

## 2. Setting
The **March** (steel, stone, blue banners) guards the old border road. The **Cinderborn**, a host that
feeds on burnt land, has crossed it. You are Captain Rowan Vale.

## 3. Core systems
| System | Design |
|---|---|
| World | 56–80² tile grid shown in 2:1 isometric. Forest, water, rock block movement; chopping opens paths |
| Resources | Gold (mines, finite), wood (trees, finite), supply (hall 10, farm 8, cap 90) |
| Economy | Workers carry 10 per trip to the nearest hall (any resource) or camp (wood) |
| Construction | Worker walks to the site, pays on arrival; extra workers speed it up; workers also repair |
| Tech | Hall → Barracks → Smithy → Sanctum / Workshop. Upgrades: weapons, armour, range, tools |
| Combat | (damage × class bonus × buffs) − armour. Melee > cavalry > ranged > melee; siege > buildings |
| Veterancy | 3 / 8 kills give a rank: +12% damage and +15% max health each |
| Heroes | One per side; mana, a rally buff and a targeted area strike |
| Fog of war | Unexplored / explored / visible. Buildings are remembered as last seen |
| AI | Build order, worker split, unit composition, expansion, base defence, growing waves, retreat |

### Units (March / Cinderborn)
Settler/Thrall · Swordsman/Raider · Archer/Spitter · Knight/Cinderhound · Cleric/Hexer ·
Trebuchet/Hurler · Captain/Warlord. The March is tougher and heals; the Cinderborn hit harder and burn.

### Buildings
Hall, Farm, Lumber Camp, Barracks, Smithy, Tower, Sanctum, Workshop (plus Pyre and Cinder Throne as objectives).

## 4. Campaign
| # | Mission | Question | Teaches |
|---|---|---|---|
| 1 | First Smoke | Build a base, burn a raider camp | Economy, training, attack |
| 2 | The Old Road | Lead a small band with no base, rescue stragglers | Hero abilities, micro |
| 3 | Hold Thornwatch | Survive the assault until relief comes | Towers, repair, upgrades |
| 4 | Three Pyres | Destroy three pyres in any order, against a live enemy | Scouting, siege, cavalry |
| 5 | The Cinder Throne | Full-scale war and a boss | Everything |

Easy / Normal / Hard. Progress saved in localStorage. Plus **Skirmish**: 3 maps, either faction, 3 AI levels.

### The Last Ember (second campaign, played as the Cinderborn)
Set after the throne falls. Open from the start, with its own unlock order. Hero: Ashmother Vessa, a ranged caster who summons short-lived hounds.

| # | Mission | Question | New idea |
|---|---|---|---|
| 1 | Cold Ashes | Settle | Start with no base; survivors to find |
| 2 | The Ember Cart | Escort | Cart moves only when escorted and unthreatened |
| 3 | Lean Winter | Raid | Burn eight granaries before a deadline |
| 4 | Three Hearths | Control | Capture points and a race to 900 heat |
| 5 | The Sunspire | Conquer | Telegraphed sunfire on crowds until the hall falls; an old enemy joins you |

## 5. Technical design
- **Simulation** (`src/data,map,nav,sim,ai,campaign`): fixed 20 Hz, seeded RNG, no DOM. Runs in Node for tests.
- **Navigation**: Dijkstra flow fields keyed by goal, cached and shared by everyone heading there, with
  line-of-sight smoothing and local separation.
- **Graphics** (`shared/sprites.js`, `shared/assets/`, `src/models,render`): units and buildings are small 3D meshes, rendered by a
  z-buffered software rasteriser into cached sprites (8 facings), drawn on Canvas 2D with interpolation.
- **Audio** (`src/audio`): all effects and music synthesised with WebAudio.
- **Build**: `publish.mjs` bundles everything into one `dist/browser-wars/index.html` (in the repo root) that opens by double-click.

## 6. Out of scope for v1
Multiplayer, mid-mission saves, map editor, touch controls, walls, naval units.

## 7. Acceptance
- Headless tests: economy, combat, pathing, every campaign map connected, AI-vs-AI games end,
  every mission can be won and lost by a scripted player.
- In browser: 60 fps with ~100 units, no console errors, campaign playable start to finish.
