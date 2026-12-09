// Static server for public/, reachable from this machine only.
// The port is fixed on purpose: the browser ties saved decks to the address, so
// a different port would look like an empty app.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('./public/', import.meta.url));
const PORT = 4747;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' };
const CSP = "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";

/** URL path → file inside public/, or null if it points anywhere else. */
export function resolveFile(urlPath) {
  let p;
  try { p = decodeURIComponent(urlPath); } catch { return null; }
  if (p.includes('\0')) return null;
  const file = path.resolve(ROOT, `.${p === '/' ? '/index.html' : p.replaceAll('\\', '/')}`);
  return file.startsWith(path.resolve(ROOT) + path.sep) ? file : null;
}

export const server = createServer(async (req, res) => {
  const file = resolveFile(req.url.split('?')[0]);
  try {
    if (!file) throw new Error('outside public');
    const body = await readFile(file);
    res.writeHead(200, {
      'Content-Type': `${TYPES[path.extname(file)] ?? 'application/octet-stream'}; charset=utf-8`,
      'Content-Security-Policy': CSP, 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-store',
    });
    res.end(body);
  } catch { res.writeHead(404).end('Not found'); }
});

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  server.on('error', (e) => {
    console.error(e.code === 'EADDRINUSE' ? `Port ${PORT} is busy. Riverbank may already be running: http://127.0.0.1:${PORT}` : e.message);
    process.exit(1);
  });
  server.listen(PORT, '127.0.0.1', () => console.log(`Riverbank: http://127.0.0.1:${PORT}`));
}
