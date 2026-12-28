// Bundles src/ into one self-contained dist/index.html. Each module becomes a function scope.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'),
  seen = new Set(),
  exported = {},
  out = [];
const id = f => 'mod_' + path.basename(f, '.js');
async function add(f) {
  if (seen.has(f)) return;
  seen.add(f);
  let s = await readFile(path.join(root, 'src', f), 'utf8');
  const deps = [],
    names = [];
  s = s.replace(/^import \{([^}]+)\} from '\.\/([^']+)';?$/gm, (_, n, d) => {
    // A trailing comma leaves an empty last name.
    deps.push([d, n.split(',').map(x => x.trim().split(' ')[0]).filter(Boolean)]);
    return `const {${n.replace(/ as /g, ': ')}} = ${id(d)};`;
  });
  s = s
    .replace(/^export (const|class|function\*?|let) (\w+)/gm, (_, k, n) => {
      names.push(n);
      return `${k} ${n}`;
    })
    .replace(/^export \{([^}]+)\};?$/gm, (_, n) => {
      names.push(...n.split(',').map(x => x.trim()).filter(Boolean));
      return '';
    });
  exported[f] = names;
  if (/^\s*(import|export)\b/m.test(s)) throw new Error('Unsupported import/export in ' + f);
  for (const [d, want] of deps) {
    await add(d);
    // `export const A = 1, B = 2` only registers A, so check every import is really there.
    for (const n of want)
      if (!exported[d].includes(n))
        throw new Error(`${f} imports ${n}, which ${d} does not export on its own line`);
  }
  out.push(`const ${id(f)} = (() => {\n${s}\nreturn { ${names.join(', ')} };\n})();`);
}
await add('main.js');
const js = out.join('\n');
if (js.includes('</script')) throw new Error('Script contains a closing tag');
const css = await readFile(path.join(root, 'src/style.css'), 'utf8');
let html = await readFile(path.join(root, 'index.html'), 'utf8');
html = html
  .replace(/<!-- dev-only -->.*?<!-- \/dev-only -->\r?\n/s, '')
  .replace('<link rel="stylesheet" href="src/style.css">', () => `<style>\n${css}</style>`)
  .replace(
    '<script type="module" src="src/main.js"></script>',
    () => `<script type="module">\n${js}\n</script>`,
  );
if (html.includes('dev-only') || html.includes('src/main.js') || html.includes('src/style.css'))
  throw new Error('index.html markup changed; update tools/build.mjs');
await mkdir(path.join(root, 'dist'), { recursive: true });
await writeFile(path.join(root, 'dist/index.html'), html);
console.log(`dist/index.html ${(html.length / 1024).toFixed(0)} KB`);
