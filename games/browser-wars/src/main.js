import { Renderer } from './render.js';
import { Audio } from './audio.js';
import { Game, fmt } from './game.js';
import { CAMPAIGNS, MISSIONS, DIFFS, makeSkirmish } from './campaign.js';
import { SKIRMISH_MAPS, GameMap, T } from './map.js';
import { World } from './sim.js';
import { TPS } from './data.js';

const $ = s => document.querySelector(s),
  scr = $('#screen'),
  KEY = 'embermarch.v1';
let save = { done: {}, diff: 1, set: { sfx: 0.7, music: 0.45, edge: true, scroll: 1 } };
try {
  const s = JSON.parse(localStorage.getItem(KEY));
  if (s && typeof s === 'object') save = { ...save, ...s, set: { ...save.set, ...s.set } };
} catch {
  /* first visit, or storage blocked */
}
const store = () => {
  try {
    localStorage.setItem(KEY, JSON.stringify(save));
  } catch {
    /* storage blocked: progress lasts for this visit */
  }
};

const render = new Renderer($('#view')),
  audio = new Audio();
Object.assign(audio.vol, { sfx: save.set.sfx, music: save.set.music });
const game = new Game(render, audio, save.set, { pause: togglePause, over: showOver });
let demo = null,
  current = null,
  lastT = 0,
  demoAcc = 0;
render.resize();
addEventListener('resize', () => render.resize());
addEventListener('pointerdown', () => audio.start());
addEventListener('keydown', () => audio.start());

// ---- a small endless battle behind the menus ----
function startDemo() {
  const n = 44,
    m = new GameMap(n, 'autumn', 8);
  m.noiseForest(0.6).border(3);
  m.path(
    [
      [0, 14],
      [22, 20],
      [30, 44],
    ],
    1.8,
    T.WATER,
  );
  m.path(
    [
      [6, 38],
      [22, 22],
      [38, 6],
    ],
    2.2,
    T.DIRT,
  );
  m.open(9, 34, 6).open(35, 8, 6).open(23, 21, 6.5);
  m.disc(22, 21, 4, T.SAND);
  const w = new World({
    map: m,
    seed: 4,
    players: [
      { faction: 'm', color: 0 },
      { faction: 'c', color: 1 },
    ],
  });
  w.fog = false;
  w.decor = [];
  for (const [t, p, x, y] of [
    ['m_tower', 0, 15, 26],
    ['m_sanctum', 0, 9, 27],
    ['m_farm', 0, 15, 32],
    ['c_tower', 1, 27, 14],
    ['c_barracks', 1, 31, 9],
    ['c_sanctum', 1, 35, 13],
  ]) {
    const b = w.addBuilding(t, p, x, y);
    b.maxhp = b.hp = 1e6;
  }
  let k = 0;
  w.script = () => {
    if (w.tick % 140 !== 10) return;
    k++;
    for (const [p, x, y, gx, gy] of [
      [0, 9, 34, 35, 8],
      [1, 35, 8, 9, 34],
    ]) {
      if (w.units.filter(u => u.owner === p).length > 24) continue;
      const ids = [];
      for (const r of [
        'melee',
        'melee',
        'ranged',
        k % 2 ? 'cav' : 'ranged',
        k % 3 ? 'caster' : 'siege',
        ...(k % 4 === 1 ? ['hero'] : []),
      ]) {
        if (r === 'hero' && w.units.some(u => u.owner === p && u.def.role === 'hero')) continue;
        const u = w.addUnit(w.type(p, r), p, x + w.rng() * 2, y + w.rng() * 2);
        ids.push(u.id);
      }
      w.order(ids, { t: 'amove', x: gx, y: gy });
    }
  };
  demo = w;
  render.setWorld(w);
  for (let i = 0; i < 330; i++) w.step();
  w.events = [];
  demoAcc = 0;
}
function loop(t) {
  requestAnimationFrame(loop);
  const dt = Math.min(0.1, (t - lastT) / 1000 || 0);
  lastT = t;
  if (game.active) return game.update(dt);
  if (!demo) return;
  demoAcc += dt;
  while (demoAcc > 1 / TPS) {
    demoAcc -= 1 / TPS;
    demo.step();
    for (const e of demo.events) render.fx(e);
    demo.events = [];
  }
  const c = render.cam;
  c.zoom = Math.max(1.25, innerWidth / 1150);
  c.x = 19 + Math.sin(t / 14000) * 1.6;
  c.y = 23.5 + Math.cos(t / 17000) * 1.6;
  render.shake = 0;
  render.draw(demoAcc * TPS, dt, null);
}

