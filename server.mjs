import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { ArenaError, createCompetition } from './lib/competition.mjs';
import { getRound } from './lib/rounds.mjs';

const STATIC = new Map([
  ['/', ['public/index.html', 'text/html; charset=utf-8']],
  ['/arena.css', ['public/arena.css', 'text/css; charset=utf-8']],
  ['/arena.mjs', ['public/arena.mjs', 'text/javascript; charset=utf-8']],
  ['/model.mjs', ['public/model.mjs', 'text/javascript; charset=utf-8']],
  ['/titan.svg', ['public/titan.svg', 'image/svg+xml']],
  ['/playback.mjs', ['public/playback.mjs', 'text/javascript; charset=utf-8']],
  ['/studio.mjs', ['public/studio.mjs', 'text/javascript; charset=utf-8']],
  ['/director.mjs', ['public/director.mjs', 'text/javascript; charset=utf-8']],
  ['/bolt.svg', ['vendor/webedithor/public/favicon.svg', 'image/svg+xml']],
]);
const ARENA_POLICY = "default-src 'self'; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'; frame-ancestors 'self'; form-action 'none'";
const PREVIEW_POLICY = "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; font-src data:; media-src data:; base-uri 'none'; form-action 'none'; sandbox allow-scripts";
const PREVIEW_PATH = /^\/previews\/(0[1-3])\/([a-f0-9-]{36})\/index\.html$/;

// Only the sandboxed HTTP preview receives this switch. The exported file stays intact.
const PAUSE_PREVIEW = `<script>
(() => {
  const style = document.createElement('style');
  style.textContent = '*,*::before,*::after{animation-play-state:paused!important}';
  addEventListener('message', e => {
    if (e.source !== parent || typeof e.data?.arenaPaused !== 'boolean') return;
    if (e.data.arenaPaused) document.head.append(style);
    else style.remove();
  });
})();
</script>`;

function send(response, status, body, type, policy = ARENA_POLICY) {
  response.writeHead(status, {
    'Content-Type': type,
    'Cache-Control': 'no-store',
    'Content-Security-Policy': policy,
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
  });
  response.end(body);
}

function json(response, status, data) {
  send(response, status, JSON.stringify(data), 'application/json; charset=utf-8');
}

async function requestJson(request) {
  if (request.headers['content-type']?.split(';')[0] !== 'application/json') {
    throw new ArenaError('Usa Content-Type: application/json.', 415);
  }
  if (request.headers.origin && request.headers.origin !== `http://${request.headers.host}`) {
    throw new ArenaError('La operación requiere el origen local de la Arena.', 403);
  }
  let length = 0;
  const chunks = [];
  for await (const chunk of request.iterator({ destroyOnReturn: false })) {
    length += chunk.length;
    if (length > 32 * 1024) {
      request.resume();
      throw new ArenaError('La solicitud supera 32 KiB.', 413);
    }
    chunks.push(chunk);
  }
  let data;
  try {
    data = JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    throw new ArenaError('JSON de solicitud inválido.', 400);
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new ArenaError('Se espera un objeto JSON.', 400);
  return data;
}

export async function startArena({ roundId, port, dataDirectory, demo = false, prepareDemo } = {}) {
  if (prepareDemo && (!demo || !dataDirectory)) throw new Error('La reproducción requiere un directorio DEMO independiente.');
  const round = getRound(roundId);
  const location = dataDirectory ?? new URL(`./${round.directory}/`, import.meta.url);
  const directory = location instanceof URL ? fileURLToPath(location) : location;
  const competition = await createCompetition(directory, { demo, round });
  const show = prepareDemo && await prepareDemo(competition, directory);
  const server = createServer(async (request, response) => {
    try {
      const address = server.address();
      if (![ `127.0.0.1:${address.port}`, `localhost:${address.port}` ].includes(request.headers.host)) {
        throw new ArenaError('Usa la dirección local de la Arena.', 403);
      }
      const { pathname } = new URL(request.url, `http://${request.headers.host}`);
      if (request.method === 'GET') {
        if (pathname === '/api/state') return json(response, 200, show ? {...show.intro, serverNow:Date.now()} : competition.snapshot());
        if (show && pathname === '/api/rehearsal') return json(response, 200, show.timeline);
        const asset = STATIC.get(pathname);
        if (asset) return send(response, 200, await readFile(new URL(asset[0], import.meta.url)), asset[1]);
        const match = PREVIEW_PATH.exec(pathname);
        const file = match && (show || competition).preview(match[1], match[2]);
        if (file) return send(response, 200, (await readFile(file, 'utf8')) + PAUSE_PREVIEW, 'text/html; charset=utf-8', PREVIEW_POLICY);
      }
      if (show && request.method === 'POST') throw new ArenaError('DEMO de solo lectura.', 405);
      if (request.method === 'POST' && pathname === '/api/signal') {
        await requestJson(request);
        await competition.signal();
        return json(response, 200, competition.snapshot());
      }
      if (request.method === 'POST' && pathname === '/api/control') {
        const body = await requestJson(request);
        const result = await competition.command(body.action, body);
        return json(response, 200, { ok: true, result });
      }
      throw new ArenaError('Recurso no encontrado.', 404);
    } catch (error) {
      if (error instanceof ArenaError) return json(response, error.code, { error: error.message });
      console.error(error);
      return json(response, 500, { error: 'No se pudo completar la operación. Consulta la salida del servidor.' });
    }
  });
  await new Promise((accept, reject) => {
    server.once('error', reject);
    server.listen(port ?? round.port, '127.0.0.1', () => {
      server.removeListener('error', reject);
      accept();
    });
  });
  return { server, url: `http://127.0.0.1:${server.address().port}`, dataDirectory: directory };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    const round = getRound(process.argv[2]);
    const port = Number(process.env.ARENA_PORT || round.port);
    const { url } = await startArena({ roundId: round.id, port });
    console.log(`WebEdiThor ARENA #${round.id} · ${url}`);
  } catch (error) {
    console.error(`No se pudo iniciar WebEdiThor ARENA. ${error.message}`);
    process.exitCode = 1;
  }
}
