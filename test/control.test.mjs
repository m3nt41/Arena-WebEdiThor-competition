import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';

test('Control solo envía begin al servidor real de la ronda elegida', async t => {
  let state = {demo:true, round:{id:'003'}};
  const posted = [];
  const server = createServer((req,res)=>{
    if (req.method === 'POST') posted.push(req.url);
    res.setHeader('Content-Type','application/json');
    res.end(JSON.stringify(req.method === 'GET' ? state : {ok:true}));
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(()=>server.close());
  const run = ()=>promisify(execFile)(process.execPath,[
    fileURLToPath(new URL('../control.mjs',import.meta.url)), '--round','003','begin'
  ],{env:{...process.env,ARENA_PORT:String(server.address().port)},windowsHide:true});
  await assert.rejects(run(),/DEMO/);
  state = {demo:false,round:{id:'002'}};
  await assert.rejects(run(),/no corresponde/);
  assert.deepEqual(posted,[]);
  state = {demo:false,round:{id:'003'}};
  await run();
  assert.deepEqual(posted,['/api/control']);
});
