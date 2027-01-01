// Turns a game's index.html into one self-contained file, dist/<slug>/index.html in the repo root.
// Local styles and scripts are minified and inlined. Imports from npm packages, such as three, are bundled in.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const esbuild = await import('esbuild').catch(() => {
  console.error('The build tools are missing. Run "npm install" in the repo root first.');
  process.exit(1);
});

const attr = (attrs, name) => attrs.match(new RegExp(`\\b${name}="([^"]*)"`))?.[1];
const isRemote = url => /^(https?:)?\/\//.test(url);

// The source page and the published file must run the same version of a library.
function checkVersions(importmap) {
  const { devDependencies } = createRequire(import.meta.url)(path.join(repo, 'package.json'));
  for (const url of Object.values(JSON.parse(importmap).imports)) {
    const [, name, version] = url.match(/\/npm\/((?:@[^/]+\/)?[^@/]+)@([^/]+)\//) ?? [];
    if (!name) throw new Error(`Cannot tell the package and version of ${url}`);
    if (devDependencies[name] !== version)
      throw new Error(`index.html uses ${name} ${version}, but package.json has ${devDependencies[name]}`);
  }
}

// Bundles an ES module. The result is a plain script, so it runs in page order and from file://.
async function bundle(entry) {
  const result = await esbuild.build({
    ...entry,
    bundle: true,
    minify: true,
    write: false,
    format: 'iife',
    banner: { js: '"use strict";' },
    logLevel: 'warning',
  });
  return result.outputFiles[0].text;
}

async function script(dir, attrs, code) {
  const type = attr(attrs, 'type');
  const src = attr(attrs, 'src');
  if (type === 'importmap') {
    checkVersions(code);
    return '';
  }
  if (src && isRemote(src)) throw new Error(`Cannot inline the remote script ${src}`);

  let js;
  if (type === 'module') {
    js = await bundle(
      src ? { entryPoints: [path.join(dir, src)] } : { stdin: { contents: code, resolveDir: dir } },
    );
  } else {
    // Classic scripts share globals, so each stays a script of its own.
    const text = src ? await readFile(path.join(dir, src), 'utf8') : code;
    js = (await esbuild.transform(text, { minify: true })).code;
  }
  if (/<\/script/i.test(js)) throw new Error(`${src ?? 'An inline script'} contains a closing script tag`);
  return `<script>${js.trim()}</script>\n`;
}

async function style(dir, tag) {
  const href = attr(tag, 'href');
  if (attr(tag, 'rel') !== 'stylesheet' || isRemote(href)) return tag;
  const css = await readFile(path.join(dir, href), 'utf8');
  return `<style>${(await esbuild.transform(css, { loader: 'css', minify: true })).code.trim()}</style>\n`;
}

async function replaceAsync(text, pattern, fn) {
  const parts = [];
  let end = 0;
  for (const match of text.matchAll(pattern)) {
    parts.push(text.slice(end, match.index), await fn(...match));
    end = match.index + match[0].length;
  }
  return parts.join('') + text.slice(end);
}

// The published page for the game in this folder, as text.
export async function build(dir) {
  let html = await readFile(path.join(dir, 'index.html'), 'utf8');
  html = html.replace(/<!-- dev-only -->[\s\S]*?<!-- \/dev-only -->\r?\n?/g, '');
  html = await replaceAsync(html, /<link\b[^>]*rel="stylesheet"[^>]*>\r?\n?/g, tag => style(dir, tag));
  html = await replaceAsync(html, /<script\b([^>]*)>([\s\S]*?)<\/script>\r?\n?/g, (_, attrs, code) =>
    script(dir, attrs, code),
  );
  // A published game may be copied elsewhere, where links to the landing page lead nowhere. So they show only in its
  // place on the site, dist/<slug>/, and never from a file on disk.
  html = html.replace('</head>', () => `<script>if(/^http/.test(location.protocol)&&/\\/dist\\/${path.basename(dir)}\\/(index\\.html)?$/.test(location.pathname))document.documentElement.dataset.onSite=""</script>\n<style>:root:not([data-on-site]) [data-all-games]{display:none!important}</style>\n</head>`);
  // Git may check a game out with Windows line endings. The published file should be the same either way.
  return html.replaceAll('\r\n', '\n');
}

export async function publish(gameUrl) {
  const dir = path.dirname(fileURLToPath(gameUrl));
  const html = await build(dir);
  const out = path.join(repo, 'dist', path.basename(dir), 'index.html');
  await mkdir(path.dirname(out), { recursive: true });
  await writeFile(out, html);
  console.log(`${path.relative(process.cwd(), out)}  ${(Buffer.byteLength(html) / 1024).toFixed(0)} KB`);
}
