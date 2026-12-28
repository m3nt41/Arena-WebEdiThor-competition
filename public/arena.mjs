import { AGENTS, CRITERIA, DESKTOP, ACTIVE } from './model.mjs';
import { jury, blueprint } from './studio.mjs';
import { director, highlights, onAir, interruptKey } from './director.mjs';

const $ = selector => document.querySelector(selector);
const stage = $('#stage');
const field = $('#field');
const details = $('#details');
const overlay = $('#overlay');
const esc = value => String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const hour = at => new Date(at).toLocaleTimeString('es-ES', { hour12: false });
const names = {};
const phases = { intro:'PREVIA', requested:'ESPERANDO A CODEX', running:'EN DIRECTO', judging:'EVALUACIÓN', results:'FINALIZADA' };
const titles = { arena:'Arena', compare:'Comparativa', podium:'Podio final', brief:'Briefing', judge:'Evaluación', log:'Historial', build:'Construcción' };
const symbols = [
  '<path d="M8 34 34 6h26L49 18H38L23 34l7 9h19L38 55H23zM34 34l10-11h15L49 34z"/>',
  '<path d="M5 53V10l26 24 26-24v43H45V36L31 50 17 36v17z"/>',
  '<path d="M3 9h19l12 16L48 9h14L42 33l15 20H39L28 39 16 53H1l20-23z"/>'
];
let state, scene, offset = 0, connected = false, mobile = false, context, audio = false;
let reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
let clips = [], sending = false;
const model = a => {
  const assignment = state.round.assignments[a.id];
  const info = a.launch || assignment;
  return info ? esc((assignment?.label || info.model) + ' · ' + info.effort) : 'Modelo sin registrar';
};
const elapsed = ({startedAt,endedAt}) => {
  const s = startedAt ? Math.max(0, Math.floor(((endedAt ? Date.parse(endedAt) : Date.now()+offset)-Date.parse(startedAt))/1000)) : 0;
  return [Math.floor(s/3600), Math.floor(s/60)%60, s%60].map(n=>String(n).padStart(2,'0')).join(':');
};
function clocks() {
  if (!state) return;
  $('#clock').textContent = elapsed(state);
  for (const a of state.agents) panels[a.id].querySelector('time').textContent = elapsed(a);
}

function synth(cue) {
  if (!audio || document.hidden) return;
  const notes = cue === 'WINNER' ? [330,495,660,990] : cue === 'VALIDATION FAILED' ? [180,90] :
    typeof cue === 'number' ? [550] : cue === 'BATTLE START' ? [130,260,780] : [330,660];
  notes.forEach((hz,i) => {
    const osc = context.createOscillator(), gain = context.createGain();
    const t = context.currentTime + i * .09;
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(hz,t);
    gain.gain.setValueAtTime(0,t);
    gain.gain.linearRampToValueAtTime(.09,t+.012);
    gain.gain.exponentialRampToValueAtTime(.0001,t+.32);
    osc.connect(gain).connect(context.destination);
    osc.start(t);
    osc.stop(t+.34);
  });
}
function showOverlay(item) {
  overlay.hidden = !item;
  if (!item) return;
  const {agent,cue,beat,replay,at} = item;
  overlay.style.setProperty('--accent',cue === 'VALIDATION FAILED' ? '#ff643d' : names[agent]?.color || 'var(--y)');
  overlay.className = beat ? 'beat' : cue.startsWith('VALIDATION') ? 'quick' : '';
  overlay.innerHTML = `<div><label>${replay ? 'REPLAY · ' : ''}${hour(at)} &nbsp; / &nbsp; ${names[agent]?.name || (state.rehearsal ? 'DEMO / VOLT' : 'ARENA #' + state.round.id)}</label>
    <strong>${beat || cue}</strong></div>`;
}
const desk = director({ camera, overlay:showOverlay, sound:synth });

const panels = {};
for (const [i,a] of AGENTS.entries()) {
  const card = document.createElement('article');
  panels[a.id] = card;
  card.style.setProperty('--c',a.color);
  card.innerHTML = `<div class="place"></div>
    <button class="identity" data-go="${a.id}" title="Enfocar · ${i+1}">
      <svg viewBox="0 0 64 64">${symbols[i]}</svg>
      <div><label>AGENT ${a.id}</label><h2>${a.name}</h2><span class="model"></span></div>
      <div class="timing"><time></time><small></small></div>
    </button>
    <button class="edit" data-edit="${a.id}">✎ Editar</button>
    <div class="screen">
      ${blueprint(i)}
      <div class="waiting"><svg viewBox="0 0 64 64">${symbols[i]}</svg><p></p></div>
    </div>
    <div class="strip"></div>
    <div class="info"></div>
    <div class="review" tabindex="0"></div>`;
  field.append(card);
  const box = card.querySelector('.screen');
  new ResizeObserver(()=>fit(box)).observe(box);
}

