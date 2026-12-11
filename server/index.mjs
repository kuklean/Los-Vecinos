import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { readFile, writeFile, rename, stat } from 'node:fs/promises';
import { extname } from 'node:path';
import { fetchRoster } from './acf.mjs';

const seed = new URL('../data/roster.seed.json', import.meta.url);
const cache = new URL('../data/roster.local.json', import.meta.url);
const pendingFile = new URL('../data/roster.local.json.tmp', import.meta.url);
const publicDir = new URL('../public/', import.meta.url);
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.png': 'image/png' };
const assets = new Set(['/index.html', '/style.css', '/app.mjs', '/config.mjs', '/state.mjs',
  '/graphics.mjs', '/export.mjs', '/i18n.mjs', '/assets/los-vecinos.png']);
const readJson = async (file) => JSON.parse(await readFile(file, 'utf8'));

let roster = await readJson(cache).catch((error) => {
  if (error.code !== 'ENOENT') console.error('Roster cache:', error.message);
  return readJson(seed);
});
let nextRequest = 0;
let refreshPromise;

async function refresh() {
  const latest = await fetchRoster();
  await writeFile(pendingFile, JSON.stringify(latest, null, 2) + '\n', 'utf8');
  await rename(pendingFile, cache);
  roster = latest;
}

function json(res, status, value) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(value));
}

const server = createServer(async (req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Content-Security-Policy', "default-src 'self'; img-src 'self' blob: data:; style-src 'self'; script-src 'self'; object-src 'none'; frame-ancestors 'none'");
  try {
    const url = new URL(req.url, 'http://localhost');
    if (url.pathname === '/api/roster' && req.method === 'GET') return json(res, 200, roster);

    if (url.pathname === '/api/roster/refresh' && req.method === 'POST') {
      if (req.headers['sec-fetch-site'] === 'cross-site' || req.headers['x-lineup-refresh'] !== '1') {
        return json(res, 403, { error: 'forbidden' });
      }
      if (!refreshPromise) {
        if (Date.now() < nextRequest) return json(res, 429, { error: 'rate' });
        refreshPromise = refresh().finally(() => {
          nextRequest = Date.now() + 10_000;
          refreshPromise = null;
        });
      }
      try {
        await refreshPromise;
        return json(res, 200, roster);
      } catch (error) {
        console.error('ACF refresh:', error.message);
        return json(res, 502, { error: 'upstream' });
      }
    }

    const path = url.pathname === '/' ? '/index.html' : url.pathname;
    if (!assets.has(path) || !['GET', 'HEAD'].includes(req.method)) return json(res, 404, { error: 'not_found' });
    const file = new URL(path.slice(1), publicDir);
    const { size } = await stat(file);
    res.writeHead(200, { 'Content-Type': types[extname(path)], 'Content-Length': size, 'Cache-Control': 'no-cache' });
    if (req.method === 'HEAD') return res.end();
    createReadStream(file).on('error', () => res.destroy()).pipe(res);
  } catch (error) {
    console.error(error.message);
    if (!res.headersSent) json(res, 500, { error: 'server' });
    else res.destroy();
  }
});
const port = Number(process.env.PORT || 8765);
server.listen(port, '127.0.0.1', () => console.log('Los Vecinos Lineup Builder — http://127.0.0.1:' + server.address().port));
