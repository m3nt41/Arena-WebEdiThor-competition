import { test } from 'node:test';
import assert from 'node:assert/strict';
import { director, highlights, rotation, interruptKey } from '../public/director.mjs';
import { describe } from '../lib/build.mjs';
import { reportKey } from '../public/studio.mjs';

test('Construcción y spotlight se actualizan al editar la temática sin eventos', () => {
  for (const scene of ['build', '01']) {
    const state = { events: [] };
    const initial = reportKey(scene, state);
    state.themeVersion = 1;
    const edited = reportKey(scene, state);
    assert.notEqual(edited, initial);
    state.themeVersion++;
    assert.notEqual(reportKey(scene, state), edited);
  }
});

test('Las métricas admiten árbol directo y documento en ambas direcciones', () => {
  const page = {id:'root', type:'page', children:[{id:'a', type:'section', children:null}]};
  const wrapped = {app:'editor-landings', version:1, page};
  assert.deepEqual(describe(page), describe(wrapped));
  assert.deepEqual(describe(page, wrapped).delta, {added:0,removed:0,changed:0});
  assert.deepEqual(describe(wrapped, page), describe(page, wrapped));
});

test('DEMO · cuenta atrás, ráfaga, corte manual y replay', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const cameras = [], overlays = [];
  const d = director({ camera: s=>cameras.push(s), overlay: e=>{ if (e) overlays.push(e); }, sound() {} });
  const initial = {phase:'requested', events:[], agents:[{id:'01'}],results:[]};
  assert.equal(rotation(initial).includes('build'),false);
  d.receive(initial,[]);
  assert.equal(cameras.at(-1),'arena');
  const events = ['BATTLE START','VALIDATION PASSED','FIRST BLOOD','NEW BUILD','DESIGN COMPLETE','ALL AGENTS FINISHED','WINNER']
    .map((cue,id)=>({cue,id,type:'DEMO'}));
  const state = {...initial,phase:'results',events,results:[{id:'02'}]};
  const clips = highlights(state);
  d.receive(state,clips);
  for (let i=0;i<12;i++) t.mock.timers.tick(2500);
  assert.deepEqual(overlays.map(o=>o.beat||o.cue),[3,2,1,'BATTLE START','FIRST BLOOD','ALL AGENTS FINISHED','WINNER']);
  assert.equal(cameras.at(-1),'podium');
  assert.equal(overlays.at(-1).agent,'02');
  d.select('log');
  d.replay(clips[1]);
  assert.ok(overlays.at(-1).replay);
  d.select('03');
  t.mock.timers.tick(5000);
  assert.equal(cameras.at(-1),'03');
  assert.equal(d.auto,false);
  d.select('auto');
  assert.equal(cameras.at(-1),'podium');
});

test('DEMO · estructura y diferencias por identificador',()=>{
  const root = children=>({id:'page',type:'page',children});
  const before = root([{id:'a',type:'heading'},{id:'b',type:'text'}]);
  const after = root([{id:'a',type:'heading',animation:{type:'fade'}},{id:'c',type:'button',styles:{mobile:{color:'red'}}}]);
  const b = describe(after,before);
  assert.deepEqual(b.delta,{added:1,removed:1,changed:1});
  assert.deepEqual(b.structure,['heading','button']);
  assert.deepEqual([b.count,b.animated,b.mobile],[2,1,1]);
});

test('DEMO · begin reactiva el guion, F11 no lo corta y el jurado conserva su cámara', t => {
  t.mock.timers.enable({ apis:['Date','setTimeout'] });
  const cameras = [];
  const d = director({ camera: s=>cameras.push(s), overlay(){}, sound(){} });
  const initial = {phase:'requested',events:[],agents:[{id:'01'}]};
  d.receive(initial,[]);
  d.select('01');
  const running = {...initial,phase:'running',startedAt:'2026-12-28T00:00:00Z'};
  d.receive(running,[{cue:'BATTLE START'}]);
  assert.equal(d.auto,true);
  assert.equal(interruptKey('F11'),false);
  assert.equal(interruptKey('x'),true);
  for(let i=0;i<4;i++) t.mock.timers.tick(2500);
  t.mock.timers.tick(15000);
  d.tick();
  assert.equal(cameras.at(-1),'brief');
  d.select('arena');
  t.mock.timers.tick(30000);
  d.tick();
  assert.equal(cameras.at(-1),'arena');
  assert.deepEqual(rotation({...initial,phase:'judging'}),['judge']);
});