const editor = $('#editor');
const form = editor.querySelector('form');
function populate(theme) {
  form.elements.theme.value = theme.name;
  form.elements.color.value = theme.color;
  form.elements.detail.value = theme.detail;
  form.querySelector('p').textContent = '';
}
function editTheme(id) {
  if (state.phase !== 'intro') return;
  editor.dataset.agent = id;
  $('#editing').textContent = 'AGENT ' + id;
  populate(names[id]);
  editor.showModal();
}
$('#cancel').onclick = () => editor.close();
$('#reset').onclick = () => populate(AGENTS.find(a=>a.id===editor.dataset.agent));
form.onsubmit = async e => {
  e.preventDefault();
  const body = { action:'theme', id:editor.dataset.agent, name:form.elements.theme.value,
    detail:form.elements.detail.value, color:form.elements.color.value };
  try {
    const res = await fetch('/api/control',{ method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body) });
    if (!res.ok) throw Error((await res.json()).error);
    editor.close();
    poll();
  } catch (error) { form.querySelector('p').textContent = error.message; }
};

function setRoster() {
  for (const [i,a] of (state.round.roster || AGENTS).entries()) {
    names[a.id] = a;
    const card = panels[a.id];
    card.style.setProperty('--c', a.color);
    card.classList.toggle('long',a.name.length>12);
    card.classList.toggle('wide',a.name.length>14);
    card.querySelector('h2').textContent = a.name;
    card.querySelector('.identity').title = a.detail;
    card.querySelector('.edit').hidden = state.rehearsal || state.phase !== 'intro';
    const icon = a.name === AGENTS[i].name ? symbols[i] :
      `<text x="32" y="55" text-anchor="middle" font-size="58" font-family="Impact,sans-serif">${esc(Array.from(a.name)[0])}</text>`;
    for (const svg of card.querySelectorAll('.identity svg,.waiting svg')) svg.innerHTML = icon;
  }
}

function fit(box) {
  const frame = box.querySelector('iframe');
  const w = box.clientWidth, h = box.clientHeight;
  if (!frame || !w || !h) return;
  const width = mobile ? 390 : DESKTOP.width;
  const full = scene === 'zoom' || scene in names;
  const scale = full && !mobile ? w/width : Math.min(w/width,h/(mobile ? 844 : DESKTOP.height));
  const height = full && !mobile ? Math.floor(h/scale) : mobile ? 844 : DESKTOP.height;
  if (+frame.width !== width) frame.width = width;
  if (+frame.height !== height) frame.height = height;
  frame.style.transform = `translate(${(w-width*scale)/2}px,${(h-height*scale)/2}px) scale(${scale})`;
}

function pauseFrame(frame) {
  const hidden = document.hidden || !frame.parentElement?.clientWidth;
  frame.contentWindow?.postMessage({ arenaPaused: hidden }, '*');
}
function syncFrames() {
  for (const frame of field.querySelectorAll('iframe')) pauseFrame(frame);
}

function preview(card,a) {
  const box = card.querySelector('.screen');
  const rev = a.revision;
  if (!rev || !box.clientWidth || !box.clientHeight) return;
  let frame = box.querySelector('iframe');
  if (!frame) {
    frame = document.createElement('iframe');
    frame.setAttribute('sandbox','allow-scripts');
    frame.referrerPolicy = 'no-referrer';
    frame.title = 'Landing · ' + names[a.id].name;
    frame.src = rev.url;
    frame.addEventListener('load',()=>pauseFrame(frame));
    box.append(frame);
    box.querySelector('.waiting').hidden = true;
  } else if (frame.getAttribute('src') !== rev.url) frame.src = rev.url;
  fit(box);
}

