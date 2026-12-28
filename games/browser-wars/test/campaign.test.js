import test from 'node:test';
import assert from 'node:assert/strict';
import { CAMPAIGNS, MISSIONS, DIFFS, makeSkirmish } from '../src/campaign.js';
import { playMission } from './helpers.js';

for (const m of MISSIONS) {
  test(`${m.id}: map is connected and nothing overlaps`, () => {
    const w = m.make(DIFFS[1]),
      c = w.nav.comp[w.nav.cell(...w.start)] ?? -1,
      home = w.units.find(u => u.owner === 0),
      hc = w.nav.comp[w.nav.cell(home.x, home.y)];
    for (const u of w.units) {
      assert.ok(w.nav.free(u.x, u.y), `${u.type} in a wall`);
      assert.equal(w.nav.comp[w.nav.cell(u.x, u.y)], hc, `${u.type} ${u.x | 0},${u.y | 0} cut off`);
    }
    for (const b of w.blds) {
      assert.ok(w.nav.field([b.tx, b.ty, b.tx + b.size, b.ty + b.size], hc).reach, `${b.type} unreachable`);
      for (const i of w.cells(b.tx, b.ty, b.size)) {
        assert.equal(w.occ[i], b.id, `${b.type} overlaps`);
        assert.ok(w.map.ter[i] !== 2 && w.map.ter[i] !== 3, `${b.type} on water`);
      }
    }
  });
  test(`${m.id}: idle or beaten player loses`, () => {
    const w = m.make(DIFFS[1]);
    if (w.testLose) w.testLose();
    else if (m.id === 'road') w.killUnit(w.units.find(u => u.type === 'm_hero'));
    else if (m.id !== 'watch') for (const b of w.blds.filter(b => b.owner === 0)) w.removeBuilding(b);
    while (!w.over && w.time < 700) {
      w.step();
      w.events.length = 0;
    }
    assert.equal(w.over?.win, false);
  });
}
test('skirmish sets up from either corner', () => {
  for (const seed of [1, 2]) {
    const w = makeSkirmish({ seed, faction: 'c' });
    for (let i = 0; i < 400; i++) w.step();
    assert.equal(w.over, null);
    assert.ok(w.exp.some(v => v));
  }
});
for (const m of MISSIONS)
  test(`${m.id}: winnable by a simple scripted player on Easy`, () => {
    const { w, ...r } = playMission(m, DIFFS[0]);
    assert.equal(r.win, true, JSON.stringify(r));
  });

const ember = (id, d = 1) => MISSIONS.find(m => m.id === id).make(DIFFS[d]),
  run = (w, s) => {
    for (let i = 0; i < s * 20 && !w.over; i++) {
      w.step();
      w.events.length = 0;
    }
  };
test('campaigns have five missions each and no shared ids', () => {
  assert.deepEqual(
    CAMPAIGNS.map(c => c.missions.length),
    [5, 5],
  );
  assert.equal(new Set(MISSIONS.map(m => m.id)).size, 10);
});
test('kindled hounds cost no supply and burn out', () => {
  const w = ember('hearths'),
    v = w.units.find(u => u.type === 'c_vessa');
  run(w, 1);
  v.mana = 100;
  const s = w.players[0].sup;
  w.order([v.id], { t: 'cast', ab: 'kindle' });
  run(w, 1);
  assert.equal(w.units.filter(u => u.temp).length, 3);
  w.supply();
  assert.equal(w.players[0].sup, s);
  run(w, 27);
  assert.equal(w.units.filter(u => u.temp).length, 0);
});
test('the ember cart rolls only with an escort', () => {
  const w = ember('cart'),
    c = w.units.find(u => u.type === 'c_cart'),
    us = w.units.filter(u => u.owner === 0);
  run(w, 10);
  assert.ok(c.x > 6.5, 'moves when escorted');
  for (const u of us) {
    u.x = u.px = 58;
    u.y = u.py = 52;
  }
  run(w, 1);
  const x = c.x,
    y = c.y;
  for (const u of us) {
    u.x = u.px = 58;
    u.y = u.py = 52;
  }
  run(w, 2);
  assert.ok(Math.hypot(c.x - x, c.y - y) < 0.3, 'halts alone');
});
test('hearths change hands and score heat', () => {
  const w = ember('hearths'),
    h = w.decor[0];
  w.order(
    w.units.filter(u => u.owner === 0 && u.def.role !== 'worker').map(u => u.id),
    { t: 'amove', x: 37, y: 36 },
  );
  run(w, 45);
  assert.equal(h.owner, 0);
  assert.match(w.status, /Heat [1-9]/);
});
