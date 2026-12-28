// Minimal static server for development. Listens on this machine only.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const port = Number(process.env.PORT) || 5173;
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.md': 'text/plain' };
http
  .createServer(async (req, res) => {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (p.endsWith('/')) p += 'index.html';
    const f = path.join(root, p);
    if (!f.startsWith(root + path.sep)) {
      res.writeHead(403).end();
      return;
    }
    try {
      const b = await readFile(f);
      res
        .writeHead(200, {
          'content-type': (mime[path.extname(f)] || 'application/octet-stream') + '; charset=utf-8',
          'cache-control': 'no-store',
        })
        .end(b);
    } catch {
      res.writeHead(404).end('not found');
    }
  })
  .listen(port, '127.0.0.1', () => console.log(`Embermarch: http://localhost:${port}`));
