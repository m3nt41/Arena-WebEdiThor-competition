import { describe, readEntry } from './build.mjs';
import { execFile } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, writeFile, lstat } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { AGENTS, CRITERIA, TERMINAL } from '../public/model.mjs';

const runFile = promisify(execFile);
const vendor = fileURLToPath(new URL('../vendor/webedithor/', import.meta.url));
const executable = join(vendor, 'cli', 'bin', 'webedithor.js');
export const COMMIT = '83a0342b760265aeb98bc9550393f856add7c3d4';

export class ArenaError extends Error {
  constructor(message, code = 409) {
    super(message);
    this.code = code;
  }
}

async function runWebEdiThor(...args) {
  const options = { cwd: vendor, encoding: 'utf8', timeout: 45_000, maxBuffer: 4 * 1024 * 1024, windowsHide: true };
  try {
    const { stdout } = await runFile(process.execPath, [executable, ...args], options);
    return { code: 0, stdout };
  } catch (error) {
    if (typeof error.code === 'number') return { code: error.code, stdout: error.stdout, stderr: error.stderr };
    throw new Error(`La CLI no terminó la operación ${args[0]}.`, { cause: error });
  }
}

async function jsonOrNull(path) {
  try {
    return JSON.parse(await readFile(path, 'utf8'));
  } catch (error) {
    if (error.code === 'ENOENT') return null;
    throw error;
  }
}

function validText(value, limit = 500) {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > limit) {
    throw new ArenaError(`Escribe un texto de 1 a ${limit} caracteres.`, 400);
  }
  return value.trim();
}

function record(state, type, message, agent = null, cue) {
  const event = { id: state.events.length + 1, at: new Date().toISOString(), type, message, cue, agent: agent?.id ?? null };
  state.events.push(event);
  if (agent) agent.lastEvent = event;
  return event.at;
}

function closeRound(state) {
  if (state.agents.every((agent) => TERMINAL.includes(agent.status))) {
    state.phase = 'judging';
    state.endedAt = record(state, 'COORDINADOR', 'La ronda terminó. El jurado está evaluando las entregas.', null, 'ALL AGENTS FINISHED');
  }
}

function judge(state, reviews) {
  if (!reviews || typeof reviews !== 'object' || Array.isArray(reviews)) {
    throw new ArenaError('El archivo del jurado necesita un objeto reviews.', 400);
  }
  const completed = state.agents.filter((agent) => agent.status === 'COMPLETED');
  if (Object.keys(reviews).length !== completed.length) {
    throw new ArenaError('Incluye una evaluación por cada agente con una entrega completada.', 400);
  }
  return completed.map(({ id }) => {
    const review = reviews[id];
    if (!review) throw new ArenaError(`Falta la evaluación del agente ${id}.`, 400);
    const scores = CRITERIA.map(({ key, max, label }) => {
      const score = review.scores?.[key];
      if (!Number.isInteger(score?.points) || score.points < 0 || score.points > max) {
        throw new ArenaError(`Puntuación inválida para ${label} del agente ${id}.`, 400);
      }
      return { key, points: score.points, note: validText(score.note) };
    });
    return { id, scores, total: scores.reduce((sum, score) => sum + score.points, 0), verdict: validText(review.verdict) };
  }).sort((a, b) => b.total - a.total
    || b.scores[3].points - a.scores[3].points
    || b.scores[0].points - a.scores[0].points
    || a.id.localeCompare(b.id)).map((review, index) => ({ ...review, place: index + 1 }));
}

