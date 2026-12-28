import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ArenaError } from './competition.mjs';

const fixture = async name => JSON.parse(await readFile(new URL('../demo/'+name+'.json',import.meta.url),'utf8'));

// Produce a read-only replay from verified exports. Only the presentation clock is scripted.
export async function prepareDemo(competition, directory) {
  const intro = {...competition.snapshot(), rehearsal:true};
  if (!intro.demo || intro.phase !== 'intro') throw Error('Se necesita una DEMO nueva.');
  const timeline = [];
  const previews = new Map();
  const pages = {};
  const command = (action, data={}) => competition.command(action,data);
  const write = (id, page) => writeFile(join(directory,'entries',id,'page.json'),JSON.stringify(page));
  let count = 0;
  const shot = (second, scene, mobile=false) => timeline.push({second,scene,mobile});
  function capture(second, scene) {
    const {phase,agents,events,results} = competition.snapshot();
    timeline.push({second,scene,phase,agents,events:events.slice(count),results});
    count = events.length;
  }

  await competition.signal();
  capture(0,'intro');
  shot(5,'brief');
  shot(12,'arena');
  await command('begin');
  capture(16,'arena');
  for (const [i,{id}] of intro.agents.entries()) {
    pages[id] = await fixture(id);
    const {model, effort} = intro.round.assignments[id];
    await command('start',{id,model,effort});
    capture(21+i,'arena');
  }
  // Deliberately reject a copy, never the source used by the next successful build.
  const broken = structuredClone(pages['02']);
  broken.page.styles.base.inventado = 'DEMO';
  await write('02',broken);
  try {
    await command('publish',{id:'02',partial:true});
    throw Error('La CLI aceptó la prueba negativa.');
  } catch (error) {
    if (!(error instanceof ArenaError) || error.code !== 422 || !error.message.includes('check rechazó')) throw error;
  }
  capture(27,'02');

  async function publish(second,id,partial) {
    const page = structuredClone(pages[id]);
    if (partial) {
      // Keep the anchors and calls to action valid, reveal the hero artwork in V2.
      const hero = page.page.children[1];
      const grid = id==='01' ? hero : hero.children[0];
      grid.children = grid.children.slice(0,1);
    }
    await write(id,page);
    const revision = await command('publish',{id,partial});
    const file = competition.preview(id,revision.run);
    if (!file) throw Error('Falta la exportación de '+id);
    previews.set(id+'/'+revision.run,file);
    capture(second,id);
  }
  await publish(31,'01',true);
  await publish(39,'03',true);
  await publish(47,'02',true);
  shot(55,'compare');
  shot(61,'log');
  await publish(67,'01',false);
  await publish(75,'02',false);
  await publish(83,'03',false);
  shot(91,'build');
  shot(98,'compare',true);
  for (const [i,id] of ['02','01','03'].entries()) {
    await command('finish',{id});
    capture(105+i*4,id);
  }
  shot(123,'compare');
  shot(130,'judge');
  await command('judge',await fixture('evaluacion'));
  capture(137,'podium');
  return {intro,timeline,preview:(id,run)=>previews.get(id+'/'+run)};
}
