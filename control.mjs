import { readFile } from 'node:fs/promises';
import { getRound } from './lib/rounds.mjs';

const args = process.argv.slice(2);
const roundId = args[0] === '--round' ? args.splice(0, 2)[1] ?? '' : '001';
const [action, idOrMessage, ...words] = args;
const usage = `WebEdiThor ARENA · Control local
  node control.mjs status
  node control.mjs begin
  node control.mjs start 01
  node control.mjs publish 01
  node control.mjs finish 01
  node control.mjs fail 01 "Motivo observado"
  node control.mjs message "Mensaje del coordinador"
  node control.mjs judge evaluacion.json
  node control.mjs --round 003 publish 01 --partial
  node control.mjs --round 002 status
  node control.mjs --round 002 start 01 gpt-6-sol medium`;

try {
  if (!action || action === '--help') {
    console.log(usage);
  } else {
    const round = getRound(roundId);
    const port = Number(process.env.ARENA_PORT || round.port);
    if (!Number.isInteger(port) || port < 1 || port > 65535) throw Error('Puerto local inválido.');
    const base = `http://127.0.0.1:${port}`;
    const payload = { action };
    if (['start', 'publish', 'finish', 'fail'].includes(action)) {
      if (!['01', '02', '03'].includes(idOrMessage)) throw new Error('Indica un agente (01, 02 o 03).');
      payload.id = idOrMessage;
    }
    if (action === 'publish') payload.partial = words.includes('--partial');
    if (action === 'start') [payload.model, payload.effort] = words;
    if (action === 'message') payload.message = [idOrMessage, ...words].join(' ');
    if (action === 'fail') payload.message = words.join(' ');
    if (action === 'judge') {
      if (!idOrMessage) throw new Error('Indica la ruta del archivo de evaluación.');
      payload.reviews = JSON.parse((await readFile(idOrMessage, 'utf8')).replace(/^\uFEFF/, '')).reviews;
    }
    const status = await fetch(`${base}/api/state`, { redirect:'error', signal:AbortSignal.timeout(4000) });
    if (!status.ok) throw Error('No se pudo identificar la Arena local.');
    const state = await status.json();
    if (state.demo !== false || state.rehearsal) throw Error('Control bloqueado. Este servidor es una DEMO. Abre la Arena real.');
    if (state.round?.id !== round.id) throw Error(`El servidor no corresponde a la ronda ${round.id}.`);
    if (action === 'status') {
      console.log(JSON.stringify(state, null, 2));
    } else {
      const response = await fetch(`${base}/api/control`, {
        method: 'POST', redirect: 'error', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      console.log(JSON.stringify(data, null, 2));
    }
  }
} catch (error) {
  console.error(error.cause?.code === 'ECONNREFUSED' ? `Inicia la Arena con node server.mjs ${roundId}.` : error.message);
  process.exitCode = 1;
}
