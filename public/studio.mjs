import { CRITERIA } from './model.mjs';

export function reportKey(scene, state) {
  // Editing a theme in the intro doesn't add a competition event.
  return `${scene}-${state.events.length}-${state.themeVersion ?? 0}`;
}

export function jury() {
  return `<div class="jury">
    <svg role="img" aria-label="Tres siluetas con cerebros azules iluminados en la mesa de M3NT41" viewBox="0 0 1200 400">
      <defs>
        <radialGradient id="halo">
          <stop stop-color="#4aaaff" stop-opacity=".85"/>
          <stop offset=".5" stop-color="#005aff" stop-opacity=".54"/>
          <stop offset="1" stop-color="#005aff" stop-opacity="0"/>
        </radialGradient>
        <linearGradient id="desk" x2="0" y2="1">
          <stop stop-color="#282930"/><stop offset="1" stop-color="#09090c"/>
        </linearGradient>
        <g id="mind" stroke="#8ceaff" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">
          <path fill="#006aff" d="M-2-22Q-6-30-15-25Q-25-26-28-16Q-38-13-37-4Q-45 5-35 13Q-34 23-24 22Q-14 31-4 22L0 16 4 22Q14 31 24 22Q34 23 35 13Q45 5 37-4Q38-13 28-16Q25-26 15-25Q6-30 2-22L0-15Z"/>
          <path fill="none" d="M0-17V16M-14-25q-8 10 1 14t-2 14M-28-16q-1 8 6 10M-37-4q14-3 12 9t10 9M-35 13l8-3M-21 23l5-9M-1 5q-11-1-8 10M-2-8l-6 2M14-25q7 7 0 12T9 0M28-16q-1 8-7 8t-3 13M37-4q-14-1-11 9t-12 9M35 13l-8-4M21 23l-6-9M1 6q12-3 8 9M2-8l5 3"/>
          <path stroke="#f4ffff" d="M-26-5h3M-15 13h3M11-10h3M22 11h3M-8-17h2"/>
        </g>
        <g id="judge">
          <path stroke="#576982" stroke-width="1.8" fill="#020205" d="M-139 193l9-65q4-21 30-30l58-22q14-4 14-28l-12-25q-12-2-11-25l5-2q-6-59 46-60 52 1 46 60l5 2q1 23-11 25L28 48q0 24 14 28l58 22q26 9 30 30l9 65z"/>
          <path fill="#10141c" d="M-36 71 0 123l36-52-7 50-29 38-29-38z"/>
          <circle cy="-25" r="89" fill="url(#halo)"/>
          <use href="#mind" y="-25"/>
        </g>
      </defs>
      <path fill="#ffffff06" d="M150 0h120l165 300H-15zM530 0h140l158 300H372zM930 0h120l165 300H765z"/>
      <path fill="none" stroke="#607da0" opacity=".42" stroke-dasharray="2 9" d="M0 122H1200M0 180H1200M0 238H1200"/>
      <use href="#judge" transform="translate(250 139) rotate(6)"/>
      <use href="#judge" transform="translate(950 139) rotate(-6)"/>
      <use href="#judge" transform="translate(600 116) scale(1.13)"/>
      <g class="pulse"><circle cx="252" cy="114" r="80" fill="url(#halo)"/><circle cx="600" cy="88" r="95" fill="url(#halo)"/><circle cx="948" cy="114" r="80" fill="url(#halo)"/></g>
      <path fill="url(#desk)" stroke="#070709" stroke-width="6" d="M70 274H1130L1190 309 1100 391H100L10 309Z"/>
      <path fill="#4a4a4e" d="M70 274H1130L1190 309H10Z"/>
      <path fill="#131419" d="M78 277H1122L1162 300H38Z"/>
      <path stroke="#ffce00" stroke-width="5" fill="none" d="M12 309H400L457 369H743L800 309H1188"/>
      <path stroke="#499bff" stroke-width="4" d="M145 340H345M855 340H1055"/>
      <text x="600" y="350" text-anchor="middle" fill="#ffd000" font-family="Impact, sans-serif" font-size="56" letter-spacing="7">M3NT41</text>
    </svg>
    <div class="criteria">${CRITERIA.map(c=>`<div><strong>${c.max} PTS</strong>${c.label}</div>`).join('')}</div>
  </div>`;
}

// Abstract page assembly. Only real exported block names go into the build strip.
export function blueprint(i) {
  return `<div class="blueprint style-${i}" aria-hidden="true">
    <div class="mock"><i></i><i></i><i></i><i></i><i></i><i></i>
      <svg class="pointer" viewBox="0 0 32 36"><path d="M2 2 28 19 16 21 10 33Z" stroke="#09090a" stroke-width="2"/></svg>
    </div>
    <span>SIMULACIÓN VISUAL</span>
  </div>`;
}
