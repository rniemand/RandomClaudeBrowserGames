import { World } from './sim.js';
import {
  obj,
  O,
  done,
  say,
  ping,
  own,
  has,
  base,
  squad,
  raid,
  scale,
  lostAll,
  convert,
  mkWorld,
  at,
  EARLY,
  MID,
} from './script.js';
import { EMBER_MISSIONS } from './campaign2.js';
import { GameMap, T, skirmishMap, TREE_WOOD } from './map.js';
import { AI, AI_LEVELS } from './ai.js';

export const DIFFS = [
  { name: 'Easy', wave: 0.65, takes: 0.75, ai: 'easy', slow: 1.3 },
  { name: 'Normal', wave: 1, takes: 1, ai: 'normal', slow: 1 },
  { name: 'Hard', wave: 1.4, takes: 1.1, ai: 'hard', slow: 0.85 },
];
const ROWAN = 'Captain Rowan',
  EDDA = 'Warden Edda',
  ILSE = 'Sister Ilse',
  SKARN = 'Warlord Skarn',
  SCOUT = 'Scout';

const MARCH_MISSIONS = [
  {
    id: 'smoke',
    name: 'First Smoke',
    place: 'Aldermoor, the border fields',
    time: '8 min',
    brief: [
      'Smoke over the eastern woods. Farmers say raiders with burning eyes came out of the old quarry and took the mill road.',
      'You have a hall, a handful of settlers and two swordsmen. Raise a company and burn out their camp before more arrive.',
    ],
    tips: [
      'Drag a box to select. Right-click to move, gather or attack.',
      'Keep your hall training settlers. More hands means a faster army.',
    ],
    make(d) {
      const n = 56,
        m = new GameMap(n, 'green', 11);
      m.noiseForest(0.57).border(3);
      m.path(
        [
          [38, 0],
          [34, 12],
          [26, 22],
          [29, 34],
          [40, 44],
          [46, 56],
        ],
        1.8,
        T.WATER,
      );
      m.path(
        [
          [13, 42],
          [28, 29],
          [43, 14],
        ],
        1.6,
        T.DIRT,
      );
      m.disc(28, 28, 3.6, T.SAND);
      m.open(13, 42, 9).open(43, 13, 7.5);
      m.path(
        [
          [13, 42],
          [20, 36],
        ],
        1.5,
        T.DIRT,
      );
      m.mine(4, 34, 6000).mine(20, 47, 3000);
      m.forest(6, 50, 4).forest(14, 31, 3);
      m.open(42, 36, 5).mine(43, 34, 3000);
      const w = mkWorld(m, 11, { gold: 200, wood: 150, allowed: EARLY }, { gold: 0, wood: 0 }, d);
      w.start = [13, 42];
      base(w, 0, 13, 42, 5);
      squad(w, 0, 18, 38, { melee: 2 });
      w.addBuilding('c_barracks', 1, 42, 11);
      w.addBuilding('c_farm', 1, 46, 9);
      w.addBuilding('c_farm', 1, 40, 16);
      if (d.wave > 1) w.addBuilding('c_tower', 1, 38, 12);
      squad(w, 1, 40, 15, scale({ melee: 5, ranged: 2 }, d.wave));
      squad(w, 1, 46, 13, scale({ melee: 1, ranged: 2 }, d.wave));
      squad(w, 1, 30, 26, { melee: 2 });
      let st = 0,
        nr = 1e9,
        k = 0;
      w.script = () => {
        const p = w.players[0];
        if (lostAll(w)) return w.finish(false, 'Aldermoor has fallen.');
        if (st === 0 && at(w, 1)) {
          st = 1;
          say(
            w,
            EDDA,
            'Captain. We have good soil, a gold seam right behind the hall and very little time. Put the settlers to work.',
          );
          obj(w, 'gold', 'Gather 100 gold: select settlers, right-click the gold mine');
          obj(w, 'work', 'Train settlers until you have 8: select the hall, press W');
        }
        if (p.st.gold >= 100 && done(w, 'gold')) {
          obj(w, 'farm', 'Build a Farmstead: select a settler, press B then F');
          say(w, EDDA, 'Send a few settlers to the trees as well. Everything we build starts as timber.');
        }
        if (own(w, 0, u => u.def.role === 'worker').length >= 8) done(w, 'work');
        if (st === 1 && has(w, 0, 'farm') && O(w, 'farm')) {
          st = 2;
          done(w, 'farm');
          obj(w, 'bar', 'Build a Barracks: B then B');
        }
        if (st === 2 && has(w, 0, 'barracks')) {
          st = 3;
          done(w, 'bar');
          obj(w, 'army', 'Train 8 soldiers. Right-click with the Barracks selected to set a rally point');
          nr = w.time + 75 * d.slow;
          say(w, ROWAN, 'Swordsmen in front, archers behind. Nobody fights alone.');
        }
        if (st === 3 && own(w, 0, u => u.def.role !== 'worker').length >= 8) {
          st = 4;
          done(w, 'army');
          say(
            w,
            SCOUT,
            'Found their camp, Captain! Across the ford, due east. Press A and click there, and the company will fight its way in.',
          );
          w.reveal(43, 13, 7);
          ping(w, 43, 13);
        }
        if (st >= 2 && !O(w, 'camp')) obj(w, 'camp', 'Destroy the raider camp to the east');
        if (at(w, nr) && k < 5 && w.blds.some(b => b.type === 'c_barracks')) {
          nr = w.time + 80 * d.slow;
          k++;
          raid(w, 1, 38, 18, scale({ melee: 1 + (k > 1) + (k > 3), ranged: k > 2 ? 1 : 0 }, d.wave), 15, 40);
          if (k === 1) say(w, SCOUT, 'Raiders at the ford!');
        }
        if (!w.blds.some(b => b.owner === 1)) {
          done(w, 'camp');
          say(w, ROWAN, 'This was a scouting party. The host itself is still to come.');
          w.finish(true, 'The raider camp is ash.');
        }
      };
      w.testPlan = { ai: { plan: ['farm', 'barracks', 'farm', 'camp'], first: 200, wave: 9 } };
      return w;
    },
  },
  {
    id: 'road',
    name: 'The Old Road',
    place: 'Hallow Wood',
    time: '7 min',
    brief: [
      'Thornwatch has stopped answering. The old road is the only way through Hallow Wood, and the Cinderborn are already on it.',
      'There is no base and no reinforcement, except the scattered companies still hiding among the trees. Find them. If you fall, Thornwatch falls.',
    ],
    tips: [
      'Q rallies everyone nearby. W calls the Sunlance on an area.',
      'Wayshrines heal anyone standing beside them.',
      'Pull wounded men back; fresh ones can hold the line.',
    ],
    make(d) {
      const n = 64,
        m = new GameMap(n, 'autumn', 23),
        way = [
          [7, 57],
          [21, 53],
          [28, 40],
          [14, 30],
          [16, 14],
          [32, 12],
          [41, 26],
          [52, 24],
          [56, 8],
        ];
      for (let i = 0; i < n * n; i++) m.tree[i] = TREE_WOOD;
      m.rocks(36, 48, 5).rocks(24, 22, 3.5).rocks(47, 40, 5);
      m.disc(8, 42, 4, T.WATER);
      for (const [x, y, r] of [
        [7, 57, 4],
        [21, 53, 4],
        [28, 40, 5],
        [14, 30, 5],
        [16, 14, 5],
        [32, 12, 5.5],
        [41, 26, 5],
        [52, 24, 4],
        [56, 9, 6.5],
        [38, 57, 4],
        [4, 21, 3],
      ])
        m.open(x, y, r);
      m.path(way, 1.9, T.DIRT, 0.8);
      m.path(
        [
          [21, 53],
          [38, 57],
        ],
        1.4,
        T.GRASS,
      );
      m.path(
        [
          [14, 30],
          [4, 21],
        ],
        1.2,
        T.GRASS,
      );
      m.disc(56, 8, 3, T.PAVE);
      const w = mkWorld(m, 23, { gold: 0, wood: 0, allowed: [] }, {}, d);
      w.start = [7, 57];
      w.players[0].bonusCap = 60;
      w.way = way;
      squad(w, 0, 8, 57, { hero: 1, melee: 4, ranged: 3 });
      const hero = w.units.find(u => u.type === 'm_hero');
      hero.mana = 100;
      const g = (x, y, l) => squad(w, 1, x, y, scale(l, d.wave), Math.PI / 2);
      g(21, 52, { melee: 2, ranged: 1 });
      g(28, 40, { melee: 4, ranged: 2 });
      g(37, 57, { melee: 3 });
      g(14, 29, { melee: 3, ranged: 3 });
      g(16, 15, { melee: 3, cav: 2 });
      g(32, 12, { melee: 4, ranged: 3, caster: 1 });
      g(42, 26, { cav: 4, ranged: 2 });
      g(52, 23, { melee: 3, caster: 2 });
      g(55, 11, { melee: 5, ranged: 3, caster: 1 });
      w.addBuilding('c_tower', 1, 52, 6);
      const res = [
        {
          x: 40,
          y: 57,
          us: squad(w, 2, 40, 57, { melee: 3, ranged: 1 }),
          t: 'We thought the whole border was gone. Lead on, Captain.',
          o: 'found1',
        },
        {
          x: 4,
          y: 21,
          us: squad(w, 2, 4, 21, { ranged: 4 }),
          t: 'Hallow Wood bowmen. We know these trees. Let us thin them out for you.',
          o: 'found2',
        },
        {
          x: 18,
          y: 11,
          us: squad(w, 2, 18, 11, { caster: 2 }),
          t: 'I am Ilse. I can keep your soldiers standing, if you keep them in front of me.',
          who: ILSE,
          o: 'found3',
        },
      ];
      w.decor.push(
        { kind: 'shrine', x: 25.5, y: 43 },
        { kind: 'shrine', x: 30, y: 9 },
        { kind: 'shrine', x: 50, y: 26 },
      );
      let st = 0,
        amb = false;
      w.script = () => {
        if (hero.dead) return w.finish(false, 'Captain Rowan has fallen.');
        if (st === 0 && at(w, 1)) {
          st = 1;
          say(w, ROWAN, 'Stay on the road, stay together, and watch the tree line.');
          obj(w, 'gate', 'Clear the Cinderborn from the gate at the end of the road');
          obj(w, 'hero', 'Captain Rowan must survive');
          obj(w, 'res', 'Find the scattered companies (0/3)', true);
        }
        for (const r of res)
          if (!r.f && own(w, 0).some(u => Math.hypot(u.x - r.x, u.y - r.y) < 5)) {
            r.f = 1;
            convert(w, r.us);
            say(w, r.who || 'Militia Sergeant', r.t);
            const c = res.filter(q => q.f).length,
              o = O(w, 'res');
            if (o) {
              o.text = `Find the scattered companies (${c}/3)`;
              if (c === 3) done(w, 'res');
            }
          }
        if (w.tick % 20 === 0)
          for (const s of w.decor)
            for (const u of own(w, 0))
              if (u.hp < u.maxhp && Math.hypot(u.x - s.x, u.y - s.y) < 3.2) {
                u.hp = Math.min(u.maxhp, u.hp + 7);
                w.emit('heal', { x: u.x, y: u.y });
              }
        if (!amb && Math.hypot(hero.x - 32, hero.y - 12) < 6) {
          amb = true;
          say(w, SCOUT, 'Behind us! Hounds on the road!');
          raid(w, 1, 16, 18, scale({ cav: 3, melee: 2 }, d.wave), 32, 12);
        }
        if (st === 1 && Math.hypot(hero.x - 52, hero.y - 24) < 5) {
          st = 2;
          say(w, ROWAN, 'There is the gate. Rally before we go in; we get one good charge.');
        }
        if (
          !w.units.some(u => u.owner === 1 && Math.hypot(u.x - 56, u.y - 8) < 9) &&
          !w.blds.some(b => b.owner === 1) &&
          Math.hypot(hero.x - 56, hero.y - 8) < 12
        ) {
          done(w, 'gate');
          done(w, 'hero');
          w.finish(true, 'The road to Thornwatch is open.');
        }
      };
      return w;
    },
  },
  {
    id: 'watch',
    name: 'Hold Thornwatch',
    place: 'Thornwatch keep',
    time: '9 min',
    brief: [
      'Thornwatch is standing, barely. The Cinderborn are massing on the north and east roads, and the relief column is still hours out.',
      'Raise towers, keep the smithy lit and hold until the knights arrive.',
    ],
    tips: [
      'Settlers repair: right-click a damaged tower with settlers selected.',
      'Smithy upgrades apply to every unit you own, straight away.',
      'A forward camp to the east feeds the attacks. Burning it will thin them.',
    ],
    make(d) {
      const n = 64,
        m = new GameMap(n, 'autumn', 37);
      m.noiseForest(0.52).border(3);
      m.path(
        [
          [0, 30],
          [10, 24],
          [20, 20],
        ],
        2.2,
        T.WATER,
      );
      m.open(22, 42, 12);
      m.path(
        [
          [22, 42],
          [24, 24],
          [26, 3],
        ],
        1.7,
        T.DIRT,
      );
      m.path(
        [
          [22, 42],
          [44, 42],
          [61, 38],
        ],
        1.7,
        T.DIRT,
      );
      m.open(50, 14, 7);
      m.path(
        [
          [50, 14],
          [26, 14],
        ],
        1.4,
        T.DIRT,
      );
      m.path(
        [
          [50, 14],
          [54, 40],
        ],
        1.4,
        T.DIRT,
      );
      m.disc(22, 42, 4, T.PAVE);
      m.mine(11, 46, 7000).mine(24, 51, 4000);
      m.forest(9, 37, 3.5).forest(33, 52, 4).forest(10, 55, 4);
      const w = mkWorld(m, 37, { gold: 450, wood: 400, allowed: MID }, {}, d);
      w.start = [22, 42];
      base(w, 0, 22, 42, 9, [
        ['barracks', 5, -3],
        ['farm', -7, -4],
        ['farm', -7, -1],
        ['farm', -5, 5],
        ['smithy', 4, 4],
        ['tower', 1, -10],
        ['tower', 11, -1],
      ]);
      squad(w, 0, 27, 36, { hero: 1, melee: 5, ranged: 4 });
      w.addBuilding('c_barracks', 1, 49, 12);
      w.addBuilding('c_farm', 1, 53, 11);
      w.addBuilding('c_farm', 1, 46, 16);
      squad(w, 1, 49, 17, scale({ melee: 4, ranged: 3 }, d.wave));
      squad(w, 1, 47, 13, scale({ ranged: 2, caster: 1 }, d.wave));
      const END = 480;
      let st = 0,
        k = 0,
        nx = 55 * d.slow,
        burnt = false;
      w.countdown = { text: 'Relief arrives in', t: END };
      w.script = () => {
        if (!has(w, 0, 'hall') && !w.blds.some(b => b.owner === 0 && b.def.role === 'hall'))
          return w.finish(false, 'Thornwatch has been overrun.');
        if (st === 0 && at(w, 1)) {
          st = 1;
          say(
            w,
            EDDA,
            'North road and east road. They will use both. I would put my next tower wherever you are not standing.',
          );
          obj(w, 'hold', 'Hold Thornwatch until relief arrives');
          obj(w, 'hall', 'Do not lose the March Hall');
          obj(w, 'fwd', 'Burn the forward camp between the two roads', true);
          w.reveal(50, 14, 5);
        }
        if (!burnt && !w.blds.some(b => b.owner === 1)) {
          burnt = true;
          done(w, 'fwd');
          say(w, SCOUT, 'Forward camp is burning! That should buy us some room.');
        }
        if (at(w, nx) && w.time < END - 15) {
          k++;
          nx = w.time + 48 * d.slow;
          const s = d.wave * (burnt ? 0.6 : 1),
            north = k % 2 === 1,
            l = {
              melee: 2 + k * 0.75,
              ranged: 1 + k * 0.45,
              cav: k > 3 ? k * 0.3 : 0,
              caster: k > 4 ? 1 + k * 0.1 : 0,
              siege: k > 3 && k % 2 === 0 ? 1 + (k > 7) : 0,
            };
          raid(w, 1, north ? 26 : 59, north ? 4 : 38, scale(l, s), 22, 40);
          if (k >= 6 && k % 3 === 0)
            raid(w, 1, north ? 59 : 26, north ? 38 : 4, scale({ melee: 3, ranged: 2 }, s), 22, 40);
          ping(w, north ? 26 : 57, north ? 8 : 39);
          say(
            w,
            SCOUT,
            k === 4
              ? 'Hurlers on the east road! Get to them before they get to the towers.'
              : north
                ? 'Movement on the north road!'
                : 'They are coming from the east!',
          );
        }
        if (at(w, END)) {
          if (st < 9) {
            st = 9;
            done(w, 'hold');
            done(w, 'hall');
            raid(w, 0, 59, 38, { cav: 8 }, 24, 38);
            w.countdown = null;
            say(w, ROWAN, 'Horns on the east road. Those are ours.');
            ping(w, 57, 38);
            w.t9 = w.time;
          }
          if (w.time > w.t9 + 8) w.finish(true, 'Thornwatch holds. The knights of the March have arrived.');
        }
      };
      w.testPlan = {
        ai: {
          plan: ['tower', 'tower', 'camp', 'farm', 'tower', 'barracks', 'tower', 'farm', 'tower'],
          attack: false,
          workers: 15,
        },
      };
      return w;
    },
  },
  {
    id: 'pyres',
    name: 'Three Pyres',
    place: 'The Scorched Downs',
    time: '14 min',
    brief: [
      'Three great pyres feed the Cinderborn host. While they burn, the enemy never runs short of warriors.',
      'You do not need to break their fortress. Put out the fires, in whatever order you like. Every pyre you quench will be answered.',
    ],
    tips: [
      'Trebuchets outrange every tower. Guard them.',
      'Knights cross the map quickly and catch hurlers unprotected.',
      'Each pyre destroyed permanently weakens the enemy economy.',
    ],
    make(d) {
      const n = 76,
        m = new GameMap(n, 'autumn', 58);
      m.noiseForest(0.56).border(3);
      m.path(
        [
          [0, 34],
          [18, 34],
          [34, 24],
          [40, 0],
        ],
        2,
        T.WATER,
      );
      m.rocks(50, 40, 4).rocks(30, 50, 3).rocks(44, 60, 3);
      m.open(14, 62, 10).open(62, 13, 10);
      for (const [x, y] of [
        [37, 39],
        [15, 14],
        [61, 60],
      ])
        m.open(x, y, 6.5);
      for (const p of [
        [
          [14, 62],
          [37, 39],
          [62, 13],
        ],
        [
          [14, 62],
          [14, 40],
          [15, 14],
        ],
        [
          [14, 62],
          [40, 66],
          [61, 60],
        ],
        [
          [15, 14],
          [40, 12],
          [62, 13],
        ],
        [
          [61, 60],
          [64, 36],
          [62, 13],
        ],
      ])
        m.path(p, 1.6, T.DIRT);
      m.disc(15, 34, 3.4, T.SAND).disc(37, 13, 3.4, T.SAND);
      m.mine(5, 54, 6000).mine(21, 67, 4000).mine(66, 20, 9000).mine(28, 58, 4000);
      m.open(8, 44, 5).mine(6, 42, 4000);
      m.forest(5, 69, 4).forest(24, 54, 3);
      for (const [x, y] of [
        [37, 39],
        [15, 14],
        [61, 60],
      ])
        m.disc(x, y, 3.5, T.ASH);
      const w = mkWorld(m, 58, { gold: 500, wood: 450 }, { gold: 500, wood: 400 }, d);
      w.start = [14, 62];
      base(w, 0, 14, 62, 8, [
        ['barracks', 4, -7],
        ['farm', -6, -7],
        ['farm', -7, -4],
      ]);
      squad(w, 0, 20, 56, { hero: 1, melee: 4, ranged: 3 });
      base(w, 1, 62, 13, 9, [
        ['barracks', -7, 1],
        ['farm', 3, -6],
        ['farm', 0, -7],
        ['farm', 6, -2],
        ['smithy', -6, -5],
        ['tower', -5, 6],
        ['tower', -9, -2],
      ]);
      squad(w, 1, 56, 18, { melee: 4, ranged: 3 });
      const py = [
        [36, 38, 'The Middle Pyre'],
        [14, 13, 'The North Pyre'],
        [60, 59, 'The East Pyre'],
      ].map(([x, y, nm], i) => {
        const b = w.addBuilding('c_pyre', 1, x, y);
        squad(
          w,
          1,
          x + 2,
          y + 4,
          scale(
            [
              { melee: 5, ranged: 3 },
              { melee: 4, cav: 2, caster: 1 },
              { melee: 4, ranged: 3, siege: 1 },
            ][i],
            d.wave,
          ),
        ).forEach(u => (u.guard = 1));
        if (i) w.addBuilding('c_tower', 1, x + (i === 1 ? 4 : -4), y + 1);
        return { b, nm, x, y };
      });
      const L = AI_LEVELS[d.ai];
      new AI(w, 1, {
        ...L,
        first: 270 * d.slow,
        wave: Math.round(5 * d.wave),
        grow: 2,
        max: Math.round(16 * d.wave),
        mass: 0,
        armyCap: Math.round(20 * d.wave),
        every: 125 * d.slow,
        hero: false,
      });
      let st = 0,
        n0 = 0;
      w.script = () => {
        if (lostAll(w)) return w.finish(false, 'The March has been driven from the Downs.');
        if (st === 0 && at(w, 1)) {
          st = 1;
          say(w, ROWAN, 'Three fires. Each one feeds a hundred of them. We put them out.');
          obj(w, 'pyre', 'Destroy the great pyres (0/3)');
          obj(w, 'eng', 'Build a Workshop and train a Trebuchet', true);
          for (const p of py) {
            w.reveal(p.x + 1, p.y + 1, 4);
            p.b.seen = true;
            ping(w, p.x + 1, p.y + 1);
          }
        }
        if (own(w, 0, u => u.def.role === 'siege').length) done(w, 'eng');
        const alive = py.filter(p => !p.b.dead).length;
        if (w.tick % 20 === 0) w.players[1].gold += alive * 0.5 * d.wave;
        if (3 - alive > n0) {
          n0 = 3 - alive;
          const o = O(w, 'pyre');
          if (o) o.text = `Destroy the great pyres (${n0}/3)`;
          const f = py.find(p => p.b.dead && !p.done);
          f.done = 1;
          if (alive) {
            say(
              w,
              SKARN,
              n0 === 1
                ? 'You put out a candle, little captain. I will bring you the fire.'
                : 'Enough. Burn them out. All of them.',
            );
            raid(
              w,
              1,
              54,
              20,
              scale({ melee: 3 + n0 * 2, cav: 1 + n0, caster: n0 }, d.wave),
              f.x + 1,
              f.y + 3,
            ).forEach(u => {
              u.queue.push({ t: 'amove', x: 16, y: 60, gx: 16, gy: 60 });
              u.guard = 1;
            });
          } else {
            done(w, 'pyre');
            say(w, ROWAN, 'The Downs are dark. Now they have only the throne.');
            w.finish(true, 'All three pyres are out.');
          }
        }
      };
      w.testPlan = { ai: { first: 300, wave: 14, every: 70, max: 40, workers: 18 }, pyres: py };
      return w;
    },
  },
  {
    id: 'throne',
    name: 'The Cinder Throne',
    place: 'Ashfall Caldera',
    time: '18 min',
    brief: [
      'The host is broken into pieces, but its heart is still beating. Warlord Skarn has pulled everything he has left into the caldera.',
      'Bring the whole strength of the March. Break the throne, and break Skarn with it.',
    ],
    tips: [
      'Expect early attacks. Tower your approaches before you expand.',
      'The throne hurls magma. Spread out, or bring trebuchets.',
      'Your hero can be trained again at the Sanctum if he falls.',
    ],
    make(d) {
      const n = 80,
        m = new GameMap(n, 'ash', 71);
      m.noiseForest(0.6).border(3);
      m.path(
        [
          [80, 44],
          [62, 40],
          [44, 24],
          [38, 0],
        ],
        2.4,
        T.WATER,
      );
      m.rocks(30, 30, 4).rocks(52, 54, 4).rocks(20, 40, 3).rocks(40, 60, 3);
      m.open(15, 65, 11).open(64, 16, 13).open(40, 40, 6);
      for (const p of [
        [
          [15, 65],
          [40, 40],
          [64, 16],
        ],
        [
          [15, 65],
          [14, 34],
          [24, 12],
          [50, 10],
          [64, 16],
        ],
        [
          [15, 65],
          [46, 68],
          [68, 52],
          [70, 30],
          [64, 16],
        ],
      ])
        m.path(p, 1.7, T.DIRT);
      m.disc(51, 29, 3.6, T.SAND).disc(39, 10, 3.6, T.SAND).disc(68, 42, 3.6, T.SAND);
      m.disc(66, 13, 4.5, T.PAVE);
      m.mine(5, 57, 7000).mine(22, 71, 5000).mine(55, 7, 14000).mine(70, 22, 9000);
      m.open(12, 38, 6).mine(9, 38, 5000);
      m.open(44, 70, 6).mine(43, 71, 5000);
      m.forest(5, 72, 4.5).forest(26, 60, 4).forest(8, 48, 4).forest(75, 8, 4).forest(54, 20, 3);
      const w = mkWorld(m, 71, { gold: 700, wood: 600 }, { gold: 800, wood: 600 }, d);
      w.start = [15, 65];
      base(w, 0, 15, 65, 9, [
        ['barracks', 4, -7],
        ['farm', -7, -6],
        ['farm', -7, -3],
        ['smithy', -2, -9],
      ]);
      squad(w, 0, 21, 58, { hero: 1, melee: 5, ranged: 4, caster: 1 });
      base(w, 1, 58, 14, 10, [
        ['barracks', -6, 4],
        ['barracks', 3, 5],
        ['farm', -8, -2],
        ['farm', -7, -5],
        ['farm', 8, 5],
        ['smithy', 8, 8],
        ['tower', -4, 10],
        ['tower', -10, 2],
        ['tower', 12, 12],
        ['sanctum', 0, 9],
      ]);
      const th = w.addBuilding('c_throne', 1, 65, 10);
      squad(w, 1, 68, 16, scale({ melee: 5, ranged: 4, caster: 2 }, d.wave)).forEach(u => (u.guard = 1));
      const L = AI_LEVELS[d.ai];
      new AI(w, 1, {
        ...L,
        first: 260 * d.slow,
        wave: Math.round(6 * d.wave),
        grow: d.wave > 1 ? 4 : 3,
        max: Math.round(26 * d.wave),
        mass: 0,
        armyCap: Math.round(34 * d.wave),
        every: 100 * d.slow,
        hero: false,
      });
      let st = 0,
        sk = null;
      w.script = () => {
        if (lostAll(w)) return w.finish(false, 'The last army of the March is gone.');
        if (st === 0 && at(w, 1)) {
          st = 1;
          say(w, SKARN, 'You walked a long way to die somewhere warm.');
          obj(w, 'throne', 'Destroy the Cinder Throne in the far corner');
          w.reveal(67, 12, 5);
          th.seen = true;
          ping(w, 67, 12);
        }
        if (st === 1 && at(w, 20)) {
          st = 2;
          say(w, EDDA, 'Three roads in, and they know all of them. Dig in first, Captain. Then we end it.');
        }
        if (!sk && (th.dead || th.hp < th.maxhp * 0.55)) {
          sk = squad(w, 1, 67, 16, { hero: 1 })[0];
          sk.maxhp = sk.hp = Math.round(1000 * (d.wave + 0.2));
          sk.rank = 1;
          sk.mana = 100;
          sk.guard = 1;
          squad(w, 1, 65, 17, scale({ melee: 4, cav: 3 }, d.wave)).forEach(u => (u.guard = 1));
          obj(w, 'skarn', 'Defeat Warlord Skarn');
          say(w, SKARN, 'ENOUGH! I will put you out myself!');
          ping(w, 67, 16);
        }
        if (sk && sk.dead) done(w, 'skarn');
        if (th.dead) done(w, 'throne');
        if (th.dead && sk && sk.dead) {
          say(w, ROWAN, 'It is only ash now. Let it cool.');
          w.finish(true, 'The Cinder Throne is broken. The March is safe.');
        }
      };
      w.testPlan = { ai: { first: 420, wave: 24, every: 80, grow: 3, max: 50, workers: 22 } };
      return w;
    },
  },
];

