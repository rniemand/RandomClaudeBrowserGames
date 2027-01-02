# Catalogue of 3D models

Written by `npm run assets -- catalog`. Do not edit it. 1163 models in 126 packs. [README.md](README.md) tells how to use them, and `npm run assets -- find <word>` searches.

A model with several looks takes arguments. They are in the head of its pack.

## actors

### [actors/advert-crowd](actors/advert-crowd.js)

Actors: a low-poly skeleton horde, the soldiers against it, and its boss. Shapes for crowds. (As Advertised)

- `horde-skeleton` Skeleton
- `horde-skeleton-far` Skeleton, for far away
- `horde-skull` Flying skull
- `blue-soldier` Little soldier
- `horde-boss` Skeleton king in armour (5 looks)

### [actors/allotment-crew](actors/allotment-crew.js)

Actors: neighbours who hold the gate, seen from behind. Shapes for crowds. (Mulch Ado)

- `neighbour-pea` Neighbour with a pea shooter
- `neighbour-hose` Neighbour with a hose
- `neighbour-fork` Neighbour with a fork
- `neighbour-mortar` Neighbour with a mortar
- `neighbour-bees` Neighbour with bees

### [actors/ants](actors/ants.js)

Actors: ants, white, to be tinted. `aLeg` says how far each point swings with a step. (Every Crumb)

- `crumb-ant` Ant (2 looks)

### [actors/bad-dreams](actors/bad-dreams.js)

Actors: bad dreams that creep over a bed, its sleeper and a cat. Each is { solid, glow }, two lists of parts, or one list. (Counterpane)

- `dream-fret` Bad dream: fret
- `dream-bogle` Bad dream: bogle
- `dream-whatif` Bad dream: whatif
- `dream-whatif2` Bad dream: whatif 2
- `dream-whatif3` Bad dream: whatif 3
- `dream-racket` Bad dream: racket
- `dream-shiver` Bad dream: shiver
- `dream-moth` Bad dream: moth
- `dream-knot` Bad dream: knot
- `dream-under` Bad dream: under
- `dream-draught` Bad dream: draught
- `dream-mare` Bad dream: mare
- `sleeper` Sleeping child
- `curled-cat` Curled up cat

### [actors/bus-people](actors/bus-people.js)

Actors: nine bus drivers and six schoolchildren. `userData.person` has `walk(step, amount, time)` and `sit(time)`. (Fare Fight)

- `bus-driver` Bus driver (9 looks)
- `school-child` Schoolchild with a bag (6 looks)
- `child-head` Head of a schoolchild, to look out of a window (6 looks)

### [actors/can-helpers](actors/can-helpers.js)

Actors: friends who help to crush cans. { group, and how it moves }. (Can Do)

- `can-helper-raccoon` Helper: raccoon
- `can-helper-hammer` Helper: hammer
- `can-helper-elephant` Helper: elephant
- `can-helper-roller` Helper: roller
- `can-helper-dinosaur` Helper: dinosaur
- `can-helper-robot` Helper: robot
- `can-helper-moon` Helper: moon
- `magpie` Magpie
- `work-glove` Hand in a leather work glove (2 looks)

### [actors/crypt-creatures](actors/crypt-creatures.js)

Actors: what haunts eight floors under a churchyard, in parts for `makeRig`, as the heroes are. (Dead Ringer)

- `crypt-foe-shambler` Creature: shambler
- `crypt-foe-boneling` Creature: boneling
- `crypt-foe-candleman` Creature: candleman
- `crypt-foe-drowned` Creature: drowned
- `crypt-foe-spitter` Creature: spitter
- `crypt-foe-eelhound` Creature: eelhound
- `crypt-foe-ashhound` Creature: ashhound
- `crypt-foe-cat` Creature: cat
- `crypt-foe-hound` Creature: hound
- `crypt-foe-sporeling` Creature: sporeling
- `crypt-foe-briar` Creature: briar
- `crypt-foe-rootwife` Creature: rootwife
- `crypt-foe-imp` Creature: imp
- `crypt-foe-slag` Creature: slag
- `crypt-foe-monk` Creature: monk
- `crypt-foe-wraith` Creature: wraith
- `crypt-foe-tollkeeper` Creature: tollkeeper
- `crypt-foe-robber` Creature: robber
- `crypt-foe-sexton` Creature: sexton
- `crypt-foe-brackish` Creature: brackish
- `crypt-foe-gardener` Creature: gardener
- `crypt-foe-rimer` Creature: rimer
- `crypt-foe-shardling` Creature: shardling
- `crypt-foe-snowman` Creature: snowman
- `crypt-foe-leaf` Creature: leaf
- `crypt-foe-clerk` Creature: clerk
- `crypt-foe-reader` Creature: reader
- `crypt-foe-bookworm` Creature: bookworm
- `crypt-foe-cogling` Creature: cogling
- `crypt-foe-cuckoo` Creature: cuckoo
- `crypt-foe-striker` Creature: striker
- `crypt-foe-winder` Creature: winder
- `crypt-foe-iceman` Creature: iceman
- `crypt-foe-registrar` Creature: registrar
- `crypt-foe-clockmaker` Creature: clockmaker
- `crypt-foe-founder` Creature: founder

### [actors/crypt-heroes](actors/crypt-heroes.js)

Actors: three heroes in parts: body, head, arms and legs. `Assets.kit('dead-ringer').makeRig(key, maker)` turns any of them into a figure with joints. (Dead Ringer)

- `hero-reeve` Hero: reeve (3 looks)
- `hero-poacher` Hero: poacher (3 looks)
- `hero-witch` Hero: witch (3 looks)
- `hero-double` The dark double of a hero (3 looks)

### [actors/crypt-villagers](actors/crypt-villagers.js)

Actors: villagers, in parts for `makeRig`, as the heroes are. (Dead Ringer)

- `villager-hobb` Villager: Hobb
- `villager-nell` Villager: Nell
- `villager-maud` Villager: Maud
- `villager-wat` Villager: Wat
- `villager-ida` Villager: Ida
- `villager-agnes` Villager: Agnes
- `villager-cuthbert` Villager: Cuthbert

### [actors/deep-monsters](actors/deep-monsters.js)

Actors: what lives under the sea. Each faces -x and moves by `userData.move(seconds)`. (Undertow)

- `deep-gaper` Of the deep: gaper
- `deep-needle` Of the deep: needle
- `deep-weed` Of the deep: weed
- `deep-parson` Of the deep: parson
- `deep-boilerback` Of the deep: boilerback
- `deep-lantern` Of the deep: lantern
- `deep-vesper` Of the deep: vesper
- `deep-jelly` Of the deep: jelly
- `deep-gulper` Of the deep: gulper
- `deep-widow` Of the deep: widow
- `deep-glass` Of the deep: glass
- `deep-choir` Of the deep: choir
- `deep-suit` Of the deep: suit
- `deep-isopod` Of the deep: isopod
- `deep-toller` Of the deep: toller

### [actors/ember-armies](actors/ember-armies.js)

Actors: two armies, the March and the Cinderborn, with their horses, hounds and engines. Each is a Sprites.Mesh for a team from 0 to 3. (Embermarch)

- `march-worker` Worker of the March (4 looks)
- `march-melee` Footman of the March (4 looks)
- `march-ranged` Archer of the March (4 looks)
- `march-caster` Healer of the March (4 looks)
- `march-hero` Hero of the March (4 looks)
- `march-cav` Rider of the March (4 looks)
- `march-siege` Trebuchet of the March (4 looks)
- `march-marshal` Marshal of the March (4 looks)
- `cinder-worker` Worker of the Cinderborn (4 looks)
- `cinder-melee` Axe fighter of the Cinderborn (4 looks)
- `cinder-ranged` Thrower of the Cinderborn (4 looks)
- `cinder-caster` Hexer of the Cinderborn (4 looks)
- `cinder-hero` Hero of the Cinderborn (4 looks)
- `cinder-cav` Hound of the Cinderborn (4 looks)
- `cinder-siege` Hurler of the Cinderborn (4 looks)
- `cinder-vessa` Vessa of the Cinderborn (4 looks)
- `cinder-cart` Cart with the ember (4 looks)

### [actors/evening-birds](actors/evening-birds.js)

Actors: birds in flight, in flat colours that read from far off. They face +z, with the middle of the body at 0, and a starling spans 1.6. (Murmuration)

- `dusk-starling` Starling in flight. { group, left, right }
- `dusk-starling-far` Starling for a flock, in few triangles
- `dusk-falcon` Falcon in flight. { group, left, right }
- `dusk-gull` Gull in flight. { group, left, right }
- `dusk-goose` Goose in flight. { group, left, right }
- `dusk-owl` Barn owl in flight. { group, left, right }
- `dusk-parakeet` Parakeet in flight. { group, left, right }
- `dusk-swan` Swan in flight. { group, left, right }
- `dusk-flamingo` Flamingo in flight. { group, left, right }
- `dusk-toucan` Toucan in flight. { group, left, right }
- `dusk-pelican` Pelican in flight. { group, left, right }
- `dusk-hen` Hen with flying goggles. { group, left, right }
- `dusk-penguin` Penguin under three balloons. { group, left, right }

### [actors/farm-animals](actors/farm-animals.js)

Actors: farm animals and some who got in by mistake. `userData` has `head` and `legs` to move. (The Last Straw)

- `farm-goose` Goose
- `farm-rooster` Rooster
- `farm-hen` Hen
- `farm-duck` Duck
- `farm-pig` Pig
- `farm-sheep` Sheep
- `farm-goat` Goat
- `farm-donkey` Donkey
- `farm-cow` Cow
- `farm-elephant` Elephant
- `farm-mole` Mole
- `farm-hedgehog` Hedgehog
- `farm-hamster` Hamster
- `farm-cat` Cat
- `farm-mouse` Mouse
- `farm-tree` Tree
- `farm-hens` Hen, by the name used for several

### [actors/garden-insects](actors/garden-insects.js)

Actors: bees, the insects they fight, and three bosses. Shapes for crowds. (Bee Line)

- `bee` Bee
- `bee-wings` Wings of a bee
- `bee-crown` Crown of the queen
- `garden-ant` Ant
- `garden-beetle` Beetle
- `garden-wasp` Wasp
- `garden-snail` Snail
- `garden-boss` Boss of the garden (3 looks)

