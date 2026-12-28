import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {startArena} from '../server.mjs';
import {prepareDemo} from '../lib/rehearsal.mjs';
import {frames} from '../public/playback.mjs';
import {highlights} from '../public/director.mjs';

test('DEMO completa · solo lectura, seis HTML y podio reproducible',async t=>{
  const dataDirectory = await mkdtemp(join(tmpdir(),'arena-test-show-'));
  t.after(()=>rm(dataDirectory,{recursive:true,force:true}));
  const {url,server} = await startArena({roundId:'003',port:0,demo:true,dataDirectory,prepareDemo});
  t.after(()=>new Promise(resolve=>server.close(resolve)));
  const intro = await (await fetch(url+'/api/state')).json();
  assert.equal(intro.phase,'intro');
  assert.equal(intro.demo,true);
  const timeline = await (await fetch(url+'/api/rehearsal')).json();
  const list = frames(intro,timeline,0);
  const urls = new Set();
  for (const [i,state] of list.entries()) {
    if (i) assert.ok(state.second>list[i-1].second);
    for (const a of state.agents) if (a.revision) urls.add(a.revision.url);
  }
  assert.equal(urls.size,6);
  for (const path of urls) assert.equal((await fetch(url+path)).status,200);
  const final = list.at(-1);
  assert.equal(final.phase,'results');
  assert.equal(final.results.length,3);
  assert.equal(new Set(highlights(final).map(c=>c.cue)).size,8);
  assert.equal(list.find(s=>s.mobile).shot,'compare');
  assert.ok(final.agents.every(a=>a.revision.version===2 && a.revision.build.delta.added>0));
  for (const route of ['signal','control']) assert.equal((await fetch(url+'/api/'+route,{method:'POST'})).status,405);
  assert.equal((await (await fetch(url+'/api/state')).json()).phase,'intro');
  assert.equal(frames(intro,timeline,60000).at(-1).serverNow,final.serverNow+60000);
});
