// The Last Ember: the Cinderborn after the fall of the throne.
import { GameMap, T, TREE_WOOD } from './map.js';
import { AI, AI_LEVELS } from './ai.js';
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

const VESSA = 'Ashmother Vessa',
  OGG = 'Old Ogg',
  KRELL = 'Krell Houndcaller',
  ROWAN = 'Captain Rowan',
  CORVANE = 'Marshal Corvane',
  SCOUT = 'Scout';
const EMBER = { faction: 'c', color: 1, hero: 'c_vessa' },
  MARCH = { faction: 'm', color: 0 },
  FRIEND = { faction: 'c', color: 2 };
const near = (us, x, y, r) => us.some(u => Math.hypot(u.x - x, u.y - y) < r);
const lead = w => w.units.find(u => u.owner === 0 && u.type === 'c_vessa');
// Fire pits heal the Cinderborn the way wayshrines heal the March.
const pits = w => {
  if (w.tick % 20 === 0)
    for (const s of w.decor)
      if (s.kind === 'pit')
        for (const u of w.units)
          if (u.owner !== 1 && u.hp < u.maxhp && Math.hypot(u.x - s.x, u.y - s.y) < 3.2) {
            u.hp = Math.min(u.maxhp, u.hp + (u.def.role === 'cart' ? 12 : 7));
            w.emit('heal', { x: u.x, y: u.y });
          }
};
const rescue = (w, list) => {
  for (const r of list)
    if (!r.f && near(own(w, 0), r.x, r.y, 5)) {
      r.f = true;
      convert(w, r.us);
      say(w, r.who, r.t);
      return r;
    }
  return null;
};

