// Actors: nine bus drivers and six schoolchildren. `userData.person` has `walk(step, amount, time)` and `sit(time)`. First made for Fare Fight. How to use it: ../README.md.
// Needs: basics.js, kits/fare-fight.js.
Assets.pack('actors/bus-people', {
  'bus-driver': { title: 'Bus driver', tags: 'person hero', looks: { Gus: ['gus'], Dot: ['dot'], Crumb: ['crumb'], Parker: ['parker'], Penny: ['penny'], Manny: ['manny'], Melody: ['melody'], Nana: ['nana'], Otto: ['otto'] } },
  'school-child': { title: 'Schoolchild with a bag', tags: 'person child pupil', looks: { One: [0], Two: [1], Three: [2], Four: [3], Five: [4], Six: [5] } },
  'child-head': { title: 'Head of a schoolchild, to look out of a window', tags: 'person child pupil', looks: { One: [0], Two: [1], Three: [2], Four: [3], Five: [4], Six: [5] } },
}, () => {
  const { ball, INK, Person, LOOKS, CHILDREN, BAGS } = Assets.kit('fare-fight');

  const figure = person => { person.group.userData = { person, move: t => person.walk(t * 2.2, 1, t) }; return person.group; };
  const clothPaint = once(() => new THREE.MeshLambertMaterial({ vertexColors: true }));
  const busDriver = who => figure(new Person(LOOKS[who], clothPaint()));
  const schoolChild = i => figure(new Person(CHILDREN[i % CHILDREN.length], clothPaint(), BAGS[i % BAGS.length]));

  return {
    'bus-driver': busDriver,
    'school-child': schoolChild,
    'child-head': i => {
      const { skin, tint } = CHILDREN[i % CHILDREN.length];
      return [ball(skin, [0, 0, 0], [0.2]), ball(tint, [0, 0.07, -0.05], [0.215, 0.18, 0.19]), [-1, 1].map(s => ball(INK, [s * 0.07, 0.02, 0.18], [0.03]))];
    },
  };
});