function delta(build) {
  const d = build?.delta;
  return !d ? '' : ` +${d.added} / −${d.removed} / Δ${d.changed}`;
}
function updateCards() {
  for (const a of state.agents) {
    const card = panels[a.id], rev = a.revision, b = rev?.build;
    const rank = state.results.find(r=>r.id===a.id);
    const assembling = !rev && a.status !== 'FAILED' && ['requested','running'].includes(state.phase);
    card.classList.toggle('assembling',assembling);
    const strip = card.querySelector('.strip');
    strip.hidden = !b || !ACTIVE.includes(a.status);
    if (b && strip.dataset.version !== String(rev.version)) {
      strip.dataset.version = rev.version;
      strip.innerHTML = b.structure.slice(0,7).map(n => '<span>'+esc(n)+'</span>').join('');
    }
    card.querySelector('.model').textContent = model(a);
    card.querySelector('small').textContent = a.status;
    card.querySelector('.waiting p').textContent = a.status === 'FAILED' ? 'Sin exportación válida' : 'Sin revisión publicada';
    card.querySelector('.info').innerHTML = `<div><b>${rev ? 'V'+rev.version+(rev.partial?' · PARCIAL':'') : 'AGENT '+a.id}
      ${b ? ' / '+b.count+' bloques'+delta(b) : ''}</b>
      <p>${esc(a.lastEvent?.message || names[a.id].detail)}</p></div>
      <button data-go="z${a.id}" aria-label="Ampliar ${names[a.id].name}" ${rev?'':'disabled'}>⤢</button>`;
    card.querySelector('.place').innerHTML = rank ? `#0${rank.place} <span>${rank.total} / 100</span>` : 'SIN CLASIFICAR';
    card.querySelector('.review').innerHTML = rank ? esc(rank.verdict) + rank.scores.map(({points,note,key})=>{
      const c = CRITERIA.find(c=>c.key===key);
      return `<b>${c.label} · ${points}/${c.max}</b>${esc(note)}`;
    }).join('') : esc(a.lastEvent?.message || 'Sin evaluación');
  }
  clocks();
}

function breakdown(a) {
  const rev = a.revision, b = rev?.build;
  const hero = names[a.id];
  return `<div class="analysis" style="--c:${hero.color}"><label>AGENT ${a.id} / ${hero.name}</label>
    <h3>${rev ? 'V'+rev.version+(rev.partial?' · Parcial':'') : 'Sin versión'}</h3>
    <p>${hero.detail}</p>
    ${b ? `<b>${b.count} bloques · ${b.animated} con animación · ${b.mobile} con estilos móviles</b>
    <p>${esc(Object.entries(b.types).map(([k,n])=>k+' ×'+n).join(' / '))}</p>
    <label>ESTRUCTURA</label><p>${esc(b.structure.join(' → '))}</p>
    ${b.delta ? '<label>CAMBIOS VS V'+(rev.version-1)+'</label><p>'+b.delta.added+' nuevos · '+b.delta.removed+' eliminados · '+b.delta.changed+' modificados</p>' : ''}` : ''}
    <b>${esc(a.lastEvent?.message || 'Sin actividad registrada')}</b></div>`;
}

function report() {
  if (scene in names) return breakdown(state.agents.find(a=>a.id===scene));
  if (scene === 'build') return state.agents.map(breakdown).join('');
  if (scene === 'log') return state.events.slice().reverse().map(e=>{
    const clip = clips.find(c=>c.id===e.id);
    return `<div class="row" style="--c:${names[e.agent]?.color || 'var(--y)'}">
      <time>${hour(e.at)}</time><b>${names[e.agent]?.name || e.type}</b><span>${esc(e.message)}
      ${e.build ? e.build.count+' bloques'+delta(e.build):''}</span>
      ${clip ? '<button data-go="r'+e.id+'">▶ '+clip.cue+'</button>' : ''}</div>`;
  }).join('') || 'Sin eventos registrados';
  if (scene === 'brief') return `<div class="brief"><label>CREATIVE DIGITAL STUDIO</label><h1>VOLT</h1>
    <h3>Diseño digital con energía propia</h3>
    <p>Una landing en español para convertir visitas en contactos. El mismo contenido para los tres agentes.</p>
    <b>Servicios &nbsp; / &nbsp; Proceso &nbsp; / &nbsp; Contacto</b><p>Entrega editable en WebEdiThor · Escritorio y móvil</p></div>`;
  if (scene === 'judge') return jury();
  return '';
}

