// Checks the shared helpers without a browser. Usage: node shared/tools/check.mjs
// It fails with a message at the first thing that is wrong. scene.js needs three.js, so run `npm install` first.
import { readdirSync } from 'node:fs';
import { check, loadRules, mean, median, same, spread, worker } from './rules.mjs';

const { hash, dice } = loadRules(import.meta.url, '../random.js');

if (worker) worker(({ seed, n }) => ({ seed, sum: Array.from({ length: n }, dice(seed).next).reduce((a, b) => a + b, 0) }));
else {
  // ---------------------------------------------------------------- chance

  // Daily puzzles rest on these. If one changes, so does every puzzle made with it.
  check(hash('') === 2166136261 && hash('lamplighter 2026-12-31') === 3998138855, 'hash() gives different numbers');
  const pinned = dice(12345);
  check(same([pinned.next(), pinned.next(), pinned.upTo(100), pinned.between(5, 9), pinned.pick('abcdef'), pinned.shuffle([1, 2, 3, 4, 5, 6]), pinned.fraction()], [4207900869, 1317490944, 50, 7, 'a', [6, 3, 5, 4, 1, 2], 0.4599348735064268]), 'dice() gives different numbers');
  for (const seed of [0, 1, 4294967295, hash('x')]) {
    const [a, b] = [dice(seed), dice(seed)];
    for (let i = 0; i < 1000; i++) check(a.next() === b.next(), `Seed ${seed} is not the same twice`);
  }
  const chance = dice(1);
  const counts = { upTo: Array(6).fill(0), between: Array(4).fill(0), first: Array(4).fill(0) };
  const all = Array.from({ length: 60000 }, () => {
    counts.upTo[chance.upTo(6)]++;
    counts.between[chance.between(2, 5) - 2]++;
    counts.first[chance.shuffle([0, 1, 2, 3])[0]]++;
    return chance.fraction();
  });
  for (const [name, list] of Object.entries(counts)) {
    const fair = 60000 / list.length;
    check(list.every(n => Math.abs(n - fair) < fair * 0.05), `${name} is not even: ${list}`);
  }
  check(all.every(f => f >= 0 && f < 1) && Math.abs(all.reduce((a, b) => a + b) / all.length - 0.5) < 0.01, 'fraction() leaves its range or leans');
  console.log('Chance: the same everywhere, and even.');

  // ---------------------------------------------------------------- basics

  const { clamp, mix, ease, smooth, approach, isObject, own, isWhole, whole, wholeIn, wholeOr, zeros, once, keep, any, capital, pacer } = loadRules(import.meta.url, '../basics.js');
  const late = pacer();
  let lateTimes = 0;
  for (let i = 0; i < 600; i++) lateTimes += late(1 / 60);
  check(lateTimes === 0, 'pacer() finds a quick machine slow');
  for (let i = 0; i < 90; i++) lateTimes += late(1 / 30);
  check(lateTimes === 1, 'pacer() misses a slow machine');
  check(clamp(2) === 1 && clamp(-3, -2, 2) === -2 && clamp(5, 3, 1) === 3 && mix(2, 4, 0.5) === 3, 'clamp() or mix() is wrong');
  check(smooth(0, 2, 1) === 0.5 && smooth(1, 0, 1) === 0 && smooth(0, 1, 9) === 1 && ease(0.5) === 0.5, 'smooth() or ease() is wrong');
  check(Math.abs(approach(approach(0, 10, 3, 0.1), 10, 3, 0.1) - approach(0, 10, 3, 0.2)) < 1e-9, 'approach() depends on the frame rate');
  check(isObject({}) && ![null, [], 'x', undefined].some(isObject), 'isObject() is wrong');
  check(own({ a: 1 }, 'a') && own({ 3: 1 }, 3) && !own({}, 'constructor') && !own({ a: 1 }, ['a']), 'own() is wrong');
  check(isWhole(0) && !isWhole(-1) && !isWhole(1.5) && !isWhole('1') && isWhole(3, 1, 3) && !isWhole(4, 1, 3), 'isWhole() is wrong');
  for (const bad of [NaN, Infinity, null, undefined, '5', {}, -3]) check(whole(bad) === 0 && wholeOr(bad, 1, 9) === 1 && wholeIn(bad, 1, 9) === 1, `Bad data gets through: ${bad}`);
  check(whole(5.9) === 5 && whole(50, 9) === 9 && whole(1e300) === Number.MAX_SAFE_INTEGER, 'whole() is wrong');
  check(wholeIn(5.9, 1, 9) === 5 && wholeIn(50, 1, 9) === 9 && wholeIn('x', 1, 9, 4) === 4 && wholeOr(5, 1, 9) === 5 && wholeOr(50, 1, 9, 4) === 4, 'wholeIn() or wholeOr() is wrong');
  let times = 0;
  const thing = once(() => ({ n: ++times }));
  check(thing() === thing() && keep('a', () => times++) === keep('a', () => times++) && times === 2, 'once() or keep() makes things twice');
  check(same(zeros({ a: 5, b: 6 }), { a: 0, b: 0 }) && any([7]) === 7 && capital('hat') === 'Hat', 'zeros(), any() or capital() is wrong');
  check(mean([1, 2, 6]) === 3 && mean([]) === 0 && median([5, 1, 3]) === 3 && median([]) === 0, 'mean() or median() is wrong');
  console.log('Basics: numbers, checked values and things made once.');

  // ---------------------------------------------------------------- saving

  const { SaveSlot } = loadRules(import.meta.url, '../save.js');
  const stored = new Map();
  let trouble = ''; // '', 'full' or 'blocked'
  globalThis.localStorage = undefined;
  Object.defineProperty(globalThis, 'localStorage', {
    get() {
      if (trouble === 'blocked') throw new Error('SecurityError');
      return {
        getItem: key => stored.get(key) ?? null,
        setItem: (key, text) => { if (trouble) throw new Error('QuotaExceededError'); stored.set(key, String(text)); },
      };
    },
  });
  const slot = new SaveSlot('test');
  check(slot.read() === null && stored.size === 0, 'An empty slot is not empty');
  check(slot.write({ best: 3, name: 'é🏮' }) && same(slot.read(), { best: 3, name: 'é🏮' }), 'A save does not load again');
  check(stored.size === 1, 'A good save was treated as damaged');

  for (const bad of ['{"best":', 'null', '5', '"text"', '[1]', 'undefined', '']) {
    stored.clear();
    stored.set('test', bad);
    check(slot.read() === null, `A damaged save was accepted: ${bad}`);
    check(stored.get('test-damaged') === bad, `No copy was kept of a damaged save: ${bad}`);
    let asked = false;
    check(slot.write({ best: 1 }, () => { asked = true; }) && !asked && slot.read().best === 1, `Play could not go on after a damaged save: ${bad}`);
    check(stored.get('test-damaged') === bad, `The copy of a damaged save was lost: ${bad}`);
  }
  stored.clear();
  slot.keepDamaged({ run: 'impossible' });
  check(stored.get('test-damaged') === '{"run":"impossible"}', 'keepDamaged() does not take an object');

  // Two tabs, each with progress of its own.
  stored.clear();
  const tab = () => {
    const save = { best: 0, won: {} };
    const take = data => {
      if (Number.isInteger(data.best)) save.best = Math.max(save.best, data.best);
      for (const k of Object.keys(data.won ?? {})) save.won[k] = true;
    };
    return { save, store: () => new SaveSlot('test').write(save, take) };
  };
  const [one, two] = [tab(), tab()];
  Object.assign(one.save, { best: 9, won: { a: true } });
  one.store();
  Object.assign(two.save, { best: 4, won: { b: true } });
  two.store();
  check(same(slot.read(), { best: 9, won: { b: true, a: true } }), 'One tab wiped out what another had won');
  one.store();
  check(same(one.save, { best: 9, won: { a: true, b: true } }), 'A tab did not learn what another had won');

  trouble = 'full';
  check(slot.write({ best: 10 }) === false && slot.read().best === 9, 'Full storage lost the old save');
  stored.set('test', '{');
  check(slot.read() === null && slot.write({ best: 10 }, () => {}) === false, 'A damaged save in full storage stops the game');
  trouble = 'blocked';
  check(slot.read() === null && slot.write({ best: 10 }, () => {}) === false && slot.keepDamaged('x') === false, 'Blocked storage stops the game');
  console.log('Saving: damaged, blocked, full and merged saves are all handled.');

  // ---------------------------------------------------------------- numbers as words

  const { short, tiny, letters, span, clock, compact, CAPITALS } = loadRules(import.meta.url, '../page.js', '../numbers.js');
  for (const [got, wanted] of [
    [short(0), '0'], [short(999999.9), '999,999'], [short(1e6), '1 million'], [short(1239999), '1.23 million'], [short(45.69e9), '45.6 billion'], [short(789.9e12), '789 trillion'], [short(2.5e15), '2.5 quadrillion'],
    [tiny(950), '950'], [tiny(1.25e6), '1.25m'], [tiny(3e9), '3bn'], [tiny(4e12), '4tn'], [tiny(5e15), '5qd'],
    [letters(9999), '9,999'], [letters(12345), '12.3k'], [letters(999999), '999k'], [letters(1e6), '1m'], [letters(5e18), '5,000qd'],
    [span(59), '0 minutes'], [span(60), '1 minute'], [span(4000), '1 hour and 6 minutes'], [clock(75.9), '1:15'],
    [compact(1000), '1.00k'], [compact(1239999), '1.24m'], [compact(1239999, { down: true }), '1.23m'], [compact(999999), '999k'], [compact(45.67e9, { ends: CAPITALS }), '45.7B'], [compact(1e36), '1.0e36'], [compact(1e36, { digits: 2 }), '1.00e36'], [compact(Infinity), '∞'], [clock(3600), '60:00'],
  ]) check(got === wanted, `A number reads "${got}" and not "${wanted}"`);
  console.log('Numbers: written as they should be, and never rounded up.');

  // ---------------------------------------------------------------- pictures

  const { grainOf } = loadRules(import.meta.url, '../basics.js', '../random.js', '../textures.js');
  const noise = grainOf(64).cloudy(4, 8, 3, 5);
  check(noise.length === 4096 && Math.min(...noise) === 0 && Math.max(...noise) === 1 && same([...noise], [...grainOf(64).cloudy(4, 8, 3, 5)]), 'Noise leaves 0 to 1, or is not the same twice');
  const across = Array.from({ length: 64 }, (_, y) => [Math.abs(noise[y * 64] - noise[y * 64 + 63]), Math.abs(noise[y * 64 + 31] - noise[y * 64 + 32])]);
  check(Math.max(...across.map(s => s[0])) < 2 * Math.max(...across.map(s => s[1])) + 0.1, 'Noise has a seam');
  console.log('Pictures: noise repeats without a seam.');

  // ---------------------------------------------------------------- the controller

  const { padStick, padNext } = loadRules(import.meta.url, '../pad.js');
  check(same(padStick(0.1, 0.1), [0, 0]), 'A stick at rest moves something');
  check(Math.abs(Math.hypot(...padStick(1, 1)) - 1) < 1e-9 && Math.abs(padStick(1, 0)[0] - 1) < 1e-9 && padStick(0, -0.5)[1] < 0, 'A stick pushed all the way is not 1, or points the wrong way');
  const box = (left, top, width = 100, height = 40) => ({ left, top, right: left + width, bottom: top + height });
  //   0 1
  //   2       a wide one below
  //   3 4
  const boxes = [box(0, 0), box(120, 0), box(0, 60, 220), box(0, 120), box(120, 120)];
  for (const [from, x, y, to] of [[0, 1, 0, 1], [1, -1, 0, 0], [0, 0, 1, 2], [1, 0, 1, 2], [2, 0, -1, 0], [3, 1, 0, 4], [4, 0, -1, 2], [0, 0, -1, -1], [0, -1, 0, -1], [3, 0, 1, -1]]) {
    const got = padNext(boxes[from], boxes, x, y);
    check(got === to, `From button ${from} the controller goes to ${got} and not ${to}`);
  }
  console.log('Controller: sticks and the way through a menu are right.');

  // ---------------------------------------------------------------- sound, as far as it goes without hearing it

  // Stands in for the browser's sound. It checks the numbers it is given and counts what is played.
  let made = 0, played = 0, level = 0.5;
  const fine = (value, at) => check(Number.isFinite(value) && Number.isFinite(at), 'Sound was given a bad number');
  const dial = () => ({
    value: 0,
    setValueAtTime: fine,
    setTargetAtTime: value => { level = value; },
    exponentialRampToValueAtTime: (value, at) => { fine(value, at); check(value > 0, 'Sound cannot fade to exactly 0'); },
  });
  const node = () => ({ gain: dial(), frequency: dial(), Q: dial(), connect: to => to, start: () => { played++; }, stop: at => fine(0, at) });
  class FakeContext {
    constructor() { made++; Object.assign(this, { currentTime: 0, sampleRate: 100, state: 'suspended', destination: node() }); }
    resume() { this.state = 'running'; }
    createBuffer(_, length) { const data = new Float32Array(length); return { getChannelData: () => data }; }
  }
  for (const name of ['DynamicsCompressor', 'Gain', 'Oscillator', 'BufferSource', 'BiquadFilter']) FakeContext.prototype[`create${name}`] = node;
  const { Synth } = loadRules(import.meta.url, '../sound.js');

  globalThis.window = {};
  const silent = new Synth();
  silent.start();
  silent.setOn(false);
  silent.setOn(true);
  check(!silent.ready('x'), 'A browser without sound thinks it has some');
  let quiet = true;
  try { silent.tone(440); silent.hiss(); silent.chord([440, 550]); } catch { quiet = false; }
  check(quiet, 'A sound before sound has started stops the game');
  window.AudioContext = FakeContext;
  const presses = {};
  globalThis.document = { addEventListener: (type, act) => { presses[type] = act; } };
  const synth = new Synth();
  synth.on = false;
  synth.listen();
  presses.pointerup();
  check(made === 0 && !synth.ready('x'), 'Sound started although it is off');
  synth.setOn(true);
  check(made === 1 && level === 0.5, 'Turning sound on did not start it');
  presses.keydown();
  check(made === 1 && synth.ctx.state === 'running', 'A press did not wake the sound');
  check(synth.ready('x', 0.1) && !synth.ready('x', 0.1) && synth.ready('y', 0.1), 'ready() does not hold back repeats');
  synth.ctx.currentTime = 0.2;
  check(synth.ready('x', 0.1), 'ready() holds back for too long');
  synth.tone(440);
  synth.hiss({ volume: 0 });
  synth.chord([262, 330, 392], 0.1, { at: 0.5, volume: 0 });
  check(played === 5, 'A sound was not played');
  synth.setOn(false);
  check(level === 0 && !synth.ready('z'), 'Turning sound off does not silence it');
  let wired = 0;
  class Own extends Synth {
    constructor() { super(); this.level = 0.3; }
    wire() { wired++; check(this.ctx && this.out && this.noise, 'wire() comes too early'); }
    mixer() { return this.ctx.destination; }
  }
  const mine = new Own();
  mine.start();
  mine.start();
  check(wired === 1 && mine.out.gain.value === 0.3, 'A game cannot change how sound is put together');
  mine.setOn(false);
  mine.setOn(true);
  check(level === 0.3, 'The sound comes back at another level');
  const aside = node();
  let through = 0;
  for (const maker of ['createGain', 'createBiquadFilter']) mine.ctx[maker] = () => ({ ...node(), connect: to => { if (to === aside) through++; return to; } });
  mine.tone(440, { out: aside, attack: 0.01 });
  mine.hiss({ out: aside });
  check(through === 2, 'Sound does not go through the part it was given');
  console.log('Sound: starts on a press, stays off when off. How it sounds is not checked.');

  // ---------------------------------------------------------------- the page

  const frames = [];
  let writes = 0;
  const label = { get textContent() { return this.text ?? ''; }, set textContent(text) { this.text = text; writes++; } };
  globalThis.document = { getElementById: () => label };
  globalThis.requestAnimationFrame = act => frames.push(act);
  const { write, plural, runLoop } = loadRules(import.meta.url, '../page.js');
  write('x', 'one');
  write('x', 'one');
  check(writes === 1 && label.text === 'one', 'write() touches the page when nothing changed');
  check(plural(1, 'move') === '1 move' && plural(0, 'move') === '0 moves' && plural(2, 'die', 'dice') === '2 dice', 'plural() is wrong');
  const { starText, grab, differs, drawn, drawAgain, calm } = loadRules(import.meta.url, '../page.js');
  check(starText(2) === '★★☆' && starText(0, 2) === '☆☆' && calm.matches === false, 'starText() or calm is wrong');
  grab({ setPointerCapture: () => { throw new Error('gone'); } }, 1);
  check(differs('a', 1) && !differs('a', 1) && differs('a', 2) && drawn.a === 2, 'differs() is wrong');
  drawAgain();
  check(differs('a', 2), 'drawAgain() forgets nothing');

  // One game, in two tabs. Whatever is asked of `solo` is worked out where its scripts can see it.
  stored.clear();
  trouble = '';
  const heard = {}, boxes2 = { otherBox: { open: false, showModal() { this.open = true; }, close() { this.open = false; this.closed(); }, addEventListener(_, act) { this.closed = act; } } };
  globalThis.addEventListener = (type, act) => { heard[type] = act; };
  globalThis.document = { getElementById: id => boxes2[id], addEventListener: (type, act) => { heard[type] = act; }, querySelectorAll: () => [] };
  const solo = loadRules(import.meta.url, '../page.js', '../save.js', '../players.js');
  class Toy { constructor(data) { if (data === 'bad') throw new Error('bad'); this.data = data; } }
  solo["slot = new SaveSlot('solo')"];
  check(same({ ...solo.loadGame(Toy) }, { game: {}, away: 0, damaged: false }), 'A first game is not new');
  solo.keepGame({ n: 1 });
  check(solo.loadGame(Toy).game.data.n === 1 && solo.loadGame(Toy).away < 5, 'A game does not load again');
  let again = 0, saves = 0;
  solo.guardGame(() => { saves++; }, { again: () => { again++; } });
  const change = () => heard.storage({ key: 'solo', newValue: stored.get('solo') });
  change();
  check(!solo['(stopped)'], 'A tab is stopped by its own save');
  stored.set('solo', JSON.stringify({ saved: 5, tab: 'old', state: { n: 0 } }));
  change();
  check(!solo['(stopped)'], 'The last save of a page that is gone stops its successor');
  stored.set('solo', JSON.stringify({ saved: Date.now() + 5000, tab: 'other', state: { n: 2 } }));
  change();
  check(solo['(stopped)'] && boxes2.otherBox.open, 'Another tab does not stop this one');
  solo.keepGame({ n: 3 });
  check(solo.loadGame(Toy).game.data.n === 2, 'A stopped tab still saves');
  boxes2.otherBox.close();
  check(!solo['(stopped)'] && again === 1, 'Closing the message does not take the game back');
  heard.pagehide();
  check(saves === 1, 'Leaving the page does not save');
  stored.set('solo', JSON.stringify({ state: 'bad' }));
  check(solo.loadGame(Toy).damaged && stored.has('solo-damaged'), 'A damaged game is lost without a copy');
  check(solo.lastPlayer('toy') === 1, 'There is a last player before there was one');
  solo.rememberPlayer('toy', 3);
  check(solo.lastPlayer('toy') === 3 && stored.get('toy-player') === '3', 'The last player is forgotten');
  const steps = [];
  runLoop(dt => steps.push(dt));
  const start = performance.now();
  for (const at of [start - 50, start - 34, start + 5000, start + 5000]) frames.shift()(at);
  check(steps.length === 4 && steps[0] === 0 && Math.abs(steps[1] - 0.016) < 1e-6 && steps[2] === 0.1 && steps[3] === 0 && frames.length === 1, `The main loop gives bad times: ${steps}`);
  console.log('Page: text, plurals, the main loop, and one game in two tabs.');

  // ---------------------------------------------------------------- shapes

  const THREE = await import('three').catch(() => null);
  check(THREE, 'three.js is missing. Run "npm install" in the repo root first.');
  const { mergeGeometries } = await import('three/addons/utils/BufferGeometryUtils.js');
  // Only what the header of scene.js names, so that this fails if it uses anything more.
  const { BoxGeometry, ConeGeometry, CylinderGeometry, SphereGeometry, MeshLambertMaterial, Mesh, BufferAttribute, Color, Object3D, LatheGeometry, Vector2, DoubleSide } = THREE;
  globalThis.THREE = { BoxGeometry, ConeGeometry, CylinderGeometry, SphereGeometry, MeshLambertMaterial, Mesh, BufferAttribute, Color, Object3D, LatheGeometry, Vector2, DoubleSide };
  globalThis.devicePixelRatio = 3;
  const { BOX, BALL, ROD, SPIKE, paint, put, part, fitView, onScreen, drawMany, lathe } = loadRules(import.meta.url, '../scene.js');
  check(paint(0xff0000) === paint(0xff0000) && paint(0xff0000) !== paint(0xff0000, { glow: 1 }) && paint(1, { clear: 0.5 }).transparent, 'paint() mixes materials up');
  const group = new THREE.Group();
  const mesh = put(group, BOX, paint(1), [1, 2], [3], [0, 0.5, 0]);
  check(group.children[0] === mesh && same(mesh.position.toArray(), [1, 2, 0]) && same(mesh.scale.toArray(), [3, 3, 3]) && mesh.rotation.y === 0.5 && mesh.castShadow, 'put() puts things wrongly');
  check(same(put(group, BOX, paint(1, { clear: 0.5 })).scale.toArray(), [1, 1, 1]) && !group.children[1].castShadow, 'put() is wrong without a position');
  // A part must end up exactly where put() would have it.
  for (const shape of [BOX, BALL, ROD, SPIKE, new THREE.IcosahedronGeometry(1, 0)]) {
    const where = [[1, 2, 3], [0.5, 1, 2], [0.3, 0.4, 0.5]];
    const before = shape.attributes.position.array.slice();
    const g = part(shape, '#ff8000', ...where);
    check(same([...before], [...shape.attributes.position.array]), 'part() changed the shared shape');
    g.computeBoundingBox();
    const m = put(new THREE.Group(), shape, paint(1), ...where);
    m.updateMatrixWorld();
    const box = new THREE.Box3().setFromObject(m, true);
    check(g.boundingBox.min.distanceTo(box.min) < 1e-5 && g.boundingBox.max.distanceTo(box.max) < 1e-5, 'part() and put() disagree');
  }
  const merged = mergeGeometries([BOX, BALL, ROD, SPIKE, new THREE.IcosahedronGeometry(1, 0)].map(shape => part(shape, '#ff8000')));
  check(merged?.attributes.color.count === merged.attributes.position.count && merged.attributes.color.getX(0) === 1, 'Parts do not join');
  let ratio = 0, size = null;
  const camera = new THREE.PerspectiveCamera();
  const seen = fitView({ domElement: { parentElement: { clientWidth: 400, clientHeight: 0 } }, setPixelRatio: r => { ratio = r; }, setSize: (...s) => { size = s; } }, camera);
  check(same(seen, { w: 400, h: 1 }) && ratio === 2 && same(size, [400, 1, false]) && camera.aspect === 400, 'fitView() is wrong');
  const eye = new THREE.PerspectiveCamera(90, 2, 0.1, 100);
  eye.updateMatrixWorld();
  const middle = onScreen(new THREE.Vector3(0, 0, -5), eye, { w: 400, h: 200 }), up = onScreen(new THREE.Vector3(0, 5, -5), eye, { w: 400, h: 200 });
  check(Math.abs(middle.x - 200) < 1e-6 && Math.abs(middle.y - 100) < 1e-6 && !middle.behind && Math.abs(up.y) < 1e-6 && onScreen(new THREE.Vector3(0, 0, 5), eye, { w: 400, h: 200 }).behind, 'onScreen() is wrong');
  const crowd = new THREE.InstancedMesh(BOX, paint(1), 10);
  drawMany(crowd, 4);
  check(crowd.count === 4 && same(crowd.instanceMatrix.updateRanges, [{ start: 0, count: 64 }]), 'drawMany() sends the wrong part');
  check(paint(1, { both: true }).side === 2 && paint(1).side === 0, 'paint() mixes the sides up');
  check(lathe([[0, 0], [1, 0], [1, 1]], 8).attributes.position.count === 27, 'lathe() is wrong');
  console.log('Shapes: paint, placing, joining, crowds and fitting the view.');

  // ---------------------------------------------------------------- the helpers together, and the check tools

  // Classic scripts share their names, so two helpers that declare the same one would break the page.
  const scripts = readdirSync(new URL('..', import.meta.url)).filter(f => f.endsWith('.js'));
  check(loadRules(import.meta.url, ...scripts.map(f => `../${f}`)).hash('') === hash(''), 'The helpers do not load together');
  let missing = false;
  try { loadRules(import.meta.url, '../random.js').nothing; } catch { missing = true; }
  check(missing, 'loadRules() is silent about a name that does not exist');
  const jobs = Array.from({ length: 12 }, (_, seed) => ({ seed, n: seed % 3 ? 10 : 200000 }));
  const results = await spread(import.meta.url, jobs);
  check(results.every((r, i) => r.seed === i) && results.length === 12, 'spread() mixes up the order of results');
  let told = '';
  await spread(import.meta.url, [null]).catch(error => { told = error.message; });
  check(told, 'spread() hides an error in a job');
  console.log(`Together: ${scripts.join(', ')} load side by side, and jobs run in threads.`);
  console.log('All good.');
}
