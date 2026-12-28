// Historical rounds predate structured cues. Match only known server records.
export function highlights(state) {
  let first = true;
  const list = [];
  for (const event of state.events) {
    let cue = event.cue;
    if (event.type === 'REVISIÓN') {
      cue ??= first ? 'FIRST BLOOD' : 'NEW BUILD';
      first = false;
    }
    if (event.type === 'COORDINADOR' && event.at === state.startedAt && event.message === 'El coordinador inició la ronda.') cue = 'BATTLE START';
    if (event.type === 'COORDINADOR' && event.at === state.endedAt && event.message.startsWith('La ronda terminó.')) cue = 'ALL AGENTS FINISHED';
    if (event.type === 'AGENTE' && event.message.startsWith('Entrega finalizada')) cue = 'DESIGN COMPLETE';
    if (event.type === 'JURADO' && state.results.length) cue = 'WINNER';
    if (cue) list.push({ ...event, cue, agent: cue === 'WINNER' ? state.results[0].id : event.agent });
  }
  return list;
}

export const home = { intro: 'intro', requested: 'arena', running: 'arena', judging: 'judge', results: 'podium' };

export function rotation(state) {
  if (state.phase === 'requested') return ['brief','intro','arena'];
  const ready = state.agents.filter(a => a.revision);
  const compare = ready.length > 1 ? ['compare'] : [];
  if (state.phase === 'judging') return [...compare, 'judge', ...ready.flatMap(a => [a.id, 'judge'])];
  const scenes = ['brief','arena'];
  for (const a of state.agents.filter(a => a.status !== 'FAILED')) {
    scenes.push(a.id, 'arena');
  }
  if (ready.some(a => a.revision.build)) scenes.push('build');
  return [...scenes, ...compare, 'log', 'arena'];
}

export function onAir(phase) {
  return phase === 'running' || phase === 'judging';
}

export function interruptKey(key) {
  // Switching from Codex to the capture window must leave the programme running.
  return !['F11','Alt','Control','Meta','Shift','AltGraph'].includes(key);
}

export function director({ camera, overlay, sound }) {
  let automatic = true;
  let queue = [];
  let timer;
  let index = 0;
  let latest;
  let active = false;
  let idleAt = 0;
  const rest = () => { idleAt = Date.now() + 15000; };
  function cancel() {
    clearTimeout(timer);
    queue = [];
    active = false;
    overlay(null);
    rest();
  }
  function play() {
    const item = queue.shift();
    if (!item) {
      active = false;
      overlay(null);
      rest();
      if (automatic && ['results','judging'].includes(latest.phase)) camera(home[latest.phase]);
      return;
    }
    active = true;
    const { cue, agent, replay, beat } = item;
    if (!replay) {
      if (cue === 'WINNER') camera('podium');
      else if (cue === 'ALL AGENTS FINISHED') camera('judge');
      else if (agent) camera(agent);
      else camera('arena');
    }
    overlay(item);
    sound(beat || cue);
    timer = setTimeout(play, beat ? 850 : cue.startsWith('VALIDATION') ? 1450 : 2400);
  }
  function enqueue(events, replay = false) {
    // Keep a burst near live. Every cue remains individually replayable in the log.
    if (!replay && events.length && queue.length + events.length > 4) {
      const keep = e => e.beat || ['BATTLE START','FIRST BLOOD','ALL AGENTS FINISHED','WINNER'].includes(e.cue);
      queue = queue.filter(keep);
      events = events.filter((e,i) => keep(e) || i===events.length-1);
    }
    for (const e of events) {
      if (e.cue === 'BATTLE START') {
        for (const beat of [3,2,1]) queue.push({ ...e, beat, replay });
      }
      queue.push({ ...e, replay });
    }
    if (!active && queue.length) play();
  }
  function select(scene) {
    cancel();
    automatic = scene === 'auto';
    camera(automatic ? (latest.shot || home[latest.phase]) : scene);
  }
  return {
    get auto() { return automatic; },
    select,
    replay(event) {
      cancel();
      enqueue([event], true);
    },
    receive(state, events) {
      const old = latest;
      latest = state;
      if (!old) return select('auto');
      if (old.phase !== state.phase) index = 0;
      if (!old.startedAt && state.startedAt) select('auto');
      if (!automatic) return;
      if (state.shot && !active && !events.length) camera(state.shot);
      else if (state.phase !== old.phase && !active) camera(home[state.phase]);
      if (state.events.length !== old.events.length) rest();
      enqueue(events);
    },
    tick() {
      if (!automatic || active || !latest || latest.rehearsal || Date.now() < idleAt || !['running','requested','judging'].includes(latest.phase)) return;
      const scenes = rotation(latest);
      if (!scenes.length) return;
      camera(scenes[index++ % scenes.length]);
      rest();
    }
  };
}