let selected = '01';
function camera(next) {
  if (scene !== next && !reduced) {
    const cut = $('#cut');
    cut.hidden = false;
    cut.onanimationend = () => { cut.hidden = true; };
  }
  scene = next;
  if (scene in names) selected = scene;
  if (document.activeElement instanceof HTMLIFrameElement) document.activeElement.blur();
  stage.dataset.scene = scene;
  stage.classList.toggle('solo',scene in names);
  details.scrollTop = 0;
  layout();
  controls();
}
function layout() {
  const last = state.events.at(-1);
  const hasScene = scene in names;
  $('#headline').innerHTML = `<h2>${hasScene ? 'Spotlight' : scene==='podium' && !state.results.length ? 'Sin ganador' : titles[scene] || ''}</h2>
    <span>${scene==='arena' ? state.agents.filter(a=>ACTIVE.includes(a.status)).length+' ACTIVOS / 3' :
      scene==='judge' ? 'M3NT41 / CRITERIOS DE EVALUACIÓN · 100 PTS' : 'VOLT / DESIGN BATTLE'} ${scene==='judge' ? '' : ' // '+(mobile?'390 PX':'1440 PX')}</span>`;
  $('#ticker').textContent = last ? hour(last.at)+'   /   '+(names[last.agent]?.name || last.type)+'   /   '+last.message : 'VOLT   /   CREATIVE DIGITAL STUDIO';
  const markup = report();
  details.hidden = !markup;
  if (markup && details.dataset.key !== scene+'-'+state.events.length) {
    details.innerHTML = markup;
    details.dataset.key = scene+'-'+state.events.length;
  }
  for (const a of state.agents) {
    const card = panels[a.id];
    card.hidden = (hasScene || scene==='zoom') && a.id !== selected;
    const rank = state.results.find(r=>r.id===a.id)?.place;
    card.classList.toggle('winner',rank===1);
    card.style.order = scene==='podium' ? (state.results.length===3 ? [0,2,1,3][rank] : rank || 4) : 0;
  }
  for (const a of state.agents) preview(panels[a.id],a);
  syncFrames();
  $('#note').textContent = state.phase==='intro' ? 'Señal local · Inicio desde Codex' : phases[state.phase];
  $('#start').hidden = state.phase !== 'intro';
  if (state.rehearsal) {
    $('#start').innerHTML = 'VER DEMO <span>▶</span>';
    $('#note').textContent = state.phase==='intro' ? '02:20 · Auto · Sin agentes reales' : 'DEMO · VOLT · RONDA 002';
  }
}


function controls() {
  stage.classList.toggle('low',reduced);
  stage.classList.toggle('broadcast', desk.auto && Boolean(state.startedAt || state.rehearsal) && stage.classList.contains('clean'));
  if (reduced) $('#cut').hidden = true;
  const keys = [
    ['a',desk.auto?'Auto':'Manual',desk.auto], ['i','Intro',scene==='intro'], ['g','Arena',scene==='arena'],
    ...AGENTS.map((a,i)=>[String(i+1),a.id,scene===a.id]),
    ['c','Comparar',scene==='compare'],['b','Brief',scene==='brief'],['v','Bloques',scene==='build'],
    ['l','Historial',scene==='log'],['j','Jurado',scene==='judge'],['p','Podio',scene==='podium',state.phase!=='results'],
    ['z','Zoom',scene==='zoom',!state.agents.some(a=>a.revision)],['r','Replay',false,!clips.length],['m',mobile?'Móvil':'PC',mobile],['s',audio?'Audio':'Mute',audio],
    ['e','Eco',reduced],['h','Ocultar']
  ];
  $('nav').innerHTML = keys.map(([k,text,on,off])=>`<button data-go="${k}" class="${on?'on':''}" ${off?'disabled':''}><kbd>${k}</kbd>${text}</button>`).join('');
}

