import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { test } from 'node:test';
import { startArena } from '../server.mjs';
import { CRITERIA } from '../public/model.mjs';
import { demoPage } from './demo-page.mjs';

const ids = ['01', '02', '03'];
const launches = {
  '01': { model: 'gpt-6-sol', effort: 'medium' },
  '02': { model: 'gpt-6-sol', effort: 'high' },
  '03': { model: 'gpt-6.3-astra', effort: 'high' },
};

test('DEMO integra la señal, las revisiones de WebEdiThor y el podio', async (t) => {
  const parent = resolve(tmpdir());
  const dataDirectory = await mkdtemp(join(parent, 'webedithor-arena-demo-'));
  const options = { roundId: '002', port: 0, dataDirectory, demo: true };
  let arena;
  t.after(async () => {
    if (arena?.server.listening) await new Promise((done) => arena.server.close(done));
    assert.equal(dirname(resolve(dataDirectory)), parent);
    assert.match(basename(dataDirectory), /^webedithor-arena-demo-/);
    await rm(dataDirectory, { recursive: true, force: true });
  });
  arena = await startArena(options);
  const get = async (path) => fetch(arena.url + path);
  const state = async () => (await get('/api/state')).json();
  const post = async (path, body, status = 200) => {
    const response = await fetch(arena.url + path, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
    });
    const data = await response.json();
    assert.equal(response.status, status, JSON.stringify(data));
    return data;
  };
  const command = (action, data, status) => post('/api/control', { action, ...data }, status);
  const writePage = (id, page) => writeFile(join(dataDirectory, 'entries', id, 'page.json'), JSON.stringify(page));

  const intro = await state();
  assert.equal(intro.phase, 'intro');
  assert.equal(intro.round.id, '002');
  for (const id of ids) {
    const { model, effort } = intro.round.assignments[id];
    assert.deepEqual({ model, effort }, launches[id]);
  }
  assert.equal(intro.demo, true);
  assert.equal(intro.events.length, 0);
  assert.equal((await get('/')).status, 200);
  assert.equal((await get('/vendor/webedithor.commit')).status, 404);
  await command('begin', {}, 409);

  const theme = {id:'01',name:'Editorial',color:'#ffeecc',detail:'Fotografía y márgenes amplios.'};
  await command('theme', {...theme, name:'<script>'}, 400);
  await command('theme',theme);
  assert.equal((await state()).round.roster[0].name,'EDITORIAL');
  const signal = await post('/api/signal', {});
  await command('theme',theme,409);
  assert.equal(signal.phase, 'requested');
  assert.equal(signal.startedAt, null);
  assert.equal(signal.agents.every((agent) => agent.status === 'WAITING'), true);
  await post('/api/signal', {});
  assert.equal((await state()).events.length, 1);
  await command('begin');
  await command('start', { id: '03', model: 'gpt-6.3-astra', effort: 'persistent' }, 400);
  assert.equal((await state()).agents[2].status, 'WAITING');
  await Promise.all(ids.map((id) => command('start', { id, ...launches[id] })));
  assert.equal((await state()).agents.every((agent) => agent.startedAt && agent.status === 'DESIGNING'), true);

  await command('publish', { id: '01' }, 422);
  const badSchema = await demoPage('01');
  badSchema.page.styles.base.inventado = 'invalid';
  await writePage('01', badSchema);
  await command('publish', { id: '01' }, 422);
  assert.equal((await state()).agents[0].revision, null);

  const pages = await Promise.all(ids.map(demoPage));
  await Promise.all(ids.map((id, i) => writePage(id, id === '02' ? pages[i].page : pages[i])));
  const published = await Promise.all(ids.map((id) => command('publish', { id, partial: id === '01' })));
  for (const [index, { result }] of published.entries()) {
    assert.equal(result.version, 1);
    const html = await get(result.url);
    assert.equal(html.status, 200);
    assert.match(html.headers.get('content-security-policy'), /sandbox allow-scripts/);
    assert.match(await html.text(), /data-hs="(destapa|apila|fija)\|/);
    const run = join(dataDirectory, 'runs', ids[index], result.run);
    assert.deepEqual(JSON.parse(await readFile(join(run, 'check.json'), 'utf8')).avisos, []);
    assert.equal(JSON.parse(await readFile(join(run, 'audit.json'), 'utf8')).summary.errors, 0);
  }

  const first = published[0].result;
  assert.ok(first.build.count > 0 && first.build.structure.length);
  assert.equal(first.partial, true);
  await command('finish', { id: '01' }, 409);
  const before = (await state()).events.length;
  assert.equal((await command('publish', { id: '01', partial: true })).result.run, first.run);
  assert.equal((await state()).events.length, before);
  const final = await command('publish', { id: '01' });
  assert.equal(final.result.run, first.run);
  assert.equal(final.result.partial, false);

  const brokenLink = await demoPage('02');
  brokenLink.page.children[0].children.find((child) => child.type === 'button').content.href = '#prueba-ancla-inexistente';
  await writePage('02', brokenLink);
  const rejection = await command('publish', { id: '02' }, 422);
  assert.match(rejection.error, /Audit/);
  const afterFailure = (await state()).events.length;
  await command('publish', { id: '02' }, 422);
  assert.equal((await state()).events.length, afterFailure);
  assert.equal((await state()).agents[1].revision.run, published[1].result.run);
  await command('finish', { id: '02' }, 409);

  const revised = structuredClone(pages[1]);
  revised.page.children[0].name = 'Revisión DEMO';
  await writePage('02', revised);
  const updated = await command('publish', { id: '02' });
  assert.deepEqual(updated.result.build.delta, { added: 0, removed: 0, changed: 1 });
  assert.equal(updated.result.build.count, published[1].result.build.count);
  assert.equal(updated.result.build.structure[0], 'Revisión DEMO');
  await writePage('02', brokenLink);
  await command('finish', { id: '02' }, 409);
  await writePage('02', revised);
  assert.equal(updated.result.version, 2);
  assert.notEqual(updated.result.run, published[1].result.run);
  assert.equal((await get(updated.result.url)).status, 200);
  await Promise.all(ids.map((id) => command('finish', { id })));
  assert.equal((await state()).phase, 'judging');
  assert.ok((await state()).endedAt);

  const reviews = Object.fromEntries(ids.map((id) => [id, {
    verdict: `Evaluación DEMO del agente ${id}.`,
    scores: Object.fromEntries(CRITERIA.map(({ key, max }) => [key, { points: max - Number(id), note: 'Puntuación de prueba DEMO.' }])),
  }]));
  await command('judge', { reviews });
  const results = await state();
  const cues = results.events.map(event => event.cue).filter(Boolean);
  assert.equal(cues.filter(cue => cue === 'FIRST BLOOD').length, 1);
  assert.deepEqual(new Set(cues), new Set(['BATTLE START', 'VALIDATION FAILED', 'VALIDATION PASSED', 'FIRST BLOOD', 'NEW BUILD', 'DESIGN COMPLETE', 'ALL AGENTS FINISHED', 'WINNER']));
  assert.equal(results.phase, 'results');
  assert.deepEqual(results.results.map(({ id, total }) => [id, total]), [['01', 95], ['02', 90], ['03', 85]]);
  assert.equal(results.events.filter((event) => event.type === 'EXPORTACIÓN').length, 4);
  assert.ok(results.events.every((event, index) => event.id === index + 1 && !Number.isNaN(Date.parse(event.at))));
  await post('/api/signal', {}, 409);

  await new Promise((done) => arena.server.close(done));
  arena = await startArena(options);
  const restored = await state();
  assert.equal(restored.round.roster[0].detail, theme.detail);
  assert.deepEqual(restored.events, results.events);
  assert.deepEqual(restored.results, results.results);
  for (const agent of restored.agents) assert.deepEqual(agent.launch, launches[agent.id]);
});
