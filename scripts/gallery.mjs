import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

function youtubeId(link) {
  if (!URL.canParse(link)) return;
  const url = new URL(link);
  if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password || url.port) return;
  const host = url.hostname.replace(/^www\./, '');
  let id;
  if (host === 'youtu.be') {
    id = url.pathname.slice(1).replace(/\/$/, '');
  } else if (['youtube.com', 'm.youtube.com', 'music.youtube.com', 'youtube-nocookie.com'].includes(host)) {
    id = url.pathname === '/watch' ? url.searchParams.get('v')
      : url.pathname.match(/^\/(?:live|shorts|embed)\/([^/]+)\/?$/)?.[1];
  }
  if (id && /^[a-zA-Z0-9_-]{11}$/.test(id)) return id;
}

export function gallery(source) {
  const rounds = new Set();
  const videos = [];
  let last = 0;
  for (const [index, raw] of source.split(/\r?\n/).entries()) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const entry = line.match(/^(\d+)\s*=\s*(.*)$/);
    const round = entry ? Number(entry[1]) : last + 1;
    if (!Number.isSafeInteger(round) || round < 1 || rounds.has(round)) {
      throw Error(`videos.txt, línea ${index+1}: número de ronda inválido o duplicado.`);
    }
    rounds.add(round);
    last = Math.max(last, round);
    const link = entry ? entry[2] : line;
    if (!link) continue;
    const id = youtubeId(link);
    if (!id) throw Error(`videos.txt, línea ${index+1}: se espera un enlace a un vídeo de YouTube.`);
    videos.push({round, id});
  }
  videos.sort((a,b) => b.round - a.round);

  const lines = [
    '<!-- Generado desde videos.txt. Edita ese archivo para publicar las rondas. -->',
    '# WebEdiThor ARENA 2.0', '',
    '[Inicio](README.md) · **▶ Rondas en YouTube**', '',
    '## Archivo de rondas', '',
    videos.length ? 'Pulsa una miniatura para ver la batalla en YouTube. El resultado se queda en el vídeo.'
      : 'Próximamente encontrarás aquí las grabaciones de las batallas.', '',
  ];
  for (let i = 0; i < videos.length; i += 2) {
    const pair = videos.slice(i,i+2);
    const labels = pair.map(({round}) => 'Ronda ' + String(round).padStart(3,'0'));
    const cards = pair.map(({id},j) => {
      const watch = 'https://www.youtube.com/watch?v=' + id;
      const thumb = 'https://i.ytimg.com/vi/' + id + '/mqdefault.jpg';
      return `[![Ver ${labels[j]} en YouTube](${thumb})](${watch})`;
    });
    const row = cells => '| ' + cells.join(' | ') + ' |';
    lines.push(row(labels), row(pair.map(()=>':---:')), row(cards), '');
  }
  lines.push('[Reproducir la DEMO de VOLT en tu equipo](README.md#ver-el-programa-completo-sin-agentes)', '');
  return lines.join('\n');
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const source = await readFile(new URL('../videos.txt', import.meta.url), 'utf8');
  await writeFile(new URL('../RONDAS.md', import.meta.url), gallery(source));
}