### [actors/garden-mice](actors/garden-mice.js)

Actors: a mouse in parts to be tinted, drawn many at a time, and a snail. (Rubble and Squeak)

- `mouse-parts` Mouse in a coat, in parts
- `shiny-snail` Snail

### [actors/garden-neighbours](actors/garden-neighbours.js)

Actors: a little beetle with parts that move, and the neighbours it meets in a garden. They face +z and stand on y = 0. A beetle is 1 long. (Undergrowth)

- `shell-beetle` Beetle hero. { group, body, head, cases, wings, legs, feelers, boots, claws } (3 looks)
- `lost-ladybird` Little ladybird. { group, left, right }
- `mother-ladybird` Ladybird in a shawl. { group, head }
- `sock-spider` Spider who knits. { group, head, arms }
- `lamp-moth` Moth. { group, left, right }
- `pond-toad` Toad. { group, throat }
- `earth-worm` Worm coming out of the ground. { group, head }
- `busy-ant` Ant with a crumb. { group, head }

### [actors/harbour-birds](actors/harbour-birds.js)

Actors: who works in the harbour. (Deadweight)

- `crane-driver` Crane driver, who is a crane

### [actors/harbour-crew](actors/harbour-crew.js)

Actors: sailors seen from behind, with what they fight with. Shapes for crowds. `aStep` in them says when a leg steps. (Crabwise)

- `sailor-hand` Deck hand in a yellow coat
- `sailor-harpooner` Harpooner
- `sailor-stoker` Stoker with a boiler
- `sailor-gunner` Gunner with a mortar

### [actors/hedge-witches](actors/hedge-witches.js)

Actors: six witches known by their hats, and the creatures of the wood that come at night. They face +x. (Hexwright)

- `witch-sorrel` Witch Sorrel
- `witch-bryony` Witch Bryony
- `witch-damson` Witch Damson
- `witch-nettle` Witch Nettle
- `witch-tansy` Witch Tansy
- `witch-yarrow` Witch Yarrow
- `wood-bogle` Creature of the wood: bogle
- `wood-newt` Creature of the wood: newt
- `wood-bat` Creature of the wood: bat
- `wood-tusker` Creature of the wood: tusker
- `wood-puff` Creature of the wood: puff
- `wood-stump` Creature of the wood: stump
- `wood-moth` Creature of the wood: moth
- `wood-stag` Creature of the wood: stag
- `wood-oak` Creature of the wood: oak
- `wood-toad` Creature of the wood: toad

### [actors/house-helpers](actors/house-helpers.js)

Actors: helpers about the house. (Knock Knock)

- `robot-vacuum` Robot vacuum cleaner
- `woodpecker` Woodpecker with a helmet

### [actors/jam-pests](actors/jam-pests.js)

Actors: garden pests. They face +x. (Well Preserved)

- `pest-slug` Pest: slug
- `pest-earwig` Pest: earwig
- `pest-snail` Pest: snail
- `pest-wasp` Pest: wasp
- `pest-wings` Pest: wings
- `pest-aphid` Pest: aphid
- `pest-caterpillar` Pest: caterpillar
- `pest-beetle` Pest: beetle
- `pest-crown` Pest: crown

### [actors/lost-property](actors/lost-property.js)

Actors: lost property that came alive. Lists of parts: join them with `merge` of the kit, or use `Assets.shape`. (Fare Fight)

- `lost-sock` Living sock
- `lost-mitten` Living mitten
- `lost-lunchbox` Living lunchbox
- `lost-shoe` Living shoe
- `lost-umbrella` Living umbrella
- `lost-clock` Living clock
- `lost-book` Living book
- `lost-backpack` Living backpack
- `lost-wallet` Living wallet
- `lost-gymbag` Living gymbag
- `lost-accordion` Living accordion
- `lost-flamingo` Living flamingo
- `lost-box` Living box

### [actors/lumberjacks](actors/lumberjacks.js)

Actors: a little lumberjack and what he works with. One shape each, coloured by vertex. (Clearfell)

- `lumberjack` Lumberjack in a marked jacket
- `lumberjack-axe` Small axe
- `felled-log` Log
- `great-axe` Great axe, whose head can grow
- `sawmill` Sawmill with a saw that turns

### [actors/moon-bunnies](actors/moon-bunnies.js)

Actors: rabbits in spacesuits, big and small. (Dust Bunnies)

- `moon-bunny` Moon bunny (4 looks)
- `moon-bunny-kit` Baby moon bunny with a broom (4 looks)

### [actors/museum-night](actors/museum-night.js)

Actors: a cat burglar and the guards. They face +x. (Nightshift)

- `burglar-cat` Cat burglar (4 looks)
- `museum-guard` Museum guard (4 looks)

### [actors/party-guests](actors/party-guests.js)

Actors: children and other guests in fancy dress, with arms and feet that move, and a very old dragon. (A Million Candles)

- `party-penguin` Party guest: penguin
- `party-duck` Party guest: duck
- `party-frog` Party guest: frog
- `party-ghost` Party guest: ghost
- `party-cactus` Party guest: cactus
- `party-robot` Party guest: robot
- `party-snowman` Party guest: snowman
- `party-cow` Party guest: cow
- `party-octopus` Party guest: octopus
- `party-toast` Party guest: toast
- `party-pickle` Party guest: pickle
- `party-alien` Party guest: alien
- `party-teapot` Party guest: teapot
- `party-lion` Party guest: lion
- `party-astronaut` Party guest: astronaut
- `party-banana` Party guest: banana
- `party-bat` Party guest: bat
- `party-sheep` Party guest: sheep
- `party-parrot` Party guest: parrot
- `party-knight` Party guest: knight
- `party-mushroom` Party guest: mushroom
- `party-baby` Party guest: baby
- `gramps-dragon` Gramps, a dragon a million years old

### [actors/passengers](actors/passengers.js)

Actors: passengers, one shape each. (Running Late)

- `passenger` Passenger (8 looks)

### [actors/roll-helpers](actors/roll-helpers.js)

Actors: a mole and a hare who help. (On a Roll)

- `helmet-mole` Mole with a helmet
- `white-hare` Hare

### [actors/rooftop-cats](actors/rooftop-cats.js)

Actors: cats on cushions that wake in the light. (Lamplighter)

- `cushion-cat` Cat on a cushion (3 looks)

### [actors/runaway-buns](actors/runaway-buns.js)

Actors: buns on the run, and their six bosses. Lists of parts for crowds. White parts take the colour of the crowd. (Loaf and Order)

- `bun-dough` Runaway dough
- `bun-roll` Runaway roll
- `bun-cob` Runaway cob loaf
- `bun-crusty` Runaway crusty loaf
- `bun-doughnut` Runaway doughnut
- `bun-hole` Runaway doughnut hole
- `bun-pretzel` Runaway pretzel
- `bun-boss0` Boss bun 1
- `bun-boss1` Boss bun 2
- `bun-boss2` Boss bun 3
- `bun-boss3` Boss bun 4
- `bun-boss4` Boss bun 5
- `bun-boss5` Boss bun 6

### [actors/sea-turtle](actors/sea-turtle.js)

Actors: the turtle that carries a city. `head`, `front` and `back` flippers move by themselves. (High and Dry)

- `city-turtle` Giant turtle, in parts

### [actors/shore-creatures](actors/shore-creatures.js)

Actors: crabs and other things that come up a causeway from the sea, and three giant ones. Shapes for crowds. `aStep` in them says when a leg steps. (Crabwise)

- `shore-crab` Crab
- `shore-ghost` Ghost crab
- `shore-hermit` Hermit crab
- `shore-urchin` Rolling sea urchin
- `shore-lobster` Lobster
- `shore-giant` Giant of the sea, whose claws are separate (3 looks)

### [actors/sleepy-zombies](actors/sleepy-zombies.js)

Actors: sleepy zombies, dressed in any colour. `sleepy-zombie-parts` gives the shapes for drawing a crowd. (Rest in Paint)

- `sleepy-zombie` Sleepy zombie (6 looks)
- `sleepy-zombie-parts` Parts of a zombie, with hats and clothes

### [actors/snow-kids](actors/snow-kids.js)

Actors: a child in a winter coat. (Snow Problem)

- `snow-kid` Child in a winter coat (2 looks)

### [actors/undead-vegetables](actors/undead-vegetables.js)

Actors: vegetables that rose from the compost, and their bosses. Shapes for crowds. (Mulch Ado)

- `undead-spud` Undead potato
- `undead-carrot` Undead carrot
- `undead-onion` Undead onion
- `undead-chilli` Undead chilli
- `undead-pumpkin` Undead pumpkin
- `undead-garlic` Undead garlic
- `undead-gold` Undead golden marrow
- `veg-boss-king` King Spud
- `veg-boss-marrow` The great marrow
- `veg-boss-queen` Queen Onion
- `veg-boss-don` Don Chilli
- `veg-boss-jack` Jack the pumpkin

## buildings

### [buildings/branch-line-stations](buildings/branch-line-stations.js)

Buildings: a small station and a tunnel mouth, as lists of parts to merge into a landscape. (Branch Line)

- `branch-station` Station at the end of the line (2 looks)

### [buildings/crypt-chapel](buildings/crypt-chapel.js)

Buildings: what is left of a chapel, seven wide, open to the front. (Dead Ringer)

- `village-chapel-ruin` Ruin of a chapel

### [buildings/crypt-village](buildings/crypt-village.js)

Buildings: a village by night. (Dead Ringer)

- `village-house` Timber house with lit windows (3 looks)
- `village-fir` Dark fir

### [buildings/drowned-harbour](buildings/drowned-harbour.js)

Buildings: a harbour in a risen sea: houses up to their sills, a leaning lighthouse, and a crane on a mast. (Deadweight)

- `drowned-house` House up to its sills in the sea (4 looks)
- `drowned-lighthouse` Lighthouse in the sea. { group, lamp }
- `harbour-bollard` Bollard
- `harbour-crane` Crane. { group, jib, trolley }, which move. Its driver is crane-driver

### [buildings/ember-towns](buildings/ember-towns.js)