export const EMBER_MISSIONS = [
  {
    id: 'cold',
    name: 'Cold Ashes',
    place: 'The high snowfields',
    time: '8 min',
    brief: [
      'The throne is broken, and with it the fire that kept an entire people warm. Those who lived are scattered across the snow, and the March is hunting them.',
      'Vessa carries the last ember. She needs a place to set it down. There is a hollow in these hills with gold under it. Reach it, dig in, and drive off the watchers.',
    ],
    tips: [
      'You start with no base. Settle quickly: workers earn nothing while walking.',
      'Vessa fights at range. Keep raiders in front of her.',
      'Q calls three hounds that burn out after 25 seconds. Use them to soak the first hits.',
    ],
    make(d) {
      const n = 60,
        m = new GameMap(n, 'snow', 101);
      m.noiseForest(0.5).border(3);
      m.path(
        [
          [36, 0],
          [40, 14],
          [54, 24],
          [60, 30],
        ],
        2,
        T.WATER,
      );
      m.rocks(17, 38, 3).rocks(37, 48, 3).rocks(34, 24, 2.5);
      m.open(7, 52, 4).open(25, 36, 9).open(45, 44, 6.5).open(23, 12, 6.5).open(9, 32, 3.5).open(24, 53, 3.5);
      m.path(
        [
          [7, 52],
          [17, 46],
          [25, 36],
        ],
        1.6,
        T.DIRT,
      )
        .path(
          [
            [25, 36],
            [45, 44],
          ],
          1.5,
          T.DIRT,
        )
        .path(
          [
            [25, 36],
            [23, 12],
          ],
          1.5,
          T.DIRT,
        )
        .path(
          [
            [25, 36],
            [9, 32],
          ],
          1.1,
          T.GRASS,
        )
        .path(
          [
            [17, 46],
            [24, 53],
          ],
          1.1,
          T.GRASS,
        );
      m.mine(28, 27, 7000).mine(15, 30, 3500);
      m.forest(32, 44, 2.5).forest(15, 39, 2.5);
      const w = mkWorld(m, 101, { ...EMBER, gold: 450, wood: 350, allowed: EARLY }, MARCH, d, FRIEND);
      w.start = [8, 51];
      w.players[0].bonusCap = 20;
      squad(w, 0, 8, 51, { hero: 1, melee: 3 });
      squad(w, 0, 6, 53, { worker: 5 });
      lead(w).mana = 100;
      const camps = [
        [45, 44, 'south'],
        [23, 12, 'north'],
      ].map(([x, y, nm], i) => {
        const b = [
          w.addBuilding('m_tower', 1, x - 1, y - 1),
          w.addBuilding('m_farm', 1, x + 2, y - 3),
          w.addBuilding(i ? 'm_camp' : 'm_barracks', 1, x - 4, y + 1),
        ];
        squad(w, 1, x - (i ? 0 : 3), y + (i ? 3 : -2), scale({ melee: 3, ranged: 2 }, d.wave));
        return { x, y, nm, b };
      });
      squad(w, 1, 18, 45, scale({ melee: 2 }, d.wave));
      squad(w, 1, 25, 37, scale({ melee: 2, ranged: 1 }, d.wave));
      const lost = [
        {
          x: 9,
          y: 32,
          us: squad(w, 2, 9, 32, { ranged: 3 }),
          who: 'Krell Houndcaller',
          t: 'Ashmother! We saw your light on the snow. We thought it was the March, come to finish it.',
        },
        {
          x: 24,
          y: 53,
          us: squad(w, 2, 24, 53, { worker: 2, melee: 2 }),
          who: OGG,
          t: 'Old Ogg is still breathing, thank you for asking. Point me at something to dig.',
        },
      ];
      let st = 0,
        k = 0,
        nr = 1e9;
      w.script = () => {
        const v = lead(w),
          hall = w.blds.some(b => b.owner === 0 && b.def.role === 'hall'),
          wk = own(w, 0, u => u.def.role === 'worker').length;
        if (st < 2 && !v) return w.finish(false, 'Vessa has fallen, and the ember with her.');
        if (st < 2 && !hall && !wk) return w.finish(false, 'There is nobody left to build a home.');
        if (st >= 2 && lostAll(w)) return w.finish(false, 'The hollow has gone dark.');
        if (st === 0 && at(w, 1)) {
          st = 1;
          say(w, VESSA, 'It is small, but it is warm. Stay close to me and walk where I walk.');
          obj(w, 'go', 'Lead Vessa to the hollow, east along the track');
          obj(w, 'lost', 'Find the scattered survivors (0/2)', true);
          w.reveal(27, 34, 5);
          ping(w, 25, 36);
        }
        if (rescue(w, lost)) {
          const c = lost.filter(r => r.f).length,
            o = O(w, 'lost');
          if (o) {
            o.text = `Find the scattered survivors (${c}/2)`;
            if (c === 2) done(w, 'lost');
          }
        }
        if (st === 1 && Math.hypot(v.x - 25, v.y - 36) < 6 && !O(w, 'hold')) {
          done(w, 'go');
          obj(w, 'hold', 'Build a Cinder Hold: select a thrall, press B then H');
          say(w, VESSA, 'Here. Gold in the rock, trees for the fires. We stop running here.');
        }
        if (st === 1 && has(w, 0, 'hall')) {
          st = 2;
          done(w, 'go');
          if (!O(w, 'hold')) obj(w, 'hold', 'Build a Cinder Hold');
          done(w, 'hold');
          w.players[0].gold += 250;
          w.players[0].wood += 200;
          w.players[0].bonusCap = 10;
          nr = w.time + 100 * d.slow;
          say(w, OGG, 'We carried what we could. Nails, mostly. And someone brought a door.');
          obj(w, 'camp', 'Burn the March watch posts (0/2)');
          for (const c of camps) {
            w.reveal(c.x, c.y, 4);
            ping(w, c.x, c.y);
          }
        }
        const down = camps.filter(c => c.b.every(b => b.dead)).length,
          o = O(w, 'camp');
        if (o && !o.done) o.text = `Burn the March watch posts (${down}/2)`;
        if (at(w, nr) && down < 2) {
          nr = w.time + 85 * d.slow;
          k++;
          const c = camps.filter(c => c.b.some(b => !b.dead))[k % (2 - down)] || camps[0];
          raid(
            w,
            1,
            c.x,
            c.y + 4,
            scale({ melee: 2 + Math.min(k, 5) * 0.5, ranged: 1 + Math.min(k, 5) * 0.4 }, d.wave),
            25,
            36,
          );
          if (k === 1) say(w, KRELL, 'Boots on the snow. They have seen our smoke.');
        }
        if (down === 2) {
          done(w, 'camp');
          say(
            w,
            VESSA,
            'Quiet, at last. But a hollow is not a hearth. The ember will not last the winter here.',
          );
          w.finish(true, 'The hollow is safe, for now.');
        }
      };
      w.testPlan = {
        ai: { plan: ['farm', 'barracks', 'farm', 'camp', 'barracks'], first: 200, wave: 10 },
        tick() {
          if (w.tick % 40 || w.players[0].ai || w.blds.some(b => b.owner === 0)) return;
          const a = own(w, 0, u => u.def.role !== 'worker').map(u => u.id),
            ws = own(w, 0, u => u.def.role === 'worker').map(u => u.id);
          w.order(a, { t: 'amove', x: 25, y: 36 });
          if (
            near(
              own(w, 0, u => u.def.role !== 'worker'),
              25,
              36,
              3,
            )
          )
            w.order(ws, { t: 'build', type: 'c_hall', x: 22, y: 34 });
        },
      };
      w.testLose = () => w.killUnit(lead(w));
      return w;
    },
  },
  {
    id: 'cart',
    name: 'The Ember Cart',
    place: 'Whitepass',
    time: '7 min',
    brief: [
      'The Old Hearth lies beyond Whitepass. The ember is failing, so it rides in an iron cart, banked in coals, and everyone walks beside it.',
      'The cart rolls on by itself while your warriors are near and no enemy is close. If the cart breaks, the fire dies.',
    ],
    tips: [
      'Scout ahead of the cart. Ambushes are easier to break before it arrives.',
      'The cart stops if you leave it, so you choose when it moves.',
      'Fire pits heal warriors and the cart. Rest there.',
      'Captives are held off the road. Free them and they fight for you.',
    ],
    make(d) {
      const n = 68,
        m = new GameMap(n, 'snow', 113),
        way = [
          [7, 60],
          [18, 58],
          [27, 50],
          [24, 38],
          [12, 30],
          [16, 17],
          [30, 12],
          [40, 22],
          [44, 36],
          [56, 38],
          [60, 24],
          [59, 9],
        ];
      for (let i = 0; i < n * n; i++) m.tree[i] = TREE_WOOD;
      m.rocks(36, 56, 5).rocks(34, 32, 4).rocks(52, 28, 3.5).rocks(6, 44, 4).rocks(48, 10, 4);
      m.disc(52, 52, 5, T.WATER, 1.5);
      for (const [x, y] of way) m.open(x, y, 4.6);
      for (const [x, y, r] of [
        [40, 50, 4],
        [27, 25, 3.5],
        [30, 4, 3.4],
      ])
        m.open(x, y, r);
      m.path(way, 2.1, T.DIRT, 0.8)
        .path(
          [
            [27, 50],
            [40, 50],
          ],
          1.3,
          T.GRASS,
        )
        .path(
          [
            [16, 17],
            [27, 25],
          ],
          1.3,
          T.GRASS,
        )
        .path(
          [
            [30, 12],
            [30, 4],
          ],
          1.3,
          T.GRASS,
        );
      m.disc(59, 9, 3.4, T.PAVE);
      const w = mkWorld(m, 113, { ...EMBER, allowed: [] }, MARCH, d, FRIEND, [
        { faction: 'c', team: 0, color: 1 },
      ]);
      w.start = [8, 60];
      w.players[0].bonusCap = 70;
      w.players[3].takes = d.takes;
      w.way2 = way;
      squad(w, 0, 10, 60, { hero: 1, melee: 5, ranged: 3, cav: 2 });
      const v = lead(w);
      v.mana = 100;
      const cart = w.addUnit('c_cart', 3, 6, 60);
      const g = (x, y, l) => squad(w, 1, x, y, scale(l, d.wave));
      g(26, 50, { melee: 3, ranged: 2 });
      g(24, 37, { melee: 3, ranged: 2 });
      g(40, 50, { melee: 3 });
      g(13, 29, { cav: 3 });
      g(17, 17, { melee: 3, ranged: 3, caster: 1 });
      g(27, 24, { melee: 3, ranged: 1 });
      g(30, 5, { ranged: 3 });
      g(40, 22, { melee: 4, ranged: 2 });
      g(45, 36, { ranged: 4, cav: 1 });
      g(57, 37, { melee: 5, ranged: 3, caster: 1 });
      g(59, 12, { melee: 5, ranged: 3, cav: 2, caster: 1 });
      w.addBuilding('m_tower', 1, 38, 25);
      w.addBuilding('m_tower', 1, 55, 9);
      const held = [
        {
          x: 42,
          y: 51,
          us: squad(w, 2, 42, 51, { melee: 4 }),
          who: KRELL,
          t: 'Chains off. Good. Which way is the shouting?',
        },
        {
          x: 28,
          y: 26,
          us: squad(w, 2, 28, 26, { caster: 2 }),
          who: 'Hexer',
          t: 'They took our staves. We made new ones. We had a lot of time.',
        },
        {
          x: 30,
          y: 3,
          us: squad(w, 2, 30, 3, { cav: 3 }),
          who: OGG,
          t: 'They had the hounds in cages. Cages! Go on, girls, show them.',
        },
      ];
      w.decor.push(
        { kind: 'pit', x: 21, y: 41 },
        { kind: 'pit', x: 19, y: 14 },
        { kind: 'pit', x: 47, y: 38 },
      );
      let st = 0,
        leg = 1;
      const amb = [
        [
          4,
          [
            [8, 24],
            [18, 34],
          ],
          { cav: 2, melee: 2 },
        ],
        [
          7,
          [
            [36, 13],
            [44, 28],
          ],
          { melee: 3, ranged: 2 },
        ],
        [
          10,
          [
            [60, 32],
            [60, 16],
          ],
          { cav: 3, melee: 2 },
        ],
      ];
      w.script = () => {
        if (cart.dead) return w.finish(false, 'The cart is broken and the ember is out.');
        if (v.dead) return w.finish(false, 'Vessa has fallen. Nobody else can tend the ember.');
        pits(w);
        if (st === 0 && at(w, 1)) {
          st = 1;
          say(w, OGG, 'She rolls if you walk with her and stops if you wander off. Like my late wife.');
          obj(w, 'cart', 'Bring the Ember Cart through Whitepass (0%)');
          obj(w, 'live', 'Vessa must survive');
          obj(w, 'free', 'Free the captives (0/3)', true);
        }
        if (rescue(w, held)) {
          const c = held.filter(r => r.f).length,
            o = O(w, 'free');
          if (o) {
            o.text = `Free the captives (${c}/3)`;
            if (c === 3) done(w, 'free');
          }
        }
        while (leg < way.length && Math.hypot(cart.x - way[leg][0], cart.y - way[leg][1]) < 1.6) {
          leg++;
          for (const a of amb)
            if (a[0] === leg) {
              for (const p of a[1]) raid(w, 1, p[0], p[1], scale(a[2], d.wave * 0.8), cart.x, cart.y);
              say(w, SCOUT, 'Now! Take the cart!');
              ping(w, cart.x, cart.y);
            }
        }
        if (leg >= way.length) {
          if (!w.units.some(u => u.owner === 1 && Math.hypot(u.x - 59, u.y - 9) < 9)) {
            done(w, 'cart');
            done(w, 'live');
            say(w, VESSA, 'Still burning. Do you feel it? Still burning.');
            w.finish(true, 'The ember is through the pass.');
          }
          return;
        }
        const friend = near(own(w, 0), cart.x, cart.y, 5),
          foe =
            w.units.some(u => u.owner === 1 && Math.hypot(u.x - cart.x, u.y - cart.y) < 6.5) ||
            w.blds.some(b => b.owner === 1 && b.def.dmg && Math.hypot(b.x - cart.x, b.y - cart.y) < 9.5),
          go = friend && !foe && at(w, 6);
        if (go && (!cart.order || cart.leg !== leg)) {
          cart.leg = leg;
          w.order([cart.id], { t: 'move', x: way[leg][0], y: way[leg][1] });
        }
        if (!go && cart.order) w.order([cart.id], { t: 'stop' });
        w.status = at(w, 6)
          ? foe
            ? 'Cart halted: enemies near'
            : friend
              ? 'The cart is rolling'
              : 'Cart halted: nobody beside it'
          : null;
        const o = O(w, 'cart'),
          pc = Math.round(((leg - 1) / (way.length - 1)) * 100);
        if (o) o.text = `Bring the Ember Cart through Whitepass (${pc}%)`;
      };
      w.testPlan = {
        guide: () => {
          const e = w.units
            .filter(u => u.owner === 1)
            .map(u => [u, Math.hypot(u.x - cart.x, u.y - cart.y)])
            .sort((a, b) => a[1] - b[1])[0];
          if (e && e[1] < 11) return [e[0].x, e[0].y];
          const t = w.blds.find(b => b.owner === 1 && Math.hypot(b.x - cart.x, b.y - cart.y) < 11);
          return t ? [t.x, t.y] : [cart.x, cart.y];
        },
      };
      w.testLose = () => w.killUnit(cart);
      return w;
    },
  },
  {
    id: 'raze',
    name: 'Lean Winter',
    place: 'The Corran farmlands',
    time: '9 min',
    brief: [
      'Marshal Corvane has called up a levy to follow you north. An army that size marches on bread, and the bread is here.',
      'Eight granaries in four villages. Burn them all before the levy musters. Do not fight the castle; you will lose.',
    ],
    tips: [
      'Cinderhounds are quick enough to burn a village and leave before the knights arrive.',
      'Every granary pays you in plunder.',
      'Each fire brings riders from the castle. Strike two villages at once.',
    ],
    make(d) {
      const n = 76,
        m = new GameMap(n, 'green', 127);
      m.noiseForest(0.58).border(3);
      m.path(
        [
          [0, 26],
          [16, 30],
          [30, 20],
          [34, 0],
        ],
        2,
        T.WATER,
      );
      m.open(64, 60, 10).open(12, 12, 9);
      const vil = [
        [40, 62, 'Millbrook'],
        [62, 30, 'Easterly'],
        [38, 38, 'Corran Cross'],
        [14, 50, 'Lower Fold'],
      ];
      for (const [x, y] of vil) m.open(x, y, 6.5);
      m.path(
        [
          [64, 60],
          [40, 62],
          [14, 50],
        ],
        1.6,
        T.DIRT,
      )
        .path(
          [
            [64, 60],
            [62, 30],
          ],
          1.6,
          T.DIRT,
        )
        .path(
          [
            [64, 60],
            [38, 38],
            [12, 12],
          ],
          1.7,
          T.DIRT,
        )
        .path(
          [
            [62, 30],
            [38, 38],
            [14, 50],
          ],
          1.5,
          T.DIRT,
        )
        .path(
          [
            [14, 50],
            [12, 12],
          ],
          1.5,
          T.DIRT,
        );
      m.disc(23, 25, 3.6, T.SAND).disc(13, 29, 3.4, T.SAND);
      m.mine(68, 50, 7000).mine(56, 67, 4000).mine(48, 24, 3500);
      m.forest(64, 72, 3.5).forest(57, 53, 3);
      const w = mkWorld(
        m,
        127,
        { ...EMBER, gold: 500, wood: 400, allowed: [...MID, 'cav'] },
        MARCH,
        d,
        FRIEND,
      );
      w.start = [64, 60];
      base(w, 0, 64, 60, 8, [
        ['barracks', -8, -3],
        ['farm', 4, 5],
        ['farm', 6, 2],
        ['smithy', -3, -8],
      ]);
      squad(w, 0, 57, 57, { hero: 1, melee: 3, cav: 4 });
      base(w, 1, 12, 12, 4, [
        ['barracks', 5, -4],
        ['barracks', -4, 5],
        ['tower', 4, 4],
        ['tower', 7, 0],
        ['tower', 0, 7],
        ['tower', -5, -6],
      ]);
      squad(w, 1, 17, 17, scale({ melee: 8, ranged: 6, cav: 4, caster: 2 }, d.wave)).forEach(
        u => (u.guard = 1),
      );
      const gran = [];
      vil.forEach(([x, y, nm], i) => {
        for (const [a, b] of [
          [-3, -2],
          [2, 1],
        ])
          gran.push({ b: w.addBuilding('m_farm', 1, x + a, y + b), nm, x, y });
        w.addBuilding('m_camp', 1, x - 3, y + 3);
        if (i > 0) w.addBuilding('m_tower', 1, x + 1, y - 4);
        const ws = squad(w, 1, x, y, { worker: 3 });
        for (const u of ws) {
          const t = w.nearTree(u, w.nav.cell(x, y), 14);
          if (t >= 0) w.order([u.id], { t: 'gather', res: 'wood', i: t });
        }
        squad(
          w,
          1,
          x,
          y - 1,
          scale(
            [
              { melee: 2, ranged: 1 },
              { melee: 3, ranged: 2 },
              { melee: 4, ranged: 2 },
              { melee: 3, ranged: 3 },
            ][i],
            d.wave,
          ),
        );
      });
      const END = Math.round(690 * (d.wave > 1 ? 0.9 : d.wave < 1 ? 1.2 : 1));
      w.countdown = { text: 'The levy musters in', t: END };
      let st = 0,
        n0 = 0,
        nr = 150 * d.slow,
        k = 0;
      w.script = () => {
        if (lostAll(w)) return w.finish(false, 'The camp is lost.');
        if (at(w, END)) return w.finish(false, 'The levy has been fed, and it is marching.');
        if (st === 0 && at(w, 1)) {
          st = 1;
          say(
            w,
            VESSA,
            'I do not like it either. Burn the grain, leave the people. We only need them to be late.',
          );
          obj(w, 'gran', 'Burn the granaries (0/8)');
          obj(w, 'hall', 'Break the March Hall in the castle', true);
          for (const [x, y] of vil) {
            w.reveal(x, y, 4);
            ping(w, x, y);
          }
          for (const g of gran) g.b.seen = true;
        }
        const dead = gran.filter(g => g.b.dead);
        if (dead.length > n0) {
          const f = dead.find(g => !g.done);
          for (const g of dead)
            if (!g.done) {
              g.done = true;
              w.players[0].gold += 60;
              w.players[0].wood += 60;
            }
          n0 = dead.length;
          const o = O(w, 'gran');
          if (o) o.text = `Burn the granaries (${n0}/8)`;
          if (n0 === 1)
            say(w, CORVANE, 'Smoke at ' + f.nm + '. Riders out. I want to know who is that hungry.');
          if (n0 === 5) say(w, KRELL, 'Over half gone! The hounds are getting fat.');
          if (n0 < 8 && has(w, 1, 'hall'))
            raid(w, 1, 16, 18, scale({ cav: 1 + n0 * 0.5, ranged: n0 > 3 ? 2 : 0 }, d.wave), f.x, f.y);
        }
        if (!has(w, 1, 'hall') && done(w, 'hall'))
          say(w, CORVANE, 'My own hall. Very well. I will remember that, up in the snow.');
        if (at(w, nr)) {
          nr = w.time + 90 * d.slow;
          k++;
          raid(
            w,
            1,
            38,
            34,
            scale({ melee: 1 + k * 0.7, ranged: 1 + k * 0.5, cav: k > 2 ? 1 : 0 }, d.wave),
            62,
            58,
          );
        }
        if (n0 === 8) {
          done(w, 'gran');
          say(w, VESSA, 'Enough. North, before they count the cost.');
          w.finish(true, 'The levy will march hungry, and late.');
        }
      };
      w.testPlan = {
        ai: {
          plan: ['farm', 'farm', 'camp', 'barracks', 'farm'],
          first: 60,
          wave: 8,
          every: 25,
          grow: 1,
          workers: 16,
          retreat: 0.15,
          comp: { melee: 3, ranged: 3, cav: 4 },
        },
        target: f =>
          gran
            .filter(g => !g.b.dead)
            .map(g => g.b)
            .sort((a, b) => Math.hypot(a.x - f.x, a.y - f.y) - Math.hypot(b.x - f.x, b.y - f.y))[0],
      };
      return w;
    },
  },
  {
    id: 'hearths',
    name: 'Three Hearths',
    place: 'The Kindling Grounds',
    time: '9 min',
    brief: [
      'The first Cinderborn lit three hearths on this ground. Wake them and their heat will carry the ember the rest of the way.',
      'Corvane knows it too. His sappers mean to drown the stones for good. Hold more hearths than he does, for long enough.',
    ],
    tips: [
      'Stand near a hearth with no enemy beside you to claim it.',
      'Each hearth you hold adds to your heat every second. The March race you to 900.',
      'Two hearths held well beat three held badly. Towers count.',
    ],
    make(d) {
      const n = 74,
        m = new GameMap(n, 'ash', 139);
      m.noiseForest(0.62).border(3);
      m.rocks(27, 28, 3).rocks(47, 46, 3).rocks(26, 48, 2.5).rocks(48, 26, 2.5);
      m.disc(8, 26, 4, T.WATER).disc(66, 48, 4, T.WATER);
      const hs = [
        [37, 37, 'middle'],
        [17, 20, 'north'],
        [57, 54, 'south'],
      ];
      m.open(13, 61, 10).open(61, 13, 10);
      for (const [x, y] of hs) m.open(x, y, 6.5);
      m.path(
        [
          [13, 61],
          [37, 37],
          [61, 13],
        ],
        1.7,
        T.DIRT,
      )
        .path(
          [
            [13, 61],
            [13, 40],
            [17, 20],
            [38, 14],
            [61, 13],
          ],
          1.6,
          T.DIRT,
        )
        .path(
          [
            [13, 61],
            [36, 60],
            [57, 54],
            [60, 34],
            [61, 13],
          ],
          1.6,
          T.DIRT,
        );
      for (const [x, y] of hs) m.disc(x, y, 3.2, T.PAVE);
      m.mine(4, 54, 7000).mine(20, 67, 4000).mine(67, 17, 9000).mine(51, 4, 5000).mine(29, 66, 3000);
      m.forest(5, 68, 4).forest(23, 57, 3).forest(69, 6, 4).forest(51, 17, 3);
      const w = mkWorld(
        m,
        139,
        { ...EMBER, gold: 600, wood: 500 },
        { ...MARCH, gold: 500, wood: 400 },
        d,
        FRIEND,
      );
      w.start = [13, 61];
      base(w, 0, 13, 61, 9, [
        ['barracks', 4, -7],
        ['farm', -6, -6],
        ['farm', -8, -2],
        ['smithy', -2, -9],
      ]);
      squad(w, 0, 19, 55, { hero: 1, melee: 4, ranged: 3, cav: 2 });
      base(w, 1, 61, 13, 9, [
        ['barracks', -7, 3],
        ['farm', 4, 6],
        ['farm', 8, -1],
        ['farm', -7, -5],
        ['smithy', 3, -8],
        ['tower', -6, 7],
        ['tower', -10, 0],
      ]);
      squad(w, 1, 55, 19, { melee: 4, ranged: 3 });
      const H = hs.map(([x, y, nm]) => {
          const h = { kind: 'hearth', x, y, nm, owner: -1, side: -1, cap: 0 };
          w.decor.push(h);
          return h;
        }),
        GOAL = 900,
        sc = [0, 0],
        L = AI_LEVELS[d.ai];
      const ai = new AI(w, 1, {
          ...L,
          first: 90 * d.slow,
          wave: Math.round(5 * d.wave),
          grow: 2,
          max: Math.round(16 * d.wave),
          mass: 0,
          armyCap: Math.round(24 * d.wave),
          every: 75 * d.slow,
          hero: false,
        }),
        t0 = ai.target.bind(ai);
      ai.target = f =>
        H.filter(h => h.owner !== 1).sort(
          (a, b) => Math.hypot(a.x - f.x, a.y - f.y) - Math.hypot(b.x - f.x, b.y - f.y),
        )[0] || t0(f);
      let st = 0,
        warn = false,
        half = false;
      w.script = () => {
        if (lostAll(w)) return w.finish(false, 'The Kindling Grounds belong to the March.');
        if (st === 0 && at(w, 1)) {
          st = 1;
          say(
            w,
            VESSA,
            'Three stones. My grandmother could name everyone who ever sat beside them. Wake them up.',
          );
          obj(w, 'heat', 'Hold the hearths until you gather 900 heat');
          obj(w, 'all', 'Hold all three hearths at once', true);
          for (const h of H) {
            w.reveal(h.x, h.y, 4);
            ping(w, h.x, h.y);
          }
        }
        for (const h of H) {
          const by = o =>
              w.units.some(u => u.owner === o && !u.def.civil && Math.hypot(u.x - h.x, u.y - h.y) < 3.6),
            a = by(0),
            b = by(1),
            s = a && !b ? 0 : b && !a ? 1 : -1;
          if (s < 0 || s === h.owner) {
            if (!(a && b)) h.cap = Math.max(0, h.cap - 0.1);
          } else {
            if (h.side !== s) {
              h.side = s;
              h.cap = 0;
            }
            h.cap += h.owner < 0 ? 0.125 : 0.083;
            if (h.cap >= 1) {
              h.owner = s;
              h.cap = 0;
              w.emit('hearth', { x: h.x, y: h.y, owner: s });
              ping(w, h.x, h.y);
            }
          }
          if (h.owner >= 0) sc[h.owner] += 0.5;
        }
        const c = [0, 1].map(o => H.filter(h => h.owner === o).length);
        if (st) w.status = `Heat ${Math.floor(sc[0])}  ·  March ${Math.floor(sc[1])}  ·  first to ${GOAL}`;
        if (c[0] === 3) done(w, 'all');
        if (!warn && sc[1] > GOAL * 0.6) {
          warn = true;
          say(w, OGG, 'They are drowning the stones, Ashmother. We need those hearths back.');
        }
        if (!half && sc[0] > GOAL * 0.5) {
          half = true;
          say(
            w,
            CORVANE,
            'Everything we have, onto those stones. If they wake, we will be fighting this war for another century.',
          );
          raid(w, 1, 54, 20, scale({ melee: 4, cav: 3, ranged: 2 }, d.wave), 37, 37).forEach(
            u => (u.guard = 1),
          );
        }
        if (sc[1] >= GOAL) return w.finish(false, 'The hearths are drowned.');
        if (sc[0] >= GOAL) {
          done(w, 'heat');
          say(w, VESSA, 'Warm hands. When did we last have warm hands?');
          w.finish(true, 'The three hearths are burning again.');
        }
      };
      w.testPlan = {
        ai: { first: 40, wave: 7, every: 40, grow: 2, workers: 18, retreat: 0.1 },
        target: () =>
          H.filter(h => h.owner !== 0).sort(
            (a, b) => Math.hypot(a.x - 13, a.y - 61) - Math.hypot(b.x - 13, b.y - 61),
          )[0] || H[0],
      };
      return w;
    },
  },
  {
    id: 'spire',
    name: 'The Sunspire',
    place: 'The Old Hearth',
    time: '15 min',
    brief: [
      'The Old Hearth is here. Marshal Corvane has built the Sunspire on top of it, and it burns anything that gathers beneath it.',
      'Break the spire. Not everyone in blue still believes in what it is for.',
    ],
    tips: [
      'A golden circle means sunfire in two and a half seconds. Move out of it.',
      'Sunfire looks for your biggest crowd, so split up on the march. It stops for good if the March Hall falls.',
      'Magma Hurlers outrange every tower and the spire itself.',
    ],
    make(d) {
      const n = 80,
        m = new GameMap(n, 'snow', 151);
      m.noiseForest(0.57).border(3);
      m.path(
        [
          [0, 40],
          [20, 42],
          [38, 28],
          [40, 0],
        ],
        2.2,
        T.WATER,
      );
      m.rocks(54, 48, 4).rocks(40, 58, 3).rocks(28, 22, 3.5).rocks(60, 62, 3);
      m.open(15, 65, 11).open(63, 16, 13).open(44, 42, 6);
      for (const p of [
        [
          [15, 65],
          [44, 42],
          [63, 16],
        ],
        [
          [15, 65],
          [12, 40],
          [22, 14],
          [44, 10],
          [63, 16],
        ],
        [
          [15, 65],
          [46, 70],
          [70, 54],
          [70, 34],
          [63, 16],
        ],
      ])
        m.path(p, 1.8, T.DIRT);
      m.disc(12, 41, 3.8, T.SAND).disc(40, 11, 3.8, T.SAND).disc(30, 35, 3.6, T.SAND);
      m.disc(67, 12, 4.5, T.PAVE);
      m.mine(5, 57, 7000).mine(22, 71, 5000).mine(54, 5, 14000).mine(70, 24, 9000).mine(43, 71, 5000);
      m.open(10, 32, 6).mine(7, 31, 5000);
      m.forest(5, 73, 4.5)
        .forest(27, 61, 4)
        .forest(75, 7, 3.5)
        .forest(50, 27, 2.5)
        .open(48, 17, 3)
        .open(55, 25, 2.5)
        .open(69, 30, 3);
      const w = mkWorld(
        m,
        151,
        { ...EMBER, gold: 700, wood: 600 },
        { ...MARCH, gold: 800, wood: 600 },
        d,
        FRIEND,
      );
      w.start = [15, 65];
      base(w, 0, 15, 65, 9, [
        ['barracks', 4, -7],
        ['farm', -7, -6],
        ['farm', -7, -3],
        ['smithy', -2, -9],
      ]);
      squad(w, 0, 21, 58, { hero: 1, melee: 5, ranged: 4, cav: 2 });
      base(w, 1, 58, 15, 10, [
        ['barracks', -7, 4],
        ['barracks', 3, 6],
        ['farm', -8, -2],
        ['farm', -7, -5],
        ['farm', 9, 7],
        ['smithy', 7, 10],
        ['tower', -4, 10],
        ['tower', -11, 1],
        ['tower', 11, 14],
        ['sanctum', 0, 10],
      ]);
      const sp = w.addBuilding('m_spire', 1, 66, 9);
      squad(w, 1, 68, 16, scale({ melee: 5, ranged: 4, caster: 2 }, d.wave)).forEach(u => (u.guard = 1));
      const L = AI_LEVELS[d.ai];
      new AI(w, 1, {
        ...L,
        first: 250 * d.slow,
        wave: Math.round(6 * d.wave),
        grow: d.wave > 1 ? 4 : 3,
        max: Math.round(16 * d.wave),
        mass: 0,
        armyCap: Math.round(21 * d.wave),
        every: 115 * d.slow,
        hero: false,
      });
      let st = 0,
        mar = null,
        ns = 170,
        row = false,
        first = true;
      w.script = () => {
        if (lostAll(w))
          return w.finish(false, 'The ember is out, and there is nobody left to light another.');
        if (st === 0 && at(w, 1)) {
          st = 1;
          say(w, VESSA, 'There. Under all that marble. Can you hear it? It is still ticking.');
          obj(w, 'spire', 'Destroy the Sunspire in the far corner');
          obj(w, 'hall', 'Break the March Hall to put out the sunfire', true);
          w.reveal(68, 11, 5);
          sp.seen = true;
          ping(w, 68, 11);
        }
        if (st === 1 && !has(w, 1, 'hall')) {
          st = 2;
          done(w, 'hall');
          say(w, OGG, 'Hall is down, and the sky has gone dark! That thing has nobody left to feed it.');
        }
        if (!sp.dead && st < 2 && at(w, ns)) {
          ns = w.time + 48 * d.slow;
          const us = own(w, 0, u => u.def.role !== 'worker' && !u.temp);
          let b = null,
            bc = 0;
          for (const u of us) {
            const c = us.filter(q => Math.hypot(q.x - u.x, q.y - u.y) < 2).length;
            if (c > bc) {
              bc = c;
              b = u;
            }
          }
          if (b && bc >= 3) {
            w.callStrike(b.x, b.y, 1, 2.5, 60 * d.wave);
            if (first) {
              first = false;
              say(w, OGG, 'Light in the sky! Move your feet, move your feet!');
            }
          }
        }
        if (!row && at(w, 330)) {
          row = true;
          const k = [w.addUnit('m_hero', 0, 11, 49)];
          for (const [t, c] of [
            ['m_cav', 5],
            ['m_caster', 2],
            ['m_siege', 1],
          ])
            for (let i = 0; i < c; i++) k.push(w.addUnit(t, 0, 9 + i, 50 + (t === 'm_cav' ? 0 : 1)));
          for (const u of k) u.temp = true;
          w.supply();
          say(
            w,
            ROWAN,
            'Hold your fire. I burned your throne, and I would do it again. But there are children in that camp of yours, and Corvane has seen them too.',
          );
          say(w, VESSA, 'Then stand on this side of the fire, Captain. There is room.');
          w.emit('objective', {});
          ping(w, 11, 49);
        }
        if (!mar && (sp.dead || sp.hp < sp.maxhp * 0.55)) {
          mar = w.addUnit('m_marshal', 1, 67, 16);
          mar.maxhp = mar.hp = Math.round(900 * d.wave);
          mar.rank = 1;
          mar.mana = 100;
          mar.guard = 1;
          squad(w, 1, 65, 17, scale({ cav: 4, caster: 1 }, d.wave)).forEach(u => (u.guard = 1));
          obj(w, 'mar', 'Defeat Marshal Corvane');
          say(w, CORVANE, 'Rowan. Of course. Stand aside, or burn with them.');
          ping(w, 67, 16);
        }
        if (mar && mar.dead) done(w, 'mar');
        if (sp.dead) done(w, 'spire');
        if (sp.dead && mar && mar.dead) {
          say(w, VESSA, 'Bring the cart. Gently. Gently.');
          w.finish(true, 'The Sunspire has fallen, and the Old Hearth is open.');
        }
      };
      w.testPlan = { ai: { first: 420, wave: 24, every: 80, grow: 3, max: 50, workers: 22 } };
      return w;
    },
  },
];