function action(k) {
  if (!state) return;
  if (k==='a' && !desk.auto && onAir(state.phase)) stage.classList.add('clean');
  const scenes = {i:'intro',g:'arena',c:'compare',escape:'compare',b:'brief',j:'judge',l:'log',v:'build',
    '1':'01','2':'02','3':'03',a:desk.auto?scene:'auto'};
  if (state.phase==='results') scenes.p = 'podium';
  if (Object.hasOwn(scenes,k) || Object.hasOwn(names,k)) desk.select(scenes[k] || k);
  else if (k.startsWith('z')) {
    selected = k.slice(1) || (state.agents.some(a=>a.id===selected && a.revision) ? selected : state.agents.find(a=>a.revision)?.id || selected);
    if (state.agents.some(a=>a.id===selected && a.revision)) desk.select(scene==='zoom'?selected:'zoom');
  } else if (k.startsWith('r')) {
    const clip = k==='r' ? clips.at(-1) : clips.find(c=>c.id===Number(k.slice(1)));
    if (clip) desk.replay(clip);
  } else if (k==='h') stage.classList.toggle('clean');
  else if (k==='m') { mobile = !mobile; layout(); }
  else if (k==='e') reduced = !reduced;
  else if (k==='s') {
    context ??= new AudioContext();
    audio = !audio;
    if (audio) { context.resume(); synth('on'); }
    else { context.close(); context = null; }
  } else if (k==='f') {
    if (document.fullscreenElement) document.exitFullscreen();
    else stage.requestFullscreen();
  } else if (k==='arrowright' || k==='arrowleft') {
    const order = ['intro','arena','01','02','03','compare','brief','build','log','judge'];
    if (state.phase==='results') order.push('podium');
    desk.select(order[(order.indexOf(scene)+(k==='arrowleft'?-1:1)+order.length)%order.length]);
  } else return;
  controls();
}
document.addEventListener('click',e=>{
  if (e.target.dataset.edit) return editTheme(e.target.dataset.edit);
  const button = e.target.closest('[data-go]');
  if (button) action(button.dataset.go);
});
document.addEventListener('keydown',e=>{
  if (!state || editor.open || e.defaultPrevented || e.repeat || !interruptKey(e.key)) return;
  const key = e.key.toLowerCase();
  const live = desk.auto && stage.classList.contains('clean') && (state.startedAt || state.rehearsal);
  if (live) {
    stage.classList.remove('clean');
    desk.select(scene);
    if (key === 'a' || key === 'h') return;
  }
  if (!e.ctrlKey && !e.altKey && !e.metaKey && !e.shiftKey) action(key);
});
function connection(ok) {
  connected = ok;
  $('#status').textContent = ok ? (state.rehearsal && state.phase==='requested' ? 'PRESENTACIÓN' : phases[state.phase]) : 'SIN CONEXIÓN';
  $('#status').classList.toggle('offline',!ok);
  $('#start').disabled = !ok || sending;
}
function receive(next) {
  if (state && (next.events.length<state.events.length || next.serverNow<state.serverNow)) return;
  offset = next.serverNow-Date.now();
  const before = state?.events.length;
  const changed = !state || state.themeVersion !== next.themeVersion || state.phase !== next.phase;
  const goingLive = !state?.startedAt && next.startedAt && (state || onAir(next.phase));
  state = next;
  connection(true);
  if (!changed && before===next.events.length && !next.shot) return;
  if (next.rehearsal && desk.auto) mobile = Boolean(next.mobile);
  if (next.rehearsal && next.phase==='results') {
    setTimeout(()=>{ $('#again').hidden = false; },5500);
  }
  if (changed) setRoster();
  if (next.phase!=='intro' && editor.open) editor.close();
  if (goingLive || (next.rehearsal && next.second===0)) {
    stage.classList.add('clean');
    document.activeElement?.blur();
  }
  document.title = state.rehearsal ? 'WebEdiThor ARENA · DEMO VOLT' : 'WebEdiThor ARENA · #'+state.round.id;
  $('#round').textContent = state.rehearsal ? 'VOLT' : '#'+state.round.id;
  $('#demo').hidden = !state.demo;
  clips = highlights(state);
  updateCards();
  desk.receive(state,clips.filter(c=>c.id>before));
  layout();
  controls();
}
$('#start').onclick = async () => {
  sending = true;
  connection(connected);
  try {
    if (state.rehearsal) {
      const {play} = await import('./playback.mjs');
      desk.select('auto');
      await play(state,receive);
      return;
    }
    const response = await fetch('/api/signal',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'});
    const data = await response.json();
    if (!response.ok) throw Error(data.error);
    receive(data);
    if (!desk.auto && data.phase==='requested') desk.select('auto');
  } catch (e) { $('#note').textContent = e.message; }
  finally { sending = false; connection(connected); }
};
$('#again').onclick = () => {
  sessionStorage.setItem('arena-replay','1');
  location.reload();
};
let timer, polling = false;
async function poll() {
  if (polling || state?.rehearsal) return;
  polling = true;
  clearTimeout(timer);
  try {
    const res = await fetch('/api/state',{signal:AbortSignal.timeout(3500)});
    if (!res.ok) throw Error('Estado no disponible');
    receive(await res.json());
    if (state.rehearsal && sessionStorage.getItem('arena-replay')) {
      sessionStorage.removeItem('arena-replay');
      $('#start').click();
    }
  } catch (error) {
    if (connected || !state) console.error(error);
    connection(false);
  } finally {
    polling = false;
    const live = ['requested','running','judging'].includes(state?.phase);
    if (!state?.rehearsal) timer = setTimeout(poll,document.hidden ? 5000 : live && !reduced ? 550 : 1500);
  }
}
document.addEventListener('visibilitychange',()=>{ syncFrames(); if (!document.hidden) poll(); });
setInterval(()=>{
  if (!document.hidden && connected) { clocks(); desk.tick(); }
},500);
poll();
