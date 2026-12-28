import { createHash } from 'node:crypto';
import { lstat, readFile } from 'node:fs/promises';

const digest = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');

export async function readEntry(path, ArenaError) {
  const info = await lstat(path).catch(error => {
    if (error.code === 'ENOENT') throw new ArenaError('Falta el archivo page.json en la carpeta del agente.', 422);
    throw error;
  });
  if (!info.isFile() || info.size > 5 * 1024 * 1024) throw new ArenaError('page.json debe ser un archivo de hasta 5 MiB.', 422);
  const snapshot = await readFile(path, 'utf8');
  try {
    const document = JSON.parse(snapshot);
    return { snapshot, document, hash: digest(document) };
  } catch {
    throw new ArenaError('page.json no contiene JSON válido.', 422);
  }
}

function inspect(page) {
  const nodes = new Map();
  const types = new Map();
  let animated = 0;
  let mobile = 0;
  function visit({ children = [], ...node }, parent, index) {
    nodes.set(node.id, digest([parent, index, node]));
    if (parent != null) types.set(node.type, (types.get(node.type) ?? 0) + 1);
    if (node.animation) animated++;
    if (Object.keys(node.styles?.mobile ?? {}).length) mobile++;
    children?.forEach((child, i) => visit(child, node.id, i));
  }
  visit(page, null, 0);
  return { nodes, types: Object.fromEntries(types), animated, mobile };
}

export function describe(document, previous) {
  // Match WebEdiThor's loadPage for both revisions, even when their formats differ.
  const page = document.page ?? document;
  const { nodes, ...features } = inspect(page);
  const before = previous && inspect(previous.page ?? previous).nodes;
  const delta = { added: 0, removed: 0, changed: 0 };
  if (before) {
    for (const [id, hash] of nodes) {
      if (!before.has(id)) delta.added++;
      else if (before.get(id) !== hash) delta.changed++;
    }
    for (const id of before.keys()) if (!nodes.has(id)) delta.removed++;
  }
  return { ...features, count: nodes.size - 1, delta: before ? delta : null,
    structure: (page.children ?? []).map(n => String(n.name || n.type).slice(0, 48)) };
}
