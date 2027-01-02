// Checks that the landing page, icons, notes and published files match the games. Usage: npm run check
// It builds every game in memory and compares it with dist/<slug>/index.html, so it needs "npm install" first.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkLinks } from './assets.mjs';
import { build } from './publish.mjs';

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// Git may change line endings when it checks a file out, which does not matter to the games.
const read = (...file) => readFileSync(path.join(repo, ...file), 'utf8').replaceAll('\r\n', '\n');
const has = (...file) => existsSync(path.join(repo, ...file));
const problems = [];
const need = (ok, problem) => { if (!ok) problems.push(problem); };

const games = readdirSync(path.join(repo, 'games'), { withFileTypes: true }).filter(f => f.isDirectory()).map(f => f.name);
const page = read('index.html');
const notes = read('CLAUDE.md');
const { scripts } = JSON.parse(read('package.json'));
const tiles = [...page.matchAll(/<a class="tile" href="([^"]+)"[\s\S]*?<img src="([^"]+)"/g)].map(([, href, icon]) => ({ href, icon }));
const hrefs = tiles.map(t => t.href);

for (const slug of games) {
  need(hrefs.includes(`dist/${slug}/`), `${slug}: no tile on the landing page (see LANDING.md)`);
  need(has('games', slug, 'CLAUDE.md'), `${slug}: no CLAUDE.md`);
  need(notes.includes(`\`games/${slug}\``), `${slug}: not in the table in the root CLAUDE.md`);
  need(scripts[`publish:${slug}`], `${slug}: no publish:${slug} script in package.json`);
  need(scripts['publish:all'].split(' && ').includes(`npm run publish:${slug}`), `${slug}: not in publish:all in package.json`);
}
for (const { href, icon } of tiles) {
  if (href === 'shared/assets/') { need(has(href, 'index.html') && has(icon), `${href}: the page or its icon does not exist`); continue; } // The model library is no game.
  const slug = href.replace(/^dist\//, '').replace(/\/$/, '');
  need(hrefs.indexOf(href) === hrefs.lastIndexOf(href), `${slug}: more than one tile`);
  need(icon === `icons/${slug}.svg` && has(icon), `${slug}: its icon should be icons/${slug}.svg`);
  if (has(href, 'index.html')) continue;
  need(games.includes(slug), `${slug}: its tile opens ${href}, which does not exist`);
}
// What makes the site installable and playable offline.
const manifest = JSON.parse(read('manifest.json'));
for (const { src } of manifest.icons) need(has(src), `manifest.json: ${src} does not exist`);
need(manifest.icons.some(i => i.purpose === 'maskable'), 'manifest.json: no maskable icon for Android');
need(has('app', 'icon-180.png') && page.includes('href="app/icon-180.png"'), 'index.html: no home screen icon for iPad');
need(page.includes("register('sw.js')") && has('sw.js'), 'index.html: does not register sw.js');
need(page.includes("'shared/pad.js', ...all") && page.includes('usePad(') && read('sw.js').includes("'shared/pad.js'"), 'index.html and sw.js: no controller on the landing page, or not offline');
for (const slug of games) need(has('dist', slug, 'index.html') && read('dist', slug, 'index.html').includes('../../index.html'), `${slug}: no link back to the landing page, so an installed player is stuck in it`);
for (const slug of games.filter(slug => has('dist', slug, 'index.html'))) {
  const file = read('dist', slug, 'index.html');
  need(file.includes('data-full-screen') && file.includes('requestFullscreen'), `${slug}: no full screen button (see NEW-GAME.md)`);
  need(file.includes('padCursor'), `${slug}: no controller (see CONTROLLER.md)`);
}
for (const slug of readdirSync(path.join(repo, 'dist'))) need(games.includes(slug), `dist/${slug}: there is no such game`);
for (const icon of readdirSync(path.join(repo, 'icons'))) need(tiles.some(t => t.icon === `icons/${icon}`), `icons/${icon}: no tile uses it`);

// The library of 3D models: an up to date catalogue, and each game with the packs it uses. "npm run assets" also builds them.
problems.push(...checkLinks());

await Promise.all(games.map(async slug => {
  if (!has('dist', slug, 'index.html')) need(false, `${slug}: not published. Run npm run publish:${slug}`);
  else need((await build(path.join(repo, 'games', slug))).replaceAll('\r\n', '\n') === read('dist', slug, 'index.html'), `${slug}: changed since it was published. Run npm run publish:${slug}`);
}));

if (problems.length) {
  console.error(problems.sort().join('\n'));
  process.exitCode = 1;
} else console.log(`${games.length} games: all published, up to date and on the landing page.`);
