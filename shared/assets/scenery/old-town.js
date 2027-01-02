// Scenery: a small old town: house fronts that face +z, a church, and what stands in the street. First made for Rest in Paint. How to use it: ../README.md.
// Needs: random.js, kits/rest-in-paint.js.
Assets.pack('scenery/old-town', {
  'old-town-house': { title: 'House front, plain or a shop', tags: 'house building shop street', looks: { Brick: [6, 6.4, 0], Cream: [6, 5.2, 1], Shop: [7, 6.4, 2, true], Peach: [5, 6.4, 4] } },
  'old-town-church': { title: 'Church with a clock tower', tags: 'church building tower' },
  'old-town-tree': { title: 'Broad-leaved tree', tags: 'tree nature' },
  'old-town-street': { title: 'Thing in the street', tags: 'fountain van car vehicle crates hay bench planter barrels market stall lamp', looks: { Fountain: ['fountain'], Van: ['van'], Car: ['car'], Crates: ['crates'], Hay: ['hay'], Bench: ['bench'], Planter: ['planter'], Barrels: ['barrels'], 'Market stall': ['stall'], Lamp: ['lamp'] } },
}, () => {
  const { Kit, streetThing, townHouse, church, leafyTree } = Assets.kit('rest-in-paint');

  const streetModel = (kind, s = {}) => { const kit = new Kit(); streetThing(kit, { kind, x: 0, z: 0, ...STREET_SIZE[kind], ...s }, dice(7)); return kit.build(); };
  const STREET_SIZE = { van: { w: 2.1, d: 4.9 }, car: { w: 1.9, d: 4.3 }, hay: { h: 1.2 } };
  const houseFront = (w = 6, h = 6.4, style = 0, shop = false) => { const kit = new Kit(); townHouse(kit, dice(style + 3), w, h, style, shop); return kit.build(); };
  const townChurch = () => { const kit = new Kit(); church(kit); return kit.build(); };
  const townTree = () => leafyTree(dice(5).fraction);

  return {
    'old-town-house': houseFront,
    'old-town-church': townChurch,
    'old-town-tree': townTree,
    'old-town-street': streetModel,
  };
});
