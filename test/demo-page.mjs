import { readFile } from 'node:fs/promises';
import { createBlock } from '../vendor/webedithor/src/blocks/index.js';

export async function demoPage(id) {
  const base = new URL('../vendor/webedithor/docs/ejemplo-pagina.json', import.meta.url);
  const data = JSON.parse(await readFile(base, 'utf8'));
  const { page } = data;
  const colors = {
    '01': { bg: '#201042', fg: '#ffffff' },
    '02': { bg: '#f3f0e9', fg: '#151515' },
    '03': { bg: '#461d10', fg: '#fff5e8' },
  };
  page.content.title = `DEMO · VOLT ${id}`;
  page.content.description = 'Página DEMO temporal para comprobar el flujo completo de WebEdiThor ARENA.';
  const hero = page.children[0];
  hero.styles.base.backgroundColor = colors[id].bg;
  hero.styles.base.color = colors[id].fg;
  const title = hero.children.find((node) => node.type === 'heading');
  title.content.text = `DEMO VOLT ${id}`;
  title.styles.base.color = colors[id].fg;
  page.children.push(createBlock('scene', id === '01' ? 'destapa' : id === '02' ? 'apiladas' : 'fija'));
  return data;
}