Buildings: the towns of the March and of the Cinderborn. Each is a Sprites.Mesh for a team from 0 to 3. (Embermarch)

- `march-hall` Hall of the March (4 looks)
- `march-farm` Farm of the March (4 looks)
- `march-camp` Camp of the March (4 looks)
- `march-barracks` Barracks of the March (4 looks)
- `march-smithy` Smithy of the March (4 looks)
- `march-tower` Tower of the March (4 looks)
- `march-sanctum` Sanctum of the March (4 looks)
- `march-workshop` Workshop of the March (4 looks)
- `cinder-hall` Hall of the Cinderborn (4 looks)
- `cinder-farm` Farm of the Cinderborn (4 looks)
- `cinder-camp` Camp of the Cinderborn (4 looks)
- `cinder-barracks` Barracks of the Cinderborn (4 looks)
- `cinder-smithy` Smithy of the Cinderborn (4 looks)
- `cinder-tower` Tower of the Cinderborn (4 looks)
- `cinder-sanctum` Sanctum of the Cinderborn (4 looks)
- `cinder-workshop` Workshop of the Cinderborn (4 looks)
- `ember-mine` Mine with gold
- `march-spire` Spire of light (4 looks)
- `cinder-pyre` Pyre
- `cinder-throne` Throne of ash (4 looks)

### [buildings/farm](buildings/farm.js)

Buildings: a farm. (The Last Straw)

- `farm-barn` Barn with open doors (2 looks)
- `farm-silo` Silo
- `farm-windmill` Windmill
- `gramophone` Gramophone
- `farm-fence` Fence in a ring

### [buildings/hex-hamlet](buildings/hex-hamlet.js)

Buildings: what stands on the hexes of a hamlet. (Hexwright)

- `hamlet-house` Thatched house (3 looks)
- `hamlet-well` Well
- `bone-hedge` Thorn hedge
- `dark-mound` Mound
- `hamlet-ruin` Ruin of a house

### [buildings/hill-village](buildings/hill-village.js)

Buildings: what stands along a mountain road. (Switchback)

- `hill-house` House with a pitched roof (3 looks)
- `finish-banner` Banner over a road

### [buildings/night-town](buildings/night-town.js)

Buildings: narrow town houses whose windows light up, with userData.light(on). (Lamplighter)

- `town-house` Town house with windows that light up (3 looks)

### [buildings/railway-works](buildings/railway-works.js)

Buildings: a bridge over the line, a length of tunnel, and the arm that picks things up. (Running Late)

- `railway-bridge` Bridge over the line, its span this high
- `railway-tunnel` Length of tunnel, open to the front. { solid, glow }
- `grabbing-claw` Claw with three fingers

### [buildings/sea-city](buildings/sea-city.js)

Buildings: the quarters of a white city on a hill. One shape each. (High and Dry)

- `sea-house1` House 1
- `sea-house2` House 2
- `sea-house3` House 3
- `sea-house4` House 4
- `sea-stall` Stall
- `sea-hall` Hall
- `sea-belfry` Belfry
- `sea-chapel` Chapel
- `sea-tree` Tree
- `sea-cypress` Cypress
- `sea-blossom` Blossom
- `sea-bed` Bed
- `sea-fountain` Fountain
- `sea-pavilion` Pavilion
- `sea-ship` Ship
- `sea-crane` Crane
- `sea-store` Store
- `sea-library` Library
- `sea-study` Study
- `sea-observatory` Observatory
- `sea-dish` Dish
- `sea-obelisk` Obelisk
- `sea-arch` Arch
- `sea-lamp` Lamp
- `sea-pennant` Pennant
- `sea-pillar` Pillar
- `sea-coral` Coral
- `sea-wall` Wall
- `sea-citadel` Citadel, in stages (3 looks)

### [buildings/sea-wonders](buildings/sea-wonders.js)

Buildings: nine wonders about 6 high. `spin` turns about `axis` at `at`. (High and Dry)

- `wonder-colossus` Wonder: colossus
- `wonder-dome` Wonder: dome
- `wonder-organ` Wonder: organ
- `wonder-tree` Wonder: tree
- `wonder-wheel` Wonder: wheel
- `wonder-beacon` Wonder: beacon
- `wonder-spire` Wonder: spire
- `wonder-orrery` Wonder: orrery
- `wonder-gate` Wonder: gate

### [buildings/sky-island](buildings/sky-island.js)

Buildings: a town on a floating island, which grows with its level, and the six-sided pieces of land under it. Each is a list of shapes coloured by vertex. (Aloft)

- `sky-cottage` Cottages, towers from level 25 (3 looks)
- `sky-market` Market with stalls (3 looks)
- `sky-workshop` Workshop with chimneys (3 looks)
- `sky-park` Park with a fountain (3 looks)
- `sky-academy` Academy with a dome (3 looks)
- `sky-sail` Windmill tower, without its blades (3 looks)
- `sky-dock` Dock for airships (3 looks)
- `sky-forge` Forge, without its light (3 looks)
- `sky-spire` Spire (3 looks)
- `sky-land` Six-sided piece of a floating island (5 looks)

### [buildings/snow-town](buildings/snow-town.js)

Buildings: a town under snow. (Snow Problem)

- `snow-town-house` House (3 looks)
- `snow-town-shop` Shop (3 looks)
- `snow-town-block` Block (3 looks)
- `snow-town-school` School
- `snow-town-store` Store (3 looks)
- `snow-town-hangar` Hangar (3 looks)
- `snow-town-terminal` Terminal
- `snow-town-lodge` Lodge (3 looks)

### [buildings/train-rooms](buildings/train-rooms.js)

Buildings: rooms that stand on a railway car, open to the front. { solid, glow }. (Running Late)

- `room-bunks` Room: bunks
- `room-solar` Room: solar
- `room-boiler` Room: boiler
- `room-battery` Room: battery
- `room-tank` Room: tank
- `room-planter` Room: planter
- `room-beans` Room: beans
- `room-stove` Room: stove
- `room-lamp` Room: lamp
- `room-store` Room: store
- `room-condenser` Room: condenser
- `room-icebox` Room: icebox
- `room-workshop` Room: workshop
- `room-wind` Room: wind
- `room-blades` Room: blades
- `room-kitchen` Room: kitchen
- `room-grabber` Room: grabber
- `room-dewnet` Room: dewnet
- `room-thermopile` Room: thermopile
- `room-digester` Room: digester
- `room-parlour` Room: parlour
- `room-mirror` Room: mirror
- `room-flywheel` Room: flywheel
- `room-lookout` Room: lookout

## clothes

### [clothes/beetle-hats](clothes/beetle-hats.js)

Clothes: hats and a scarf for a beetle. They stand on y = 0, the top of a head 0.2 wide, and face +z. The scarf goes round a neck at y = 0. (Undergrowth)

- `beetle-hat-cap` Acorn cap
- `beetle-hat-lily` Water lily hat
- `beetle-hat-scarf` Red scarf
- `beetle-hat-crown` Crown of sunflower petals

### [clothes/moon-hats](clothes/moon-hats.js)

Clothes: funny hats for small heads. (Dust Bunnies)

- `moon-hat-chef` Hat: chef
- `moon-hat-bow` Hat: bow
- `moon-hat-cap` Hat: cap
- `moon-hat-mouse` Hat: mouse
- `moon-hat-straw` Hat: straw
- `moon-hat-pineapple` Hat: pineapple
- `moon-hat-snorkel` Hat: snorkel
- `moon-hat-duck` Hat: duck
- `moon-hat-wizard` Hat: wizard
- `moon-hat-unicorn` Hat: unicorn
- `moon-hat-chick` Hat: chick
- `moon-hat-flowers` Hat: flowers
- `moon-hat-party` Hat: party
- `moon-hat-crown` Hat: crown

## food

### [food/crumbs](food/crumbs.js)

Food and more: everything that an ant colony carries home, from a crumb of sugar to a volcano, each about as long as an ant can drag. One shape each, coloured by vertex. (Every Crumb)

- `crumb-crumb` Crumb
- `crumb-sugar` Sugar
- `crumb-seed` Seed
- `crumb-fly` Fly
- `crumb-raisin` Raisin
- `crumb-biscuit` Biscuit
- `crumb-berry` Berry
- `crumb-cheese` Cheese
- `crumb-egg` Egg
- `crumb-sandwich` Sandwich
- `crumb-grape` Grape
- `crumb-pie` Pie
- `crumb-cake` Cake
- `crumb-flower` Flower
- `crumb-cabbage` Cabbage
- `crumb-bush` Bush
- `crumb-gnome` Gnome
- `crumb-compost` Compost
- `crumb-shed` Shed
- `crumb-apple` Apple
- `crumb-bin` Bin
- `crumb-tree` Tree
- `crumb-car` Car
- `crumb-house` House
- `crumb-icecream` Icecream
- `crumb-bakery` Bakery
- `crumb-block` Block
- `crumb-tower` Tower
- `crumb-park` Park
- `crumb-market` Market
- `crumb-stadium` Stadium
- `crumb-palace` Palace
- `crumb-wood` Wood
- `crumb-farm` Farm
- `crumb-town` Town
- `crumb-hill` Hill
- `crumb-castle` Castle
- `crumb-peak` Peak
- `crumb-jungle` Jungle
- `crumb-capital` Capital
- `crumb-range` Range
- `crumb-ice` Ice
- `crumb-volcano` Volcano
- `crumb-pyramid` Pyramid
- `crumb-lastcrumb` The last crumb
- `crumb-woodlouse` Woodlouse
- `crumb-wasp` Wasp
- `crumb-spider` Spider
- `crumb-toad` Toad
- `crumb-hen` Hen
- `crumb-dog` Dog
- `crumb-cat` Cat
- `crumb-van` Van
- `crumb-tank` Tank
- `crumb-anteater` Anteater
- `crumb-dragon` Dragon
- `crumb-robot` Robot
- `crumb-redqueen` Redqueen
- `crumb-guest0` Guest 0
- `crumb-guest1` Guest 1
- `crumb-guest2` Guest 2
- `crumb-guest3` Guest 3
- `crumb-guest4` Guest 4
- `crumb-guest5` Guest 5
- `crumb-guest6` Guest 6

### [food/party-food](food/party-food.js)

