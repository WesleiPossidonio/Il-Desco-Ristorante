// Local simulation of the deploy: reads the same Netlify header/redirect declarations.
// Not a replacement for validating Netlify's real response after authorized publication.
import { createServer as createHttpServer } from 'node:http';
import { createServer as createHttpsServer } from 'node:https';
import { readFile, stat } from 'node:fs/promises';
import { resolve, join, extname, sep } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const dist = join(root, 'dist');
const toml = await readFile(join(root, 'netlify.toml'), 'utf8');
const blocks = toml.split(/(?=^\[\[(?:headers|redirects)\]\]$)/m);
const entries = blocks.map(block => ({
  kind: block.match(/^\[\[(headers|redirects)\]\]/)?.[1],
  from: block.match(/^from = "([^"]+)"/m)?.[1],
  to: block.match(/^to = "([^"]+)"/m)?.[1],
  status: Number(block.match(/^status = (\d+)/m)?.[1]),
  for: block.match(/^for = "([^"]+)"/m)?.[1],
  values: Object.fromEntries([...block.matchAll(/^  ([\w-]+) = "([^"]+)"/gm)].map(x => [x[1], x[2]]))
}));
const matches = (pattern, path) => pattern === path || (pattern?.includes('*') && new RegExp('^' + pattern.split('*').map(part => part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('.*') + '$').test(path));
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.xml': 'application/xml', '.txt': 'text/plain', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.pdf': 'application/pdf' };

const tls = process.env.TEST_TLS_CERT && process.env.TEST_TLS_KEY;
const serve = tls ? createHttpsServer : createHttpServer;
const options = tls ? { cert: await readFile(process.env.TEST_TLS_CERT), key: await readFile(process.env.TEST_TLS_KEY) } : null;
serve(options, async (req, res) => {
  try {
    const path = new URL(req.url, 'http://localhost').pathname;
    for (const entry of entries.filter(x => x.kind === 'headers' && matches(x.for, path))) {
      for (const [name, value] of Object.entries(entry.values)) res.setHeader(name, value);
    }
    const redirect = entries.find(x => x.kind === 'redirects' && x.from === path);
    if (redirect) { res.writeHead(redirect.status, { Location: redirect.to }); res.end(); return; }
    const target = resolve(dist, '.' + (path === '/' ? '/index.html' : path));
    if (!target.startsWith(dist + sep)) { res.writeHead(404); res.end(); return; }
    let file = target, status = 200;
    try { if (!(await stat(file)).isFile()) throw Error('not file'); }
    catch { file = join(dist, '404.html'); status = 404; }
    if (status === 404) res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
    res.setHeader('Content-Type', types[extname(file)] || 'application/octet-stream');
    res.writeHead(status);
    if (req.method !== 'HEAD') res.end(await readFile(file)); else res.end();
  } catch (error) { console.error(error); res.writeHead(500); res.end(); }
}).listen(Number(process.env.TEST_PORT || 4173), '127.0.0.1', () => console.log(`Production simulation on ${tls ? 'https' : 'http'}://127.0.0.1:${process.env.TEST_PORT || 4173}`));