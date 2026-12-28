import test from 'node:test';
import assert from 'node:assert/strict';
import { World } from '../src/sim.js';
import { GameMap, T, skirmishMap, SKIRMISH_MAPS, TREE_WOOD } from '../src/map.js';
import { AI, AI_LEVELS } from '../src/ai.js';
import { skirmish } from './helpers.js';
import { UNITS, BUILDINGS } from '../src/data.js';

const flat = (n = 40) => new GameMap(n, 'green', 1);
const world = (m = flat(), o = {}) => {
  const w = new World({
    map: m,
    players: [
      { faction: 'm', gold: 1000, wood: 1000, ...o },
      { faction: 'c', gold: 1000, wood: 1000 },
    ],
  });
  w.fog = false;
  return w;
};
const run = (w, s) => {
  for (let i = 0; i < s * 20; i++) w.step();
};

test('unit walks around an obstacle to its goal', () => {
  const m = flat();
  m.each(20, 20, 6, i => {
    m.ter[i] = T.ROCK;
  });
  const w = world(m),
    u = w.addUnit('m_melee', 0, 10, 20);
  w.order([u.id], { t: 'move', x: 31, y: 20 });
  run(w, 16);
  assert.ok(Math.hypot(u.x - 31, u.y - 20) < 0.5, `${u.x},${u.y}`);
  assert.equal(u.order, null);
});
test('unreachable goal ends at the closest point', () => {
  const m = flat();
  for (let y = 0; y < 40; y++) for (let x = 20; x < 23; x++) m.ter[m.i(x, y)] = T.WATER;
  const w = world(m),
    u = w.addUnit('m_melee', 0, 10, 20);
  w.order([u.id], { t: 'move', x: 31, y: 20 });
  run(w, 10);
  assert.ok(u.x > 18 && u.x < 20);
  assert.equal(u.order, null);
});
test('large group settles without endless shoving', () => {
  const w = world(),
    ids = [];
  for (let i = 0; i < 40; i++)
    ids.push(w.addUnit(i % 3 ? 'm_melee' : 'm_ranged', 0, 6 + (i % 7), 6 + ((i / 7) | 0)).id);
  w.order(ids, { t: 'move', x: 30, y: 30 });
  run(w, 22);
  const us = ids.map(i => w.get(i));
  assert.equal(us.filter(u => u.order).length, 0);
  assert.ok(us.every(u => Math.hypot(u.x - 30, u.y - 30) < 6));
  let ov = 0;
  for (const a of us) for (const b of us) if (a.id < b.id && Math.hypot(a.x - b.x, a.y - b.y) < 0.3) ov++;
  assert.equal(ov, 0);
});
test('workers mine, chop, and open a path', () => {
  const m = flat();
  m.mine(20, 8, 500);
  m.tree[m.i(10, 20)] = TREE_WOOD;
  const w = world(m);
  w.addBuilding('m_hall', 0, 10, 10);
  const a = w.addUnit('m_worker', 0, 16, 11),
    b = w.addUnit('m_worker', 0, 10, 16);
  w.smart([a.id], 21, 9, w.blds.find(x => x.type === 'mine').id);
  w.smart([b.id], 10.5, 20.5, 0);
  run(w, 70);
  assert.ok(w.players[0].st.gold >= 60, 'gold ' + w.players[0].st.gold);
  assert.equal(w.players[0].st.wood, 50);
  assert.equal(w.nav.block[m.i(10, 20)], 0);
});
test('build, train, rally, research, supply cap', () => {
  const w = world();
  w.addBuilding('m_hall', 0, 10, 10);
  const a = w.addUnit('m_worker', 0, 16, 11);
  w.order([a.id], { t: 'build', type: 'm_barracks', x: 20, y: 10 });
  run(w, 32);
  const bk = w.blds.find(b => b.type === 'm_barracks');
  assert.ok(bk.done);
  assert.equal(w.players[0].wood, 870);
  bk.rally = { x: 30, y: 30 };
  assert.equal(w.train(bk.id, 'm_melee'), null);
  assert.equal(w.train(bk.id, 'm_cav'), 'req');
  run(w, 26);
  const s = w.units.find(u => u.type === 'm_melee');
  assert.ok(Math.hypot(s.x - 30, s.y - 30) < 1);
  const sm = w.addBuilding('m_smithy', 0, 24, 10);
  assert.equal(w.research(sm.id, 'weapon'), null);
  run(w, 31);
  assert.equal(w.players[0].up.weapon, 1);
});
test('building over a unit pushes it out; cancel refunds', () => {
  const w = world();
  const a = w.addUnit('m_worker', 0, 21, 21),
    s = w.addUnit('m_melee', 0, 21.5, 21.5);
  w.order([a.id], { t: 'build', type: 'm_farm', x: 20, y: 20 });
  run(w, 2);
  assert.ok(w.nav.free(s.x, s.y) && w.nav.free(a.x, a.y));
  const b = w.blds[0];
  w.cancel(b.id);
  assert.equal(w.blds.length, 0);
  assert.equal(w.players[0].wood, 985);
  assert.ok(w.nav.free(21, 21));
});
test('builders always reach a site, whichever side they come from', () => {
  for (let k = 0; k < 48; k++) {
    const m = flat();
    for (const [x, y] of [
      [18, 19],
      [18, 23],
      [23, 18],
      [23, 22],
      [20, 18],
      [21, 23],
    ])
      m.tree[m.i(x, y)] = TREE_WOOD;
    const w = world(m),
      a = (k / 48) * 6.283;
    for (let j = 0; j < k % 5; j++) w.nextId++;
    const u = w.addUnit('m_worker', 0, 21 + Math.cos(a) * 8, 21 + Math.sin(a) * 8);
    w.order([u.id], { t: 'build', type: 'm_farm', x: 20, y: 20 });
    run(w, 24);
    assert.ok(w.blds[0]?.done, 'angle ' + k);
  }
});
test('AI waves respect their planned size', () => {
  const w = world();
  w.addBuilding('c_hall', 1, 28, 28);
  w.addBuilding('m_farm', 0, 4, 4);
  for (let i = 0; i < 30; i++) w.addUnit('c_melee', 1, 20 + (i % 6), 20 + ((i / 6) | 0));
  const ai = new AI(w, 1, { first: 1, wave: 5, mass: 0 });
  while (!ai.waves.length && w.time < 20) w.step();
  assert.equal(ai.waves[0].n, 5);
});
test('attack-move fights, cleric heals, siege outranges tower', () => {
  const w = world();
  const A = [0, 1, 2, 3].map(i => w.addUnit('m_melee', 0, 5, 10 + i).id);
  A.push(w.addUnit('m_caster', 0, 4, 11).id);
  for (let i = 0; i < 3; i++) w.addUnit('c_melee', 1, 25, 10 + i);
  w.order(A, { t: 'amove', x: 25, y: 11 });
  run(w, 40);
  assert.equal(w.units.filter(u => u.owner === 1).length, 0);
  const us = w.units.filter(u => u.type === 'm_melee');
  assert.ok(
    us.length >= 3 && us.every(u => u.hp >= u.maxhp * 0.95),
    us.map(u => u.hp),
  );
  const t = w.addBuilding('c_tower', 1, 30, 30),
    s = w.addUnit('m_siege', 0, 15, 30);
  w.order([s.id], { t: 'attack', id: t.id });
  run(w, 70);
  assert.ok(t.dead);
  assert.equal(s.hp, s.maxhp);
});
test('hero abilities', () => {
  const w = world(),
    h = w.addUnit('m_hero', 0, 10, 10);
  h.mana = 100;
  const e = [0, 1, 2].map(i => w.addUnit('c_worker', 1, 15 + i * 0.5, 10));
  w.order([h.id], { t: 'cast', ab: 'lance', x: 15.5, y: 10 });
  run(w, 2);
  assert.ok(e.every(x => x.dead));
  w.order([h.id], { t: 'cast', ab: 'rally' });
  run(w, 0.2);
  assert.ok(h.rally > 0);
});
for (const m of SKIRMISH_MAPS)
  test(`skirmish map ${m.id} is connected`, () => {
    for (let s = 1; s <= 8; s++) {
      const { map, starts } = skirmishMap(m.id, s);
      const w = world(map);
      const c = starts.map(([x, y]) => w.nav.comp[w.nav.nearest(x, y)]);
      assert.equal(c[0], c[1], 'seed ' + s);
      for (const mi of w.blds) {
        const f = w.nav.field([mi.tx, mi.ty, mi.tx + 3, mi.ty + 3], c[0]);
        assert.ok(f.reach);
      }
    }
  });
test('AI vs AI: hard beats easy', () => {
  const r = skirmish('fords', 3, 'hard', 'easy');
  assert.equal(r.win, 0, JSON.stringify([r.t, r.w.players.map(p => p.st)]));
});