Food: jellies, a pie and candles. (A Million Candles)

- `jelly-friend` Jelly with a face (3 looks)
- `custard-pie` Custard pie
- `number-candle` Number candle (5 looks)
- `party-candle` Birthday candle

### [food/throwables](food/throwables.js)

Food: a turnip and a cream pie to throw, and the flower that comes up where a zombie fell asleep. (Rest in Paint)

- `turnip` Turnip
- `cream-pie` Cream pie with a cherry
- `sleep-flower` Little flower. { stem, petals }, the petals to be tinted

## nature

### [nature/ant-hill](nature/ant-hill.js)

Nature: the way into a nest. (Every Crumb)

- `ant-hole` Hole with a rim of sand

### [nature/ember-woods](nature/ember-woods.js)

Nature: trees and rocks of four lands, and fires and a shrine. Each is a Sprites.Mesh. (Embermarch)

- `ember-tree-green` Green trees (3 looks)
- `ember-tree-autumn` Autumn trees (3 looks)
- `ember-tree-snow` Snowy trees (3 looks)
- `ember-tree-ash` Burnt trees (3 looks)
- `ember-rock` Rocks (4 looks)
- `ember-hearth` Great hearth. 0 is cold, 1 burns red, 2 blue (3 looks)
- `ember-pit` Camp fire
- `ember-shrine` Shrine with a blue light

### [nature/farm-woods](nature/farm-woods.js)

Nature: many trees in one draw, from a list of [x, z, size]. (The Last Straw)

- `farm-forest` Trees (2 looks)

### [nature/giant-garden](nature/giant-garden.js)

Nature: flowers, vegetables and bushes as big as a bee sees them. (Bee Line)

- `giant-blossom` Blossom
- `giant-bush` Bush
- `giant-bud` Flower bud
- `flower-hoop` Hoop of flowers
- `giant-daisy` Giant flower
- `giant-daisies` Two giant daisies
- `giant-violet` Giant violet
- `giant-tulip` Giant tulip
- `garden-stones` Garden stones
- `giant-lettuce` Giant lettuce
- `giant-carrot` Giant carrot
- `giant-tomato-pot` Tomatoes in a pot
- `giant-pumpkin` Giant pumpkin
- `giant-toadstool` Giant toadstool
- `giant-wild-daisies` Two wild daisies
- `giant-gnome` Garden gnome
- `giant-grass` Tall grass

### [nature/high-sea](nature/high-sea.js)

Nature: life on a wide sea about a city: boats, gulls, rocks, walkers and a shining manta. One shape each, coloured by vertex. (High and Dry)

- `sea-sailboat` Sailing boat
- `sea-gull` Gull with wings out
- `sea-walker` Little walker, to be tinted
- `sea-rocks` Rocks far out, with moss
- `sea-manta` Manta that shines. Its edges are for the game to beat

### [nature/jam-garden](nature/jam-garden.js)

Nature: a kitchen garden seen from above, one tile each. (Well Preserved)

- `fruit-bush` Fruit bush (4 looks)
- `garden-tree` Garden: tree
- `garden-fir` Garden: fir
- `garden-rock` Garden: rock
- `garden-tuft` Garden: tuft
- `garden-flower` Garden: flower
- `garden-lily` Garden: lily
- `garden-tin` Garden: tin
- `garden-post` Garden: post

### [nature/mouse-garden](nature/mouse-garden.js)

Nature: what grows and crawls about a mouse, in mouse metres: toadstools, a flower, an ant, and the paws and hat of the mouse. (Rubble and Squeak)

- `tall-toadstool` Spotted toadstool (2 looks)
- `garden-daisy` Head of a flower, its petals to be tinted
- `tiny-ant` Ant
- `mouse-paw` Paw of a mouse, palm up
- `mouse-hat` Hat for a mouse

### [nature/planet-trees](nature/planet-trees.js)

Nature: trees of eight worlds, two units high. One shape each. White leaves are for the game to tint. (Clearfell)

- `planet-tree-pine` Pine
- `planet-tree-maple` Maple, to be tinted
- `planet-tree-palm` Palm
- `planet-tree-fir` Snowy fir
- `planet-tree-char` Burnt tree with embers
- `planet-tree-cap` Giant mushroom, to be tinted
- `planet-tree-glass` Crystal tree
- `planet-tree-giant` Old broadleaf tree
- `planet-stump` Tree stump (2 looks)

### [nature/poster-worlds](nature/poster-worlds.js)

Nature: planets in the flat colours of an old poster, and a comet. Each is a Group in one paint, which can be given. (Syzygy)

- `poster-world-ember` Rough little world
- `poster-world-hermit` World with one ring
- `poster-world-twin` Two worlds that touch
- `poster-world-prime` World of twelve faces
- `poster-world-choir` World with three moons
- `poster-world-pendulum` World with a pendulum
- `poster-world-lens` World that is a ring
- `poster-world-fever` World of eight faces
- `poster-world-frost` Icy world with a peak
- `poster-world-vault` World that is a strongbox
- `poster-world-herald` World that is a cone
- `poster-world-colossus` Giant with a tilted ring
- `poster-world-mayfly` World with wings
- `poster-world-echo` World in two rings
- `poster-world-drum` World that is a drum
- `poster-world-moth` World with pointed wings
- `poster-world-umbra` World in a dark ring
- `poster-comet` Comet with a tail

### [nature/sea-bed](nature/sea-bed.js)

Nature: what one passes on the way down: a wreck, sponges, a smoking vent and weed. (Undertow)

- `sunken-ship` Sunken ship on its side
- `sea-sponge` Sponge (2 looks)
- `sea-vent` Vent that glows. { group, glow } (2 looks)
- `sea-weed` Weed. `userData.sway(t, bend, speed)` moves it (2 looks)

### [nature/train-plants](nature/train-plants.js)

Nature: odd plants for a pot, in any colour. (Running Late)

- `plant-fern` Plant: fern (3 looks)
- `plant-moss` Plant: moss (3 looks)
- `plant-flower` Plant: flower (3 looks)
- `plant-bell` Plant: bell (3 looks)
- `plant-vine` Plant: vine (3 looks)
- `plant-spike` Plant: spike (3 looks)
- `plant-tree` Plant: tree (3 looks)
- `plant-root` Plant: root (3 looks)
- `plant-grass` Plant: grass (3 looks)

## scenery

### [scenery/advert-gate](scenery/advert-gate.js)

Scenery: the frame of a gate that gives soldiers. (As Advertised)

- `advert-gate` Gate frame

### [scenery/allotment](scenery/allotment.js)

Scenery: what stands round an allotment at night. Shapes with vertex colours. (Mulch Ado)

- `allotment-shed` Garden shed
- `allotment-glass` Greenhouse
- `allotment-crow` Scarecrow
- `allotment-tree` Bare tree
- `allotment-patch` Pumpkin patch
- `allotment-barrow` Wheelbarrow
- `allotment-lamp` Garden lamp
- `allotment-hedge` Hedge
- `allotment-sign` Sign

### [scenery/bedstead](scenery/bedstead.js)

Scenery: a wooden bed for a game that is played on its covers, and a pillow. The bed is a list of shapes coloured by vertex. (Counterpane)

- `bedstead` Wooden bed with a mattress
- `bed-pillow` Pillow
- `heirloom-trim` Golden ring with pearls, round a treasure

### [scenery/causeway](scenery/causeway.js)

Scenery: what stands along a causeway in the sea. One shape each, coloured by vertex. (Crabwise)

- `causeway-post` Mooring post with a rope to the next
- `causeway-lamp` Lamp post
- `causeway-wreck` Washed up wreck with a barrel and a crate
- `causeway-poles` Three poles to hang signs on

### [scenery/crypt-relics](scenery/crypt-relics.js)

Scenery: a great relic for the back of a hall on each floor, and small litter for the ground. Relics are [parts, parts that glow]. (Dead Ringer)

- `relic-undercroft` Relic: angel over a grave
- `relic-cisterns` Relic: sluice wheel
- `relic-roots` Relic: old stump
- `relic-icehouse` Relic: block of winter
- `relic-foundry` Relic: bell furnace
- `relic-library` Relic: parish register
- `relic-works` Relic: great clock
- `relic-belfry` Relic: cracked bell
- `litter-undercroft` Litter: undercroft, each piece by itself
- `litter-cisterns` Litter: cisterns, each piece by itself
- `litter-roots` Litter: roots, each piece by itself
- `litter-icehouse` Litter: icehouse, each piece by itself
- `litter-foundry` Litter: foundry, each piece by itself
- `litter-library` Litter: library, each piece by itself
- `litter-works` Litter: works, each piece by itself
- `litter-belfry` Litter: belfry, each piece by itself

### [scenery/dungeon-wall](scenery/dungeon-wall.js)

Scenery: what stands along the wall of a dungeon. (As Advertised)

- `wall-torch` Torch that glows (2 looks)
- `dungeon-barrel` Barrel with a hoop
- `horde-door` Iron door, without its stripes and writing

### [scenery/evening-places](scenery/evening-places.js)

Scenery: places at the edge of a small town where birds gather at dusk. One shape each, about 1 to 3 wide, to go with roll-places. (Murmuration)

- `dusk-pylon` Pylon with its wires
- `dusk-water-tower` Water tower
- `dusk-bandstand` Bandstand
- `dusk-stones` Ring of standing stones
- `dusk-greenhouse` Greenhouse
- `dusk-reeds` Reeds
- `dusk-barge` Canal barge

### [scenery/garden-web](scenery/garden-web.js)

Scenery: a spider's web between two twigs. (Bee Line)

- `spider-web` Spider's web between twigs

### [scenery/giant-garden](scenery/giant-garden.js)

Scenery: things of people, huge beside a mouse, in mouse metres. (Rubble and Squeak)

- `giant-ball` Ball
- `giant-boot` Boot with a front door
- `giant-pot` Flower pot
- `giant-watering-can` Watering can

### [scenery/house-rooms](scenery/house-rooms.js)

Scenery: twelve furnished rooms without the wall in front, and a garden party. (Knock Knock)

- `house-room` Furnished room (12 looks)
- `lawn-party` Garden party with a cake

### [scenery/old-town](scenery/old-town.js)