export async function createCompetition(dataDirectory, { demo = false, round }) {
  const root = resolve(dataDirectory);
  const stateFile = join(root, 'state.json');
  const staging = join(root, 'runs');
  if ((await readFile(join(vendor, '..', 'webedithor.commit'), 'utf8')).trim() !== COMMIT) {
    throw new Error(`El entorno requiere el commit ${COMMIT} de WebEdiThor.`);
  }
  const local = AGENTS.map(({ id }) => join(root, 'entries', id));
  await Promise.all(local.map((dir) => mkdir(dir, { recursive: true })));
  let state = await jsonOrNull(stateFile) ?? {
    roundId: round.id, demo, phase: 'intro', requestedAt: null, startedAt: null, endedAt: null, events: [], results: [],
    agents: AGENTS.map(({ id }) => ({ id, status: 'WAITING', startedAt: null, endedAt: null, lastEvent: null, revision: null, ready: false })),
  };
  if ((state.roundId ?? '001') !== round.id) throw new Error('El directorio de competición pertenece a otra ronda.');
  if (state.demo !== demo) throw new Error('El estado de demostración y el estado de competición deben estar en carpetas distintas.');

  let pending = Promise.resolve();
  function modify(change) {
    const request = pending.then(async () => {
      const next = structuredClone(state);
      const result = await change(next);
      if (result?.unchanged) return result;
      const temp = join(root, `state-${randomUUID()}.tmp`);
      await writeFile(temp, JSON.stringify(next, null, 2));
      await rename(temp, stateFile);
      state = next;
      return result;
    });
    pending = request.catch(() => {});
    return request;
  }

  if (state.agents.some(({ status }) => status === 'VALIDATING' || status === 'EXPORTING')) {
    await modify((next) => {
      for (const agent of next.agents.filter(({ status }) => status === 'VALIDATING' || status === 'EXPORTING')) {
        agent.status = 'DESIGNING';
        record(next, 'ERROR', 'El servidor se reinició durante el procesamiento. Vuelve a enviar el proyecto.', agent);
      }
    });
  }

  function getAgent(next, id) {
    const agent = next.agents.find((entry) => entry.id === id);
    if (!agent) throw new ArenaError('Identificador de agente desconocido.', 400);
    if (next.phase !== 'running') throw new ArenaError('La ronda debe estar en curso.');
    return agent;
  }

  const entry = id => join(root, 'entries', id, 'page.json');

  async function publish(id, partial = false) {
    const run = randomUUID();
    let version, input, previous;
    const cached = await modify(async next => {
      const agent = getAgent(next, id);
      if (agent.status !== 'DESIGNING') throw new ArenaError('El agente debe estar diseñando para enviar una revisión.');
      previous = agent.revision;
      try {
        input = await readEntry(entry(id), ArenaError);
      } catch (error) {
        agent.ready = false;
        delete agent.rejectedHash;
        record(next, 'ERROR', error instanceof ArenaError ? error.message : 'Error de lectura.', agent, 'VALIDATION FAILED');
        return { error };
      }
      if (agent.rejectedHash === input.hash && agent.lastEvent?.cue === 'VALIDATION FAILED') {
        throw new ArenaError(agent.lastEvent.message, 422);
      }
      delete agent.rejectedHash;
      if (previous?.hash === input.hash) {
        if (previous.partial === partial && agent.ready === !partial) return { unchanged: previous };
        previous.partial = partial;
        agent.ready = !partial;
        record(next, 'AGENTE', 'Revisión válida reutilizada sin volver a exportar.', agent);
        return { reused: previous };
      }
      version = (previous?.version ?? 0) + 1;
      agent.status = 'VALIDATING';
      agent.ready = false;
      record(next, 'VALIDACIÓN', `Validando la propuesta para la revisión ${version} con check --strict.`, agent);
    });
    if (cached?.error) throw cached.error;
    if (cached) return cached.unchanged ?? cached.reused;
    const directory = join(staging, id, run);
    const source = join(directory, 'page.json');
    const output = join(directory, 'index.html');
    let validating = true;
    try {
      await mkdir(directory, { recursive: true });
      await writeFile(source, input.snapshot);

      const checked = await runWebEdiThor('check', source, '--strict', '--json');
      const validation = JSON.parse(checked.stdout || '{}');
      await writeFile(join(directory, 'check.json'), JSON.stringify(validation, null, 2));
      if (checked.code !== 0) {
        const first = [...(validation.errores ?? []), ...(validation.avisos ?? [])][0];
        throw new ArenaError(first ? `check rechazó ${first.donde}: ${first.mensaje}` : 'check rechazó el proyecto.', 422);
      }

      const audited = await runWebEdiThor('audit', source, '--json');
      const audit = JSON.parse(audited.stdout || '{}');
      await writeFile(join(directory, 'audit.json'), JSON.stringify(audit, null, 2));
      if (!audit.summary) throw new Error('La CLI no devolvió el informe de auditoría esperado.');
      await modify((next) => {
        const agent = getAgent(next, id);
        record(next, 'VALIDACIÓN', `check aprobado. Audit: ${audit.summary.errors} errores, ${audit.summary.warnings} avisos.`, agent, audited.code === 0 ? 'VALIDATION PASSED' : undefined);
        if (audited.code === 0) {
          agent.status = 'EXPORTING';
          record(next, 'EXPORTACIÓN', 'Generando HTML con el exportador de WebEdiThor.', agent);
        }
      });
      if (audited.code !== 0) {
        const first = audit.findings?.find((finding) => finding.level === 'error');
        throw new ArenaError(`Audit rechazó la revisión. ${first?.message ?? ''}`.trim(), 422);
      }

      validating = false;
      const prior = previous && await jsonOrNull(join(staging, id, previous.run, 'page.json'));
      const build = describe(input.document.page, prior?.page);
      const exported = await runWebEdiThor('export', source, '-o', output);
      if (exported.code !== 0) throw new ArenaError('La CLI no pudo generar el HTML.', 422);
      const { size } = await lstat(output);
      if (size === 0) throw new ArenaError('El exportador generó un archivo vacío.', 422);
      await modify((next) => {
        const agent = getAgent(next, id);
        const cue = next.agents.some(a => a.revision) ? 'NEW BUILD' : 'FIRST BLOOD';
        const at = record(next, 'REVISIÓN', `Revisión ${version} publicada (${size.toLocaleString('es-ES')} bytes).`, agent, cue);
        next.events.at(-1).build = { version, count: build.count, delta: build.delta };
        agent.revision = { version, run, at, partial, hash: input.hash, build, bytes: size, url: `/previews/${id}/${run}/index.html` };
        agent.ready = !partial;
        agent.status = 'DESIGNING';
      });
      return state.agents.find((agent) => agent.id === id).revision;
    } catch (error) {
      await modify((next) => {
        const agent = getAgent(next, id);
        agent.status = 'DESIGNING';
        if (validating && error instanceof ArenaError) agent.rejectedHash = input.hash;
        record(next, 'ERROR', error instanceof ArenaError ? error.message : 'No se pudo procesar la revisión. Consulta la salida del servidor.', agent, validating ? 'VALIDATION FAILED' : undefined);
      });
      throw error;
    }
  }

  function signal() {
    return modify((next) => {
      if (next.phase === 'requested') return;
      if (next.phase !== 'intro') throw new ArenaError('Esta ronda ya se inició.');
      next.phase = 'requested';
      next.requestedAt = record(next, 'COORDINADOR', 'START BATTLE solicitado. Esperando el inicio desde la sesión de Codex.');
    });
  }

  async function command(action, data) {
    if (action === 'publish') return publish(data.id, data.partial === true);
    return modify(async (next) => {
      if (action === 'theme') {
        if (next.phase !== 'intro') throw new ArenaError('Las temáticas se fijan al solicitar el inicio.');
        const base = AGENTS.find(a => a.id === data.id);
        if (!base) throw new ArenaError('Agente desconocido.', 400);
        const name = validText(data.name, 16).toUpperCase();
        if (name.length > 16 || !/^[\p{L}\p{N} .+_-]+$/u.test(name) || !/^#[a-f\d]{6}$/i.test(data.color))
          throw new ArenaError('Revisa el nombre y el color de la temática.', 400);
        const detail = validText(data.detail, 150);
        next.themes ??= {};
        next.themes[data.id] = { ...base, name, color: data.color, detail };
        next.themeVersion = (next.themeVersion ?? 0) + 1;
      } else if (action === 'begin') {
        if (next.phase !== 'requested') throw new ArenaError('Pulsa START BATTLE en la Arena para registrar la señal local.');
        next.phase = 'running';
        next.startedAt = record(next, 'COORDINADOR', 'El coordinador inició la ronda.', null, 'BATTLE START');
      } else if (action === 'message') {
        if (!['requested', 'running', 'judging'].includes(next.phase)) throw new ArenaError('La ronda no admite mensajes en este momento.');
        record(next, 'COORDINADOR', validText(data.message));
      } else if (action === 'judge') {
        if (next.phase !== 'judging') throw new ArenaError('Espera a que terminen los tres agentes.');
        next.results = judge(next, data.reviews);
        next.phase = 'results';
        record(next, 'JURADO', 'Resultados publicados.', null, next.results.length ? 'WINNER' : undefined);
      } else if (['start', 'finish', 'fail'].includes(action)) {
        const agent = getAgent(next, data.id);
        if (action === 'start') {
          if (agent.status !== 'WAITING') throw new ArenaError('El agente ya salió de WAITING.');
          const assignment = round.assignments[agent.id];
          if (assignment && (data.model !== assignment.model || data.effort !== assignment.effort)) {
            throw new ArenaError(`Registra el lanzamiento de ${agent.id} con ${assignment.model} y ${assignment.effort}.`, 400);
          }
          const identity = assignment ? ` Modelo ${assignment.model}, razonamiento ${assignment.effort}.` : '';
          if (assignment) agent.launch = { model: data.model, effort: data.effort };
          agent.status = 'DESIGNING';
          agent.startedAt = record(next, 'AGENTE', `Inicio de la tarea de diseño registrado.${identity}`, agent);
        } else if (action === 'finish') {
          if (agent.status !== 'DESIGNING' || !agent.ready) throw new ArenaError('El agente necesita una revisión válida para finalizar.');
          if (agent.revision.hash && (await readEntry(entry(agent.id), ArenaError)).hash !== agent.revision.hash)
            throw new ArenaError('El archivo cambió. Publica primero la versión final.');
          agent.status = 'COMPLETED';
          agent.endedAt = record(next, 'AGENTE', `Entrega finalizada en la revisión ${agent.revision.version}.`, agent, 'DESIGN COMPLETE');
          closeRound(next);
        } else {
          if (!['WAITING', 'DESIGNING'].includes(agent.status)) throw new ArenaError('El estado actual del agente no admite esta operación.');
          agent.status = 'FAILED';
          agent.endedAt = record(next, 'ERROR', validText(data.message), agent);
          closeRound(next);
        }
      } else {
        throw new ArenaError('Operación desconocida.', 400);
      }
    });
  }

  function preview(id, run) {
    const agent = state.agents.find((entry) => entry.id === id);
    return agent?.revision?.run === run ? join(staging, id, run, 'index.html') : null;
  }

  return {
    snapshot: () => ({ ...state, round: { id: round.id, assignments: round.assignments, roster: AGENTS.map(a => state.themes?.[a.id] ?? a) }, serverNow: Date.now() }),
    signal, command, preview,
  };
}