export const CAMPAIGNS = [
  {
    id: 'march',
    name: 'The March',
    tag: 'Captain Rowan and the war for the border road.',
    side: 'You command the March.',
    missions: MARCH_MISSIONS,
    win: 'The fire is out',
    epilogue:
      'The border road is open again. Grain carts first, then families, then someone with paint for the mill. Captain Rowan is seen, on most mornings, helping with the paint.',
  },
  {
    id: 'ember',
    name: 'The Last Ember',
    tag: 'After the throne falls, the Cinderborn carry what is left of their fire north.',
    side: 'You command the Cinderborn. Best played after The March, but open from the start.',
    missions: EMBER_MISSIONS,
    win: 'The hearth is lit',
    epilogue:
      'The last ember went into the old hearth just before dawn. Nobody cheered. Someone put a pot on. Down the valley, Captain Rowan turned the column around, and told them the road was clear.',
  },
];
export const MISSIONS = CAMPAIGNS.flatMap(c => c.missions);

export function makeSkirmish({ map = 'fords', faction = 'm', level = 'normal', seed = 1 }) {
  const { map: m, starts } = skirmishMap(map, seed),
    foe = faction === 'm' ? 'c' : 'm',
    w = new World({
      map: m,
      seed,
      players: [
        { faction, color: 0 },
        { faction: foe, color: 1 },
      ],
    });
  w.decor = [];
  // The enemy corner varies, so scouting matters a little.
  const s = seed % 2 ? starts : [starts[1], starts[0]];
  s.forEach(([x, y], p) => base(w, p, x, y, 5));
  w.start = s[0];
  new AI(w, 1, AI_LEVELS[level]);
  w.script = () => {
    if (!w.objectives.length) obj(w, 'win', 'Destroy every enemy building');
    if (lostAll(w)) return w.finish(false, 'Your last building has fallen.');
    const e = w.blds.filter(b => b.owner === 1);
    if (!e.length) {
      done(w, 'win');
      return w.finish(true, 'The enemy has been wiped out.');
    }
    if (e.length <= 2)
      for (const b of e)
        if (!b.seen) {
          b.seen = true;
          w.reveal(b.x, b.y, 3);
          ping(w, b.x, b.y);
        }
  };
  return w;
}