Scenery: a small old town: house fronts that face +z, a church, and what stands in the street. (Rest in Paint)

- `old-town-house` House front, plain or a shop (4 looks)
- `old-town-church` Church with a clock tower
- `old-town-tree` Broad-leaved tree
- `old-town-street` Thing in the street (10 looks)

### [scenery/railside](scenery/railside.js)

Scenery: country along a railway, a platform, and goods to pick up. Stretches repeat every `WIDE` metres. (Running Late)

- `railside-goods` Goods beside the line (7 looks)
- `railside-platform` Station platform
- `railside-platform-glow` Lights of the station platform
- `railside-land` Stretch of country (5 looks)
- `railside-horizon` Far horizon (5 looks)

### [scenery/road-signs](scenery/road-signs.js)

Scenery: a sign that warns of a curve. (Switchback)

- `curve-sign` Sign with an arrow. -1 points left, 1 right (2 looks)

### [scenery/roll-places](scenery/roll-places.js)

Scenery: what stands on the ground, from a daisy to a whale. One shape each, about 1 to 3 wide. (On a Roll)

- `roll-daisy` Daisy
- `roll-mushroom` Mushroom
- `roll-gnome` Gnome
- `roll-oak` Oak
- `roll-sheep` Sheep
- `roll-bale` Bale
- `roll-cottage` Cottage
- `roll-church` Church
- `roll-wood` Wood
- `roll-barn` Barn
- `roll-windmill` Windmill
- `roll-town` Town
- `roll-castle` Castle
- `roll-mountain` Mountain
- `roll-city` City
- `roll-lighthouse` Lighthouse
- `roll-cloud` Cloud
- `roll-volcano` Volcano
- `roll-iceberg` Iceberg
- `roll-whale` Whale

### [scenery/school-run](scenery/school-run.js)

Scenery: the edge of a street: houses, trees, hedges, bus stops and lamps. (Fare Fight)

- `school-street` Street of houses round a square

### [scenery/scrapyard](scenery/scrapyard.js)

Scenery: what lies about in a scrapyard, in metres: drums, pallets, tyres, containers, power poles, and belts to run things along. (Can Do)

- `oil-drum` Oil drum (3 looks)
- `wooden-pallet` Pallet
- `old-tyre` Tyre, lying down
- `shipping-container` Shipping container (3 looks)
- `power-pole` Pole for power lines, ten metres high
- `belt-between` Belt or chute between two places. { group, a, b }
- `finds-shelf` Shelf with two boards

### [scenery/snow-street](scenery/snow-street.js)

Scenery: what stands by a snowy road. (Snow Problem)

- `snow-car` Car (6 looks)
- `snow-bus` Bus
- `snow-plane` Plane (3 looks)
- `snow-post` Post
- `snow-lamp` Lamp
- `snow-hydrant` Hydrant
- `snow-mailbox` Mailbox
- `snow-pot` Pot
- `snow-hoop` Hoop
- `snow-bench` Bench
- `snow-booth` Booth
- `snow-tree` Tree
- `snow-snowman` Snowman
- `snow-present` Present (6 looks)
- `snow-cane` Cane
- `snow-gantry` Road signs over a highway

### [scenery/storm-garden](scenery/storm-garden.js)

Scenery: a garden after a storm, as big as a beetle sees it. Ledges hang from y = 0 with their top there, and go `w` along x. All else stands on y = 0. (Undergrowth)

- `storm-lamp` Glowing bellflower lamp. { group, bell, light }
- `storm-house` House in an upturned flower pot
- `storm-leaf` Big leaf to stand on (2 looks)
- `storm-pad` Lily pad (2 looks)
- `storm-shelf` Shelf of bracket fungus (2 looks)
- `storm-root` Root to stand on (2 looks)
- `storm-basket` Hanging basket
- `storm-sunflower` Head of a sunflower, face to the front
- `storm-cap` Springy toadstool
- `storm-thorns` Brambles
- `storm-cactus` Row of little cactuses
- `storm-bulrush` Head of a bulrush
- `storm-glow-shrooms` Glowing mushrooms (2 looks)
- `storm-crystals` Crystals (2 looks)
- `storm-fern` Fern (2 looks)
- `storm-heater` Warm pipe with a grille
- `storm-lens` Lost reading glass
- `storm-buried` Toy lost in the earth long ago (6 looks)

## things

### [things/allotment-tools](things/allotment-tools.js)

Things: mallet, broom and fork, and the shredder they feed. (Mulch Ado)

- `shredder-roller` Roller with teeth
- `shredder` Shredder
- `allotment-gate` Gate
- `veg-mallet` Mallet
- `veg-broom` Broom
- `thrown-fork` Garden fork

### [things/barn-things](things/barn-things.js)

Things: what stands about in a barn and beside a haystack, in metres. (The Last Straw)

- `barn-ladder` Ladder that leans
- `barn-wheel` Cart wheel
- `barn-horseshoe` Horseshoe
- `barn-barrel` Barrel with two hoops
- `tall-speaker` Tall loudspeaker
- `golden-cat-idol` Golden cat on a block
- `red-toadstool` Toadstool (2 looks)

### [things/bedside-things](things/bedside-things.js)

Things: pins, lamps, teapots and music boxes that guard a quilt. Each is { solid, glow }, two lists of parts. (Counterpane)

- `bedside-pin1` Pincushion
- `bedside-pin2` Fuller pincushion
- `bedside-needle` Needle
- `bedside-volley` Volley of pins
- `bedside-lamp1` Bedside lamp
- `bedside-lamp2` Brighter lamp
- `bedside-lighthouse` Lighthouse lamp
- `bedside-tea1` Teapot
- `bedside-tea2` Bigger teapot
- `bedside-samovar` Samovar
- `bedside-box1` Music box
- `bedside-box2` Music box with a dancer
- `bedside-gramophone` Gramophone
- `bedside-candelabra` Candelabra
- `bedside-mobile` Mobile
- `bedside-cocoa` Cup of cocoa
- `bedside-book` Open book

### [things/building-pieces](things/building-pieces.js)

Things: pieces that a mouse builds with: bricks, tiles, thimbles, stamps and buttons, and lost things. Pieces are { geometry, material }. (Rubble and Squeak)

- `piece-brick` Brick
- `piece-half` Half brick
- `piece-beam` Beam
- `piece-longbeam` Long beam
- `piece-tile` Tile
- `piece-ridge` Ridge
- `piece-stick` Stick
- `piece-window` Window
- `piece-door` Door
- `piece-rounddoor` Round door
- `piece-thimble` Thimble
- `piece-acorn` Acorn cap
- `piece-smallacorn` Small acorn cap
- `piece-feather` Feather
- `piece-button` Button
- `piece-stamp` Stamp
- `piece-reel` Cotton reel
- `piece-bell` Bell
- `piece-watch` Watch
- `piece-umbrella` Umbrella
- `piece-shoe` Lucky shoe
- `piece-flag` Flag
- `mouse-lost` Something lost in a garden (10 looks)

### [things/bus-items](things/bus-items.js)

Things: gear from the shop in a school bus. Lists of parts. (Fare Fight)

- `bus-item-flask` Flask
- `bus-item-dice` Dice
- `bus-item-vest` Vest
- `bus-item-wellies` Wellies
- `bus-item-laces` Laces
- `bus-item-sandwich` Sandwich
- `bus-item-mints` Mints
- `bus-item-gloves` Gloves
- `bus-item-glasses` Glasses
- `bus-item-magnet` Magnet
- `bus-item-coppers` Coppers
- `bus-item-wax` Wax
- `bus-item-bumper` Bumper
- `bus-item-sponge` Sponge
- `bus-item-gum` Gum
- `bus-item-honker` Honker
- `bus-item-shoes` Shoes
- `bus-item-espresso` Espresso
- `bus-item-brake` Brake
- `bus-item-map` Map
- `bus-item-toolbox` Toolbox
- `bus-item-whistle` Whistle
- `bus-item-pencils` Pencils
- `bus-item-tuck` Tuck
- `bus-item-kit` Kit
- `bus-item-works` Works
- `bus-item-radio` Radio
- `bus-item-pillow` Pillow
- `bus-item-tape` Tape
- `bus-item-stripes` Stripes
- `bus-item-lens` Lens
- `bus-item-spring` Spring
- `bus-item-ladle` Ladle
- `bus-item-seats` Seats
- `bus-item-piggy` Piggy
- `bus-item-cape` Cape
- `bus-item-cardboard` Cardboard
- `bus-item-teddy` Teddy
- `bus-item-crown` Crown
- `bus-item-turbo` Turbo
- `bus-item-wheel` Wheel
- `bus-item-exhaust` Exhaust
- `bus-item-bubbles` Bubbles
- `bus-item-ejector` Ejector

### [things/bus-weapons](things/bus-weapons.js)

Things: what a bus driver throws and swings, and what flies about. Lists of parts, as above. (Fare Fight)

- `bus-weapon-planes` Planes
- `bus-weapon-bands` Bands
- `bus-weapon-crayons` Crayons
- `bus-weapon-glue` Glue
- `bus-weapon-apple` Apple
- `bus-weapon-peas` Peas
- `bus-weapon-custard` Custard
- `bus-weapon-banana` Banana
- `bus-weapon-dodgeball` Dodgeball
- `bus-weapon-disc` Disc
- `bus-weapon-rope` Rope
- `bus-weapon-yoyo` Yoyo
- `bus-weapon-sign` Sign
- `bus-weapon-cones` Cones
- `bus-weapon-horn` Horn
- `bus-weapon-tyre` Tyre
- `bus-weapon-recorder` Recorder
- `bus-weapon-triangle` Triangle
- `bus-weapon-drum` Drum
- `bus-weapon-tuba` Tuba
- `bus-bit-pea` Pea
- `bus-bit-crayon` Crayon
- `bus-bit-band` Band
- `bus-bit-yellowblob` Yellowblob
- `bus-bit-note` Note
- `bus-bit-bignote` Bignote
- `bus-bit-paper` Paper
- `bus-bit-drip` Drip
- `bus-bit-sour` Sour
- `bus-bit-ticket` Ticket
- `bus-bit-snack` Snack
- `bus-bit-spanner` Spanner
- `bus-bit-parcel` Parcel
- `bus-bit-bit` Bit
- `bus-bit-puff` Puff
- `bus-bit-bolt` Bolt
- `bus-bit-star` Star