// ---- screens ----
const h = (html, on = {}) => {
  scr.innerHTML = html;
  for (const s in on)
    scr.querySelectorAll(s).forEach(e =>
      e.addEventListener('click', ev => {
        audio.play('click');
        on[s](e, ev);
      }),
    );
  scr.querySelector('[autofocus]')?.focus({ preventScroll: true });
};
const camOf = m => CAMPAIGNS.find(c => c.missions.includes(MISSIONS[m])),
  doneIn = c => c.missions.filter(m => save.done[m.id] != null).length,
  nextIn = c => {
    const i = c.missions.findIndex(m => save.done[m.id] == null);
    return i < 0 ? c.missions.length - 1 : i;
  };
function title() {
  current = null;
  if (game.active) game.unload();
  if (!demo) startDemo();
  const camp = c => {
    const n = doneIn(c),
      N = c.missions.length;
    return n >= N ? 'Complete. Replay any mission' : n ? `Next: ${c.missions[nextIn(c)].name}` : c.tag;
  };
  h(
    `<div class="shade"><h1 class="logo">Embermarch</h1><p class="tag">Raise a hall, hold the road, and put out the fire at the end of it.</p><div class="menu">${CAMPAIGNS.map((c, i) => `<button data-c="${i}">Campaign: ${c.name}<small>${camp(c)}</small></button>`).join('')}<button id="s">Skirmish<small>One map, one opponent, either side</small></button><button id="k">How to play</button><button id="o">Settings</button><button data-full-screen hidden>Full screen</button><button id="g" data-all-games>All games</button></div></div>`,
    {
      '[data-c]': e => campaign(+e.dataset.c),
      '#s': skirmish,
      '#k': () => help(title),
      '#o': () => options(title),
      '#g': () => location.assign('../../index.html'),
    },
  );
}
function campaign(ci = 0, sel = nextIn(CAMPAIGNS[ci])) {
  const c = CAMPAIGNS[ci],
    L = c.missions,
    m = L[sel],
    open = i => i === 0 || save.done[L[i - 1].id] != null || save.done[L[i].id] != null;
  h(
    `<div class="shade full"><div class="panel"><h1>${c.name}</h1><p class="lead">${c.side} Finish a mission to open the next.</p><div class="camp"><div class="list">${L.map((q, i) => `<button data-i="${i}" class="${i === sel ? 'on' : ''}" ${open(i) ? '' : 'disabled'}><span class="n">${i + 1}</span><span><b>${q.name}</b><small>${open(i) ? q.place : 'Locked'}</small></span><span class="st">${save.done[q.id] != null ? DIFFS[save.done[q.id]].name : ''}</span></button>`).join('')}</div><div><h1>${m.name}</h1><p class="lead">${m.place}. About ${m.time}.</p>${m.brief.map(p => `<p>${p}</p>`).join('')}<h3>Field notes</h3><ul class="tips">${m.tips.map(t => `<li>${t}</li>`).join('')}</ul><div class="row"><span>Difficulty</span><span class="seg">${DIFFS.map((d, i) => `<button data-d="${i}" class="${i === save.diff ? 'on' : ''}">${d.name}</button>`).join('')}</span></div><div class="row"><button class="go" autofocus>March out</button><button class="plain">Back</button></div></div></div></div></div>`,
    {
      '[data-i]': e => campaign(ci, +e.dataset.i),
      '[data-d]': e => {
        save.diff = +e.dataset.d;
        store();
        campaign(ci, sel);
      },
      '.go': () => begin({ m: MISSIONS.indexOf(m) }),
      '.plain': title,
    },
  );
}
let sk = { map: 'fords', faction: 'm', level: 'normal' };
function skirmish() {
  const seg = (k, o) =>
    `<span class="seg">${o.map(([v, t]) => `<button data-k="${k}" data-v="${v}" class="${sk[k] === v ? 'on' : ''}">${t}</button>`).join('')}</span>`;
  h(
    `<div class="shade full"><div class="panel" style="width:min(680px,100%)"><h1>Skirmish</h1><p class="lead">Destroy every enemy building to win.</p><h3>Map</h3>${seg(
      'map',
      SKIRMISH_MAPS.map(m => [m.id, m.name]),
    )}<p>${SKIRMISH_MAPS.find(m => m.id === sk.map).desc}</p><h3>Your side</h3>${seg('faction', [
      ['m', 'The March'],
      ['c', 'The Cinderborn'],
    ])}<p>${sk.faction === 'm' ? 'Sturdy soldiers and clerics who heal them.' : 'Harder hits, faster beasts and hexfire. Thinner armour.'}</p><h3>Opponent</h3>${seg(
      'level',
      [
        ['easy', 'Easy'],
        ['normal', 'Normal'],
        ['hard', 'Hard'],
      ],
    )}<div class="row"><button class="go" autofocus>Start battle</button><button class="plain">Back</button></div></div></div>`,
    {
      '[data-k]': e => {
        sk[e.dataset.k] = e.dataset.v;
        skirmish();
      },
      '.go': () => begin({ s: { ...sk, seed: 1 + Math.floor(Math.random() * 9999) } }),
      '.plain': title,
    },
  );
}
function begin(c) {
  current = c;
  h(
    `<div class="shade full"><div class="panel small"><h1>${c.s ? 'Preparing the field' : MISSIONS[c.m].name}</h1><p class="lead">Drawing the map…</p></div></div>`,
  );
  setTimeout(() => {
    const w = c.s ? makeSkirmish(c.s) : MISSIONS[c.m].make(DIFFS[save.diff]);
    demo = null;
    game.load(w, c.s ? 'Skirmish' : MISSIONS[c.m].name);
    scr.innerHTML = '';
  }, 40);
}
function togglePause() {
  if (!game.active || game.ended) return;
  if (game.paused) {
    game.paused = false;
    scr.innerHTML = '';
    return;
  }
  game.paused = true;
  h(
    `<div class="shade full"><div class="panel small"><h1>Paused</h1><p class="lead">${game.title}, ${fmt(game.w.time)}</p><div class="menu"><button id="r" autofocus>Resume</button><button id="k">Controls</button><button id="o">Settings</button><button id="a">Restart</button><button id="q">Leave battle</button></div></div></div>`,
    {
      '#r': togglePause,
      '#k': () => help(re),
      '#o': () => options(re),
      '#a': () => begin(current),
      '#q': title,
    },
  );
}
const re = () => {
  game.paused = false;
  togglePause();
};
function showOver(o) {
  const w = game.w,
    a = w.players[0].st,
    b = w.players[1].st,
    m = current.m;
  game.paused = true;
  if (o.win && m != null) {
    save.done[MISSIONS[m].id] = Math.max(save.done[MISSIONS[m].id] ?? 0, save.diff);
    store();
  }
  const C = m == null ? null : camOf(m),
    last = C && MISSIONS[m] === C.missions.at(-1),
    opt = w.objectives.filter(q => q.opt);
  h(
    `<div class="shade full"><div class="panel" style="width:min(620px,100%)"><h1 class="${o.win ? 'win' : 'loss'}">${o.win ? (last ? C.win : 'Victory') : 'Defeat'}</h1><p>${o.reason}</p>${o.win && last ? `<p>${C.epilogue}</p>` : ''}<table><tr><th></th><th>You</th><th>Enemy</th></tr>${[
      ['Units trained', 'trained'],
      ['Enemies defeated', 'kills'],
      ['Units lost', 'lost'],
      ['Buildings razed', 'razed'],
      ['Gold gathered', 'gold'],
    ]
      .map(([t, k]) => `<tr><th>${t}</th><td>${a[k]}</td><td>${b[k]}</td></tr>`)
      .join(
        '',
      )}</table><p class="lead">Time ${fmt(o.time)}${opt.length ? `. Optional goals ${opt.filter(q => q.done).length} of ${opt.length}` : ''}</p><div class="row">${o.win && m != null && !last ? '<button class="go" id="n" autofocus>Next mission</button>' : '<button class="go" id="a" autofocus>' + (o.win ? 'Play again' : 'Try again') + '</button>'}<button class="plain">Main menu</button></div></div></div>`,
    {
      '#n': () => {
        game.unload();
        startDemo();
        campaign(CAMPAIGNS.indexOf(C), C.missions.indexOf(MISSIONS[m]) + 1);
      },
      '#a': () => begin(current.s ? { s: { ...current.s, seed: current.s.seed + 1 } } : current),
      '.plain': title,
    },
  );
}
function help(back) {
  const K = [
    ['Select, or drag a box', 'Left mouse'],
    ['Move, gather, attack, repair', 'Right mouse'],
    ['Attack-move', 'A, then click'],
    ['Queue orders', 'Shift'],
    ['Select all of a type', 'Double-click'],
    ['Select whole army', 'Ctrl + A'],
    ['Set / recall group', 'Ctrl + 1–9 / 1–9'],
    ['Build menu', 'B (worker selected)'],
    ['Stop, Hold, Patrol', 'S, H, P'],
    ['Hero abilities', 'Q, W'],
    ['Find hero', 'Tab'],
    ['Next idle worker', '.'],
    ['Jump to last alert', 'Space'],
    ['Scroll the map', 'Arrows, screen edge, middle-drag'],
    ['Zoom', 'Mouse wheel'],
    ['Health bars on all units', 'Alt'],
    ['Game speed', '+ and −'],
    ['Menu', 'Esc or F10'],
  ];
  h(
    `<div class="shade full"><div class="panel"><h1>How to play</h1><p>Settlers gather gold and wood. Spend it on farms for supply, a barracks for soldiers, then a smithy to open the rest. Scout, pick your fights and burn the enemy down before they do it to you.</p><h3>What beats what</h3><p>Swordsmen and raiders stop cavalry. Cavalry rides down archers, casters and siege. Archers wear down infantry from behind a front line. Siege engines flatten buildings and packed crowds, but need guarding. Units promote after 3 and 8 kills, so keep veterans alive.</p><h3>Controls</h3><div class="keys">${K.map(([a, b]) => `<div><span>${a}</span><kbd>${b}</kbd></div>`).join('')}</div><div class="row"><button class="go" autofocus>Back</button></div></div></div>`,
    { '.go': back },
  );
}
function options(back) {
  const s = save.set;
  h(
    `<div class="shade full"><div class="panel small"><h1>Settings</h1><label class="set"><span>Effects</span><input type="range" id="sfx" min="0" max="1" step=".05" value="${s.sfx}"></label><label class="set"><span>Music</span><input type="range" id="music" min="0" max="1" step=".05" value="${s.music}"></label><label class="set"><span>Scroll speed</span><input type="range" id="scroll" min=".4" max="2" step=".1" value="${s.scroll}"></label><label class="set"><span>Scroll at screen edge</span><input type="checkbox" id="edge" ${s.edge ? 'checked' : ''}></label><div class="row"><button class="go">Done</button></div></div></div>`,
    { '.go': back },
  );
  for (const k of ['sfx', 'music', 'scroll'])
    $('#' + k).oninput = e => {
      s[k] = +e.target.value;
      Object.assign(audio.vol, { sfx: s.sfx, music: s.music });
      audio.apply();
      store();
    };
  $('#sfx').onchange = () => audio.play('ready');
  $('#edge').onchange = e => {
    s.edge = e.target.checked;
    store();
  };
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden && game.active && !game.paused && !game.ended && !window.__keepRunning) togglePause();
});
window.embermarch = { game, render, audio, begin, save }; // handy in the console
title();
requestAnimationFrame(loop);

// ---- controller ----
usePad({
  // The title, the campaigns and the pause menu are all shades over the map.
  play: () => !document.querySelector('.shade'),
  a: ['press', 'Choose'],
  x: ['menu press', 'Send there'],
  right: ['arrows', 'Move the view'],
  b: ['Escape', 'Let go'],
  y: ['#idle', 'Find an idle worker'],
  start: ['F10', 'Menu'],
});
