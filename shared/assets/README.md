# The library of 3D models

Every 3D model of every game is here, so that a new game can use the same rabbit, tractor or house. **Look here before you make a model. Every new model goes here too, never into a game's folder.**

Look at them all at `/shared/assets/` on the dev server (`http://localhost:8080/shared/assets/`), or on the site. Press one to see it from all sides, with its looks, size, weight and the line of code that makes it.

## Find one

```
npm run assets -- find rabbit
```

It looks through ids, titles, tags and pack names. [CATALOG.md](CATALOG.md) lists everything. To find who uses a model: `git grep "moon-bunny" -- games`.

| Folder | What is in it |
|---|---|
| `actors/` | People, animals, monsters, machines that act like one, and their parts |
| `buildings/` | Houses, towns, stations, rooms |
| `clothes/` | Hats and other things to wear |
| `food/` | Food, crumbs |
| `nature/` | Trees, plants, rocks, sea and planets |
| `scenery/` | What stands about: fences, signs, ruins, furniture of a place |
| `things/` | Tools, weapons, finds, and parts to build with |
| `vehicles/` | Trains, boats, carts, aircraft |
| `kits/` | Not models: the paints, textures and helpers that the packs of one game share |

## Use one in a game

Write the call, then let the tool fill in `index.html`:

```js
scene.add(Assets.object('moon-bunny', 0x9b6b4a, 0xff8fc0, 'bow'));
```

```
npm run assets -- link my-game
```

`link` adds the packs, kits and shared files the game uses, takes out those it does not, and names the three.js classes they need. Publishing puts them into the single file.

| I want | Call |
|---|---|
| A three.js object, whatever its maker returns | `Assets.object(id, ...args)` |
| One geometry with colours by vertex, for a crowd (`InstancedMesh`) | `Assets.shape(id, ...args)` |
| Just what the maker returns, often `{ group, and the parts that move }` | `Assets.make(id, ...args)` |
| A flat picture for a 2D canvas | `Assets.sprite(id, { scale: 2 }, ...args)`, see `../sprites.js` |
| A family by key | `const THINGS = Assets.table('crypt-', ['urn', 'chest']); THINGS.urn()` |
| A paint or helper of a kit | `const { steel } = Assets.kit('can-do');` |

- **Write ids as text in the call**, or as `Assets.table('prefix-', ['a', 'b'])`. `link` and the check read the code to see what a game needs. They understand `'crypt-' + key` too, but then load every pack with such a name. They miss an id that only comes from a variable, unless it is in quotes on the same line as `Assets.`.
- The arguments a model takes are its `looks`, in the head of its pack.
- Things are not all of one size, nor do they all face the same way. The head of the pack says so, and the viewer shows the size. Put a model in a `THREE.Group` to turn or scale it.
- **A maker returns a group that has no place, turn or size of its own.** `put()` returns the mesh, so `() => put(group(), ...)` is wrong: a game that places the result with `pose()` wipes them. A few older models have a turn or size of their own, such as `crypt-weapon` and `work-glove`. Put those in a group first.
- A model may share its shapes and materials with others. Clone a material before changing it, and dispose only of what your game made.
- `Assets.shape()` and `Assets.sprite()` keep colours but lose textures.

## Add one

1. Pick a pack that fits, or make `<folder>/<name>.js`. A pack holds what is likely to be used together, because a game loads all of it. A few hundred lines is enough.
2. Write it as below. Use a kit's paints, or `paint()`, `put()` and `part()` from `scene.js`.
3. Run `npm run assets -- catalog`, then `npm run assets -- link <slug>` for the game.
4. Run `npm run assets`. It builds every look of every model in Node, in about 20 seconds.
5. Look at it in the viewer, from all sides.

```js
// Actors: owls that turn their heads. They face +z and stand on y = 0. First made for Night School. How to use it: ../README.md.
// Needs: scene.js.
Assets.pack('actors/owls', {
  'school-owl': { title: 'Owl', tags: 'bird animal night', looks: { Brown: [0x8a5d36], Snowy: [0xf4f4f0] } },
  'school-owl-egg': { title: 'Owl egg', tags: 'bird egg' },
}, () => {
  const owl = color => {
    const group = new THREE.Group(), head = new THREE.Group();
    put(group, BALL, paint(color), [0, 0.5, 0], [0.4, 0.5, 0.35]);
    head.position.y = 1;
    group.add(head);
    put(head, BALL, paint(color), [0, 0.1, 0], [0.34, 0.3, 0.3]);
    return { group, head };
  };
  return {
    'school-owl': owl,
    'school-owl-egg': () => { const g = new THREE.Group(); put(g, BALL, paint(0xf3ead6), [0, 0.2, 0], [0.15, 0.2, 0.15]); return g; },
  };
});
```

- **Line 1** is `// <Folder>: <what it holds>. First made for <Game>. How to use it: ../README.md.` **Line 2** is `// Needs: ` with the shared files, kits and packs it cannot do without, or is left out. The tool reads both.
- **Ids** are small letters with hyphens, and unique in the whole library. Begin with a word for the family, so that `owl` stays free.
- **Tags** are words somebody would search for that are not in the title.
- **`looks`** are examples of the arguments, with a name for each. Every look is tested. A model that needs arguments must have one.
- **A maker** returns an `Object3D`, a geometry, a `Sprites.Mesh`, or an object that holds these. In such an object the whole model is `group`, `root` or `object`. If it holds loose parts instead, they are all shown together, and `glow`, `lit`, `shine` and `beam` shine by themselves. If that is not right, return `show: { 'my-id': made => anObject3D }` beside the makers: only the viewer and `Assets.object()` use it.
- A model that can move by itself has `userData.move(seconds)`. The viewer calls it.
- Nothing in a pack may read a game's rules or saves, or stand outside `Assets.pack()`. Its names stay inside it, so they never clash with a game's.
- New vehicles, people, animals, buildings, food, plants and props belong here. What stays in the game: the ground and sky, markers and effects, and shapes that come from its rules, such as a level's walls.

## Change one

A model may be in several games: find them with `git grep`. Change it, look at it in the viewer, then publish each of those games. If only one game wants the change, add an argument or a new model instead. **Never rename an id** without changing every game that names it. `npm run check` fails if a game asks for a model that is not there, loads a pack for nothing, or if the catalogue is out of date.

## Files

- `library.js`: `Assets`. Its header lists every call.
- `CATALOG.md` and `index.json`: written by the tool. Do not edit them.
- `index.html` and `viewer.js`: the viewer. It needs a web server, and loads three.js from jsdelivr as the games' sources do.
- `../sprites.js`: `Sprites`, which draws models on a 2D canvas without three.js. Embermarch's models are written for it, and work in three.js too.
- `../../tools/assets.mjs`: the tool.

Not here: games drawn flat (`art.js`, and Knight Mail), and Drystone's blocks, which are squares of one picture and not models.