### [things/can-finds](things/can-finds.js)

Things: things that sound like cans but are not. (Can Do)

- `can-find-candle` Candle
- `can-find-candy` Candy
- `can-find-canary` Canary
- `can-find-cannon` Cannon
- `can-find-cantaloupe` Cantaloupe
- `can-find-toucan` Toucan
- `can-find-canoe` Canoe
- `can-find-pelican` Pelican
- `can-find-candelabra` Candelabra
- `can-find-cancan` Cancan

### [things/can-presses](things/can-presses.js)

Things: twelve machines that flatten cans, from a hand press to the end of the world. { group, and the parts that move }. (Can Do)

- `can-press` Can press, twelve sizes (12 looks)

### [things/crypt-shots](things/crypt-shots.js)

Things: what flies, lies about and grows in a crypt: shots, loot and brambles. (Dead Ringer)

- `crypt-shot-arrow` Arrow
- `crypt-shot-spark` Spark
- `crypt-shot-fire` Ball of fire
- `crypt-shot-bone` Thrown bone
- `crypt-shot-poison` Blob of poison
- `crypt-shot-cold` Shard of ice
- `crypt-shot-ink` Blob of ink
- `crypt-shot-storm` Storm in a ring
- `crypt-coins` Gold coins
- `crypt-heart` Ball of life
- `crypt-loot-box` Parcel of loot (4 looks)
- `crypt-loot-ring` Ring with a stone (2 looks)
- `crypt-ghost-axe` Ghostly axe
- `crypt-storm-cloud` Storm cloud
- `crypt-snare` Snare with teeth
- `crypt-brambles` Patch of brambles, as one shape (2 looks)

### [things/crypt-things](things/crypt-things.js)

Things: what stands about in a dungeon and a village square. (Dead Ringer)

- `crypt-urn` Urn
- `crypt-chest` Chest (2 looks)
- `crypt-shrine` Shrine (2 looks)
- `crypt-way` Way
- `crypt-down` Down
- `crypt-up` Up
- `crypt-crack` Crack
- `crypt-portal` Portal
- `crypt-stash` Stash
- `crypt-fire` Fire
- `crypt-lamp` Lamp (2 looks)
- `crypt-lost` Lost
- `crypt-gong` Gong (2 looks)
- `crypt-torch` Torch (2 looks)
- `crypt-task-cage` Round somebody who is lost: cage
- `crypt-task-walk` Round somebody who is lost: walk
- `crypt-task-thaw` Round somebody who is lost: thaw
- `crypt-task-lamps` Round somebody who is lost: lamps
- `village-well` Well
- `village-cart` Cart
- `crypt-books` Shelf of books, one wide

### [things/crypt-weapons](things/crypt-weapons.js)

Things: weapons in seven grades, to hold in a hand. (Dead Ringer)

- `crypt-weapon` Weapon to hold (8 looks)

### [things/hay-finds](things/hay-finds.js)

Things: lost things from haystacks. (The Last Straw)

- `hay-find-sock` Sock
- `hay-find-penny` Penny
- `hay-find-button` Button
- `hay-find-remote` Remote
- `hay-find-yarn` Yarn
- `hay-find-biscuit` Biscuit
- `hay-find-bell` Bell
- `hay-find-disco` Disco
- `hay-find-banana` Banana
- `hay-find-bottle` Bottle
- `hay-find-rubberduck` Rubberduck
- `hay-find-map` Map
- `hay-find-bauble` Bauble
- `hay-find-cane` Cane
- `hay-find-cone` Cone
- `hay-find-balloon` Balloon
- `hay-find-apple` Apple
- `hay-find-umbrella` Umbrella
- `hay-find-helmet` Helmet
- `hay-find-moonrock` Moonrock
- `hay-find-alien` Alien
- `hay-find-bandage` Bandage
- `hay-find-scarab` Scarab
- `hay-find-pyramid` Pyramid
- `golden-egg` Golden egg
- `last-straw` The last straw
- `hay-shop-grease` Shop picture: grease
- `hay-shop-wide` Shop picture: wide
- `hay-shop-boots` Shop picture: boots
- `hay-shop-pepper` Shop picture: pepper
- `hay-shop-nose` Shop picture: nose
- `hay-shop-baler` Shop picture: baler
- `hay-shop-egg` Shop picture: egg
- `hay-shop-straw` Shop picture: straw

### [things/hay-tools](things/hay-tools.js)

Things: what one digs in hay with, held at the origin and pointing to -z. (The Last Straw)

- `hay-hands` Hands
- `hay-rake` Rake
- `hay-pitchfork` Pitchfork
- `hay-blower` Blower
- `hay-vacuum` Vacuum
- `hay-jet` Jet
- `hay-tornado` Tornado
- `hay-beam` Beam

### [things/house-finds](things/house-finds.js)

Things: lost things of about half a metre, and pictures for a shop. (Knock Knock)

- `house-find` Lost thing (12 looks)
- `house-shop` Shop picture (7 looks)

### [things/jam-machines](things/jam-machines.js)

Things: a jam factory and its towers, one tile each. `level` 0 to 2 adds bands of steel and gold. (Well Preserved)

- `jam-picker` Jam factory: picker (3 looks)
- `jam-glove` Jam factory: glove
- `jam-pan` Jam factory: pan (3 looks)
- `jam-paddle` Jam factory: paddle
- `jam-blender` Jam factory: blender (3 looks)
- `jam-blade` Jam factory: blade
- `jam-slinger` Jam factory: slinger (3 looks)
- `jam-slinger-head` Jam factory: slinger head
- `jam-ladle` Jam factory: ladle (3 looks)
- `jam-ladle-head` Jam factory: ladle head
- `jam-sprinkler` Jam factory: sprinkler (3 looks)
- `jam-sprinkler-head` Jam factory: sprinkler head
- `jam-lantern` Jam factory: lantern
- `jam-stall` Jam factory: stall
- `jam-nest` Jam factory: nest
- `jam-nest-eyes` Eyes in a nest
- `jam-flame` Flame
- `jam-jar` Jam jar
- `jam-jar-lid` Lid of a jam jar

### [things/kitchen-towers](things/kitchen-towers.js)

Things: kitchen tools that stand on the rim of a tin and bake. Each has a base and a head that turns. (Loaf and Order)

- `kitchen-toaster` Toaster
- `kitchen-butter` Butter dish
- `kitchen-torch` Kitchen torch
- `kitchen-fridge` Fridge
- `kitchen-popcorn` Popcorn maker
- `kitchen-pepper` Pepper mill
- `kitchen-pin` Rolling pin
- `kitchen-kettle` Kettle
- `kitchen-shot-toast` Kitchen shot: toast
- `kitchen-shot-pat` Kitchen shot: pat
- `kitchen-shot-corn` Kitchen shot: corn
- `kitchen-shot-roller` Kitchen shot: roller
- `kitchen-shot-coin` Kitchen shot: coin
- `kitchen-shot-bit` Kitchen shot: bit
- `kitchen-shot-puff` Kitchen shot: puff
- `worktop-egg` On the worktop: egg
- `worktop-flour` On the worktop: flour
- `worktop-milk` On the worktop: milk
- `worktop-jam` On the worktop: jam
- `worktop-berry` On the worktop: berry
- `worktop-cloth` On the worktop: cloth
- `worktop-spoon` On the worktop: spoon
- `worktop-bowl` On the worktop: bowl
- `worktop-biscuit` On the worktop: biscuit

### [things/lost-in-dough](things/lost-in-dough.js)

Things: what people lose in dough. Lists of parts. (Loaf and Order)

- `dough-find-spoon` Lost in the dough: spoon
- `dough-find-button` Lost in the dough: button
- `dough-find-marble` Lost in the dough: marble
- `dough-find-whistle` Lost in the dough: whistle
- `dough-find-sock` Lost in the dough: sock
- `dough-find-spring` Lost in the dough: spring
- `dough-find-comb` Lost in the dough: comb
- `dough-find-shoelace` Lost in the dough: shoelace
- `dough-find-tooth` Lost in the dough: tooth
- `dough-find-glasses` Lost in the dough: glasses
- `dough-find-match` Lost in the dough: match
- `dough-find-signet` Lost in the dough: signet
- `dough-find-letter` Lost in the dough: letter
- `dough-find-thermometer` Lost in the dough: thermometer
- `dough-find-magnet` Lost in the dough: magnet
- `dough-find-locket` Lost in the dough: locket
- `dough-find-kernel` Lost in the dough: kernel
- `dough-find-hanky` Lost in the dough: hanky
- `dough-find-glove` Lost in the dough: glove
- `dough-find-monocle` Lost in the dough: monocle
- `dough-find-watch` Lost in the dough: watch
- `dough-find-bell` Lost in the dough: bell
- `dough-find-compass` Lost in the dough: compass
- `dough-find-crown` Lost in the dough: crown

### [things/moon-things](things/moon-things.js)

Things: what stands and lies about on a moon. (Dust Bunnies)

- `dust-sack` Dust sack
- `dust-ball` Dust ball with a face
- `star-bin` Bin with a star
- `moon-chest` Treasure chest
- `gold-star` Golden star
- `moon-shop-boots` Shop picture: boots
- `moon-shop-bag` Shop picture: bag
- `moon-shop-kits` Shop picture: kits
- `moon-shop-treats` Shop picture: treats
- `moon-shop-stars` Shop picture: stars

### [things/museum-things](things/museum-things.js)

Things: vases, a camera, and what is worth stealing. (Nightshift)

- `museum-vase` Vase (4 looks)
- `security-camera` Security camera
- `loot-shop` Loot: golden eraser
- `loot-spoons` Loot: golden spoon
- `loot-busts` Loot: marble bust
- `loot-clocks` Loot: golden clock
- `loot-maps` Loot: compass
- `loot-kitchen` Loot: silver ladle
- `loot-whale` Loot: pearl
- `loot-mirrors` Loot: diamond
- `loot-arms` Loot: crown
- `loot-vault` Loot: star jewel

### [things/needles](things/needles.js)

Things: eight needles to find in a haystack, about 1 high. Cleopatra's is 21. (The Last Straw)

