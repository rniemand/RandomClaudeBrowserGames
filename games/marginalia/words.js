// The words of Marginalia: what each thing is, and what things do to each other. No page, drawing or sound.
//
// One line per kind of thing: WORD size kinds diet [grows or gives].
//   kinds and diet are lists with commas. Small letters are a kind, capitals are one word. '-' is none.
//   to:X      what it grows into when watered
//   gives:X   what it leaves when it has eaten
// Living things only eat what is smaller than they are. Everything else has no size (0).

const LIVING = ['beast', 'bird', 'fish', 'bug', 'person', 'monster'];
const THINGS = {};
const WORD_LINES = {
  beast: `
MOUSE 1 - grain,CHEESE,SEED,NUT
RAT 2 - grain,CHEESE,EGG,bread,HAM
CAT 3 - beast,bird,fish,MILK
KITTEN 2 - fish,bird,MILK,MOUSE
DOG 4 - BONE,MEAT,HAM,PIE
HOUND 4 - BONE,MEAT,HAM,PIE
FOX 3 wild beast,bird,EGG,GRAPE
WOLF 5 wild beast,bird,MEAT
BEAR 6 wild beast,fish,HONEY,BERRY,MEAT
LION 6 - beast,MEAT
TIGER 6 - beast,MEAT
HARE 2 wild greens
RABBIT 2 - greens
GOAT 4 - greens,grain,flower,LEAF,HAT,COAT,ROBE,BOOK,SCROLL,MAP,ROPE gives:MILK
SHEEP 4 - greens,grain gives:WOOL
EWE 4 - greens,grain gives:WOOL
LAMB 2 - greens,MILK
RAM 4 - greens,grain
PIG 4 - food,greens,NUT,ACORN,MUSHROOM
HOG 4 - food,greens,NUT,ACORN,MUSHROOM
BOAR 5 wild ACORN,NUT,greens,MUSHROOM
COW 5 - greens,grain gives:MILK
CALF 3 - MILK,greens
OX 6 - greens,grain
BULL 6 - greens,grain
HORSE 5 - greens,grain,APPLE
MARE 5 - greens,grain,APPLE
FOAL 3 - MILK,greens
PONY 4 - greens,grain,APPLE
MULE 5 - greens,grain
DONKEY 4 - greens,grain,THISTLE
CAMEL 6 - greens,grain,THORN
DEER 4 wild greens,LEAF
DOE 4 wild greens,LEAF
STAG 5 wild greens,LEAF
HART 5 wild greens,LEAF
MONKEY 3 - fruit,NUT
APE 4 - fruit,NUT
SNAKE 3 - beast,bird,EGG
ADDER 3 - beast,bird,EGG
FROG 1 - bug
TOAD 1 - bug
NEWT 1 - bug
MOLE 1 - WORM
BADGER 3 wild WORM,HONEY
OTTER 3 - fish
SEAL 4 - fish
WEASEL 2 wild beast,EGG,CHICK
STOAT 2 wild beast,EGG,CHICK
HEDGEHOG 2 - bug
SQUIRREL 1 - NUT,ACORN
BAT 1 - bug
ELEPHANT 8 - greens,LEAF,fruit
UNICORN 5 - flower,APPLE`,
  bird: `
HEN 2 - grain,SEED,bug gives:EGG
DUCK 2 - grain,bug,BREAD gives:EGG
GOOSE 3 - grain,GRASS,BREAD gives:EGG
SWAN 4 - greens,BREAD
CHICK 1 - SEED,grain
CROW 2 - grain,SEED,EGG,BREAD
RAVEN 3 - MEAT,EGG,beast,grain
OWL 3 - beast
HAWK 4 - beast,bird
EAGLE 5 - beast,bird,fish
ROBIN 1 - WORM,BERRY,SEED
WREN 1 - bug,SEED
LARK 1 - SEED,grain
DOVE 2 - SEED,grain
CRANE 4 - fish,FROG,NEWT
STORK 4 - fish,FROG,TOAD
HERON 4 - fish,FROG,NEWT
GULL 3 - fish,BREAD,PIE
PARROT 2 - fruit,NUT,SEED
MAGPIE 2 - bug
PEACOCK 4 - grain,SEED,bug`,
  fish: `
FISH 2 - bug
EEL 2 - bug
TROUT 2 - bug
CARP 2 - bug,BREAD
COD 2 - -
PIKE 4 - fish,FROG,CHICK
CRAB 2 - WORM
SHARK 6 - fish,person
WHALE 9 - fish`,
  bug: `
BEE 1 - flower gives:HONEY
ANT 1 - CAKE,HONEY,JAM
FLY 1 - JAM,MEAT
GNAT 1 - -
MOTH 1 - WOOL,COAT,ROBE,HAT
WASP 1 - JAM,fruit
BEETLE 1 - -
SPIDER 2 - bug gives:WEB
WORM 1 - APPLE,LEAF
SNAIL 1 - greens,LEAF
SLUG 1 - greens,LEAF,MUSHROOM`,
  person: `
MAN 4 lay food
KING 4 lay,royal food
QUEEN 4 lay,royal food
PRINCE 4 lay,royal CAKE,PIE,TART
PRINCESS 4 lay,royal CAKE,PIE,TART
LORD 4 lay food
LADY 4 lay CAKE,TART
BOY 3 lay food,fruit
GIRL 3 lay food,fruit
MONK 4 holy food,ALE,WINE
NUN 4 holy -
PRIEST 4 holy -
ABBOT 4 holy PIE,CHEESE,WINE
SAINT 4 holy -
HERMIT 4 lay BREAD,BERRY
KNIGHT 4 lay -
HERO 4 lay -
GUARD 4 lay -
THIEF 4 lay,rogue -
ROBBER 4 lay,rogue -
PIRATE 4 lay,rogue -
WITCH 4 - -
COOK 4 lay -
BAKER 4 lay -
SMITH 4 lay -
MASON 4 lay -
MINER 4 lay -
FARMER 4 lay -
TAILOR 4 lay -
BUILDER 4 lay -
HUNTER 4 lay -
ARCHER 4 lay -
BARD 4 lay -
FOOL 4 lay -`,
  monster: `
DRAGON 8 - person,beast
GIANT 8 - person,beast,food
OGRE 7 - person,beast
TROLL 7 - GOAT,beast
GRIFFIN 7 - beast,GOLD
DEMON 6 spirit person
DEVIL 6 spirit person
IMP 2 spirit CAKE,PIE,MILK
GHOST 4 spirit,night -`,
  plant: `
SEED 0 - to:FLOWER
BEAN 0 food to:VINE
NUT 0 - to:TREE
ACORN 0 - to:OAK
FLOWER 0 flower
ROSE 0 flower
LILY 0 flower
DAISY 0 flower
TULIP 0 flower
THISTLE 0 flower
GRASS 0 greens
HAY 0 greens,burn
WEED 0 greens
CLOVER 0 greens
HERB 0 greens
REED 0 greens
LEAF 0 burn
FERN 0 greens
IVY 0 greens
VINE 0 greens
THORN 0 burn
CABBAGE 0 greens,veg,food
LEEK 0 greens,veg,food
CARROT 0 greens,veg,food
TURNIP 0 greens,veg,food
ONION 0 veg,food
PEA 0 greens,veg
MUSHROOM 0 veg
WHEAT 0 grain,burn
CORN 0 grain
OAT 0 grain
RYE 0 grain
BARLEY 0 grain
APPLE 0 fruit,food
PEAR 0 fruit,food
PLUM 0 fruit,food
FIG 0 fruit,food
BERRY 0 fruit
GRAPE 0 fruit
TREE 0 tree,burn
OAK 0 tree,burn
ELM 0 tree,burn
PINE 0 tree,burn
FIR 0 tree,burn
YEW 0 tree,burn
PALM 0 tree,burn
WILLOW 0 tree,burn`,
  food: `
BREAD 0 bread
LOAF 0 bread
BUN 0 bread
CAKE 0 -
PIE 0 -
TART 0 -
CHEESE 0 -
HAM 0 -
EGG 0 -
SOUP 0 -
HONEY 0 -
JAM 0 -`,
  thing: `
MEAT 0 -
BONE 0 -
MILK 0 -
FLOUR 0 -
SALT 0 -
ALE 0 -
WINE 0 -
SUN 0 -
MOON 0 night
STAR 0 night
RAIN 0 water
CLOUD 0 -
FOG 0 mist
MIST 0 mist
DEW 0 mist
SMOKE 0 mist
RAINBOW 0 -
WIND 0 gust
GALE 0 gust
STORM 0 gust
FROST 0 -
SNOW 0 ice
HAIL 0 ice
ICE 0 ice
SEA 0 water
LAKE 0 water,still
POND 0 water,still
POOL 0 water,still
PUDDLE 0 water,still
RIVER 0 water
STREAM 0 water
WELL 0 water
WATER 0 water,still
WAVE 0 water
TEAR 0 water
FIRE 0 fire
FLAME 0 fire
TORCH 0 fire
LAMP 0 light
CANDLE 0 light
LANTERN 0 light
ASH 0 dust
COAL 0 burn
RUST 0 dust
LOG 0 burn
WOOD 0 burn
STICK 0 burn
STONE 0 stone
ROCK 0 stone
BRICK 0 stone
AXE 0 -
SAW 0 -
NET 0 -
TRAP 0 -
CAGE 0 -
WEB 0 dust
NEST 0 burn
SWORD 0 iron
IRON 0 iron
ORE 0 iron
HAMMER 0 -
KEY 0 -
CHEST 0 -
BROOM 0 -
POT 0 clay
JUG 0 clay
CUP 0 clay
BOWL 0 clay
BOOK 0 burn
SCROLL 0 burn
MAP 0 burn
QUILL 0 burn
BELL 0 -
HORN 0 -
DRUM 0 -
HARP 0 -
LUTE 0 -
KISS 0 -
WOOL 0 burn
COAT 0 burn
ROBE 0 burn
HAT 0 burn,breezy
KITE 0 burn,breezy
FLAG 0 burn,breezy
BOOT 0 -
SHOE 0 -
ROPE 0 burn
LADDER 0 burn
BED 0 burn
STOOL 0 burn
TABLE 0 burn
DOOR 0 burn
CART 0 burn
WHEEL 0 burn
CROWN 0 shiny
RING 0 shiny
GOLD 0 shiny
COIN 0 shiny
GEM 0 shiny
RUBY 0 shiny
PEARL 0 shiny
OVEN 0 -
MILL 0 -
HUT 0 home,burn
BARN 0 home,burn
TENT 0 home,burn
HOUSE 0 home,burn
INN 0 home,burn
TOWER 0 home
CASTLE 0 home
CHURCH 0 home
BOAT 0 boat,burn
SHIP 0 boat,burn
ARK 0 boat,burn
RAFT 0 boat,burn`,
};
for (const [group, lines] of Object.entries(WORD_LINES)) {
  for (const line of lines.trim().split('\n')) {
    const [word, size, kinds, ...rest] = line.split(' ');
    const thing = THINGS[word] = { word, group, size: Number(size), kinds: [group, ...kinds.split(',').filter(k => k !== '-')], diet: [], to: null, gives: null };
    for (const part of rest) {
      if (part.startsWith('to:')) thing.to = part.slice(3);
      else if (part.startsWith('gives:')) thing.gives = part.slice(6);
      else if (part !== '-') thing.diet = part.split(',');
    }
    thing.living = LIVING.includes(group);
  }
}

