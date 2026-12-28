import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { startArena } from './server.mjs';
import { prepareDemo } from './lib/rehearsal.mjs';

const dataDirectory = await mkdtemp(join(tmpdir(),'arena-rehearsal-'));
console.log('DEMO · Preparando seis exportaciones de VOLT con la CLI local…');
const {url} = await startArena({roundId:'003',port:4180,demo:true,dataDirectory,prepareDemo});
console.log('DEMO · Abre', url, 'y pulsa VER DEMO. Archivos temporales en', dataDirectory);