- `needle-plain` Needle: plain
- `needle-pin` Needle: pin
- `needle-baton` Needle: baton
- `needle-compass` Needle: compass
- `needle-pine` Needle: pine
- `needle-quill` Needle: quill
- `needle-gauge` Needle: gauge
- `needle-obelisk` Needle: obelisk

### [things/night-town](things/night-town.js)

Things: lantern, mirror and prism of a lamplighter. (Lamplighter)

- `street-lantern` Street lantern
- `light-mirror` Mirror on a stand (2 looks)
- `light-prism` Prism on a stand

### [things/paint-blasters](things/paint-blasters.js)

Things: blasters that shoot paint. They point to -z, held at the origin. `tip` is where the paint comes out. (Rest in Paint)

- `paint-blaster` Paint blaster (6 looks)
- `paint-drop` Present: heart, rainbow tin or purse (3 looks)
- `paint-sprinkler` Sprinkler. `head` turns

### [things/party-things](things/party-things.js)

Things: presents, balloons and the pictures in the party shop. (A Million Candles)

- `party-present` Present with a bow (2 looks)
- `party-balloon` Balloon (2 looks)
- `party-shop-wagon` Shop picture: wagon
- `party-shop-skates` Shop picture: skates
- `party-shop-wax` Shop picture: wax
- `party-shop-pie` Shop picture: pie
- `party-shop-jelly` Shop picture: jelly
- `party-shop-beans` Shop picture: beans
- `party-shop-pepper` Shop picture: pepper
- `party-shop-post` Shop picture: post

### [things/roll-finds](things/roll-finds.js)

Things: what lay under the ground (lists of parts), and pictures for a shop. (On a Roll)

- `roll-find-sock` Sock
- `roll-find-key` Key
- `roll-find-spoon` Spoon
- `roll-find-ball` Ball
- `roll-find-letter` Letter
- `roll-find-tooth` Tooth
- `roll-find-button` Button
- `roll-find-jigsaw` Jigsaw
- `roll-find-crown` Crown
- `roll-find-teapot` Teapot
- `roll-find-remote` Remote
- `roll-find-boot` Boot
- `roll-find-plug` Plug
- `roll-find-coin` Coin
- `roll-find-label` Label
- `roll-find-slipper` Slipper
- `roll-card-wide` Shop picture: wide
- `roll-card-long` Shop picture: long
- `roll-card-fast` Shop picture: fast
- `roll-card-cart` Shop picture: cart
- `roll-card-moles` Shop picture: moles
- `roll-card-hares` Shop picture: hares
- `roll-card-fringe` Shop picture: fringe
- `roll-card-boots` Shop picture: boots
- `roll-card-sun` Shop picture: sun
- `roll-of-carpet` Roll of carpet (2 looks)

### [things/sand-table](things/sand-table.js)

Things: small stone and metal works for a table of square tiles, one unit wide. `userData` holds the part that moves. (Angle of Repose)

- `table-pillar` Stone pillar
- `table-bell` Bell in a frame. `userData.swing` swings
- `table-spring` Spring of water. `userData.jet` rises
- `table-well` Dark well
- `table-dam` Iron dam round a tile

### [things/scrapyard](things/scrapyard.js)

Things: cans, drums, tubs and the last machine of a scrapyard. (Can Do)

- `soda-can` Drink can (8 looks)
- `scrap-tub` Tub (2 looks)
- `billion-machine` The machine that counts a billion cans
- `can-shop-speed` Shop picture: speed
- `can-shop-shoes` Shop picture: shoes
- `can-shop-shine` Shop picture: shine
- `can-shop-lucky` Shop picture: lucky
- `can-shop-chute` Shop picture: chute
- `can-shop-motor` Shop picture: motor
- `can-shop-belt` Shop picture: belt

### [things/ship-cargo](things/ship-cargo.js)

Things: odd cargo to stack, from a tea chest to a goose, each two units deep and standing on 0. (Deadweight)

- `cargo-chest` Cargo: chest
- `cargo-mattress` Cargo: mattress
- `cargo-wardrobe` Cargo: wardrobe
- `cargo-table` Cargo: table
- `cargo-cheese` Cargo: cheese
- `cargo-bath` Cargo: bath
- `cargo-piano` Cargo: piano
- `cargo-postbox` Cargo: postbox
- `cargo-canoe` Cargo: canoe
- `cargo-bell` Cargo: bell
- `cargo-ice` Cargo: ice
- `cargo-goose` Cargo: goose
- `cargo-clock` Cargo: clock
- `cargo-roof` Cargo: roof
- `cargo-anchor` Cargo: anchor
- `cargo-founder` Cargo: founder
- `cargo-hall` Cargo: hall

### [things/snow-finds](things/snow-finds.js)

Things: what the snow hid, a golden flake, and pictures for a shop. (Snow Problem)

- `snow-find-mitten` Lost mitten
- `snow-find-gnome` Lost gnome
- `snow-find-skate` Lost skate
- `snow-find-stick` Lost stick
- `snow-find-lunch` Lost lunch
- `snow-find-cone` Lost cone
- `snow-find-cart` Lost cart
- `snow-find-antler` Lost antler
- `snow-find-suitcase` Lost suitcase
- `snow-find-bell` Lost bell
- `golden-snowflake` Golden snowflake
- `snow-shop-boots` Shop picture: boots
- `snow-shop-blade` Shop picture: blade
- `snow-shop-scoop` Shop picture: scoop
- `snow-shop-arm` Shop picture: arm
- `snow-shop-salt` Shop picture: salt
- `snow-shop-tips` Shop picture: tips
- `snow-shop-cocoa` Shop picture: cocoa
- `snow-shop-friends` Shop picture: friends
- `snow-shop-auto` Shop picture: auto
- `snow-shop-flake` Shop picture: flake

### [things/wall-breakers](things/wall-breakers.js)

Things: what one breaks a wall with. They point to -z and are held at the origin. (Knock Knock)

- `boxing-glove` Boxing glove (3 looks)
- `wall-tool` Tool in a gloved hand (4 looks)
- `bowling-ball` Bowling ball

## vehicles

### [vehicles/branch-line-trains](vehicles/branch-line-trains.js)

Vehicles: little steam engines and wagons, each coloured by the station it goes to. (Branch Line)

- `branch-engine` Steam engine (2 looks)
- `branch-wagon` Railway wagon (3 looks)

### [vehicles/can-carriers](vehicles/can-carriers.js)

Vehicles: what to push or carry scrap in, and a scrap lorry. { group, and the parts that move }. (Can Do)

- `can-carrier` Things to carry with, from a bag to black holes (11 looks)
- `scrap-truck` Scrap lorry with a magpie

### [vehicles/candle-pullers](vehicles/candle-pullers.js)

Vehicles and tools: what pulls candles out of a cake, from tongs to a flying saucer, and the wagons behind. (A Million Candles)

- `candle-puller` Candle puller, ten sizes (10 looks)
- `candle-wagon` Little wagon (3 looks)
- `cake-cart` Cart for candles
- `party-rocket` Firework rocket

### [vehicles/cargo-ships](vehicles/cargo-ships.js)

Vehicles: five cargo ships, seen from the front, with a deck to stack things on. (Deadweight)

- `cargo-ship` Cargo ship (5 looks)

### [vehicles/evening-train](vehicles/evening-train.js)

Vehicles: a steam train that runs towards +x. (Running Late)

- `evening-engine` Steam engine (5 looks)
- `evening-plough` Plough for an engine (3 looks)
- `evening-car` Flat railway car
- `evening-wheel` Railway wheel

### [vehicles/farm-vehicles](vehicles/farm-vehicles.js)

Vehicles: a tractor, a baler, a rocket and a boat. (The Last Straw)

- `farm-tractor` Tractor
- `hay-baler` Hay baler
- `farm-rocket` Rocket
- `farm-boat` Small sailing boat

### [vehicles/moon-cleaners](vehicles/moon-cleaners.js)

Vehicles and tools: everything that sweeps a moon, from a feather duster to a sweeper with rollers. (Dust Bunnies)

- `moon-sweeper` Moon sweeper, ten sizes (10 looks)
- `moon-bin-rocket` Rocket that takes the dust away

### [vehicles/roll-machines](vehicles/roll-machines.js)

Vehicles: what pushes a roll of ground, from two hands to a giant. Each works at what is in front of z = 0. (On a Roll)

- `roll-machine-hands` Hands
- `roll-machine-rolling-pin` Rolling pin
- `roll-machine-turf-roller` Turf roller
- `roll-machine-steamroller` Steamroller
- `roll-machine-land-crawler` Land crawler
- `roll-machine-rolling-factory` Rolling factory
- `roll-machine-sky-tug` Sky tug
- `roll-machine-giant-hands` Giant hands
- `carpet-rocket` Rocket for carpets

### [vehicles/school-bus](vehicles/school-bus.js)

Vehicles: a yellow school bus, 9.4 long, with its nose towards +x. (Fare Fight)

- `school-bus` School bus
- `school-bus-wheel` Wheel of the school bus

### [vehicles/sky-craft](vehicles/sky-craft.js)

Vehicles: an airship, a flying whale, and what turns and floats about the buildings of a sky island. One shape each, coloured by vertex. (Aloft)

- `sky-airship` Airship
- `sky-whale` Flying whale
- `sky-blades` Blades of a windmill
- `sky-orb` Glowing orb
- `sky-ring` Golden ring
- `sky-chain-link` Link of a chain

### [vehicles/snow-machines](vehicles/snow-machines.js)

Vehicles: ten machines that clear snow, with a child at the wheel. { group, wheels, blade, heap, and more that moves }. (Snow Problem)

- `snow-machine` Snow machine, ten sizes (10 looks)

### [vehicles/soapbox](vehicles/soapbox.js)

Vehicles: a soapbox cart with its driver. It faces -z. (Switchback)

- `soapbox-cart` Soapbox cart (2 looks)

### [vehicles/submarines](vehicles/submarines.js)

Vehicles: small submarines. (Undertow)

- `submarine` Submarine (3 looks)

## Kits

Paints, textures and helpers. `const { steel } = Assets.kit('can-do');` gets one from its kit.