// [who, to whom, does what, what becomes of it, how]. 'gone' takes it away, and 'grown' turns it into its own `to`.
// how: once    only while not full, and it is full afterwards
//      spent   the one that did it is gone too
//      full, hungry   only to those
// The first line that fits counts, and eating comes after all of them.
const DEEDS = [
  ['water', 'fire light', 'puts out', 'gone'],
  ['water', 'SEED BEAN NUT ACORN', 'waters', 'grown'],
  ['water', 'iron', 'rusts', 'RUST'],
  ['gust', 'light', 'blows out', 'gone'],
  ['gust', 'CLOUD', 'squeezes', 'RAIN'],
  ['gust', 'mist breezy LEAF ASH', 'blows away', 'gone'],
  ['STORM WAVE WHALE', 'boat', 'sinks', 'gone'],
  ['SUN', 'RAIN', 'shines through', 'RAINBOW'],
  ['SUN', 'mist FROST', 'dries up', 'gone'],
  ['SUN', 'night', 'chases off', 'gone'],
  ['SUN', 'TROLL', 'catches out', 'ROCK'],
  ['SUN NEST', 'EGG', 'hatches', 'CHICK'],
  ['MOON', 'SUN', 'chases off', 'gone'],
  ['MOON', 'MAN', 'shines on', 'WOLF'],
  ['fire SUN SALT', 'ice', 'melts', 'PUDDLE'],
  ['fire DRAGON', 'burn', 'burns', 'ASH'],
  ['FROST', 'RAIN', 'freezes', 'SNOW', 'spent'],
  ['FROST', 'still', 'freezes', 'ICE', 'spent'],
  ['FROST ice', 'flower', 'nips', 'gone'],
  ['SALT', 'SNAIL SLUG', 'shrivels', 'gone'],
  ['AXE SAW', 'tree', 'cuts down', 'LOG'],
  ['HAMMER', 'clay ICE', 'smashes', 'gone'],
  ['BROOM', 'dust LEAF PUDDLE', 'sweeps up', 'gone'],
  ['KEY', 'CHEST', 'opens', 'GOLD'],
  ['MILL', 'grain', 'grinds', 'FLOUR'],
  ['BAKER OVEN', 'grain FLOUR', 'bakes', 'BREAD'],
  ['COOK', 'fish fruit MEAT', 'cooks', 'PIE'],
  ['POT', 'veg BONE', 'boils', 'SOUP'],
  ['SMITH', 'iron', 'forges', 'SWORD'],
  ['SMITH', 'GOLD', 'forges', 'RING'],
  ['MASON', 'stone', 'builds with', 'TOWER'],
  ['MINER', 'stone', 'digs in', 'GEM'],
  ['BUILDER', 'LOG WOOD', 'builds with', 'HUT'],
  ['FARMER', 'SEED', 'sows', 'WHEAT'],
  ['TAILOR', 'WOOL', 'sews', 'COAT'],
  ['HUNTER ARCHER', 'wild', 'shoots', 'MEAT'],
  ['NET', 'fish bird bug', 'catches', 'gone', 'once'],
  ['TRAP', 'beast', 'catches', 'gone', 'once'],
  ['CAGE', 'bird', 'shuts in', 'gone', 'once'],
  ['WEB', 'FLY BEE WASP GNAT MOTH', 'catches', 'gone', 'once'],
  ['rogue MAGPIE', 'shiny', 'steals', 'gone', 'once'],
  ['GUARD', 'rogue', 'arrests', 'gone'],
  ['KNIGHT HERO', 'monster', 'slays', 'gone'],
  ['holy', 'spirit', 'sends off', 'gone'],
  ['GHOST', 'lay', 'frightens off', 'gone'],
  ['SNAIL', 'KNIGHT', 'frightens off', 'gone'],
  ['HARE RABBIT', 'DOG HOUND', 'chases off', 'gone'],
  ['DOG HOUND', 'CAT KITTEN FOX rogue', 'chases off', 'gone'],
  ['MOUSE', 'ELEPHANT', 'frightens off', 'gone'],
  ['WITCH', 'royal', 'enchants', 'FROG', 'once'],
  ['KISS PRINCESS', 'FROG TOAD', 'kisses', 'PRINCE'],
  ['BELL', 'spirit', 'sends off', 'gone'],
  ['BELL HORN DRUM', 'beast bird fish monster', 'wakes', 'awake', 'spent full'],
  ['HARP LUTE BARD', 'beast monster', 'lulls', 'asleep', 'hungry'],
  ['GIANT OGRE', 'home', 'tramples', 'gone'],
].map(([who, whom, verb, result, how = '']) => ({ who: who.split(' '), whom: whom.split(' '), verb, result, how: how.split(' ').filter(Boolean) }));

