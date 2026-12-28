// Map the recorded server events onto a local broadcast clock. Nothing is posted.
export function frames(intro, timeline, epoch) {
  if (!intro.demo || !intro.rehearsal) throw Error('La reproducción requiere una DEMO.');
  let state = intro;
  return timeline.map(shot => {
    const serverNow = epoch + shot.second*1000;
    const at = new Date(serverNow).toISOString();
    if (shot.events) {
      const events = state.events.concat(shot.events.map(e=>{
        let message = e.message;
        if (shot.phase==='requested') message = 'Reproducción de VOLT · Diseños y evaluación de la ronda 002.';
        if (e.cue==='BATTLE START') message = 'Inicio de la competición de ejemplo.';
        if (e.type==='AGENTE' && !e.cue) message = 'Participación simulada · '+e.message.split('Modelo ').at(-1);
        return {...e,at,message};
      }));
      const agents = shot.agents.map((a,i)=>{
        const prev = state.agents[i];
        const revision = a.revision && {...a.revision,
          at:prev.revision?.run===a.revision.run ? prev.revision.at : at};
        return {...a, revision,
          startedAt:a.startedAt && (prev.startedAt || at),
          endedAt:a.endedAt && (prev.endedAt || at),
          lastEvent:a.lastEvent && events[a.lastEvent.id-1]};
      });
      state = {...state, phase:shot.phase, events, agents, results:shot.results,
        requestedAt:state.requestedAt || at,
        startedAt:state.startedAt || (shot.phase==='running' ? at : null),
        endedAt:state.endedAt || (shot.phase==='judging' ? at : null)};
    }
    return {...state,serverNow,shot:shot.scene,mobile:Boolean(shot.mobile),second:shot.second};
  });
}

export async function play(intro, receive) {
  const response = await fetch('/api/rehearsal');
  if (!response.ok) throw Error('Guion DEMO no disponible.');
  const timeline = await response.json();
  const epoch = Date.now();
  for (const frame of frames(intro,timeline,epoch)) {
    setTimeout(()=>receive({...frame,serverNow:Date.now()}),Math.max(0,frame.serverNow-Date.now()));
  }
}