- [a-million-candles](kits/a-million-candles.js): groups, capsules, hoops, eyes and smiles of the birthday party. `INK`, `CAPSULE`, `HOOP`, `DOME`, `group`, `WHITE`, `DARK`, `GLASS`, `both`, `eyes`, `smile`, `JELLIES`
- [aloft](kits/aloft.js): boxes, drums, balls and trees in one call each, as shapes coloured by vertex. Their `aGlow` says what shines: above 0 at night, below 0 always. `paint`, `box`, `cyl`, `ball`, `LAMP`, `spots`, `pick`, `tree`, `sizeOf`, `sailH`, `chimneys`
- [bee-line](kits/bee-line.js): low, round shapes for a giant garden. `ROUND`, `SMOOTH`, `TINY`, `INK`, `HONEY`, `merge`
- [branch-line](kits/branch-line.js): signs of the stations, and low shapes for a railway map. `SIGNS`, `tint`, `LUMP`, `GABLE`
- [can-do](kits/can-do.js): worn paint, rust, steel, timber, cans by the thousand (`CanField`), hoses, struts and signs. `DARK`, `GRAIN`, `pixels`, `FINE`, `BROAD`, `rustMaps`, `worn`, `steel`, `chrome`, `rusty`, `timber`, `stone`, `zinc`, `rubber`, `glass`, `lamp`, `plain`, `GOLD`, `hazard`, `RED`, `YELLOW`, `group`, `RING`, `fix`, `along`, `UP`, `strut`, `hose`, `slab`, `bolts`, `NUT`, `bake`, `sign`, `INKS`, `CAN`, `CanField`, `ANVIL`, `gauge`, `drumShape`, `TYRE`, `wheelAt`, `PERCH`
- [clearfell](kits/clearfell.js): `build` joins coloured parts into one flat-shaded shape that is darker below, and the shapes for it. `build`, `cone`, `rod`, `ball`, `box`, `PAINT`, `TAU`
- [counterpane](kits/counterpane.js): small round shapes of the sewing box. They are placed by the middle of their underside, and turned by { rx, ry, rz }. `part`, `slab`, `tube`, `ball`, `hoop`, `around`, `flat`, `star`
- [crabwise](kits/crabwise.js): `part` for coloured shapes whose legs can step, and the parts that crabs are made of. `part`, `merge`, `box`, `ball`, `tube`, `clawParts`, `crabParts`, `spiralShell`, `lobsterParts`, `eyeParts`, `legParts`, `TINTS`
- [dead-ringer](kits/dead-ringer.js): matter, people and beasts in parts, and rigs whose joints move (`makeRig`). `GEM`, `HOOP`, `DOME`, `MATTER`, `BONE`, `BONE2`, `IRON`, `IRON2`, `WOOD`, `WOOD2`, `GOLD`, `DARK`, `human`, `beast`, `eyes`, `big`, `built`, `makeRig`, `mergedMesh`, `pipe`
- [deadweight](kits/deadweight.js): the paints of the harbour, and blocks and flat outlines given a depth. `DEEP`, `PAINT`, `block`, `prism`, `RING`
- [dust-bunnies](kits/dust-bunnies.js): groups, rings, stars and bristles for the moon bunnies. `INK`, `CAPSULE`, `RING`, `starShape`, `group`, `bristles`
- [embermarch](kits/embermarch.js): materials, team colours, an axe and a cart's wheels for models that `Sprites.Mesh` builds. `PI`, `c`, `SKIN`, `CHAR`, `STEEL`, `DARK`, `IRON`, `WOOD`, `WOODL`, `LEATHER`, `BOOT`, `CLOTH`, `GOLD`, `BONE`, `GLOW`, `HOT`, `STONE`, `STONED`, `PLASTER`, `THATCH`, `SLAG`, `HIDE`, `OBS`, `WIN`, `DOOR`, `WHITE`, `SHAFT`, `TEAM`, `roofM`, `team`, `wheels`, `axe`
- [every-crumb](kits/every-crumb.js): boxes, cones, balls and roofs in one call each, for shapes coloured by vertex. Its `part` is its own, not the shared one. `part`, `B`, `C`, `S`, `each`
- [fare-fight](kits/fare-fight.js): one call for each coloured part (`cube`, `ball`, `rod`...), and `Person`, a figure that walks and sits. `LOW`, `HOOP`, `OCT`, `CRUMB`, `cube`, `ball`, `rod`, `spike`, `hoop`, `ring`, `merge`, `LIE`, `ALONG`, `INK`, `WHITE`, `STEEL`, `GOLD`, `WOOD`, `RED`, `BLUE`, `GREEN`, `CREAM`, `YELLOW`, `PINK`, `LEATHER`, `LOOKS`, `Person`, `CHILDREN`, `BAGS`, `WINDOWS`, `PLACES`, `GROUND`, `ROAD`
- [hexwright](kits/hexwright.js): hexes, ink and bone, and a way to join the still parts of a model. `INK`, `BONE`, `EMBER`, `fuse`
- [high-and-dry](kits/high-and-dry.js): stone, bronze and blossom, and `bit` and `join` for shapes that also glow. `TAU`, `STONE`, `STONE2`, `ROOF`, `TEAL`, `GOLD`, `LEAF`, `LEAF2`, `BLOSSOM`, `WOOD`, `BLUE`, `LAMP`, `WHITE`, `BRONZE`, `DARK`, `BLOB`, `DRUM`, `TAPER`, `CONE`, `DOME`, `HOOP`, `bit`, `join`, `window8`, `column`
- [knock-knock](kits/knock-knock.js): plain stuff, glass, timber and walls of a house, and furniture: barrels, shelves, a washing machine, cake, armour and banners. `css`, `FINE`, `BROAD`, `STREAKS`, `picture`, `weather`, `block`, `stuff`, `glassy`, `timber`, `ROOM_W`, `ROOM_L`, `group`, `RING`, `crate`, `bake`, `cake`, `pipe`, `ROOM_LOOKS`, `GLOVE`
- [lamplighter](kits/lamplighter.js): the roof shapes and the height of a beam in a small town at night. `HIP`, `BEAM_Y`
- [last-straw](kits/last-straw.js): fur, straw, timber, planks, metal and glass, rods and lathe shapes, and the bodies of beasts and birds. `GRAIN`, `pixels`, `FINE`, `BROAD`, `STREAKS`, `plain`, `fur`, `metal`, `timber`, `planks`, `lamp`, `glassy`, `group`, `RING`, `PILL`, `ROUND`, `TUBE`, `TAPER`, `SOFT`, `BLACK`, `PI`, `bake`, `from3`, `to3`, `UP`, `rod`, `spun`, `eyes`, `hand`
- [loaf-and-order](kits/loaf-and-order.js): short names for coloured parts, faces and feet, and the colours of the kitchen. `cube`, `blob`, `dot`, `rod`, `cone`, `hoop`, `ring`, `lump`, `LIE`, `ACROSS`, `INK`, `WHITE`, `STEEL`, `DARK`, `WOOD`, `RED`, `GOLD`, `BLUE`, `face`
- [mulch-ado](kits/mulch-ado.js): low, round shapes of the vegetable patch. `ROUND`, `KNOB`, `TINY`, `TUBE`, `CONE`, `INK`, `WHITE`, `WOOD`, `STEEL`, `merge`
- [nightshift](kits/nightshift.js): the colours of the museum. `INK`, `CREAM`, `CORAL`, `GOLD`, `OAK`, `VASES`
- [on-a-roll](kits/on-a-roll.js): lumpy leaves, rocks and crags, and `join` for shapes coloured by vertex. `LOW`, `DOME`, `RING`, `PRISM`, `PEAK`, `LEAVES`, `BUSH`, `PUFF`, `join`, `T`, `Q`
- [rest-in-paint](kits/rest-in-paint.js): cobbles, bricks, plaster, tiles and wood that catch snow, and `Kit`, which joins many shapes into one mesh for each material. `GRAIN`, `BROAD`, `picture`, `surface`, `grey`, `tint`, `SNOW`, `solid`, `lit`, `iron`, `Kit`, `extrude`, `townPaints`, `townHouse`, `church`, `streetThing`, `leafyTree`, `LEAVES`
- [rubble-and-squeak](kits/rubble-and-squeak.js): clay, worn wood, metal and glass, edges worn by use (`worn`), and `assemble` for pieces of several materials. `mixed`, `GRAIN`, `FINE`, `BROAD`, `picture`, `pixels`, `pit`, `CLAY`, `CLAY_BUMP`, `WOOD`, `WOOD_BUMP`, `GRIT`, `PULSE`, `glowing`, `matter`, `M`, `tint`, `metric`, `placed`, `worn`, `DOT`
- [running-late](kits/running-late.js): walls, decks, pipes and lamps of a train that is a home. `CELL`, `merge`, `ICO`, `lit`, `pipe`, `FLAT`, `DEEPWISE`, `WIDE`, `BACK`, `FRONT`
- [snow-problem](kits/snow-problem.js): worn paint, rubber, snow, boards, bricks and glass, and how to make wheels, plow blades, signs and snowy roofs. `GRAIN`, `pixels`, `FINE`, `BROAD`, `grey`, `paintMap`, `worn`, `steel`, `timber`, `plaster`, `cloth`, `rubber`, `plain`, `glass`, `lamp`, `drift`, `hazard`, `group`, `NUT`, `FAT`, `RING`, `fix`, `strut`, `slab`, `bake`, `sign`, `COATS`, `TYRE`, `HUB`, `plate`, `HEAP`, `VIEWS`, `pineShape`
- [switchback](kits/switchback.js): paints and shapes of a paper landscape. Its `paint` and `put` are its own, not the shared ones. `BOX`, `ROD`, `CONE`, `BALL`, `paint`, `put`
- [undertow](kits/undertow.js): eyes, teeth and chains of joints for things of the deep. `LUMP`, `THORN`, `RING`, `chain`
- [well-preserved](kits/well-preserved.js): wood, copper, cream and jam, and `join` for the parts of a shape. `PEBBLE`, `LUMP`, `RING`, `LID`, `join`, `seeded`, `WOOD`, `WOOD2`, `IRON`, `STEEL`, `COPPER`, `CREAM`, `GOLD`, `JAM`, `LEAF`, `LEAF2`