// Words that change the last thing in the margin.
const CHANGES = {};
for (const w of ['BIG', 'LARGE', 'HUGE']) CHANGES[w] = { grow: 1 };
for (const w of ['SMALL', 'TINY', 'LITTLE']) CHANGES[w] = { grow: -1 };
for (const w of ['FED', 'FULL', 'ASLEEP', 'TIRED']) CHANGES[w] = { full: true };
for (const w of ['HUNGRY', 'AWAKE', 'STARVED']) CHANGES[w] = { full: false };
for (const w of ['RED', 'PINK', 'BLUE', 'GREEN', 'GREY', 'BROWN', 'WHITE', 'BLACK', 'YELLOW', 'ORANGE', 'PURPLE']) CHANGES[w] = { tint: w };

// Real words that nobody can draw. Not all there are: a word that is missing here costs nothing either.
const PLAIN = new Set(`
ACE ACHE ACRE ACT ADD AFTER AGAIN AGE AGO AGREE AID AIM AIR ALARM ALERT ALIKE ALIVE ALL ALONE ALONG ALSO ALTER AMEN AMONG AND ANGEL ANGER ANGLE ANGRY ANY ARC ARE AREA ARENA ARISE ARM ART ASIDE ASK ATE AWAY
BACK BAD BAG BAIT BALD BALE BAN BAND BANE BANK BAR BARE BARK BASE BASIN BATH BATHE BEACH BEAD BEAM BEAST BEAT BEG BEGIN BEING BELT BEND BENT BEST BET BID BIN BIND BIRD BIRTH BIT BITE BLAME BLANK BLAST BLAZE BLED BLEND BLESS BLIND BLOOD BLOT BLOW BOARD BOAST BOIL BOLD BOLT BOND BORE BORN BOSS BOTH BOUND BOW BOX BRAIN BRAN BRANCH BRAND BRAVE BREAK BREED BRIDE BRIEF BRIGHT BRING BROAD BROKE BROTH BROW BRUSH BUD BUG BUILD BUMP BURN BUSH BUSY BUT BUY
CALL CALM CAME CAN CANE CAP CARD CARE CARVE CASE CASH CAST CATCH CAVE CHAIN CHAIR CHALK CHANT CHAOS CHARM CHASE CHAT CHEAP CHEAT CHEEK CHEER CHILD CHIN CHOIR CHOP CITY CLAIM CLAN CLAP CLAW CLAY CLEAN CLEAR CLERIC CLERK CLOAK CLOSE CLOTH CLUE COLD COLT COMB COME CONE COOL COPY CORE COST COUNT COURT COVER CRACK CRATE CREAM CREED CREEP CRIME CROSS CRY CUB CURE CURL CUT
DAD DAMP DANCE DARE DARK DART DATE DAWN DAY DEAD DEAL DEAR DEBT DEEP DEN DENT DICE DID DIE DIET DIG DINE DIP DIRE DIRT DISH DIVE DOES DONE DOT DOUGH DOWN DRAG DRAIN DRAW DREAM DRESS DRINK DRIP DROP DRY DUE DUEL DUKE DULL DUST DUTY
EACH EAR EARL EARN EARTH EASE EAST EASY EAT EATEN EDGE EERIE END ENEMY ENJOY ENTER ERA ERASE EVEN EVER EVIL EYE
FACE FACT FADE FAIR FAITH FALL FALSE FAME FAN FANG FAR FARE FARM FAST FAT FATE FEAR FEAST FEE FEED FEEL FEET FELL FELT FEN FENCE FETCH FEW FIELD FIEND FIGHT FILE FILL FIN FIND FINE FINGER FIRM FIRST FIST FIT FIVE FLAT FLED FLEE FLESH FLOAT FLOOR FLOW FOE FOLD FOOD FOOT FOR FORGE FORK FORM FORT FOUL FOUND FOUR FREE FRESH FRIEND FROM FRONT FUN FUR
GAIN GAME GAP GATE GATHER GAVE GEAR GET GIFT GIVE GLAD GLOW GLUE GOAL GOD GOING GONE GOOD GOT GOWN GRACE GRAIN GRAND GRANT GRAVE GREAT GREED GREET GRIN GRIND GRIP GROAN GROUND GROVE GROW GUEST GUIDE GUILT GUT
HAD HAIR HALF HALL HALO HAND HANG HAPPY HARD HARM HAS HASTE HATE HAVE HEAD HEAL HEAP HEAR HEART HEAT HEAVEN HEDGE HEEL HEIR HELD HELL HELP HER HERD HERE HID HIDE HIGH HILL HIM HINT HIRE HIS HIT HIVE HOE HOLD HOLE HOLY HOME HOOD HOOF HOOK HOP HOPE HOST HOT HOUR HOW HUG HUM HUNT HURT HYMN
IDEA IDLE ILL INCH INK INTO ITCH ITEM
JAR JAW JEST JOB JOIN JOKE JOLLY JOY JUDGE JUICE JUMP JUST
KEEN KEEP KEPT KICK KILL KIND KIT KNEE KNELT KNIFE KNIT KNOB KNOCK KNOT KNOW KNOWN
LACE LACK LAD LAID LAIR LAME LAND LANE LAP LARD LAST LATE LATIN LAUGH LAW LAWN LAY LEAD LEAK LEAN LEAP LEARN LEASE LEAST LEATHER LED LEFT LEG LEND LENT LESS LET LETTER LIAR LID LIE LIFE LIFT LIGHT LIKE LIMB LIME LINE LINEN LINK LINT LION LIP LIST LIT LIVE LOAD LOAN LOCK LONE LONG LOOK LOOM LOOP LOOSE LORE LOSE LOSS LOST LOT LOUD LOVE LOW LOYAL LUCK LUMP LUNCH
MAD MADE MAIN MAKE MALE MALT MANE MANY MARK MARSH MASK MASS MAST MAT MATCH MATE MAY MEAD MEAL MEAN MEANT MEET MELT MEN MEND MENTAL MERIT MERRY MESS MET METAL MID MIGHT MILD MILE MIND MINE MINT MINUTE MIRE MIX MOAN MOAT MOB MOOD MORE MORTAL MOST MOTHER MOUND MOUTH MOVE MUCH MUD MUG MUST MUTE
NAIL NAME NAP NEAR NEAT NECK NEED NEEDLE NERVE NET NEVER NEW NEXT NICE NIGHT NINE NOBLE NOD NOISE NONE NOON NOR NORTH NOSE NOT NOTE NOTHING NOW NUMB
OAR OATH ODD ODE OFF OFTEN OIL OLD ONCE ONE ONLY OPEN ORB ORDER ORGAN OTHER OUR OUT OVER OWE OWN
PACE PACK PAD PAGE PAID PAIL PAIN PAINT PAIR PALE PAN PANE PANIC PAPER PARENT PARK PART PARTY PASS PAST PASTE PATH PAUSE PAW PAY PEACE PEAK PEEL PEN PEOPLE PERIL PET PICK PIECE PIER PILE PILL PIN PINE PINT PIPE PIT PITY PLACE PLAGUE PLAIN PLAN PLANE PLANT PLATE PLAY PLEA PLEAD PLEASE PLOT PLOW POEM POET POINT POISON POLE POOR POPE PORE PORT POSE POST POUR PRAISE PRAY PRAYER PRESS PRICE PRIDE PRIME PRINT PRIOR PRIZE PROUD PSALM PULL PURE PUSH PUT
QUEST QUICK QUIET QUIT QUITE
RACE RACK RAGE RAID RAIL RAISE RAKE RAN RANG RANK RARE RATE RATHER RAW RAY REACH READ READY REAL REAR REIGN REIN RELIC RENT REST RICE RICH RIDE RIGHT RIM RIOT RIP RIPE RISE RISEN RITE ROAD ROAR ROAST ROB ROD ROLE ROLL ROOF ROOM ROOT ROT ROUND ROW ROYAL RUB RUDE RUIN RULE RUN RUNG RUSH
SACK SAD SAFE SAGE SAID SAIL SAINT SAKE SALE SAME SAND SANE SANG SANK SAT SAVE SAY SCALE SCAR SCARE SCENT SCORE SCRIBE SEAT SECRET SEE SEEN SELL SEND SENSE SENT SERVE SET SEVEN SEW SHADE SHAPE SHARE SHARP SHE SHED SHEET SHELL SHIELD SHINE SHIRT SHORE SHORT SHOT SHOUT SHOW SHUT SICK SIDE SIEGE SIGH SIGN SILENT SILK SIN SINCE SING SINK SIP SIR SIT SITE SIX SKIN SKY SLAIN SLATE SLAY SLEEP SLEPT SLICE SLID SLIDE SLIM SLIP SLOW SMART SMELL SMILE SNAP SOAP SOFT SOIL SOLD SOLE SOME SON SONG SOON SORE SORT SOUL SOUND SOUR SOUTH SOW SPARE SPARK SPEAK SPEAR SPEED SPELL SPEND SPENT SPICE SPILL SPIN SPIRE SPIT SPOIL SPOON SPORT SPOT STABLE STAFF STAGE STAIN STAIR STALE STALL STAND STARE START STATE STAY STEAL STEAM STEEL STEEP STEM STEP STERN STEW STILL STIR STOLEN STOOD STOP STORE STORY STRANGE STRAW STRIPE STRONG SUCH SUDDEN SUIT SUNG SURE SWAP SWEAR SWEAT SWEET SWEPT SWIFT SWIM SWING SWORE
TAIL TAKE TALE TALK TALL TAME TAN TAPE TASK TASTE TAX TEA TEACH TEAM TEASE TELL TEN TEND TENSE TENTH TERM TEST THAN THANK THAT THE THEIR THEM THEN THERE THESE THEY THICK THIN THING THINK THIRD THIRST THIS THOSE THREAD THREAT THREE THRONE THROW TIDE TIDY TIE TILE TILL TIME TIN TINT TIP TIRE TITLE TOE TOIL TOLD TOMB TON TONE TONGUE TOO TOOK TOOL TOOTH TOP TORE TORN TOSS TOUR TOWN TOY TRACE TRACK TRADE TRAIL TRAIN TRAIT TRAMP TRAY TREAT TREND TRIAL TRIBE TRICK TRIED TRIM TRIO TRIP TRUE TRUST TRUTH TRY TUB TUNE TURN TWIN TWO
UGLY UNDER UNIT UNTIL UPON URGE URN USE USED
VAIN VALE VEIL VEIN VERB VERSE VERY VEST VIEW VILE VOICE VOTE VOW
WAGE WAIST WAIT WAKE WALK WALL WAND WANT WAR WARM WARN WAS WASH WASTE WATCH WAX WAY WEAK WEAR WEEK WEEP WEIGHT WENT WERE WEST WET WHAT WHEN WHERE WHILE WHIP WHITE WHO WHOLE WHOM WHY WICK WIDE WIFE WILD WILL WIN WING WINTER WIPE WIRE WISE WISH WITH WON WONDER WORD WORE WORK WORLD WORN WORRY WORSE WORST WORTH WOUND WRIST WRITE WRITER WRONG
YARD YARN YEAR YEAST YELL YES YET YOKE YOU YOUNG YOUR ZEAL
`.trim().split(/\s+/).filter(w => !THINGS[w] && !CHANGES[w]));
